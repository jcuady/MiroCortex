"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase';

export interface GraphNode {
    id: string;
    label: string;
    type: 'pdf' | 'image' | 'text' | 'markdown' | 'other';
    size: number; // Based on chunk count
    content?: string;
    created_at: string;
}

export interface GraphEdge {
    source: string;
    target: string;
    weight: number; // Similarity score
}

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

export function useKnowledgeGraph(userId: string | undefined) {
    const [graphData, setGraphData] = useState<GraphData>({ nodes: [], edges: [] });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchGraphData = useCallback(async () => {
        if (!userId) {
            setGraphData({ nodes: [], edges: [] });
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const supabase = createClient();

            // 1. Fetch all documents with their chunk counts
            const { data: documents, error: docError } = await (supabase
                .from('documents') as any)
                .select('id, title, type, content, created_at')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (docError) throw docError;
            if (!documents || documents.length === 0) {
                setGraphData({ nodes: [], edges: [] });
                return;
            }

            // 2. Fetch chunk counts per document
            const { data: chunks, error: chunkError } = await (supabase
                .from('document_chunks') as any)
                .select('document_id')
                .eq('user_id', userId);

            // Count chunks per document
            const chunkCounts: Record<string, number> = {};
            if (chunks) {
                chunks.forEach((chunk: any) => {
                    chunkCounts[chunk.document_id] = (chunkCounts[chunk.document_id] || 0) + 1;
                });
            }

            // 3. Create nodes
            const nodes: GraphNode[] = documents.map((doc: any) => ({
                id: doc.id,
                label: doc.title || 'Untitled',
                type: determineType(doc),
                size: Math.max(1, chunkCounts[doc.id] || 1),
                content: doc.content?.slice(0, 200) || '',
                created_at: doc.created_at
            }));

            // 4. Calculate edges based on semantic similarity
            // For performance, we'll sample embeddings if there are many documents
            const edges: GraphEdge[] = [];

            if (documents.length >= 2) {
                // Fetch embeddings from document_chunks
                const { data: embeddingData, error: embedError } = await (supabase
                    .from('document_chunks') as any)
                    .select('document_id, embedding')
                    .eq('user_id', userId)
                    .limit(100); // Limit for performance

                if (!embedError && embeddingData) {
                    // Group embeddings by document
                    const docEmbeddings: Record<string, number[][]> = {};
                    embeddingData.forEach((chunk: any) => {
                        if (chunk.embedding) {
                            if (!docEmbeddings[chunk.document_id]) {
                                docEmbeddings[chunk.document_id] = [];
                            }
                            docEmbeddings[chunk.document_id].push(chunk.embedding);
                        }
                    });

                    // Calculate average embedding per document
                    const avgEmbeddings: Record<string, number[]> = {};
                    Object.entries(docEmbeddings).forEach(([docId, embeddings]) => {
                        if (embeddings.length > 0) {
                            avgEmbeddings[docId] = averageVectors(embeddings);
                        }
                    });

                    // Calculate pairwise similarity
                    const docIds = Object.keys(avgEmbeddings);
                    for (let i = 0; i < docIds.length; i++) {
                        for (let j = i + 1; j < docIds.length; j++) {
                            const similarity = cosineSimilarity(
                                avgEmbeddings[docIds[i]],
                                avgEmbeddings[docIds[j]]
                            );
                            // Only add edges for significant similarity
                            if (similarity > 0.5) {
                                edges.push({
                                    source: docIds[i],
                                    target: docIds[j],
                                    weight: similarity
                                });
                            }
                        }
                    }
                }
            }

            setGraphData({ nodes, edges });
        } catch (err: any) {
            // Silently handle errors in demo mode (no database)
            if (process.env.NODE_ENV !== 'production') {
                console.warn('Graph data fetch skipped (demo mode)');
            }
            setGraphData({ nodes: [], edges: [] });
        } finally {
            setIsLoading(false);
        }
    }, [userId]);

    // Helper: Determine document type
    const determineType = (doc: any): GraphNode['type'] => {
        if (doc.type) return doc.type;
        const title = (doc.title || '').toLowerCase();
        if (title.endsWith('.pdf')) return 'pdf';
        if (/\.(png|jpg|jpeg|gif|webp)$/.test(title)) return 'image';
        if (title.endsWith('.md')) return 'markdown';
        if (title.endsWith('.txt') || title.endsWith('.csv')) return 'text';
        return 'other';
    };

    // Helper: Average multiple vectors
    const averageVectors = (vectors: number[][]): number[] => {
        if (vectors.length === 0) return [];
        const dim = vectors[0].length;
        const avg = new Array(dim).fill(0);
        vectors.forEach(v => {
            for (let i = 0; i < dim; i++) {
                avg[i] += v[i] / vectors.length;
            }
        });
        return avg;
    };

    // Helper: Cosine similarity between two vectors
    const cosineSimilarity = (a: number[], b: number[]): number => {
        if (a.length !== b.length || a.length === 0) return 0;
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < a.length; i++) {
            dotProduct += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        if (normA === 0 || normB === 0) return 0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    };

    useEffect(() => {
        fetchGraphData();
    }, [fetchGraphData]);

    return {
        graphData,
        isLoading,
        error,
        refetch: fetchGraphData
    };
}
