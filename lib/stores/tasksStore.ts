import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TaskPriority = 1 | 2 | 3; // 1=Low, 2=Medium, 3=High
export type TaskStatus = 'todo' | 'in-progress' | 'done';

export interface Task {
    id: string;
    title: string;
    description: string;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate: string | null;
    createdAt: string;
}

interface TasksState {
    tasks: Task[];
    addTask: (title: string, description?: string, priority?: TaskPriority, dueDate?: string | null) => Task;
    updateTask: (id: string, updates: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'status' | 'dueDate'>>) => void;
    deleteTask: (id: string) => void;
    moveTask: (id: string, status: TaskStatus) => void;
}

export const useTasksStore = create<TasksState>()(
    persist(
        (set) => ({
            tasks: [
                {
                    id: 'seed-t1',
                    title: 'Review Chapter 5 — Machine Learning',
                    description: 'Focus on supervised vs unsupervised learning, decision trees, and SVMs.',
                    priority: 3 as TaskPriority,
                    status: 'todo' as TaskStatus,
                    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
                    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
                },
                {
                    id: 'seed-t2',
                    title: 'Complete Lab Report #3',
                    description: 'Physics lab report on electromagnetic induction experiment.',
                    priority: 2 as TaskPriority,
                    status: 'todo' as TaskStatus,
                    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
                    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
                },
                {
                    id: 'seed-t3',
                    title: 'Build MiroCortex demo for hackathon',
                    description: 'Finalize chat, notes, tasks, study, and flashcards features.',
                    priority: 3 as TaskPriority,
                    status: 'in-progress' as TaskStatus,
                    dueDate: new Date(Date.now() + 1 * 86400000).toISOString().split('T')[0],
                    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
                },
                {
                    id: 'seed-t4',
                    title: 'Study for Linear Algebra midterm',
                    description: 'Eigenvalues, eigenvectors, matrix decomposition.',
                    priority: 2 as TaskPriority,
                    status: 'in-progress' as TaskStatus,
                    dueDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
                    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
                },
                {
                    id: 'seed-t5',
                    title: 'Read research paper on Transformers',
                    description: '"Attention Is All You Need" — Vaswani et al.',
                    priority: 1 as TaskPriority,
                    status: 'done' as TaskStatus,
                    dueDate: null,
                    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
                },
                {
                    id: 'seed-t6',
                    title: 'Set up development environment',
                    description: 'Node.js, Next.js, Supabase, and Zustand configured.',
                    priority: 3 as TaskPriority,
                    status: 'done' as TaskStatus,
                    dueDate: null,
                    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
                },
            ],

            addTask: (title, description = '', priority = 2, dueDate = null) => {
                const task: Task = {
                    id: crypto.randomUUID(),
                    title,
                    description,
                    priority,
                    status: 'todo',
                    dueDate,
                    createdAt: new Date().toISOString(),
                };
                set((s) => ({ tasks: [task, ...s.tasks] }));
                return task;
            },

            updateTask: (id, updates) => {
                set((s) => ({
                    tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
                }));
            },

            deleteTask: (id) => {
                set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
            },

            moveTask: (id, status) => {
                set((s) => ({
                    tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
                }));
            },
        }),
        { name: 'mirocortex-tasks' }
    )
);
