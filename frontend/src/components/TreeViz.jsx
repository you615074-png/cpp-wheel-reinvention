import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

// -----------------------------------------------------------------------------
// Component: TreeViz
// -----------------------------------------------------------------------------
const TreeViz = ({ events }) => {
    const svgRef = useRef(null);

    // Playback State
    const [history, setHistory] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1000);

    // -------------------------------------------------------------------------
    // 1. Process Events into History Snapshots (Forest Reconstruction)
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (!events || events.length === 0) return;

        let snapshots = [];
        // Authoritative State: Map ID -> Node Object (Live References)
        let liveNodesMap = {};
        let lastAction = "Start";

        // Helper: safe deep clone for snapshot
        const cloneNode = (node) => {
            if (!node) return null;
            return {
                ...node,
                children: (node.children || []).map(c => cloneNode(c))
            };
        };

        // Initial empty frame
        snapshots.push({ root: { id: 'SUPER', children: [] }, lastAction: "Init" });

        events.forEach(evt => {
            const p = evt.payload;
            if (!p) return;

            if (p.action === 'node_new') {
                liveNodesMap[p.id] = {
                    name: p.value.toString(),
                    id: p.id,
                    value: p.value,
                    children: [], // D3 expects children array
                    _left: null,
                    _right: null,
                    parentNodeId: null // No parent initially
                };
                lastAction = `Inserted Node ${p.value}`;
            } else if (p.action === 'link') {
                const parent = liveNodesMap[p.parent];
                const child = liveNodesMap[p.child] || null;

                if (parent) {
                    if (p.dir === 'left') {
                        // Unlink previous child -> it becomes an orphan root
                        if (parent._left) parent._left.parentNodeId = null;
                        parent._left = child;
                    } else {
                        if (parent._right) parent._right.parentNodeId = null;
                        parent._right = child;
                    }

                    // Link new child -> it loses root status
                    if (child) {
                        // CRITICAL: Enforce Single Parent Rule
                        // If child already has a parent, detach it from the old parent first.
                        if (child.parentNodeId) {
                            const oldParent = liveNodesMap[child.parentNodeId];
                            if (oldParent) {
                                if (oldParent._left === child) oldParent._left = null;
                                if (oldParent._right === child) oldParent._right = null;
                                // Update old parent's D3 children array immediately
                                oldParent.children = [
                                    oldParent._left || { id: `phantom_${oldParent.id}_L`, isPhantom: true },
                                    oldParent._right || { id: `phantom_${oldParent.id}_R`, isPhantom: true }
                                ];
                            }
                        }
                        child.parentNodeId = parent.id;
                    }

                    // Prepare children array for D3 (Visual Structure)
                    // Use Phantoms to force BST Layout
                    parent.children = [
                        parent._left || { id: `phantom_${parent.id}_L`, isPhantom: true },
                        parent._right || { id: `phantom_${parent.id}_R`, isPhantom: true }
                    ];
                }
                lastAction = `Linked ${parent?.name} -> ${child ? child.name : 'null'}`;
            }

            // 2. Forest Detection: Find ALL independent trees
            const forestRoots = [];
            const allIds = Object.keys(liveNodesMap);

            for (let id of allIds) {
                const node = liveNodesMap[id];
                // A Root is any non-phantom node with NO parent pointer
                if (!node.parentNodeId && !node.isPhantom) {
                    forestRoots.push(cloneNode(node));
                }
            }

            // 3. Create invisible Super Root to hold the forest
            const superRoot = {
                id: 'SUPER_ROOT',
                name: 'ROOT',
                children: forestRoots,
                isSuperRoot: true
            };

            snapshots.push({ root: superRoot, lastAction });
        });

        setHistory(snapshots);
        setCurrentIndex(0);
        setIsPlaying(true);
    }, [events]);

    // -------------------------------------------------------------------------
    // 2. Auto-Play Timer
    // -------------------------------------------------------------------------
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

    // -------------------------------------------------------------------------
    // 3. D3 Render Logic (Forest Support)
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (!svgRef.current || history.length === 0) return;

        const state = history[currentIndex];
        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const width = 600;
        const height = 300;
        const margin = { top: 40, right: 20, bottom: 20, left: 20 };

        // Title
        svg.append("text")
            .attr("x", width / 2)
            .attr("y", 20)
            .attr("text-anchor", "middle")
            .attr("fill", "#C5A065")
            .attr("font-size", "14px")
            .attr("font-weight", "bold")
            .text(state.lastAction);

        if (!state.root) return;

        try {
            const root = d3.hierarchy(state.root);

            // Adjust layout spacing - looser separation for forest roots
            const treeLayout = d3.tree()
                .size([width - margin.left - margin.right, height - margin.top - margin.bottom])
                .separation((a, b) => {
                    // Give more space between separate trees (children of SuperRoot)
                    if (a.parent === root && b.parent === root) return 2;
                    return a.parent === b.parent ? 1 : 1.2;
                });

            treeLayout(root);

            const g = svg.append("g");
            // Since SuperRoot takes up vertical space, we ignore it and shift drawing up.
            // Normally SuperRoot is at (x, 0). Real Roots are at (x, delta).
            // We want Real Roots to be near top.
            // Let's analyze positions.
            const realRootY = root.children && root.children.length > 0 ? root.children[0].y : 0;
            // Shift group to counter-act SuperRoot's height
            g.attr("transform", `translate(${margin.left},${margin.top - realRootY})`);

            // Filter out SuperRoot and Phantoms for rendering
            const links = root.links().filter(d =>
                !d.source.data.isSuperRoot && // Don't draw link FROM super root
                !d.target.data.isPhantom      // Don't draw link TO phantom
            );

            const nodes = root.descendants().filter(d =>
                !d.data.isSuperRoot &&
                !d.data.isPhantom
            );

            // Links (Straight Lines)
            g.selectAll('.link')
                .data(links)
                .enter()
                .append('line')
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y)
                .attr("stroke", "#555")
                .attr("stroke-width", 2);

            // Nodes
            const nodeGroups = g.selectAll('.node')
                .data(nodes)
                .enter()
                .append('g')
                .attr('class', 'node')
                .attr("transform", d => `translate(${d.x},${d.y})`);

            nodeGroups.append('circle')
                .attr('r', 15)
                .attr("fill", "#3b82f6")
                .attr("stroke", "#fff")
                .attr("stroke-width", 2);

            nodeGroups.append('text')
                .attr("dy", 4)
                .attr("text-anchor", "middle")
                .text(d => d.data.name)
                .attr("fill", "white")
                .attr("font-size", "10px")
                .attr("font-weight", "bold");

        } catch (e) {
            console.error("D3 Render Error:", e);
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", height / 2)
                .attr("text-anchor", "middle")
                .attr("fill", "red")
                .text("Error: " + e.message);
        }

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

export default TreeViz;
