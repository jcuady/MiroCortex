import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import { generateText, embed, embedMany } from 'ai';
import { recursiveCharacterTextSplitter } from '@/lib/chunking';
const PDFParser = require('pdf2json');

// Extend timeout for large file processing
export const maxDuration = 60;

// Batch size for embedding API calls
const EMBEDDING_BATCH_SIZE = 10;

// Get model for text generation (prefer Groq for free tier)
function getTextModel() {
    if (process.env.GROQ_API_KEY) {
        return groq('llama-3.3-70b-versatile');
    }
    return google('gemini-2.0-flash');
}

// Retry helper with exponential backoff
async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
): Promise<T> {
    let lastError: any;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error: any) {
            lastError = error;
            const isRateLimit = error?.message?.includes('429') || 
                               error?.message?.includes('quota') ||
                               error?.statusCode === 429;
            if (isRateLimit && attempt < maxRetries - 1) {
                const delay = baseDelay * Math.pow(2, attempt);
                console.log(`Rate limited, retrying in ${delay}ms... (attempt ${attempt + 1})`);
                await new Promise(r => setTimeout(r, delay));
            } else if (!isRateLimit) {
                throw error;
            }
        }
    }
    throw lastError;
}

async function batchEmbed(chunks: string[]): Promise<number[][]> {
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
        const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
        
        const embeddings = await retryWithBackoff(async () => {
            const { embeddings } = await embedMany({
                model: google.textEmbeddingModel('gemini-embedding-001'),
                values: batch,
                providerOptions: {
                    google: { outputDimensionality: 768 },
                },
            });
            return embeddings;
        });
        
        allEmbeddings.push(...embeddings);
        
        // Small delay between batches to avoid rate limits
        if (i + EMBEDDING_BATCH_SIZE < chunks.length) {
            await new Promise(r => setTimeout(r, 200));
        }
    }

    return allEmbeddings;
}

export async function POST(req: NextRequest) {
    try {
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        // Demo user for MVP
        const userId = 'demo-user';

        // Parse form data with error handling
        let formData;
        try {
            formData = await req.formData();
        } catch (formError) {
            return NextResponse.json({ error: 'Invalid request. Please send a multipart form with a file.' }, { status: 400 });
        }

        const file = formData.get('file') as File;

        if (!file || !file.name) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Reject files over 10MB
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
                model: google('gemini-2.0-flash'),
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
        const chunkSize = content.length > 50000 ? 2000 : 1500;
        const chunkOverlap = content.length > 50000 ? 200 : 300;
        const chunks = recursiveCharacterTextSplitter(content, chunkSize, chunkOverlap);

        // Cap chunks
        const maxChunks = 100;
        const processedChunks = chunks.slice(0, maxChunks);

        // 3. Document Insertion
        const { data: docData, error: docError } = await supabase
            .from('documents')
            .insert({
                title: file.name,
                type: type,
                user_id: userId,
            })
            .select()
            .single();

        if (docError) throw docError;
        const documentId = docData.id;

        // 4. Batch Embedding (gracefully handle rate limits)
        let embeddings: number[][] = [];
        let embeddingSuccess = false;
        
        if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            try {
                embeddings = await batchEmbed(processedChunks);
                embeddingSuccess = true;
            } catch (embedError: any) {
                console.warn("Embedding failed (rate limit?), skipping RAG indexing:", embedError.message);
                // Continue without embeddings - document will still be saved
            }
        }

        // 5. Chunks Insertion (only if embeddings succeeded)
        if (embeddingSuccess && embeddings.length > 0) {
            const DB_BATCH_SIZE = 50;
            for (let i = 0; i < processedChunks.length; i += DB_BATCH_SIZE) {
                const chunksToInsert = processedChunks.slice(i, i + DB_BATCH_SIZE).map((chunk, j) => ({
                    document_id: documentId,
                    user_id: userId,
                    content: chunk,
                    chunk_index: i + j,
                    embedding: embeddings[i + j]
                }));

                const { error: chunkError } = await supabase
                    .from('document_chunks')
                    .insert(chunksToInsert);

                if (chunkError) {
                    console.warn("Chunk insertion error:", chunkError.message);
                }
            }
        }

        // 6. Log upload
        try {
            await supabase.from('messages').insert({
                user_id: userId,
                role: 'user',
                content: `Uploaded: ${file.name}`,
                attachment_type: 'file'
            });

            await supabase.from('messages').insert({
                user_id: userId,
                role: 'assistant',
                content: `I've analyzed **${file.name}**.\n\nProcessed into **${processedChunks.length} chunks** - now searchable in your knowledge base.`
            });
        } catch (msgError) {
            console.warn("Could not save upload messages");
        }

        // 7. Background flashcard generation (non-blocking)
        (async () => {
            try {
                const docContent = processedChunks.join('\n\n');
                const { text: flashcardText } = await generateText({
                    model: getTextModel(),
                    prompt: `Generate 5-8 flashcards from this document in JSON:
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
                        user_id: userId,
                        document_id: documentId,
                        question: card.question,
                        answer: card.answer,
                        difficulty: card.difficulty || 2,
                    }))
                );
            } catch (err) {
                console.log('Flashcard generation failed (non-critical):', err);
            }
        })();

        return NextResponse.json({
            id: documentId,
            title: file.name,
            summary: content.slice(0, 100) + '...',
            content: content,
            type: type,
            chunks: embeddingSuccess ? processedChunks.length : 0,
            ragIndexed: embeddingSuccess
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
