"use client";

import { useState, useRef } from 'react';
import { AuthModal } from "@/components/auth-modal";
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useBrain } from '@/lib/brain-context';
import { useConversations } from '@/lib/hooks/useConversations';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Brain,
    Cpu,
    Database,
    Search,
    History,
    Settings,
    Upload,
    ChevronLeft,
    ChevronRight,
    Loader2,
    FileText,
    Image as ImageIcon,
    LogOut,
    MessageSquare,
    Trash2,
    Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NeuralLoadIndicator } from '@/components/neural-load-indicator';

export function Sidebar() {
    const { documents, memorySimulationEnabled, toggleMemorySimulation, uploadFile, isUploading, addMessage, session, clearChat, currentConversationId, setCurrentConversationId } = useBrain();
    const [isOpen, setIsOpen] = useState(false);
    const [isAuthModalOpen, setAuthModalOpen] = useState(false);
    const pathname = usePathname();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Get user ID for conversations
    const userId = session?.user?.id;
    const { conversations, createConversation, deleteConversation, loadConversation, formatRelativeTime, isLoading: conversationsLoading } = useConversations(userId);

    // Check if user is authenticated (not anonymous/guest)
    const isAuthenticated = session && !session.user?.is_anonymous;

    const handleSignOut = async () => {
        const { createClient } = await import('@/lib/supabase');
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = '/';
    };

    const handleFileUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
        const file = ev.target.files?.[0];
        if (!file) return;

        const isAuthenticated = session && !session.user?.is_anonymous;

        // Guests must sign in to upload
        if (!isAuthenticated) {
            setAuthModalOpen(true);
            toast.error('Sign in required', {
                description: 'Please sign in to upload documents',
                style: { background: '#000', color: '#fff', border: '1px solid #333', borderColor: 'orange' }
            });
            ev.target.value = '';
            return;
        }

        // 1. Optimistic UI Update in Chat
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                addMessage({
                    id: Date.now().toString(),
                    role: 'user',
                    content: `Uploaded: ${file.name}`,
                    attachment: e.target?.result as string,
                    attachmentType: 'image'
                });
            };
            reader.readAsDataURL(file);
        } else {
            addMessage({
                id: Date.now().toString(),
                role: 'user',
                content: `Uploaded document: ${file.name}`,
                attachment: 'true',
                attachmentType: 'file'
            });
        }

        try {
            const result = await uploadFile(file);

            // 2. Show Assistant Response with analysis/summary
            addMessage({
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `I've analyzed ${file.name}.\n\nSummary/Extraction:\n${result.summary || result.content.slice(0, 200) + '...'}`
            });

            toast.success("Document analyzed", {
                description: `${file.name} processed successfully.`,
                style: { background: '#000', color: '#fff', border: '1px solid #333' }
            });
        } catch (error: any) {
            toast.error(error.message || "Failed to upload file", {
                style: { background: '#000', color: '#fff', border: '1px solid #333', borderColor: 'red' }
            });
            console.error(error);
            addMessage({
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `Error processing ${file.name}. Please try again.`
            });
        } finally {
            ev.target.value = ''; // Reset
        }
    };

    return (
        <>
            <AuthModal open={isAuthModalOpen} onOpenChange={setAuthModalOpen} />
            <AnimatePresence>
                {!isOpen && (
                    <motion.aside
                        initial={{ x: -300 }}
                        animate={{ x: 0 }}
                        exit={{ x: -300 }}
                        className="w-64 border-r border-white/5 h-screen bg-black/50 backdrop-blur-xl flex flex-col fixed left-0 top-0 z-40 hidden md:flex shadow-2xl shadow-black/50"
                    >
                        {/* Header */}
                        <div className="p-6 flex items-center justify-between border-b border-white/5 bg-white/[0.02]">
                            <div className="flex items-center gap-3">
                                <div className="relative">
                                    <Brain className="w-8 h-8 text-white relative z-10" />
                                    {memorySimulationEnabled && (
                                        <motion.div
                                            layoutId="brain-glow"
                                            className="absolute inset-0 bg-cyan-500/50 blur-lg rounded-full z-0"
                                            animate={{ opacity: [0.5, 1, 0.5] }}
                                            transition={{ duration: 2, repeat: Infinity }}
                                        />
                                    )}
                                </div>
                                <span className="font-bold text-xl tracking-tight text-white">VRAIN</span>
                            </div>
                            <ThemeToggle />
                        </div>

                        <nav className="flex-1 flex flex-col">
                            {/* Navigation */}
                            <div className="px-4 pt-6 pb-4">
                                <div className="space-y-1">
                                    <SidebarItem icon={MessageSquare} label="Chat" href="/chat" active={pathname === '/chat'} />
                                    <SidebarItem icon={Cpu} label="Mind" href="/mind" active={pathname === '/mind'} />
                                    <SidebarItem icon={Database} label="Memory" href="/memory" active={pathname === '/memory'} />
                                    <SidebarItem icon={History} label="Network" href="/network" active={pathname === '/network'} />
                                </div>
                            </div>

                            {/* Recent Chats */}
                            {session && !session.user?.is_anonymous && (
                                <div className="px-4 mb-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                            Recent Chats
                                        </h3>
                                        <button
                                            onClick={async () => {
                                                const id = await createConversation();
                                                if (id) {
                                                    setCurrentConversationId(id);
                                                    clearChat();
                                                }
                                            }}
                                            className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors flex items-center gap-1"
                                            title="New Chat"
                                        >
                                            <Plus className="w-3 h-3" />
                                        </button>
                                    </div>
                                    <div className="space-y-1 max-h-48 overflow-y-auto">
                                        {conversationsLoading ? (
                                            <div className="flex items-center justify-center py-2">
                                                <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                                            </div>
                                        ) : conversations.length === 0 ? (
                                            <div className="px-3 py-2 text-xs text-zinc-600 italic">
                                                No conversations yet
                                            </div>
                                        ) : (
                                            conversations.map((conv) => (
                                                <div
                                                    key={conv.id}
                                                    className={cn(
                                                        "w-full text-left px-3 py-2 rounded-lg text-sm transition-all group flex items-center justify-between gap-2",
                                                        currentConversationId === conv.id
                                                            ? "bg-white/10 text-white"
                                                            : "text-zinc-400 hover:text-white hover:bg-white/5"
                                                    )}
                                                >
                                                    <button
                                                        onClick={() => {
                                                            setCurrentConversationId(conv.id);
                                                            loadConversation(conv.id);
                                                        }}
                                                        className="flex-1 text-left truncate"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="truncate flex-1 text-xs">{conv.title}</span>
                                                            <span className="text-xs text-zinc-600 group-hover:text-zinc-500 shrink-0">
                                                                {formatRelativeTime(conv.updated_at)}
                                                            </span>
                                                        </div>
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            deleteConversation(conv.id);
                                                        }}
                                                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                                                        title="Delete conversation"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Documents List */}
                            <ScrollArea className="flex-1 px-4 pb-4">
                                <div className="mt-4">
                                    <h3 className="px-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                                        Active Context
                                    </h3>
                                    <div className="space-y-1">
                                        {documents.length === 0 ? (
                                            <div className="px-4 py-3 text-sm text-zinc-600 italic">
                                                No documents loaded
                                            </div>
                                        ) : (
                                            documents.map((doc) => (
                                                <div
                                                    key={doc.id}
                                                    className="flex items-center gap-2 px-3 py-2 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-white/5 rounded-md transition-colors cursor-pointer group"
                                                >
                                                    {doc.type === 'image' ? (
                                                        <ImageIcon className="w-3 h-3 flex-shrink-0" />
                                                    ) : (
                                                        <FileText className="w-3 h-3 flex-shrink-0" />
                                                    )}
                                                    <span className="truncate">{doc.title}</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </ScrollArea>
                        </nav>

                        {/* Actions */}
                        <div className="mt-auto p-4 space-y-3 border-t border-white/5">
                            <div className="relative group">
                                <input
                                    id="file-upload"
                                    type="file"
                                    onChange={handleFileUpload}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                    disabled={isUploading}
                                />
                                <Button
                                    disabled={isUploading}
                                    className="w-full bg-white text-black hover:bg-zinc-200 justify-start gap-2 relative overflow-hidden transition-all shadow-lg hover:shadow-white/10"
                                >
                                    {isUploading ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Upload className="w-4 h-4" />
                                    )}
                                    <span className="font-medium">Upload Knowledge</span>
                                </Button>
                            </div>
                        </div>



                        {/* Actions at bottom */}
                        <div className="mt-auto px-4 pb-4 space-y-3 border-t border-white/5 pt-4">
                            {/* New Chat Button */}
                            <button
                                onClick={() => {
                                    clearChat();
                                    toast.success('New chat started', {
                                        style: { background: '#000', color: '#fff', border: '1px solid #333' }
                                    });
                                }}
                                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-lg font-medium transition-all border border-white/10"
                            >
                                <MessageSquare className="w-4 h-4" />
                                <span>New Chat</span>
                            </button>

                            {session && (
                                <button
                                    onClick={handleSignOut}
                                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-zinc-400 hover:text-red-400 hover:bg-red-500/5 rounded-lg transition-all text-sm"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Sign Out</span>
                                </button>
                            )}
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence>

            {/* Neural Load Indicator */}
            <NeuralLoadIndicator />

            {/* Mobile Toggle */}
            <Button
                variant="ghost"
                size="icon"
                className="fixed left-4 top-4 z-50 md:hidden text-white hover:bg-white/10"
                onClick={() => setIsOpen(!isOpen)}
            >
                {isOpen ? <ChevronLeft /> : <ChevronRight />}
            </Button>

            {/* Auth Modal */}
            <AuthModal open={isAuthModalOpen} onOpenChange={setAuthModalOpen} />
        </>
    );
}

function SidebarItem({ icon: Icon, label, active, href }: { icon: any, label: string, active?: boolean, href: string }) {
    return (
        <Button
            asChild
            variant="ghost"
            className={cn(
                "w-full justify-start gap-3 hover:bg-white/5 transition-colors",
                active ? "text-white bg-white/5 border border-white/5" : "text-zinc-400"
            )}
        >
            <Link href={href}>
                <Icon className="w-4 h-4" />
                <span>{label}</span>
            </Link>
        </Button>
    );
}
