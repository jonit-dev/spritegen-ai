import { ProjectSliceCreator } from '../types';
import { AnimationSequence } from '../../types';
import { flipImage, sliceFramesLogic } from '../../services/image/geometry';

export const createSequenceSlice: ProjectSliceCreator<any> = (set, get) => ({
  sequences: [],
  activeSequenceId: "",
  clipboard: null,

  setSequences: (sequences) => {
      get().saveCheckpoint();
      set({ sequences });
  },

  setActiveSequenceId: (activeSequenceId) => set({ activeSequenceId }),

  sliceActiveSheet: (mode = 'new') => {
      const { loadedImgElement, activeSheet, sequences, targetFrameSize, activeSequenceId } = get();
      if (!loadedImgElement || !activeSheet) return;

      const rawFrames = sliceFramesLogic(loadedImgElement, activeSheet.gridConfig, targetFrameSize);
      if (rawFrames.length === 0) return;

      const newFrames = rawFrames.map((f, i) => ({ 
          id: crypto.randomUUID(), 
          data: f, 
          originalIndex: i,
          sourceSheetId: activeSheet.id
      }));

      if (mode === 'overwrite' && activeSequenceId) {
          get().saveCheckpoint();
          set(state => ({
             sequences: state.sequences.map(s => s.id === activeSequenceId ? {
                 ...s,
                 frames: newFrames 
             } : s)
          }));
      } else if (mode === 'append' && activeSequenceId) {
          get().saveCheckpoint();
          set(state => ({
             sequences: state.sequences.map(s => s.id === activeSequenceId ? {
                 ...s,
                 frames: [...s.frames, ...newFrames] 
             } : s)
          }));
      } else {
          const newSeqName = activeSheet.name || `Imported ${sequences.length + 1}`;
          const newSeq: AnimationSequence = {
               id: crypto.randomUUID(),
               name: newSeqName,
               frames: newFrames
          };
    
          set(state => ({ 
               sequences: [...state.sequences, newSeq], 
               activeSequenceId: newSeq.id
          }));
      }
  },

  addSequence: () => {
      get().saveCheckpoint();
      const newId = crypto.randomUUID();
      set(state => ({
          sequences: [...state.sequences, { id: newId, name: 'New Action', frames: [] }],
          activeSequenceId: newId
      }));
  },

  deleteSequence: (id) => {
      get().saveCheckpoint();
      set(state => {
          if (state.sequences.length <= 1) return state;
          const newSeqs = state.sequences.filter(s => s.id !== id);
          return {
              sequences: newSeqs,
              activeSequenceId: state.activeSequenceId === id ? newSeqs[0].id : state.activeSequenceId
          };
      });
  },

  renameSequence: (id, name) => {
      get().saveCheckpoint();
      set(state => ({
          sequences: state.sequences.map(s => s.id === id ? { ...s, name } : s)
      }));
  },

  updateActiveSequenceFrames: (frames) => {
      get().saveCheckpoint();
      set(state => ({
          sequences: state.sequences.map(s => s.id === state.activeSequenceId ? { ...s, frames } : s)
      }));
  },

  updateFrame: (seqId, frameIndex, newData) => {
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq || !seq.frames[frameIndex]) return state;
          
          const newFrames = [...seq.frames];
          newFrames[frameIndex] = { ...newFrames[frameIndex], data: newData };
          
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  getRawFrames: () => {
      const { loadedImgElement, activeSheet, targetFrameSize } = get();
      if (!loadedImgElement || !activeSheet) return [];
      return sliceFramesLogic(loadedImgElement, activeSheet.gridConfig, targetFrameSize);
  },

  deleteFrame: (seqId, frameIndex) => {
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq) return state;

          const newFrames = [...seq.frames];
          newFrames.splice(frameIndex, 1);
          
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  deleteFrames: (seqId, frameIndices) => {
      if (frameIndices.length === 0) return;
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq) return state;
          const newFrames = seq.frames.filter((_, idx) => !frameIndices.includes(idx));
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  duplicateFrame: (seqId, frameIndex) => {
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq || !seq.frames[frameIndex]) return state;
          const frameToCopy = seq.frames[frameIndex];
          const newFrame = { ...frameToCopy, id: crypto.randomUUID() };
          const newFrames = [...seq.frames];
          newFrames.splice(frameIndex + 1, 0, newFrame);
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  duplicateFrames: (seqId, frameIndices) => {
      if (frameIndices.length === 0) return;
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq) return state;
          
          const newFrames = [...seq.frames];
          const sortedIndices = [...frameIndices].sort((a, b) => b - a);
          
          sortedIndices.forEach(index => {
              const frame = seq.frames[index];
              if (frame) {
                  const copy = { ...frame, id: crypto.randomUUID() };
                  newFrames.splice(index + 1, 0, copy);
              }
          });

          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  duplicateLastFrame: (seqId) => {
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq || seq.frames.length === 0) return state;
          const lastFrame = seq.frames[seq.frames.length - 1];
          const newFrame = { ...lastFrame, id: crypto.randomUUID() };
          const newFrames = [...seq.frames, newFrame];
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  deduplicateSequence: (seqId) => {
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq || seq.frames.length === 0) return state;
          const uniqueFrames = seq.frames.filter((frame, index) => {
              if (index === 0) return true;
              const prevFrame = seq.frames[index - 1];
              return frame.data !== prevFrame.data;
          });
          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: uniqueFrames } : s)
          };
      });
  },

  addFramesFromIndices: (indices) => {
      get().saveCheckpoint();
      const { loadedImgElement, activeSheet, activeSequenceId, sequences, targetFrameSize } = get();
      if (!loadedImgElement || !activeSheet) return;

      const rawFrames = sliceFramesLogic(loadedImgElement, activeSheet.gridConfig, targetFrameSize);
      
      const seq = sequences.find(s => s.id === activeSequenceId);
      if (!seq) return;

      const newFramesToAdd = indices
        .filter(i => i >= 0 && i < rawFrames.length)
        .map(i => ({
            id: crypto.randomUUID(),
            data: rawFrames[i],
            originalIndex: i,
            sourceSheetId: activeSheet.id
        }));

      if (newFramesToAdd.length === 0) return;

      set(state => ({
          sequences: state.sequences.map(s => s.id === activeSequenceId ? {
              ...s,
              frames: [...s.frames, ...newFramesToAdd]
          } : s)
      }));
  },

  flipFrame: async (seqId, frameIndex, direction) => {
      const { sequences, updateFrame } = get();
      const seq = sequences.find(s => s.id === seqId);
      if (!seq || !seq.frames[frameIndex]) return;
      const currentData = seq.frames[frameIndex].data;
      try {
          const flipped = await flipImage(currentData, direction);
          updateFrame(seqId, frameIndex, flipped);
      } catch(e) {
          console.error(e);
      }
  },

  copyFrames: (frames) => set({ clipboard: frames }),

  pasteFrames: (seqId, insertIndex) => {
      const { clipboard } = get();
      if (!clipboard || clipboard.length === 0) return;
      
      get().saveCheckpoint();
      set(state => {
          const seq = state.sequences.find(s => s.id === seqId);
          if (!seq) return state;

          const newFramesToPaste = clipboard.map(frame => ({
             ...frame,
             id: crypto.randomUUID() 
          }));

          const newFrames = [...seq.frames];
          const safeIndex = Math.min(Math.max(0, insertIndex), newFrames.length);
          newFrames.splice(safeIndex, 0, ...newFramesToPaste);

          return {
              sequences: state.sequences.map(s => s.id === seqId ? { ...s, frames: newFrames } : s)
          };
      });
  },

  cutFrames: (seqId, frameIndices) => {
      const state = get();
      const seq = state.sequences.find(s => s.id === seqId);
      if (!seq) return;
      
      const framesToCut = frameIndices
        .map(i => seq.frames[i])
        .filter(f => !!f);

      if (framesToCut.length === 0) return;

      get().copyFrames(framesToCut);
      get().deleteFrames(seqId, frameIndices); 
  },
});