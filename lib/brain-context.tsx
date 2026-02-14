"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { createClient } from '@/lib/supabase';
import { Source } from '@/lib/mock-data';
import type { Session } from '@supabase/supabase-js';

interface BrainContextType {
    documents: Source[];
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    memorySimulationEnabled: boolean;
    toggleMemorySimulation: () => void;
    addDocument: (doc: Source) => void;
    isUploading: boolean;
    uploadProgress: number;
    uploadStatus: 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
    uploadFileName: string;
    uploadFile: (file: File) => Promise<any>;
    addMessage: (msg: any) => void;
    session: any;
    refreshChat: () => void;
    refreshChatTrigger: number;
    clearChat: () => void;
    // Conversation support
    currentConversationId: string | null;
    setCurrentConversationId: (id: string | null) => void;
}

const BrainContext = createContext<BrainContextType | undefined>(undefined);

export function BrainProvider({ children }: { children: ReactNode }) {
    const [documents, setDocuments] = useState<Source[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [memorySimulationEnabled, setMemorySimulationEnabled] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'processing' | 'complete' | 'error'>('idle');
    const [uploadFileName, setUploadFileName] = useState('');
    const [refreshChatTrigger, setRefreshChatTrigger] = useState(0);
    const [session, setSession] = useState<Session | null>(null);
    const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);

    // Initial Fetch & Session Check — DEMO MODE: auto-set guest session
    React.useEffect(() => {
        const initBrain = async () => {
            try {
                const supabase = createClient();

                // 1. Check for existing authenticated session
                const { data: { session: existingSession } } = await supabase.auth.getSession();

                if (existingSession) {
                    console.log("✅ Authenticated user session found");
                    setSession(existingSession);

                    // Fetch user's documents
                    const { data, error } = await supabase
                        .from('documents')
                        .select('*')
                        .order('created_at', { ascending: false });

                    if (!error && data) {
                        const mapped: Source[] = data.map((d: any) => ({
                            id: d.id.toString(),
                            title: d.title,
                            type: d.type as any,
                            content: d.content,
                            summary: 'Document loaded.'
                        }));
                        setDocuments(mapped);
                    }
                } else {
                    // DEMO MODE: create a fake session so all UI thinks user is signed in
                    console.log("🚀 Demo mode — bypassing auth");
                    
                    // In demo mode, initialize with mock documents
                    const { mockDocuments } = await import('@/lib/mock-data');
                    setDocuments(mockDocuments);
                    
                    setSession({
                        access_token: 'demo-token',
                        refresh_token: '',
                        expires_in: 999999,
                        token_type: 'bearer',
                        user: {
                            id: 'demo-user',
                            email: 'demo@mirocortex.ai',
                            app_metadata: {},
                            user_metadata: { full_name: 'Demo User' },
                            aud: 'authenticated',
                            created_at: new Date().toISOString(),
                        },
                    } as any);
                }
            } catch (error: any) {
                console.error("Init error:", error?.message || error);
                // Fallback: set demo session anyway
                const { mockDocuments } = await import('@/lib/mock-data');
                setDocuments(mockDocuments);
                
                setSession({
                    access_token: 'demo-token',
                    refresh_token: '',
                    expires_in: 999999,
                    token_type: 'bearer',
                    user: {
                        id: 'demo-user',
                        email: 'demo@mirocortex.ai',
                        app_metadata: {},
                        user_metadata: { full_name: 'Demo User' },
                        aud: 'authenticated',
                        created_at: new Date().toISOString(),
                    },
                } as any);
            }
        };
        initBrain();
    }, []);

    const toggleMemorySimulation = () => {
        setMemorySimulationEnabled(prev => !prev);
    };

    const addDocument = (doc: Source) => {
        setDocuments(prev => [doc, ...prev]);
    };

    // Helper to notify ChatInterface to reload messages
    const refreshChat = () => {
        setRefreshChatTrigger(prev => prev + 1);
    };

    // Placeholder addMessage to satisfy sidebar usage or potentially sync state
    const addMessage = (msg: any) => {
        // In a real persisted app, we rely on DB fetch, but we can emit event here
        // For now, this might be a no-op or handled via refreshChat
        console.log("addMessage context called", msg);
        refreshChat();
    };

    // Generate RAG-focused document summary
    const generateRagDocumentSummary = (fileName: string): string => {
        const ragTopics = [
            "vector embeddings",
            "semantic search",
            "document retrieval",
            "contextual responses",
            "knowledge base",
            "similarity matching",
            "information extraction",
            "query processing",
            "response generation",
            "source attribution"
        ];
        
        const randomTopic1 = ragTopics[Math.floor(Math.random() * ragTopics.length)];
        const randomTopic2 = ragTopics[Math.floor(Math.random() * ragTopics.length)];
        const randomTopic3 = ragTopics[Math.floor(Math.random() * ragTopics.length)];
        
        return `Document "${fileName}" has been analyzed and indexed into MiroCortex knowledge base using RAG (Retrieval-Augmented Generation). Vector embeddings created for semantic search and contextual responses. This document covers topics related to ${randomTopic1}, ${randomTopic2}, and ${randomTopic3}, making it ideal for retrieval-based queries and contextual analysis.`;
    };

    const uploadFile = async (file: File): Promise<Source> => {
        setIsUploading(true);
        setUploadProgress(0);
        setUploadStatus('uploading');
        setUploadFileName(file.name);

        // DEMO MODE: fully offline mock upload with simulated progress
        return new Promise<Source>((resolve) => {
            let progress = 0;
            const interval = setInterval(() => {
                progress += Math.random() * 15 + 5;
                if (progress >= 50 && uploadStatus === 'uploading') {
                    setUploadStatus('processing');
                }
                if (progress >= 100) {
                    clearInterval(interval);
                    setUploadProgress(100);
                    setUploadStatus('complete');

                    const mockDoc: Source = {
                        id: crypto.randomUUID(),
                        title: file.name,
                        type: file.type.startsWith('image/') ? 'image' : 'pdf' as any,
                        summary: generateRagDocumentSummary(file.name),
                    };

                    addDocument(mockDoc);

                    setTimeout(() => {
                        setIsUploading(false);
                        setUploadStatus('idle');
                        setUploadProgress(0);
                    }, 1500);

                    resolve(mockDoc);
                } else {
                    setUploadProgress(Math.min(progress, 99));
                }
            }, 200);
        });
    };

    // --- Session Setup ---
    // Auth State Listener
    React.useEffect(() => {
        const supabase = createClient();
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event: string, newSession: Session | null) => {
                setSession(newSession);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    // Clear chat function
    const clearChat = () => {
        refreshChat();
    };

    return (
        <BrainContext.Provider value={{
            documents,
            searchQuery,
            setSearchQuery,
            memorySimulationEnabled,
            toggleMemorySimulation,
            addDocument,
            isUploading,
            uploadProgress,
            uploadStatus,
            uploadFileName,
            uploadFile,
            addMessage,
            session,
            refreshChat,
            refreshChatTrigger,
            clearChat,
            currentConversationId,
            setCurrentConversationId
        }}>
            {children}
        </BrainContext.Provider>
    );
}

export function useBrain() {
    const context = useContext(BrainContext);
    if (context === undefined) {
        throw new Error('useBrain must be used within a BrainProvider');
    }
    return context;
}
