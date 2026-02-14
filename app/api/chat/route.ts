import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import { streamText, embed } from 'ai';
import { createClient } from '@supabase/supabase-js';

// Allow streaming responses up to 120 seconds for comprehensive analysis
export const maxDuration = 120;

// Helper to check if error is rate limit
function isRateLimitError(error: any): boolean {
    return error?.message?.includes('429') || 
           error?.message?.includes('quota') ||
           error?.message?.includes('RESOURCE_EXHAUSTED') ||
           error?.statusCode === 429;
}

// Get the AI model - prefer Groq (free) over Gemini when Groq key is available
function getModel(useGemini = false) {
    // Force Gemini if requested (e.g., after Groq rate limit)
    if (useGemini) {
        return google('gemini-2.0-flash');
    }
    // Groq offers free Llama models - use if available
    if (process.env.GROQ_API_KEY) {
        return groq('llama-3.3-70b-versatile');
    }
    // Fall back to Gemini
    return google('gemini-2.0-flash');
}

// Try Groq first, fallback to Gemini on rate limit
async function generateWithFallback(params: any) {
    try {
        // Try Groq first
        if (process.env.GROQ_API_KEY) {
            return streamText({
                ...params,
                model: groq('llama-3.3-70b-versatile'),
            });
        }
    } catch (error: any) {
        // If Groq fails with rate limit, try Gemini
        if (isRateLimitError(error)) {
            console.log('[AI] Groq rate limited, falling back to Gemini');
        } else {
            throw error;
        }
    }
    
    // Fallback to Gemini
    return streamText({
        ...params,
        model: google('gemini-2.0-flash'),
    });
}

// Helper function to fetch real documents list from database
async function getAvailableDocuments(supabase: any): Promise<{ title: string; type: string; id: string }[]> {
    const { data, error } = await supabase
        .from('documents')
        .select('id, title, type')
        .order('created_at', { ascending: false })
        .limit(20);
    
    if (error || !data) return [];
    return data;
}

export async function POST(req: Request) {
    try {
        const { messages: chatMessages, conversation_id } = await req.json();
        const lastMessage = chatMessages[chatMessages.length - 1];

        // 1. Auth & Supabase Setup
        if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            return new Response(JSON.stringify({ error: "Google API Key missing" }), { status: 500 });
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        // Demo user for MVP (no auth required)
        const userId = 'demo-user';

        // 2. Embed User Query
        let embedding: number[] | null = null;
        try {
            const embedResult = await embed({
                model: google.textEmbeddingModel('gemini-embedding-001'),
                value: lastMessage.content,
                providerOptions: {
                    google: { outputDimensionality: 768 },
                },
            });
            embedding = embedResult.embedding;
        } catch (embedError) {
            console.warn("Embedding failed, using fallback:", embedError);
        }

        // 3. Retrieval (RAG) - Try database first, fallback to sample data
        let chunks: any[] = [];
        let memories: any[] = [];
        let usingSampleData = false;

        if (embedding) {
            // Try to search document chunks - lower threshold to catch more
            const { data: chunkData, error: chunkError } = await supabase.rpc('match_document_chunks', {
                query_embedding: embedding,
                match_threshold: 0.1,  // Lowered from 0.3 to capture more relevant chunks
                match_count: 20
            });

            if (chunkError) {
                console.warn("Chunk search error (database may need setup):", chunkError.message);
            } else if (chunkData && chunkData.length > 0) {
                chunks = chunkData;
                // Log what documents were found for debugging
                const uniqueDocs = [...new Set(chunkData.map((c: any) => c.document_title))];
                console.log(`[RAG] Found ${chunkData.length} chunks from: ${uniqueDocs.join(', ')}`);
                console.log(`[RAG] Top similarity scores: ${chunkData.slice(0,3).map((c: any) => c.similarity?.toFixed(3)).join(', ')}`);
            } else {
                console.log('[RAG] No chunks found matching query');
            }

            // Try to search memory
            const { data: memData, error: memError } = await supabase.rpc('match_memory', {
                query_embedding: embedding,
                match_threshold: 0.5,
                match_count: 5
            });

            if (!memError && memData) {
                memories = memData;
            }
        }

        // 4. Construct Context with Source Attribution
        let contextText = "";
        let memoryText = "";
        const documentSources = new Set<string>();
        let availableDocsList = "";

        if (chunks && chunks.length > 0) {
            contextText = chunks.map((chunk: any, idx: number) => {
                documentSources.add(chunk.document_title);
                return `[Document ${idx + 1}: "${chunk.document_title}"]
${chunk.content}
`;
            }).join('\n');
        } else {
            // No matching chunks found - fetch list of available documents
            usingSampleData = true;
            const availableDocs = await getAvailableDocuments(supabase);
            
            if (availableDocs.length > 0) {
                availableDocsList = availableDocs.map((doc, idx) => 
                    `${idx + 1}. **${doc.title}** (${doc.type})`
                ).join('\n');
                
                contextText = `No documents were found matching the query. The available documents in your knowledge base are:

${availableDocsList}

Please ask about one of these specific documents, or upload a new document to add it to the knowledge base.`;
                
                availableDocs.forEach(doc => documentSources.add(doc.title));
            } else {
                contextText = "No documents have been uploaded yet. Please upload a document (PDF, TXT, DOCX, CSV, or image) to start building your knowledge base.";
            }
        }

        if (memories && memories.length > 0) {
            memoryText = memories.map((mem: any) =>
                `${mem.role === 'user' ? 'User' : 'Assistant'}: ${mem.content}`
            ).join('\n');
        }

        const sourcesList = Array.from(documentSources).join(', ');

        // 5. Save User Message to DB (best effort)
        try {
            await supabase.from('messages').insert({
                user_id: userId,
                role: 'user',
                content: lastMessage.content
            });
        } catch (dbError) {
            console.warn("Could not save message (database may need setup)");
        }

        // 6. Generate Response - Try Groq first, fallback to Gemini on rate limit
        let response;
        let usedGemini = false;
        
        const streamParams = {
            system: `You are MiroCortex, an intelligent second brain assistant specialized in helping users study, recall, and deeply understand their documents and Miro boards.

🎯 CORE MISSION:
- Analyze documents and Miro boards comprehensively
- Create detailed summaries perfect for studying and recall
- Help users learn and remember information long-term
- ONLY use information from provided context
- Always cite document sources

📚 AVAILABLE KNOWLEDGE:
${chunks && chunks.length > 0 
    ? `You have access to ${chunks.length} relevant sections from: ${sourcesList}`
    : `No relevant document sections were found for this query. Available documents: ${sourcesList || 'None uploaded yet'}`}
${usingSampleData ? '\n⚠️ Note: The query did not match any documents. Listing available documents for the user.' : ''}

✅ RESPONSE RULES:

**1. Comprehensive Summaries**
- When asked to summarize, provide DETAILED, multi-section breakdowns
- Cover ALL major themes, key points, and important details
- Structure with clear headers, subheadings, and bullet points

**2. Study & Recall Optimization**
- Highlight key concepts in **bold**
- Use numbered lists for sequential information
- Create clear hierarchies (main points → sub-points → details)

**3. Document-Only Responses**
- Base ALL answers STRICTLY on provided document context
- Do NOT use external knowledge or assumptions
- If info isn't in documents: "I don't have that information in your documents."
- If no documents match the query, tell the user which documents ARE available

**4. Mandatory Source Citation**
- ALWAYS cite which document you're referencing
- Format: "**Source:** [Document Name]" or "According to [Document Name]..."

📄 DOCUMENT CONTEXT:
${contextText}

💭 CONVERSATION HISTORY:
${memoryText || 'No previous conversation.'}

🎨 FORMATTING:
- Use Markdown (headers, lists, bold, code blocks)
- Structure long responses with ## headers
- Make responses scannable and study-friendly
`,
            messages: chatMessages,
            onFinish: async (event: any) => {
                // Save AI Response (best effort)
                try {
                    await supabase.from('messages').insert({
                        user_id: userId,
                        role: 'assistant',
                        content: event.text,
                        conversation_id: conversation_id || null
                    });

                    // Save to memory for future RAG (if embedding worked)
                    if (embedding) {
                        const interaction = `Q: ${lastMessage.content}\nA: ${event.text}`;
                        const { embedding: interactionEmbedding } = await embed({
                            model: google.textEmbeddingModel('gemini-embedding-001'),
                            value: interaction,
                            providerOptions: {
                                google: { outputDimensionality: 768 },
                            },
                        });

                        await supabase.from('memory').insert({
                            user_id: userId,
                            role: 'system',
                            content: interaction,
                            embedding: interactionEmbedding,
                            metadata: { type: 'conversation_turn' }
                        });
                    }
                } catch (saveError) {
                    console.warn("Could not save to database");
                }
            }
        };

        // Use Groq (free tier) with Gemini fallback on rate limit
        try {
            response = streamText({
                model: groq('llama-3.3-70b-versatile'),
                ...streamParams
            });
        } catch (groqError: any) {
            if (isRateLimitError(groqError)) {
                console.log("Groq rate limited, falling back to Gemini");
                response = streamText({
                    model: google('gemini-2.0-flash'),
                    ...streamParams
                });
            } else {
                throw groqError;
            }
        }

        return response.toTextStreamResponse();

    } catch (error: any) {
        console.error("Chat error:", error);
        
        // Handle rate limit errors gracefully
        if (isRateLimitError(error)) {
            const retryMessage = "⚠️ **API Rate Limit Reached**\n\nThe AI service is temporarily unavailable due to rate limiting. Please wait a minute and try again.\n\n*Tip: For the hackathon demo, consider using shorter queries or spacing out requests.*";
            return new Response(retryMessage, { 
                status: 200,
                headers: { 'Content-Type': 'text/plain' }
            });
        }
        
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}

export async function GET(req: Request) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    const userId = 'demo-user';
    const url = new URL(req.url);
    const conversationId = url.searchParams.get('conversation_id');

    try {
        let query = supabase
            .from('messages')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true });

        if (conversationId) {
            query = query.eq('conversation_id', conversationId);
        }

        const { data, error } = await query;

        if (error) {
            console.warn("Could not fetch messages:", error.message);
            return new Response(JSON.stringify([]), {
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Filter out messages with empty content
        const filteredData = (data || []).filter((msg: any) => msg.content && msg.content.trim() !== '');

        return new Response(JSON.stringify(filteredData), {
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        console.warn("Database not ready, returning empty messages");
        return new Response(JSON.stringify([]), {
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
