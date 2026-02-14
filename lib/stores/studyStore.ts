import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudySession {
    id: string;
    subject: string;
    duration: number; // seconds
    completedAt: string;
}

interface ActiveTimer {
    subject: string;
    duration: number;   // total seconds
    remaining: number;  // seconds left
    isRunning: boolean;
}

interface StudyState {
    sessions: StudySession[];
    activeTimer: ActiveTimer | null;
    startTimer: (subject: string, durationMinutes: number) => void;
    pauseTimer: () => void;
    resumeTimer: () => void;
    resetTimer: () => void;
    tick: () => boolean; // returns true if timer completed
    completeSession: () => void;
    deleteSession: (id: string) => void;
    getTodayTime: () => number;
    getWeekTime: () => number;
}

export const useStudyStore = create<StudyState>()(
    persist(
        (set, get) => ({
            sessions: [
                {
                    id: 'seed-s1',
                    subject: 'Machine Learning',
                    duration: 2700, // 45 minutes
                    completedAt: new Date(Date.now() - 2 * 3600000).toISOString(), // 2 hours ago (today)
                },
                {
                    id: 'seed-s2',
                    subject: 'Calculus II',
                    duration: 1500, // 25 minutes
                    completedAt: new Date(Date.now() - 6 * 3600000).toISOString(), // 6 hours ago (today)
                },
                {
                    id: 'seed-s3',
                    subject: 'Data Structures',
                    duration: 3600, // 60 minutes
                    completedAt: new Date(Date.now() - 1 * 86400000).toISOString(), // yesterday
                },
                {
                    id: 'seed-s4',
                    subject: 'Physics Lab Prep',
                    duration: 1800, // 30 minutes
                    completedAt: new Date(Date.now() - 2 * 86400000).toISOString(), // 2 days ago
                },
                {
                    id: 'seed-s5',
                    subject: 'Linear Algebra',
                    duration: 2700, // 45 minutes
                    completedAt: new Date(Date.now() - 5 * 86400000).toISOString(), // 5 days ago
                },
            ],
            activeTimer: null,

            startTimer: (subject, durationMinutes) => {
                const totalSeconds = durationMinutes * 60;
                set({
                    activeTimer: {
                        subject,
                        duration: totalSeconds,
                        remaining: totalSeconds,
                        isRunning: true,
                    },
                });
            },

            pauseTimer: () => {
                set((s) => ({
                    activeTimer: s.activeTimer ? { ...s.activeTimer, isRunning: false } : null,
                }));
            },

            resumeTimer: () => {
                set((s) => ({
                    activeTimer: s.activeTimer ? { ...s.activeTimer, isRunning: true } : null,
                }));
            },

            resetTimer: () => {
                set({ activeTimer: null });
            },

            tick: () => {
                const { activeTimer } = get();
                if (!activeTimer || !activeTimer.isRunning) return false;

                const next = activeTimer.remaining - 1;
                if (next <= 0) {
                    // Timer completed
                    get().completeSession();
                    return true;
                }
                set({ activeTimer: { ...activeTimer, remaining: next } });
                return false;
            },

            completeSession: () => {
                const { activeTimer } = get();
                if (!activeTimer) return;

                const session: StudySession = {
                    id: crypto.randomUUID(),
                    subject: activeTimer.subject,
                    duration: activeTimer.duration - activeTimer.remaining,
                    completedAt: new Date().toISOString(),
                };
                set((s) => ({
                    sessions: [session, ...s.sessions],
                    activeTimer: null,
                }));
            },

            deleteSession: (id) => {
                set((s) => ({ sessions: s.sessions.filter((s2) => s2.id !== id) }));
            },

            getTodayTime: () => {
                const today = new Date().toDateString();
                return get().sessions
                    .filter((s) => new Date(s.completedAt).toDateString() === today)
                    .reduce((sum, s) => sum + s.duration, 0);
            },

            getWeekTime: () => {
                const now = new Date();
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                return get().sessions
                    .filter((s) => new Date(s.completedAt) >= weekAgo)
                    .reduce((sum, s) => sum + s.duration, 0);
            },
        }),
        {
            name: 'mirocortex-study',
            partialize: (state) => ({
                sessions: state.sessions,
                // Don't persist activeTimer — it would be stale
            }),
        }
    )
);
