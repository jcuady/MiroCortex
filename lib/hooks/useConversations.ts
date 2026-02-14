"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase';

export interface Conversation {
    id: string;
    user_id: string;
    title: string;
    created_at: string;
    updated_at: string;
}

export function useConversations(userId: string | undefined) {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch all conversations for the user
    const fetchConversations = useCallback(async () => {
        // Skip DB queries for demo/invalid user IDs
        if (!userId || userId === 'demo-user') {
            setConversations([]);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const { data, error: fetchError } = await supabase
                .from('conversations')
                .select('*')
                .eq('user_id', userId)
                .order('updated_at', { ascending: false })
                .limit(20);

            if (fetchError) {
                // If table doesn't exist, just return empty - not an error
                if (fetchError.code === 'PGRST205' || fetchError.message?.includes('conversations')) {
                    setConversations([]);
                    return;
                }
                throw fetchError;
            }
            setConversations(data || []);
        } catch (err: any) {
            // Silent fail - conversations table may not exist
            setConversations([]);
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    // Create a new conversation
    const createConversation = useCallback(async (title: string = 'New Chat'): Promise<string | null> => {
        if (!userId) return null;

        try {
            const supabase = createClient();
            const { data, error: createError } = await (supabase
                .from('conversations') as any)
                .insert({ user_id: userId, title })
                .select()
                .single();

            if (createError) {
                // If table doesn't exist, generate a local conversation ID
                if (createError.code === 'PGRST205' || createError.message?.includes('conversations')) {
                    const localId = crypto.randomUUID();
                    const localConv: Conversation = {
                        id: localId,
                        user_id: userId,
                        title,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    };
                    setConversations(prev => [localConv, ...prev]);
                    setCurrentConversationId(localId);
                    return localId;
                }
                throw createError;
            }

            // Add to local state
            setConversations(prev => [data, ...prev]);
            setCurrentConversationId(data.id);
            return data.id;
        } catch (err: any) {
            // Silently handle - generate local ID as fallback
            const localId = crypto.randomUUID();
            const localConv: Conversation = {
                id: localId,
                user_id: userId || 'demo-user',
                title,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };
            setConversations(prev => [localConv, ...prev]);
            setCurrentConversationId(localId);
            return localId;
        }
    }, [userId]);

    // Update conversation title
    const updateConversationTitle = useCallback(async (conversationId: string, title: string) => {
        try {
            const supabase = createClient();
            const { error: updateError } = await (supabase
                .from('conversations') as any)
                .update({ title })
                .eq('id', conversationId);

            if (updateError) throw updateError;

            // Update local state
            setConversations(prev =>
                prev.map(conv =>
                    conv.id === conversationId ? { ...conv, title } : conv
                )
            );
        } catch (err: any) {
            console.error('Failed to update conversation title:', err);
        }
    }, []);

    // Delete a conversation
    const deleteConversation = useCallback(async (conversationId: string) => {
        try {
            const supabase = createClient();
            const { error: deleteError } = await supabase
                .from('conversations')
                .delete()
                .eq('id', conversationId);

            if (deleteError) throw deleteError;

            // Remove from local state
            setConversations(prev => prev.filter(conv => conv.id !== conversationId));

            // Clear current if deleted
            if (currentConversationId === conversationId) {
                setCurrentConversationId(null);
            }
        } catch (err: any) {
            console.error('Failed to delete conversation:', err);
            setError(err.message);
        }
    }, [currentConversationId]);

    // Load conversation (switch to it)
    const loadConversation = useCallback((conversationId: string | null) => {
        setCurrentConversationId(conversationId);
    }, []);

    // Auto-fetch on mount or user change
    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    // Format relative time for display
    const formatRelativeTime = (dateString: string): string => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    return {
        conversations,
        currentConversationId,
        isLoading,
        error,
        fetchConversations,
        createConversation,
        updateConversationTitle,
        deleteConversation,
        loadConversation,
        formatRelativeTime
    };
}
