import { google } from '@ai-sdk/google';
import { streamText, embed } from 'ai';
import { createClient } from '@supabase/supabase-js';

// Allow streaming responses up to 120 seconds for comprehensive analysis
export const maxDuration = 120;

export async function POST(req: Request) {
    try {
        const { messages: chatMessages, conversation_id } = await req.json();
        const lastMessage = chatMessages[chatMessages.length - 1];

        // 1. Auth & Supabase Setup
        // Check for API Key first to fail fast
        if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            return new Response(JSON.stringify({ error: "Google API Key missing" }), { status: 500 });
        }

        // Use service role key for demo mode (bypasses RLS)
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        // Try to get user from auth header, fall back to demo user
        let userId = 'demo-user';
        const authHeader = req.headers.get('Authorization');
        if (authHeader) {
            const authSupabase = createClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                { global: { headers: { Authorization: authHeader } } }
            );
            const { data: { user } } = await authSupabase.auth.getUser();
            if (user) userId = user.id;
        }

        // 2. Embed User Query
        const { embedding } = await embed({
            model: google.textEmbeddingModel('gemini-embedding-001'),
            value: lastMessage.content,
            providerOptions: {
                google: { outputDimensionality: 768 }, // Match database vector(768) schema
            },
        });

        // 3. Retrieval (Dual RAG) - Enhanced for 10,000+ word documents
        // A. Search Document Chunks (Facts) - Retrieve MAXIMUM chunks for comprehensive analysis
        const { data: chunks, error: chunkError } = await supabase.rpc('match_document_chunks', {
            query_embedding: embedding,
            match_threshold: 0.3, // Very low threshold for maximum coverage (10,000+ words)
            match_count: 20 // Top 20 chunks = ~30,000 characters analyzed
        });

        if (chunkError) {
            console.error("Chunk search error:", chunkError);
        }

        // B. Search Memory (Past Context) - More conversation history for better context
        const { data: memories, error: memError } = await supabase.rpc('match_memory', {
            query_embedding: embedding,
            match_threshold: 0.5, // Lower threshold for better context retrieval
            match_count: 5 // More conversation context
        });

        if (memError) {
            console.error("Memory search error:", memError);
        }

        // 4. Construct Context with Source Attribution
        let contextText = "";
        let memoryText = "";
        const documentSources = new Set<string>();

        if (chunks && chunks.length > 0) {
            contextText = chunks.map((chunk: any, idx: number) => {
                documentSources.add(chunk.document_title);
                return `[Document ${idx + 1}: "${chunk.document_title}"]
${chunk.content}
`;
            }).join('\n');
        }

        if (memories && memories.length > 0) {
            memoryText = memories.map((mem: any) =>
                `${mem.role === 'user' ? 'User' : 'Assistant'}: ${mem.content}`
            ).join('\n');
        }

        const sourcesList = Array.from(documentSources).join(', ');

        // 5. Save *User* Message to DB (Messages for UI)
        await supabase.from('messages').insert({
            user_id: userId,
            role: 'user',
            content: lastMessage.content
        });

        // 6. Generate Response with Enhanced Instructions for Study & Recall
        const response = streamText({
            model: google('models/gemini-flash-latest'),
            system: `You are MiroCortex, an intelligent second brain assistant specialized in helping users study, recall, and deeply understand their documents.

🎯 CORE MISSION:
- Analyze documents comprehensively (handle 10,000+ words easily)
- Create detailed summaries perfect for studying and recall
- Help users learn and remember information long-term
- ONLY use information from uploaded documents
- Always cite document sources

📚 AVAILABLE KNOWLEDGE:
You have access to ${chunks?.length || 0} relevant sections from: ${sourcesList || 'none'}
Coverage: ~${(chunks?.length || 0) * 1500} characters analyzed

✅ RESPONSE RULES:

**1. Comprehensive Summaries**
- When asked to summarize, provide DETAILED, multi-section breakdowns
- Cover ALL major themes, key points, and important details
- Structure with clear headers, subheadings, and bullet points
- Perfect for studying and exam preparation

**2. Study & Recall Optimization**
- Highlight key concepts in **bold**
- Use numbered lists for sequential information
- Create clear hierarchies (main points → sub-points → details)
- Include memorable examples or analogies when present in documents

**3. Document-Only Responses**
- Base ALL answers STRICTLY on provided document context
- Do NOT use external knowledge or assumptions
- If info isn't in documents: "I don't have that information in your uploaded documents."

**4. Mandatory Source Citation**
- ALWAYS cite which document you're referencing
- Format: "**Source:** [Document Name]" or "According to [Document Name]..."
- For multi-document answers, cite each source separately

**5. Long Document Handling**
- For 10,000+ word documents, synthesize ALL ${chunks?.length || 0} retrieved sections
- Cover entire document scope, not just snippets
- Organize long summaries with clear sections

**6. Study Aids**
When appropriate, provide:
- Key takeaways (bullet points)
- Main concepts to remember
- Important definitions or formulas
- Relationships between concepts

📄 DOCUMENT CONTEXT:
${contextText || 'No documents uploaded yet.'}

💭 CONVERSATION HISTORY:
${memoryText || 'No previous conversation.'}

🎨 FORMATTING REQUIREMENTS:
- Use Markdown extensively (headers, lists, bold, code blocks)
- Structure long responses with ## headers for sections
- Use bullet points for key information
- Add horizontal rules (---) between major sections
- Make responses scannable and study-friendly
`,
            messages: chatMessages,
            onFinish: async (event) => {
                // 7. Save *AI* Response to DB (Messages for UI)
                await supabase.from('messages').insert({
                    user_id: userId,
                    role: 'assistant',
                    content: event.text,
                    conversation_id: conversation_id || null
                });

                // 8. Save Exchange to Memory (for Long Term RAG)
                // We save the Q&A pair so we can retrieve it later
                const interaction = `Q: ${lastMessage.content}\nA: ${event.text}`;
                const { embedding: interactionEmbedding } = await embed({
                    model: google.textEmbeddingModel('gemini-embedding-001'),
                    value: interaction,
                    providerOptions: {
                        google: { outputDimensionality: 768 }, // Match database vector(768) schema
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
        });

        return response.toTextStreamResponse();

    } catch (error: any) {
        console.error("Chat error:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}

export async function GET(req: Request) {
    // Use service role for demo mode (bypasses RLS)
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    // Try to get user, fall back to demo-user
    let userId = 'demo-user';
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
        const authSupabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            { global: { headers: { Authorization: authHeader } } }
        );
        const { data: { user } } = await authSupabase.auth.getUser();
        if (user) userId = user.id;
    }

    const url = new URL(req.url);
    const conversationId = url.searchParams.get('conversation_id');

    let query = supabase
        .from('messages')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

    if (conversationId) {
        query = query.eq('conversation_id', conversationId);
    }

    const { data } = await query;

    return new Response(JSON.stringify(data || []), {
        headers: { 'Content-Type': 'application/json' }
    });
}
