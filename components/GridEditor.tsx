
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { ZoomIn, ZoomOut, Maximize, Image as ImageIcon } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';
import { Point, createMaskFromFloat } from '../services/editorTools';
import { ToolContext, toolStrategies } from '../services/toolStrategies';
import { useCanvasRenderer } from '../hooks/useCanvasRenderer';
import { useEditorCamera } from '../hooks/useEditorCamera';

interface Rect { x: number; y: number; w: number; h: number }

export const GridEditor: React.FC = () => {
  const { 
    activeSheet, loadedImgElement, editActiveSheetImage,
    editingFrame, updateFrame, setTransparencyColor
  } = useProjectStore();
  
  const { 
      activeTool, editorColor, brushSize, setEditorColor,
      showGrid, disableAnimations, colorPickerTarget
  } = useUIStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null); 
  const overlayRef = useRef<HTMLCanvasElement>(null);

  // --- Camera Hook ---
  const { scale, setScale, pan, centerOn, screenToWorld, startPan, updatePan, endPan, isPanning } = useEditorCamera(containerRef);

  // --- Local Editor State ---
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Selection / Floating Layer State
  const [selectionMask, setSelectionMask] = useState<Uint8Array | null>(null);
  const [currentSelectionRect, setCurrentSelectionRect] = useState<Rect | null>(null);
  const [floatingBuffer, setFloatingBuffer] = useState<ImageData | null>(null); 
  const [floatPos, setFloatPos] = useState<Point | null>(null); 

  // --- Initialization & Auto-Fit ---
  useEffect(() => {
    if (loadedImgElement) {
      const w = loadedImgElement.naturalWidth;
      const h = loadedImgElement.naturalHeight;
      setDimensions({ width: w, height: h });
      
      // Auto-center on new image load
      // Use a small timeout to let DOM layout settle if needed, or ResizeObserver in future
      setTimeout(() => centerOn(w, h), 50);
    }
  }, [loadedImgElement, activeSheet?.id, centerOn]);

  // --- Canvas Renderer ---
  useCanvasRenderer({
      canvasRef, overlayRef, activeSheet, editingFrame, loadedImgElement, dimensions,
      showGrid, selectionMask, currentSelectionRect, floatingBuffer, floatPos,
      disableAnimations
  });

  // --- Tool Context Construction ---
  // Wrapped in Ref or callback to avoid recreating on every render, 
  // though useMemo here helps constructs the object passed to strategies.
  const getContext = (): ToolContext => ({
      canvas: canvasRef.current,
      overlay: overlayRef.current,
      ctx: canvasRef.current?.getContext('2d', { willReadFrequently: true }) || null,
      dimensions,
      color: editorColor,
      brushSize,
      scale,
      
      selectionMask,
      setSelectionMask,
      currentSelectionRect,
      setCurrentSelectionRect,
      floatingBuffer,
      setFloatingBuffer,
      floatPos,
      setFloatPos,
      
      saveCanvas: () => {
          if (canvasRef.current) {
              const newData = canvasRef.current.toDataURL('image/png');
              if (editingFrame) {
                  updateFrame(editingFrame.seqId, editingFrame.frameIndex, newData);
              } else if (activeSheet) {
                  editActiveSheetImage(newData);
              }
          }
      },
      commitFloat: () => {
          if (!floatingBuffer || !floatPos || !canvasRef.current) return;
          const ctx = canvasRef.current.getContext('2d');
          if (!ctx) return;
          
          const temp = document.createElement('canvas');
          temp.width = floatingBuffer.width;
          temp.height = floatingBuffer.height;
          temp.getContext('2d')?.putImageData(floatingBuffer, 0, 0);
          
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(temp, floatPos.x, floatPos.y);

          // Persist selection at new location
          const newMask = createMaskFromFloat(floatingBuffer, dimensions.width, dimensions.height, floatPos.x, floatPos.y);
          setSelectionMask(newMask);

          setFloatingBuffer(null);
          setFloatPos(null);
          
          if (canvasRef.current) {
              const newData = canvasRef.current.toDataURL('image/png');
              if (editingFrame) updateFrame(editingFrame.seqId, editingFrame.frameIndex, newData);
              else if (activeSheet) editActiveSheetImage(newData);
          }
      },
      setEditorColor,
      colorPickerTarget,
      setTransparencyColor
  });

  // --- Event Handlers ---

  const handleMouseDown = (e: React.MouseEvent) => {
      if (e.button === 1 || activeTool === 'hand') {
          startPan(e.clientX, e.clientY);
          return;
      }
      if ((!activeSheet && !editingFrame)) return;

      // Context Menu guard
      if (e.button === 2) return; 

      const ctx = getContext();
      const strategy = toolStrategies[activeTool];

      // Auto-commit float if switching tools or clicking outside with non-move tool
      if (floatingBuffer && activeTool !== 'move') {
          ctx.commitFloat();
      }

      if (strategy && canvasRef.current) {
          const rect = canvasRef.current.getBoundingClientRect();
          const pt = screenToWorld(e.clientX, e.clientY, rect);
          
          setIsDrawing(true);
          strategy.onMouseDown(pt, ctx);
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (isPanning) {
          updatePan(e.clientX, e.clientY);
          return;
      }
      
      if (!isDrawing && activeTool !== 'eyedropper') return; // Optimization: Only track move if drawing or picking
      if (!canvasRef.current) return;

      const ctx = getContext();
      const strategy = toolStrategies[activeTool];
      const rect = canvasRef.current.getBoundingClientRect();
      const pt = screenToWorld(e.clientX, e.clientY, rect);

      if (strategy) {
          strategy.onMouseMove(pt, ctx);
      }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
      if (isPanning) {
          endPan();
          return;
      }
      if (!isDrawing) return;
      
      if (canvasRef.current) {
          const ctx = getContext();
          const strategy = toolStrategies[activeTool];
          const rect = canvasRef.current.getBoundingClientRect();
          const pt = screenToWorld(e.clientX, e.clientY, rect);
          
          if (strategy) strategy.onMouseUp(pt, ctx);
      }
      setIsDrawing(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
          if (selectionMask && canvasRef.current) {
              const ctx = canvasRef.current.getContext('2d');
              if (!ctx) return;
              const imgData = ctx.getImageData(0, 0, dimensions.width, dimensions.height);
              const d = imgData.data;
              for(let i=0; i<selectionMask.length; i++) {
                  if (selectionMask[i] === 1) d[i*4 + 3] = 0; 
              }
              ctx.putImageData(imgData, 0, 0);
              getContext().saveCanvas();
              setSelectionMask(null);
          }
      }
      if (e.key === 'Escape') {
          if (floatingBuffer) getContext().commitFloat();
          else setSelectionMask(null);
          setCurrentSelectionRect(null);
      }
      if (e.key === 'Enter' && floatingBuffer) getContext().commitFloat();
  };

  useEffect(() => {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectionMask, dimensions, floatingBuffer, floatPos]); // Re-bind if selection state changes to capture closure

  // Cursor Management
  const getCursor = () => {
      if (activeTool === 'hand' || isPanning) return 'grab';
      if (activeTool === 'move') return 'move';
      if (activeTool === 'eyedropper') return 'crosshair';
      return 'crosshair';
  };

  return (
    <div className="flex flex-col h-full bg-[#1a1a1a] relative overflow-hidden shadow-inner group">
        {/* Zoom UI */}
        <div className="absolute top-4 right-4 z-30 flex gap-1 bg-[#383838] p-1 border-2 border-black shadow-lg opacity-50 group-hover:opacity-100 transition-opacity">
            <button onClick={() => setScale(s => Math.max(0.05, s - 0.1))} className="p-2 hover:bg-[#4a4a4a] text-white"><ZoomOut size={16}/></button>
            <span className="text-xs text-[#00ffff] font-mono bg-black border border-[#404040] flex items-center min-w-[4rem] justify-center">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale(s => Math.min(20, s + 0.1))} className="p-2 hover:bg-[#4a4a4a] text-white"><ZoomIn size={16}/></button>
            <button onClick={() => centerOn(dimensions.width, dimensions.height)} className="p-2 hover:bg-[#4a4a4a] text-gray-400" title="Reset View"><Maximize size={16}/></button>
        </div>
        
        {colorPickerTarget === 'transparency' && (
             <div className="absolute top-4 left-4 z-30 bg-[#5b6ee1] text-white px-3 py-1.5 text-xs font-bold uppercase border-2 border-black animate-pulse shadow-lg">
                Picking Transparency Color
             </div>
        )}

        <div 
            ref={containerRef}
            className={`flex-1 overflow-hidden relative checkerboard cursor-${getCursor()} flex items-center justify-center`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onContextMenu={(e) => e.preventDefault()}
        >
            {loadedImgElement ? (
                <div 
                    className="absolute origin-top-left select-none shadow-[0_0_0_1px_#000] bg-white/5" 
                    style={{ 
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                        width: dimensions.width,
                        height: dimensions.height
                    }}
                >
                    <canvas ref={canvasRef} className="absolute inset-0 pixelated z-10 pointer-events-none" />
                    <canvas ref={overlayRef} className="absolute inset-0 pixelated z-20 pointer-events-none" />
                </div>
            ) : (
                <div className="z-10 flex flex-col items-center justify-center w-64 h-64 text-gray-500 bg-[#202020] border-2 border-dashed border-[#404040] shadow-lg rounded-sm">
                    <ImageIcon size={48} className="mb-2 opacity-50" />
                    <span className="text-xs uppercase font-bold tracking-widest">No Image Loaded</span>
                    <span className="text-[9px] mt-1">Import or Generate a Sprite Sheet</span>
                </div>
            )}
        </div>
    </div>
  );
};
