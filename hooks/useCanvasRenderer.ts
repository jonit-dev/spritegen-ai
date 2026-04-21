
import React, { useEffect, useState, useRef } from 'react';
import { SpriteSheet } from '../types';
import { Point, hexToRGBA } from '../services/editorTools';
import { useUIStore } from '../store/useUIStore';

interface UseCanvasRendererProps {
    canvasRef: React.RefObject<HTMLCanvasElement>;
    overlayRef: React.RefObject<HTMLCanvasElement>;
    activeSheet: SpriteSheet | null;
    editingFrame: any | null;
    loadedImgElement: HTMLImageElement | null;
    dimensions: { width: number, height: number };
    showGrid: boolean;
    selectionMask: Uint8Array | null;
    currentSelectionRect: { x: number, y: number, w: number, h: number } | null;
    floatingBuffer: ImageData | null;
    floatPos: Point | null;
    disableAnimations: boolean;
}

export const useCanvasRenderer = ({
    canvasRef,
    overlayRef,
    activeSheet,
    editingFrame,
    loadedImgElement,
    dimensions,
    showGrid,
    selectionMask,
    currentSelectionRect,
    floatingBuffer,
    floatPos,
    disableAnimations
}: UseCanvasRendererProps) => {
    
    // Animation State
    const [marchOffset, setMarchOffset] = useState(0);
    const animationFrameRef = useRef<number | null>(null);
    const [forceUpdate, setForceUpdate] = useState(0);

    // Get Grid Settings
    const { gridColor, gridOpacity, gridLineWidth } = useUIStore();

    // Initial Image Draw
    useEffect(() => {
        if (!loadedImgElement || !canvasRef.current) return;

        // Ensure image is loaded (handling undo/redo rapid swaps)
        if (!loadedImgElement.complete) {
             loadedImgElement.onload = () => setForceUpdate(c => c + 1);
             // If not loaded, don't draw yet to avoid clearing canvas to empty
             return;
        }

        const ctx = canvasRef.current.getContext('2d', { willReadFrequently: true });
        if (ctx) {
            canvasRef.current.width = dimensions.width;
            canvasRef.current.height = dimensions.height;
            ctx.imageSmoothingEnabled = false;
            ctx.clearRect(0, 0, dimensions.width, dimensions.height);
            ctx.drawImage(loadedImgElement, 0, 0);
        }
    }, [loadedImgElement, dimensions, forceUpdate]);

    // Animation Loop for Marching Ants
    useEffect(() => {
        if (disableAnimations) return;

        const animate = () => {
            setMarchOffset(prev => (prev + 0.5) % 8);
            animationFrameRef.current = requestAnimationFrame(animate);
        };
        animationFrameRef.current = requestAnimationFrame(animate);
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [disableAnimations]);

    // Main Overlay Render Loop
    useEffect(() => {
        const ovl = overlayRef.current;
        const ctx = ovl?.getContext('2d');
        if (!ovl || !ctx || dimensions.width <= 0) return;

        ovl.width = dimensions.width;
        ovl.height = dimensions.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, ovl.width, ovl.height);

        // 1. Grid
        if (showGrid && activeSheet && !editingFrame) {
            const { cols, rows, cellWidth, cellHeight, mode, offsetX, offsetY } = activeSheet.gridConfig;
            let cW = cellWidth;
            let cH = cellHeight;
            let nCols = cols;
            let nRows = rows;

            if (mode === 'count') {
                cW = Math.floor((dimensions.width - offsetX) / Math.max(1, cols));
                cH = Math.floor((dimensions.height - offsetY) / Math.max(1, rows));
            } else {
                nCols = Math.floor((dimensions.width - offsetX) / Math.max(1, cW));
                nRows = Math.floor((dimensions.height - offsetY) / Math.max(1, cH));
            }

            // RGBA String
            const rgb = hexToRGBA(gridColor);
            ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${gridOpacity})`;
            ctx.lineWidth = gridLineWidth;
            
            // Translate by 0.5 to align with pixel grid and avoid aliasing
            ctx.save();
            ctx.translate(0.5, 0.5);
            ctx.beginPath();

            // Vertical lines (Fix: use dimensions.width check to prevent off-by-one drawing issues)
            for (let i = 0; i <= nCols + 1; i++) {
                const x = offsetX + (i * cW);
                if (x > dimensions.width) break; 
                ctx.moveTo(x, 0); ctx.lineTo(x, dimensions.height);
            }
            // Horizontal lines
            for (let j = 0; j <= nRows + 1; j++) {
                const y = offsetY + (j * cH);
                if (y > dimensions.height) break;
                ctx.moveTo(0, y); ctx.lineTo(dimensions.width, y);
            }
            ctx.stroke();
            ctx.restore();
        }

        // 2. Selection Mask (Marching Ants or Static Outline)
        if (selectionMask) {
             // Draw Mask Tint
             const maskImg = ctx.createImageData(dimensions.width, dimensions.height);
             const d = maskImg.data;
             for(let i=0; i<selectionMask.length; i++) {
                 if(selectionMask[i] === 1) {
                     const idx = i * 4;
                     d[idx] = 91; d[idx+1] = 110; d[idx+2] = 225; d[idx+3] = 40; 
                 }
             }
             ctx.putImageData(maskImg, 0, 0);

             // Edge Detection for Outline
             if (!disableAnimations || true) { 
                 ctx.beginPath();
                 const w = dimensions.width;
                 const h = dimensions.height;
                 
                 for (let y = 0; y < h; y++) {
                    for (let x = 0; x < w; x++) {
                        const idx = y * w + x;
                        if (selectionMask[idx] === 1) {
                            // Check neighbors for edges
                            const n = y > 0 ? selectionMask[idx - w] : 0;
                            const s = y < h - 1 ? selectionMask[idx + w] : 0;
                            const w_ = x > 0 ? selectionMask[idx - 1] : 0;
                            const e = x < w - 1 ? selectionMask[idx + 1] : 0;

                            // Draw 1px offset lines for crisp selection bounds
                            if (!n) { ctx.moveTo(x, y); ctx.lineTo(x + 1, y); }
                            if (!s) { ctx.moveTo(x, y + 1); ctx.lineTo(x + 1, y + 1); }
                            if (!w_) { ctx.moveTo(x, y); ctx.lineTo(x, y + 1); }
                            if (!e) { ctx.moveTo(x + 1, y); ctx.lineTo(x + 1, y + 1); }
                        }
                    }
                 }
                 
                 ctx.lineWidth = 1 / (window.devicePixelRatio || 1);
                 ctx.strokeStyle = 'white';
                 if (!disableAnimations) {
                    ctx.setLineDash([4, 4]);
                    ctx.lineDashOffset = -marchOffset;
                 }
                 ctx.stroke();
                 
                 ctx.strokeStyle = 'black';
                 if (!disableAnimations) {
                    ctx.lineDashOffset = -marchOffset + 4;
                 }
                 ctx.stroke();
                 ctx.setLineDash([]);
             }
        }

        // 3. Rect Tool Preview
        if (currentSelectionRect) {
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(currentSelectionRect.x + 0.5, currentSelectionRect.y + 0.5, currentSelectionRect.w, currentSelectionRect.h);
            ctx.strokeStyle = 'black';
            ctx.setLineDash([4, 4]);
            ctx.lineDashOffset = 4;
            ctx.strokeRect(currentSelectionRect.x + 0.5, currentSelectionRect.y + 0.5, currentSelectionRect.w, currentSelectionRect.h);
            ctx.setLineDash([]);
        }

        // 4. Floating Buffer Border (Marching Ants)
        if (floatingBuffer && floatPos) {
             // Render simple bounding box ants for the float
             ctx.lineWidth = 1;
             ctx.strokeStyle = 'white';
             if (!disableAnimations) {
                ctx.setLineDash([4, 4]);
                ctx.lineDashOffset = -marchOffset;
             }
             ctx.strokeRect(floatPos.x + 0.5, floatPos.y + 0.5, floatingBuffer.width, floatingBuffer.height);

             ctx.strokeStyle = 'black';
             if (!disableAnimations) {
                ctx.lineDashOffset = -marchOffset + 4;
             }
             ctx.strokeRect(floatPos.x + 0.5, floatPos.y + 0.5, floatingBuffer.width, floatingBuffer.height);
             ctx.setLineDash([]);
        }

    }, [
        activeSheet, dimensions, selectionMask, currentSelectionRect, 
        floatingBuffer, floatPos, showGrid, editingFrame, marchOffset, disableAnimations,
        gridColor, gridOpacity, gridLineWidth
    ]);

    // Render Floating Buffer (Pixel Data)
    useEffect(() => {
        if (floatingBuffer && floatPos && overlayRef.current) {
            const ctx = overlayRef.current.getContext('2d');
            if (ctx) {
                const temp = document.createElement('canvas');
                temp.width = floatingBuffer.width;
                temp.height = floatingBuffer.height;
                temp.getContext('2d')?.putImageData(floatingBuffer, 0, 0);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(temp, floatPos.x, floatPos.y);
            }
        }
    }, [floatingBuffer, floatPos]);
};
