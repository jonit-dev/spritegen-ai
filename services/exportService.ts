
import JSZip from 'jszip';
import { AnimationSequence, GridConfig, GeneratedImage } from '../types';
import { refineResizedPixelArt } from './geminiService';
import { removeBackgroundColor, getPixelColor } from './imageProcessor';

export interface ExportSettings {
  resize: boolean;
  width: number;
  height: number;
  useAIEnhance: boolean;
}

export const resizeImageCanvas = async (dataUrl: string, targetWidth: number, targetHeight: number): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject("No Context"); return; }

      // Standard draw (might blur on downscale)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
};

const sliceImageByCount = async (dataUrl: string, rows: number, cols: number): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject("No Context"); return; }

      const cellW = Math.floor(img.naturalWidth / cols);
      const cellH = Math.floor(img.naturalHeight / rows);

      canvas.width = cellW;
      canvas.height = cellH;

      const frames: string[] = [];

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          ctx.clearRect(0, 0, cellW, cellH);
          ctx.drawImage(img, x * cellW, y * cellH, cellW, cellH, 0, 0, cellW, cellH);
          frames.push(canvas.toDataURL('image/png'));
        }
      }
      resolve(frames);
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
};

export const generateSpriteBundle = async (
  image: GeneratedImage | null,
  sequences: AnimationSequence[],
  gridConfig: GridConfig | null,
  settings: ExportSettings
): Promise<void> => {
  const zip = new JSZip();

  // 1. Original Sheet (Only if image exists)
  if (image) {
      zip.file("original_sheet.png", image.data.split(',')[1], { base64: true });
  }

  // 2. Original Frames (Organized by Sequence)
  const originalFramesFolder = zip.folder("original_frames");
  for (const seq of sequences) {
    if (seq.frames.length === 0) continue;
    const seqFolder = originalFramesFolder?.folder(seq.name.replace(/[^a-z0-9]/gi, '_').toLowerCase());
    seq.frames.forEach((f, i) => {
      seqFolder?.file(`${seq.name}_${i + 1}.png`, f.data.split(',')[1], { base64: true });
    });
  }

  // 3. Resized Content (if applicable AND image exists)
  if (settings.resize && image && gridConfig) {
    let resizedSheetDataUrl = "";

    // AI Enhancement Path
    if (settings.useAIEnhance) {
      try {
        // Send ORIGINAL image to AI, ask for redraw at Target dimensions
        const aiResultBase64 = await refineResizedPixelArt(image.data, settings.width, settings.height);

        // Post-process: Remove background with Hard Edge
        const img = new Image();
        await new Promise((resolve) => { img.onload = resolve; img.src = aiResultBase64; });

        // Sample the background color from the corners
        const bgPixel = getPixelColor(img, 0, 0);
        const targetColor = bgPixel ? { r: bgPixel.r, g: bgPixel.g, b: bgPixel.b } : { r: 255, g: 0, b: 255 };

        resizedSheetDataUrl = removeBackgroundColor(img, targetColor, 15, false);

      } catch (e) {
        console.warn("AI Enhance failed, falling back to standard resize", e);
        resizedSheetDataUrl = await resizeImageCanvas(image.data, settings.width, settings.height);
      }
    } else {
      // Standard Canvas Resize
      resizedSheetDataUrl = await resizeImageCanvas(image.data, settings.width, settings.height);
    }

    zip.file(`resized_sheet_${settings.width}x${settings.height}.png`, resizedSheetDataUrl.split(',')[1], { base64: true });

    // Slice the RESIZED sheet to get individual resized frames (linear list)
    const resizedFramesArray = await sliceImageByCount(resizedSheetDataUrl, gridConfig.rows, gridConfig.cols);

    const resizedFramesFolder = zip.folder("resized_frames");

    // Map resized frames to sequences using originalIndex
    for (const seq of sequences) {
      if (seq.frames.length === 0) continue;
      const seqFolder = resizedFramesFolder?.folder(seq.name.replace(/[^a-z0-9]/gi, '_').toLowerCase());

      seq.frames.forEach((f, i) => {
        // Use originalIndex to find the corresponding frame in the resized sheet
        // Safety check: make sure index is within bounds of new sheet
        if (f.originalIndex < resizedFramesArray.length) {
            const resizedFrameData = resizedFramesArray[f.originalIndex];
            if (resizedFrameData) {
                seqFolder?.file(`${seq.name}_${i + 1}.png`, resizedFrameData.split(',')[1], { base64: true });
            }
        }
      });
    }
  }

  // Generate and Download Zip
  const content = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = "sprites_bundle.zip";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
