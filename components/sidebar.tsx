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
    Plus,
    StickyNote,
    CheckSquare,
    Timer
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

    // DEMO MODE: always authenticated
    const isAuthenticated = true;

    const handleSignOut = async () => {
        const { createClient } = await import('@/lib/supabase');
        const supabase = createClient();
        await supabase.auth.signOut();
        window.location.href = '/';
    };

    const handleFileUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
        const file = ev.target.files?.[0];
        if (!file) return;
        // DEMO MODE: skip auth check for uploads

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
                        className="w-64 border-r border-[var(--sidebar-border)] h-screen bg-[var(--sidebar-background)] flex flex-col fixed left-0 top-0 z-40 hidden md:flex shadow-sm"
                    >
                        {/* Header */}
                        <div className="p-6 flex items-center justify-between border-b border-[var(--sidebar-border)] bg-[var(--sidebar-background)]">
                            <div className="flex items-center gap-3">
                                <div className="relative">
                                    {/* <Brain className="w-8 h-8 text-[var(--sidebar-foreground)] relative z-10" /> */}
                                    <div className="relative z-10">
                                        <img
                                            src="/logo/mirocortex.png"
                                            alt="MiroCortex"
                                            className="h-8 w-auto object-contain"
                                        />
                                    </div>
                                    {memorySimulationEnabled && (
                                        <motion.div
                                            layoutId="brain-glow"
                                            className="absolute inset-0 bg-cyan-500/50 blur-lg rounded-full z-0"
                                            animate={{ opacity: [0.5, 1, 0.5] }}
                                            transition={{ duration: 2, repeat: Infinity }}
                                        />
                                    )}
                                </div>
                                <span className="font-bold text-xl tracking-tight text-[var(--sidebar-foreground)]">MiroCortex</span>
                            </div>
                            <ThemeToggle />
                        </div>

                        <div className="flex-1 flex flex-col overflow-hidden">
                            <nav className="flex-1 overflow-hidden">
                                {/* Navigation */}
                                <div className="px-4 pt-6 pb-4">
                                    <div className="space-y-1">
                                        <SidebarItem icon={MessageSquare} label="Chat" href="/chat" active={pathname === '/chat'} />
                                        <SidebarItem icon={Brain} label="Flashcards" href="/flashcards" active={pathname === '/flashcards'} />
                                        <SidebarItem icon={StickyNote} label="Notes" href="/notes" active={pathname === '/notes'} />
                                        <SidebarItem icon={CheckSquare} label="Tasks" href="/tasks" active={pathname === '/tasks'} />
                                        <SidebarItem icon={Timer} label="Study" href="/study" active={pathname === '/study'} />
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
                                        <div className="space-y-1 max-h-32 overflow-y-auto">
                                            {conversationsLoading ? (
                                                <div className="flex items-center justify-center py-2">
                                                    <Loader2 className="w-4 h-4 animate-spin text-[var(--sidebar-foreground)] opacity-50" />
                                                </div>
                                            ) : conversations.length === 0 ? (
                                                <div className="px-3 py-2 text-xs text-[var(--sidebar-foreground)] opacity-50 italic">
                                                    No conversations yet
                                                </div>
                                            ) : (
                                                conversations.map((conv) => (
                                                    <div
                                                        key={conv.id}
                                                        className={cn(
                                                            "w-full text-left px-3 py-2 rounded-lg text-sm transition-all group flex items-center justify-between gap-2",
                                                            currentConversationId === conv.id
                                                                ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-primary)] font-medium"
                                                                : "text-[var(--sidebar-foreground)] opacity-70 hover:opacity-100 hover:bg-[var(--sidebar-accent)]/50"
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
                                                                <span className="text-xs opacity-50 group-hover:opacity-100 shrink-0">
                                                                    {formatRelativeTime(conv.updated_at)}
                                                                </span>
                                                            </div>
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                deleteConversation(conv.id);
                                                            }}
                                                            className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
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
                                <div className="px-4 pb-4 flex-1 flex flex-col">
                                    <h3 className="px-4 text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                                        Active Context
                                    </h3>
                                    <ScrollArea className="flex-1">
                                        <div className="space-y-1">
                                            {documents.length === 0 ? (
                                                <div className="px-4 py-3 text-sm text-[var(--sidebar-foreground)] opacity-50 italic">
                                                    No documents loaded
                                                </div>
                                            ) : (
                                                documents.map((doc) => (
                                                    <div
                                                        key={doc.id}
                                                        className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--sidebar-foreground)] opacity-70 hover:opacity-100 hover:bg-[var(--sidebar-accent)]/50 rounded-md transition-colors cursor-pointer group"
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
                                    </ScrollArea>
                                </div>
                            </nav>
                        </div>

                        {/* Actions */}
                        <div className="mt-auto p-4 space-y-3 border-t border-white/5">
                            {session && (
                                <button
                                    onClick={handleSignOut}
                                    className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-[var(--sidebar-foreground)] opacity-70 hover:opacity-100 hover:text-red-500 hover:bg-red-500/5 rounded-lg transition-all text-sm"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Sign Out</span>
                                </button>
                            )}
                        </div>
                    </motion.aside>
                )}
            </AnimatePresence >

            {/* Neural Load Indicator */}
            < NeuralLoadIndicator />

            {/* Mobile Toggle */}
            < Button
                variant="ghost"
                size="icon"
                className="fixed left-4 top-4 z-50 md:hidden text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)] bg-[var(--sidebar-background)]/50 backdrop-blur-sm border border-[var(--sidebar-border)]"
                onClick={() => setIsOpen(!isOpen)
                }
            >
                {isOpen ? <ChevronLeft /> : <ChevronRight />}
            </Button >

            {/* Auth Modal */}
            < AuthModal open={isAuthModalOpen} onOpenChange={setAuthModalOpen} />
        </>
    );
}

function SidebarItem({ icon: Icon, label, active, href }: { icon: any, label: string, active?: boolean, href: string }) {
    return (
        <Button
            asChild
            variant="ghost"
            className={cn(
                "w-full justify-start gap-3 hover:bg-[var(--sidebar-accent)] transition-colors",
                active ? "text-[var(--sidebar-primary)] bg-[var(--sidebar-accent)] font-semibold" : "text-[var(--sidebar-foreground)] opacity-70 hover:opacity-100"
            )}
        >
            <Link href={href}>
                <Icon className="w-4 h-4" />
                <span>{label}</span>
            </Link>
        </Button>
    );
}
