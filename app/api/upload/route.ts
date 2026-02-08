import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { google } from '@ai-sdk/google';
import { generateText, embed, embedMany } from 'ai';
import { recursiveCharacterTextSplitter } from '@/lib/chunking';
const PDFParser = require('pdf2json');

// Initialize per-request to respect Auth headers if we wanted to use createServerClient,
// but for now we'll use the headers trick or just rely on standard client with RLS if we pass the token.
// Actually, for API routes, we should construct the client using the request headers to propagate user auth.
// However, since we are using `signInAnonymously` on client, the cookie/header dance is automatic if we use the helper.
// But we are using `supabase-js` directly. 
// For simplicity in this codebase, we will trust the `supabase` client with the ANON key and RLS checks `auth.uid()`.
// Since we are in an API route, `auth.uid()` works if we pass the Authorization header to the supabase client.
// To keep it simple for this MVP, we will instantiate a new client using the request headers.

interface AppUser {
    id: string;
    email?: string;
}


export async function POST(req: NextRequest) {
    try {
        // Create Supabase Client that inherits the user's session from the request headers
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                global: {
                    headers: {
                        Authorization: req.headers.get('Authorization') || '',
                    },
                },
            }
        );

        // Verify User (RLS redundancy check)
        // Verify User (RLS redundancy check) or Guest Mode
        let { data: { user }, error: authError } = await supabase.auth.getUser();
        let isGuest = false;

        if (authError || !user) {
            // Check for Guest ID
            const guestId = req.headers.get('x-guest-id');
            if (guestId && process.env.SUPABASE_SERVICE_ROLE_KEY) {
                // switch to Admin Client for Guest
                const adminSupabase = createClient(
                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                    process.env.SUPABASE_SERVICE_ROLE_KEY!
                );
                user = { id: guestId, app_metadata: {}, user_metadata: {}, aud: 'authenticated', created_at: new Date().toISOString() } as any;
                isGuest = true;

                // Override the supabase client reference for subsequent calls in this scope
                // effectively bypassing RLS for the insert
                // Note: We shadow the variable variable with the admin client for the rest of the function
                Object.assign(supabase, adminSupabase);
            } else {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }

        // Ensure user is defined from this point on
        const safeUser = user!;

        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        let content = '';
        let type = 'document';

        // 1. Extract Content
        if (file.type === 'application/pdf') {
            content = await parsePdf(buffer);
            type = 'pdf';
        } else if (file.type === 'text/plain' || file.type === 'text/markdown') {
            content = buffer.toString('utf-8');
            type = 'text';
        } else if (file.type.startsWith('image/')) {
            // Multimodal Analysis
            if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
                return NextResponse.json({ error: 'Google API Key missing' }, { status: 500 });
            }
            const base64Image = buffer.toString('base64');
            const { text } = await generateText({
                model: google('models/gemini-flash-latest'),
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: 'Describe this image in high detail for a knowledge base. Transcribe any text found.' },
                            { type: 'image', image: `data:${file.type};base64,${base64Image}` },
                        ],
                    },
                ],
            });
            content = text;
            type = 'image';
        } else if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            const mammoth = require('mammoth');
            const result = await mammoth.extractRawText({ buffer: buffer });
            content = result.value;
            type = 'docx';
        } else if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
            const Papa = require('papaparse');
            const csvText = buffer.toString('utf-8');
            const { data } = Papa.parse(csvText, { header: true, skipEmptyLines: true });
            content = JSON.stringify(data, null, 2);
            type = 'csv';
        } else {
            return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
        }

        // Clean content
        content = content.replace(/\s+/g, ' ').trim();
        if (!content) throw new Error("No content extracted");

        // 2. Chunking
        // Split into smaller pieces for granular RAG
        const chunks = recursiveCharacterTextSplitter(content, 1000, 200);

        // 3. Document Insertion (Metadata)
        const { data: docData, error: docError } = await supabase
            .from('documents')
            .insert({
                title: file.name,
                type: type,
                user_id: safeUser.id,
            })
            .select()
            .single();

        if (docError) throw docError;
        const documentId = docData.id;

        // 4. Batch Embedding
        if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            throw new Error("Google API Key missing for embeddings");
        }

        // Embed all chunks
        const { embeddings } = await embedMany({
            model: google.textEmbeddingModel('gemini-embedding-001'),
            values: chunks,
            providerOptions: {
                google: { outputDimensionality: 768 }, // Match database vector(768) schema
            },
        });

        // 5. Chunks Insertion (Vectors)
        const chunksToInsert = chunks.map((chunk, i) => ({
            document_id: documentId,
            user_id: safeUser.id,
            content: chunk,
            chunk_index: i,
            embedding: embeddings[i]
        }));

        const { error: chunkError } = await supabase
            .from('document_chunks')
            .insert(chunksToInsert);

        if (chunkError) throw chunkError;

        // 6. Persistence (Chat Log)
        await supabase.from('messages').insert({
            user_id: safeUser.id,
            role: 'user',
            content: `Uploaded: ${file.name}`,
            attachment: type === 'image' ? `[Image: ${file.name}]` : undefined,
            attachment_type: type === 'image' ? 'image' : 'file'
        });

        const assistantSummary = `I've analyzed **${file.name}**.\n\nIt has been processed into **${chunks.length} memory chunks** and is now searchable in your knowledge base.`;

        await supabase.from('messages').insert({
            user_id: safeUser.id,
            role: 'assistant',
            content: assistantSummary
        });

        return NextResponse.json({
            id: documentId,
            title: file.name,
            summary: content.slice(0, 100) + '...',
            content: content,
            type: type,
            chunks: chunks.length
        });

    } catch (error: any) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: error.message || 'Failed to process' }, { status: 500 });
    }
}

async function parsePdf(buffer: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
        const pdfParser = new PDFParser(null, 1);
        pdfParser.on("pdfParser_dataError", (errData: any) => reject(errData.parserError));
        pdfParser.on("pdfParser_dataReady", (pdfData: any) => {
            const rawText = pdfParser.getRawTextContent();
            resolve(rawText);
        });
        pdfParser.parseBuffer(buffer);
    });
}
