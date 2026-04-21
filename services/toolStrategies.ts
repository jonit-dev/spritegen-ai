
import { EditorToolType } from '../store/useUIStore';
import { 
    Point, drawLine, floodFill, magicWand, selectByColor, 
    rectToMask, drawCircleAlgorithm, rgbaToHex 
} from './editorTools';

export interface ToolContext {
    canvas: HTMLCanvasElement | null;
    overlay: HTMLCanvasElement | null;
    ctx: CanvasRenderingContext2D | null;
    dimensions: { width: number, height: number };
    color: string;
    brushSize: number;
    scale: number;
    
    selectionMask: Uint8Array | null;
    setSelectionMask: (mask: Uint8Array | null) => void;
    currentSelectionRect: { x: number, y: number, w: number, h: number } | null;
    setCurrentSelectionRect: (rect: { x: number, y: number, w: number, h: number } | null) => void;

    floatingBuffer: ImageData | null;
    setFloatingBuffer: (buffer: ImageData | null) => void;
    floatPos: Point | null;
    setFloatPos: (pos: Point | null) => void;

    saveCanvas: () => void;
    commitFloat: () => void;
    setEditorColor: (c: string) => void;
    
    colorPickerTarget: 'editor' | 'transparency';
    setTransparencyColor: (c: string) => void;
}

// --- Base Class Definition ---

abstract class ToolStrategy {
    abstract onMouseDown(pt: Point, ctx: ToolContext): void;
    abstract onMouseMove(pt: Point, ctx: ToolContext): void;
    abstract onMouseUp(pt: Point, ctx: ToolContext): void;

    protected clearOverlay(ctx: ToolContext) {
        if (ctx.overlay) {
            const overlayCtx = ctx.overlay.getContext('2d');
            overlayCtx?.clearRect(0, 0, ctx.dimensions.width, ctx.dimensions.height);
        }
    }
}

// --- Brush Tools (Pencil, Eraser) ---

abstract class BrushTool extends ToolStrategy {
    protected lastPt: Point | null = null;
    protected isEraser: boolean = false;

    onMouseDown(pt: Point, context: ToolContext): void {
        this.lastPt = pt;
        this.drawStep(pt, pt, context);
    }
    onMouseMove(pt: Point, context: ToolContext): void {
        if (!this.lastPt) return;
        this.drawStep(this.lastPt, pt, context);
        this.lastPt = pt;
    }
    onMouseUp(pt: Point, context: ToolContext): void {
        this.lastPt = null;
        context.saveCanvas();
    }

    protected drawStep(p1: Point, p2: Point, context: ToolContext) {
        if (!context.ctx) return;
        const color = this.isEraser ? 'rgba(0,0,0,0)' : context.color;
        drawLine(context.ctx, p1.x, p1.y, p2.x, p2.y, color, context.brushSize, this.isEraser);
    }
}

class PencilStrategy extends BrushTool {
    constructor() { super(); this.isEraser = false; }
}

class EraserStrategy extends BrushTool {
    constructor() { super(); this.isEraser = true; }
}

// --- Fill Tool ---

class BucketStrategy extends ToolStrategy {
    onMouseDown(pt: Point, context: ToolContext): void {
        if (!context.ctx) return;
        floodFill(context.ctx, pt.x, pt.y, context.color);
        context.saveCanvas();
    }
    onMouseMove() {}
    onMouseUp() {}
}

// --- Picking Tool ---

class EyedropperStrategy extends ToolStrategy {
    onMouseDown(pt: Point, context: ToolContext): void { this.pick(pt, context); }
    onMouseMove(pt: Point, context: ToolContext): void { this.pick(pt, context); }
    onMouseUp() {}

    private pick(pt: Point, context: ToolContext) {
        if (!context.ctx) return;
        try {
            const p = context.ctx.getImageData(pt.x, pt.y, 1, 1).data;
            const hex = rgbaToHex(p[0], p[1], p[2]);
            if (context.colorPickerTarget === 'transparency') {
                context.setTransparencyColor(hex);
            } else {
                context.setEditorColor(hex);
            }
        } catch(e) { /* Ignore OOB picking */ }
    }
}

// --- Shape Tools (Line, Rect, Circle) ---

abstract class ShapeTool extends ToolStrategy {
    protected startPt: Point | null = null;

    onMouseDown(pt: Point, context: ToolContext): void {
        this.startPt = pt;
    }

    onMouseMove(pt: Point, context: ToolContext): void {
        if (!this.startPt || !context.overlay) return;
        const ctx = context.overlay.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, context.dimensions.width, context.dimensions.height);
        this.drawShape(ctx, this.startPt, pt, context.color, context.brushSize);
    }

    onMouseUp(pt: Point, context: ToolContext): void {
        if (!this.startPt || !context.ctx) return;
        this.drawShape(context.ctx, this.startPt, pt, context.color, context.brushSize);
        
        this.clearOverlay(context);
        context.saveCanvas();
        this.startPt = null;
    }

    abstract drawShape(ctx: CanvasRenderingContext2D, start: Point, end: Point, color: string, size: number): void;
}

class LineStrategy extends ShapeTool {
    drawShape(ctx: CanvasRenderingContext2D, start: Point, end: Point, color: string, size: number): void {
        drawLine(ctx, start.x, start.y, end.x, end.y, color, size);
    }
}

class RectStrategy extends ShapeTool {
    drawShape(ctx: CanvasRenderingContext2D, start: Point, end: Point, color: string): void {
        const w = end.x - start.x;
        const h = end.y - start.y;
        ctx.fillStyle = color;
        ctx.fillRect(start.x, start.y, w, h); // Currently filled rects only
    }
}

class CircleStrategy extends ShapeTool {
    drawShape(ctx: CanvasRenderingContext2D, start: Point, end: Point, color: string): void {
        const radius = Math.floor(Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2)));
        drawCircleAlgorithm(ctx, start.x, start.y, radius, color, true);
    }
}

// --- Selection Tools ---

class RectSelectStrategy extends ToolStrategy {
    private startPt: Point | null = null;

    onMouseDown(pt: Point, context: ToolContext): void {
        context.commitFloat();
        context.setSelectionMask(null);
        this.startPt = pt;
        context.setCurrentSelectionRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
    onMouseMove(pt: Point, context: ToolContext): void {
        if (!this.startPt) return;
        // Standardize Rect
        const x = Math.min(this.startPt.x, pt.x);
        const y = Math.min(this.startPt.y, pt.y);
        const w = Math.abs(pt.x - this.startPt.x);
        const h = Math.abs(pt.y - this.startPt.y);
        context.setCurrentSelectionRect({ x, y, w, h });
    }
    onMouseUp(pt: Point, context: ToolContext): void {
        if (context.currentSelectionRect) {
            const { w, h } = context.currentSelectionRect;
            if (w > 0 && h > 0) {
                const mask = rectToMask(context.dimensions.width, context.dimensions.height, context.currentSelectionRect);
                context.setSelectionMask(mask);
            } else {
                context.setSelectionMask(null);
            }
        }
        this.startPt = null;
        context.setCurrentSelectionRect(null);
    }
}

class MagicWandStrategy extends ToolStrategy {
    onMouseDown(pt: Point, context: ToolContext): void {
        context.commitFloat();
        context.setSelectionMask(null);
        if (!context.ctx) return;
        const mask = magicWand(context.ctx, pt.x, pt.y, 10);
        context.setSelectionMask(mask);
    }
    onMouseMove() {}
    onMouseUp() {}
}

class SelectColorStrategy extends ToolStrategy {
    onMouseDown(pt: Point, context: ToolContext): void {
        context.commitFloat();
        context.setSelectionMask(null);
        if (!context.ctx) return;
        const mask = selectByColor(context.ctx, pt.x, pt.y, 10);
        context.setSelectionMask(mask);
    }
    onMouseMove() {}
    onMouseUp() {}
}

class MoveStrategy extends ToolStrategy {
    private lastPt: Point | null = null;
    private isDraggingFloat = false;

    onMouseDown(pt: Point, context: ToolContext): void {
        // 1. Drag existing float
        if (context.floatingBuffer && context.floatPos) {
            const { x, y } = context.floatPos;
            const { width, height } = context.floatingBuffer;
            
            if (pt.x >= x && pt.x < x + width && pt.y >= y && pt.y < y + height) {
                this.isDraggingFloat = true;
                this.lastPt = pt;
                return;
            } else {
                context.commitFloat(); // Clicked outside, commit
            }
        }

        // 2. Create new float from selection
        if (context.selectionMask && context.ctx) {
            const { width, height } = context.dimensions;
            const idx = pt.y * width + pt.x;

            // Only lift if clicking inside selection
            if (idx >= 0 && idx < context.selectionMask.length && context.selectionMask[idx] === 1) {
                this.liftSelection(context);
                this.isDraggingFloat = true;
                this.lastPt = pt;
            } else {
                context.setSelectionMask(null); // Clicked outside selection, deselect
            }
        }
    }

    onMouseMove(pt: Point, context: ToolContext): void {
        if (this.isDraggingFloat && this.lastPt && context.floatPos) {
            const dx = pt.x - this.lastPt.x;
            const dy = pt.y - this.lastPt.y;
            context.setFloatPos({ x: context.floatPos.x + dx, y: context.floatPos.y + dy });
            this.lastPt = pt;
        }
    }

    onMouseUp(): void {
        this.isDraggingFloat = false;
        this.lastPt = null;
    }

    private liftSelection(context: ToolContext) {
        if (!context.ctx || !context.selectionMask) return;
        const { width, height } = context.dimensions;
        
        // Calculate bounds
        let minX=width, minY=height, maxX=0, maxY=0;
        let hasPixels = false;
        
        for(let y=0; y<height; y++) {
            for(let x=0; x<width; x++) {
                if (context.selectionMask[y*width+x] === 1) {
                    hasPixels = true;
                    if(x<minX) minX=x; if(x>maxX) maxX=x;
                    if(y<minY) minY=y; if(y>maxY) maxY=y;
                }
            }
        }

        if(!hasPixels) return;

        const w = maxX - minX + 1;
        const h = maxY - minY + 1;
        const floatData = context.ctx.createImageData(w, h);
        const srcData = context.ctx.getImageData(0, 0, width, height);

        for(let y=0; y<h; y++) {
            for(let x=0; x<w; x++) {
                const sy = minY + y;
                const sx = minX + x;
                // Only lift masked pixels
                if (context.selectionMask[sy*width+sx] === 1) {
                    const srcIdx = (sy*width+sx)*4;
                    const dstIdx = (y*w+x)*4;
                    
                    floatData.data[dstIdx] = srcData.data[srcIdx];
                    floatData.data[dstIdx+1] = srcData.data[srcIdx+1];
                    floatData.data[dstIdx+2] = srcData.data[srcIdx+2];
                    floatData.data[dstIdx+3] = srcData.data[srcIdx+3];
                    
                    // Erase from source
                    srcData.data[srcIdx+3] = 0;
                }
            }
        }
        
        context.ctx.putImageData(srcData, 0, 0);
        context.saveCanvas();
        
        context.setFloatingBuffer(floatData);
        context.setFloatPos({ x: minX, y: minY });
        context.setSelectionMask(null); // Mask is now implicit in the float
    }
}

class HandStrategy extends ToolStrategy {
    onMouseDown() {}
    onMouseMove() {}
    onMouseUp() {}
}

// --- Registry ---

export const toolStrategies: Record<EditorToolType, ToolStrategy> = {
    pencil: new PencilStrategy(),
    eraser: new EraserStrategy(),
    bucket: new BucketStrategy(),
    eyedropper: new EyedropperStrategy(),
    select: new RectSelectStrategy(),
    magicWand: new MagicWandStrategy(),
    selectColor: new SelectColorStrategy(),
    move: new MoveStrategy(),
    hand: new HandStrategy(),
    line: new LineStrategy(),
    rect: new RectStrategy(),
    circle: new CircleStrategy()
};
