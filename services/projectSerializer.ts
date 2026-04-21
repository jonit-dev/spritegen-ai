
import { ProjectStore } from "../store/types";
import { SpriteSheet, AnimationSequence } from "../types";

export interface ProjectFile {
  version: string;
  timestamp: number;
  sheets: SpriteSheet[];
  sequences: AnimationSequence[];
  activeSheetId: string | null;
  activeSequenceId: string;
  targetFrameSize: { width: number; height: number } | null;
  transparencyColor: string;
  tolerance: number;
}

const CURRENT_VERSION = "1.0.0";

export const serializeProject = (state: ProjectStore): string => {
  const projectData: ProjectFile = {
    version: CURRENT_VERSION,
    timestamp: Date.now(),
    sheets: state.sheets,
    sequences: state.sequences,
    activeSheetId: state.activeSheetId,
    activeSequenceId: state.activeSequenceId,
    targetFrameSize: state.targetFrameSize,
    transparencyColor: state.transparencyColor,
    tolerance: state.tolerance,
  };

  return JSON.stringify(projectData, null, 2);
};

export const downloadProjectFile = (jsonString: string, filename: string = "sprite_project.sgen") => {
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const validateProjectFile = (data: any): data is ProjectFile => {
  // Basic schema validation
  if (typeof data !== 'object' || !data) return false;
  if (!Array.isArray(data.sheets)) return false;
  if (!Array.isArray(data.sequences)) return false;
  // Allow older versions to pass through specific checks if needed, but ensure structure exists
  return true;
};
