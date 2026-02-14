"use client";

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Database, Share2, MessageSquare, Upload, Brain, StickyNote, CheckSquare, Timer, LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface NavItem {
    href: string;
    icon: LucideIcon;
    label: string;
}

const navItems: NavItem[] = [
    { href: '/chat', icon: MessageSquare, label: 'Chat' },
    { href: '/memory', icon: Database, label: 'Memory' },
    { href: '/flashcards', icon: Brain, label: 'Cards' },
    { href: '/notes', icon: StickyNote, label: 'Notes' },
    { href: '/tasks', icon: CheckSquare, label: 'Tasks' },
    { href: '/study', icon: Timer, label: 'Study' },
    { href: '/network', icon: Share2, label: 'Network' },
];

interface MobileNavProps {
    onUploadClick?: () => void;
}

export function MobileNav({ onUploadClick }: MobileNavProps) {
    const pathname = usePathname();

    return (
        <motion.nav
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-950/95 backdrop-blur-lg border-t border-white/10 px-4 py-2 md:hidden"
        >
            <div className="flex items-center justify-around max-w-lg mx-auto">
                {navItems.map((item) => {
                    const isActive = pathname === item.href ||
                        (item.href === '/chat' && pathname === '/');
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                "flex flex-col items-center gap-1 p-2 min-w-[60px] rounded-lg transition-colors",
                                isActive
                                    ? "text-cyan-400"
                                    : "text-zinc-500 active:text-zinc-300"
                            )}
                        >
                            <Icon className="w-5 h-5" />
                            <span className="text-[10px] font-medium">{item.label}</span>
                            {isActive && (
                                <motion.div
                                    layoutId="mobile-nav-indicator"
                                    className="absolute -bottom-1 w-1 h-1 bg-cyan-400 rounded-full"
                                />
                            )}
                        </Link>
                    );
                })}

                {/* Upload FAB */}
                <button
                    onClick={onUploadClick}
                    className="flex flex-col items-center gap-1 p-2 min-w-[60px] rounded-lg text-zinc-500 active:text-zinc-300 transition-colors"
                >
                    <div className="p-2 bg-cyan-500/20 rounded-full">
                        <Upload className="w-4 h-4 text-cyan-400" />
                    </div>
                    <span className="text-[10px] font-medium">Upload</span>
                </button>
            </div>
        </motion.nav>
    );
}
