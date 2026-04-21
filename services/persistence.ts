
import { get, set } from 'idb-keyval';
import { ProjectStore } from '../store/types';
import { ProjectFile, serializeProject, validateProjectFile } from './projectSerializer';

const DB_KEY = 'spritegen_autosave_v1';
const AUTOSAVE_DELAY = 2000; // 2 seconds debounce

let saveTimeout: number | null = null;

export const loadFromStorage = async (): Promise<any | null> => {
    try {
        const data = await get(DB_KEY);
        if (data && validateProjectFile(data)) {
            console.log("Persistence: Project rehydrated from IndexedDB");
            return data;
        }
        return null;
    } catch (e) {
        console.error("Persistence: Failed to load", e);
        return null;
    }
};

export const scheduleAutoSave = (state: ProjectStore) => {
    if (saveTimeout) {
        clearTimeout(saveTimeout);
    }

    saveTimeout = window.setTimeout(async () => {
        try {
            // Create a lightweight object to save, don't save ephemeral UI state
            const data: ProjectFile = {
                version: "1.0.0",
                timestamp: Date.now(),
                sheets: state.sheets,
                sequences: state.sequences,
                activeSheetId: state.activeSheetId,
                activeSequenceId: state.activeSequenceId,
                targetFrameSize: state.targetFrameSize,
                transparencyColor: state.transparencyColor,
                tolerance: state.tolerance
            };
            
            await set(DB_KEY, data);
            console.debug("Persistence: Autosaved");
        } catch (e) {
            console.error("Persistence: Autosave failed", e);
        }
    }, AUTOSAVE_DELAY);
};
