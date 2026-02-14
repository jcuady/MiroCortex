"use client";

import { MiroCortexNavbar } from "@/components/ui/mirocortex-navbar";
import { DottedSurface } from "@/components/ui/dotted-surface";
import { cn } from "@/lib/utils";
import { useState, useCallback } from "react";
import { Gravity, MatterBody } from "@/components/ui/gravity";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, FileText, GraduationCap, Layout, Sparkles, X, ArrowRight, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { BrainGradient } from "@/components/ui/brain-gradient";

// Feature Data Mapping
const FEATURES: Record<string, {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  color: string;
  textColor: string;
  link: string;
  borderColor?: string;
}> = {
  "idea-memory": {
    id: "memory",
    title: "Flashcards",
    description: "Boost your retention with AI-generated flashcards. Turn any document into a study deck in seconds.",
    icon: GraduationCap,
    color: "#4262ff", // User Provided Dodger Blue
    textColor: "#ffffff",
    link: "/flashcards"
  },
  "idea-chat": {
    id: "chat",
    title: "AI Chat",
    description: "Chat with your second brain. Ask questions, get summaries, and generate content from your knowledge base.",
    icon: MessageSquare,
    color: "#E64A64", // Miro Red/Pink (derived from HSV 230, 74, 100 approx or similar accent)
    textColor: "#ffffff",
    link: "/chat"
  },
  "idea-mind": {
    id: "mind",
    title: "Knowledge Graph",
    description: "Visualize connections between your notes and ideas. See the big picture of your second brain.",
    icon: Brain,
    color: "#ffd02f", // User Provided Sunglow
    textColor: "#050038",
    link: "/documents"
  },
  "idea-notes": {
    id: "notes",
    title: "Smart Notes",
    description: "Capture ideas instantly with rich text editing and AI auto-completion.",
    icon: FileText,
    color: "#ffffff",
    textColor: "#050038",
    borderColor: "#4262ff",
    link: "/notes"
  },
  "idea-tasks": {
    id: "tasks",
    title: "Task Management",
    description: "Stay on top of your goals with intelligent task tracking and prioritization.",
    icon: Layout,
    color: "#ffffff",
    textColor: "#050038",
    borderColor: "#ffd02f",
    link: "/tasks"
  },
  "idea-network": {
    id: "network",
    title: "Neural Network",
    description: "Connect with other learners and share your knowledge base.",
    icon: Sparkles,
    color: "#050038", // User Provided Stratos
    textColor: "#ffffff",
    link: "/network"
  }
};

export default function Home() {
  const [activeFeature, setActiveFeature] = useState<string | null>(null);

  const handleCollision = useCallback((collisions: { bodyA: string; bodyB: string }[]) => {
    for (const collision of collisions) {
      const { bodyA, bodyB } = collision;

      // Check if Cortex collided with an Idea
      const cortexHit = bodyA === "cortex" ? bodyB : bodyB === "cortex" ? bodyA : null;

      if (cortexHit && FEATURES[cortexHit]) {
        setActiveFeature((prev) => prev ? prev : cortexHit);
      }
    }
  }, []);

  return (
    <div className={cn("flex w-[100%] flex-col min-h-screen bg-white dark:bg-[#050038] relative overflow-hidden transition-colors duration-300")}>
      {/* Background Layer - White Dotted Surface */}
      <div className="fixed inset-0 z-0 h-full w-full pointer-events-none">
        <DottedSurface className="h-full w-full" />
      </div>

      {/* Content Layer with Gravity Hero */}
      <div className="relative z-10 flex flex-col flex-1 h-screen">
        <MiroCortexNavbar />

        <div className="flex-1 w-full relative">
          <Gravity
            gravity={{ x: 0, y: 1 }}
            className="w-full h-full pointer-events-auto"
            onCollision={handleCollision}
            addTopWall={true}
          >
            {/* Title - Non-interactive background */}
            <div className="absolute top-[25%] w-full text-center pointer-events-none z-0 select-none">
              <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="text-7xl sm:text-9xl font-extrabold tracking-tight text-[#050038] dark:text-white mb-6"
                style={{ letterSpacing: '-0.05em' }}
              >
                MiroCortex
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="text-xl sm:text-2xl text-[#050038]/60 dark:text-white/60 font-light"
              >
                Drag your ideas to the cortex
              </motion.p>
            </div>

            {/* Draggable Ideas */}
            <MatterBody bodyId="idea-mind" matterBodyOptions={{ friction: 0.5, restitution: 0.7 }} x="15%" y="15%" angle={-10}>
              <div className="text-lg sm:text-xl font-bold bg-[#ffd02f] text-[#050038] rounded-2xl hover:cursor-grab active:cursor-grabbing px-6 py-3 shadow-lg border-2 border-[#050038] select-none">
                Graph
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-memory" matterBodyOptions={{ friction: 0.6, restitution: 0.6 }} x="85%" y="15%" angle={10}>
              <div className="text-lg sm:text-xl font-bold bg-[#4262ff] text-white rounded-2xl hover:cursor-grab active:cursor-grabbing px-6 py-3 shadow-lg border-2 border-[#050038] select-none">
                Flashcards
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-network" matterBodyOptions={{ friction: 0.5, restitution: 0.8 }} x="20%" y="30%">
              <div className="text-lg sm:text-xl font-bold bg-[#050038] text-white rounded-full hover:cursor-grab active:cursor-grabbing px-8 py-8 shadow-xl border-2 border-[#ffd02f] flex items-center justify-center select-none">
                Network
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-chat" matterBodyOptions={{ friction: 0.5, restitution: 0.7 }} x="80%" y="30%" angle={-5}>
              <div className="text-lg sm:text-xl font-bold bg-[#E64A64] text-white rounded-2xl hover:cursor-grab active:cursor-grabbing px-6 py-4 shadow-lg border-2 border-[#050038] select-none">
                Chat
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-notes" matterBodyOptions={{ friction: 0.4, restitution: 0.6 }} x="35%" y="10%" angle={5}>
              <div className="text-sm sm:text-base font-medium bg-white text-[#050038] rounded-lg hover:cursor-grab active:cursor-grabbing px-4 py-2 shadow-md border-2 border-[#4262ff] select-none">
                Notes
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-tasks" matterBodyOptions={{ friction: 0.4, restitution: 0.6 }} x="65%" y="10%" angle={-5}>
              <div className="text-sm sm:text-base font-medium bg-white text-[#050038] rounded-lg hover:cursor-grab active:cursor-grabbing px-4 py-2 shadow-md border-2 border-[#ffd02f] select-none">
                Tasks
              </div>
            </MatterBody>

            {/* THE CORTEX - Drop Zone */}
            <MatterBody
              bodyId="cortex"
              bodyType="circle"
              isDraggable={false}
              matterBodyOptions={{ isStatic: true, isSensor: true }}
              x="50%"
              y="85%"
            >
              <motion.div
                animate={{
                  boxShadow: ["0 0 40px rgba(45,156,219,0.1)", "0 0 80px rgba(45,156,219,0.3)", "0 0 40px rgba(45,156,219,0.1)"]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-white dark:bg-[#050038] flex items-center justify-center z-10 overflow-hidden"
              >
                {/* Clean border ring */}
                <div className="absolute inset-0 rounded-full border-[6px] border-[#2D9CDB] opacity-20" />

                {/* Inner pulsing gradient */}
                <div className="absolute inset-4 rounded-full bg-[#2D9CDB]/5 animate-pulse" />

                <div className="text-center z-20 flex flex-col items-center justify-center p-4">
                  <img
                    src="/logo/mirocortex.png"
                    alt="Cortex"
                    className="w-32 sm:w-40 object-contain drop-shadow-md"
                  />
                </div>
              </motion.div>
            </MatterBody>
          </Gravity>

          {/* Feature Overlay */}
          <AnimatePresence>
            {activeFeature && FEATURES[activeFeature] && (
              <FeatureOverlay
                featureKey={activeFeature}
                onClose={() => setActiveFeature(null)}
              />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function FeatureOverlay({ featureKey, onClose }: { featureKey: string, onClose: () => void }) {
  const feature = FEATURES[featureKey];
  if (!feature) return null;
  const Icon = feature.icon;

  // Usage of borderColor if available, else primary color, for accents
  const accentColor = feature.borderColor || feature.color;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-md bg-white border border-gray-100 shadow-2xl rounded-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-4 right-4 z-10">
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-gray-100 h-8 w-8">
            <X className="w-5 h-5 text-[#050038]" />
          </Button>
        </div>

        <div className="p-8 flex flex-col items-center text-center">
          <div className="flex items-center justify-center mb-5">
            <Icon className="w-16 h-16" style={{ color: accentColor }} />
          </div>

          <h2 className="text-2xl font-bold mb-2 text-[#050038]">
            {feature.title}
          </h2>

          <p className="text-base text-[#050038]/70 mb-8 leading-relaxed" style={{ fontFamily: 'Segoe UI, system-ui, sans-serif' }}>
            {feature.description}
          </p>

          <Link href={feature.link} className="w-full block">
            <Button
              size="lg"
              className="w-full rounded-full py-6 text-base font-semibold shadow-md transition-all hover:scale-[1.02] border-0"
              style={{ backgroundColor: accentColor, color: feature.textColor }}
            >
              Enter
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>

        {/* Decorative bottom bar/element if needed, or keep clean */}
      </motion.div>
    </motion.div>
  );
}
