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
    uploadFile: (file: File) => Promise<any>;
    addMessage: (msg: any) => void; // Placeholder to sync with local chat state if needed
    session: any; // Using any for simplicity with Supabase session type for now
    refreshChat: () => void;
    refreshChatTrigger: number;
    clearChat: () => void; // New function to clear chat
}

const BrainContext = createContext<BrainContextType | undefined>(undefined);

export function BrainProvider({ children }: { children: ReactNode }) {
    const [documents, setDocuments] = useState<Source[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [memorySimulationEnabled, setMemorySimulationEnabled] = useState(true); // Active by default
    const [isUploading, setIsUploading] = useState(false);
    const [refreshChatTrigger, setRefreshChatTrigger] = useState(0);
    const [session, setSession] = useState<Session | null>(null);

    // Initial Fetch & Session Check (NO anonymous auth creation)
    React.useEffect(() => {
        const initBrain = async () => {
            try {
                const supabase = createClient();

                // 1. Check for existing authenticated session only
                const { data: { session: existingSession } } = await supabase.auth.getSession();

                if (existingSession) {
                    console.log("✅ Authenticated user session found");
                    setSession(existingSession);

                    // 2. Fetch user's documents (only if authenticated)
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
                    console.log("👤 Guest mode - no authentication required");
                    // Guests can use the app without any session
                    // Auth will be required when they hit limits or want to upload
                }
            } catch (error) {
                console.error("Init error:", error);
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

    const uploadFile = async (file: File) => {
        setIsUploading(true);

        try {
            // Check if user is authenticated
            const supabase = createClient();
            const { data: { session: currentSession } } = await supabase.auth.getSession();

            if (!currentSession) {
                // Guest user trying to upload - require signup
                throw new Error("Please sign in to upload documents");
            }

            const formData = new FormData();
            formData.append('file', file);

            const headers: HeadersInit = {};

            // Add auth token
            if (currentSession?.access_token) {
                headers['Authorization'] = `Bearer ${currentSession.access_token}`;
            }

            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
                headers
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
                throw new Error(errorData.error || `Upload failed: ${response.status}`);
            }

            const newDoc: Source = await response.json();
            addDocument(newDoc);
            refreshChat(); // Trigger updates
            return newDoc; // Return for usage in components
        } catch (error) {
            console.error('File upload error:', error);
            throw error;
        } finally {
            setIsUploading(false);
        }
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
            uploadFile,
            addMessage,
            session,
            refreshChat,
            refreshChatTrigger,
            clearChat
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
