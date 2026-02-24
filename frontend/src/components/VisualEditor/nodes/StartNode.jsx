import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

export default memo(({ id, data }) => {
    return (
        <div className="px-4 py-3 shadow-xl rounded-xl bg-green-500/20 border-2 border-green-500 text-green-100 font-bold backdrop-blur-md min-w-[180px]">
            <div className="text-xs uppercase tracking-wider opacity-70 mb-1">Entry Point</div>
            <div className="flex items-center gap-2">
                <span>int main()</span>
            </div>

            <div className="mt-2 pt-2 border-t border-green-500/30">
                <label className="text-[10px] uppercase opacity-70 block mb-1">Container Type</label>
                <select
                    className="nodrag bg-black/40 border border-green-500/50 rounded px-2 py-1 text-xs w-full outline-none focus:border-green-400 cursor-pointer"
                    value={data.containerType || 'vector'}
                    onChange={(e) => data.onChange && data.onChange(id, { ...data, containerType: e.target.value })}
                >
                    <option value="vector">std::vector</option>
                    <option value="list">std::list</option>
                    <option value="set">std::set (Tree)</option>
                    <option value="smart_ptr">std::shared_ptr</option>
                    <option value="hashmap">HashMap</option>
                </select>
            </div>

            <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-green-500" />
        </div>
    );
});
