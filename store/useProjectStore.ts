
import { create } from 'zustand';
import { ProjectStore, GlobalSlice } from './types';
import { createCanvasSlice } from './slices/canvasSlice';
import { createSequenceSlice } from './slices/sequenceSlice';
import { createHistorySlice } from './slices/historySlice';
import { loadFromStorage, scheduleAutoSave } from '../services/persistence';

export const useProjectStore = create<ProjectStore>((...a) => {
    const [set, get, api] = a;
    
    const canvasSlice = createCanvasSlice(...a);
    const sequenceSlice = createSequenceSlice(...a);
    const historySlice = createHistorySlice(...a);

    const globalSlice: GlobalSlice = {
        hydrated: false,
        loadProject: (data: any) => {
            set({
                sheets: data.sheets || [],
                sequences: data.sequences || [],
                activeSheetId: data.activeSheetId || null,
                activeSequenceId: data.activeSequenceId || "",
                targetFrameSize: data.targetFrameSize || null,
                transparencyColor: data.transparencyColor || "#000000",
                tolerance: data.tolerance || 10,
                past: [],
                future: []
            });

            // Re-initialize active sheet logic
            if (data.activeSheetId) {
                get().selectSheet(data.activeSheetId);
            } else if (data.sheets && data.sheets.length > 0) {
                get().selectSheet(data.sheets[0].id);
            }
        },
        initPersistence: async () => {
            const data = await loadFromStorage();
            if (data) {
                get().loadProject(data);
            }
            set({ hydrated: true });
            
            // Setup Autosave Subscription
            api.subscribe((state) => {
                scheduleAutoSave(state);
            });
        }
    };

    return {
        ...canvasSlice,
        ...sequenceSlice,
        ...historySlice,
        ...globalSlice
    };
});
