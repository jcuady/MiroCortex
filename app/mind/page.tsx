"use client";

import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { CpuArchitecture } from "@/components/ui/cpu-architecture";
import { BrainCircuit, Cpu, Zap, Network, Share2, Sparkles, Activity } from "lucide-react";
import { motion } from "framer-motion";

export default function MindPage() {
    return (
        <MiroCortexLayout>
            <div className="flex flex-col items-center justify-center min-h-[80vh] w-full max-w-5xl mx-auto px-6">

                {/* Hero Section with CPU Animation */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="w-full max-w-4xl aspect-[2/1] relative mb-16"
                >
                    <div className="absolute inset-0 bg-accent/5 blur-3xl rounded-full" />
                    <CpuArchitecture
                        width="100%"
                        height="100%"
                        text="CORTEX"
                        className="w-full h-full drop-shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                    />
                </motion.div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
                    {[
                        {
                            title: "Understanding",
                            desc: "It doesn't just store files. It reads, parses, and comprehends the semantic meaning of your data."
                        },
                        {
                            title: "Reasoning",
                            desc: "Capable of connecting disparate facts to form new conclusions, mirroring human deduction."
                        },
                        {
                            title: "Recalling",
                            desc: "Context-aware memory that surfaces the right information at the exact moment you need it."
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
        </MiroCortexLayout>
    );
}
