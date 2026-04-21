
import { ProjectSliceCreator, ProjectHistoryState } from '../types';

const MAX_HISTORY = 12;

export const createHistorySlice: ProjectSliceCreator<any> = (set, get) => ({
  past: [],
  future: [],

  saveCheckpoint: () => {
      set(state => {
          let sheetsToStore = state.sheets;
          if (state.past.length > 0) {
              const lastState = state.past[state.past.length - 1];
              if (lastState.sheets === state.sheets) {
                  sheetsToStore = lastState.sheets;
              }
          }

          const snapshot: ProjectHistoryState = {
              sequences: state.sequences,
              sheets: sheetsToStore,
              activeSheetId: state.activeSheetId,
              activeSequenceId: state.activeSequenceId,
              targetFrameSize: state.targetFrameSize
          };
          
          const newPast = [...state.past, snapshot].slice(-MAX_HISTORY);
          return { past: newPast, future: [] }; 
      });
  },

  undo: () => {
      set(state => {
          if (state.past.length === 0) return state;
          const previous = state.past[state.past.length - 1];
          const newPast = state.past.slice(0, -1);
          
          const currentSnapshot: ProjectHistoryState = {
              sequences: state.sequences,
              sheets: state.sheets,
              activeSheetId: state.activeSheetId,
              activeSequenceId: state.activeSequenceId,
              targetFrameSize: state.targetFrameSize
          };

          // RESTORE DERIVED STATE (Crucial for Canvas update)
          let newActiveSheet = state.activeSheet;
          let newLoadedImg = state.loadedImgElement;
          
          if (previous.activeSheetId) {
              const found = previous.sheets.find(s => s.id === previous.activeSheetId);
              if (found) {
                  // Check if data changed (Canvas Action Undo) or just selection changed
                  if (state.activeSheetId !== previous.activeSheetId || found.data !== state.activeSheet?.data) {
                       newActiveSheet = found;
                       // Create new Image for canvas
                       const img = new Image();
                       img.src = found.data;
                       newLoadedImg = img;
                  } else {
                       // If data is same reference, just restore object reference
                       newActiveSheet = found;
                  }
              }
          }

          return {
              past: newPast,
              future: [currentSnapshot, ...state.future],
              sequences: previous.sequences,
              sheets: previous.sheets,
              activeSheetId: previous.activeSheetId,
              activeSequenceId: previous.activeSequenceId,
              targetFrameSize: previous.targetFrameSize,
              
              activeSheet: newActiveSheet,
              loadedImgElement: newLoadedImg
          };
      });
  },

  redo: () => {
      set(state => {
          if (state.future.length === 0) return state;
          const next = state.future[0];
          const newFuture = state.future.slice(1);

          const currentSnapshot: ProjectHistoryState = {
              sequences: state.sequences,
              sheets: state.sheets,
              activeSheetId: state.activeSheetId,
              activeSequenceId: state.activeSequenceId,
              targetFrameSize: state.targetFrameSize
          };
          
          // RESTORE DERIVED STATE
          let newActiveSheet = state.activeSheet;
          let newLoadedImg = state.loadedImgElement;
          
          if (next.activeSheetId) {
              const found = next.sheets.find(s => s.id === next.activeSheetId);
              if (found) {
                  if (state.activeSheetId !== next.activeSheetId || found.data !== state.activeSheet?.data) {
                       newActiveSheet = found;
                       const img = new Image();
                       img.src = found.data;
                       newLoadedImg = img;
                  } else {
                       newActiveSheet = found;
                  }
              }
          }

          return {
              past: [...state.past, currentSnapshot],
              future: newFuture,
              sequences: next.sequences,
              sheets: next.sheets,
              activeSheetId: next.activeSheetId,
              activeSequenceId: next.activeSequenceId,
              targetFrameSize: next.targetFrameSize,
              
              activeSheet: newActiveSheet,
              loadedImgElement: newLoadedImg
          };
      });
  },
});
