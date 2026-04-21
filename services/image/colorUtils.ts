import { removeBackground } from "@imgly/background-removal";

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

// Helper: Hex to RGBA
export const hexToRGBA = (hex: string): RGBA => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b, a: 255 };
};

// Helper: RGBA to Hex
export const rgbaToHex = (r: number, g: number, b: number): string => {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

export function hexToRgb(hex: string) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

export function rgbToHex(r: number, g: number, b: number) {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

/**
 * Gets the RGB color of a specific pixel, including Alpha
 */
export function getPixelColor(img: HTMLImageElement, x: number, y: number): {r: number, g: number, b: number, a: number} | null {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    try {
        const safeX = Math.max(0, Math.min(x, img.naturalWidth - 1));
        const safeY = Math.max(0, Math.min(y, img.naturalHeight - 1));
        
        const p = ctx.getImageData(safeX, safeY, 1, 1).data;
        return { r: p[0], g: p[1], b: p[2], a: p[3] };
    } catch(e) {
        return null;
    }
}

/**
 * Removes a specific color from the image within a tolerance threshold.
 */
export function removeBackgroundColor(
    img: HTMLImageElement, 
    color: {r: number, g: number, b: number}, 
    tolerance: number,
    soft: boolean = true
): string {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return img.src;

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    const maxDist = 442;
    const threshold = (tolerance / 100) * maxDist;
    const thresholdSq = threshold * threshold;
    const ramp = 10 + (threshold * 0.15); 
    const limitMax = threshold + ramp;
    const limitMaxSq = limitMax * limitMax;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        
        if (a === 0) continue; 

        const distSq = 
            (r - color.r) * (r - color.r) + 
            (g - color.g) * (g - color.g) + 
            (b - color.b) * (b - color.b);

        if (distSq < thresholdSq) {
            data[i + 3] = 0; 
        } else if (soft && distSq < limitMaxSq) {
            const dist = Math.sqrt(distSq);
            const factor = (dist - threshold) / ramp; 
            const targetAlpha = Math.floor(factor * 255);
            data[i + 3] = Math.min(a, targetAlpha);
        }
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
}

export async function removeBackgroundAI(imageSrc: string): Promise<string> {
  try {
    const blob = await removeBackground(imageSrc, {
        publicPath: "https://cdn.jsdelivr.net/npm/@imgly/background-removal-data@1.0.6/dist/"
    });
    return URL.createObjectURL(blob);
  } catch (error) {
      console.error("AI BG Removal Error", error);
      throw error;
  }
}