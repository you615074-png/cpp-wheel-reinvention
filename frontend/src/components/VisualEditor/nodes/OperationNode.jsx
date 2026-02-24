import React, { memo } from 'react';
import { Handle, Position, useNodes } from 'reactflow';

export default memo(({ id, data }) => {
    // Access global nodes to find Start Node configuration
    const nodes = useNodes();
    const startNode = nodes.find(n => n.type === 'start');
    const containerType = startNode?.data?.containerType || 'vector';

    const isSmartPtr = containerType === 'smart_ptr';
    const isHashMap = containerType === 'hashmap';

    // Render logic based on Start Node Type
    return (
        <div className="min-w-[150px] px-4 py-3 shadow-xl rounded-lg bg-gray-800/80 border border-gray-600 backdrop-blur-md">
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-blue-500" />

            <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {isSmartPtr ? "SP Action" : isHashMap ? "Map Action" : "Container Action"}
                </label>

                {!isSmartPtr ? (
                    // Standard Container Actions
                    <>
                        <select
                            className="nodrag bg-black/40 border border-gray-600 rounded px-2 py-1 text-sm text-blue-300 outline-none focus:border-blue-500 cursor-pointer"
                            value={data.operation}
                            onChange={(evt) => data.onChange(id, { ...data, operation: evt.target.value })}
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            {!isHashMap ? (
                                <>
                                    <option value="push_back">push_back</option>
                                    <option value="push_front">push_front</option>
                                    <option value="pop_back">pop_back</option>
                                    <option value="pop_front">pop_front</option>
                                    <option value="insert">insert (Tree)</option>
                                </>
                            ) : (
                                <>
                                    <option value="put">Put (Insert)</option>
                                    <option value="get">Get (Find)</option>
                                    <option value="del">Delete</option>
                                </>
                            )}
                        </select>

                        {/* Value Input */}
                        {(['push_back', 'push_front', 'insert', 'put', 'get', 'del'].includes(data.operation)) && (
                            <div className="flex flex-col gap-1 mt-2">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">
                                    {isHashMap ? "Key (Int)" : "Value"}
                                </span>
                                <input
                                    type="number"
                                    className="nodrag w-full bg-white/10 border-2 border-blue-500/50 focus:border-blue-400 rounded px-2 py-1.5 text-lg font-bold text-white placeholder-white/20 outline-none transition-all"
                                    placeholder="0"
                                    value={data.value}
                                    onChange={(evt) => {
                                        const val = evt.target.value;
                                        data.onChange(id, { ...data, value: val === '' ? '' : parseInt(val) });
                                    }}
                                    onKeyDown={(evt) => evt.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                />
                            </div>
                        )}

                        {/* HashMap Value Input (Only for Put) */}
                        {isHashMap && data.operation === 'put' && (
                            <div className="flex flex-col gap-1 mt-2">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Value (Int)</span>
                                <input
                                    type="number"
                                    className="nodrag w-full bg-white/10 border-2 border-blue-500/50 focus:border-blue-400 rounded px-2 py-1.5 text-lg font-bold text-white placeholder-white/20 outline-none transition-all"
                                    placeholder="0"
                                    value={data.mapValue}
                                    onChange={(evt) => {
                                        const val = evt.target.value;
                                        data.onChange(id, { ...data, mapValue: val === '' ? '' : parseInt(val) });
                                    }}
                                    onKeyDown={(evt) => evt.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                />
                            </div>
                        )}
                    </>
                ) : (
                    // Smart Pointer Actions
                    <>
                        <select
                            className="nodrag bg-black/40 border border-gray-600 rounded px-2 py-1 text-sm text-purple-300 outline-none focus:border-purple-500 cursor-pointer"
                            value={data.sp_action || 'create'}
                            onChange={(evt) => data.onChange(id, { ...data, sp_action: evt.target.value })}
                            onMouseDown={(e) => e.stopPropagation()}
                        >
                            <option value="create">Create (new)</option>
                            <option value="copy">Copy (Share)</option>
                            <option value="reset">Reset (Release)</option>
                        </select>

                        {/* Variable Name Input (Always needed) */}
                        <div className="flex flex-col gap-1 mt-2">
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Var Name</span>
                            <input
                                type="text"
                                className="nodrag w-full bg-white/10 border-2 border-purple-500/50 focus:border-purple-400 rounded px-2 py-1 text-sm font-bold text-white placeholder-white/20 outline-none transition-all"
                                placeholder="p1"
                                value={data.sp_var || ''}
                                onChange={(evt) => data.onChange(id, { ...data, sp_var: evt.target.value })}
                                onKeyDown={(evt) => evt.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                            />
                        </div>

                        {data.sp_action === 'create' && (
                            <div className="flex flex-col gap-1 mt-2">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Initial Value</span>
                                <input
                                    type="number"
                                    className="nodrag w-full bg-white/10 border-2 border-purple-500/50 focus:border-purple-400 rounded px-2 py-1 text-sm font-bold text-white"
                                    placeholder="10"
                                    value={data.sp_val || ''}
                                    onChange={(evt) => data.onChange(id, { ...data, sp_val: evt.target.value })}
                                    onKeyDown={(evt) => evt.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                />
                            </div>
                        )}

                        {data.sp_action === 'copy' && (
                            <div className="flex flex-col gap-1 mt-2">
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Source Var</span>
                                <input
                                    type="text"
                                    className="nodrag w-full bg-white/10 border-2 border-purple-500/50 focus:border-purple-400 rounded px-2 py-1 text-sm font-bold text-white"
                                    placeholder="p1"
                                    value={data.sp_target || ''}
                                    onChange={(evt) => data.onChange(id, { ...data, sp_target: evt.target.value })}
                                    onKeyDown={(evt) => evt.stopPropagation()}
                                    onMouseDown={(e) => e.stopPropagation()}
                                />
                            </div>
                        )}
                    </>
                )}
            </div>

            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-blue-500" />
        </div>
    );
});
