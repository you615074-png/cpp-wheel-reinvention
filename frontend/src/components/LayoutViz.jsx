import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

const LayoutViz = ({ events }) => {
    const svgRef = useRef(null);

    useEffect(() => {
        if (!events || events.length === 0) return;

        // Find the last layout event
        const layoutEvent = [...events].reverse().find(e => e.payload.action === 'layout');
        if (!layoutEvent) return;

        const { className, size, align, members } = layoutEvent.payload;
        const svg = d3.select(svgRef.current);
        svg.selectAll("*").remove();

        const margin = { top: 60, right: 40, bottom: 40, left: 60 };
        const width = 600 - margin.left - margin.right;
        const byteWidth = Math.min(width / size, 50);
        const actualWidth = byteWidth * size;
        const height = 150;

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        // Title
        svg.append("text")
            .attr("x", margin.left)
            .attr("y", 30)
            .attr("fill", "#C5A065")
            .attr("font-size", "16px")
            .attr("font-weight", "bold")
            .text(`Memory Layout: class ${className}`);

        svg.append("text")
            .attr("x", margin.left)
            .attr("y", 50)
            .attr("fill", "#666")
            .attr("font-size", "10px")
            .text(`Total Size: ${size} bytes | Alignment: ${align} bytes`);

        // Draw Bytes
        for (let i = 0; i < size; i++) {
            g.append("rect")
                .attr("x", i * byteWidth)
                .attr("y", 0)
                .attr("width", byteWidth)
                .attr("height", 40)
                .attr("fill", "#1a1a1a")
                .attr("stroke", "#333")
                .attr("stroke-width", 1);

            if (byteWidth > 15) {
                g.append("text")
                    .attr("x", i * byteWidth + byteWidth / 2)
                    .attr("y", 55)
                    .attr("text-anchor", "middle")
                    .attr("fill", "#444")
                    .attr("font-size", "8px")
                    .text(i);
            }
        }

        // Draw Members
        members.forEach((m, idx) => {
            const color = d3.schemeTableau10[idx % 10];

            // Member box
            g.append("rect")
                .attr("x", m.offset * byteWidth)
                .attr("y", 0)
                .attr("width", m.size * byteWidth)
                .attr("height", 40)
                .attr("fill", color)
                .attr("opacity", 0.7)
                .attr("stroke", color)
                .attr("stroke-width", 2);

            // Label
            g.append("text")
                .attr("x", (m.offset + m.size / 2) * byteWidth)
                .attr("y", -10)
                .attr("text-anchor", "middle")
                .attr("fill", color)
                .attr("font-size", "10px")
                .attr("font-weight", "bold")
                .text(m.name);

            g.append("text")
                .attr("x", (m.offset + m.size / 2) * byteWidth)
                .attr("y", 25)
                .attr("text-anchor", "middle")
                .attr("fill", "white")
                .attr("font-size", "9px")
                .text(`${m.type} (${m.size}B)`);
        });

        // Identify Padding
        const used = new Array(size).fill(false);
        members.forEach(m => {
            for (let i = 0; i < m.size; i++) {
                if (m.offset + i < size) used[m.offset + i] = true;
            }
        });

        // Highlight Padding
        let paddingStart = -1;
        for (let i = 0; i <= size; i++) {
            if (i < size && !used[i]) {
                if (paddingStart === -1) paddingStart = i;
            } else {
                if (paddingStart !== -1) {
                    const paddingSize = i - paddingStart;
                    g.append("rect")
                        .attr("x", paddingStart * byteWidth)
                        .attr("y", 0)
                        .attr("width", paddingSize * byteWidth)
                        .attr("height", 40)
                        .attr("fill", "url(#padding-stripe)")
                        .attr("stroke", "#ff4d4d")
                        .attr("stroke-width", 1)
                        .attr("opacity", 0.3);

                    g.append("text")
                        .attr("x", (paddingStart + paddingSize / 2) * byteWidth)
                        .attr("y", 75)
                        .attr("text-anchor", "middle")
                        .attr("fill", "#ff4d4d")
                        .attr("font-size", "9px")
                        .attr("font-style", "italic")
                        .text(`Padding: ${paddingSize}B`);

                    paddingStart = -1;
                }
            }
        }

        // Striped Pattern for Padding
        const defs = svg.append("defs");
        defs.append("pattern")
            .attr("id", "padding-stripe")
            .attr("width", 8)
            .attr("height", 8)
            .attr("patternUnits", "userSpaceOnUse")
            .attr("patternTransform", "rotate(45)")
            .append("rect")
            .attr("width", 4)
            .attr("height", 8)
            .attr("fill", "#ff4d4d");

    }, [events]);

    return (
        <div className="w-full h-full flex flex-col bg-gray-900/50 rounded-xl overflow-hidden p-4">
            <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 600 200"></svg>
        </div>
    );
};

export default LayoutViz;
