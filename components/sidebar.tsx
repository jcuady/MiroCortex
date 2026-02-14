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
    Timer,
    Layout,
    GitBranch,
    Workflow,
    Smartphone,
    ExternalLink
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { NeuralLoadIndicator } from '@/components/neural-load-indicator';
import { MiroImportModal } from '@/components/miro-import-modal';
import { useMiroStore, MiroItemType, MIRO_COLORS } from '@/lib/stores/miroStore';

// Miro type icons mapping
const MIRO_TYPE_ICONS: Record<MiroItemType, React.ComponentType<{ className?: string }>> = {
    board: Layout,
    diagram: GitBranch,
    mindmap: Brain,
    flowchart: Workflow,
    sticky_pack: StickyNote,
    wireframe: Smartphone,
};

export function Sidebar() {
    const { documents, memorySimulationEnabled, toggleMemorySimulation, uploadFile, isUploading, addMessage, session, clearChat, currentConversationId, setCurrentConversationId } = useBrain();
    const [isOpen, setIsOpen] = useState(false);
    const [isAuthModalOpen, setAuthModalOpen] = useState(false);
    const [isMiroModalOpen, setMiroModalOpen] = useState(false);
    const pathname = usePathname();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Miro store
    const { importedItems, isConnected, removeImportedItem } = useMiroStore();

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
            <MiroImportModal isOpen={isMiroModalOpen} onClose={() => setMiroModalOpen(false)} />
            <AnimatePresence>
                {!isOpen && (
                    <motion.aside
                        initial={{ x: -300 }}
                        animate={{ x: 0 }}
                        exit={{ x: -300 }}
                        className="w-72 border-r border-[var(--sidebar-border)] h-screen bg-[var(--sidebar-background)] flex flex-col fixed left-0 top-0 z-40 hidden md:flex shadow-sm"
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

                                {/* Miro Import Section */}
                                <div className="px-4 mb-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-4 h-4 rounded bg-[#ffd02f] flex items-center justify-center">
                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                                                    <path d="M4 4h4l4 16h-4L4 4z" fill="#050038"/>
                                                    <path d="M10 4h4l4 16h-4L10 4z" fill="#050038"/>
                                                    <path d="M16 4h4l-4 16h-4l4-16z" fill="#050038"/>
                                                </svg>
                                            </div>
                                            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                                                Miro
                                            </h3>
                                        </div>
                                        <button
                                            onClick={() => setMiroModalOpen(true)}
                                            className="text-xs text-[#4262ff] hover:text-[#4262ff]/80 transition-colors flex items-center gap-1 font-medium"
                                            title="Import from Miro"
                                        >
                                            <Plus className="w-3 h-3" />
                                            Import
                                        </button>
                                    </div>
                                    
                                    {/* Imported Miro Items */}
                                    <div className="space-y-1 max-h-40 overflow-y-auto">
                                        {importedItems.length === 0 ? (
                                            <button
                                                onClick={() => setMiroModalOpen(true)}
                                                className="w-full p-3 rounded-lg border-2 border-dashed border-[#ffd02f]/30 hover:border-[#ffd02f]/60 bg-[#ffd02f]/5 hover:bg-[#ffd02f]/10 transition-all text-center group"
                                            >
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <ExternalLink className="w-4 h-4 text-[#ffd02f]/60 group-hover:text-[#ffd02f]" />
                                                    <span className="text-[10px] text-[var(--sidebar-foreground)] opacity-60 group-hover:opacity-100">
                                                        Connect Miro boards
                                                    </span>
                                                </div>
                                            </button>
                                        ) : (
                                            importedItems.map((item) => {
                                                const Icon = MIRO_TYPE_ICONS[item.type];
                                                return (
                                                    <motion.div
                                                        key={item.id}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        className="group flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--sidebar-accent)]/50 transition-colors cursor-grab active:cursor-grabbing"
                                                        title="Drag to chat for AI analysis"
                                                    >
                                                        <div 
                                                            draggable
                                                            onDragStart={(e: React.DragEvent<HTMLDivElement>) => {
                                                                e.dataTransfer.setData('application/miro-item', JSON.stringify(item));
                                                                e.dataTransfer.effectAllowed = 'copy';
                                                            }}
                                                            className="flex items-center gap-2 flex-1 min-w-0 cursor-grab"
                                                        >
                                                            <div 
                                                                className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-xs"
                                                                style={{ backgroundColor: `${item.color}20` }}
                                                            >
                                                                {item.thumbnail}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-xs text-[var(--sidebar-foreground)] truncate font-medium">
                                                                    {item.name}
                                                                </p>
                                                                <p className="text-[10px] text-[var(--muted-foreground)] flex items-center gap-1">
                                                                    <Icon className="w-2.5 h-2.5" />
                                                                    {item.itemCount} items • Drag to chat
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                removeImportedItem(item.id);
                                                                toast.success(`Removed "${item.name}"`);
                                                            }}
                                                            className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                                                            title="Remove"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </motion.div>
                                                );
                                            })
                                        )}
                                    </div>
                                    
                                    {/* Connection status */}
                                    {isConnected && importedItems.length > 0 && (
                                        <div className="mt-2 flex items-center gap-1.5 px-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            <span className="text-[10px] text-[var(--muted-foreground)]">
                                                Synced with Miro
                                            </span>
                                        </div>
                                    )}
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
