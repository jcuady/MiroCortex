"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useBrain } from '@/lib/brain-context';
import { motion } from 'framer-motion';
import { Send, User, Bot, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AuthModal } from '@/components/auth-modal';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DottedSurface } from '@/components/ui/dotted-surface';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    attachment?: string;
    attachment_type?: 'image' | 'file';
}

export function ChatInterface() {
    const { toggleMemorySimulation, refreshChatTrigger, session } = useBrain();
    const scrollRef = useRef<HTMLDivElement>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Usage Limits (session managed by BrainProvider)
    const [messageCount, setMessageCount] = useState(0);
    const [showAuthModal, setShowAuthModal] = useState(false);

    // Check if user is authenticated (not anonymous/guest)
    const isAuthenticated = session && !session.user?.is_anonymous;

    // Initialize usage count from local storage (only for guests)
    useEffect(() => {
        if (!isAuthenticated) {
            const storedCount = localStorage.getItem('vrain_guest_count');
            if (storedCount) {
                setMessageCount(parseInt(storedCount));
            }
        }
    }, [isAuthenticated]);

    // Load initial messages from persistence
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const headers: HeadersInit = {};
                const { data: { session } } = await import('@/lib/supabase').then(m => m.createClient().auth.getSession());

                if (session?.access_token) {
                    headers['Authorization'] = `Bearer ${session.access_token}`;
                }

                const res = await fetch('/api/chat', { headers });
                if (!res.ok) {
                    if (res.status === 401) {
                        // Session might be expired or not ready, silence error or redirect
                        console.log("Chat history unauthorized - likely guest or session init delay.");
                        return;
                    }
                    throw new Error(`API Error: ${res.status}`);
                }
                const data = await res.json();
                if (Array.isArray(data)) {
                    setMessages(data);
                    // Scroll to bottom after loading
                    setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
                }
            } catch (err) {
                console.error("Failed to load chat history:", err);
            }
        };
        fetchHistory();
    }, [refreshChatTrigger]); // Reload when upload happens

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isLoading]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        // Guest Limit Check - SKIP for authenticated users
        if (!isAuthenticated) {
            if (messageCount >= 5) {
                setShowAuthModal(true);
                return;
            }

            // Increment Limit (only for guests)
            const newCount = messageCount + 1;
            setMessageCount(newCount);
            localStorage.setItem('vrain_guest_count', newCount.toString());
        }

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input
        };

        // Optimistic update
        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);
        toggleMemorySimulation();

        try {
            // ... (rest of fetch logic remains same)
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {})
                },
                body: JSON.stringify({ messages: newMessages }),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || 'Failed to fetch response');
            }

            if (!response.body) throw new Error('No response body');

            // Create placeholder assistant message
            const assistantMessageId = (Date.now() + 1).toString();
            setMessages(prev => [...prev, { id: assistantMessageId, role: 'assistant', content: '' }]);

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let accumulatedContent = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                accumulatedContent += chunk;

                // Update the last message (assistant) with new content
                setMessages(prev => prev.map(msg =>
                    msg.id === assistantMessageId
                        ? { ...msg, content: accumulatedContent }
                        : msg
                ));
            }

        } catch (error: any) {
            console.error("Chat error:", error);
            // Optionally add error message to chat
            const errorMessage: Message = {
                id: Date.now().toString(),
                role: 'assistant',
                content: "I encountered an error connecting to the brain."
            };
            setMessages(prev => [...prev, errorMessage]);

            // Toast Notification
            const { toast } = await import('sonner');
            toast.error("Communication Error", {
                description: error.message || "Failed to reach the brain.",
                action: {
                    label: "Retry",
                    onClick: () => handleSubmit(e)
                }
            });

            // Detailed Debug Log
            console.group("Chat Interface Error Debug");
            console.error("Error Message:", error.message);
            console.error("Stack:", error.stack);
            console.error("Session State:", session);
            console.groupEnd();
        } finally {
            setIsLoading(false);
            setTimeout(() => toggleMemorySimulation(), 3000); // Stop simulation
        }
    };

    return (
        <div className="flex flex-col h-full bg-black/95 text-white relative overflow-hidden">
            {/* [NEW] Background Dotted Surface */}
            <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
                <DottedSurface className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/80" />
            </div>

            {/* Header - Glassmorphic */}
            <div className="p-4 border-b border-white/5 bg-black/40 backdrop-blur-md sticky top-0 z-20 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <h2 className="text-sm font-medium text-zinc-400">Current Session</h2>
                    {(!session || session.user?.is_anonymous) && (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
                            <span className={`w-1.5 h-1.5 rounded-full ${messageCount >= 3 ? 'bg-red-500' : 'bg-emerald-500'}`} />
                            <span className="text-[10px] uppercase font-medium tracking-wide text-zinc-400">
                                Guest Limit: <span className="text-white">{messageCount}/3</span>
                            </span>
                        </div>
                    )}
                </div>
                {messages.length > 0 && <span className="text-xs text-zinc-600 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">RAG Active</span>}
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4 relative z-10 h-full overflow-y-auto">
                <div className="space-y-8 max-w-3xl mx-auto pb-8 pt-4 min-h-full">
                    {messages.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-2 mt-10"
                        >
                            {/* [NEW] Updated Copy */}
                            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-white mb-4">VRAIN</h1>
                            <p className="text-lg sm:text-xl text-zinc-400 font-light tracking-wide">Second Brain for your Data</p>

                            <div className="mt-8 grid grid-cols-2 gap-3 w-full max-w-md opacity-60">
                                <div className="p-4 border border-white/10 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer text-sm text-left">
                                    "Summarize my last uploaded PDF"
                                </div>
                                <div className="p-4 border border-white/10 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer text-sm text-left">
                                    "Find connections between..."
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                        >
                            <Avatar className="w-8 h-8 border border-white/10 shadow-lg">
                                {msg.role === 'user' ? (
                                    <AvatarFallback className="bg-zinc-800 text-white"><User className="w-4 h-4" /></AvatarFallback>
                                ) : (
                                    <AvatarFallback className="bg-white text-black"><Bot className="w-4 h-4" /></AvatarFallback>
                                )}
                            </Avatar>

                            <div className={`space-y-2 max-w-[80%]`}>
                                <div className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm backdrop-blur-sm
                                    ${msg.role === 'user'
                                        ? 'bg-zinc-800/80 text-white rounded-tr-sm border border-white/5'
                                        : 'bg-black/60 border border-white/10 text-zinc-100 rounded-tl-sm'
                                    }`}>
                                    {/* Attachment Rendering */}
                                    {msg.attachment && (
                                        <div className="mb-3">
                                            {msg.attachment_type === 'image' ? (
                                                <img
                                                    src={msg.attachment}
                                                    alt="Attachment"
                                                    className="max-w-full rounded-lg border border-white/10 max-h-64 object-cover"
                                                />
                                            ) : (
                                                <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                                                    <div className="p-2 bg-white/10 rounded">
                                                        <FileText className="w-5 h-5 text-white" />
                                                    </div>
                                                    <div className="text-xs text-zinc-300 truncate max-w-[150px]">
                                                        {msg.content.replace('Uploaded: ', '')}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent">
                                        <ReactMarkdown
                                            remarkPlugins={[remarkGfm]}
                                            components={{
                                                p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                                a: ({ node, ...props }) => <a className="text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
                                                ul: ({ node, ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                                ol: ({ node, ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                                li: ({ node, ...props }) => <li className="mb-0.5" {...props} />,
                                                code: ({ node, className, children, ...props }: any) => {
                                                    const match = /language-(\w+)/.exec(className || '')
                                                    return !props.inline && match ? (
                                                        <div className="relative rounded-md border border-white/10 bg-black/50 p-3 my-3 overflow-x-auto">
                                                            <code className={className} {...props}>
                                                                {children}
                                                            </code>
                                                        </div>
                                                    ) : (
                                                        <code className="bg-white/10 rounded px-1 py-0.5 text-xs font-mono" {...props}>
                                                            {children}
                                                        </code>
                                                    )
                                                },
                                            }}
                                        >
                                            {msg.content}
                                        </ReactMarkdown>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    ))}

                    {isLoading && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                            <Avatar className="w-8 h-8 border border-white/10 bg-white text-black">
                                <AvatarFallback><Bot className="w-4 h-4" /></AvatarFallback>
                            </Avatar>
                            <div className="p-4 rounded-2xl rounded-tl-sm bg-black/40 border border-white/10 flex gap-1 items-center h-12">
                                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce"></span>
                            </div>
                        </motion.div>
                    )}
                    <div ref={scrollRef} />
                </div>
            </ScrollArea>

            {/* Input Area - Glassmorphic */}
            <div className="p-6 bg-gradient-to-t from-black via-black/80 to-transparent relative z-20">
                <div className="max-w-3xl mx-auto relative group">
                    {/* Glow effect */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-white/10 to-transparent rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>

                    <form onSubmit={handleSubmit} className="relative">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask Vrain about your notes..."
                            className="bg-black/60 border-white/10 text-white pl-6 pr-14 py-7 rounded-xl focus-visible:ring-1 focus-visible:ring-white/20 transition-all font-light placeholder:text-zinc-500 backdrop-blur-xl shadow-2xl"
                        />
                        <Button
                            type="submit"
                            size="icon"
                            disabled={isLoading || !input.trim()}
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white text-black hover:bg-zinc-200 transition-colors shadow-lg hover:shadow-white/20"
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                    </form>
                </div>
                <div className="text-center mt-3">
                    <p className="text-[10px] text-zinc-600 font-medium tracking-wide">VRAIN // CONNECTED</p>
                </div>
            </div>

            <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} />
        </div>
    );
}
