
import React, { useState } from 'react';
import { Trash2, Copy, FlipHorizontal, FlipVertical, Sparkles, Eraser, Pencil } from 'lucide-react';
import { AnimationFrame } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';
import { ContextMenu } from '../ContextMenu';
import { useTimelineController } from '../../hooks/useTimelineController';
import { TimelineToolbar } from './Timeline/TimelineToolbar';
import { TimelineFrame } from './Timeline/TimelineFrame';

interface TimelineProps {
    frames: AnimationFrame[];
    frameIndex: number;
    setFrameIndex: (i: number) => void;
    onDragStart: (e: React.DragEvent, frame: AnimationFrame, index: number) => void;
    onDropOnTimeline: (e: React.DragEvent, index: number) => void;
    setDragOverFrameIndex: (i: number | null) => void;
    dragOverFrameIndex: number | null;
    setIsPlaying: (b: boolean) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
    frames,
    frameIndex,
    setFrameIndex,
    onDragStart,
    onDropOnTimeline,
    setDragOverFrameIndex,
    dragOverFrameIndex,
    setIsPlaying
}) => {
    const { activeSequenceId } = useProjectStore();
    const { isAutoDedup } = useUIStore();

    // Controller Logic Hook
    const {
        selectedIndices,
        contextMenu,
        setContextMenu,
        containerRef,
        handleFrameClick,
        handleContextMenu,
        handleKeyDown,
        actions
    } = useTimelineController(frames, frameIndex, setFrameIndex, setIsPlaying);

    // --- Handlers wrappers ---

    const handleDragOver = (e: React.DragEvent, i: number) => {
        e.preventDefault();
        setDragOverFrameIndex(i);
    };
    
    const handleDragLeave = () => {
        setDragOverFrameIndex(null);
    };

    return (
        <div 
            ref={containerRef}
            className="flex-1 bg-[#202020] flex flex-col min-h-0 outline-none focus:ring-1 focus:ring-inset focus:ring-[#5b6ee1]/50"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onClick={(e) => { 
                // Clicking empty space focuses container
                if(e.target === e.currentTarget) {
                    // optional: deselect logic
                }
            }}
        >
            <TimelineToolbar 
                selectionCount={selectedIndices.size}
                totalFrames={frames.length}
                isAutoDedup={isAutoDedup}
                onToggleDedup={actions.toggleDedup}
                onEditAI={() => actions.aiEdit()}
                onDuplicate={actions.duplicate}
                onDelete={actions.delete}
            />

            <div className="flex-1 overflow-x-auto custom-scrollbar relative p-2">
                {frames.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-xs uppercase tracking-widest pointer-events-none">
                        Drag frames here or Generate
                    </div>
                )}
                <div className="flex gap-2 h-full items-center px-2 w-max">
                    {frames.map((frame, i) => (
                        <TimelineFrame
                            key={frame.id}
                            index={i}
                            frame={frame}
                            isActive={i === frameIndex}
                            isSelected={selectedIndices.has(i)}
                            isDragOver={dragOverFrameIndex === i}
                            onDragStart={onDragStart}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={onDropOnTimeline}
                            onClick={handleFrameClick}
                            onDoubleClick={() => actions.manualEdit(i)}
                            onContextMenu={handleContextMenu}
                        />
                    ))}
                </div>
            </div>

            {contextMenu && (
                <ContextMenu
                    x={contextMenu.x}
                    y={contextMenu.y}
                    visible={!!contextMenu}
                    onClose={() => setContextMenu(null)}
                    items={[
                        { label: 'Manual Pixel Edit', icon: <Pencil size={14}/>, onClick: () => actions.manualEdit(contextMenu.index) },
                        { label: 'AI Edit Frame', icon: <Sparkles size={14}/>, onClick: () => actions.aiEdit(contextMenu.index) },
                        { label: 'Remove Background', icon: <Eraser size={14}/>, onClick: () => actions.bgRemoval(contextMenu.index) },
                        { label: 'Flip Horizontal', icon: <FlipHorizontal size={14}/>, onClick: () => actions.flip(activeSequenceId, contextMenu.index, 'horizontal') },
                        { label: 'Flip Vertical', icon: <FlipVertical size={14}/>, onClick: () => actions.flip(activeSequenceId, contextMenu.index, 'vertical') },
                        { label: 'Copy', icon: <Copy size={14}/>, onClick: actions.copy, shortcut: 'Ctrl+C' },
                        { label: 'Cut', onClick: actions.cut, shortcut: 'Ctrl+X' },
                        { label: 'Duplicate', onClick: actions.duplicate },
                        { label: 'Delete', icon: <Trash2 size={14}/>, onClick: actions.delete, danger: true }
                    ]}
                />
            )}
        </div>
    );
};
