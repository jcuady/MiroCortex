"use client";

import { useRef, useEffect, useState, useCallback } from 'react';
import { GraphData, GraphNode, GraphEdge } from '@/lib/hooks/useKnowledgeGraph';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Maximize2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SimNode extends GraphNode {
    x: number;
    y: number;
    vx: number;
    vy: number;
}

interface KnowledgeGraphProps {
    data: GraphData;
    onNodeClick?: (node: GraphNode) => void;
    onNodeHover?: (node: GraphNode | null) => void;
    isLoading?: boolean;
}

const TYPE_COLORS: Record<string, string> = {
    pdf: '#ef4444',      // red
    image: '#3b82f6',    // blue
    markdown: '#a855f7', // purple
    text: '#22c55e',     // green
    other: '#71717a'     // zinc
};

export function KnowledgeGraph({ data, onNodeClick, onNodeHover, isLoading }: KnowledgeGraphProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [hoveredNode, setHoveredNode] = useState<SimNode | null>(null);
    const nodesRef = useRef<SimNode[]>([]);
    const animationRef = useRef<number | undefined>(undefined);

    // Initialize nodes with positions
    useEffect(() => {
        const centerX = dimensions.width / 2;
        const centerY = dimensions.height / 2;

        nodesRef.current = data.nodes.map((node, i) => ({
            ...node,
            x: centerX + (Math.random() - 0.5) * 300,
            y: centerY + (Math.random() - 0.5) * 300,
            vx: 0,
            vy: 0
        }));
    }, [data.nodes, dimensions]);

    // Force simulation
    useEffect(() => {
        const nodes = nodesRef.current;
        const edges = data.edges;

        const simulate = () => {
            const centerX = dimensions.width / 2;
            const centerY = dimensions.height / 2;

            // Apply forces
            nodes.forEach((node, i) => {
                // Center gravity
                node.vx += (centerX - node.x) * 0.001;
                node.vy += (centerY - node.y) * 0.001;

                // Repulsion from other nodes
                nodes.forEach((other, j) => {
                    if (i !== j) {
                        const dx = node.x - other.x;
                        const dy = node.y - other.y;
                        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                        const force = 500 / (dist * dist);
                        node.vx += (dx / dist) * force;
                        node.vy += (dy / dist) * force;
                    }
                });
            });

            // Spring force from edges
            edges.forEach(edge => {
                const source = nodes.find(n => n.id === edge.source);
                const target = nodes.find(n => n.id === edge.target);
                if (source && target) {
                    const dx = target.x - source.x;
                    const dy = target.y - source.y;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const force = (dist - 150) * 0.01 * edge.weight;
                    source.vx += (dx / dist) * force;
                    source.vy += (dy / dist) * force;
                    target.vx -= (dx / dist) * force;
                    target.vy -= (dy / dist) * force;
                }
            });

            // Apply velocity with damping
            nodes.forEach(node => {
                node.vx *= 0.9;
                node.vy *= 0.9;
                node.x += node.vx;
                node.y += node.vy;

                // Boundary constraints
                const margin = 50;
                node.x = Math.max(margin, Math.min(dimensions.width - margin, node.x));
                node.y = Math.max(margin, Math.min(dimensions.height - margin, node.y));
            });

            draw();
            animationRef.current = requestAnimationFrame(simulate);
        };

        if (nodes.length > 0) {
            simulate();
        }

        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [data.edges, dimensions]);

    // Draw function
    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx || !canvas) return;

        const nodes = nodesRef.current;
        const edges = data.edges;

        // Clear canvas
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Apply transform
        ctx.save();
        ctx.translate(offset.x, offset.y);
        ctx.scale(zoom, zoom);

        // Draw edges
        edges.forEach(edge => {
            const source = nodes.find(n => n.id === edge.source);
            const target = nodes.find(n => n.id === edge.target);
            if (source && target) {
                ctx.beginPath();
                ctx.moveTo(source.x, source.y);
                ctx.lineTo(target.x, target.y);
                ctx.strokeStyle = `rgba(255, 255, 255, ${edge.weight * 0.3})`;
                ctx.lineWidth = edge.weight * 2;
                ctx.stroke();
            }
        });

        // Draw nodes
        nodes.forEach(node => {
            const radius = 8 + node.size * 2;
            const color = TYPE_COLORS[node.type] || TYPE_COLORS.other;

            // Glow effect
            const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, radius * 2);
            gradient.addColorStop(0, color + '40');
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.fillRect(node.x - radius * 2, node.y - radius * 2, radius * 4, radius * 4);

            // Node circle
            ctx.beginPath();
            ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();

            // Border
            ctx.strokeStyle = hoveredNode?.id === node.id ? '#fff' : color + '80';
            ctx.lineWidth = hoveredNode?.id === node.id ? 3 : 1;
            ctx.stroke();

            // Label (only on hover or if few nodes)
            if (hoveredNode?.id === node.id || nodes.length < 8) {
                ctx.font = '11px Inter, sans-serif';
                ctx.fillStyle = '#fff';
                ctx.textAlign = 'center';
                const label = node.label.length > 20 ? node.label.slice(0, 20) + '...' : node.label;
                ctx.fillText(label, node.x, node.y + radius + 14);
            }
        });

        ctx.restore();
    }, [data.edges, zoom, offset, hoveredNode]);

    // Resize handler
    useEffect(() => {
        const updateSize = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };

        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    // Mouse handlers
    const getNodeAt = (x: number, y: number): SimNode | null => {
        const nodes = nodesRef.current;
        const transformedX = (x - offset.x) / zoom;
        const transformedY = (y - offset.y) / zoom;

        for (const node of nodes) {
            const radius = 8 + node.size * 2;
            const dx = transformedX - node.x;
            const dy = transformedY - node.y;
            if (dx * dx + dy * dy < radius * radius) {
                return node;
            }
        }
        return null;
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isDragging) {
            setOffset({
                x: offset.x + (e.clientX - dragStart.x),
                y: offset.y + (e.clientY - dragStart.y)
            });
            setDragStart({ x: e.clientX, y: e.clientY });
        } else {
            const node = getNodeAt(x, y);
            setHoveredNode(node);
            onNodeHover?.(node);
            if (canvasRef.current) {
                canvasRef.current.style.cursor = node ? 'pointer' : 'grab';
            }
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const node = getNodeAt(x, y);

        if (node) {
            onNodeClick?.(node);
        } else {
            setIsDragging(true);
            setDragStart({ x: e.clientX, y: e.clientY });
            if (canvasRef.current) {
                canvasRef.current.style.cursor = 'grabbing';
            }
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        if (canvasRef.current) {
            canvasRef.current.style.cursor = 'grab';
        }
    };

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setZoom(z => Math.max(0.3, Math.min(3, z * delta)));
    };

    const resetView = () => {
        setZoom(1);
        setOffset({ x: 0, y: 0 });
    };

    if (data.nodes.length === 0) {
        return (
            <div className="flex items-center justify-center h-full text-zinc-500">
                {isLoading ? (
                    <RefreshCw className="w-8 h-8 animate-spin" />
                ) : (
                    <p className="text-center">
                        <span className="block text-lg mb-2">No documents yet</span>
                        <span className="text-sm">Upload documents to see your knowledge graph</span>
                    </p>
                )}
            </div>
        );
    }

    return (
        <div ref={containerRef} className="relative w-full h-full bg-zinc-950 rounded-xl overflow-hidden">
            {/* Canvas */}
            <canvas
                ref={canvasRef}
                width={dimensions.width}
                height={dimensions.height}
                onMouseMove={handleMouseMove}
                onMouseDown={handleMouseDown}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
                className="cursor-grab"
            />

            {/* Controls */}
            <div className="absolute bottom-4 right-4 flex gap-2">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setZoom(z => Math.min(3, z * 1.2))}
                    className="bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                >
                    <ZoomIn className="w-4 h-4" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setZoom(z => Math.max(0.3, z / 1.2))}
                    className="bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                >
                    <ZoomOut className="w-4 h-4" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={resetView}
                    className="bg-black/50 hover:bg-black/70 text-white h-8 w-8"
                >
                    <Maximize2 className="w-4 h-4" />
                </Button>
            </div>

            {/* Legend */}
            <div className="absolute top-4 left-4 p-3 bg-black/70 rounded-lg">
                <div className="text-xs text-zinc-400 mb-2">Document Types</div>
                <div className="flex flex-wrap gap-3">
                    {Object.entries(TYPE_COLORS).map(([type, color]) => (
                        <div key={type} className="flex items-center gap-1.5">
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                            <span className="text-xs text-zinc-300 capitalize">{type}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Hover tooltip */}
            {hoveredNode && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute bottom-16 left-4 right-4 p-4 bg-black/80 border border-white/10 rounded-lg"
                >
                    <h3 className="text-white font-medium mb-1">{hoveredNode.label}</h3>
                    <p className="text-xs text-zinc-400 line-clamp-2">{hoveredNode.content}</p>
                    <div className="flex gap-4 mt-2 text-xs text-zinc-500">
                        <span>Type: {hoveredNode.type}</span>
                        <span>Chunks: {hoveredNode.size}</span>
                    </div>
                </motion.div>
            )}

            {/* Stats */}
            <div className="absolute top-4 right-4 text-xs text-zinc-500 bg-black/50 px-2 py-1 rounded">
                {data.nodes.length} nodes • {data.edges.length} connections
            </div>
        </div>
    );
}
