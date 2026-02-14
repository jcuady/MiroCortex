"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useBrain } from '@/lib/brain-context';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, User, Bot, FileText, Download, MoreVertical, Brain, StickyNote, CheckSquare, X, GripVertical, Sparkles, Upload, Layout } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AuthModal } from '@/components/auth-modal';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DottedSurface } from '@/components/ui/dotted-surface';
import { UploadProgress } from '@/components/ui/upload-progress';
import { useKeyboardShortcuts } from '@/lib/hooks/useKeyboardShortcuts';
import { exportChatToMarkdown, exportChatToPDF } from '@/lib/export';
import { useFlashcardsStore } from '@/lib/stores/flashcardsStore';
import { useNotesStore } from '@/lib/stores/notesStore';
import { useTasksStore } from '@/lib/stores/tasksStore';
import { MiroItem, MIRO_COLORS } from '@/lib/stores/miroStore';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { toast } from 'sonner';

interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    attachment?: string;
    attachment_type?: 'image' | 'file';
}

// ─── Mock AI Response Generator ─────────────────────────────────
import { mockQA } from '@/lib/mock-data';

const GENERAL_RESPONSES: Record<string, string> = {
    hello: "Hey there! 👋 I'm MiroCortex, your second brain. Upload a document and I'll help you break it down into flashcards, notes, and tasks.",
    help: "Here's what I can do:\n\n📄 **Upload documents** — Drop a PDF, text file, or image and I'll analyze it\n📚 **Create Flashcards** — Auto-generate study cards from your content\n📝 **Smart Notes** — Extract key concepts into organized notes\n✅ **Task Generation** — Create actionable study tasks\n\nTry uploading a document to get started!",
    summarize: "I'd be happy to summarize! Please upload a document first, and I'll extract the key points for you. You can drag & drop files directly into this chat.",
    flashcards: "Great idea! Upload a document and I'll generate flashcards from it. After analysis, you'll see a sticky note that you can drag to the Flashcards zone to create them instantly.",
};

function generateMockResponse(userMessage: string, documents: any[]): string {
    const lower = userMessage.toLowerCase().trim();
    
    // Check for general responses first
    for (const [key, response] of Object.entries(GENERAL_RESPONSES)) {
        if (lower.includes(key)) return response;
    }
    
    // If we have documents, try to find a matching QA pair
    if (documents.length > 0) {
        // Look for a matching question in our mock QA data
        const matchingQA = mockQA.find(qa => 
            calculateSimilarity(lower, qa.question.toLowerCase()) > 0.7
        );
        
        if (matchingQA) {
            return matchingQA.answer;
        }
        
        // If no exact match, try to find the most relevant document
        const mostRelevantDoc = findMostRelevantDocument(userMessage, documents);
        if (mostRelevantDoc) {
            return generateRagResponse(userMessage, mostRelevantDoc);
        }
        
        // If no relevant document found, return a contextual response
        return `I found information related to your question in your knowledge base.\n\nBased on the ${documents.length} document(s) you've uploaded, here's what I can tell you:\n\n${generateContextualResponse(userMessage, documents)}`;
    }
    
    // If no documents, return a fallback response
    return `I'd love to help with your question: "${userMessage}"\n\nHowever, I don't have any documents in your knowledge base yet. Upload a document first, and I'll be able to provide contextual answers based on its content.\n\nTry uploading a PDF, text file, or other supported format to get started!`;
}

// Calculate similarity between two strings using a simple approach
function calculateSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().replace(/[^\w\s]/g, '');
    const s2 = str2.toLowerCase().replace(/[^\w\s]/g, '');
    
    if (s1 === s2) return 1;
    if (s1.length === 0 || s2.length === 0) return 0;
    
    // Count common words
    const words1 = s1.split(/\s+/);
    const words2 = s2.split(/\s+/);
    const commonWords = words1.filter(word => words2.includes(word));
    
    // Calculate Jaccard similarity
    const union = new Set([...words1, ...words2]).size;
    const intersection = commonWords.length;
    
    return intersection / union;
}

function findMostRelevantDocument(query: string, documents: any[]): any | null {
    let bestMatch = null;
    let bestScore = 0;
    
    for (const doc of documents) {
        // Score based on title and summary
        const titleScore = calculateSimilarity(query, doc.title);
        const summaryScore = doc.summary ? calculateSimilarity(query, doc.summary) : 0;
        
        const score = Math.max(titleScore, summaryScore);
        
        if (score > bestScore) {
            bestScore = score;
            bestMatch = doc;
        }
    }
    
    return bestScore > 0.3 ? bestMatch : null; // Threshold for relevance
}

function generateRagResponse(query: string, document: any): string {
    return `Based on the document "${document.title}", I found relevant information:\n\n${document.summary || 'This document contains valuable information related to your query.'}\n\nFor more specific details, feel free to ask follow-up questions about this document or request specific information extraction.`;
}

function generateContextualResponse(query: string, documents: any[]): string {
    // Simple keyword matching to generate a contextual response
    const keywords = query.toLowerCase().split(' ');
    const relevantDocs = documents.filter(doc => 
        keywords.some(keyword => 
            doc.title.toLowerCase().includes(keyword) || 
            (doc.summary && doc.summary.toLowerCase().includes(keyword))
        )
    );
    
    if (relevantDocs.length > 0) {
        const docTitles = relevantDocs.map(doc => `- ${doc.title}`).join('\n');
        return `I found ${relevantDocs.length} document(s) related to your query:\n${docTitles}\n\nBased on these documents, I can provide detailed information. Could you be more specific about what you'd like to know?`;
    } else {
        return `I couldn't find specific documents related to your query, but I can help you explore your knowledge base. Try asking about specific topics or documents.`;
    }
}

// ─── Mock Data Generators for Stores ────────────────────────────
function generateMockFlashcards(fileName: string) {
    return {
        deckName: `${fileName.replace(/\.[^/.]+$/, '')}`,
        cards: [
            { q: `What are the main concepts covered in ${fileName}?`, a: 'The document covers fundamental principles, key definitions, and practical applications. It emphasizes understanding core frameworks and their real-world use cases.', d: 2 as const },
            { q: 'Define the primary framework discussed in this document.', a: 'The primary framework provides a structured approach to problem-solving by breaking complex problems into manageable components, applying systematic analysis, and iterating on solutions.', d: 2 as const },
            { q: 'What are the three key principles mentioned?', a: '1. **Modularity** — Break systems into independent components\n2. **Abstraction** — Hide complexity behind clean interfaces\n3. **Iteration** — Continuously improve through feedback loops', d: 1 as const },
            { q: 'How does the methodology in this document compare to traditional approaches?', a: 'Unlike traditional approaches that focus on linear processes, this methodology emphasizes adaptive, iterative cycles with continuous feedback integration and data-driven decision making.', d: 3 as const },
            { q: 'What practical applications are suggested?', a: 'Applications include: project management, system design, research methodology, and academic study planning. Each application demonstrates the core principles in a real-world context.', d: 2 as const },
        ],
    };
}

function generateMockNote(fileName: string) {
    return {
        title: `Notes: ${fileName.replace(/\.[^/.]+$/, '')}`,
        content: `# ${fileName} — Key Takeaways\n\n## Main Concepts\n- Core framework and methodology\n- Key definitions and terminology\n- Practical applications\n\n## Important Points\n1. The document emphasizes modular thinking\n2. Iterative processes lead to better outcomes\n3. Data-driven decisions are preferred\n\n## Action Items\n- Review key definitions weekly\n- Practice applying the framework\n- Connect with related materials\n\n---\n*Auto-generated by MiroCortex from ${fileName}*`,
    };
}

function generateMockTasks(fileName: string) {
    return [
        { title: `Review key concepts from ${fileName.replace(/\.[^/.]+$/, '')}`, desc: 'Go through the main concepts and create mental models for each one.', priority: 3 as const },
        { title: `Create practice problems from ${fileName.replace(/\.[^/.]+$/, '')}`, desc: 'Design 5 practice problems based on the frameworks discussed.', priority: 2 as const },
        { title: `Connect ${fileName.replace(/\.[^/.]+$/, '')} to other materials`, desc: 'Find connections between this document and your existing knowledge base.', priority: 1 as const },
    ];
}

// ─── Drop Zone Component (Horizontal Layout) ────────────────────
function DropZone({ label, icon: Icon, color, bgColor, isOver, onDrop }: {
    label: string;
    icon: any;
    color: string;
    bgColor: string;
    isOver: boolean;
    onDrop: () => void;
}) {
    return (
        <motion.div
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDrop(); }}
            className={`relative flex flex-col items-center justify-center gap-2 p-4 rounded-xl border-3 transition-all duration-300 cursor-pointer min-h-[120px] overflow-hidden
                ${isOver
                    ? `${bgColor} border-transparent scale-105 shadow-2xl`
                    : 'border-dashed border-2 border-[var(--border)] bg-[var(--card)]/30 hover:border-[var(--primary)]/40 hover:bg-[var(--accent)]/30 hover:scale-[1.02]'
                }`}
            animate={isOver ? {
                boxShadow: [
                    '0 0 20px rgba(66, 98, 255, 0.3)',
                    '0 0 40px rgba(66, 98, 255, 0.5)',
                    '0 0 20px rgba(66, 98, 255, 0.3)',
                ],
            } : {}}
            transition={{ duration: 1.5, repeat: isOver ? Infinity : 0 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onDrop}
        >
            {/* Glow effect background when dragging over */}
            {isOver && (
                <motion.div
                    className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                />
            )}

            {/* Icon */}
            <motion.div
                animate={isOver ? { scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] } : {}}
                transition={{ duration: 0.5, repeat: isOver ? Infinity : 0 }}
                className="relative z-10"
            >
                <Icon className={`w-8 h-8 transition-colors duration-300 ${isOver ? 'text-white drop-shadow-lg' : color}`} />
            </motion.div>

            {/* Label */}
            <span className={`text-sm font-bold tracking-wide relative z-10 transition-colors duration-300 text-center ${isOver ? 'text-white drop-shadow-md' : 'text-[var(--foreground)]'}`}>
                {label}
            </span>

            {/* Drop hint */}
            <span className={`text-[10px] font-medium relative z-10 transition-all duration-300 ${isOver ? 'text-white/90 opacity-100' : 'text-[var(--muted-foreground)] opacity-60'}`}>
                {isOver ? '✨ Drop!' : 'Drag here'}
            </span>
        </motion.div>
    );
}

// ─── Sticky Note Component ──────────────────────────────────────
function DocumentStickyNote({
    fileName,
    onCreateFlashcards,
    onCreateNotes,
    onCreateTasks,
    onDismiss,
}: {
    fileName: string;
    onCreateFlashcards: () => void;
    onCreateNotes: () => void;
    onCreateTasks: () => void;
    onDismiss: () => void;
}) {
    const [dragTarget, setDragTarget] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    const handleDragStart = (e: React.DragEvent) => {
        e.stopPropagation();
        setIsDragging(true);
        e.dataTransfer.setData('text/plain', fileName);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnd = (e: React.DragEvent) => {
        e.stopPropagation();
        setIsDragging(false);
        setDragTarget(null);
    };

    // Detect which zone is being dragged over
    const handleZoneDragEnter = (zone: string) => (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragTarget(zone);
    };

    const handleZoneDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Only clear if leaving the zone container
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
            setDragTarget(null);
        }
    };


    return (
        <motion.div
            initial={{ opacity: 0, y: 20, rotate: -2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="w-full max-w-md mx-auto my-4"
        >
            {/* The Sticky Note — Draggable */}
            <div
                draggable
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                className={`relative bg-[#ffd02f]/90 dark:bg-[#ffd02f]/95 rounded-xl p-5 shadow-lg cursor-grab active:cursor-grabbing transform transition-all duration-200
                    ${isDragging ? 'opacity-50 scale-95 rotate-2' : 'hover:shadow-xl hover:-translate-y-0.5'}
                    border border-[#e6b800]/40`}
                style={{ transformOrigin: 'center center' }}
            >
                {/* Pin / grip indicator */}
                <div className="absolute top-2 right-2 flex items-center gap-1">
                    <GripVertical className="w-4 h-4 text-[#8B6914]/50" />
                    <button onClick={onDismiss} className="p-0.5 hover:bg-[#e6b800]/30 rounded transition-colors">
                        <X className="w-3.5 h-3.5 text-[#8B6914]/60 hover:text-[#8B6914]" />
                    </button>
                </div>

                {/* Content */}
                <div className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-4 h-4 text-[#8B6914]" />
                        <h4 className="text-sm font-bold text-[#4a3600] tracking-tight">Document Ready</h4>
                    </div>
                    <p className="text-xs text-[#5a4200] leading-relaxed font-medium">
                        📄 <strong>{fileName}</strong> has been analyzed.
                        <br />🖱️ <strong>Drag this note</strong> to reveal drop zones, or click an option:
                    </p>
                </div>

                {/* Quick action buttons inside the note */}
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={onCreateFlashcards}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#4262ff]/90 text-white rounded-lg text-xs font-semibold hover:bg-[#4262ff] transition-colors shadow-sm"
                    >
                        <Brain className="w-3.5 h-3.5" /> Flashcards
                    </button>
                    <button
                        onClick={onCreateNotes}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#050038]/80 text-white rounded-lg text-xs font-semibold hover:bg-[#050038] transition-colors shadow-sm"
                    >
                        <StickyNote className="w-3.5 h-3.5" /> Notes
                    </button>
                    <button
                        onClick={onCreateTasks}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/90 text-white rounded-lg text-xs font-semibold hover:bg-emerald-600 transition-colors shadow-sm"
                    >
                        <CheckSquare className="w-3.5 h-3.5" /> Tasks
                    </button>
                </div>
            </div>

            {/* Drop Zones — Hidden until dragging starts */}
            <AnimatePresence>
                {isDragging && (
                    <motion.div
                        initial={{ opacity: 0, height: 0, y: -20 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -20 }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                        className="grid grid-cols-3 gap-3 mt-4"
                    >
                        <div onDragEnter={handleZoneDragEnter('flashcards')} onDragLeave={handleZoneDragLeave}>
                            <DropZone
                                label="📚 Flashcards"
                                icon={Brain}
                                color="text-[#4262ff]"
                                bgColor="bg-[#4262ff]"
                                isOver={dragTarget === 'flashcards'}
                                onDrop={onCreateFlashcards}
                            />
                        </div>
                        <div onDragEnter={handleZoneDragEnter('notes')} onDragLeave={handleZoneDragLeave}>
                            <DropZone
                                label="📝 Notes"
                                icon={StickyNote}
                                color="text-[#050038]"
                                bgColor="bg-[#050038]"
                                isOver={dragTarget === 'notes'}
                                onDrop={onCreateNotes}
                            />
                        </div>
                        <div onDragEnter={handleZoneDragEnter('tasks')} onDragLeave={handleZoneDragLeave}>
                            <DropZone
                                label="✅ Tasks"
                                icon={CheckSquare}
                                color="text-emerald-600"
                                bgColor="bg-emerald-600"
                                isOver={dragTarget === 'tasks'}
                                onDrop={onCreateTasks}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

// ─── Main Chat Interface ────────────────────────────────────────
export function ChatInterface() {
    const {
        toggleMemorySimulation,
        uploadFile,
        isUploading,
        uploadProgress,
        uploadStatus,
        uploadFileName,
        clearChat,
        documents,
    } = useBrain();

    const router = useRouter();
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);

    // Sticky note state
    const [stickyNote, setStickyNote] = useState<{ fileName: string } | null>(null);

    // Miro drag state
    const [isMiroDragging, setIsMiroDragging] = useState(false);

    // Zustand stores
    const addDeck = useFlashcardsStore((s) => s.addDeck);
    const addCard = useFlashcardsStore((s) => s.addCard);
    const addNote = useNotesStore((s) => s.addNote);
    const addTask = useTasksStore((s) => s.addTask);

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isLoading, stickyNote]);

    // Keyboard Shortcuts
    useKeyboardShortcuts([
        { key: 'k', ctrl: true, handler: () => inputRef.current?.focus() },
        { key: 'n', ctrl: true, handler: () => { setMessages([]); setStickyNote(null); toast.success('New chat started'); } },
        { key: 'u', ctrl: true, handler: () => fileInputRef.current?.click() },
        { key: 'd', ctrl: true, handler: () => simulateDemoChat() },
        { key: 'Escape', handler: () => setShowExportMenu(false) },
    ]);

    // ─── Simulated typing effect ────────────────────────────────
    const simulateTyping = useCallback((content: string, messageId: string) => {
        let index = 0;
        const chunkSize = 3;
        const interval = setInterval(() => {
            index += chunkSize;
            if (index >= content.length) {
                clearInterval(interval);
                setMessages(prev => prev.map(m =>
                    m.id === messageId ? { ...m, content } : m
                ));
                setIsLoading(false);
            } else {
                setMessages(prev => prev.map(m =>
                    m.id === messageId ? { ...m, content: content.slice(0, index) } : m
                ));
            }
        }, 20);
    }, []);

    // ─── Handle Send Message ────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
        };

        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        const userInput = input;
        setInput('');
        setIsLoading(true);
        toggleMemorySimulation();

        try {
            // Call real API with streaming
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messages: [...newMessages.map(m => ({ role: m.role, content: m.content }))],
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            // Handle streaming response
            const assistantId = Date.now().toString();
            setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            let fullContent = '';

            if (reader) {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value);
                    fullContent += chunk;

                    setMessages(prev => prev.map(m =>
                        m.id === assistantId ? { ...m, content: fullContent } : m
                    ));
                }
            }

            setIsLoading(false);
            setTimeout(() => toggleMemorySimulation(), 500);
        } catch (error) {
            console.error('Chat error:', error);
            
            // Fallback to mock if API fails
            const response = generateMockResponse(userInput, documents);
            const assistantId = (Date.now() + 1).toString();

            setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);
            simulateTyping(response, assistantId);
            setTimeout(() => toggleMemorySimulation(), 2000);
            
            toast.error('Using offline mode - API unavailable');
        }
    };

    // ─── Handle File Upload ─────────────────────────────────────
    const handleFileUpload = useCallback(async (file: File) => {
        setIsLoading(true);
        toggleMemorySimulation();

        // Add user upload message
        const uploadMsgId = Date.now().toString();
        setMessages(prev => [...prev, {
            id: uploadMsgId,
            role: 'user',
            content: `📎 Uploaded: **${file.name}**`,
            attachment: 'true',
            attachment_type: 'file',
        }]);

        try {
            // Upload file and get real response from API (with RAG indexing)
            const uploadResult = await uploadFile(file);

            // Check if we got real RAG indexing or mock fallback
            const isRealUpload = uploadResult?.chunks && uploadResult.chunks > 0;

            // Add assistant message placeholder
            const analysisId = (Date.now() + 1).toString();
            setMessages(prev => [...prev, { id: analysisId, role: 'assistant', content: '' }]);

            if (isRealUpload) {
                // Real upload succeeded - call AI for analysis
                try {
                    const response = await fetch('/api/chat', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            messages: [
                                { role: 'user', content: `I just uploaded a document called "${file.name}". Please analyze it and provide a comprehensive summary of the key points, main topics, and important information it contains. Cite specific details from the document.` }
                            ],
                        }),
                    });

                    if (response.ok && response.body) {
                        const reader = response.body.getReader();
                        const decoder = new TextDecoder();
                        let fullContent = '';

                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;

                            const chunk = decoder.decode(value);
                            fullContent += chunk;

                            setMessages(prev => prev.map(m =>
                                m.id === analysisId ? { ...m, content: fullContent } : m
                            ));
                        }
                    } else {
                        // API error - show success message
                        setMessages(prev => prev.map(m =>
                            m.id === analysisId ? { ...m, content: `✅ **${file.name}** has been indexed into your knowledge base.\n\n📊 **RAG Status:** Document processed with **${uploadResult.chunks} chunks**\n\n💡 You can now ask questions about this document and I'll retrieve relevant information using semantic search.` } : m
                        ));
                    }
                } catch (chatError) {
                    console.warn('Chat API error after upload:', chatError);
                    setMessages(prev => prev.map(m =>
                        m.id === analysisId ? { ...m, content: `✅ **${file.name}** has been indexed into your knowledge base.\n\n📊 **RAG Status:** Document processed with **${uploadResult.chunks} chunks**\n\n⚠️ *AI analysis unavailable due to rate limiting. Try asking a question about this document in a moment.*` } : m
                    ));
                }
            } else {
                // Mock fallback - show demo message
                setMessages(prev => prev.map(m =>
                    m.id === analysisId ? { ...m, content: `📄 **${file.name}** has been added to your library.\n\n*Note: Running in demo mode. Full RAG indexing requires API availability.*\n\n💡 You can still explore the interface and try sample queries.` } : m
                ));
            }

            setIsLoading(false);

            // Show sticky note after a delay
            setTimeout(() => {
                setStickyNote({ fileName: file.name });
            }, 1500);

        } catch (error: any) {
            console.error('Upload error:', error);
            const errId = (Date.now() + 2).toString();
            
            // Format error message nicely
            let errorMessage = error.message || 'Unknown error';
            if (errorMessage.includes('rate limit') || errorMessage.includes('quota')) {
                errorMessage = '⚠️ **API Rate Limit**\n\nThe AI service is temporarily rate limited. Please wait a minute and try again.';
            } else {
                errorMessage = `❌ **Failed to process ${file.name}**\n\n${errorMessage}\n\nPlease try again.`;
            }
            
            setMessages(prev => [...prev, {
                id: errId,
                role: 'assistant',
                content: errorMessage,
            }]);
            setIsLoading(false);
        }

        setTimeout(() => toggleMemorySimulation(), 500);
    }, [uploadFile, toggleMemorySimulation]);

    // ─── Handle File Selection ─────────────────────────────────────
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        handleFileUpload(file);
        e.target.value = '';
    };

    // ─── Sticky Note Actions ────────────────────────────────────
    const handleCreateFlashcards = useCallback(() => {
        if (!stickyNote) return;
        const mock = generateMockFlashcards(stickyNote.fileName);
        const deck = addDeck(mock.deckName);
        mock.cards.forEach(c => addCard(deck.id, c.q, c.a, c.d));
        toast.success(`Created deck "${mock.deckName}" with ${mock.cards.length} cards`);
        setStickyNote(null);
        router.push('/flashcards');
    }, [stickyNote, addDeck, addCard, router]);

    const handleCreateNotes = useCallback(() => {
        if (!stickyNote) return;
        const mock = generateMockNote(stickyNote.fileName);
        addNote(mock.title, mock.content);
        toast.success(`Created note: "${mock.title}"`);
        setStickyNote(null);
        router.push('/notes');
    }, [stickyNote, addNote, router]);

    const handleCreateTasks = useCallback(() => {
        if (!stickyNote) return;
        const mockTasks = generateMockTasks(stickyNote.fileName);
        mockTasks.forEach(t => addTask(t.title, t.desc, t.priority));
        toast.success(`Created ${mockTasks.length} study tasks`);
        setStickyNote(null);
        router.push('/tasks');
    }, [stickyNote, addTask, router]);

    // ─── Demo Chat Functionality ────────────────────────────────
    const simulateDemoChat = useCallback(() => {
        const demoQuestions = [
            "What are my automation projects?",
            "Summarize my AI research",
            "What is RAG in AI?",
            "How does MiroCortex use RAG?",
            "Explain vector embeddings"
        ];
        
        const demoResponses = [
            "Based on your documents, you're working on Project Atlas (logistics/warehouse robotics) and Client TGM Express (freight automation). Both focus on increasing efficiency through automation.",
            "Your AI research covers vector embeddings, RAG architectures, local LLM optimization, and React graph visualization performance techniques.",
            "RAG (Retrieval-Augmented Generation) combines information retrieval with language model generation to produce more accurate, contextual responses based on your documents.",
            "MiroCortex uses RAG by converting your documents to vector embeddings, storing them in a knowledge base, and retrieving relevant chunks when answering your questions.",
            "Vector embeddings are numerical representations of data in high-dimensional space where similar items are closer together, enabling semantic search and similarity matching."
        ];
        
        // Clear current messages
        setMessages([]);
        
        // Simulate a conversation
        let delay = 0;
        for (let i = 0; i < demoQuestions.length; i++) {
            const question = demoQuestions[i];
            const response = demoResponses[i];
            
            // Add user message after delay
            setTimeout(() => {
                setMessages(prev => [...prev, {
                    id: `demo-user-${i}`,
                    role: 'user',
                    content: question
                }]);
            }, delay);
            
            delay += 1000; // Wait for user message
            
            // Add assistant response after delay
            setTimeout(() => {
                setMessages(prev => [...prev, {
                    id: `demo-assistant-${i}`,
                    role: 'assistant',
                    content: response
                }]);
            }, delay);
            
            delay += 2000; // Wait for response to appear
        }
        
        toast.success('Demo chat simulation started!');
    }, []);

    // ─── Export Handlers ────────────────────────────────────────
    const handleExportMarkdown = () => {
        exportChatToMarkdown(messages, 'MiroCortex Chat');
        setShowExportMenu(false);
        toast.success('Chat exported as Markdown');
    };

    const handleExportPDF = () => {
        exportChatToPDF(messages, 'MiroCortex Chat');
        setShowExportMenu(false);
        toast.success('Opening print dialog for PDF');
    };

    // ─── Handle Miro Item Drop ──────────────────────────────────
    const handleMiroItemDrop = useCallback(async (e: React.DragEvent) => {
        e.preventDefault();
        setIsMiroDragging(false);
        
        const miroData = e.dataTransfer.getData('application/miro-item');
        if (!miroData) return;
        
        try {
            const item: MiroItem = JSON.parse(miroData);
            
            // Add user message showing the Miro item was dropped
            const userMsgId = Date.now().toString();
            setMessages(prev => [...prev, {
                id: userMsgId,
                role: 'user',
                content: `📌 Analyze my Miro board: **${item.name}** (${item.type} • ${item.itemCount} items)`,
            }]);
            
            setIsLoading(true);
            toggleMemorySimulation();
            
            // Add assistant message placeholder
            const assistantId = (Date.now() + 1).toString();
            setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

            // First, store the Miro board content in the database via upload API
            const miroContent = `# Miro Board: ${item.name}\n\nType: ${item.type}\nItem Count: ${item.itemCount}\nThumbnail: ${item.thumbnail}\n\n## Board Content\n\nThis Miro board contains ${item.itemCount} items and is a ${item.type} type board.`;

            // Create a blob and upload as a text file to index in RAG
            const miroFile = new Blob([miroContent], { type: 'text/plain' });
            const formData = new FormData();
            formData.append('file', miroFile, `miro-${item.id}-${item.name}.txt`);

            // Upload to index in RAG (silent)
            fetch('/api/upload', {
                method: 'POST',
                body: formData,
            }).catch(err => console.log('Miro board indexing:', err));

            // Call chat API for real AI analysis
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        { role: 'user', content: `Analyze this Miro board: "${item.name}" (${item.type} with ${item.itemCount} items). Provide: 1) A comprehensive analysis of what this board type is typically used for, 2) Key insights and best practices for this type of visual content, 3) Suggestions for maximizing value from this board. Be specific and actionable.` }
                    ],
                }),
            });

            if (response.ok && response.body) {
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let fullContent = '';

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    const chunk = decoder.decode(value);
                    fullContent += chunk;

                    setMessages(prev => prev.map(m =>
                        m.id === assistantId ? { ...m, content: fullContent } : m
                    ));
                }
            } else {
                // Fallback message if API fails
                setMessages(prev => prev.map(m =>
                    m.id === assistantId ? { ...m, content: `✅ **${item.name}** has been indexed into your knowledge base.\n\n📊 **Board Type:** ${item.type}\n📝 **Items:** ${item.itemCount}\n\n💡 You can now ask questions about this Miro board and I'll help you analyze its content.` } : m
                ));
            }

            setIsLoading(false);
            setTimeout(() => toggleMemorySimulation(), 500);
            
            // Show sticky note after analysis
            setTimeout(() => {
                setStickyNote({ fileName: `Miro: ${item.name}` });
            }, 1500);
            
            toast.success(`Analyzing "${item.name}" from Miro...`);
            
        } catch (error) {
            console.error('Failed to parse Miro item:', error);
            toast.error('Failed to process Miro item');
            setIsLoading(false);
        }
    }, [toggleMemorySimulation]);

    const handleMiroDragOver = useCallback((e: React.DragEvent) => {
        if (e.dataTransfer.types.includes('application/miro-item')) {
            e.preventDefault();
            setIsMiroDragging(true);
        }
    }, []);

    const handleMiroDragLeave = useCallback((e: React.DragEvent) => {
        // Only reset if leaving the main container
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsMiroDragging(false);
        }
    }, []);

    return (
        <div
            className="flex flex-col h-full bg-[var(--background)] text-[var(--foreground)] relative overflow-hidden"
            onDragOver={handleMiroDragOver}
            onDragLeave={handleMiroDragLeave}
            onDrop={handleMiroItemDrop}
        >
            {/* Miro Drop Zone Overlay */}
            <AnimatePresence>
                {isMiroDragging && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 flex items-center justify-center bg-[#ffd02f]/10 backdrop-blur-sm border-4 border-dashed border-[#ffd02f] rounded-lg pointer-events-none"
                    >
                        <div className="flex flex-col items-center gap-4 p-8 bg-[var(--card)]/90 rounded-2xl shadow-2xl border border-[#ffd02f]/30">
                            <motion.div
                                animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className="w-16 h-16 rounded-xl flex items-center justify-center"
                                style={{ backgroundColor: MIRO_COLORS.yellow }}
                            >
                                <Layout className="w-8 h-8 text-white" />
                            </motion.div>
                            <div className="text-center">
                                <h3 className="text-lg font-bold text-[var(--foreground)]">Drop Miro Board</h3>
                                <p className="text-sm text-[var(--muted-foreground)]">AI will analyze and extract insights</p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Hidden file input */}
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelect}
                accept=".pdf,.txt,.docx,.csv,.png,.jpg,.jpeg,.webp"
            />

            {/* Upload Progress */}
            <UploadProgress
                isUploading={isUploading}
                progress={uploadProgress}
                fileName={uploadFileName}
                status={uploadStatus}
            />

            {/* Background Dotted Surface */}
            <div className="absolute inset-0 z-0 pointer-events-none opacity-5 dark:opacity-20">
                <DottedSurface className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-b from-[var(--background)]/10 via-transparent to-[var(--background)]/80" />
            </div>

            {/* Header */}
            <div className="p-4 border-b border-[var(--border)] bg-[var(--background)]/40 backdrop-blur-md sticky top-0 z-20 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    {/* Empty — clean header */}
                </div>
                <div className="flex items-center gap-2">
                    {messages.length > 0 && (
                        <>
                            <span className="text-xs text-[var(--muted-foreground)] bg-[var(--muted)] px-2 py-0.5 rounded-full border border-[var(--border)]">
                                {documents.length} docs indexed
                            </span>
                            <span className="text-xs text-[var(--muted-foreground)] bg-[var(--muted)] px-2 py-0.5 rounded-full border border-[var(--border)]">RAG Active</span>
                            {/* Export Menu */}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                                onClick={simulateDemoChat}
                                title="Run demo chat simulation"
                            >
                                <Sparkles className="w-4 h-4" />
                            </Button>
                            <div className="relative">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                                    onClick={() => setShowExportMenu(!showExportMenu)}
                                >
                                    <MoreVertical className="w-4 h-4" />
                                </Button>
                                {showExportMenu && (
                                    <div className="absolute right-0 top-10 bg-[var(--popover)] border border-[var(--border)] rounded-lg shadow-xl py-1 min-w-[160px] z-50">
                                        <button
                                            onClick={handleExportMarkdown}
                                            className="w-full px-4 py-2 text-left text-sm text-[var(--popover-foreground)] hover:bg-[var(--accent)] flex items-center gap-2"
                                        >
                                            <Download className="w-4 h-4" />
                                            Export Markdown
                                        </button>
                                        <button
                                            onClick={handleExportPDF}
                                            className="w-full px-4 py-2 text-left text-sm text-[var(--popover-foreground)] hover:bg-[var(--accent)] flex items-center gap-2"
                                        >
                                            <Download className="w-4 h-4" />
                                            Export PDF
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-6 md:p-12 relative z-10 h-full overflow-y-auto">
                <div className="space-y-8 max-w-3xl mx-auto pb-8 pt-4 min-h-full">
                    {messages.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-2 mt-10"
                        >
                            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-[var(--foreground)] mb-4">MIROCORTEX</h1>
                            <p className="text-lg sm:text-xl text-[var(--muted-foreground)] font-light tracking-wide">Second Brain for your Data</p>

                            <div className="mt-8 grid grid-cols-2 gap-3 w-full max-w-md opacity-60">
                                <button
                                    onClick={() => { setInput('What are my automation projects?'); }}
                                    className="p-4 border border-[var(--border)] rounded-xl bg-[var(--card)] hover:bg-[var(--accent)] transition cursor-pointer text-sm text-left text-[var(--card-foreground)] shadow-sm"
                                >
                                    "What are my automation projects?"
                                </button>
                                <button
                                    onClick={() => { setInput('Summarize my AI research'); }}
                                    className="p-4 border border-[var(--border)] rounded-xl bg-[var(--card)] hover:bg-[var(--accent)] transition cursor-pointer text-sm text-left text-[var(--card-foreground)] shadow-sm"
                                >
                                    "Summarize my AI research"
                                </button>
                                <button
                                    onClick={() => { setInput('What is RAG in AI?'); }}
                                    className="p-4 border border-[var(--border)] rounded-xl bg-[var(--card)] hover:bg-[var(--accent)] transition cursor-pointer text-sm text-left text-[var(--card-foreground)] shadow-sm"
                                >
                                    "What is RAG in AI?"
                                </button>
                                <button
                                    onClick={() => { setInput('How does MiroCortex use RAG?'); }}
                                    className="p-4 border border-[var(--border)] rounded-xl bg-[var(--card)] hover:bg-[var(--accent)] transition cursor-pointer text-sm text-left text-[var(--card-foreground)] shadow-sm"
                                >
                                    "How does MiroCortex use RAG?"
                                </button>
                            </div>

                            {/* Upload CTA */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.5 }}
                                className="mt-6"
                            >
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-2 px-5 py-2.5 border-2 border-dashed border-[var(--primary)]/40 rounded-xl text-sm text-[var(--primary)] hover:bg-[var(--primary)]/5 hover:border-[var(--primary)]/60 transition-all font-medium"
                                >
                                    <FileText className="w-4 h-4" />
                                    Upload a document to get started
                                </button>
                            </motion.div>
                        </motion.div>
                    )}

                    {messages.filter(msg => msg.content || msg.role === 'assistant').map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                        >
                            <Avatar className="w-8 h-8 border border-[var(--border)] shadow-sm">
                                {msg.role === 'user' ? (
                                    <AvatarFallback className="bg-[var(--primary)] text-[var(--primary-foreground)]"><User className="w-4 h-4" /></AvatarFallback>
                                ) : (
                                    <AvatarFallback className="bg-[var(--secondary)] text-[var(--secondary-foreground)]"><Bot className="w-4 h-4" /></AvatarFallback>
                                )}
                            </Avatar>

                            <div className={`space-y-2 max-w-[80%]`}>
                                <div className={`p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm backdrop-blur-sm
                                    ${msg.role === 'user'
                                        ? 'bg-[var(--primary)] text-[var(--primary-foreground)] rounded-tr-sm'
                                        : 'bg-[var(--muted)] border border-[var(--border)] text-[var(--foreground)] rounded-tl-sm'
                                    }`}>
                                    {msg.attachment && (
                                        <div className="mb-3">
                                            <div className="flex items-center gap-3 p-3 bg-black/5 dark:bg-white/10 rounded-lg border border-black/5 dark:border-white/10">
                                                <div className="p-2 bg-black/10 dark:bg-white/20 rounded">
                                                    <FileText className="w-5 h-5 text-current" />
                                                </div>
                                                <div className="text-xs opacity-90 truncate max-w-[150px]">
                                                    {msg.content.replace('📎 Uploaded: **', '').replace('**', '')}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {/* Show loading indicator for streaming assistant response */}
                                    {msg.role === 'assistant' && !msg.content ? (
                                        <div className="flex items-center gap-2">
                                            <motion.div
                                                animate={{ opacity: [0.4, 1, 0.4] }}
                                                transition={{ duration: 1.5, repeat: Infinity }}
                                                className="w-2 h-2 bg-current rounded-full"
                                            />
                                            <motion.div
                                                animate={{ opacity: [0.4, 1, 0.4] }}
                                                transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
                                                className="w-2 h-2 bg-current rounded-full"
                                            />
                                            <motion.div
                                                animate={{ opacity: [0.4, 1, 0.4] }}
                                                transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }}
                                                className="w-2 h-2 bg-current rounded-full"
                                            />
                                        </div>
                                    ) : (
                                        <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-pre:bg-transparent dark:prose-invert">
                                            <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                    p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                                    a: ({ node, ...props }) => <a className="text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />,
                                                    ul: ({ node, ...props }) => <ul className="list-disc pl-4 mb-2 space-y-1" {...props} />,
                                                    ol: ({ node, ...props }) => <ol className="list-decimal pl-4 mb-2 space-y-1" {...props} />,
                                                    li: ({ node, ...props }) => <li className="mb-0.5" {...props} />,
                                                    code: ({ node, className, children, ...props }: any) => {
                                                        const match = /language-(\w+)/.exec(className || '')
                                                        return !props.inline && match ? (
                                                            <div className="relative rounded-md border border-[var(--border)] bg-[var(--background)] p-3 my-3 overflow-x-auto">
                                                                <code className={className} {...props}>
                                                                    {children}
                                                                </code>
                                                            </div>
                                                        ) : (
                                                            <code className="bg-black/10 dark:bg-white/10 rounded px-1 py-0.5 text-xs font-mono" {...props}>
                                                                {children}
                                                            </code>
                                                        )
                                                    },
                                                }}
                                            >
                                                {msg.content}
                                            </ReactMarkdown>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ))}

                    {/* Sticky Note — appears after document upload */}
                    <AnimatePresence>
                        {stickyNote && (
                            <DocumentStickyNote
                                fileName={stickyNote.fileName}
                                onCreateFlashcards={handleCreateFlashcards}
                                onCreateNotes={handleCreateNotes}
                                onCreateTasks={handleCreateTasks}
                                onDismiss={() => {
                                    setStickyNote(null);
                                    toast.info('Sticky note dismissed — you can continue chatting!');
                                }}
                            />
                        )}
                    </AnimatePresence>

                    {/* Typing Indicator */}
                    {isLoading && !messages.some(m => m.content === '') && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                            <Avatar className="w-8 h-8 border border-[var(--border)] bg-[var(--secondary)] text-[var(--secondary-foreground)]">
                                <AvatarFallback><Bot className="w-4 h-4" /></AvatarFallback>
                            </Avatar>
                            <div className="p-4 rounded-2xl rounded-tl-sm bg-[var(--muted)] border border-[var(--border)] flex gap-1 items-center h-12">
                                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="w-1.5 h-1.5 bg-zinc-400 rounded-full animate-bounce"></span>
                            </div>
                        </motion.div>
                    )}
                    <div ref={scrollRef} />
                </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="p-6 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/90 to-transparent relative z-20">
                <div className="max-w-3xl mx-auto relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--primary)]/20 to-transparent rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>

                    <form onSubmit={handleSubmit} className="relative">
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask MiroCortex about your notes... (Ctrl+K to focus)"
                            className="w-full bg-[var(--background)]/80 border border-[var(--border)] text-[var(--foreground)] pl-6 pr-28 py-4 rounded-xl focus:ring-1 focus:ring-[var(--ring)] focus:outline-none transition-all font-light placeholder:text-[var(--muted-foreground)] backdrop-blur-xl shadow-lg"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--accent)] transition-colors"
                                title="Upload document"
                            >
                                <Upload className="w-4 h-4" />
                            </button>
                            <Button
                                type="submit"
                                size="icon"
                                disabled={isLoading || !input.trim()}
                                className="w-9 h-9 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary)]/90 transition-colors shadow-md"
                            >
                                <Send className="w-4 h-4" />
                            </Button>
                        </div>
                    </form>
                </div>
                <div className="text-center mt-3 flex items-center justify-center gap-4">
                    <p className="text-[10px] text-[var(--muted-foreground)] font-medium tracking-wide">MIROCORTEX // CONNECTED</p>
                    <span className="text-[10px] text-[var(--muted-foreground)]">Ctrl+U upload • Ctrl+N new chat • Ctrl+D demo</span>
                </div>
            </div>

            <AuthModal open={showAuthModal} onOpenChange={setShowAuthModal} />
        </div>
    );
}
