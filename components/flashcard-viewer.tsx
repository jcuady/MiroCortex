"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCcw, Trash2, Zap, BookOpen, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Flashcard } from '@/lib/hooks/useFlashcards';

interface FlashcardViewerProps {
    flashcards: Flashcard[];
    onDelete?: (id: string) => void;
}

const difficultyConfig = [
    { label: 'Easy', color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/30' },
    { label: 'Medium', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/30' },
    { label: 'Hard', color: 'text-rose-400', bg: 'bg-rose-400/10', border: 'border-rose-400/30' },
];

export function FlashcardViewer({ flashcards, onDelete }: FlashcardViewerProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [direction, setDirection] = useState(0); // -1 left, 1 right

    // Reset index if flashcards change
    useEffect(() => {
        if (currentIndex >= flashcards.length) {
            setCurrentIndex(Math.max(0, flashcards.length - 1));
        }
    }, [flashcards.length, currentIndex]);

    const handleNext = useCallback(() => {
        if (flashcards.length <= 1) return;
        setIsFlipped(false);
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % flashcards.length);
    }, [flashcards.length]);

    const handlePrev = useCallback(() => {
        if (flashcards.length <= 1) return;
        setIsFlipped(false);
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    }, [flashcards.length]);

    const handleFlip = useCallback(() => {
        setIsFlipped((prev) => !prev);
    }, []);

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') handlePrev();
            else if (e.key === 'ArrowRight') handleNext();
            else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                handleFlip();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleNext, handlePrev, handleFlip]);

    if (flashcards.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <BookOpen className="w-12 h-12 text-zinc-700 mb-4" />
                <p className="text-zinc-500">No flashcards available</p>
            </div>
        );
    }

    const currentCard = flashcards[currentIndex];
    const diff = difficultyConfig[(currentCard?.difficulty || 2) - 1];
    const progress = ((currentIndex + 1) / flashcards.length) * 100;

    const handleDelete = () => {
        if (onDelete && currentCard) {
            onDelete(currentCard.id);
        }
    };

    return (
        <div className="flex flex-col items-center w-full max-w-2xl mx-auto space-y-8">
            {/* Progress Bar */}
            <div className="w-full">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                        <BookOpen className="w-3 h-3" />
                        Study Progress
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                        {currentIndex + 1} / {flashcards.length}
                    </span>
                </div>
                <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                        className="h-full bg-gradient-to-r from-white/40 to-white/80 rounded-full"
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                    />
                </div>
            </div>

            {/* Card Container */}
            <div
                className="relative w-full perspective-1000 cursor-pointer"
                style={{ minHeight: '320px' }}
                onClick={handleFlip}
            >
                <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                        key={currentIndex}
                        initial={{ opacity: 0, x: direction * 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: direction * -50 }}
                        transition={{ duration: 0.25 }}
                        className="w-full"
                        style={{ minHeight: '320px' }}
                    >
                        <motion.div
                            className="relative w-full preserve-3d"
                            animate={{ rotateY: isFlipped ? 180 : 0 }}
                            transition={{ duration: 0.5, type: 'spring', stiffness: 200, damping: 25 }}
                            style={{ minHeight: '320px' }}
                        >
                            {/* Front (Question) */}
                            <div
                                className="absolute inset-0 backface-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-900/90 via-black to-zinc-950 p-8 sm:p-10 flex flex-col"
                                style={{ minHeight: '320px' }}
                            >
                                {/* Card header */}
                                <div className="flex items-center justify-between mb-6">
                                    <span className="text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-medium">Question</span>
                                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${diff.color} ${diff.bg} ${diff.border}`}>
                                        {diff.label}
                                    </span>
                                </div>

                                {/* Question content */}
                                <div className="flex-1 flex items-center justify-center">
                                    <h2 className="text-xl sm:text-2xl font-light text-white leading-relaxed text-center">
                                        {currentCard.question}
                                    </h2>
                                </div>

                                {/* Hint */}
                                <div className="mt-6 flex items-center justify-center">
                                    <span className="text-[10px] text-zinc-700 uppercase tracking-wider flex items-center gap-1">
                                        <RotateCcw className="w-2.5 h-2.5" />
                                        Click or press Space to reveal
                                    </span>
                                </div>

                                {/* Decorative corner accents */}
                                <div className="absolute top-4 left-4 w-4 h-4 border-t border-l border-white/10 rounded-tl-sm" />
                                <div className="absolute bottom-4 right-4 w-4 h-4 border-b border-r border-white/10 rounded-br-sm" />
                            </div>

                            {/* Back (Answer) */}
                            <div
                                className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-white/20 bg-gradient-to-br from-white/[0.08] via-white/[0.04] to-transparent p-8 sm:p-10 flex flex-col"
                                style={{ minHeight: '320px' }}
                            >
                                {/* Card header */}
                                <div className="flex items-center justify-between mb-6">
                                    <span className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-medium flex items-center gap-1">
                                        <Zap className="w-2.5 h-2.5" />
                                        Answer
                                    </span>
                                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${diff.color} ${diff.bg} ${diff.border}`}>
                                        {diff.label}
                                    </span>
                                </div>

                                {/* Answer content */}
                                <div className="flex-1 flex items-center justify-center">
                                    <p className="text-lg sm:text-xl font-light text-white/90 leading-relaxed text-center">
                                        {currentCard.answer}
                                    </p>
                                </div>

                                {/* Hint */}
                                <div className="mt-6 flex items-center justify-center">
                                    <span className="text-[10px] text-zinc-700 uppercase tracking-wider flex items-center gap-1">
                                        <RotateCcw className="w-2.5 h-2.5" />
                                        Click to flip back
                                    </span>
                                </div>

                                {/* Decorative corner accents */}
                                <div className="absolute top-4 left-4 w-4 h-4 border-t border-l border-white/20 rounded-tl-sm" />
                                <div className="absolute bottom-4 right-4 w-4 h-4 border-b border-r border-white/20 rounded-br-sm" />
                            </div>
                        </motion.div>
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between w-full">
                <Button
                    variant="outline"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); handlePrev(); }}
                    disabled={flashcards.length <= 1}
                    className="border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all w-10 h-10 rounded-xl"
                >
                    <ChevronLeft className="w-4 h-4" />
                </Button>

                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); handleFlip(); }}
                        className="border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all w-10 h-10 rounded-xl"
                        title="Flip card (Space)"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </Button>
                    {onDelete && (
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={(e) => { e.stopPropagation(); handleDelete(); }}
                            className="border-red-500/10 bg-red-500/5 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all w-10 h-10 rounded-xl"
                            title="Delete flashcard"
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    )}
                </div>

                <Button
                    variant="outline"
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); handleNext(); }}
                    disabled={flashcards.length <= 1}
                    className="border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all w-10 h-10 rounded-xl"
                >
                    <ChevronRight className="w-4 h-4" />
                </Button>
            </div>

            {/* Keyboard hint */}
            <div className="flex items-center gap-4 text-[10px] text-zinc-700">
                <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-500">←</kbd>
                    <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-500">→</kbd>
                    Navigate
                </span>
                <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 bg-white/5 border border-white/10 rounded text-zinc-500">Space</kbd>
                    Flip
                </span>
            </div>
        </div>
    );
}
