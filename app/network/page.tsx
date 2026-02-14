"use client";

import { useState } from 'react';
import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { DocumentViewer } from "@/components/document-viewer";
import { useKnowledgeGraph, GraphNode } from "@/lib/hooks/useKnowledgeGraph";
import { useBrain } from "@/lib/brain-context";
import { motion } from "framer-motion";
import { Loader2, Network, RefreshCw, Share2, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";

// Miro Colors
const MIRO = {
    yellow: '#ffd02f',
    blue: '#4262ff',
    red: '#f24726',
    green: '#8fd14f',
    violet: '#da0063',
    cyan: '#12cdd4',
    dark: '#050038',
};

export default function ConnectionsPage() {
    const { session } = useBrain();
    const userId = session?.user?.id;
    const { graphData, isLoading, refetch } = useKnowledgeGraph(userId);

    const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
    const [isViewerOpen, setIsViewerOpen] = useState(false);

    const isAuthenticated = session && !session.user?.is_anonymous;

    const handleNodeClick = (node: GraphNode) => {
        setSelectedNode({
            ...node,
            // Map to Document format expected by viewer
        } as any);
        setIsViewerOpen(true);
    };

    return (
        <MiroCortexLayout>
            <div className="flex flex-col min-h-screen w-full bg-white">

                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center justify-between max-w-7xl mx-auto">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg" style={{ backgroundColor: `${MIRO.cyan}20` }}>
                                <GitBranch className="w-5 h-5" style={{ color: MIRO.cyan }} />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-[#050038] tracking-tight">
                                    Connections
                                </h1>
                                <p className="text-xs text-[#050038]/60">
                                    Visual map of how your knowledge connects
                                </p>
                            </div>
                        </div>

                        {isAuthenticated && graphData.nodes.length > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={refetch}
                                disabled={isLoading}
                                className="text-[#050038]/60 hover:text-[#050038]"
                            >
                                <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 relative">
                    {!isAuthenticated ? (
                        // Not Authenticated State
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex-1 flex flex-col items-center justify-center text-center py-20 h-full"
                        >
                            <div className="p-6 rounded-2xl mb-6" style={{ backgroundColor: `${MIRO.cyan}10` }}>
                                <GitBranch className="w-12 h-12" style={{ color: MIRO.cyan }} />
                            </div>
                            <h2 className="text-xl font-semibold text-[#050038] mb-2">
                                Sign in to view your Connections
                            </h2>
                            <p className="text-sm text-[#050038]/60 mb-6 max-w-md">
                                See how your documents and Miro boards connect through AI-powered semantic analysis.
                            </p>
                        </motion.div>
                    ) : isLoading && graphData.nodes.length === 0 ? (
                        // Loading State
                        <div className="flex-1 flex items-center justify-center h-[calc(100vh-80px)]">
                            <div className="flex flex-col items-center gap-3">
                                <Loader2 className="w-8 h-8 animate-spin" style={{ color: MIRO.cyan }} />
                                <p className="text-sm text-[#050038]/60">Mapping your connections...</p>
                            </div>
                        </div>
                    ) : graphData.nodes.length === 0 ? (
                        // Empty State
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex-1 flex flex-col items-center justify-center text-center py-20 h-[calc(100vh-80px)]"
                        >
                            <div className="p-6 rounded-2xl mb-6" style={{ backgroundColor: `${MIRO.violet}10` }}>
                                <Network className="w-12 h-12" style={{ color: MIRO.violet }} />
                            </div>
                            <h2 className="text-xl font-semibold text-[#050038] mb-2">
                                No connections yet
                            </h2>
                            <p className="text-sm text-[#050038]/60 mb-6 max-w-md">
                                Import Miro boards or upload documents. The AI will automatically find connections
                                between your content based on topics, themes, and concepts.
                            </p>
                            <Button
                                className="rounded-full px-6"
                                style={{ backgroundColor: MIRO.yellow, color: MIRO.dark }}
                                onClick={() => window.location.href = '/chat'}
                            >
                                Go to Chat
                            </Button>
                        </motion.div>
                    ) : (
                        // Graph View
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="h-[calc(100vh-80px)] w-full"
                        >
                            <KnowledgeGraph
                                data={graphData}
                                onNodeClick={handleNodeClick}
                                isLoading={isLoading}
                            />
                        </motion.div>
                    )}
                </div>

                {/* Stats Bar */}
                {isAuthenticated && graphData.nodes.length > 0 && (
                    <div className="px-6 py-3 border-t border-gray-200 bg-white">
                        <div className="max-w-7xl mx-auto flex items-center justify-between">
                            <div className="flex gap-6 text-xs text-[#050038]/60">
                                <span>
                                    <strong className="text-[#050038]">{graphData.nodes.length}</strong> Items
                                </span>
                                <span>
                                    <strong className="text-[#050038]">{graphData.edges.length}</strong> Connections
                                </span>
                            </div>
                            <p className="text-xs text-[#050038]/50">
                                Click a node to view • Scroll to zoom • Drag to pan
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Document Viewer Modal */}
            <DocumentViewer
                document={selectedNode ? {
                    id: selectedNode.id,
                    title: selectedNode.label,
                    content: selectedNode.content || '',
                    type: selectedNode.type,
                    created_at: selectedNode.created_at
                } : null}
                isOpen={isViewerOpen}
                onClose={() => setIsViewerOpen(false)}
            />
        </MiroCortexLayout>
    );
}
