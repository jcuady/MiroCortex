"use client";

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { useTasksStore, Task, TaskStatus, TaskPriority } from "@/lib/stores/tasksStore";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, CheckSquare, X, Trash2, ArrowRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const COLUMNS: { key: TaskStatus; label: string; color: string }[] = [
    { key: 'todo', label: 'To Do', color: 'border-zinc-500/30' },
    { key: 'in-progress', label: 'In Progress', color: 'border-amber-500/30' },
    { key: 'done', label: 'Done', color: 'border-emerald-500/30' },
];

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; badge: string }> = {
    1: { label: 'Low', color: 'text-emerald-600 dark:text-emerald-400', badge: 'bg-emerald-100 dark:bg-emerald-400/10 border-emerald-200 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-400' },
    2: { label: 'Medium', color: 'text-amber-600 dark:text-amber-400', badge: 'bg-amber-100 dark:bg-amber-400/10 border-amber-200 dark:border-amber-400/30 text-amber-700 dark:text-amber-400' },
    3: { label: 'High', color: 'text-rose-600 dark:text-rose-400', badge: 'bg-rose-100 dark:bg-rose-400/10 border-rose-200 dark:border-rose-400/30 text-rose-700 dark:text-rose-400' },
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
    'todo': 'in-progress',
    'in-progress': 'done',
    'done': 'todo',
};

export default function TasksPage() {
    const { tasks, addTask, deleteTask, moveTask } = useTasksStore();
    const [showCreate, setShowCreate] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newPriority, setNewPriority] = useState<TaskPriority>(2);
    const [newDueDate, setNewDueDate] = useState('');

    const handleCreate = () => {
        if (!newTitle.trim()) {
            toast.error('Title is required');
            return;
        }
        addTask(newTitle.trim(), newDesc, newPriority, newDueDate || null);
        setNewTitle('');
        setNewDesc('');
        setNewPriority(2);
        setNewDueDate('');
        setShowCreate(false);
        toast.success('Task created!');
    };

    const handleMove = (id: string, currentStatus: TaskStatus) => {
        const next = NEXT_STATUS[currentStatus];
        moveTask(id, next);
        toast.success(`Moved to ${COLUMNS.find(c => c.key === next)?.label}`);
    };

    const getTasksByStatus = (status: TaskStatus) =>
        tasks.filter(t => t.status === status).sort((a, b) => b.priority - a.priority);

    const isOverdue = (task: Task) => {
        if (!task.dueDate) return false;
        return new Date(task.dueDate) < new Date() && task.status !== 'done';
    };

    return (
        <div className="flex h-screen bg-[var(--background)] overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-y-auto md:pl-72">
                <div className="flex flex-col min-h-full w-full max-w-7xl mx-auto px-6 py-8">
                    {/* Header */}
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                        <div className="flex items-center justify-between flex-wrap gap-4">
                            <div>
                                <h1 className="text-3xl font-light text-[var(--foreground)] tracking-wide mb-1">Tasks</h1>
                                <p className="text-[var(--muted-foreground)] text-sm">Track assignments and to-dos — stored locally</p>
                            </div>
                            <Button onClick={() => setShowCreate(!showCreate)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs font-medium shadow-md">
                                <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Task
                            </Button>
                        </div>
                    </motion.div>

                    {/* Create Form */}
                    <AnimatePresence>
                        {showCreate && (
                            <motion.div initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -10, height: 0 }} className="mb-8 overflow-hidden">
                                <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
                                            <Plus className="w-3.5 h-3.5" /> New Task
                                        </h3>
                                        <button onClick={() => setShowCreate(false)} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Task title..." className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl placeholder:text-[var(--muted-foreground)]" />
                                    <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Description (optional)..." rows={2} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)] resize-none" />

                                    <div className="flex flex-wrap gap-4">
                                        <div>
                                            <Label className="text-[var(--muted-foreground)] text-[10px] uppercase tracking-wider mb-1.5 block">Priority</Label>
                                            <div className="flex gap-2">
                                                {([1, 2, 3] as TaskPriority[]).map((p) => (
                                                    <button key={p} onClick={() => setNewPriority(p)} className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${newPriority === p ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--secondary)]/10 text-[var(--muted-foreground)] border border-[var(--border)] hover:bg-[var(--secondary)]/20'}`}>
                                                        {PRIORITY_CONFIG[p].label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <Label className="text-[var(--muted-foreground)] text-[10px] uppercase tracking-wider mb-1.5 block">Due Date</Label>
                                            <Input type="date" value={newDueDate} onChange={(e) => setNewDueDate(e.target.value)} className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl text-xs w-40" />
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button onClick={handleCreate} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs">Create Task</Button>
                                        <Button onClick={() => setShowCreate(false)} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">Cancel</Button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Kanban Board */}
                    {tasks.length === 0 ? (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center text-center py-20">
                            <div className="p-6 bg-[var(--card)] rounded-full mb-6 border border-[var(--border)] shadow-sm">
                                <CheckSquare className="w-10 h-10 text-[var(--muted-foreground)]" />
                            </div>
                            <h2 className="text-lg font-light text-[var(--foreground)] mb-2">No tasks yet</h2>
                            <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6">Create your first task to start tracking your work.</p>
                            <Button onClick={() => setShowCreate(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs shadow-md">
                                <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Task
                            </Button>
                        </motion.div>
                    ) : (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {COLUMNS.map((col) => {
                                const columnTasks = getTasksByStatus(col.key);
                                return (
                                    <div key={col.key} className="space-y-3">
                                        <div className={`flex items-center gap-2 pb-3 border-b ${col.color}`}>
                                            <h3 className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">{col.label}</h3>
                                            <span className="text-[10px] text-[var(--muted-foreground)] bg-[var(--accent)] px-1.5 py-0.5 rounded-full">{columnTasks.length}</span>
                                        </div>

                                        <div className="space-y-2 min-h-[200px]">
                                            <AnimatePresence>
                                                {columnTasks.map((task) => {
                                                    const pri = PRIORITY_CONFIG[task.priority];
                                                    return (
                                                        <motion.div
                                                            key={task.id}
                                                            layout
                                                            initial={{ opacity: 0, y: 10 }}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            exit={{ opacity: 0, scale: 0.9 }}
                                                            className="group bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 hover:border-[var(--primary)]/30 transition-all shadow-sm hover:shadow-md"
                                                        >
                                                            <div className="flex items-start justify-between mb-2">
                                                                <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${pri.badge}`}>
                                                                    {pri.label}
                                                                </span>
                                                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <button onClick={() => handleMove(task.id, task.status)} title="Move to next" className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
                                                                        <ArrowRight className="w-3.5 h-3.5" />
                                                                    </button>
                                                                    <button onClick={() => { deleteTask(task.id); toast.success('Task deleted'); }} className="text-[var(--muted-foreground)] hover:text-red-500 transition-colors">
                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            <h4 className={`text-sm font-medium mb-1 ${task.status === 'done' ? 'line-through text-[var(--muted-foreground)]' : 'text-[var(--card-foreground)]'}`}>
                                                                {task.title}
                                                            </h4>
                                                            {task.description && (
                                                                <p className="text-xs text-[var(--muted-foreground)] line-clamp-2">{task.description}</p>
                                                            )}
                                                            {task.dueDate && (
                                                                <div className={`mt-2 text-[10px] flex items-center gap-1 ${isOverdue(task) ? 'text-red-500' : 'text-[var(--muted-foreground)]'}`}>
                                                                    <Calendar className="w-2.5 h-2.5" />
                                                                    {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                                    {isOverdue(task) && ' · Overdue'}
                                                                </div>
                                                            )}
                                                        </motion.div>
                                                    );
                                                })}
                                            </AnimatePresence>
                                        </div>
                                    </div>
                                );
                            })}
                        </motion.div>
                    )}

                    {/* Stats */}
                    {tasks.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-[var(--border)]">
                            <div className="flex items-center justify-center gap-6 text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">
                                <span>{tasks.length} total</span>
                                <span>·</span>
                                <span>{tasks.filter(t => t.status === 'done').length} completed</span>
                                <span>·</span>
                                <span>{tasks.filter(t => t.priority === 3 && t.status !== 'done').length} high priority</span>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
