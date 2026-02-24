import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

const SmartPtrViz = ({ events }) => {
    const svgRef = useRef(null);
    const [history, setHistory] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1000);

    useEffect(() => {
        if (!events || events.length === 0) return;

        let snapshots = [];
        // State: 
        // vars: { "name": { target: "block_id" } }
        // blocks: { "id": { use: N, weak: M, ptr: "addr", id: "id" } }
        // data: { "addr": { value: "..." } } -- Simplified: just track if data is freed
        let currentState = {
            vars: {},
            blocks: {},
            dataStatus: {}, // addr -> "alive" | "freed"
            lastAction: "Start"
        };

        snapshots.push(JSON.parse(JSON.stringify(currentState)));

        events.forEach(evt => {
            const p = evt.payload;
            if (!p) return;

            // Deep clone
            let nextState = JSON.parse(JSON.stringify(currentState));
            let actionText = "";

            if (p.action === 'new_block') {
                nextState.blocks[p.id] = { id: p.id, use: p.use, weak: p.weak, ptr: p.ptr };
                nextState.dataStatus[p.ptr] = "alive";
                actionText = "Allocated Control Block";
            } else if (p.action === 'bind_var') {
                nextState.vars[p.var] = { target: p.target, name: p.var };
                actionText = `Bind ${p.var} -> ${p.target ? "Block" : "null"}`;
            } else if (p.action === 'unbind_var') {
                if (nextState.vars[p.var]) {
                    nextState.vars[p.var].target = null; // or delete?
                }
                actionText = `Unbind ${p.var}`;
            } else if (p.action === 'update_ref') {
                if (nextState.blocks[p.id]) {
                    nextState.blocks[p.id].use = p.use;
                    nextState.blocks[p.id].weak = p.weak;
                }
                actionText = `Update RefCount: ${p.use}`;
            } else if (p.action === 'free_data') {
                if (nextState.dataStatus[p.ptr]) {
                    nextState.dataStatus[p.ptr] = "freed";
                }
                actionText = "Data Freed";
            } else if (p.action === 'delete_block') {
                delete nextState.blocks[p.id];
                actionText = "Control Block Deleted";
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
        const height = 300;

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

        const blockWidth = 100;
        const blockHeight = 60;
        const startX = 250;
        const startY = 100;

        // Render Control Blocks (Stacked vertically for simplicity)
        const blockIds = Object.keys(state.blocks);
        const blockPositions = {};

        blockIds.forEach((id, i) => {
            const x = startX;
            const y = startY + i * (blockHeight + 40);
            blockPositions[id] = { x, y };
            const block = state.blocks[id];
            const dataState = state.dataStatus[block.ptr];

            const g = svg.append("g").attr("transform", `translate(${x},${y})`);

            // Control Block Box
            g.append("rect")
                .attr("width", blockWidth)
                .attr("height", blockHeight)
                .attr("rx", 5)
                .attr("fill", "#333")
                .attr("stroke", "#C5A065")
                .attr("stroke-width", 2);

            g.append("text").attr("x", 10).attr("y", 20).attr("fill", "#aaa").attr("font-size", "10px").text("Control Block");
            g.append("text").attr("x", 10).attr("y", 40).attr("fill", "white").text(`Use: ${block.use}`);
            g.append("text").attr("x", 60).attr("y", 40).attr("fill", "#888").text(`Weak: ${block.weak}`);

            // Data Box (to the right)
            const dataX = 150;
            const dataG = g.append("g").attr("transform", `translate(${dataX}, 0)`);

            dataG.append("rect")
                .attr("width", 60)
                .attr("height", blockHeight)
                .attr("fill", dataState === "alive" ? "#3b82f6" : "#333") // Blue alive, Dark freed
                .attr("stroke", dataState === "alive" ? "none" : "#555")
                .attr("stroke-dasharray", dataState === "alive" ? "none" : "4 2")
                .attr("rx", 4);

            dataG.append("text")
                .attr("x", 30)
                .attr("y", 35)
                .attr("text-anchor", "middle")
                .attr("fill", dataState === "alive" ? "white" : "#666")
                .text(dataState === "alive" ? "Data" : "Freed");

            // Pointer from Ctrl to Data
            g.append("line")
                .attr("x1", blockWidth)
                .attr("y1", blockHeight / 2)
                .attr("x2", dataX - 5)
                .attr("y2", blockHeight / 2)
                .attr("stroke", "#555")
                .attr("stroke-width", 2)
                .attr("marker-end", "url(#arrow)");
        });

        // Render Variables (Pointers) on the Left
        const varNames = Object.keys(state.vars);
        varNames.forEach((name, i) => {
            const v = state.vars[name];
            if (!v.target || !blockPositions[v.target]) return; // Null pointer or missing block

            const targetPos = blockPositions[v.target];
            const varsX = 50;
            const varsY = targetPos.y + blockHeight / 2; // Align with target block for now

            const g = svg.append("g").attr("transform", `translate(${varsX},${varsY})`);

            // Variable Box
            g.append("rect")
                .attr("x", -30)
                .attr("y", -15)
                .attr("width", 60)
                .attr("height", 30)
                .attr("fill", "#222")
                .attr("stroke", "#888");

            g.append("text")
                .attr("text-anchor", "middle")
                .attr("dy", 4)
                .attr("fill", "white")
                .text(name);

            // Arrow to Control Block
            svg.append("line")
                .attr("x1", varsX + 30)
                .attr("y1", varsY)
                .attr("x2", targetPos.x - 5)
                .attr("y2", targetPos.y + blockHeight / 2)
                .attr("stroke", "#white")
                .attr("stroke-width", 2)
                .attr("marker-end", "url(#arrow)");
        });

    }, [history, currentIndex]);

    if (history.length === 0) return null;

    return (
        <div className="w-full h-full flex flex-col">
            <div className="flex-1 flex items-center justify-center bg-gray-900/50 rounded-t-xl overflow-hidden">
                <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 600 300"></svg>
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

export default SmartPtrViz;
