import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';

export default memo(() => {
    return (
        <div className="px-4 py-2 shadow-xl rounded-full bg-red-500/20 border-2 border-red-500 text-red-100 font-bold backdrop-blur-md">
            <Handle type="target" position={Position.Top} className="w-3 h-3 bg-red-500" />
            END: return 0;
        </div>
    );
});
