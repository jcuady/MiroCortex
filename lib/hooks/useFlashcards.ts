import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase';

export interface Flashcard {
    id: string;
    user_id: string;
    document_id?: string | null;
    question: string;
    answer: string;
    difficulty: number;
    last_reviewed?: string | null;
    review_count: number;
    created_at: string;
}

export function useFlashcards(userId?: string) {
    const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const supabaseRef = useRef(createClient());

    const fetchFlashcards = useCallback(async () => {
        if (!userId) {
            setFlashcards([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const token = (await supabaseRef.current.auth.getSession()).data.session?.access_token;
            const res = await fetch('/api/flashcards', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (res.ok) {
                const { flashcards: data } = await res.json();
                setFlashcards(data || []);
            }
        } catch (error) {
            console.error('Failed to fetch flashcards:', error);
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    const createFlashcard = async (question: string, answer: string, difficulty: number = 2, document_id?: string) => {
        try {
            const token = (await supabaseRef.current.auth.getSession()).data.session?.access_token;
            const res = await fetch('/api/flashcards', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ question, answer, difficulty, document_id }),
            });

            if (res.ok) {
                const { flashcard } = await res.json();
                setFlashcards((prev) => [flashcard, ...prev]);
                return flashcard;
            }
            return null;
        } catch (error) {
            console.error('Failed to create flashcard:', error);
            return null;
        }
    };

    const deleteFlashcard = async (id: string) => {
        try {
            const token = (await supabaseRef.current.auth.getSession()).data.session?.access_token;
            const res = await fetch(`/api/flashcards?id=${id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (res.ok) {
                setFlashcards((prev) => prev.filter((card) => card.id !== id));
                return true;
            }
            return false;
        } catch (error) {
            console.error('Failed to delete flashcard:', error);
            return false;
        }
    };

    const generateFlashcards = async (documentId: string) => {
        try {
            const token = (await supabaseRef.current.auth.getSession()).data.session?.access_token;
            const res = await fetch('/api/flashcards/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ document_id: documentId }),
            });

            if (res.ok) {
                const { flashcards: newCards } = await res.json();
                setFlashcards((prev) => [...(newCards || []), ...prev]);
                return newCards;
            }
            return null;
        } catch (error) {
            console.error('Failed to generate flashcards:', error);
            return null;
        }
    };

    useEffect(() => {
        fetchFlashcards();
    }, [fetchFlashcards]);

    return {
        flashcards,
        isLoading,
        fetchFlashcards,
        createFlashcard,
        deleteFlashcard,
        generateFlashcards,
    };
}
