
import { StateCreator } from 'zustand';
import { GridConfig, GeneratedImage, AnimationSequence, AnimationFrame, SpriteSheet } from '../types';

// 1. Canvas Slice (Source Image, Grid, Prep)
export interface CanvasSlice {
  sheets: SpriteSheet[];
  activeSheetId: string | null;
  
  // Derived helpers for UI
  activeSheet: SpriteSheet | null; 
  loadedImgElement: HTMLImageElement | null; // Cache for the canvas renderer
  
  transparencyColor: string;
  tolerance: number;
  targetFrameSize: { width: number, height: number } | null;

  // Frame Isolation Mode
  editingFrame: {
    seqId: string;
    frameIndex: number;
    data: string; // Base64
  } | null;

  // Actions
  selectSheet: (id: string) => void;
  updateActiveSheet: (partial: Partial<SpriteSheet>) => void;
  updateGridConfig: (partial: Partial<GridConfig>) => void;
  
  editActiveSheetImage: (dataUrl: string) => void;
  
  setTransparencyColor: (color: string) => void;
  setTolerance: (tolerance: number) => void;
  
  importSheet: (dataUrl: string, name?: string) => Promise<void>;
  deleteSheet: (id: string) => void;
  
  processBackgroundRemoval: (useAI?: boolean) => Promise<void>;

  enterFrameEdit: (seqId: string, frameIndex: number) => void;
  exitFrameEdit: () => void;
}

// 2. Sequence Slice (Output Frames, Timeline, Clipboard)
export interface SequenceSlice {
  sequences: AnimationSequence[];
  activeSequenceId: string;
  clipboard: AnimationFrame[] | null;

  setSequences: (sequences: AnimationSequence[]) => void;
  setActiveSequenceId: (id: string) => void;
  
  // Sequence Operations
  addSequence: () => void;
  deleteSequence: (id: string) => void;
  renameSequence: (id: string, name: string) => void;
  updateActiveSequenceFrames: (frames: AnimationFrame[]) => void;
  
  // Frame Operations
  sliceActiveSheet: (mode?: 'new' | 'append' | 'overwrite') => void; // Reads from Active Sheet, writes to Sequence
  getRawFrames: () => string[];
  updateFrame: (seqId: string, frameIndex: number, newData: string) => void;
  deleteFrame: (seqId: string, frameIndex: number) => void;
  deleteFrames: (seqId: string, frameIndices: number[]) => void;
  duplicateFrame: (seqId: string, frameIndex: number) => void;
  duplicateFrames: (seqId: string, frameIndices: number[]) => void;
  duplicateLastFrame: (seqId: string) => void;
  deduplicateSequence: (seqId: string) => void;
  addFramesFromIndices: (indices: number[]) => void;
  flipFrame: (seqId: string, frameIndex: number, direction: 'horizontal' | 'vertical') => void;

  // Clipboard
  copyFrames: (frames: AnimationFrame[]) => void;
  pasteFrames: (seqId: string, insertIndex: number) => void;
  cutFrames: (seqId: string, frameIndices: number[]) => void;
}

// 3. History Slice (Undo/Redo)
export interface ProjectHistoryState {
  sheets: SpriteSheet[];
  sequences: AnimationSequence[];
  activeSheetId: string | null;
  activeSequenceId: string;
  targetFrameSize: { width: number, height: number } | null;
}

export interface HistorySlice {
  past: ProjectHistoryState[];
  future: ProjectHistoryState[];
  
  undo: () => void;
  redo: () => void;
  saveCheckpoint: () => void;
}

// 4. Global Actions
export interface GlobalSlice {
    hydrated: boolean;
    loadProject: (data: any) => void;
    initPersistence: () => Promise<void>;
}

// Combined Store Type
export type ProjectStore = CanvasSlice & SequenceSlice & HistorySlice & GlobalSlice;

export type ProjectSliceCreator<T> = StateCreator<ProjectStore, [], [], T>;
