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

    // Initial Fetch & Session Check (NO anonymous auth creation)
    React.useEffect(() => {
        const initBrain = async () => {
            try {
                const supabase = createClient();

                // 1. Check for existing authenticated session only
                const { data: { session: existingSession }, error: sessionError } = await supabase.auth.getSession();

                // Handle invalid/expired session errors gracefully
                if (sessionError) {
                    console.warn("⚠️ Session error:", sessionError.message);
                    // Clear any stale auth data
                    if (typeof window !== 'undefined') {
                        localStorage.removeItem('sb-umgfmfsfuqzdonliupqu-auth-token');
                    }
                    await supabase.auth.signOut();
                    console.log("👤 Cleared invalid session - Guest mode active");
                    return;
                }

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
            } catch (error: any) {
                console.error("Init error:", error?.message || error);
                // If it's an auth-related error, clear the session
                if (error?.message?.includes('refresh_token') || error?.message?.includes('Refresh Token')) {
                    const supabase = createClient();
                    await supabase.auth.signOut();
                    if (typeof window !== 'undefined') {
                        localStorage.removeItem('sb-umgfmfsfuqzdonliupqu-auth-token');
                    }
                    console.log("👤 Cleared invalid session - Guest mode active");
                }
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
        setUploadProgress(0);
        setUploadStatus('uploading');
        setUploadFileName(file.name);

        try {
            // Check if user is authenticated
            const supabase = createClient();
            const { data: { session: currentSession } } = await supabase.auth.getSession();

            if (!currentSession) {
                throw new Error("Please sign in to upload documents");
            }

            const formData = new FormData();
            formData.append('file', file);

            // Use XMLHttpRequest for progress tracking
            const result = await new Promise<any>((resolve, reject) => {
                const xhr = new XMLHttpRequest();

                xhr.upload.addEventListener('progress', (event) => {
                    if (event.lengthComputable) {
                        const percent = Math.round((event.loaded / event.total) * 50); // 0-50% for upload
                        setUploadProgress(percent);
                    }
                });

                xhr.addEventListener('load', () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        setUploadProgress(50);
                        setUploadStatus('processing');
                        // Simulate processing progress
                        let progress = 50;
                        const interval = setInterval(() => {
                            progress += 10;
                            if (progress >= 90) {
                                clearInterval(interval);
                                setUploadProgress(90);
                            } else {
                                setUploadProgress(progress);
                            }
                        }, 200);

                        try {
                            const data = JSON.parse(xhr.responseText);
                            clearInterval(interval);
                            setUploadProgress(100);
                            setUploadStatus('complete');
                            resolve(data);
                        } catch (e) {
                            clearInterval(interval);
                            reject(new Error('Invalid response'));
                        }
                    } else {
                        try {
                            const errorData = JSON.parse(xhr.responseText);
                            reject(new Error(errorData.error || 'Upload failed'));
                        } catch {
                            reject(new Error(`Upload failed: ${xhr.status}`));
                        }
                    }
                });

                xhr.addEventListener('error', () => reject(new Error('Network error')));
                xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));

                xhr.open('POST', '/api/upload');
                if (currentSession?.access_token) {
                    xhr.setRequestHeader('Authorization', `Bearer ${currentSession.access_token}`);
                }
                xhr.send(formData);
            });

            const newDoc: Source = result;
            addDocument(newDoc);
            refreshChat();

            // Auto-hide progress after 2 seconds
            setTimeout(() => {
                setIsUploading(false);
                setUploadStatus('idle');
                setUploadProgress(0);
            }, 2000);

            return newDoc;
        } catch (error) {
            console.error('File upload error:', error);
            setUploadStatus('error');
            setTimeout(() => {
                setIsUploading(false);
                setUploadStatus('idle');
                setUploadProgress(0);
            }, 3000);
            throw error;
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
