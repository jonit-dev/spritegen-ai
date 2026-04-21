
import React, { useState } from 'react';
import { AnimationFrame } from '../../types';
import { ExportModal } from '../ExportModal';
import { useAnimation } from '../../hooks/useAnimation';
import { SequenceList } from './SequenceList';
import { Player } from './Player';
import { Timeline } from './Timeline';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';

export const Preview: React.FC = () => {
  const { 
      sequences, activeSequenceId, setSequences, updateActiveSequenceFrames
  } = useProjectStore();

  const { isExportModalOpen } = useUIStore();

  const activeSequence = sequences.find(s => s.id === activeSequenceId) || sequences[0];
  const frames = activeSequence?.frames || [];
  
  const { 
    isPlaying, setIsPlaying, fps, setFps, 
    frameIndex, setFrameIndex, currentFrame, nextFrame
  } = useAnimation(frames);
  
  // Local Drag State (transient)
  const [draggedFrame, setDraggedFrame] = useState<{ seqId: string, index: number, frame: AnimationFrame } | null>(null);
  const [dragOverSeqId, setDragOverSeqId] = useState<string | null>(null);
  const [dragOverFrameIndex, setDragOverFrameIndex] = useState<number | null>(null);

  // --- Drag & Drop Handlers ---

  const handleDragStart = (e: React.DragEvent, frame: AnimationFrame, index: number) => {
      setDraggedFrame({ frame, index, seqId: activeSequenceId });
      e.dataTransfer.effectAllowed = "move";
  };

  const handleDropOnSequence = (e: React.DragEvent, targetSeqId: string) => {
      e.preventDefault();
      setDragOverSeqId(null);
      if (!draggedFrame) return;
      if (targetSeqId === draggedFrame.seqId) return;

      // Move frame between sequences
      const newSequences = sequences.map(seq => {
          if (seq.id === draggedFrame.seqId) {
              return { ...seq, frames: seq.frames.filter((_, i) => i !== draggedFrame.index) };
          }
          if (seq.id === targetSeqId) {
              return { ...seq, frames: [...seq.frames, draggedFrame.frame] };
          }
          return seq;
      });
      setSequences(newSequences);
      setDraggedFrame(null);
  };

  const handleDropOnTimeline = (e: React.DragEvent, targetIndex: number) => {
      e.preventDefault();
      setDragOverFrameIndex(null);
      if (!draggedFrame || draggedFrame.seqId !== activeSequenceId) return;

      const currentFrames = [...frames];
      const [moved] = currentFrames.splice(draggedFrame.index, 1);
      currentFrames.splice(targetIndex, 0, moved);
      updateActiveSequenceFrames(currentFrames);
      setDraggedFrame(null);
  };

  if (sequences.length === 0) return null;

  return (
    <>
        {/* Container: Height controlled by flex parent, but min height ensures usability */}
        <div className="bg-[#383838] p-0 flex h-72 shadow-[0_-4px_10px_rgba(0,0,0,0.5)] relative z-10 shrink-0">
            <SequenceList 
                onDropOnSequence={handleDropOnSequence}
                setDragOverSeqId={setDragOverSeqId}
                dragOverSeqId={dragOverSeqId}
            />

            <div className="flex-1 flex flex-col min-w-0">
                <Player 
                    frames={frames}
                    currentFrame={currentFrame}
                    frameIndex={frameIndex}
                    isPlaying={isPlaying}
                    setIsPlaying={setIsPlaying}
                    fps={fps}
                    setFps={setFps}
                    nextFrame={nextFrame}
                />
                <Timeline 
                    frames={frames}
                    frameIndex={frameIndex}
                    setFrameIndex={setFrameIndex}
                    onDragStart={handleDragStart}
                    onDropOnTimeline={handleDropOnTimeline}
                    setDragOverFrameIndex={setDragOverFrameIndex}
                    dragOverFrameIndex={dragOverFrameIndex}
                    setIsPlaying={setIsPlaying}
                />
            </div>
        </div>
        
        {isExportModalOpen && <ExportModal />}
    </>
  );
};
