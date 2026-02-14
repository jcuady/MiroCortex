"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase';

export interface Document {
    id: string;
    user_id: string;
    title: string;
    content: string;
    type: 'pdf' | 'image' | 'text' | 'markdown' | 'other';
    file_url?: string;
    metadata?: Record<string, any>;
    created_at: string;
}

export function useDocuments(userId: string | undefined) {
    const [documents, setDocuments] = useState<Document[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch all documents for the user
    const fetchDocuments = useCallback(async () => {
        if (!userId) {
            setDocuments([]);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const { data, error: fetchError } = await (supabase
                .from('documents') as any)
                .select('id, user_id, title, content, type, file_url, metadata, created_at')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(50);

            if (fetchError) throw fetchError;

            // Map to our Document interface
            const mappedDocs: Document[] = (data || []).map((doc: any) => ({
                ...doc,
                type: determineDocumentType(doc)
            }));

            setDocuments(mappedDocs);
        } catch (err: any) {
            // Silently handle errors in demo mode (no database)
            if (process.env.NODE_ENV !== 'production') {
                console.warn('Documents fetch skipped (demo mode)');
            }
            setDocuments([]);
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    // Delete a document
    const deleteDocument = useCallback(async (documentId: string) => {
        try {
            const supabase = createClient();

            // First delete associated chunks
            await (supabase
                .from('document_chunks') as any)
                .delete()
                .eq('document_id', documentId);

            // Then delete the document
            const { error: deleteError } = await (supabase
                .from('documents') as any)
                .delete()
                .eq('id', documentId);

            if (deleteError) throw deleteError;

            // Remove from local state
            setDocuments(prev => prev.filter(doc => doc.id !== documentId));
            return true;
        } catch (err: any) {
            console.error('Failed to delete document:', err);
            setError(err.message);
            return false;
        }
    }, []);

    // Helper to determine document type
    const determineDocumentType = (doc: any): Document['type'] => {
        if (doc.type) return doc.type;

        const title = (doc.title || '').toLowerCase();
        if (title.endsWith('.pdf')) return 'pdf';
        if (title.endsWith('.png') || title.endsWith('.jpg') || title.endsWith('.jpeg') || title.endsWith('.gif') || title.endsWith('.webp')) return 'image';
        if (title.endsWith('.md')) return 'markdown';
        if (title.endsWith('.txt') || title.endsWith('.csv')) return 'text';
        return 'other';
    };

    // Get preview text from content
    const getPreview = (content: string, maxLength: number = 100): string => {
        if (!content) return '';
        const cleaned = content.replace(/\n+/g, ' ').trim();
        return cleaned.length > maxLength ? cleaned.slice(0, maxLength) + '...' : cleaned;
    };

    // Auto-fetch on mount or user change
    useEffect(() => {
        fetchDocuments();
    }, [fetchDocuments]);

    return {
        documents,
        isLoading,
        error,
        fetchDocuments,
        deleteDocument,
        getPreview
    };
}
