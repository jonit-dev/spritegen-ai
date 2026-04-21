
export interface Point {
  x: number;
  y: number;
}

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

// --- Color Utilities ---

export const hexToRGBA = (hex: string): RGBA => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b, a: 255 };
};

export const rgbaToHex = (r: number, g: number, b: number): string => {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

export const getPixelIndex = (x: number, y: number, width: number) => (y * width + x) * 4;

export const colorsMatch = (data: Uint8ClampedArray, idx: number, target: RGBA, tolerance: number = 0) => {
  const r = data[idx];
  const g = data[idx + 1];
  const b = data[idx + 2];
  const a = data[idx + 3];

  if (tolerance === 0) {
    return r === target.r && g === target.g && b === target.b && a === target.a;
  }

  const dist = Math.sqrt(
    (r - target.r) ** 2 + (g - target.g) ** 2 + (b - target.b) ** 2 + (a - target.a) ** 2
  );
  return dist <= tolerance;
};

// --- Drawing Algorithms ---

/**
 * Bresenham's Line Algorithm Generator
 * Yields points along the line for flexible consumption.
 */
export function* getBresenhamLine(x0: number, y0: number, x1: number, y1: number) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
        yield { x: x0, y: y0 };
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
    }
}

export const drawLine = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  size: number = 1,
  isEraser: boolean = false
) => {
  ctx.fillStyle = color;
  for (const pt of getBresenhamLine(x0, y0, x1, y1)) {
      if (isEraser) {
          ctx.clearRect(pt.x, pt.y, size, size);
      } else {
          ctx.fillRect(pt.x, pt.y, size, size);
      }
  }
};

export const drawCircleAlgorithm = (
    ctx: CanvasRenderingContext2D, 
    centerX: number, 
    centerY: number, 
    radius: number, 
    color: string,
    fill: boolean = true
) => {
    let x = radius;
    let y = 0;
    let radiusError = 1 - x;
    
    ctx.fillStyle = color;
    
    const plot = (px: number, py: number) => ctx.fillRect(px, py, 1, 1);

    while (x >= y) {
        if (fill) {
            // Draw horizontal lines for filled circle
            ctx.fillRect(centerX - x, centerY + y, x * 2 + 1, 1);
            ctx.fillRect(centerX - x, centerY - y, x * 2 + 1, 1);
            ctx.fillRect(centerX - y, centerY + x, y * 2 + 1, 1);
            ctx.fillRect(centerX - y, centerY - x, y * 2 + 1, 1);
        } else {
            plot(centerX + x, centerY + y);
            plot(centerX + y, centerY + x);
            plot(centerX - x, centerY + y);
            plot(centerX - y, centerY + x);
            plot(centerX - x, centerY - y);
            plot(centerX - y, centerY - x);
            plot(centerX + x, centerY - y);
            plot(centerX + y, centerY - x);
        }

        y++;
        if (radiusError < 0) {
            radiusError += 2 * y + 1;
        } else {
            x--;
            radiusError += 2 * (y - x + 1);
        }
    }
};

export const floodFill = (
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillColor: string
) => {
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  
  const targetRGBA = hexToRGBA(fillColor);
  const startIdx = getPixelIndex(startX, startY, width);
  const startColor = {
    r: data[startIdx],
    g: data[startIdx + 1],
    b: data[startIdx + 2],
    a: data[startIdx + 3]
  };

  if (colorsMatch(data, startIdx, targetRGBA)) return;

  const queue: Point[] = [{ x: startX, y: startY }];
  const visited = new Set<number>();

  while (queue.length > 0) {
    const { x, y } = queue.shift()!;
    const idx = getPixelIndex(x, y, width);
    if (visited.has(idx)) continue;
    
    if (colorsMatch(data, idx, startColor)) {
      data[idx] = targetRGBA.r;
      data[idx + 1] = targetRGBA.g;
      data[idx + 2] = targetRGBA.b;
      data[idx + 3] = targetRGBA.a;
      visited.add(idx);

      if (x > 0) queue.push({ x: x - 1, y });
      if (x < width - 1) queue.push({ x: x + 1, y });
      if (y > 0) queue.push({ x, y: y - 1 });
      if (y < height - 1) queue.push({ x, y: y + 1 });
    }
  }
  ctx.putImageData(imageData, 0, 0);
};

// --- Selection Utils ---

export const createEmptyMask = (width: number, height: number): Uint8Array => {
    return new Uint8Array(width * height).fill(0);
};

export const createMaskFromFloat = (buffer: ImageData, w: number, h: number, x: number, y: number): Uint8Array => {
    const mask = new Uint8Array(w * h).fill(0);
    for(let fy=0; fy<buffer.height; fy++) {
        for(let fx=0; fx<buffer.width; fx++) {
            const alpha = buffer.data[(fy*buffer.width + fx)*4 + 3];
            if (alpha > 0) {
                const targetX = x + fx;
                const targetY = y + fy;
                if (targetX >= 0 && targetX < w && targetY >= 0 && targetY < h) {
                    mask[targetY * w + targetX] = 1;
                }
            }
        }
    }
    return mask;
};

export const magicWand = (
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    tolerance: number = 10
): Uint8Array => {
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const mask = createEmptyMask(width, height);

    const startIdx = getPixelIndex(startX, startY, width);
    const startColor = {
        r: data[startIdx],
        g: data[startIdx + 1],
        b: data[startIdx + 2],
        a: data[startIdx + 3]
    };

    const queue: Point[] = [{ x: startX, y: startY }];
    const visited = new Set<number>();

    while (queue.length > 0) {
        const { x, y } = queue.shift()!;
        const idx = getPixelIndex(x, y, width);
        const maskIdx = y * width + x;

        if (mask[maskIdx] === 1) continue;
        
        if (colorsMatch(data, idx, startColor, tolerance)) {
            mask[maskIdx] = 1;
            const dirs = [[-1,0], [1,0], [0,-1], [0,1]];
            for(const [dx, dy] of dirs) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const nMaskIdx = ny * width + nx;
                    if (!visited.has(nMaskIdx)) {
                        visited.add(nMaskIdx);
                        queue.push({ x: nx, y: ny });
                    }
                }
            }
        }
    }
    return mask;
};

export const selectByColor = (
    ctx: CanvasRenderingContext2D,
    startX: number,
    startY: number,
    tolerance: number = 10
): Uint8Array => {
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const mask = createEmptyMask(width, height);

    const startIdx = getPixelIndex(startX, startY, width);
    const startColor = {
        r: data[startIdx],
        g: data[startIdx + 1],
        b: data[startIdx + 2],
        a: data[startIdx + 3]
    };

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = getPixelIndex(x, y, width);
            if (colorsMatch(data, idx, startColor, tolerance)) {
                mask[y * width + x] = 1;
            }
        }
    }
    return mask;
};

export const rectToMask = (
    width: number, 
    height: number, 
    rect: {x: number, y: number, w: number, h: number}
): Uint8Array => {
    const mask = createEmptyMask(width, height);
    const endX = Math.min(width, rect.x + rect.w);
    const endY = Math.min(height, rect.y + rect.h);
    const startX = Math.max(0, rect.x);
    const startY = Math.max(0, rect.y);

    for(let y = startY; y < endY; y++) {
        for(let x = startX; x < endX; x++) {
            mask[y * width + x] = 1;
        }
    }
    return mask;
};
