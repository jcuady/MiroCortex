"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase';

export interface GraphNode {
    id: string;
    label: string;
    content: string;
    documentTitle: string;
    documentId: string;
    documentSummary?: string;
    chunkIndex: number;
    messageId?: string; // For navigation to specific chat
    x?: number;
    y?: number;
    z?: number;
}

export interface GraphLink {
    source: string;
    target: string;
}

export interface BrainGraphData {
    nodes: GraphNode[];
    links: GraphLink[];
}

export function useBrainGraph(refreshTrigger?: number) {
    const [data, setData] = useState<BrainGraphData>({ nodes: [], links: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchGraphData = useCallback(async () => {
        try {
            setLoading(true);
            const supabase = createClient();

            // Get current user
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setData({ nodes: [], links: [] });
                setLoading(false);
                return;
            }

            // Fetch document chunks with optimized query including document metadata
            const { data: chunks, error: chunkError } = await supabase
                .from('document_chunks')
                .select(`
                    id,
                    document_id,
                    content,
                    chunk_index,
                    documents!inner(title, metadata)
                `)
                .eq('user_id', user.id)
                .order('chunk_index', { ascending: true })
                .limit(100); // Limit for performance

            if (chunkError) throw chunkError;

            if (!chunks || chunks.length === 0) {
                setData({ nodes: [], links: [] });
                setLoading(false);
                return;
            }

            // Create a map of document summaries
            const documentSummaries = new Map<string, string>();
            chunks.forEach((chunk: any) => {
                if (chunk.documents?.metadata?.summary && !documentSummaries.has(chunk.document_id)) {
                    documentSummaries.set(chunk.document_id, chunk.documents.metadata.summary);
                }
            });

            // Transform chunks to nodes
            const nodes: GraphNode[] = chunks.map((chunk: any) => ({
                id: chunk.id,
                label: chunk.content.substring(0, 50) + '...',
                content: chunk.content,
                documentTitle: chunk.documents?.title || 'Unknown',
                documentId: chunk.document_id,
                documentSummary: documentSummaries.get(chunk.document_id) || 'No summary available',
                chunkIndex: chunk.chunk_index,
            }));

            // Create links between chunks from the same document
            const links: GraphLink[] = [];
            const documentGroups = new Map<string, string[]>();

            // Group chunks by document
            chunks.forEach((chunk: any) => {
                if (!documentGroups.has(chunk.document_id)) {
                    documentGroups.set(chunk.document_id, []);
                }
                documentGroups.get(chunk.document_id)!.push(chunk.id);
            });

            // Create sequential links within each document
            documentGroups.forEach((chunkIds) => {
                for (let i = 0; i < chunkIds.length - 1; i++) {
                    links.push({
                        source: chunkIds[i],
                        target: chunkIds[i + 1],
                    });
                }
            });

            setData({ nodes, links });
            setError(null);
        } catch (err: any) {
            console.error('Error fetching brain graph:', err);
            setError(err.message || 'Failed to load brain graph');
            setData({ nodes: [], links: [] });
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchGraphData();
    }, [fetchGraphData, refreshTrigger]);

    return { data, loading, error, refresh: fetchGraphData };
}

