"use client";

import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { Layout, Zap, FolderSync, Sparkles, ArrowRight, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Miro Colors
const MIRO = {
    yellow: '#ffd02f',
    blue: '#4262ff',
    red: '#f24726',
    green: '#8fd14f',
    violet: '#da0063',
    cyan: '#12cdd4',
    dark: '#050038',
};

export default function BoardsPage() {
    return (
        <MiroCortexLayout>
            <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-5xl mx-auto px-6">

                {/* Hero */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="text-center mb-12"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#ffd02f]/20 border border-[#ffd02f]/40 mb-6">
                        <Layout className="w-4 h-4 text-[#050038]" />
                        <span className="text-sm font-medium text-[#050038]">Miro Integration</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-bold text-[#050038] mb-4 tracking-tight">
                        Import Your Miro Boards
                    </h1>
                    <p className="text-lg text-[#050038]/60 max-w-2xl mx-auto">
                        Connect your Miro workspace and transform visual collaboration into actionable knowledge with AI.
                    </p>
                </motion.div>

                {/* Feature Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-12">
                    {[
                        {
                            icon: FolderSync,
                            title: "Sync Boards",
                            desc: "Import boards, diagrams, and mind maps directly from your Miro workspace.",
                            color: MIRO.yellow
                        },
                        {
                            icon: Sparkles,
                            title: "AI Analysis",
                            desc: "Our AI reads and understands the content, extracting key insights automatically.",
                            color: MIRO.blue
                        },
                        {
                            icon: Zap,
                            title: "Instant Actions",
                            desc: "Turn sticky notes into tasks, diagrams into notes, and content into flashcards.",
                            color: MIRO.green
                        }
                    ].map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 + (i * 0.1), duration: 0.5 }}
                            className="flex flex-col p-6 rounded-xl bg-white border border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
                        >
                            <div 
                                className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                                style={{ backgroundColor: `${item.color}20` }}
                            >
                                <item.icon className="w-6 h-6" style={{ color: item.color }} />
                            </div>
                            <h3 className="text-lg font-semibold text-[#050038] mb-2">
                                {item.title}
                            </h3>
                            <p className="text-sm text-[#050038]/60 leading-relaxed">
                                {item.desc}
                            </p>
                        </motion.div>
                    ))}
                </div>

                {/* How it works */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="w-full max-w-2xl"
                >
                    <h2 className="text-xl font-semibold text-[#050038] text-center mb-6">How It Works</h2>
                    <div className="flex flex-col gap-4">
                        {[
                            "Connect your Miro account (simulated in demo)",
                            "Select boards to import from the sidebar",
                            "Drag boards to chat for instant AI analysis",
                            "Create flashcards, notes, or tasks from AI insights"
                        ].map((step, i) => (
                            <div key={i} className="flex items-center gap-3 p-4 rounded-lg bg-white border border-gray-200 shadow-sm">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: MIRO.yellow, color: MIRO.dark }}>
                                    {i + 1}
                                </div>
                                <span className="text-[#050038]/80">{step}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* CTA */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="mt-10"
                >
                    <Link href="/chat">
                        <Button 
                            size="lg" 
                            className="rounded-full px-8 py-6 text-base font-semibold shadow-lg hover:shadow-xl transition-shadow"
                            style={{ backgroundColor: MIRO.yellow, color: MIRO.dark }}
                        >
                            Try It Now
                            <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    </Link>
                </motion.div>

            </div>
        </MiroCortexLayout>
    );
}
