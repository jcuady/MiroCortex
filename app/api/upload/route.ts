import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { google } from '@ai-sdk/google';
import { generateText, embed, embedMany } from 'ai';
import { recursiveCharacterTextSplitter } from '@/lib/chunking';
const PDFParser = require('pdf2json');

// Extend timeout for large file processing (Vercel Pro: up to 300s, Hobby: 60s)
export const maxDuration = 60;

interface AppUser {
    id: string;
    email?: string;
}

// Batch size for embedding API calls — prevents timeouts with large documents
const EMBEDDING_BATCH_SIZE = 20;

async function batchEmbed(chunks: string[]): Promise<number[][]> {
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
        const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
        const { embeddings } = await embedMany({
            model: google.textEmbeddingModel('gemini-embedding-001'),
            values: batch,
            providerOptions: {
                google: { outputDimensionality: 768 },
            },
        });
        allEmbeddings.push(...embeddings);
    }

    return allEmbeddings;
}

export async function POST(req: NextRequest) {
    try {
        // Use service role for demo mode (bypasses RLS)
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        // Try to get user, fall back to demo-user
        let user: AppUser = { id: 'demo-user' };
        const authHeader = req.headers.get('Authorization');
        if (authHeader) {
            const authSupabase = createClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                { global: { headers: { Authorization: authHeader } } }
            );
            const { data: { user: authUser } } = await authSupabase.auth.getUser();
            if (authUser) user = { id: authUser.id, email: authUser.email };
        }
        const isGuest = user.id === 'demo-user';

        const safeUser = user!;

        const formData = await req.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Reject files over 10MB to prevent server overload
        if (file.size > 10 * 1024 * 1024) {
            return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 400 });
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

        // 2. Chunking — use larger chunks for big documents to reduce embedding calls
        // A 2MB PDF can produce 200k+ characters of text
        const chunkSize = content.length > 50000 ? 2000 : 1500;
        const chunkOverlap = content.length > 50000 ? 200 : 300;
        const chunks = recursiveCharacterTextSplitter(content, chunkSize, chunkOverlap);

        // Cap chunks to prevent extreme processing times
        const maxChunks = 100;
        const processedChunks = chunks.slice(0, maxChunks);
        if (chunks.length > maxChunks) {
            console.log(`Document ${file.name}: truncated from ${chunks.length} to ${maxChunks} chunks`);
        }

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

        // 4. Batch Embedding — process in small batches to avoid API timeouts
        if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            throw new Error("Google API Key missing for embeddings");
        }

        const embeddings = await batchEmbed(processedChunks);

        // 5. Chunks Insertion (Vectors) — insert in batches to avoid payload limits
        const DB_BATCH_SIZE = 50;
        for (let i = 0; i < processedChunks.length; i += DB_BATCH_SIZE) {
            const chunksToInsert = processedChunks.slice(i, i + DB_BATCH_SIZE).map((chunk, j) => ({
                document_id: documentId,
                user_id: safeUser.id,
                content: chunk,
                chunk_index: i + j,
                embedding: embeddings[i + j]
            }));

            const { error: chunkError } = await supabase
                .from('document_chunks')
                .insert(chunksToInsert);

            if (chunkError) throw chunkError;
        }

        // 6. Persistence (Chat Log)
        await supabase.from('messages').insert({
            user_id: safeUser.id,
            role: 'user',
            content: `Uploaded: ${file.name}`,
            attachment: type === 'image' ? `[Image: ${file.name}]` : undefined,
            attachment_type: type === 'image' ? 'image' : 'file'
        });

        const assistantSummary = `I've analyzed **${file.name}**.\n\nIt has been processed into **${processedChunks.length} memory chunks** and is now searchable in your knowledge base.`;

        await supabase.from('messages').insert({
            user_id: safeUser.id,
            role: 'assistant',
            content: assistantSummary
        });

        // 7. Background flashcard generation (fire-and-forget, non-blocking)
        (async () => {
            try {
                const docContent = processedChunks.join('\n\n');

                const { text: flashcardText } = await generateText({
                    model: google('gemini-2.0-flash-exp'),
                    prompt: `Generate 5-8 flashcards from this document content in JSON:
{"flashcards":[{"question":"...","answer":"...","difficulty":1}]}
Difficulty: 1=easy, 2=medium, 3=hard. Focus on key concepts.

Content:
${docContent.slice(0, 8000)}`,
                });

                const jsonMatch = flashcardText.match(/\{[\s\S]*\}/);
                if (!jsonMatch) return;

                const { flashcards: cards } = JSON.parse(jsonMatch[0]);
                if (!Array.isArray(cards) || cards.length === 0) return;

                await supabase.from('flashcards').insert(
                    cards.map((card: any) => ({
                        user_id: safeUser.id,
                        document_id: documentId,
                        question: card.question,
                        answer: card.answer,
                        difficulty: card.difficulty || 2,
                    }))
                );
            } catch (err) {
                console.log('Background flashcard generation failed (non-critical):', err);
            }
        })();

        return NextResponse.json({
            id: documentId,
            title: file.name,
            summary: content.slice(0, 100) + '...',
            content: content,
            type: type,
            chunks: processedChunks.length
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
