
import React, { useRef } from 'react';
import { Plus, Trash2, FileImage } from 'lucide-react';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';

export const AssetBrowser: React.FC = () => {
    const { sheets, activeSheetId, selectSheet, importSheet, deleteSheet } = useProjectStore();
    const { requestConfirmation } = useUIStore();
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = async (evt) => {
                if (evt.target?.result) {
                    await importSheet(evt.target.result as string, file.name);
                }
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleDelete = (e: React.MouseEvent, sheetId: string) => {
        e.stopPropagation();
        requestConfirmation({
            title: "Delete Sprite Sheet?",
            message: "This will remove the source image. Any frames already sliced and in the timeline will remain, but you won't be able to re-slice from this sheet.",
            variant: 'danger',
            confirmLabel: 'Delete',
            onConfirm: () => deleteSheet(sheetId)
        });
    };

    return (
        <div className="w-64 bg-[#2a2a2b] border-r-2 border-black flex flex-col h-full shadow-xl z-20">
            <div className="p-3 border-b-2 border-black bg-[#202020] flex items-center justify-between">
                 <div className="flex items-center gap-2 text-white">
                    <FileImage size={14} />
                    <span className="text-xs font-bold uppercase tracking-widest">Source Sheets</span>
                 </div>
                 <span className="text-[9px] text-gray-500 font-mono">{sheets.length}</span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                {sheets.map(sheet => (
                    <div 
                        key={sheet.id}
                        onClick={() => selectSheet(sheet.id)}
                        className={`
                            group relative border-2 cursor-pointer transition-all p-2 flex gap-3 items-center
                            ${activeSheetId === sheet.id ? 'bg-[#5b6ee1]/10 border-[#5b6ee1]' : 'bg-[#383838] border-black hover:border-gray-500'}
                        `}
                    >
                        <div className="w-10 h-10 bg-[#202020] border border-[#404040] shrink-0 flex items-center justify-center checkerboard overflow-hidden">
                            <img src={sheet.data} className="pixelated w-full h-full object-contain" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className={`text-[10px] font-bold truncate ${activeSheetId === sheet.id ? 'text-white' : 'text-gray-400'}`}>
                                {sheet.name}
                            </p>
                            <p className="text-[8px] text-gray-600 font-mono">
                                {sheet.width}x{sheet.height}
                            </p>
                        </div>
                        
                        <button 
                            onClick={(e) => handleDelete(e, sheet.id)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-opacity"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                ))}
                
                {sheets.length === 0 && (
                    <div className="p-4 text-center text-gray-600 text-[10px] uppercase border-2 border-dashed border-[#404040]">
                        No Sheets Loaded
                    </div>
                )}

                <input type="file" ref={fileInputRef} className="hidden" onChange={handleUpload} accept="image/*" />
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2 border-2 border-dashed border-[#5b6ee1] text-[#5b6ee1] hover:bg-[#5b6ee1]/10 text-[10px] uppercase font-bold flex items-center justify-center gap-2 transition-colors"
                >
                    <Plus size={12} /> Import Sheet
                </button>
            </div>

            {/* Bottom Info */}
            <div className="p-2 bg-[#202020] border-t-2 border-black text-[8px] text-gray-600 text-center font-mono">
                v2.8 // ZUSTAND // GEMINI
            </div>
        </div>
    );
};
