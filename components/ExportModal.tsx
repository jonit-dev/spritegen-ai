
import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Download, Sparkles, Lock, Unlock, ArrowRightLeft, AlertTriangle } from 'lucide-react';
import { generateSpriteBundle } from '../services/exportService';
import { Modal } from './Modal';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';

export interface ExportSettings {
  resize: boolean;
  width: number;
  height: number;
  useAIEnhance: boolean;
}

export const ExportModal: React.FC = () => {
  const { activeSheet, sheets, sequences } = useProjectStore();
  const { isExportModalOpen, setExportModalOpen } = useUIStore();
  const [isProcessing, setIsProcessing] = useState(false);

  // Fallback to first sheet if no active sheet
  const effectiveSheet = activeSheet || sheets[0] || null;
  const image = effectiveSheet ? { data: effectiveSheet.data, width: effectiveSheet.width, height: effectiveSheet.height } : null;
  const gridConfig = effectiveSheet?.gridConfig || { rows: 1, cols: 1 };

  const originalWidth = image?.width || 0;
  const originalHeight = image?.height || 0;

  const [resize, setResize] = useState(false);
  const [targetWidth, setTargetWidth] = useState(originalWidth);
  const [targetHeight, setTargetHeight] = useState(originalHeight);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(true);
  const [useAIEnhance, setUseAIEnhance] = useState(false);
  const [dimensionMode, setDimensionMode] = useState<'frame' | 'sheet'>('frame');

  const cols = Math.max(1, gridConfig.cols || 1);
  const rows = Math.max(1, gridConfig.rows || 1);

  // Reset state when opening
  useEffect(() => {
    if (isExportModalOpen) {
      setResize(false);
      setTargetWidth(originalWidth);
      setTargetHeight(originalHeight);
      setUseAIEnhance(false);
      setDimensionMode('frame'); 
    }
  }, [isExportModalOpen, originalWidth, originalHeight]);

  const getFrameW = (sheetW: number) => Math.round(sheetW / cols);
  const getFrameH = (sheetH: number) => Math.round(sheetH / rows);
  const dispFrameW = getFrameW(targetWidth);
  const dispFrameH = getFrameH(targetHeight);

  const handleResizeChange = (newVal: number, type: 'width' | 'height', mode: 'sheet' | 'frame') => {
      let newSheetW = targetWidth;
      let newSheetH = targetHeight;

      if (mode === 'sheet') {
          if (type === 'width') newSheetW = newVal;
          else newSheetH = newVal;
      } else {
          if (type === 'width') newSheetW = newVal * cols;
          else newSheetH = newVal * rows;
      }

      if (maintainAspectRatio && originalWidth > 0 && originalHeight > 0) {
          const ratio = originalWidth / originalHeight;
          if (type === 'width') {
              newSheetH = Math.round(newSheetW / ratio);
          } else {
              newSheetW = Math.round(newSheetH * ratio);
          }
      }

      setTargetWidth(newSheetW);
      setTargetHeight(newSheetH);
  };

  const handleConfirm = async () => {
      // if (!image) we can still export frames if sequences exist
      if (sequences.length === 0) return;

      setIsProcessing(true);
      try {
        await generateSpriteBundle(
            image, // Can be null
            sequences, 
            effectiveSheet?.gridConfig || null, 
            {
                resize,
                width: targetWidth,
                height: targetHeight,
                useAIEnhance
            }
        );
        setExportModalOpen(false);
      } catch (e) {
          console.error(e);
          alert("Export failed");
      } finally {
          setIsProcessing(false);
      }
  }

  return (
    <Modal
        isOpen={isExportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={<><Download size={16} className="stroke-[3]" /> Export Options</>}
        footer={
            <>
                <Button variant="secondary" onClick={() => setExportModalOpen(false)} disabled={isProcessing}>
                    Cancel
                </Button>
                <Button 
                    variant="primary" 
                    onClick={handleConfirm}
                    loading={isProcessing}
                >
                    {isProcessing ? 'Processing...' : 'Download .ZIP'}
                </Button>
            </>
        }
    >
        <div className="p-6 space-y-6">
            {!image && (
                <div className="bg-[#ac3232]/20 border border-[#ac3232] text-[#ac3232] p-2 text-[10px] flex items-center gap-2">
                    <AlertTriangle size={12} />
                    <span>No Source Sheet found. Only individual frames will be exported. Resize unavailable.</span>
                </div>
            )}

            {/* 1. Resize Toggle (Only if image exists) */}
            <div className={`space-y-3 ${!image ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer group select-none">
                    <input 
                        type="checkbox" 
                        checked={resize} 
                        onChange={(e) => setResize(e.target.checked)}
                        className="w-4 h-4 accent-[#5b6ee1] cursor-pointer"
                        disabled={!image}
                    />
                    <span className={`text-xs font-bold uppercase ${resize ? 'text-white' : 'text-gray-500 group-hover:text-gray-300'}`}>
                        Resize Output
                    </span>
                    </label>
                    
                    {resize && (
                        <button 
                            onClick={() => setDimensionMode(m => m === 'sheet' ? 'frame' : 'sheet')}
                            className="flex items-center gap-1 text-[9px] font-bold uppercase bg-black border border-[#404040] px-2 py-1 text-[#00ffff] hover:bg-[#00ffff]/10"
                        >
                            <ArrowRightLeft size={10} />
                            Mode: {dimensionMode}
                        </button>
                    )}
                </div>

                {resize && image && (
                    <div className="bg-black/30 border border-[#404040] p-4 space-y-4 animate-in slide-in-from-top-2">
                    
                    {/* Input Fields */}
                    <div className="flex items-end gap-2">
                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] text-gray-500 uppercase font-bold">
                                {dimensionMode === 'frame' ? 'Frame Width' : 'Sheet Width'}
                            </label>
                            <input 
                                type="number" 
                                value={dimensionMode === 'frame' ? dispFrameW : targetWidth}
                                onChange={(e) => handleResizeChange(Math.max(1, parseInt(e.target.value) || 0), 'width', dimensionMode)}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1 text-sm font-mono focus:border-[#5b6ee1] outline-none"
                            />
                        </div>
                        
                        <div className="pb-1 text-gray-500">
                            <button onClick={() => setMaintainAspectRatio(!maintainAspectRatio)} title="Toggle Aspect Ratio Lock">
                                {maintainAspectRatio ? <Lock size={14} /> : <Unlock size={14} />}
                            </button>
                        </div>

                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] text-gray-500 uppercase font-bold">
                                    {dimensionMode === 'frame' ? 'Frame Height' : 'Sheet Height'}
                            </label>
                            <input 
                                type="number" 
                                value={dimensionMode === 'frame' ? dispFrameH : targetHeight}
                                onChange={(e) => handleResizeChange(Math.max(1, parseInt(e.target.value) || 0), 'height', dimensionMode)}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1 text-sm font-mono focus:border-[#5b6ee1] outline-none"
                            />
                        </div>
                    </div>

                    {/* Info Display */}
                    <div className="flex justify-between text-[9px] text-gray-500 font-mono bg-[#202020] p-1 px-2 rounded">
                        <span>
                            {dimensionMode === 'frame' ? 'TOTAL SHEET:' : 'PER FRAME:'}
                        </span>
                        <span className="text-gray-300">
                            {dimensionMode === 'frame' 
                                ? `${targetWidth}px × ${targetHeight}px` 
                                : `${dispFrameW}px × ${dispFrameH}px`
                            }
                        </span>
                    </div>

                    {/* AI Enhance Toggle */}
                    <div className="border-t border-[#404040] pt-3">
                        <label className={`flex items-start gap-2 cursor-pointer group ${(!resize) ? 'opacity-50' : ''}`}>
                            <div className="pt-0.5">
                                    <input 
                                    type="checkbox" 
                                    checked={useAIEnhance} 
                                    onChange={(e) => setUseAIEnhance(e.target.checked)}
                                    className="w-4 h-4 accent-[#b86f3d] cursor-pointer"
                                />
                            </div>
                            <div>
                                    <div className="flex items-center gap-1">
                                        <span className={`text-xs font-bold uppercase flex items-center gap-1 ${useAIEnhance ? 'text-[#b86f3d]' : 'text-gray-500 group-hover:text-gray-300'}`}>
                                            <Sparkles size={10} /> AI Super-Res
                                        </span>
                                    </div>
                                    <p className="text-[9px] text-gray-500 mt-0.5 leading-tight">
                                        Uses Generative AI to redraw details when resizing, preventing blur.
                                    </p>
                            </div>
                        </label>
                    </div>
                    </div>
                )}
            </div>
            
            {/* Summary */}
            <div className="text-[10px] text-gray-500 bg-[#202020] p-2 border border-[#404040]">
                <p className="mb-1 font-bold text-gray-400 border-b border-gray-700 pb-1">BUNDLE CONTENTS:</p>
                <ul className="space-y-1 mt-1">
                    {image && (
                        <li className="flex justify-between">
                            <span>Original Sheet</span>
                            <span className="font-mono">{originalWidth}x{originalHeight}</span>
                        </li>
                    )}
                    <li className="flex justify-between">
                        <span>Original Frames</span>
                        <span className="font-mono">
                            {sequences.reduce((acc, s) => acc + s.frames.length, 0)} files
                        </span>
                    </li>
                    {resize && image && (
                        <>
                        <li className="flex justify-between text-[#5b6ee1]">
                            <span>Resized Sheet</span>
                            <span className="font-mono">{targetWidth}x{targetHeight}</span>
                        </li>
                        <li className="flex justify-between text-[#5b6ee1]">
                            <span>Resized Frames</span>
                            <span className="font-mono">{cols*rows} files</span>
                        </li>
                        </>
                    )}
                </ul>
            </div>
        </div>
    </Modal>
  );
};
