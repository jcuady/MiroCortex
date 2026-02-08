"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, Image as ImageIcon, File } from 'lucide-react';

interface DropZoneOverlayProps {
    isVisible: boolean;
    isDragActive?: boolean;
}

export function DropZoneOverlay({ isVisible, isDragActive }: DropZoneOverlayProps) {
    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center pointer-events-none"
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="flex flex-col items-center gap-6"
                    >
                        {/* Animated upload icon */}
                        <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                            className="relative"
                        >
                            <div className="w-24 h-24 rounded-2xl bg-white/10 border-2 border-dashed border-white/30 flex items-center justify-center">
                                <Upload className="w-10 h-10 text-white" />
                            </div>

                            {/* Floating file icons */}
                            <motion.div
                                animate={{ rotate: [0, 10, 0, -10, 0] }}
                                transition={{ duration: 2, repeat: Infinity }}
                                className="absolute -top-3 -left-3 p-2 bg-blue-500/20 rounded-lg border border-blue-500/30"
                            >
                                <FileText className="w-4 h-4 text-blue-400" />
                            </motion.div>

                            <motion.div
                                animate={{ rotate: [0, -10, 0, 10, 0] }}
                                transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                                className="absolute -top-3 -right-3 p-2 bg-purple-500/20 rounded-lg border border-purple-500/30"
                            >
                                <ImageIcon className="w-4 h-4 text-purple-400" />
                            </motion.div>

                            <motion.div
                                animate={{ rotate: [0, 5, 0, -5, 0] }}
                                transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                                className="absolute -bottom-3 -right-2 p-2 bg-green-500/20 rounded-lg border border-green-500/30"
                            >
                                <File className="w-4 h-4 text-green-400" />
                            </motion.div>
                        </motion.div>

                        {/* Text */}
                        <div className="text-center">
                            <h3 className="text-2xl font-bold text-white mb-2">
                                Drop your files here
                            </h3>
                            <p className="text-zinc-400 text-sm">
                                PDF, Images, Text, Word documents
                            </p>
                        </div>

                        {/* Supported formats */}
                        <div className="flex gap-2 mt-2">
                            {['PDF', 'PNG', 'JPG', 'TXT', 'DOCX', 'CSV'].map((format) => (
                                <span
                                    key={format}
                                    className="px-2 py-1 text-xs font-medium text-zinc-400 bg-white/5 rounded border border-white/10"
                                >
                                    {format}
                                </span>
                            ))}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
