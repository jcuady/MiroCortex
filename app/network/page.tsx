"use client";

import { useState } from 'react';
import { MiroCortexLayout } from "@/components/ui/mirocortex-layout";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { DocumentViewer } from "@/components/document-viewer";
import { useKnowledgeGraph, GraphNode } from "@/lib/hooks/useKnowledgeGraph";
import { useBrain } from "@/lib/brain-context";
import { motion } from "framer-motion";
import { Loader2, Network, RefreshCw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NetworkPage() {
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
            <div className="flex flex-col min-h-screen w-full bg-black">

                {/* Header */}
                <div className="px-6 py-4 border-b border-white/5">
                    <div className="flex items-center justify-between max-w-7xl mx-auto">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-white/5 rounded-lg">
                                <Share2 className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h1 className="text-xl font-light text-white tracking-wide">
                                    Knowledge Network
                                </h1>
                                <p className="text-xs text-zinc-500">
                                    Visual map of your documents and their connections
                                </p>
                            </div>
                        </div>

                        {isAuthenticated && graphData.nodes.length > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={refetch}
                                disabled={isLoading}
                                className="text-zinc-400 hover:text-white"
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
                            <div className="p-6 bg-white/5 rounded-full mb-6">
                                <Network className="w-12 h-12 text-zinc-500" />
                            </div>
                            <h2 className="text-xl font-light text-white mb-2">
                                Sign in to view your Knowledge Network
                            </h2>
                            <p className="text-sm text-zinc-500 mb-6 max-w-md">
                                Upload documents and see how they connect to each other through semantic similarity.
                            </p>
                        </motion.div>
                    ) : isLoading && graphData.nodes.length === 0 ? (
                        // Loading State
                        <div className="flex-1 flex items-center justify-center h-[calc(100vh-80px)]">
                            <div className="flex flex-col items-center gap-3">
                                <Loader2 className="w-8 h-8 animate-spin text-zinc-500" />
                                <p className="text-sm text-zinc-500">Building your knowledge graph...</p>
                            </div>
                        </div>
                    ) : graphData.nodes.length === 0 ? (
                        // Empty State
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex-1 flex flex-col items-center justify-center text-center py-20 h-[calc(100vh-80px)]"
                        >
                            <div className="p-6 bg-white/5 rounded-full mb-6">
                                <Network className="w-12 h-12 text-zinc-500" />
                            </div>
                            <h2 className="text-xl font-light text-white mb-2">
                                No documents yet
                            </h2>
                            <p className="text-sm text-zinc-500 mb-6 max-w-md">
                                Upload documents in the chat to build your knowledge network.
                                As you add more documents, you'll see connections form based on their content.
                            </p>
                            <Button
                                variant="outline"
                                className="border-white/20 text-white hover:bg-white/10"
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
                    <div className="px-6 py-3 border-t border-white/5 bg-black">
                        <div className="max-w-7xl mx-auto flex items-center justify-between">
                            <div className="flex gap-6 text-xs text-zinc-500">
                                <span>
                                    <strong className="text-zinc-300">{graphData.nodes.length}</strong> Documents
                                </span>
                                <span>
                                    <strong className="text-zinc-300">{graphData.edges.length}</strong> Connections
                                </span>
                            </div>
                            <p className="text-xs text-zinc-600">
                                Click a node to view document • Scroll to zoom • Drag to pan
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
