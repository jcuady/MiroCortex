"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle, XCircle, FileText } from 'lucide-react';

interface UploadProgressProps {
    isUploading: boolean;
    progress: number; // 0-100
    fileName?: string;
    status?: 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
    error?: string;
}

export function UploadProgress({
    isUploading,
    progress,
    fileName,
    status = 'uploading',
    error
}: UploadProgressProps) {
    return (
        <AnimatePresence>
            {isUploading && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-80"
                >
                    <div className="bg-black/90 backdrop-blur-xl rounded-xl border border-white/10 p-4 shadow-2xl">
                        {/* Header */}
                        <div className="flex items-center gap-3 mb-3">
                            <div className="p-2 bg-white/10 rounded-lg">
                                {status === 'complete' ? (
                                    <CheckCircle className="w-5 h-5 text-green-400" />
                                ) : status === 'error' ? (
                                    <XCircle className="w-5 h-5 text-red-400" />
                                ) : (
                                    <FileText className="w-5 h-5 text-white" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                    {fileName || 'Uploading file...'}
                                </p>
                                <p className="text-xs text-zinc-400">
                                    {status === 'uploading' && 'Uploading...'}
                                    {status === 'processing' && 'Processing with AI...'}
                                    {status === 'complete' && 'Complete!'}
                                    {status === 'error' && (error || 'Upload failed')}
                                </p>
                            </div>
                            {status !== 'complete' && status !== 'error' && (
                                <Loader2 className="w-5 h-5 text-zinc-400 animate-spin" />
                            )}
                        </div>

                        {/* Progress Bar */}
                        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <motion.div
                                className={`h-full rounded-full ${status === 'error'
                                    ? 'bg-red-500'
                                    : status === 'complete'
                                        ? 'bg-green-500'
                                        : 'bg-white'
                                    }`}
                                initial={{ width: 0 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.3 }}
                            />
                        </div>

                        {/* Percentage */}
                        <div className="flex justify-between mt-2">
                            <span className="text-xs text-zinc-500">
                                {status === 'processing' ? 'Analyzing content...' : ''}
                            </span>
                            <span className="text-xs font-medium text-zinc-400">
                                {progress}%
                            </span>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
