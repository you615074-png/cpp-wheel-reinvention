import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const ListViz = ({ events }) => {
    const svgRef = useRef(null);

    // Playback State
    const [history, setHistory] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1000);

    // 1. Process Events into History Snapshots
    useEffect(() => {
        if (!events || events.length === 0) return;

        let snapshots = [];
        // State: Array of { id, value }
        let currentNodes = [];
        let lastAction = "Start";

        // Initial empty state
        snapshots.push({ nodes: [], lastAction: "Init" });

        // Debug logging
        console.log("ListViz received events:", events);

        events.forEach(evt => {
            const p = evt.payload;
            // Guard against malformed payload
            if (!p) return;

            let nextNodes = [...currentNodes]; // Shallow copy array

            if (p.action === 'push_back') {
                nextNodes.push({ id: p.id, value: p.value });
                lastAction = `Push Back ${p.value}`;
            } else if (p.action === 'push_front') {
                nextNodes.unshift({ id: p.id, value: p.value }); // Prepend
                lastAction = `Push Front ${p.value}`;
            } else if (p.action === 'pop_back') {
                nextNodes.pop();
                lastAction = "Pop Back";
            } else if (p.action === 'pop_front') {
                nextNodes.shift();
                lastAction = "Pop Front";
            }

            snapshots.push({ nodes: nextNodes, lastAction });
            currentNodes = nextNodes;
        });

        setHistory(snapshots);
        setCurrentIndex(0);
        setIsPlaying(true);
    }, [events]);

    // 2. Auto-Play Timer
    useEffect(() => {
        let interval;
        if (isPlaying && history.length > 0) {
            interval = setInterval(() => {
                setCurrentIndex(prev => {
                    if (prev < history.length - 1) {
                        return prev + 1;
                    } else {
                        setIsPlaying(false);
                        return prev;
                    }
                });
            }, speed);
        }
        return () => clearInterval(interval);
    }, [isPlaying, history, speed]);

    // 3. D3 Render Logic
    useEffect(() => {
        if (!svgRef.current || history.length === 0) return;

        const state = history[currentIndex];
        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const LOGICAL_WIDTH = 600;
        const LOGICAL_HEIGHT = 200;

        const nodeRadius = 25;
        const gap = 40;
        const totalWidth = state.nodes.length * (nodeRadius * 2 + gap) - gap;
        const startX = (LOGICAL_WIDTH - totalWidth) / 2;
        const centerY = LOGICAL_HEIGHT / 2;

        // Define Arrow Marker
        svg.append("defs").append("marker")
            .attr("id", "arrowhead")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 8) // Offset to not overlap node too much
            .attr("refY", 0)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#666");

        // Draw Title
        svg.append("text")
            .attr("x", LOGICAL_WIDTH / 2)
            .attr("y", 30)
            .attr("text-anchor", "middle")
            .attr("fill", "#C5A065")
            .attr("font-size", "14px")
            .attr("font-weight", "bold")
            .text(state.lastAction);

        // Draw Links (Arrows)
        for (let i = 0; i < state.nodes.length - 1; i++) {
            const x1 = startX + i * (nodeRadius * 2 + gap) + nodeRadius;
            const x2 = startX + (i + 1) * (nodeRadius * 2 + gap) - nodeRadius;

            // Next Pointer
            svg.append("line")
                .attr("x1", x1)
                .attr("y1", centerY - 5)
                .attr("x2", x2 - 5) // Stop short for arrow
                .attr("y2", centerY - 5)
                .attr("stroke", "#4ade80") // Green for next
                .attr("stroke-width", 2)
                .attr("marker-end", "url(#arrowhead)");

            // Prev Pointer (Curved below?)
            // For simplicity, just a parallel line for now, or maybe just Next pointers for MVP?
            // Let's do Doubly Linked: Red line below
            svg.append("line")
                .attr("x1", x2)
                .attr("y1", centerY + 5)
                .attr("x2", x1 + 5)
                .attr("y2", centerY + 5)
                .attr("stroke", "#f87171") // Red for prev
                .attr("stroke-width", 2)
                .attr("marker-end", "url(#arrowhead)");
        }

        // Draw Nodes
        state.nodes.forEach((node, i) => {
            const cx = startX + i * (nodeRadius * 2 + gap) + nodeRadius;

            const g = svg.append("g");

            // Circle
            g.append("circle")
                .attr("cx", cx)
                .attr("cy", centerY)
                .attr("r", nodeRadius)
                .attr("fill", "#3b82f6")
                .attr("stroke", "#fff")
                .attr("stroke-width", 2);

            // Value
            g.append("text")
                .attr("x", cx)
                .attr("y", centerY + 5)
                .attr("text-anchor", "middle")
                .attr("fill", "white")
                .attr("font-weight", "bold")
                .text(node.value);

            // Index/Addr label
            g.append("text")
                .attr("x", cx)
                .attr("y", centerY + nodeRadius + 15)
                .attr("text-anchor", "middle")
                .attr("fill", "#666")
                .attr("font-size", "10px")
                .text(`Node ${node.id}`);
        });

        // NULL terminators?
        if (state.nodes.length > 0) {
            // Head Null (Prev)
            const firstX = startX + nodeRadius;
            // Tail Null (Next)
            const lastX = startX + (state.nodes.length - 1) * (nodeRadius * 2 + gap) + nodeRadius;

            svg.append("text").attr("x", lastX + 40).attr("y", centerY).text("NULL").attr("fill", "#444").attr("font-size", "10px").attr("alignment-baseline", "middle");
            svg.append("text").attr("x", startX - 40).attr("y", centerY).text("NULL").attr("fill", "#444").attr("font-size", "10px").attr("alignment-baseline", "middle");
        }


    }, [history, currentIndex]);

    if (history.length === 0) return null;

    return (
        <div className="w-full h-full flex flex-col">
            <div className="flex-1 flex items-center justify-center bg-gray-900/50 rounded-t-xl overflow-hidden">
                <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 600 200"></svg>
            </div>
            {/* Playback Controls (Same as VectorViz - maybe Refactor later?) */}
            <div className="h-12 bg-black/40 border-t border-white/5 flex items-center justify-between px-4 rounded-b-xl backdrop-blur-sm">
                <div className="flex items-center gap-2">
                    <button onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))} disabled={currentIndex === 0} className="text-gray-400 disabled:opacity-30">Back</button>
                    <button onClick={() => setIsPlaying(!isPlaying)} className="text-[#C5A065] font-bold w-16">{isPlaying ? 'Pause' : 'Play'}</button>
                    <button onClick={() => setCurrentIndex(Math.min(history.length - 1, currentIndex + 1))} disabled={currentIndex === history.length - 1} className="text-gray-400 disabled:opacity-30">Next</button>
                </div>
                {/* ... simple progress ... */}
                <span className="text-xs text-gray-500 font-mono">
                    {currentIndex}/{history.length - 1}
                </span>
            </div>
        </div>
    );
};

export default ListViz;
