import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
    addEdge,
    Background,
    Controls,
    useNodesState,
    useEdgesState,
    Panel,
    useReactFlow,
    ReactFlowProvider
} from 'reactflow';
import 'reactflow/dist/style.css';

import StartNode from './nodes/StartNode';
import OperationNode from './nodes/OperationNode';
import EndNode from './nodes/EndNode';
import { generateCppCode } from '../../utils/codeGenerator';

const nodeTypes = {
    start: StartNode,
    operation: OperationNode,
    end: EndNode,
};

// Inner component to use ReactFlow hooks
const VisualEditorContent = ({ onCodeChange }) => {
    const [nodes, setNodes, onNodesChange] = useNodesState([
        { id: 'start', type: 'start', position: { x: 250, y: 5 }, data: { label: 'Start' } },
        { id: 'end', type: 'end', position: { x: 250, y: 300 }, data: { label: 'End' } },
    ]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);
    const { getNodes } = useReactFlow();

    // Callback to update node data (needed for inputs)
    const onNodeDataChange = useCallback((id, newData) => {
        setNodes((nds) => nds.map((node) => {
            if (node.id === id) {
                return { ...node, data: newData };
            }
            return node;
        }));
    }, [setNodes]);

    // Initial Data attachment & Safety check
    useEffect(() => {
        setNodes((nds) => nds.map(node => {
            // Inject handler if missing
            if (!node.data.onChange) {
                return {
                    ...node,
                    data: { ...node.data, onChange: onNodeDataChange }
                };
            }
            return node;
        }));
    }, [onNodeDataChange, setNodes]);


    const onConnect = useCallback((params) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

    const addNode = () => {
        const id = `op_${Date.now()}`;
        const newNode = {
            id,
            type: 'operation',
            position: { x: 250, y: nodes.length * 100 + 50 },
            data: {
                operation: 'push_back',
                value: 10,
                onChange: onNodeDataChange
            },
        };
        setNodes((nds) => nds.concat(newNode));
    };

    const resetCanvas = () => {
        if (window.confirm("Reset Flow? This will delete all blocks.")) {
            setNodes([
                { id: 'start', type: 'start', position: { x: 250, y: 5 }, data: { label: 'Start' } },
                { id: 'end', type: 'end', position: { x: 250, y: 300 }, data: { label: 'End' } },
            ]);
            setEdges([]);
        }
    };

    const deleteSelected = () => {
        setNodes((nds) => nds.filter(n => !n.selected || n.type === 'start' || n.type === 'end')); // Protect start/end
        setEdges((eds) => eds.filter(e => !e.selected));
    };

    // Generate Code whenever graph changes
    useEffect(() => {
        const code = generateCppCode(nodes, edges);
        onCodeChange(code);
    }, [nodes, edges, onCodeChange]);

    return (
        <>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                fitView
                deleteKeyCode={['Backspace', 'Delete']}
                defaultEdgeOptions={{
                    type: 'default',
                    animated: true,
                    style: { strokeWidth: 3, stroke: '#b1b1b7' },
                }}
            >
                <Background color="#444" gap={16} />
                <Controls />
                <Panel position="top-left" className="bg-transparent p-0 m-4 flex flex-col gap-2">
                    <button
                        onClick={addNode}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded shadow-lg font-bold border border-white/10"
                    >
                        + Add Step
                    </button>
                    <button
                        onClick={deleteSelected}
                        className="bg-red-500/20 hover:bg-red-500/40 text-red-200 px-4 py-2 rounded shadow-lg font-bold border border-red-500/50 text-xs"
                    >
                        Delete Selected
                    </button>
                    <button
                        onClick={resetCanvas}
                        className="bg-gray-700 hover:bg-gray-600 text-gray-300 px-4 py-2 rounded shadow-lg font-bold border border-white/10 text-xs"
                    >
                        Reset Flow
                    </button>
                </Panel>
            </ReactFlow>

            {/* Overlay instruction */}
            {nodes.length <= 2 && edges.length === 0 && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white/20 font-bold text-xl pointer-events-none text-center">
                    Connect "Start" → Steps → "End"
                </div>
            )}
        </>
    );
};

const VisualEditorWrapper = (props) => {
    // Correct usage of named export ReactFlowProvider
    return (
        <div className="w-full h-full bg-gray-900/50 relative group">
            <ReactFlowProvider>
                <VisualEditorContent {...props} />
            </ReactFlowProvider>
        </div>
    )
}

export default VisualEditorWrapper;
