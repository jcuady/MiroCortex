import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { google } from '@ai-sdk/google';
import { generateText } from 'ai';

export async function POST(req: NextRequest) {
    try {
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

        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { document_id } = await req.json();

        if (!document_id) {
            return NextResponse.json({ error: 'document_id required' }, { status: 400 });
        }

        // Fetch document and its chunks
        const { data: document, error: docError } = await supabase
            .from('documents')
            .select('*, document_chunks(*)')
            .eq('id', document_id)
            .single();

        if (docError || !document) {
            return NextResponse.json({ error: 'Document not found' }, { status: 404 });
        }

        // Combine chunks into content
        const content = document.document_chunks
            .sort((a: any, b: any) => a.chunk_index - b.chunk_index)
            .map((chunk: any) => chunk.content)
            .join('\n\n');

        // Generate flashcards using Gemini
        const prompt = `You are creating flashcards for a knowledge base. Based on the following document content, generate 5-10 high-quality flashcards.

Document: ${document.title}
Content:
${content.slice(0, 8000)} 

Generate flashcards in JSON format with this structure:
{
  "flashcards": [
    {
      "question": "Clear, specific question",
      "answer": "Concise but complete answer",
      "difficulty": 1 (1=easy, 2=medium, 3=hard)
    }
  ]
}

Focus on key concepts, definitions, and important facts. Make questions specific and answers informative.`;

        const { text } = await generateText({
            model: google('gemini-2.0-flash-exp'),
            prompt,
        });

        // Parse the JSON response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to parse flashcards from AI response');
        }

        const { flashcards } = JSON.parse(jsonMatch[0]);

        if (!Array.isArray(flashcards) || flashcards.length === 0) {
            throw new Error('No flashcards generated');
        }

        // Insert flashcards into database
        const flashcardsToInsert = flashcards.map((card: any) => ({
            user_id: user.id,
            document_id,
            question: card.question,
            answer: card.answer,
            difficulty: card.difficulty || 2,
        }));

        const { data: insertedCards, error: insertError } = await supabase
            .from('flashcards')
            .insert(flashcardsToInsert)
            .select();

        if (insertError) throw insertError;

        return NextResponse.json({
            success: true,
            count: insertedCards.length,
            flashcards: insertedCards,
        });
    } catch (error: any) {
        console.error('Generate flashcards error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
