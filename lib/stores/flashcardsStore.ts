import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Flashcard {
    id: string;
    deckId: string;
    question: string;
    answer: string;
    difficulty: 1 | 2 | 3; // Easy, Medium, Hard
    createdAt: string;
}

export interface Deck {
    id: string;
    name: string;
    createdAt: string;
}

interface FlashcardsState {
    decks: Deck[];
    cards: Flashcard[];
    addDeck: (name: string) => Deck;
    deleteDeck: (id: string) => void;
    renameDeck: (id: string, name: string) => void;
    addCard: (deckId: string, question: string, answer: string, difficulty?: 1 | 2 | 3) => Flashcard;
    updateCard: (id: string, updates: Partial<Pick<Flashcard, 'question' | 'answer' | 'difficulty'>>) => void;
    deleteCard: (id: string) => void;
    getCardsByDeck: (deckId: string) => Flashcard[];
}

export const useFlashcardsStore = create<FlashcardsState>()(
    persist(
        (set, get) => ({
            decks: [
                { id: 'deck-1', name: 'CS Fundamentals', createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
                { id: 'deck-2', name: 'Calculus II', createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
            ],
            cards: [
                // CS Fundamentals cards
                { id: 'card-1', deckId: 'deck-1', question: 'What is the time complexity of binary search?', answer: 'O(log n) — it halves the search space with each comparison.', difficulty: 1, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
                { id: 'card-2', deckId: 'deck-1', question: 'What is the difference between a stack and a queue?', answer: 'Stack: LIFO (Last In, First Out)\nQueue: FIFO (First In, First Out)', difficulty: 1, createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
                { id: 'card-3', deckId: 'deck-1', question: 'Explain Big-O notation.', answer: 'Big-O describes the upper bound of an algorithm\'s time or space complexity as input size grows. It focuses on the dominant term, ignoring constants and lower-order terms.', difficulty: 2, createdAt: new Date(Date.now() - 4 * 86400000).toISOString() },
                // Calculus II cards
                { id: 'card-4', deckId: 'deck-2', question: 'What is integration by parts formula?', answer: '∫u dv = uv − ∫v du\n\nUse LIATE rule to choose u: Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential', difficulty: 2, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
                { id: 'card-5', deckId: 'deck-2', question: 'What is the Fundamental Theorem of Calculus?', answer: 'Part 1: If F(x) = ∫ₐˣ f(t)dt, then F\'(x) = f(x)\nPart 2: ∫ₐᵇ f(x)dx = F(b) − F(a), where F is any antiderivative of f', difficulty: 3, createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
                { id: 'card-6', deckId: 'deck-2', question: 'When do you use partial fraction decomposition?', answer: 'When integrating rational functions P(x)/Q(x) where degree of P < degree of Q. Factor Q(x) and decompose into simpler fractions with unknown coefficients.', difficulty: 2, createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
            ],

            addDeck: (name) => {
                const deck: Deck = {
                    id: crypto.randomUUID(),
                    name,
                    createdAt: new Date().toISOString(),
                };
                set((s) => ({ decks: [deck, ...s.decks] }));
                return deck;
            },

            deleteDeck: (id) => {
                set((s) => ({
                    decks: s.decks.filter((d) => d.id !== id),
                    cards: s.cards.filter((c) => c.deckId !== id),
                }));
            },

            renameDeck: (id, name) => {
                set((s) => ({
                    decks: s.decks.map((d) => (d.id === id ? { ...d, name } : d)),
                }));
            },

            addCard: (deckId, question, answer, difficulty = 2) => {
                const card: Flashcard = {
                    id: crypto.randomUUID(),
                    deckId,
                    question,
                    answer,
                    difficulty,
                    createdAt: new Date().toISOString(),
                };
                set((s) => ({ cards: [card, ...s.cards] }));
                return card;
            },

            updateCard: (id, updates) => {
                set((s) => ({
                    cards: s.cards.map((c) => (c.id === id ? { ...c, ...updates } : c)),
                }));
            },

            deleteCard: (id) => {
                set((s) => ({ cards: s.cards.filter((c) => c.id !== id) }));
            },

            getCardsByDeck: (deckId) => {
                return get().cards.filter((c) => c.deckId === deckId);
            },
        }),
        { name: 'mirocortex-flashcards' }
    )
);
