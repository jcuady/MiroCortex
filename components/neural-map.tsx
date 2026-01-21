"use client";

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useBrainGraph, type GraphNode } from '@/lib/hooks/useBrainGraph';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Sparkles } from 'lucide-react';

// Dynamically import ForceGraph3D to avoid SSR issues
const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
    ),
});

interface NeuralMapProps {
    refreshTrigger?: number;
}

export function NeuralMap({ refreshTrigger }: NeuralMapProps) {
    const { data, loading, error } = useBrainGraph(refreshTrigger);
    const fgRef = useRef<any>(null);
    const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
    const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

    // Breathing animation for nodes
    useEffect(() => {
        if (!fgRef.current || !data.nodes.length) return;

        const breathingInterval = setInterval(() => {
            const time = Date.now() * 0.001;

            data.nodes.forEach((node: any) => {
                if (node.__threeObj) {
                    // Sine wave breathing effect
                    const breathe = Math.sin(time + node.id.charCodeAt(0)) * 2;
                    node.__threeObj.position.y += breathe * 0.01;
                }
            });
        }, 50);

        return () => clearInterval(breathingInterval);
    }, [data.nodes]);

    const handleNodeHover = (node: any, prevNode: any) => {
        if (node) {
            setHoveredNode(node as GraphNode);
            // Get mouse position for tooltip
            const event = window.event as MouseEvent;
            if (event) {
                setTooltipPos({ x: event.clientX, y: event.clientY });
            }
        } else {
            setHoveredNode(null);
        }
    };


    const handleNodeClick = (node: any) => {
        if (node) {
            setSelectedNode(node as GraphNode);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full bg-black/40 backdrop-blur-md rounded-xl border border-white/10">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-2 border-white/20 border-t-white rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-zinc-400">Loading neural map...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-full bg-black/40 backdrop-blur-md rounded-xl border border-white/10">
                <div className="text-center space-y-2">
                    <p className="text-sm text-red-400">Failed to load brain graph</p>
                    <p className="text-xs text-zinc-500">{error}</p>
                </div>
            </div>
        );
    }

    if (data.nodes.length === 0) {
        return (
            <div className="flex items-center justify-center h-full bg-black/40 backdrop-blur-md rounded-xl border border-white/10">
                <div className="text-center space-y-2 max-w-sm px-4">
                    <p className="text-sm text-zinc-400">No documents uploaded yet</p>
                    <p className="text-xs text-zinc-600">Upload a document to see your neural map</p>
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-full h-full bg-black/40 backdrop-blur-md rounded-xl border border-white/10 overflow-hidden">
            <ForceGraph3D
                ref={fgRef}
                graphData={data}
                backgroundColor="rgba(0,0,0,0)"
                nodeLabel={(node: any) => node.label}
                nodeColor={(node: any) => {
                    const hue = (parseInt(node.documentId.slice(-6), 16) % 360);
                    return `hsl(${hue}, 70%, 60%)`;
                }}
                nodeVal={8}
                nodeOpacity={0.9}
                nodeResolution={16}
                linkColor={() => 'rgba(255,255,255,0.1)'}
                linkWidth={1}
                linkOpacity={0.3}
                linkDirectionalParticles={2}
                linkDirectionalParticleSpeed={0.005}
                linkDirectionalParticleWidth={2}
                onNodeClick={handleNodeClick}
                onNodeHover={handleNodeHover}
                enableNodeDrag={true}
                enableNavigationControls={true}
                showNavInfo={false}
            />

            {/* Glassmorphism Tooltip */}
            <AnimatePresence>
                {hoveredNode && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.15 }}
                        className="fixed pointer-events-none z-50"
                        style={{
                            left: tooltipPos.x + 15,
                            top: tooltipPos.y + 15,
                        }}
                    >
                        <div className="max-w-xs p-3 bg-black/80 backdrop-blur-xl rounded-lg border border-white/20 shadow-2xl">
                            <div className="text-xs font-semibold text-white mb-1">
                                {hoveredNode.documentTitle}
                            </div>
                            <div className="text-xs text-zinc-300 line-clamp-3">
                                {hoveredNode.content}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Info Badge */}
            <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                <p className="text-xs text-zinc-400">
                    <span className="text-white font-semibold">{data.nodes.length}</span> nodes
                </p>
            </div>
        </div>
    );
}
