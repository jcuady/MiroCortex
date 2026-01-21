"use client";

import { VrainLayout } from "@/components/ui/vrain-layout";
import RadialOrbitalTimeline from "@/components/ui/radial-orbital-timeline";
import { Cpu, Globe, Link as LinkIcon, Shield, Share2, Activity, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const networkTimelineData = [
    {
        id: 1,
        title: "Node Discovery",
        date: "Protocol v1.0",
        content: "Autonomous identification of available compute nodes within the decentralized mesh.",
        category: "Connectivity",
        icon: Globe,
        relatedIds: [2, 6],
        status: "completed" as const,
        energy: 100,
    },
    {
        id: 2,
        title: "Handshake",
        date: "Protocol v1.0",
        content: "Cryptographic verification and secure tunnel establishment between peer nodes.",
        category: "Security",
        icon: Shield,
        relatedIds: [1, 3],
        status: "completed" as const,
        energy: 90,
    },
    {
        id: 3,
        title: "Data Sync",
        date: "Protocol v1.1",
        content: "Real-time synchronization of knowledge graphs and vector embeddings across the cluster.",
        category: "Synchronization",
        icon: LinkIcon,
        relatedIds: [2, 4],
        status: "in-progress" as const,
        energy: 75,
    },
    {
        id: 4,
        title: "Consensus",
        date: "Protocol v1.2",
        content: "Distributed agreement on truth and memory state using proof-of-inference.",
        category: "Consensus",
        icon: Activity,
        relatedIds: [3, 5],
        status: "pending" as const,
        energy: 45,
    },
    {
        id: 5,
        title: "Federation",
        date: "Protocol v2.0",
        content: "Global swarming capability allowing millions of nodes to act as a singular super-intelligence.",
        category: "Scaling",
        icon: Share2,
        relatedIds: [4, 6],
        status: "pending" as const,
        energy: 20,
    },
    {
        id: 6,
        title: "Self-Healing",
        date: "Protocol v2.1",
        content: "Automated traffic rerouting and fault tolerance mechanisms ensures 99.99% network uptime.",
        category: "Resilience",
        icon: Sparkles,
        relatedIds: [5, 1],
        status: "pending" as const,
        energy: 10,
    },
];

import { NetworkFeatures } from "@/components/ui/network-features";

export default function NetworkPage() {
    return (
        <VrainLayout>
            <div className="flex flex-col min-h-screen w-full relative bg-black">

                {/* Hero Section with Timeline */}
                <div className="flex flex-col items-center justify-center min-h-screen w-full relative overflow-hidden">
                    {/* Background ambient light */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-900/10 blur-[100px] rounded-full pointer-events-none" />

                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1 }}
                        className="w-full h-full absolute inset-0"
                    >
                        <RadialOrbitalTimeline timelineData={networkTimelineData} />
                    </motion.div>

                    {/* Overlay Text */}
                    <div className="absolute top-8 left-0 right-0 text-center pointer-events-none z-10">
                        <h1 className="text-2xl font-bold tracking-widest text-white/20 uppercase">
                            Cortex Network
                        </h1>
                        <p className="text-xs text-white/10 mt-1 font-mono">
                            Global Intelligence Grid • Status: ONLINE
                        </p>
                    </div>

                    {/* Scroll Indicator */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 2, duration: 1 }}
                        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/20 text-xs font-mono animate-bounce"
                    >
                        SCROLL TO EXPLORE
                    </motion.div>
                </div>

                {/* Features Section */}
                <div className="relative z-10 bg-black">
                    <NetworkFeatures />
                </div>

            </div>
        </VrainLayout>
    );
}
