
import React, { useState, useEffect, useRef } from 'react';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';
import { AnimationFrame } from '../types';

export const useTimelineController = (
    frames: AnimationFrame[], 
    frameIndex: number, 
    setFrameIndex: (i: number) => void,
    setIsPlaying: (b: boolean) => void
) => {
    const { 
        activeSequenceId, 
        deleteFrames, 
        duplicateFrames, 
        deduplicateSequence,
        copyFrames,
        pasteFrames,
        cutFrames,
        flipFrame,
        enterFrameEdit // Added from project store
    } = useProjectStore();
    
    const { 
        isAutoDedup, 
        setIsAutoDedup, 
        setAIEditModalOpen, 
        setAIEditTarget,
        setBgRemovalModalOpen,
        setBgRemovalTarget
    } = useUIStore();

    // Selection State
    const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set([0]));
    const [anchorIndex, setAnchorIndex] = useState<number>(0);
    const [contextMenu, setContextMenu] = useState<{ x: number, y: number, index: number } | null>(null);
    
    // Ref to container for focus management
    const containerRef = useRef<HTMLDivElement>(null);

    // Sync selection with frame count changes
    useEffect(() => {
        const validIndices = new Set<number>();
        let changed = false;
        selectedIndices.forEach(i => {
            if (i < frames.length) validIndices.add(i);
            else changed = true;
        });

        if (changed || (validIndices.size === 0 && frames.length > 0)) {
            const newSet = validIndices.size > 0 ? validIndices : new Set([0]);
            setSelectedIndices(newSet);
            if (anchorIndex >= frames.length) setAnchorIndex(0);
        }
    }, [frames.length]);

    // --- Interaction Handlers ---

    const handleFrameClick = (e: React.MouseEvent, index: number) => {
        e.stopPropagation();
        setIsPlaying(false);
        setFrameIndex(index);
        
        // Focus container to capture keyboard events immediately
        containerRef.current?.focus();

        if (e.shiftKey) {
            // Range Selection
            const min = Math.min(anchorIndex, index);
            const max = Math.max(anchorIndex, index);
            const newSelection = new Set<number>();
            for (let i = min; i <= max; i++) newSelection.add(i);
            setSelectedIndices(newSelection);
        } else if (e.ctrlKey || e.metaKey) {
            // Toggle Selection
            const newSelection = new Set(selectedIndices);
            if (newSelection.has(index)) newSelection.delete(index);
            else newSelection.add(index);
            
            if(newSelection.size === 0) newSelection.add(index);
            setSelectedIndices(newSelection);
            setAnchorIndex(index);
        } else {
            // Single Selection
            setSelectedIndices(new Set([index]));
            setAnchorIndex(index);
        }
    };

    const handleContextMenu = (e: React.MouseEvent, index: number) => {
        e.preventDefault();
        e.stopPropagation();
        setIsPlaying(false);
        containerRef.current?.focus();

        // If Right-clicking outside current selection, switch selection to clicked item
        if (!selectedIndices.has(index)) {
            setFrameIndex(index);
            setAnchorIndex(index);
            setSelectedIndices(new Set([index]));
        }
        setContextMenu({ x: e.clientX, y: e.clientY, index });
    };

    // --- Keyboard Logic ---

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

        // 1. Navigation (Arrows)
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            const direction = e.key === 'ArrowLeft' ? -1 : 1;
            let newIndex = frameIndex + direction;
            
            // Clamp
            if (newIndex < 0) newIndex = 0;
            if (newIndex >= frames.length) newIndex = frames.length - 1;
            
            setFrameIndex(newIndex);

            if (e.shiftKey) {
                // Expand Selection
                const min = Math.min(anchorIndex, newIndex);
                const max = Math.max(anchorIndex, newIndex);
                const newSet = new Set<number>();
                for(let i = min; i<=max; i++) newSet.add(i);
                setSelectedIndices(newSet);
            } else {
                // Move Cursor & Selection
                setAnchorIndex(newIndex);
                setSelectedIndices(new Set([newIndex]));
            }
        }

        // 2. Clipboard (Ctrl+C, Ctrl+V, Ctrl+X)
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'c') {
                e.preventDefault();
                handleCopy();
            }
            if (e.key === 'v') {
                e.preventDefault();
                handlePaste();
            }
            if (e.key === 'x') {
                e.preventDefault();
                handleCut();
            }
            if (e.key === 'a') {
                e.preventDefault();
                const all = new Set<number>();
                frames.forEach((_, i) => all.add(i));
                setSelectedIndices(all);
            }
        }

        // 3. Actions (Delete)
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            handleBatchDelete();
        }
    };

    // --- Batch Operations ---

    const handleBatchDelete = () => {
        if (selectedIndices.size === 0) return;
        deleteFrames(activeSequenceId, Array.from(selectedIndices) as number[]);
    };

    const handleBatchDuplicate = () => {
        if (selectedIndices.size === 0) return;
        duplicateFrames(activeSequenceId, Array.from(selectedIndices) as number[]);
    };

    const handleCopy = () => {
        const indices = Array.from(selectedIndices) as number[];
        const framesToCopy = indices.map(i => frames[i]).filter(Boolean);
        if (framesToCopy.length > 0) {
            copyFrames(framesToCopy);
        }
    };

    const handlePaste = () => {
        // Insert after the *last* selected index, or at end
        const indices = Array.from(selectedIndices) as number[];
        const maxIndex = Math.max(...indices, -1);
        const insertPos = maxIndex + 1;
        pasteFrames(activeSequenceId, insertPos);
    };

    const handleCut = () => {
        if (selectedIndices.size === 0) return;
        const indices = Array.from(selectedIndices) as number[];
        cutFrames(activeSequenceId, indices);
    };

    const handleToggleDedup = (checked: boolean) => {
        setIsAutoDedup(checked);
        if (checked) deduplicateSequence(activeSequenceId);
    };

    const handleEditFrameAI = (indexOverride?: number) => {
        const indices = Array.from(selectedIndices) as number[];
        const targetIndex = indexOverride ?? (selectedIndices.size === 1 ? indices[0] : frameIndex);
        if (frames[targetIndex]) {
            setAIEditTarget({
                type: 'frame',
                id: activeSequenceId,
                index: targetIndex,
                data: frames[targetIndex].data
            });
            setAIEditModalOpen(true);
        }
    };

    const handleBgRemoval = (indexOverride?: number) => {
        const indices = Array.from(selectedIndices) as number[];
        const targetIndex = indexOverride ?? (selectedIndices.size === 1 ? indices[0] : frameIndex);
        if (frames[targetIndex]) {
            setBgRemovalTarget({
                id: activeSequenceId,
                index: targetIndex,
                data: frames[targetIndex].data
            });
            setBgRemovalModalOpen(true);
        }
    };

    const handleManualEdit = (indexOverride?: number) => {
        const indices = Array.from(selectedIndices) as number[];
        const targetIndex = indexOverride ?? (selectedIndices.size === 1 ? indices[0] : frameIndex);
        if (frames[targetIndex]) {
            enterFrameEdit(activeSequenceId, targetIndex);
        }
    };

    return {
        selectedIndices,
        contextMenu,
        setContextMenu,
        containerRef,
        
        handleFrameClick,
        handleContextMenu,
        handleKeyDown,
        
        actions: {
            delete: handleBatchDelete,
            duplicate: handleBatchDuplicate,
            copy: handleCopy,
            paste: handlePaste,
            cut: handleCut,
            toggleDedup: handleToggleDedup,
            aiEdit: handleEditFrameAI,
            bgRemoval: handleBgRemoval,
            flip: flipFrame,
            manualEdit: handleManualEdit // Exported
        }
    };
};
