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
  "idea-flashcards": {
    id: "flashcards",
    title: "Flashcards",
    description: "Turn Miro boards into study decks. AI extracts key concepts and creates flashcards automatically.",
    icon: GraduationCap,
    color: MIRO.blue,
    textColor: "#ffffff",
    link: "/flashcards"
  },
  "idea-chat": {
    id: "chat",
    title: "AI Chat",
    description: "Chat with your Miro boards. Ask questions, get summaries, and explore your visual thinking.",
    icon: MessageSquare,
    color: MIRO.red,
    textColor: "#ffffff",
    link: "/chat"
  },
  "idea-notes": {
    id: "notes",
    title: "Smart Notes",
    description: "Extract insights from Miro boards into structured notes with AI assistance.",
    icon: FileText,
    color: MIRO.green,
    textColor: MIRO.dark,
    link: "/notes"
  },
  "idea-tasks": {
    id: "tasks",
    title: "Tasks",
    description: "Convert Miro sticky notes and action items into trackable tasks.",
    icon: Layout,
    color: MIRO.yellow,
    textColor: MIRO.dark,
    link: "/tasks"
  },
  "idea-connect": {
    id: "connect",
    title: "Miro Connect",
    description: "Import boards, sync content, and turn visual collaboration into actionable knowledge.",
    icon: Sparkles,
    color: MIRO.dark,
    textColor: "#ffffff",
    borderColor: MIRO.yellow,
    link: "/mind"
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
                Your second brain for Miro
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="text-sm sm:text-base text-[#050038]/50 dark:text-white/50 font-light mt-4"
              >
                Drag the items into the Cortex below
              </motion.p>
            </div>

            {/* Draggable Ideas - Miro Sticky Note Style */}
            <MatterBody bodyId="idea-flashcards" matterBodyOptions={{ friction: 0.5, restitution: 0.6 }} x="85%" y="12%" angle={8}>
              <div className="text-base sm:text-lg font-bold bg-[#4262ff] text-white rounded-lg hover:cursor-grab active:cursor-grabbing px-5 py-3 shadow-lg select-none transform rotate-2" style={{ boxShadow: '4px 4px 0 rgba(0,0,0,0.15)' }}>
                Flashcards
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-connect" matterBodyOptions={{ friction: 0.5, restitution: 0.7 }} x="18%" y="25%">
              <div className="text-base sm:text-lg font-bold bg-[#050038] text-white rounded-lg hover:cursor-grab active:cursor-grabbing px-5 py-4 shadow-xl border-2 border-[#ffd02f] select-none" style={{ boxShadow: '4px 4px 0 rgba(255,208,47,0.4)' }}>
                Miro Sync
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-chat" matterBodyOptions={{ friction: 0.5, restitution: 0.7 }} x="82%" y="28%" angle={-3}>
              <div className="text-base sm:text-lg font-bold bg-[#f24726] text-white rounded-lg hover:cursor-grab active:cursor-grabbing px-5 py-3 shadow-lg select-none" style={{ boxShadow: '4px 4px 0 rgba(0,0,0,0.15)' }}>
                Chat
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-notes" matterBodyOptions={{ friction: 0.4, restitution: 0.6 }} x="12%" y="10%" angle={-8}>
              <div className="text-base sm:text-lg font-bold bg-[#8fd14f] text-[#050038] rounded-lg hover:cursor-grab active:cursor-grabbing px-5 py-3 shadow-md select-none" style={{ boxShadow: '4px 4px 0 rgba(0,0,0,0.1)' }}>
                Notes
              </div>
            </MatterBody>

            <MatterBody bodyId="idea-tasks" matterBodyOptions={{ friction: 0.4, restitution: 0.6 }} x="88%" y="15%" angle={3}>
              <div className="text-base sm:text-lg font-bold bg-[#ffd02f] text-[#050038] rounded-lg hover:cursor-grab active:cursor-grabbing px-5 py-3 shadow-md select-none" style={{ boxShadow: '4px 4px 0 rgba(0,0,0,0.1)' }}>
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
                  boxShadow: ["0 0 40px rgba(255,208,47,0.1)", "0 0 80px rgba(255,208,47,0.3)", "0 0 40px rgba(255,208,47,0.1)"]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-white dark:bg-[#050038] flex items-center justify-center z-10 overflow-hidden border-4 border-gray-100 dark:border-transparent"
              >
                {/* Clean border ring - Miro Yellow */}
                <div className="absolute inset-0 rounded-full border-[6px] border-[#ffd02f] opacity-30 dark:opacity-30" />

                {/* Inner pulsing gradient */}
                <div className="absolute inset-4 rounded-full bg-[#ffd02f]/10 animate-pulse" />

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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050038]/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-md bg-white shadow-2xl rounded-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-4 right-4 z-10">
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-gray-100 h-8 w-8">
            <X className="w-5 h-5 text-[#050038]" />
          </Button>
        </div>

        <div className="p-8 flex flex-col items-center text-center">
          <div 
            className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
            style={{ backgroundColor: `${accentColor}15` }}
          >
            <Icon className="w-10 h-10" style={{ color: accentColor }} />
          </div>

          <h2 className="text-2xl font-bold mb-2 text-[#050038]">
            {feature.title}
          </h2>

          <p className="text-base text-[#050038]/60 mb-8 leading-relaxed">
            {feature.description}
          </p>

          <Link href={feature.link} className="w-full block">
            <Button
              size="lg"
              className="w-full rounded-full py-6 text-base font-semibold shadow-lg transition-all hover:scale-[1.02] border-0"
              style={{ backgroundColor: accentColor, color: feature.textColor }}
            >
              Get Started
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}
