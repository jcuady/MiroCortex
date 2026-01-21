"use client";

import { VrainLayout } from "@/components/ui/vrain-layout";
import DatabaseWithRestApi from "@/components/ui/database-with-rest-api";
import { motion } from "framer-motion";

export default function MemoryPage() {
    return (
        <VrainLayout>
            <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-5xl mx-auto px-6">

                {/* Hero Section with Database Animation */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="w-full max-w-xl aspect-square relative mb-12 flex items-center justify-center"
                >
                    <div className="absolute inset-0 bg-cyan-500/5 blur-3xl rounded-full" />
                    <DatabaseWithRestApi
                        title="Neural Memory Bank"
                        circleText="RAG"
                        badgeTexts={{
                            first: "Ingest",
                            second: "Embed",
                            third: "Index",
                            fourth: "Recall"
                        }}
                        buttonTexts={{
                            first: "Vectors",
                            second: "Graph"
                        }}
                        className="scale-125"
                    />
                </motion.div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full mt-8">
                    {[
                        {
                            title: "Long-term Retention",
                            desc: "Stores unlimited knowledge indefinitely, ensuring no detail is ever lost to time."
                        },
                        {
                            title: "Context Window",
                            desc: "Dynamically retrieves relevant history to provide continuity across conversations."
                        },
                        {
                            title: "Semantic Indexing",
                            desc: "Organizes information by meaning, not just keywords, for human-like retrieval."
                        }
                    ].map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5 + (i * 0.2), duration: 0.5 }}
                            className="flex flex-col space-y-3 p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors backdrop-blur-sm group"
                        >
                            <h3 className="text-xl font-light text-white tracking-wide group-hover:text-cyan-400 transition-colors">
                                {item.title}
                            </h3>
                            <p className="text-sm text-zinc-400 leading-relaxed font-light">
                                {item.desc}
                            </p>
                        </motion.div>
                    ))}
                </div>

            </div>
        </VrainLayout>
    );
}
