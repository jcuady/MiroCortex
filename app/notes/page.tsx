"use client";

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { useNotesStore, Note } from "@/lib/stores/notesStore";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, StickyNote, X, Trash2, Edit3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function NotesPage() {
    const { notes, addNote, updateNote, deleteNote, searchNotes } = useNotesStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [editingNote, setEditingNote] = useState<Note | null>(null);
    const [showCreate, setShowCreate] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');

    const filteredNotes = searchQuery ? searchNotes(searchQuery) : notes;

    const handleCreate = () => {
        if (!newTitle.trim()) {
            toast.error('Title is required');
            return;
        }
        addNote(newTitle.trim(), newContent);
        setNewTitle('');
        setNewContent('');
        setShowCreate(false);
        toast.success('Note created!');
    };

    const handleSaveEdit = () => {
        if (!editingNote) return;
        updateNote(editingNote.id, { title: editingNote.title, content: editingNote.content });
        setEditingNote(null);
        toast.success('Note saved!');
    };

    const handleDelete = (id: string) => {
        deleteNote(id);
        if (editingNote?.id === id) setEditingNote(null);
        toast.success('Note deleted');
    };

    return (
        <div className="flex h-screen bg-[var(--background)] overflow-hidden">
            <Sidebar />
            <main className="flex-1 flex flex-col overflow-y-auto md:pl-72">
                <div className="flex flex-col min-h-full w-full max-w-6xl mx-auto px-6 py-8">
                    {/* Header */}
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                        <h1 className="text-3xl font-light text-[var(--foreground)] tracking-wide mb-1">Notes</h1>
                        <p className="text-[var(--muted-foreground)] text-sm">Quick notes and ideas — stored locally</p>
                    </motion.div>

                    {/* Action Bar */}
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="mb-6 flex flex-wrap gap-3 items-center">
                        <Button onClick={() => setShowCreate(!showCreate)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs font-medium shadow-md">
                            <Plus className="w-3.5 h-3.5 mr-1.5" />
                            New Note
                        </Button>

                        <div className="relative flex-1 max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--muted-foreground)]" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search notes..."
                                className="pl-9 bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl text-xs placeholder:text-[var(--muted-foreground)] h-9 focus:ring-[var(--ring)]"
                            />
                        </div>

                        <span className="ml-auto text-[10px] text-[var(--muted-foreground)] uppercase tracking-wider">
                            {filteredNotes.length} note{filteredNotes.length !== 1 ? 's' : ''}
                        </span>
                    </motion.div>

                    {/* Create Form */}
                    <AnimatePresence>
                        {showCreate && (
                            <motion.div initial={{ opacity: 0, y: -10, height: 0 }} animate={{ opacity: 1, y: 0, height: 'auto' }} exit={{ opacity: 0, y: -10, height: 0 }} className="mb-6 overflow-hidden">
                                <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 space-y-4 shadow-sm">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium text-[var(--foreground)] flex items-center gap-2">
                                            <Plus className="w-3.5 h-3.5" /> New Note
                                        </h3>
                                        <button onClick={() => setShowCreate(false)} className="text-[var(--muted-foreground)] hover:text-zinc-400 transition-colors">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Note title..." className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl placeholder:text-[var(--muted-foreground)]" />
                                    <textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Write your note..." rows={4} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)] resize-none" />
                                    <div className="flex gap-2">
                                        <Button onClick={handleCreate} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs">Create</Button>
                                        <Button onClick={() => setShowCreate(false)} variant="outline" className="border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] rounded-xl text-xs">Cancel</Button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Edit Modal */}
                    <AnimatePresence>
                        {editingNote && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => handleSaveEdit()}>
                                <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl bg-[var(--popover)] border border-[var(--border)] rounded-2xl p-6 space-y-4 max-h-[80vh] overflow-y-auto shadow-2xl">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium text-[var(--foreground)]">Edit Note</h3>
                                        <button onClick={() => handleSaveEdit()} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)]">
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <Input value={editingNote.title} onChange={(e) => setEditingNote({ ...editingNote, title: e.target.value })} className="bg-[var(--background)] border-[var(--border)] text-[var(--foreground)] rounded-xl text-lg font-medium" />
                                    <textarea value={editingNote.content} onChange={(e) => setEditingNote({ ...editingNote, content: e.target.value })} rows={12} className="w-full bg-[var(--background)] border border-[var(--border)] rounded-xl px-3 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-[var(--ring)] resize-none leading-relaxed" />
                                    <div className="flex gap-2">
                                        <Button onClick={() => handleSaveEdit()} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs">Save & Close</Button>
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Notes Grid */}
                    {filteredNotes.length === 0 ? (
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center text-center py-20">
                            <div className="p-6 bg-[var(--card)] rounded-full mb-6 border border-[var(--border)] shadow-sm">
                                <StickyNote className="w-10 h-10 text-[var(--muted-foreground)]" />
                            </div>
                            <h2 className="text-lg font-light text-[var(--foreground)] mb-2">No notes yet</h2>
                            <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6">Create your first note to get started.</p>
                            <Button onClick={() => setShowCreate(true)} className="bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 rounded-xl text-xs shadow-md">
                                <Plus className="w-3.5 h-3.5 mr-1.5" /> Create Note
                            </Button>
                        </motion.div>
                    ) : (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredNotes.map((note, index) => (
                                <motion.div
                                    key={note.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.03 }}
                                    className={`group cursor-pointer border rounded-2xl p-5 hover:border-[var(--primary)]/30 transition-all ${note.color} shadow-sm hover:shadow-md bg-[var(--card)] border-[var(--border)]`}
                                    onClick={() => setEditingNote({ ...note })}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <h3 className="text-sm font-medium text-[var(--card-foreground)] line-clamp-1 flex-1">{note.title}</h3>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                                            <button onClick={(e) => { e.stopPropagation(); setEditingNote({ ...note }); }} className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors">
                                                <Edit3 className="w-3.5 h-3.5" />
                                            </button>
                                            <button onClick={(e) => { e.stopPropagation(); handleDelete(note.id); }} className="text-[var(--muted-foreground)] hover:text-red-500 transition-colors">
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="text-xs text-[var(--muted-foreground)] line-clamp-4 leading-relaxed whitespace-pre-wrap">{note.content || 'Empty note'}</p>
                                    <div className="mt-3 pt-3 border-t border-[var(--border)]">
                                        <span className="text-[10px] text-[var(--muted-foreground)]">
                                            {new Date(note.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                    )}
                </div>
            </main>
        </div>
    );
}
