import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Note {
    id: string;
    title: string;
    content: string;
    color: string;
    createdAt: string;
    updatedAt: string;
}

const COLORS = [
    'bg-amber-500/10 border-amber-500/30',
    'bg-violet-500/10 border-violet-500/30',
    'bg-emerald-500/10 border-emerald-500/30',
    'bg-rose-500/10 border-rose-500/30',
    'bg-cyan-500/10 border-cyan-500/30',
    'bg-orange-500/10 border-orange-500/30',
];

interface NotesState {
    notes: Note[];
    addNote: (title: string, content?: string) => Note;
    updateNote: (id: string, updates: Partial<Pick<Note, 'title' | 'content' | 'color'>>) => void;
    deleteNote: (id: string) => void;
    searchNotes: (query: string) => Note[];
}

export const useNotesStore = create<NotesState>()(
    persist(
        (set, get) => ({
            notes: [
                {
                    id: 'seed-1',
                    title: 'Neural Networks Overview',
                    content: 'Key concepts:\n- Perceptrons & activation functions\n- Backpropagation algorithm\n- Gradient descent optimization\n- Batch normalization\n- Dropout for regularization\n\nRemember: Loss function choice depends on task type (MSE for regression, Cross-entropy for classification)',
                    color: 'bg-cyan-500/10 border-cyan-500/30',
                    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 1 * 86400000).toISOString(),
                },
                {
                    id: 'seed-2',
                    title: 'Calculus II - Integration Techniques',
                    content: 'Methods to review:\n1. U-substitution\n2. Integration by parts (LIATE rule)\n3. Partial fractions\n4. Trigonometric substitution\n\nExam tip: Always check if the integral can be simplified first before applying complex methods.',
                    color: 'bg-violet-500/10 border-violet-500/30',
                    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
                },
                {
                    id: 'seed-3',
                    title: 'Hackathon Ideas 💡',
                    content: '- AI-powered study companion ✅ (MiroCortex!)\n- Smart campus navigation app\n- Peer tutoring marketplace\n- Automated lecture summarizer\n- Real-time collaboration whiteboard',
                    color: 'bg-amber-500/10 border-amber-500/30',
                    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
                },
                {
                    id: 'seed-4',
                    title: 'Data Structures - Quick Reference',
                    content: 'Time complexities:\n• Array: O(1) access, O(n) insert\n• Linked List: O(n) access, O(1) insert\n• Hash Map: O(1) average lookup\n• BST: O(log n) search/insert\n• Heap: O(log n) insert, O(1) peek\n\nSpace-time tradeoffs are key for interviews!',
                    color: 'bg-emerald-500/10 border-emerald-500/30',
                    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
                    updatedAt: new Date(Date.now() - 6 * 86400000).toISOString(),
                },
            ],

            addNote: (title, content = '') => {
                const note: Note = {
                    id: crypto.randomUUID(),
                    title,
                    content,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                set((s) => ({ notes: [note, ...s.notes] }));
                return note;
            },

            updateNote: (id, updates) => {
                set((s) => ({
                    notes: s.notes.map((n) =>
                        n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
                    ),
                }));
            },

            deleteNote: (id) => {
                set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
            },

            searchNotes: (query) => {
                const q = query.toLowerCase();
                return get().notes.filter(
                    (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
                );
            },
        }),
        { name: 'mirocortex-notes' }
    )
);
