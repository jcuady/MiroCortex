"use client";

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { useFlashcardsStore, Deck, Flashcard } from "@/lib/stores/flashcardsStore";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Brain, X, Trash2, RotateCcw, ChevronLeft, ChevronRight, Edit3, Layers, FileText, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Mode = 'decks' | 'manage' | 'study';

// Simulated uploaded documents for demo
const DEMO_DOCUMENTS = [
    {
        id: 'doc-1',
        title: 'Machine Learning Fundamentals.pdf',
        subject: 'Machine Learning',
        cards: [
            { q: 'What is supervised learning?', a: 'A type of ML where the model learns from labeled training data. The algorithm learns a mapping function from inputs to outputs, using examples of input-output pairs.', d: 2 as const },
            { q: 'What is the bias-variance tradeoff?', a: 'Bias is error from overly simplistic models (underfitting). Variance is error from overly complex models (overfitting). The tradeoff is finding the sweet spot between the two for optimal generalization.', d: 3 as const },
            { q: 'What are the types of neural network layers?', a: 'Input layer: receives raw data\nHidden layers: perform computations and feature extraction\nOutput layer: produces final prediction\n\nCommon types: Dense, Convolutional, Recurrent, Attention', d: 2 as const },
            { q: 'What is gradient descent?', a: 'An optimization algorithm that iteratively adjusts parameters to minimize a loss function. It calculates the gradient (slope) and moves in the direction that reduces error. Variants: SGD, Mini-batch, Adam.', d: 2 as const },
            { q: 'What is overfitting and how do you prevent it?', a: 'When a model performs well on training data but poorly on unseen data. Prevention: regularization (L1/L2), dropout, data augmentation, early stopping, cross-validation.', d: 1 as const },
        ],
    },
    {
        id: 'doc-2',
        title: 'Introduction to Psychology.pdf',
        subject: 'Psychology',
        cards: [
            { q: 'What are the 5 stages of grief (Kübler-Ross model)?', a: '1. Denial\n2. Anger\n3. Bargaining\n4. Depression\n5. Acceptance\n\nNote: Not everyone experiences all stages or in this order.', d: 1 as const },
            { q: 'What is classical conditioning?', a: 'A learning process where a neutral stimulus becomes associated with a meaningful stimulus. Discovered by Pavlov. Example: dog salivates (response) at bell (conditioned stimulus) after being paired with food.', d: 2 as const },
            { q: 'What is cognitive dissonance?', a: 'The mental discomfort experienced when holding two contradictory beliefs or when behavior contradicts beliefs. People tend to resolve it by changing beliefs, adding consonant elements, or reducing importance of the conflict.', d: 2 as const },
            { q: 'What is Maslow\'s hierarchy of needs?', a: 'Bottom to top:\n1. Physiological (food, water)\n2. Safety (security, stability)\n3. Love/belonging (relationships)\n4. Esteem (achievement, respect)\n5. Self-actualization (reaching potential)', d: 1 as const },
        ],
    },
    {
        id: 'doc-3',
        title: 'Organic Chemistry Notes.pdf',
        subject: 'Organic Chemistry',
        cards: [
            { q: 'What is an SN1 reaction?', a: 'A two-step nucleophilic substitution: (1) the leaving group departs forming a carbocation, (2) the nucleophile attacks. Favored by: tertiary substrates, polar protic solvents, weak nucleophiles.', d: 3 as const },
            { q: 'What is the difference between SN1 and SN2?', a: 'SN1: two-step, carbocation intermediate, racemization, 3° substrates\nSN2: one-step, concerted, inversion of configuration, 1° substrates\n\nSN2 rate = k[substrate][nucleophile]\nSN1 rate = k[substrate]', d: 3 as const },
            { q: 'What are functional groups in organic chemistry?', a: 'Common groups:\n• Hydroxyl (-OH): alcohols\n• Carbonyl (C=O): aldehydes, ketones\n• Carboxyl (-COOH): carboxylic acids\n• Amino (-NH₂): amines\n• Ester (-COO-): esters', d: 1 as const },
        ],
    },
];

export default function FlashcardsPage() {
    const { decks, cards, addDeck, deleteDeck, addCard, deleteCard, getCardsByDeck } = useFlashcardsStore();

    const [mode, setMode] = useState<Mode>('decks');
    const [activeDeckId, setActiveDeckId] = useState<string | null>(null);

    // Create deck
    const [showCreateDeck, setShowCreateDeck] = useState(false);
    const [newDeckName, setNewDeckName] = useState('');

    // Create card
    const [showCreateCard, setShowCreateCard] = useState(false);
    const [newQuestion, setNewQuestion] = useState('');
    const [newAnswer, setNewAnswer] = useState('');

    // Study
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);

    // Generate from document
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    const activeDeck = decks.find(d => d.id === activeDeckId);
    const activeCards = activeDeckId ? getCardsByDeck(activeDeckId) : [];

    const handleCreateDeck = () => {
        if (!newDeckName.trim()) { toast.error('Deck name is required'); return; }
        const deck = addDeck(newDeckName.trim());
        setNewDeckName('');
        setShowCreateDeck(false);
        setActiveDeckId(deck.id);
        setMode('manage');
        toast.success('Deck created!');
    };

    const handleCreateCard = () => {
        if (!newQuestion.trim() || !newAnswer.trim()) { toast.error('Both question and answer required'); return; }
        if (!activeDeckId) return;
        addCard(activeDeckId, newQuestion.trim(), newAnswer.trim());
        setNewQuestion('');
        setNewAnswer('');
        toast.success('Card added!');
    };

    const handleStartStudy = (deckId: string) => {
        setActiveDeckId(deckId);
        setCurrentIndex(0);
        setIsFlipped(false);
        setMode('study');
    };

    const handleNext = () => {
        if (currentIndex < activeCards.length - 1) {
            setCurrentIndex(i => i + 1);
            setIsFlipped(false);
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(i => i - 1);
            setIsFlipped(false);
        }
    };

    const handleDeleteDeck = (id: string) => {
        deleteDeck(id);
        if (activeDeckId === id) {
            setActiveDeckId(null);
            setMode('decks');
        }
        toast.success('Deck deleted');
    };

    const handleGenerateFromDoc = async (doc: typeof DEMO_DOCUMENTS[0]) => {
        setIsGenerating(true);
        await new Promise(resolve => setTimeout(resolve, 2000));
        const deck = addDeck(`${doc.subject} (from ${doc.title.replace('.pdf', '')})`);
        for (let i = 0; i < doc.cards.length; i++) {
            await new Promise(resolve => setTimeout(resolve, 300));
            addCard(deck.id, doc.cards[i].q, doc.cards[i].a, doc.cards[i].d);
        }
        setIsGenerating(false);
        setShowGenerateModal(false);
        setActiveDeckId(deck.id);
        setMode('manage');
        toast.success(`Generated ${doc.cards.length} cards from ${doc.title}! 🎉`);
    };

    return (
        <div className="flex h-screen bg-[var(--background)] overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-y-auto md:pl-64">
                <div className="flex flex-col min-h-full w-full max-w-5xl mx-auto px-6 py-8">
                    {/* Header */}
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                        <div className="flex items-center justify-between flex-wrap gap-4">
                            <div>
                                <h1 className="text-3xl font-light text-[var(--foreground)] tracking-wide mb-1">Flashcards</h1>
                                <p className="text-[var(--muted-foreground)] text-sm">Create and study flashcard decks — stored locally</p>
                            </div>
                            <div className="flex gap-2">
                                {mode !== 'decks' && (
                                    <Button onClick={() => { setMode('decks'); setActiveDeckId(null); }} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">
                                        <ChevronLeft className="w-3.5 h-3.5 mr-1" /> All Decks
                                    </Button>
                                )}
                                <Button onClick={() => setShowGenerateModal(true)} className="bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white rounded-xl text-xs font-medium border-0 shadow-lg shadow-violet-500/20">
                                    <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Generate from Document
                                </Button>
                                <Button onClick={() => setShowCreateDeck(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs font-medium shadow-md">
                                    <Plus className="w-3.5 h-3.5 mr-1.5" /> New Deck
                                </Button>
                            </div>
                        </div>
                    </motion.div>

                    {/* Generate from Document Modal */}
                    <AnimatePresence>
                        {showGenerateModal && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => !isGenerating && setShowGenerateModal(false)}>
                                <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl bg-[var(--popover)] border border-[var(--border)] rounded-2xl p-6 space-y-6 max-h-[80vh] overflow-y-auto shadow-2xl">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-gradient-to-br from-violet-500/20 to-cyan-500/20 rounded-xl">
                                                <Sparkles className="w-5 h-5 text-violet-500" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-medium text-[var(--foreground)]">Generate Flashcards from Document</h3>
                                                <p className="text-[10px] text-[var(--muted-foreground)]">AI will analyze the document and create study cards</p>
                                            </div>
                                        </div>
                                        {!isGenerating && (
                                            <button onClick={() => setShowGenerateModal(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"><X className="w-4 h-4" /></button>
                                        )}
                                    </div>

                                    {isGenerating ? (
                                        <div className="py-12 flex flex-col items-center gap-4">
                                            <div className="relative">
                                                <Loader2 className="w-10 h-10 text-violet-500 animate-spin" />
                                                <Sparkles className="w-4 h-4 text-cyan-500 absolute -top-1 -right-1 animate-pulse" />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-sm text-[var(--foreground)] mb-1">Analyzing document...</p>
                                                <p className="text-[10px] text-[var(--muted-foreground)]">Extracting key concepts and generating Q&A pairs</p>
                                            </div>
                                            <div className="w-48 bg-[var(--muted)] rounded-full h-1.5 overflow-hidden">
                                                <motion.div className="h-full bg-gradient-to-r from-violet-500 to-cyan-500 rounded-full" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2, ease: 'easeInOut' }} />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <p className="text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">Select a document</p>
                                            {DEMO_DOCUMENTS.map((doc) => (
                                                <button key={doc.id} onClick={() => handleGenerateFromDoc(doc)} className="w-full flex items-center gap-4 p-4 bg-[var(--card)] border border-[var(--border)] rounded-xl hover:border-violet-500/30 hover:bg-violet-50 dark:hover:bg-violet-500/5 transition-all text-left group">
                                                    <div className="p-2.5 bg-[var(--accent)] rounded-lg group-hover:bg-violet-100 dark:group-hover:bg-violet-500/10 transition-colors">
                                                        <FileText className="w-5 h-5 text-[var(--muted-foreground)] group-hover:text-violet-500 transition-colors" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm text-[var(--card-foreground)] font-medium truncate">{doc.title}</p>
                                                        <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">{doc.cards.length} cards will be generated · {doc.subject}</p>
                                                    </div>
                                                    <Sparkles className="w-4 h-4 text-[var(--muted-foreground)] group-hover:text-violet-500 transition-colors shrink-0" />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Create Deck */}
                    <AnimatePresence>
                        {showCreateDeck && (
                            <motion.div initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -10, height: 0 }} className="mb-6 overflow-hidden">
                                <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium text-[var(--card-foreground)] flex items-center gap-2"><Layers className="w-3.5 h-3.5" /> New Deck</h3>
                                        <button onClick={() => setShowCreateDeck(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]"><X className="w-4 h-4" /></button>
                                    </div>
                                    <Input value={newDeckName} onChange={(e) => setNewDeckName(e.target.value)} placeholder="Deck name..." className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl placeholder:text-[var(--muted-foreground)]" onKeyDown={(e) => e.key === 'Enter' && handleCreateDeck()} />
                                    <div className="flex gap-2">
                                        <Button onClick={handleCreateDeck} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs">Create</Button>
                                        <Button onClick={() => setShowCreateDeck(false)} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">Cancel</Button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* === DECKS VIEW === */}
                    {mode === 'decks' && (
                        <>
                            {decks.length === 0 ? (
                                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center text-center py-20">
                                    <div className="p-6 bg-[var(--card)] rounded-full mb-6 border border-[var(--border)] shadow-sm">
                                        <Brain className="w-10 h-10 text-[var(--muted-foreground)]" />
                                    </div>
                                    <h2 className="text-lg font-light text-[var(--foreground)] mb-2">No decks yet</h2>
                                    <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6">Create a deck manually or generate one from your uploaded documents.</p>
                                    <div className="flex gap-3">
                                        <Button onClick={() => setShowGenerateModal(true)} className="bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 text-white rounded-xl text-xs border-0">
                                            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Generate from Document
                                        </Button>
                                        <Button onClick={() => setShowCreateDeck(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs shadow-md">
                                            <Plus className="w-3.5 h-3.5 mr-1.5" /> Create Deck
                                        </Button>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {decks.map((deck, i) => {
                                        const deckCards = getCardsByDeck(deck.id);
                                        return (
                                            <motion.div key={deck.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                                                className="group bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 hover:border-[var(--primary)]/50 transition-all shadow-sm hover:shadow-md"
                                            >
                                                <div className="flex items-start justify-between mb-4">
                                                    <div>
                                                        <h3 className="text-sm font-medium text-[var(--card-foreground)] mb-1">{deck.name}</h3>
                                                        <p className="text-[10px] text-[var(--muted-foreground)]">{deckCards.length} card{deckCards.length !== 1 ? 's' : ''}</p>
                                                    </div>
                                                    <button onClick={() => handleDeleteDeck(deck.id)} className="opacity-0 group-hover:opacity-100 text-[var(--muted-foreground)] hover:text-red-500 transition-all">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                                <div className="flex gap-2">
                                                    <button onClick={() => { setActiveDeckId(deck.id); setMode('manage'); }} className="flex-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] bg-[var(--accent)] hover:bg-[var(--accent)]/80 px-3 py-2 rounded-xl transition-all">
                                                        <Edit3 className="w-3 h-3 inline mr-1" /> Manage
                                                    </button>
                                                    <button onClick={() => handleStartStudy(deck.id)} disabled={deckCards.length === 0} className="flex-1 text-xs text-[var(--primary-foreground)] bg-[var(--primary)] hover:bg-[var(--primary)]/90 px-3 py-2 rounded-xl transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                                                        <Brain className="w-3 h-3 inline mr-1" /> Study
                                                    </button>
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </motion.div>
                            )}
                        </>
                    )}

                    {/* === MANAGE VIEW === */}
                    {mode === 'manage' && activeDeck && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-light text-[var(--foreground)]">{activeDeck.name} <span className="text-[var(--muted-foreground)] text-sm ml-2">({activeCards.length} cards)</span></h2>
                                <div className="flex gap-2">
                                    <Button onClick={() => setShowCreateCard(!showCreateCard)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs shadow-md">
                                        <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Card
                                    </Button>
                                    <Button onClick={() => handleStartStudy(activeDeck.id)} disabled={activeCards.length === 0} className="bg-violet-600/10 hover:bg-violet-600/20 text-violet-600 dark:text-violet-400 rounded-xl text-xs border-0 disabled:opacity-30">
                                        <Brain className="w-3.5 h-3.5 mr-1.5" /> Study
                                    </Button>
                                </div>
                            </div>

                            <AnimatePresence>
                                {showCreateCard && (
                                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                                        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4 shadow-sm">
                                            <h3 className="text-sm font-medium text-[var(--card-foreground)]">New Card</h3>
                                            <div>
                                                <Label className="text-[var(--muted-foreground)] text-[10px] uppercase tracking-wider mb-1.5 block">Question</Label>
                                                <textarea value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} rows={2} placeholder="Enter question..." className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)] resize-none" />
                                            </div>
                                            <div>
                                                <Label className="text-[var(--muted-foreground)] text-[10px] uppercase tracking-wider mb-1.5 block">Answer</Label>
                                                <textarea value={newAnswer} onChange={(e) => setNewAnswer(e.target.value)} rows={2} placeholder="Enter answer..." className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)] resize-none" />
                                            </div>
                                            <div className="flex gap-2">
                                                <Button onClick={handleCreateCard} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs">Add Card</Button>
                                                <Button onClick={() => setShowCreateCard(false)} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">Cancel</Button>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {activeCards.length === 0 ? (
                                <div className="text-center py-12 text-[var(--muted-foreground)] text-sm">No cards yet. Add your first card above!</div>
                            ) : (
                                <div className="space-y-2">
                                    {activeCards.map((card) => (
                                        <div key={card.id} className="group flex items-start justify-between bg-[var(--card)] border border-[var(--border)] rounded-xl px-4 py-3 hover:border-[var(--primary)]/30 transition-all shadow-sm">
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm text-[var(--card-foreground)] font-medium truncate">{card.question}</p>
                                                <p className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">{card.answer}</p>
                                            </div>
                                            <button onClick={() => { deleteCard(card.id); toast.success('Card deleted'); }} className="ml-3 opacity-0 group-hover:opacity-100 text-[var(--muted-foreground)] hover:text-red-500 transition-all shrink-0">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* === STUDY VIEW === */}
                    {mode === 'study' && activeDeck && activeCards.length > 0 && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col items-center justify-center">
                            <p className="text-[var(--muted-foreground)] text-xs uppercase tracking-wider mb-2">{activeDeck.name}</p>
                            <p className="text-[var(--muted-foreground)] text-[10px] mb-6">{currentIndex + 1} / {activeCards.length}</p>

                            <div className="w-full max-w-lg perspective-1000 mb-6" style={{ perspective: '1000px' }}>
                                <motion.div onClick={() => setIsFlipped(!isFlipped)} className="relative w-full h-64 cursor-pointer" animate={{ rotateY: isFlipped ? 180 : 0 }} transition={{ duration: 0.5 }} style={{ transformStyle: 'preserve-3d' }}>
                                    <div className="absolute inset-0 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 flex flex-col items-center justify-center backface-hidden shadow-lg" style={{ backfaceVisibility: 'hidden' }}>
                                        <span className="text-[10px] text-violet-500 uppercase tracking-wider mb-4">Question</span>
                                        <p className="text-lg text-[var(--card-foreground)] text-center leading-relaxed">{activeCards[currentIndex]?.question}</p>
                                        <span className="text-[10px] text-[var(--muted-foreground)] mt-4">Click to reveal</span>
                                    </div>
                                    <div className="absolute inset-0 bg-[var(--card)] border border-emerald-500/20 rounded-2xl p-8 flex flex-col items-center justify-center backface-hidden shadow-lg" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                                        <span className="text-[10px] text-emerald-500 uppercase tracking-wider mb-4">Answer</span>
                                        <p className="text-lg text-[var(--card-foreground)] text-center leading-relaxed whitespace-pre-line">{activeCards[currentIndex]?.answer}</p>
                                    </div>
                                </motion.div>
                            </div>

                            <div className="flex gap-3">
                                <Button onClick={handlePrev} disabled={currentIndex === 0} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl disabled:opacity-30">
                                    <ChevronLeft className="w-4 h-4" />
                                </Button>
                                <Button onClick={() => { setIsFlipped(false); setCurrentIndex(0); }} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">
                                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Restart
                                </Button>
                                <Button onClick={handleNext} disabled={currentIndex === activeCards.length - 1} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl disabled:opacity-30">
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </main>
        </div>
    );
}
