"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NeuralMap } from '@/components/neural-map';

interface BrainDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    refreshTrigger?: number;
}

export function BrainDrawer({ open, onOpenChange, refreshTrigger }: BrainDrawerProps) {
    return (
        <AnimatePresence>
            {open && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => onOpenChange(false)}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                    />

                    {/* Drawer */}
                    <motion.div
                        initial={{ x: '100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '100%' }}
                        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                        className="fixed right-0 top-0 bottom-0 w-full max-w-2xl bg-black/95 border-l border-white/10 z-50 flex flex-col"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-white/5 rounded-lg border border-white/10">
                                    <Brain className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-semibold text-white">Neural Map</h2>
                                    <p className="text-xs text-zinc-400">3D visualization of your knowledge</p>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onOpenChange(false)}
                                className="text-zinc-400 hover:text-white hover:bg-white/5"
                            >
                                <X className="w-5 h-5" />
                            </Button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 p-6">
                            <NeuralMap refreshTrigger={refreshTrigger} />
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-white/10 bg-black/40">
                            <p className="text-xs text-zinc-500 text-center">
                                Drag to rotate • Scroll to zoom • Hover nodes for details
                            </p>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}

// Toggle Button Component
export function BrainDrawerToggle({ onClick }: { onClick: () => void }) {
    return (
        <Button
            onClick={onClick}
            variant="ghost"
            size="sm"
            className="gap-2 text-zinc-400 hover:text-white hover:bg-white/5"
        >
            <Brain className="w-4 h-4" />
            <span className="hidden sm:inline">Neural Map</span>
        </Button>
    );
}
