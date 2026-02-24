import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import VectorViz from './components/VectorViz';
import ListViz from './components/ListViz';
import TreeViz from './components/TreeViz';

import SmartPtrViz from './components/SmartPtrViz';
import HashMapViz from './components/HashMapViz';
import LayoutViz from './components/LayoutViz';
import VisualEditor from './components/VisualEditor/VisualEditor';

const DEFAULT_CODE = `#include <iostream>
#include "viz_layout.hpp"

struct MyObject {
    char c;      // 1 byte
    // 3 bytes padding (if alignment is 4)
    int i;       // 4 bytes
    double d;    // 8 bytes
};

int main() {
    LayoutProbe<MyObject>::inspect("MyObject", {
        VIZ_FIELD(MyObject, c, "char"),
        VIZ_FIELD(MyObject, i, "int"),
        VIZ_FIELD(MyObject, d, "double")
    });
    return 0;
}`;

// Helper to detect viz type
const getVizType = (events) => {
    const initEvent = events.find(e => e.payload && e.payload.action === 'init');
    const layoutEvent = events.find(e => e.payload && e.payload.action === 'layout');

    if (layoutEvent) return 'layout';
    if (initEvent && initEvent.payload.type === 'list') return 'list';
    if (initEvent && initEvent.payload.type === 'tree') return 'tree';
    if (initEvent && initEvent.payload.type === 'smart_ptr') return 'smart_ptr';
    if (initEvent && initEvent.payload.type === 'hashmap') return 'hashmap';
    return 'vector';
};

function App() {
    const [code, setCode] = useState(DEFAULT_CODE);
    const [mode, setMode] = useState('visual'); // 'code' or 'visual'
    const [output, setOutput] = useState('');
    const [status, setStatus] = useState('Disconnected');
    const [vizEvents, setVizEvents] = useState([]);
    const [checkMemory, setCheckMemory] = useState(false);
    const ws = useRef(null);

    useEffect(() => {
        ws.current = new WebSocket('ws://localhost:3000');

        ws.current.onopen = () => {
            setStatus('Connected');
        };

        ws.current.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if (data.type === 'stdout') {
                    // Parse mixed content (stdout + hidden JSON events)
                    const lines = data.payload.split('\n');
                    let cleanOutput = '';

                    lines.forEach(line => {
                        if (!line.trim()) return;

                        // Robust JSON Extraction for TTY/Stream noise
                        const startIndex = line.indexOf('{');
                        const endIndex = line.lastIndexOf('}');
                        let parsed = false;

                        if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                            try {
                                const jsonStr = line.substring(startIndex, endIndex + 1);
                                const possibleJson = JSON.parse(jsonStr);
                                if (possibleJson && possibleJson.type === 'viz_event') {
                                    console.log("Parsed Viz Event:", possibleJson.payload);
                                    setVizEvents(prev => [...prev, possibleJson]);
                                    parsed = true;
                                }
                            } catch (e) {
                                // Extraction failed, might be normal text with braces
                            }
                        }

                        if (!parsed) {
                            cleanOutput += line + '\n';
                        }
                    });

                    if (cleanOutput) setOutput(prev => prev + cleanOutput);

                } else if (data.type === 'status') {
                    setOutput(prev => prev + `[STATUS] ${data.payload}\n`);
                } else if (data.type === 'error') {
                    setOutput(prev => prev + `[ERROR] ${data.payload}\n`);
                }
            } catch (e) {
                console.error('Parse error:', e);
            }
        };

        ws.current.onclose = () => setStatus('Disconnected');

        return () => ws.current?.close();
    }, []);

    const handleRun = () => {
        setOutput('');
        setVizEvents([]);
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                type: 'run',
                payload: { code, checkMemory }
            }));
        } else {
            alert('WebSocket not connected');
        }
    };

    return (
        <div className="h-screen w-screen flex flex-col bg-gradient-to-br from-[#121212] via-[#1a1a1a] to-[#0a0a0a] text-gray-200 font-sans selection:bg-gray-600 selection:text-white overflow-hidden">

            {/* Background Abstract Shapes */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-white/[0.02] rounded-full blur-[100px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-black/[0.4] rounded-full blur-[100px]"></div>
            </div>

            {/* Main Layout Container */}
            <div className="relative z-10 flex flex-1 p-6 gap-6 h-full">

                {/* Left Panel: Editor (60%) */}
                <div className="w-[60%] flex flex-col rounded-2xl border border-white/10 shadow-2xl backdrop-blur-xl bg-gray-900/40 overflow-hidden relative">

                    {/* Header */}
                    <header className="h-12 border-b border-white/5 flex items-center justify-between px-5 bg-white/5 shrink-0 z-20 relative">
                        <div className="flex items-center gap-3">
                            {/* Mac-style window controls decoration */}
                            <div className="flex gap-1.5 opacity-50">
                                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                                <div className="w-3 h-3 rounded-full bg-white/20"></div>
                            </div>

                            {/* Mode Toggle */}
                            <div className="ml-6 flex bg-black/40 rounded-lg p-0.5 border border-white/10">
                                <button
                                    onClick={() => setMode('visual')}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${mode === 'visual' ? 'bg-[#C5A065] text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    Visual Blocks
                                </button>
                                <button
                                    onClick={() => setMode('code')}
                                    className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all ${mode === 'code' ? 'bg-[#C5A065] text-black shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                                >
                                    C++ Code
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            {/* Memory Check Toggle - Moved to Header */}
                            <div className="flex items-center gap-2 bg-black/40 px-2 py-1 rounded-full border border-white/5 mr-2">
                                <span className={`text-[10px] font-bold uppercase tracking-wider ${checkMemory ? 'text-orange-400' : 'text-gray-500'}`}>
                                    Valgrind
                                </span>
                                <button
                                    onClick={() => setCheckMemory(!checkMemory)}
                                    className={`w-6 h-3 rounded-full p-0.5 transition-colors ${checkMemory ? 'bg-orange-500' : 'bg-gray-700'}`}
                                >
                                    <div className={`w-2 h-2 bg-white rounded-full shadow-sm transition-transform ${checkMemory ? 'translate-x-3' : 'translate-x-0'}`} />
                                </button>
                            </div>

                            <span className={`text-[10px] tracking-widest uppercase font-bold ${status === 'Connected' ? 'text-green-500/80 shadow-green-500/20 drop-shadow-sm' : 'text-red-500/80'}`}>
                                {status}
                            </span>
                            <button
                                onClick={handleRun}
                                className="bg-[#C5A065] hover:bg-[#D4AF77] text-black/90 px-5 py-1.5 rounded-lg text-xs font-bold tracking-wide transition-all transform active:scale-95 shadow-[0_0_15px_rgba(197,160,101,0.1)] hover:shadow-[0_0_20px_rgba(197,160,101,0.2)]"
                            >
                                RUN CODE
                            </button>
                        </div>
                    </header>

                    {/* Editor Content */}
                    <div className="flex-1 relative overflow-hidden">

                        {/* Visual Editor */}
                        <div className={`absolute inset-0 transition-opacity duration-300 ${mode === 'visual' ? 'z-20 opacity-100 visible pointer-events-auto' : 'z-0 opacity-0 invisible pointer-events-none'}`}>
                            <VisualEditor onCodeChange={setCode} />
                        </div>

                        {/* Code Editor */}
                        <div className={`absolute inset-0 transition-opacity duration-300 ${mode === 'code' ? 'z-20 opacity-100 visible pointer-events-auto' : 'z-0 opacity-0 invisible pointer-events-none'}`}>
                            <Editor
                                height="100%"
                                defaultLanguage="cpp"
                                theme="vs-dark"
                                value={code}
                                onChange={(value) => setCode(value)}
                                options={{
                                    minimap: { enabled: false },
                                    fontSize: 14,
                                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                    padding: { top: 20 },
                                    scrollBeyondLastLine: false,
                                    smoothScrolling: true,
                                    cursorBlinking: "smooth",
                                    cursorSmoothCaretAnimation: "on",
                                    renderLineHighlight: "none",
                                    overviewRulerBorder: false,
                                    hideCursorInOverviewRuler: true,
                                    backgroundColor: "transparent",
                                    readOnly: false
                                }}
                            />
                        </div>

                        {/* Code Preview Overlay */}
                        {mode === 'visual' && (
                            <div className="absolute bottom-0 inset-x-0 h-32 bg-black/80 backdrop-blur-lg border-t border-white/10 p-4 transition-transform transform translate-y-[85%] hover:translate-y-0 duration-300 z-30">
                                <div className="text-gray-500 text-[10px] uppercase font-bold mb-2 flex justify-between">
                                    <span>Generated Code Preview (Hover to expand)</span>
                                </div>
                                <pre className="text-xs text-gray-400 font-mono whitespace-pre-wrap">{code}</pre>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Panel: Output & Viz (40%) */}
                <div className="w-[40%] flex flex-col gap-6 h-full">

                    {/* Viz Panel */}
                    <div className="flex-1 rounded-2xl border border-white/10 shadow-2xl backdrop-blur-md bg-gray-800/30 flex flex-col overflow-hidden relative">
                        <div className="absolute top-4 left-5 text-gray-500 text-[10px] uppercase tracking-[0.2em] font-bold z-20">
                            Memory Visualization
                        </div>
                        {/* Viz Content */}
                        <div className="flex-1 flex items-center justify-center relative p-2">
                            {vizEvents.length > 0 ? (
                                getVizType(vizEvents) === 'list' ? (
                                    <ListViz events={vizEvents} />
                                ) : getVizType(vizEvents) === 'tree' ? (
                                    <TreeViz events={vizEvents} />
                                ) : getVizType(vizEvents) === 'smart_ptr' ? (
                                    <SmartPtrViz events={vizEvents} />
                                ) : getVizType(vizEvents) === 'hashmap' ? (
                                    <HashMapViz events={vizEvents} />
                                ) : getVizType(vizEvents) === 'layout' ? (
                                    <LayoutViz events={vizEvents} />
                                ) : (
                                    <VectorViz events={vizEvents} />
                                )
                            ) : (
                                <div className="w-32 h-32 border border-white/5 rounded-full flex items-center justify-center opacity-50">
                                    <span className="text-xs tracking-widest opacity-50">NO DATA</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Bottom: Terminal Output */}
                    <div className="h-[40%] rounded-2xl border border-white/10 shadow-2xl backdrop-blur-md bg-black/40 flex flex-col overflow-hidden">
                        <header className="h-8 border-b border-white/5 flex items-center px-4 bg-white/5 justify-between">
                            <span className="text-gray-500 text-[10px] uppercase tracking-[0.2em] font-bold">Terminal</span>
                            <span className="text-gray-600 text-[10px]">bash</span>
                        </header>
                        <div className="flex-1 p-4 font-mono text-xs text-gray-300 overflow-auto whitespace-pre-wrap leading-relaxed opacity-90">
                            {output || <span className="text-gray-700 italic">Ready to compile...</span>}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}

export default App;
