"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { motion } from 'framer-motion';
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DottedSurface } from '@/components/ui/dotted-surface';
import { MiroCortexNavbar } from '@/components/ui/mirocortex-navbar';

export default function WelcomePage() {
    const router = useRouter();
    const [userName, setUserName] = useState<string>('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkUser = async () => {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (user) {
                const firstName = user.user_metadata?.first_name || 'there';
                setUserName(firstName);
            }
            setLoading(false);
        };
        checkUser();
    }, []);

    const handleProceed = () => {
        router.push('/chat');
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white relative overflow-hidden">
            {/* Background */}
            <div className="absolute inset-0 z-0">
                <DottedSurface className="h-full w-full opacity-30" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/80 to-black" />
            </div>

            {/* Navbar */}
            <MiroCortexNavbar />

            {/* Content */}
            <div className="relative z-10 flex items-center justify-center min-h-screen px-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="max-w-2xl w-full text-center"
                >
                    {/* Success Icon */}
                    <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                        className="flex justify-center mb-8"
                    >
                        <div className="relative">
                            <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
                            <CheckCircle2 className="w-24 h-24 text-emerald-500 relative" strokeWidth={1.5} />
                        </div>
                    </motion.div>

                    {/* Welcome Message */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="space-y-4 mb-12"
                    >
                        <h1 className="text-5xl sm:text-6xl font-black tracking-tight">
                            Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-zinc-400">MiroCortex</span>
                        </h1>
                        <p className="text-xl text-zinc-400 font-light">
                            {userName ? `Hey ${userName}! ` : ''}Your account is verified and ready to go.
                        </p>
                        <p className="text-sm text-zinc-500 max-w-md mx-auto">
                            Your second brain is now active. Upload documents, ask questions, and let AI help you remember everything.
                        </p>
                    </motion.div>

                    {/* Features Grid */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="grid grid-cols-3 gap-4 mb-12 max-w-xl mx-auto"
                    >
                        {[
                            { icon: '📄', label: 'Upload Documents' },
                            { icon: '🤖', label: 'AI Analysis' },
                            { icon: '🔍', label: 'Smart Search' }
                        ].map((feature, i) => (
                            <div
                                key={i}
                                className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm"
                            >
                                <div className="text-3xl mb-2">{feature.icon}</div>
                                <div className="text-xs text-zinc-400">{feature.label}</div>
                            </div>
                        ))}
                    </motion.div>

                    {/* CTA Button */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                    >
                        <Button
                            onClick={handleProceed}
                            size="lg"
                            className="group relative bg-white text-black hover:bg-zinc-200 px-8 py-6 text-lg font-semibold rounded-xl transition-all duration-300 hover:scale-105"
                        >
                            <span className="flex items-center gap-3">
                                <Sparkles className="w-5 h-5" />
                                Proceed to Chat
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </span>
                        </Button>
                    </motion.div>

                    {/* Subtle hint */}
                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                        className="mt-8 text-xs text-zinc-600"
                    >
                        You can access your brain anytime at{' '}
                        <span className="text-zinc-400 font-mono">/chat</span>
                    </motion.p>
                </motion.div>
            </div>
        </div>
    );
}
