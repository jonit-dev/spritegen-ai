
import React from 'react';
import { create } from 'zustand';
import { GeneratorModel } from '../types';

export interface AIEditTarget {
    type: 'frame' | 'sequence';
    id: string;        
    index?: number;    
    data: string;      
}

export interface BgRemovalTarget {
    id: string;     
    index: number;  
    data: string;   
}

export interface ConfirmationRequest {
    title: string;
    message: React.ReactNode;
    variant?: 'danger' | 'info';
    confirmLabel?: string;
    onConfirm: () => void;
}

export interface GenerationSpecs {
    perspective: 'side' | 'top-down' | 'isometric' | 'front' | 'back';
    directions: '1' | '4' | '8';
    framesPerDirection: number;
    style: '16-bit' | '32-bit' | '8-bit' | 'vector';
    targetSize: '16px' | '32px' | '64px' | '128px';
    customContext: string; // New field for user defined specs
}

export type EditorToolType = 'hand' | 'move' | 'select' | 'magicWand' | 'selectColor' | 'pencil' | 'eraser' | 'bucket' | 'eyedropper' | 'line' | 'rect' | 'circle';

export interface ToastMessage {
    id: string;
    type: 'success' | 'error' | 'info';
    message: string;
}

interface UIState {
  isGenerating: boolean;
  isRefining: boolean;
  isDetectingAI: boolean;
  isRemovingBg: boolean;
  isAutoSorting: boolean;
  isExportModalOpen: boolean;
  isAutoDedup: boolean;
  isSettingsOpen: boolean; 
  isShortcutsOpen: boolean;
  isGenSettingsOpen: boolean; 
  
  // Settings
  disableAnimations: boolean;
  defaultAutoCenter: boolean;
  
  // Generation Specs
  generationSpecs: GenerationSpecs;

  // Grid Settings
  gridColor: string;
  gridOpacity: number;
  gridLineWidth: number;
  
  // Confirmation Modal State
  confirmation: ConfirmationRequest | null;

  // AI Edit Modal State
  aiEditTarget: AIEditTarget | null;
  isAIEditModalOpen: boolean;
  
  // Bg Removal Modal State
  bgRemovalTarget: BgRemovalTarget | null;
  isBgRemovalModalOpen: boolean;
  
  prompt: string;
  commandMode: 'generate' | 'edit';
  selectedModel: GeneratorModel;

  // Editor Tools State
  activeTool: EditorToolType;
  colorPickerTarget: 'editor' | 'transparency';
  editorColor: string;
  brushSize: number;
  showGrid: boolean;

  // Toasts
  toasts: ToastMessage[];
  addToast: (type: 'success' | 'error' | 'info', message: string) => void;
  removeToast: (id: string) => void;

  setGenerating: (v: boolean) => void;
  setRefining: (v: boolean) => void;
  setDetectingAI: (v: boolean) => void;
  setRemovingBg: (v: boolean) => void;
  setAutoSorting: (v: boolean) => void;
  setExportModalOpen: (v: boolean) => void;
  setIsAutoDedup: (v: boolean) => void;
  setSettingsOpen: (v: boolean) => void;
  setShortcutsOpen: (v: boolean) => void;
  setGenSettingsOpen: (v: boolean) => void;

  setDisableAnimations: (v: boolean) => void;
  setDefaultAutoCenter: (v: boolean) => void;
  setGenerationSpecs: (specs: Partial<GenerationSpecs>) => void;
  
  setGridSettings: (settings: { color?: string, opacity?: number, width?: number }) => void;
  
  requestConfirmation: (req: ConfirmationRequest) => void;
  closeConfirmation: () => void;

  setAIEditTarget: (t: AIEditTarget | null) => void;
  setAIEditModalOpen: (v: boolean) => void;

  setBgRemovalTarget: (t: BgRemovalTarget | null) => void;
  setBgRemovalModalOpen: (v: boolean) => void;
  
  setPrompt: (v: string) => void;
  setCommandMode: (v: 'generate' | 'edit') => void;
  setSelectedModel: (v: GeneratorModel) => void;

  setActiveTool: (t: EditorToolType) => void;
  setColorPickerTarget: (t: 'editor' | 'transparency') => void;
  setEditorColor: (c: string) => void;
  setBrushSize: (s: number) => void;
  setShowGrid: (v: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isGenerating: false,
  isRefining: false,
  isDetectingAI: false,
  isRemovingBg: false,
  isAutoSorting: false,
  isExportModalOpen: false,
  isAutoDedup: true,
  isSettingsOpen: false,
  isShortcutsOpen: false,
  isGenSettingsOpen: false,

  disableAnimations: false,
  defaultAutoCenter: true,
  
  generationSpecs: {
      perspective: 'side',
      directions: '1',
      framesPerDirection: 6,
      style: '16-bit',
      targetSize: '32px',
      customContext: ""
  },

  // Default Grid
  gridColor: "#00ffff",
  gridOpacity: 0.4,
  gridLineWidth: 1,
  
  confirmation: null,

  aiEditTarget: null,
  isAIEditModalOpen: false,
  
  bgRemovalTarget: null,
  isBgRemovalModalOpen: false,
  
  prompt: "A running robot knight", 
  commandMode: 'generate',
  selectedModel: GeneratorModel.PRO,

  activeTool: 'hand',
  colorPickerTarget: 'editor',
  editorColor: '#ffffff',
  brushSize: 1,
  showGrid: true,

  toasts: [],

  setGenerating: (v) => set({ isGenerating: v }),
  setRefining: (v) => set({ isRefining: v }),
  setDetectingAI: (v) => set({ isDetectingAI: v }),
  setRemovingBg: (v) => set({ isRemovingBg: v }),
  setAutoSorting: (v) => set({ isAutoSorting: v }),
  setExportModalOpen: (v) => set({ isExportModalOpen: v }),
  setIsAutoDedup: (v) => set({ isAutoDedup: v }),
  setSettingsOpen: (v) => set({ isSettingsOpen: v }),
  setShortcutsOpen: (v) => set({ isShortcutsOpen: v }),
  setGenSettingsOpen: (v) => set({ isGenSettingsOpen: v }),

  setDisableAnimations: (v) => set({ disableAnimations: v }),
  setDefaultAutoCenter: (v) => set({ defaultAutoCenter: v }),
  
  setGenerationSpecs: (specs) => set(state => ({ generationSpecs: { ...state.generationSpecs, ...specs } })),

  setGridSettings: (s) => set(state => ({
      gridColor: s.color ?? state.gridColor,
      gridOpacity: s.opacity ?? state.gridOpacity,
      gridLineWidth: s.width ?? state.gridLineWidth
  })),
  
  requestConfirmation: (req) => set({ confirmation: req }),
  closeConfirmation: () => set({ confirmation: null }),

  setAIEditTarget: (t) => set({ aiEditTarget: t }),
  setAIEditModalOpen: (v) => set({ isAIEditModalOpen: v }),

  setBgRemovalTarget: (t) => set({ bgRemovalTarget: t }),
  setBgRemovalModalOpen: (v) => set({ isBgRemovalModalOpen: v }),
  
  setPrompt: (v) => set({ prompt: v }),
  setCommandMode: (v) => set({ commandMode: v }),
  setSelectedModel: (v) => set({ selectedModel: v }),

  setActiveTool: (t) => set({ activeTool: t }),
  setColorPickerTarget: (t) => set({ colorPickerTarget: t }),
  setEditorColor: (c) => set({ editorColor: c }),
  setBrushSize: (s) => set({ brushSize: s }),
  setShowGrid: (v) => set({ showGrid: v }),

  addToast: (type, message) => set((state) => {
      const id = crypto.randomUUID();
      setTimeout(() => state.removeToast(id), 4000);
      return { toasts: [...state.toasts, { id, type, message }] };
  }),
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter(t => t.id !== id) })),
}));
