
export interface GridConfig {
  mode: 'count' | 'size'; // Define grid by Row/Col count or Pixel Size
  rows: number;
  cols: number;
  cellWidth: number;
  cellHeight: number;
  offsetX: number;
  offsetY: number;
  padding: number;
  autoCenter: boolean; // New: Center sprite content in the frame
}

export interface SpriteSheet {
    id: string;
    name: string;
    data: string; // Base64
    width: number;
    height: number;
    gridConfig: GridConfig;
}

export interface ExportConfig {
  mode: 'original' | 'custom';
  width: number;
  height: number;
}

export interface GeneratedImage {
  data: string; // Base64 data URL
  width: number;
  height: number;
}

export interface AnimationFrame {
  id: string;
  data: string; // Base64
  originalIndex: number; // Track origin index from the sliced grid
  sourceSheetId?: string; // Link back to specific sheet
}

export interface AnimationSequence {
  id: string;
  name: string;
  frames: AnimationFrame[];
}

export interface AnimationState {
  isPlaying: boolean;
  fps: number;
  currentFrame: number;
}

export enum GeneratorModel {
  FLASH = 'gemini-2.5-flash-image',
  PRO = 'gemini-3-pro-image-preview'
}
