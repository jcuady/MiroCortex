"use client";

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase';

export interface ChatSession {
    id: string;
    title: string;
    created_at: string;
    updated_at: string;
    message_count: number;
}

export function useRecentChats() {
    const [chats, setChats] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchChats();
    }, []);

    async function fetchChats() {
        try {
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();

            if (!session) {
                setLoading(false);
                return;
            }

            // Fetch unique chat sessions from messages
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) {
                console.error('Error fetching chats:', error);
                setLoading(false);
                return;
            }

            // Group messages by date to create chat sessions
            const sessions = groupMessagesBySession(data || []);
            setChats(sessions);
            setLoading(false);
        } catch (error) {
            console.error('Error:', error);
            setLoading(false);
        }
    }

    function groupMessagesBySession(messages: any[]): ChatSession[] {
        const sessionMap = new Map<string, any[]>();

        messages.forEach(msg => {
            const date = new Date(msg.created_at).toLocaleDateString();
            if (!sessionMap.has(date)) {
                sessionMap.set(date, []);
            }
            sessionMap.get(date)!.push(msg);
        });

        return Array.from(sessionMap.entries()).map(([date, msgs]) => {
            const firstMsg = msgs[msgs.length - 1];
            const title = msgs.length > 0 && msgs[0].content
                ? msgs[0].content.slice(0, 50) + '...'
                : 'New Chat';

            return {
                id: date,
                title,
                created_at: firstMsg.created_at,
                updated_at: msgs[0].created_at,
                message_count: msgs.length
            };
        });
    }

    return {
        chats,
        loading,
        refresh: fetchChats
    };
}
