import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const VectorViz = ({ events }) => {
    const svgRef = useRef(null);

    // Playback State
    const [history, setHistory] = useState([]); // Array of states: [{ pointer, capacity, size, data, label }]
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1000); // 1 sec per step

    // 1. Process Events into History Snapshots
    useEffect(() => {
        if (!events || events.length === 0) return;

        let snapshots = [];
        let currentState = {
            pointer: null,
            capacity: 0,
            size: 0,
            data: [], // Array of values
            lastAction: "Start"
        };

        // Initial empty state
        snapshots.push(JSON.parse(JSON.stringify(currentState)));

        events.forEach(evt => {
            // Deep copy current state to modify
            let nextState = JSON.parse(JSON.stringify(currentState));
            const p = evt.payload;

            if (p.action === 'alloc') {
                nextState.pointer = p.address;
                nextState.capacity = p.capacity;
                nextState.lastAction = `Allocated ${p.capacity} slots`;
            } else if (p.action === 'write') {
                nextState.data[p.index] = p.value;
                nextState.size = Math.max(nextState.size, p.index + 1);
                nextState.lastAction = `Write ${p.value} at [${p.index}]`;
            } else if (p.action === 'free') {
                nextState.lastAction = "Freed old memory";
            }

            snapshots.push(nextState);
            currentState = nextState;
        });

        setHistory(snapshots);
        setCurrentIndex(0);
        setIsPlaying(true); // Auto-start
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
                        setIsPlaying(false); // Stop at end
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
        svg.selectAll("*").remove(); // Clear previous

        // Use fixed SVG logic units
        const LOGICAL_WIDTH = 500;
        const LOGICAL_HEIGHT = 200;

        const blockSize = 50;
        const gap = 10;
        // Calculate total used width (capacity)
        const totalContentWidth = state.capacity * (blockSize + gap) - gap;

        // Center Start X relative to the FIXED 500 width
        const startX = (LOGICAL_WIDTH - Math.max(0, totalContentWidth)) / 2;
        const startY = LOGICAL_HEIGHT / 2 - blockSize / 2;

        // Draw Title / Action Status
        svg.append("text")
            .attr("x", LOGICAL_WIDTH / 2)
            .attr("y", 30)
            .attr("text-anchor", "middle")
            .attr("fill", "#C5A065")
            .attr("font-size", "14px")
            .attr("font-weight", "bold")
            .text(state.lastAction);

        // Draw Capacity Container (Ghost blocks)
        for (let i = 0; i < state.capacity; i++) {
            svg.append("rect")
                .attr("x", startX + i * (blockSize + gap))
                .attr("y", startY)
                .attr("width", blockSize)
                .attr("height", blockSize)
                .attr("fill", "#2a2a2a")
                .attr("stroke", "#444")
                .attr("rx", 6);
        }

        // Draw Actual Data
        state.data.forEach((val, i) => {
            if (i >= state.capacity) return;

            const g = svg.append("g");

            // Active Block 
            g.append("rect")
                .attr("x", startX + i * (blockSize + gap))
                .attr("y", startY)
                .attr("width", blockSize)
                .attr("height", blockSize)
                .attr("fill", "#3b82f6")
                .attr("opacity", 0.8)
                .attr("rx", 6);

            // Value
            g.append("text")
                .attr("x", startX + i * (blockSize + gap) + blockSize / 2)
                .attr("y", startY + blockSize / 2 + 6)
                .attr("text-anchor", "middle")
                .attr("fill", "white")
                .attr("font-family", "monospace")
                .attr("font-size", "16px")
                .attr("font-weight", "bold")
                .text(val);

            // Index
            g.append("text")
                .attr("x", startX + i * (blockSize + gap) + blockSize / 2)
                .attr("y", startY + blockSize + 20)
                .attr("text-anchor", "middle")
                .attr("fill", "#666")
                .attr("font-size", "10px")
                .text(i);
        });

        // Info Stats
        svg.append("text")
            .attr("x", LOGICAL_WIDTH / 2)
            .attr("y", LOGICAL_HEIGHT - 15)
            .attr("text-anchor", "middle")
            .attr("fill", "#888")
            .attr("font-size", "12px")
            .text(`Size: ${state.size} | Capacity: ${state.capacity}`);

    }, [history, currentIndex]);

    if (history.length === 0) return null;

    return (
        <div className="w-full h-full flex flex-col">
            {/* Visualization Area */}
            <div className="flex-1 flex items-center justify-center bg-gray-900/50 rounded-t-xl overflow-hidden">
                <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 500 200"></svg>
            </div>

            {/* Playback Controls */}
            <div className="h-12 bg-black/40 border-t border-white/5 flex items-center justify-between px-4 rounded-b-xl backdrop-blur-sm">

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                        disabled={currentIndex === 0}
                        className="p-1.5 rounded hover:bg-white/10 text-gray-400 disabled:opacity-30 transition"
                    >
                        Back
                    </button>

                    <button
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="p-1.5 rounded hover:bg-white/10 text-[#C5A065] font-bold transition w-16 text-center"
                    >
                        {isPlaying ? 'Pause' : 'Play'}
                    </button>

                    <button
                        onClick={() => setCurrentIndex(Math.min(history.length - 1, currentIndex + 1))}
                        disabled={currentIndex === history.length - 1}
                        className="p-1.5 rounded hover:bg-white/10 text-gray-400 disabled:opacity-30 transition"
                    >
                        Next
                    </button>
                </div>

                <div className="flex items-center gap-3 flex-1 mx-4">
                    <input
                        type="range"
                        min="0"
                        max={history.length - 1}
                        value={currentIndex}
                        onChange={(e) => {
                            setCurrentIndex(parseInt(e.target.value));
                            setIsPlaying(false); // Pause on scrub
                        }}
                        className="w-full accent-[#C5A065] h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-xs text-gray-500 font-mono w-12 text-right">
                        {currentIndex}/{history.length - 1}
                    </span>
                </div>

            </div>
        </div>
    );
};

export default VectorViz;
