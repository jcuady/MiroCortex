"use client";

import React, { useEffect, useState, useRef, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useBrain } from '@/lib/brain-context';


// Dynamically import ForceGraph2D with no SSR
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), {
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-full text-zinc-500 text-xs">Initializing Neural Link...</div>
});

interface BrainGraphProps {
    refreshTrigger?: number;
}

export function BrainGraph({ refreshTrigger }: BrainGraphProps) {
    const { documents, memorySimulationEnabled } = useBrain();
    const graphRef = useRef<any>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const containerRef = useRef<HTMLDivElement>(null);

    // Update dimensions on resize
    useEffect(() => {
        function handleResize() {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.offsetWidth,
                    height: containerRef.current.offsetHeight
                });
            }
        }

        window.addEventListener('resize', handleResize);
        handleResize();

        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Generate graph data from documents
    const graphData = useMemo(() => {
        // Nodes are documents + 1 central "CORTEX" node
        const nodes = [
            { id: 'CORTEX', group: 'core', val: 20 },
            ...documents.map(doc => ({
                id: doc.id,
                name: doc.title,
                group: doc.type,
                val: 10
            }))
        ];

        // Links: connect everything to Cortex, plus random connections between docs
        const links = documents.map(doc => ({
            source: 'CORTEX',
            target: doc.id
        }));

        // Add some random cross-links for visual complexity
        for (let i = 0; i < documents.length; i++) {
            if (i < documents.length - 1) {
                links.push({
                    source: documents[i].id,
                    target: documents[i + 1].id
                })
            }
        }

        return { nodes, links };
    }, [documents]);

    // Handle memory simulation (just visual motion)
    useEffect(() => {
        if (graphRef.current) {
            if (memorySimulationEnabled) {
                // "Excite" the graph
                graphRef.current.d3Force('charge').strength(-200);
                graphRef.current.d3ReheatSimulation();
            } else {
                // Calm state
                graphRef.current.d3Force('charge').strength(-50);
            }
        }
    }, [memorySimulationEnabled]);

    return (
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-black">
            <div className="absolute top-4 right-4 z-10 pointer-events-none">
                <div className="text-[10px] text-zinc-600 font-mono tracking-widest uppercase">
                    Neural Map // {documents.length} Nodes
                </div>
            </div>

            <ForceGraph2D
                ref={graphRef}
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                backgroundColor="#000000"
                nodeLabel="name"
                nodeColor={(node: any) => node.id === 'CORTEX' ? '#ffffff' : '#a1a1aa'}
                linkColor={() => 'rgba(255,255,255,0.2)'}
                nodeRelSize={6}
                linkWidth={1}
                linkDirectionalParticles={memorySimulationEnabled ? 4 : 0}
                linkDirectionalParticleSpeed={0.005}
                linkDirectionalParticleWidth={2}
                enableNodeDrag={true}
                enableZoomInteraction={true}
                enablePanInteraction={true}
                cooldownTicks={100}
                onEngineStop={() => {
                    if (memorySimulationEnabled && graphRef.current) {
                        graphRef.current.d3ReheatSimulation(); // Keep moving if enabled
                    }
                }}
            />
        </div>
    );
}
