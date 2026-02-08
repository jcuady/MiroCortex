"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { FileText, MessageSquare, Eye, Calendar, AlertCircle, Share2, Copy, Check, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

interface ShareData {
    share: {
        id: string;
        title: string;
        resource_type: 'document' | 'conversation';
        permission: string;
        created_at: string;
        view_count: number;
    };
    resource: any;
}

export default function SharedPage() {
    const params = useParams();
    const token = params.token as string;

    const [data, setData] = useState<ShareData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        async function fetchShare() {
            try {
                const res = await fetch(`/api/share?token=${token}`);
                const json = await res.json();

                if (!res.ok) {
                    setError(json.error || 'Failed to load shared content');
                } else {
                    setData(json);
                }
            } catch (err: any) {
                setError('Failed to load shared content');
            } finally {
                setIsLoading(false);
            }
        }

        if (token) {
            fetchShare();
        }
    }, [token]);

    const copyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <div className="animate-pulse text-zinc-500">Loading...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center max-w-md"
                >
                    <div className="p-4 bg-red-500/10 rounded-full inline-block mb-4">
                        <AlertCircle className="w-8 h-8 text-red-400" />
                    </div>
                    <h1 className="text-xl font-light text-white mb-2">
                        {error === 'Share has expired' ? 'Link Expired' : 'Content Not Found'}
                    </h1>
                    <p className="text-sm text-zinc-500 mb-6">
                        {error === 'Share has expired'
                            ? 'This shared link has expired and is no longer accessible.'
                            : 'This shared content may have been removed or the link is invalid.'}
                    </p>
                    <Link href="/">
                        <Button variant="outline" className="border-white/20 text-white">
                            Go to VrainAI
                        </Button>
                    </Link>
                </motion.div>
            </div>
        );
    }

    const { share, resource } = data!;
    const isDocument = share.resource_type === 'document';
    const isConversation = share.resource_type === 'conversation';

    return (
        <div className="min-h-screen bg-black text-white">
            {/* Header */}
            <header className="border-b border-white/10 bg-zinc-950/80 backdrop-blur-lg sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-lg">
                            {isDocument ? (
                                <FileText className="w-5 h-5 text-cyan-400" />
                            ) : (
                                <MessageSquare className="w-5 h-5 text-purple-400" />
                            )}
                        </div>
                        <div>
                            <h1 className="text-lg font-medium truncate max-w-[200px] sm:max-w-none">
                                {share.title}
                            </h1>
                            <div className="flex items-center gap-3 text-xs text-zinc-500">
                                <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {formatDate(share.created_at)}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Eye className="w-3 h-3" />
                                    {share.view_count} views
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={copyLink}
                        className="flex items-center gap-2 px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm transition-colors"
                    >
                        {copied ? (
                            <>
                                <Check className="w-4 h-4 text-green-400" />
                                Copied!
                            </>
                        ) : (
                            <>
                                <Copy className="w-4 h-4" />
                                Copy Link
                            </>
                        )}
                    </button>
                </div>
            </header>

            {/* Content */}
            <main className="max-w-4xl mx-auto px-4 py-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {isDocument && (
                        <div className="bg-zinc-900/50 border border-white/10 rounded-xl p-6">
                            <div className="prose prose-invert max-w-none">
                                <pre className="whitespace-pre-wrap text-sm text-zinc-300 font-sans leading-relaxed">
                                    {resource.content}
                                </pre>
                            </div>
                        </div>
                    )}

                    {isConversation && resource.messages && (
                        <div className="space-y-4">
                            {resource.messages.map((msg: any) => (
                                <div
                                    key={msg.id}
                                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user'
                                                ? 'bg-cyan-500/20 text-white'
                                                : 'bg-zinc-800/50 text-zinc-200'
                                            }`}
                                    >
                                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        <span className="text-xs text-zinc-500 mt-2 block">
                                            {formatDate(msg.created_at)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className="mt-12 text-center border-t border-white/10 pt-8"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full text-xs text-zinc-400 mb-4">
                        <Share2 className="w-3 h-3" />
                        Shared via VrainAI
                    </div>
                    <h2 className="text-lg font-light text-white mb-2">
                        Build your own Second Brain
                    </h2>
                    <p className="text-sm text-zinc-500 mb-6 max-w-md mx-auto">
                        Upload documents, chat with your knowledge base, and visualize connections.
                    </p>
                    <Link href="/auth">
                        <Button className="bg-white text-black hover:bg-zinc-200">
                            Get Started Free
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                    </Link>
                </motion.div>
            </main>
        </div>
    );
}
