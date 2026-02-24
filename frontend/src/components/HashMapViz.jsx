import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const HashMapViz = ({ events }) => {
    const svgRef = useRef(null);
    const [history, setHistory] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1000);

    useEffect(() => {
        if (!events || events.length === 0) return;

        let snapshots = [];
        // State: { buckets: int, data: [ [ {key, val} ... ], ... ] }
        let currentState = {
            buckets: 5, // Default
            data: [],
            lastAction: "Start",
            highlightBucket: -1
        };

        // Init buckets array
        const initEvt = events.find(e => e.payload.action === 'init');
        if (initEvt) {
            // Ensure integer
            currentState.buckets = parseInt(initEvt.payload.buckets) || 5;
        }
        for (let i = 0; i < currentState.buckets; i++) currentState.data.push([]);

        snapshots.push(JSON.parse(JSON.stringify(currentState)));

        events.forEach(evt => {
            const p = evt.payload;
            if (!p) return;

            // Ensure we don't crash if we miss an init and have mismatched buckets
            // But we can't resize history easily.
            // Just rely on p.bucket being valid.

            let nextState = JSON.parse(JSON.stringify(currentState));
            let actionText = "";

            if (p.action === 'hash_calc') {
                nextState.highlightBucket = parseInt(p.bucket);
                actionText = `Hashing Key ${p.key} -> Bucket ${p.bucket}`;
            } else if (p.action === 'put') {
                const bIdx = parseInt(p.bucket);
                if (nextState.data[bIdx]) {
                    const bucket = nextState.data[bIdx];
                    // Check if update
                    if (p.update) {
                        const existing = bucket.find(item => item.key === p.key);
                        if (existing) existing.val = p.val;
                        actionText = `Update Key ${p.key} -> ${p.val}`;
                    } else {
                        bucket.push({ key: p.key, val: p.val });
                        actionText = `Insert Key ${p.key} : ${p.val} into Bucket ${bIdx}`;
                    }
                    nextState.highlightBucket = bIdx;
                }
            } else if (p.action === 'get') {
                const bIdx = parseInt(p.bucket);
                actionText = p.found ? `Found Key ${p.key} = ${p.val}` : `Key ${p.key} Not Found`;
                nextState.highlightBucket = bIdx;
            } else if (p.action === 'del') {
                const bIdx = parseInt(p.bucket);
                if (nextState.data[bIdx]) {
                    nextState.data[bIdx] = nextState.data[bIdx].filter(item => item.key !== p.key);
                    actionText = `Deleted Key ${p.key}`;
                    nextState.highlightBucket = bIdx;
                }
            }

            if (actionText) {
                nextState.lastAction = actionText;
                snapshots.push(nextState);
                currentState = nextState;
            }
        });

        setHistory(snapshots);
        setCurrentIndex(0);
        setIsPlaying(true);
    }, [events]);

    // Auto-Play
    useEffect(() => {
        let interval;
        if (isPlaying && history.length > 0) {
            interval = setInterval(() => {
                setCurrentIndex(prev => {
                    if (prev < history.length - 1) return prev + 1;
                    setIsPlaying(false);
                    return prev;
                });
            }, speed);
        }
        return () => clearInterval(interval);
    }, [isPlaying, history, speed]);

    // D3 Render
    useEffect(() => {
        if (!svgRef.current || history.length === 0) return;

        const state = history[currentIndex];
        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const width = 600;
        const height = 400; // Taller for buckets

        // Debug Info
        svg.append("text")
            .attr("x", 10)
            .attr("y", 20)
            .attr("fill", "lime")
            .attr("font-size", "10px")
            .attr("font-family", "monospace")
            .text(`Buckets: ${state.buckets} | Events: ${events.length} | Frame: ${currentIndex}`);

        // Define Arrow
        svg.append("defs").append("marker")
            .attr("id", "arrow")
            .attr("viewBox", "0 -5 10 10")
            .attr("refX", 8)
            .attr("refY", 0)
            .attr("markerWidth", 6)
            .attr("markerHeight", 6)
            .attr("orient", "auto")
            .append("path")
            .attr("d", "M0,-5L10,0L0,5")
            .attr("fill", "#666");

        // Title
        svg.append("text")
            .attr("x", width / 2)
            .attr("y", 30)
            .attr("text-anchor", "middle")
            .attr("fill", "#C5A065")
            .attr("font-size", "14px")
            .attr("font-weight", "bold")
            .text(state.lastAction);

        const bucketHeight = 40;
        const bucketWidth = 60;
        const startX = 50;
        const startY = 60;
        const gapY = 20;

        // Render Buckets (Vertical Column)
        for (let i = 0; i < state.buckets; i++) {
            const y = startY + i * (bucketHeight + gapY);

            const g = svg.append("g").attr("transform", `translate(${startX},${y})`);

            // Bucket Index Box
            g.append("rect")
                .attr("width", bucketWidth)
                .attr("height", bucketHeight)
                .attr("fill", state.highlightBucket === i ? "#C5A065" : "#333") // Highlight active bucket
                .attr("stroke", "#555")
                .attr("rx", 4);

            g.append("text")
                .attr("x", bucketWidth / 2)
                .attr("y", bucketHeight / 2 + 5)
                .attr("text-anchor", "middle")
                .attr("fill", state.highlightBucket === i ? "black" : "white")
                .text(`[ ${i} ]`);

            // Render Chain (Horizontal List)
            const chain = state.data[i];
            const nodeGap = 20;
            const nodeWidth = 80;

            if (chain) {
                chain.forEach((item, idx) => {
                    const nodeX = bucketWidth + 40 + idx * (nodeWidth + nodeGap);

                    // Arrow from prev
                    const prevX = idx === 0 ? bucketWidth : bucketWidth + 40 + (idx - 1) * (nodeWidth + nodeGap) + nodeWidth;
                    svg.append("line")
                        .attr("x1", startX + prevX)
                        .attr("y1", y + bucketHeight / 2)
                        .attr("x2", startX + nodeX - 5)
                        .attr("y2", y + bucketHeight / 2)
                        .attr("stroke", "#666")
                        .attr("stroke-width", 2)
                        .attr("marker-end", "url(#arrow)");

                    // Node Box
                    const nodeG = svg.append("g").attr("transform", `translate(${startX + nodeX},${y})`);

                    nodeG.append("rect")
                        .attr("width", nodeWidth)
                        .attr("height", bucketHeight)
                        .attr("fill", "#3b82f6")
                        .attr("rx", 4);

                    nodeG.append("text")
                        .attr("x", nodeWidth / 2)
                        .attr("y", bucketHeight / 2 + 5)
                        .attr("text-anchor", "middle")
                        .attr("fill", "white")
                        .attr("font-size", "10px")
                        .text(`${item.key}:${item.val}`);
                });
            }
        }

    }, [history, currentIndex]);

    if (history.length === 0) return null;

    return (
        <div className="w-full h-full flex flex-col">
            <div className="flex-1 flex items-center justify-center bg-gray-900/50 rounded-t-xl overflow-hidden relative">
                {/* Make sure SVG is visible */}
                <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 600 400" className="block"></svg>
            </div>
            {/* Playback Controls */}
            <div className="h-12 bg-black/40 border-t border-white/5 flex items-center justify-between px-4 rounded-b-xl backdrop-blur-sm">
                <div className="flex items-center gap-2">
                    <button onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))} disabled={currentIndex === 0} className="text-gray-400 disabled:opacity-30">Back</button>
                    <button onClick={() => setIsPlaying(!isPlaying)} className="text-[#C5A065] font-bold w-16">{isPlaying ? 'Pause' : 'Play'}</button>
                    <button onClick={() => setCurrentIndex(Math.min(history.length - 1, currentIndex + 1))} disabled={currentIndex === history.length - 1} className="text-gray-400 disabled:opacity-30">Next</button>
                </div>
                <span className="text-xs text-gray-500 font-mono">
                    {currentIndex}/{history.length - 1}
                </span>
            </div>
        </div>
    );
};

export default HashMapViz;
