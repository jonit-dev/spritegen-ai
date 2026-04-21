
import React from 'react';
import { Trash2, Copy, Filter, Sparkles } from 'lucide-react';

interface TimelineToolbarProps {
    selectionCount: number;
    totalFrames: number;
    isAutoDedup: boolean;
    onToggleDedup: (v: boolean) => void;
    onEditAI: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
}

export const TimelineToolbar: React.FC<TimelineToolbarProps> = ({
    selectionCount,
    totalFrames,
    isAutoDedup,
    onToggleDedup,
    onEditAI,
    onDuplicate,
    onDelete
}) => {
    return (
        <div className="flex items-center justify-between px-2 py-1 bg-[#2a2a2b] border-b border-[#404040] text-[9px] shrink-0">
            <div className="flex items-center gap-2">
                <button 
                    onClick={onEditAI}
                    disabled={selectionCount !== 1}
                    className="flex items-center gap-1 px-2 py-0.5 bg-[#383838] border border-[#404040] hover:border-[#5b6ee1] hover:text-[#5b6ee1] text-gray-400 disabled:opacity-30 transition-colors"
                    title="Only available for single frame"
                >
                    <Sparkles size={10} /> AI Edit
                </button>
                <div className="w-[1px] h-3 bg-[#404040]"></div>
                <button 
                    onClick={onDuplicate}
                    disabled={totalFrames === 0 || selectionCount === 0}
                    className="flex items-center gap-1 px-2 py-0.5 bg-[#383838] border border-[#404040] hover:border-gray-500 hover:text-white text-gray-400 disabled:opacity-30"
                >
                    <Copy size={10} /> Duplicate {selectionCount > 1 ? `(${selectionCount})` : ''}
                </button>
                <button 
                    onClick={onDelete}
                    disabled={totalFrames === 0 || selectionCount === 0}
                    className="flex items-center gap-1 px-2 py-0.5 bg-[#383838] border border-[#404040] hover:border-red-500 hover:text-red-500 text-gray-400 disabled:opacity-30"
                >
                    <Trash2 size={10} /> Delete {selectionCount > 1 ? `(${selectionCount})` : ''}
                </button>
            </div>
            
            <label className="flex items-center gap-1 cursor-pointer group select-none">
                <div className="relative flex items-center">
                    <input 
                        type="checkbox" 
                        checked={isAutoDedup} 
                        onChange={(e) => onToggleDedup(e.target.checked)}
                        className="w-3 h-3 accent-[#5b6ee1] cursor-pointer"
                    />
                </div>
                <span className={`flex items-center gap-1 font-bold uppercase ${isAutoDedup ? 'text-[#5b6ee1]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                    <Filter size={10} /> Auto Remove Duplicates
                </span>
            </label>
        </div>
    );
};
