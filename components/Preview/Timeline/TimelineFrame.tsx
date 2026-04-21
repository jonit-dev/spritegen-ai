
import React from 'react';
import { CheckCircle2, GripVertical } from 'lucide-react';
import { AnimationFrame } from '../../../types';

interface TimelineFrameProps {
    frame: AnimationFrame;
    index: number;
    isActive: boolean;
    isSelected: boolean;
    isDragOver: boolean;
    
    onDragStart: (e: React.DragEvent, frame: AnimationFrame, index: number) => void;
    onDragOver: (e: React.DragEvent, index: number) => void;
    onDragLeave: () => void;
    onDrop: (e: React.DragEvent, index: number) => void;
    onClick: (e: React.MouseEvent, index: number) => void;
    onDoubleClick: (e: React.MouseEvent, index: number) => void;
    onContextMenu: (e: React.MouseEvent, index: number) => void;
}

export const TimelineFrame: React.FC<TimelineFrameProps> = ({
    frame, index, isActive, isSelected, isDragOver,
    onDragStart, onDragOver, onDragLeave, onDrop, onClick, onDoubleClick, onContextMenu
}) => {
    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, frame, index)}
            onDragOver={(e) => onDragOver(e, index)}
            onDragLeave={onDragLeave}
            onDrop={(e) => onDrop(e, index)}
            onClick={(e) => onClick(e, index)}
            onDoubleClick={(e) => onDoubleClick(e, index)}
            onContextMenu={(e) => onContextMenu(e, index)}
            className={`
                relative flex-shrink-0 w-20 h-20 checkerboard p-1 group cursor-grab active:cursor-grabbing transition-all
                ${isActive ? 'ring-2 ring-[#5b6ee1] z-20 scale-105' : ''}
                ${isSelected ? 'bg-[#5b6ee1]/20' : 'bg-transparent'}
                ${isSelected && !isActive ? 'ring-2 ring-white z-10' : ''}
                ${!isSelected && !isActive ? 'border border-[#404040] opacity-80 hover:opacity-100' : ''}
                ${isDragOver ? 'border-l-4 border-l-[#00ffff] pl-3' : ''}
            `}
        >
            <img 
                src={frame.data} 
                className="w-full h-full object-contain pixelated pointer-events-none" 
                alt={`frame-${index}`} 
            />
            
            {isSelected && (
                <div className="absolute top-1 right-1 text-[#5b6ee1] drop-shadow-md">
                    <CheckCircle2 size={14} fill="white" />
                </div>
            )}

            <div className="absolute top-1 left-1 text-white drop-shadow-md opacity-0 group-hover:opacity-100 cursor-move">
                <GripVertical size={12} />
            </div>
            <div className={`absolute bottom-0 right-0 text-[8px] px-1.5 font-mono border-tl border-[#404040] ${isSelected ? 'bg-[#5b6ee1] text-white' : 'bg-[#2a2a2b] text-gray-500'}`}>
                {index + 1}
            </div>
        </div>
    );
};
