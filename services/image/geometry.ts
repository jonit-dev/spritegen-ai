import { GridConfig } from "../../types";
import { getContentBounds } from "./analysis";

/**
 * Stitches multiple base64 image frames into a single horizontal strip
 */
export async function stitchFrames(frameDataUrls: string[]): Promise<string> {
    if (frameDataUrls.length === 0) return "";
    
    const images = await Promise.all(frameDataUrls.map(src => {
        return new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }));

    const width = images[0].naturalWidth;
    const height = images[0].naturalHeight;
    
    const canvas = document.createElement("canvas");
    canvas.width = width * images.length;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context failed");
    ctx.imageSmoothingEnabled = false;

    images.forEach((img, i) => {
        ctx.drawImage(img, i * width, 0);
    });

    return canvas.toDataURL("image/png");
}

/**
 * Slices a horizontal strip back into individual frames
 */
export async function sliceStrip(stripDataUrl: string, frameCount: number): Promise<string[]> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const width = img.naturalWidth;
            const height = img.naturalHeight;
            const frameWidth = Math.floor(width / frameCount);
            
            const canvas = document.createElement("canvas");
            canvas.width = frameWidth;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) { reject("No Context"); return; }
            ctx.imageSmoothingEnabled = false;

            const frames: string[] = [];
            for (let i = 0; i < frameCount; i++) {
                ctx.clearRect(0, 0, frameWidth, height);
                ctx.drawImage(img, i * frameWidth, 0, frameWidth, height, 0, 0, frameWidth, height);
                frames.push(canvas.toDataURL("image/png"));
            }
            resolve(frames);
        };
        img.onerror = reject;
        img.src = stripDataUrl;
    });
}

/**
 * Flips an image horizontally or vertically.
 */
export async function flipImage(dataUrl: string, direction: 'horizontal' | 'vertical'): Promise<string> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext("2d");
            if (!ctx) { reject("No Context"); return; }

            ctx.save();
            if (direction === 'horizontal') {
                ctx.translate(img.naturalWidth, 0);
                ctx.scale(-1, 1);
            } else {
                ctx.translate(0, img.naturalHeight);
                ctx.scale(1, -1);
            }
            ctx.drawImage(img, 0, 0);
            ctx.restore();
            
            resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = reject;
        img.src = dataUrl;
    });
}

export function sliceFramesLogic(
    img: HTMLImageElement, 
    config: GridConfig, 
    outputSize?: { width: number, height: number } | null
): string[] {
    const { rows, cols, cellWidth, cellHeight, offsetX, offsetY, mode, autoCenter } = config;
    const imgW = img.naturalWidth;
    const imgH = img.naturalHeight;
    const newFrames: string[] = [];

    let actualCW = cellWidth;
    let actualCH = cellHeight;
    let actualRows = rows;
    let actualCols = cols;

    if (mode === 'count') {
      actualCols = Math.max(1, cols);
      actualRows = Math.max(1, rows);
      actualCW = Math.floor((imgW - offsetX) / actualCols);
      actualCH = Math.floor((imgH - offsetY) / actualRows);
    } else {
      actualCols = Math.floor((imgW - offsetX) / Math.max(1, actualCW));
      actualRows = Math.floor((imgH - offsetY) / Math.max(1, actualCH));
    }

    if (actualCW <= 0 || actualCH <= 0) return [];

    const outW = outputSize ? outputSize.width : actualCW;
    const outH = outputSize ? outputSize.height : actualCH;

    if (outW <= 0 || outH <= 0) return [];

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < actualRows; y++) {
      for (let x = 0; x < actualCols; x++) {
        ctx.clearRect(0, 0, outW, outH);
        const sx = offsetX + (x * actualCW);
        const sy = offsetY + (y * actualCH);
        
        if (sx >= imgW || sy >= imgH) continue;

        const sw = Math.min(actualCW, imgW - sx);
        const sh = Math.min(actualCH, imgH - sy);

        if (autoCenter) {
          const tempC = document.createElement('canvas');
          tempC.width = sw; tempC.height = sh;
          const tempCtx = tempC.getContext('2d');
          if (tempCtx) {
            tempCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
            const frameData = tempCtx.getImageData(0, 0, sw, sh);
            const bounds = getContentBounds(frameData);
            
            if (bounds) {
              const scaleX = outW / actualCW;
              const scaleY = outH / actualCH;

              const dstW = bounds.width * scaleX;
              const dstH = bounds.height * scaleY;
              const centerX = Math.floor((outW - dstW) / 2);
              const centerY = Math.floor((outH - dstH) / 2);

              ctx.drawImage(tempC, bounds.x, bounds.y, bounds.width, bounds.height, centerX, centerY, dstW, dstH);
            } else {
               ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
            }
          }
        } else {
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        }
        newFrames.push(canvas.toDataURL('image/png'));
      }
    }
    return newFrames;
}