"use client";

import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { useUsageLimits } from '@/lib/hooks/useUsageLimits';

export function NeuralLoadIndicator() {
    const { limits, loading, isAuthenticated } = useUsageLimits();

    // Don't show for authenticated users
    if (isAuthenticated || loading) return null;

    const { percentage, status, messages, uploads, maxMessages, maxUploads } = limits;

    const getColor = () => {
        switch (status) {
            case 'green': return 'from-emerald-500 to-green-500';
            case 'orange': return 'from-orange-500 to-yellow-500';
            case 'red': return 'from-red-500 to-pink-500';
            default: return 'from-emerald-500 to-green-500';
        }
    };

    return (
        <div className="p-4 border-t border-white/10 bg-black/40 backdrop-blur-md">
            <div className="space-y-2">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Zap className={`w-4 h-4 ${status === 'red' ? 'text-red-500 animate-pulse' : 'text-zinc-400'}`} />
                        <span className="text-xs font-medium text-zinc-400">Neural Load</span>
                    </div>
                    <span className="text-xs text-zinc-500">
                        {Math.round(percentage)}%
                    </span>
                </div>

                {/* Progress Bar */}
                <div className="relative h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                        className={`h-full bg-gradient-to-r ${getColor()}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                    {status === 'red' && (
                        <motion.div
                            className="absolute inset-0 bg-white/20"
                            animate={{ opacity: [0, 0.5, 0] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                        />
                    )}
                </div>

                {/* Usage Details */}
                <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-500">
                        Messages: <span className={status === 'red' ? 'text-red-400' : 'text-zinc-400'}>{messages}/{maxMessages}</span>
                    </span>
                    <span className="text-zinc-500">
                        Uploads: <span className={status === 'red' ? 'text-red-400' : 'text-zinc-400'}>{uploads}/{maxUploads}</span>
                    </span>
                </div>

                {/* Warning Message */}
                {status === 'red' && (
                    <motion.p
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-xs text-red-400 text-center"
                    >
                        Sign up to continue using VRAIN
                    </motion.p>
                )}
            </div>
        </div>
    );
}
