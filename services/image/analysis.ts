import { GridConfig } from "../../types";

/**
 * Analyzes an image to detect grid structure based on alpha transparency.
 */
export function detectGrid(img: HTMLImageElement): Partial<GridConfig> {
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return {};

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const projX = new Uint8Array(width).fill(0);
  const projY = new Uint8Array(height).fill(0);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 128) {
        projX[x] = 1;
        projY[y] = 1;
      }
    }
  }

  const findSegments = (projection: Uint8Array) => {
    const segments: { start: number; end: number; length: number }[] = [];
    let inSegment = false;
    let start = 0;
    const GAP_THRESHOLD = 2; 
    let gapCount = 0;

    for (let i = 0; i < projection.length; i++) {
      if (projection[i] === 1) {
        if (!inSegment) {
          inSegment = true;
          start = i;
        }
        gapCount = 0;
      } else {
        if (inSegment) {
            gapCount++;
            if (gapCount > GAP_THRESHOLD) {
                inSegment = false;
                const end = i - gapCount + 1;
                const len = end - start;
                if (len > 4) {
                    segments.push({ start, end, length: len });
                }
            }
        }
      }
    }
    if (inSegment) {
       const len = projection.length - start;
       if (len > 4) {
         segments.push({ start, end: projection.length, length: len });
       }
    }
    return segments;
  };

  const cols = findSegments(projX);
  const rows = findSegments(projY);

  if (cols.length === 0 || rows.length === 0) return {};

  const colCount = Math.max(1, cols.length);
  const rowCount = Math.max(1, rows.length);
  
  const minX = cols[0].start;
  const minY = rows[0].start;
  const maxX = cols[cols.length - 1].end;
  const maxY = rows[rows.length - 1].end;

  const totalWidth = maxX - minX;
  const totalHeight = maxY - minY;
  
  return {
    mode: 'count',
    cols: colCount,
    rows: rowCount,
    offsetX: minX,
    offsetY: minY,
    cellWidth: Math.max(1, Math.round(totalWidth / colCount)),
    cellHeight: Math.max(1, Math.round(totalHeight / rowCount)),
  };
}

/**
 * Finds the bounding box of non-transparent pixels in an ImageData object.
 */
export function getContentBounds(imageData: ImageData) {
  const { width, height, data } = imageData;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 10) { 
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found) return null;

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1
  };
}