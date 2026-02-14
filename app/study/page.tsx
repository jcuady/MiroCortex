"use client";

import { useState, useEffect, useRef } from 'react';
import { Sidebar } from '@/components/sidebar';
import { useStudyStore } from "@/lib/stores/studyStore";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw, Timer, Trash2, Clock, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const PRESETS = [
    { label: '15 min', minutes: 15 },
    { label: '25 min', minutes: 25 },
    { label: '45 min', minutes: 45 },
    { label: '60 min', minutes: 60 },
];

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}h ${m % 60}m`;
    return `${m}m`;
}

export default function StudyPage() {
    const { sessions, activeTimer, startTimer, pauseTimer, resumeTimer, resetTimer, tick, completeSession, deleteSession, getTodayTime, getWeekTime } = useStudyStore();
    const [subject, setSubject] = useState('');
    const [selectedPreset, setSelectedPreset] = useState(25);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // Timer tick
    useEffect(() => {
        if (activeTimer?.isRunning) {
            intervalRef.current = setInterval(() => {
                const completed = tick();
                if (completed) {
                    toast.success('Timer complete! Great study session! 🎉');
                }
            }, 1000);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [activeTimer?.isRunning, tick]);

    const handleStart = () => {
        if (!subject.trim()) {
            toast.error('Enter a subject to study');
            return;
        }
        startTimer(subject.trim(), selectedPreset);
        toast.success(`${selectedPreset} min timer started!`);
    };

    const handleStop = () => {
        if (activeTimer && activeTimer.duration - activeTimer.remaining > 10) {
            completeSession();
            toast.success('Session saved!');
        } else {
            resetTimer();
        }
    };

    const progress = activeTimer
        ? ((activeTimer.duration - activeTimer.remaining) / activeTimer.duration) * 100
        : 0;

    const todayTime = getTodayTime();
    const weekTime = getWeekTime();

    return (
        <div className="flex h-screen bg-[var(--background)] overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-y-auto md:pl-72">
                <div className="flex flex-col min-h-full w-full max-w-4xl mx-auto px-6 py-8">
                    {/* Header */}
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                        <h1 className="text-3xl font-light text-[var(--foreground)] tracking-wide mb-1">Study Sessions</h1>
                        <p className="text-[var(--muted-foreground)] text-sm">Focus timer with session tracking — stored locally</p>
                    </motion.div>

                    {/* Timer */}
                    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="mb-10">
                        <div className="bg-[var(--card)] border border-[var(--border)] rounded-3xl p-8 md:p-12 text-center shadow-sm">
                            {!activeTimer ? (
                                /* Setup */
                                <div className="space-y-6">
                                    <div className="flex items-center justify-center gap-3 mb-4">
                                        <Timer className="w-6 h-6 text-[var(--muted-foreground)]" />
                                        <span className="text-[var(--muted-foreground)] text-sm">Set up your study session</span>
                                    </div>

                                    <Input
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        placeholder="What are you studying?"
                                        className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl text-center text-lg placeholder:text-[var(--muted-foreground)] max-w-sm mx-auto"
                                    />

                                    <div className="flex justify-center gap-2">
                                        {PRESETS.map((p) => (
                                            <button
                                                key={p.minutes}
                                                onClick={() => setSelectedPreset(p.minutes)}
                                                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${selectedPreset === p.minutes ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--secondary)]/10 text-[var(--muted-foreground)] border border-[var(--border)] hover:bg-[var(--secondary)]/20 hover:text-[var(--foreground)]'}`}
                                            >
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>

                                    <Button onClick={handleStart} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl px-8 py-3 text-sm font-medium border-0 shadow-lg">
                                        <Play className="w-4 h-4 mr-2" /> Start Session
                                    </Button>
                                </div>
                            ) : (
                                /* Active Timer */
                                <div className="space-y-6">
                                    <p className="text-[var(--muted-foreground)] text-sm uppercase tracking-wider">{activeTimer.subject}</p>

                                    {/* Circular Progress */}
                                    <div className="relative w-48 h-48 mx-auto">
                                        <svg className="w-full h-full transform -rotate-90">
                                            <circle cx="96" cy="96" r="88" fill="none" stroke="currentColor" className="text-[var(--muted)]/20" strokeWidth="6" />
                                            <circle cx="96" cy="96" r="88" fill="none" stroke="currentColor" className="text-[var(--primary)] transition-all duration-1000" strokeWidth="6" strokeLinecap="round" strokeDasharray={2 * Math.PI * 88} strokeDashoffset={2 * Math.PI * 88 * (1 - progress / 100)} />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            <span className="text-4xl font-light text-[var(--foreground)] font-mono tracking-wider">
                                                {formatTime(activeTimer.remaining)}
                                            </span>
                                            <span className="text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider mt-1">remaining</span>
                                        </div>
                                    </div>

                                    {/* Controls */}
                                    <div className="flex justify-center gap-3">
                                        {activeTimer.isRunning ? (
                                            <Button onClick={pauseTimer} variant="outline" className="border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl">
                                                <Pause className="w-4 h-4 mr-2" /> Pause
                                            </Button>
                                        ) : (
                                            <Button onClick={resumeTimer} className="bg-[var(--primary)] text-[var(--primary-foreground)] rounded-xl border-0">
                                                <Play className="w-4 h-4 mr-2" /> Resume
                                            </Button>
                                        )}
                                        <Button onClick={handleStop} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl">
                                            <RotateCcw className="w-4 h-4 mr-2" /> Stop
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>

                    {/* Stats */}
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="grid grid-cols-3 gap-4 mb-8">
                        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 text-center shadow-sm">
                            <Clock className="w-4 h-4 text-emerald-500 mx-auto mb-2" />
                            <p className="text-lg font-light text-[var(--foreground)]">{formatDuration(todayTime)}</p>
                            <p className="text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">Today</p>
                        </div>
                        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 text-center shadow-sm">
                            <Flame className="w-4 h-4 text-amber-500 mx-auto mb-2" />
                            <p className="text-lg font-light text-[var(--foreground)]">{formatDuration(weekTime)}</p>
                            <p className="text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">This Week</p>
                        </div>
                        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 text-center shadow-sm">
                            <Timer className="w-4 h-4 text-cyan-500 mx-auto mb-2" />
                            <p className="text-lg font-light text-[var(--foreground)]">{sessions.length}</p>
                            <p className="text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">Sessions</p>
                        </div>
                    </motion.div>

                    {/* Session History */}
                    {sessions.length > 0 && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                            <h3 className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider mb-3">Session History</h3>
                            <div className="space-y-2">
                                {sessions.slice(0, 20).map((session) => (
                                    <div key={session.id} className="group flex items-center justify-between bg-[var(--card)] border border-[var(--border)] rounded-xl px-4 py-3 hover:border-[var(--primary)]/30 transition-all shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                            <span className="text-sm text-[var(--foreground)]">{session.subject}</span>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className="text-xs text-[var(--muted-foreground)]">{formatDuration(session.duration)}</span>
                                            <span className="text-[10px] text-[var(--muted-foreground)]">
                                                {new Date(session.completedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                            <button onClick={() => { deleteSession(session.id); toast.success('Session deleted'); }} className="opacity-0 group-hover:opacity-100 text-[var(--muted-foreground)] hover:text-red-500 transition-all">
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </div>
            </main>
        </div>
    );
}
