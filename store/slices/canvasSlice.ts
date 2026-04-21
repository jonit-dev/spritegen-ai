
import { ProjectSliceCreator } from '../types';
import { GridConfig, SpriteSheet } from '../../types';
import { detectGrid } from '../../services/image/analysis';
import { hexToRgb, removeBackgroundColor, removeBackgroundAI } from '../../services/image/colorUtils';
import { useUIStore } from '../useUIStore';

const DEFAULT_GRID_CONFIG: GridConfig = {
  mode: 'count',
  rows: 4,
  cols: 4,
  cellWidth: 32,
  cellHeight: 32,
  offsetX: 0,
  offsetY: 0,
  padding: 0,
  autoCenter: true,
};

export const createCanvasSlice: ProjectSliceCreator<any> = (set, get) => ({
  sheets: [],
  activeSheetId: null,
  activeSheet: null,
  loadedImgElement: null,
  transparencyColor: "#000000",
  tolerance: 10,
  targetFrameSize: null,
  editingFrame: null,

  selectSheet: (id) => {
      const sheet = get().sheets.find(s => s.id === id) || null;
      if (sheet) {
          const img = new Image();
          img.onload = () => {
              set({ activeSheetId: id, activeSheet: sheet, loadedImgElement: img, editingFrame: null });
          };
          img.src = sheet.data;
      } else {
          set({ activeSheetId: null, activeSheet: null, loadedImgElement: null, editingFrame: null });
      }
  },

  updateActiveSheet: (partial) => {
      get().saveCheckpoint();
      const { activeSheetId, sheets } = get();
      if (!activeSheetId) return;

      set({
          sheets: sheets.map(s => s.id === activeSheetId ? { ...s, ...partial } : s),
          activeSheet: { ...get().activeSheet!, ...partial }
      });
  },

  updateGridConfig: (partial) => {
      const { activeSheet } = get();
      if (!activeSheet) return;
      // We leverage updateActiveSheet which handles checkpointing
      const newConfig = { ...activeSheet.gridConfig, ...partial };
      get().updateActiveSheet({ gridConfig: newConfig });
  },

  editActiveSheetImage: (dataUrl) => {
      get().saveCheckpoint();
      
      const { activeSheetId, sheets } = get();
      if (!activeSheetId) return;

      // Manually update to avoid calling updateActiveSheet which calls saveCheckpoint AGAIN
      set({
          sheets: sheets.map(s => s.id === activeSheetId ? { ...s, data: dataUrl } : s),
          activeSheet: { ...get().activeSheet!, data: dataUrl }
      });

      const img = new Image();
      img.onload = () => set({ loadedImgElement: img });
      img.src = dataUrl;
  },

  setTransparencyColor: (transparencyColor) => set({ transparencyColor }),

  setTolerance: (tolerance) => set({ tolerance }),

  importSheet: async (dataUrl, name = "New Sheet") => {
    get().saveCheckpoint();

    return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
            const { defaultAutoCenter } = useUIStore.getState();
            
            let finalDataUrl = dataUrl;
            
            const detectedGrid = detectGrid(img);
            const initialGridConfig: GridConfig = { 
                ...DEFAULT_GRID_CONFIG, 
                ...detectedGrid,
                rows: detectedGrid.rows || 1,
                cols: detectedGrid.cols || 1,
                cellWidth: detectedGrid.cellWidth || 32,
                cellHeight: detectedGrid.cellHeight || 32,
                autoCenter: defaultAutoCenter !== undefined ? defaultAutoCenter : true
            };

            const newSheet: SpriteSheet = {
                id: crypto.randomUUID(),
                name: name,
                data: finalDataUrl,
                width: img.naturalWidth,
                height: img.naturalHeight,
                gridConfig: initialGridConfig
            };

            set(state => ({
                sheets: [...state.sheets, newSheet],
            }));
            
            set({ activeSheetId: newSheet.id, activeSheet: newSheet, loadedImgElement: img, editingFrame: null });
            
            // This function slices frames, it handles its own internal logic. 
            // We do NOT want it to create a second history point immediately after import if possible, 
            // but slicing modifies 'sequences', which is a separate slice.
            get().sliceActiveSheet('new');
            
            resolve();
        };
        img.src = dataUrl;
    });
  },

  deleteSheet: (id) => {
      get().saveCheckpoint();
      set(state => {
          const newSheets = state.sheets.filter(s => s.id !== id);
          const newActive = newSheets.length > 0 ? newSheets[newSheets.length - 1].id : null;
          return { sheets: newSheets };
      });
      // Defer selection to next tick to let state settle
      setTimeout(() => {
        const remaining = get().sheets;
        if(remaining.length > 0) get().selectSheet(remaining[remaining.length - 1].id);
        else get().selectSheet('');
      }, 0);
  },

  processBackgroundRemoval: async (useAI = false) => {
      // We do NOT call saveCheckpoint here because editActiveSheetImage will call it.
      // If we called it here, we'd save state A (start), then editActiveSheetImage would save state A again (before edit),
      // creating a duplicate history entry that requires two Undos.
      
      const { activeSheet, transparencyColor, tolerance } = get();
      if (!activeSheet) return;
      const sourceData = activeSheet.data;

      if (useAI) {
          const newDataUrl = await removeBackgroundAI(sourceData);
          get().editActiveSheetImage(newDataUrl);
      } else {
          const rgb = hexToRgb(transparencyColor);
          if (!rgb) return;
          
          const img = new Image();
          img.onload = () => {
            const newDataUrl = removeBackgroundColor(img, rgb, tolerance);
            get().editActiveSheetImage(newDataUrl);
          };
          img.src = sourceData;
      }
  },

  enterFrameEdit: (seqId, frameIndex) => {
      const { sequences } = get();
      const seq = sequences.find(s => s.id === seqId);
      if (!seq || !seq.frames[frameIndex]) return;

      const img = new Image();
      img.onload = () => {
          set({
            loadedImgElement: img,
            editingFrame: {
                seqId,
                frameIndex,
                data: seq.frames[frameIndex].data
            }
          });
      };
      img.src = seq.frames[frameIndex].data;
  },

  exitFrameEdit: () => {
      set({ editingFrame: null });
      const { activeSheetId } = get();
      if (activeSheetId) {
          get().selectSheet(activeSheetId);
      }
  },
});
