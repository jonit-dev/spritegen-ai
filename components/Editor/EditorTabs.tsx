
import React from 'react';
import { X, Image as ImageIcon, Pencil, FileImage } from 'lucide-react';
import { useProjectStore } from '../../store/useProjectStore';

export const EditorTabs: React.FC = () => {
    const { sheets, activeSheetId, selectSheet, editingFrame, exitFrameEdit } = useProjectStore();

    // Handle switching to a sheet (which closes frame edit)
    const handleSelectSheet = (id: string) => {
        if (editingFrame) {
            exitFrameEdit();
        }
        selectSheet(id);
    };

    const handleCloseFrameEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        exitFrameEdit();
    };

    return (
        <div className="flex items-end bg-[#202020] border-b-2 border-black px-2 pt-2 gap-1 overflow-x-auto custom-scrollbar shrink-0 select-none">
            {/* Sheet Tabs */}
            {sheets.map(sheet => {
                const isActive = activeSheetId === sheet.id && !editingFrame;
                return (
                    <div
                        key={sheet.id}
                        onClick={() => handleSelectSheet(sheet.id)}
                        className={`
                            group relative flex items-center gap-2 px-3 py-1.5 border-t-2 border-x-2 rounded-t-sm cursor-pointer min-w-[100px] max-w-[160px]
                            ${isActive 
                                ? 'bg-[#383838] border-black text-white z-10 pb-2 -mb-[2px]' 
                                : 'bg-[#2a2a2b] border-[#1a1a1a] text-gray-500 hover:bg-[#333] hover:text-gray-300'
                            }
                        `}
                    >
                        <FileImage size={12} className={isActive ? 'text-[#5b6ee1]' : 'opacity-50'} />
                        <span className="text-xs font-bold truncate flex-1">{sheet.name}</span>
                    </div>
                );
            })}

            {/* Dynamic Frame Edit Tab */}
            {editingFrame && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-[#383838] border-t-2 border-x-2 border-black border-b-[#383838] text-white z-10 pb-2 -mb-[2px] rounded-t-sm min-w-[120px]">
                    <Pencil size={12} className="text-[#b86f3d] animate-pulse" />
                    <span className="text-xs font-bold truncate text-[#b86f3d]">
                        Frame {editingFrame.frameIndex + 1}
                    </span>
                    <button 
                        onClick={handleCloseFrameEdit}
                        className="ml-2 p-0.5 hover:bg-black/20 rounded text-gray-400 hover:text-white"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}
        </div>
    );
};
