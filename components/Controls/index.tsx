import React from 'react';
import { Grid3X3 } from 'lucide-react';
import { CleanupPanel } from './CleanupPanel';
import { GridPanel } from './GridPanel';

export const Controls: React.FC = () => {
  return (
    <div className="w-72 bg-[#2a2a2b] border-r-2 border-black flex flex-col h-full text-sm font-pixel shadow-2xl relative z-20">
        {/* Title Bar */}
        <div className="p-3 border-b-2 border-black bg-[#2a2a2b] shadow-md shrink-0 flex items-center gap-2">
            <div className="bg-[#5b6ee1] p-1 border border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                <Grid3X3 size={14} color="white" strokeWidth={3} />
            </div>
            <h1 className="text-lg text-white tracking-widest font-bold drop-shadow-md select-none">SPRITEGEN</h1>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
            <CleanupPanel />
            <GridPanel />
        </div>

        {/* Footer */}
        <div className="p-2 bg-[#202020] border-t-2 border-black text-[8px] text-gray-600 text-center font-mono flex justify-between px-2 shrink-0">
            <span>v2.6</span>
            <span className="opacity-50">GEMINI // ZUSTAND</span>
        </div>
    </div>
  );
};