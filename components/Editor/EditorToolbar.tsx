
import React from 'react';
import { Hand, Pencil, Eraser, PaintBucket, Pipette, Move, BoxSelect, Wand2, Palette } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { EditorToolType } from '../../store/useUIStore';

export const EditorToolbar: React.FC = () => {
    const { activeTool, setActiveTool, editorColor, setEditorColor, brushSize, setBrushSize, setColorPickerTarget } = useUIStore();

    const tools: { id: EditorToolType; icon: React.ReactNode; label: string }[] = [
        { id: 'hand', icon: <Hand size={16} />, label: 'Pan (Space)' },
        { id: 'select', icon: <BoxSelect size={16} />, label: 'Rect Select' },
        { id: 'magicWand', icon: <Wand2 size={16} />, label: 'Magic Wand (W)' },
        { id: 'selectColor', icon: <Palette size={16} />, label: 'Select By Color' },
        { id: 'move', icon: <Move size={16} />, label: 'Move Selection (V)' },
        { id: 'pencil', icon: <Pencil size={16} />, label: 'Pencil (P)' },
        { id: 'eraser', icon: <Eraser size={16} />, label: 'Eraser (E)' },
        { id: 'bucket', icon: <PaintBucket size={16} />, label: 'Fill (G)' },
        { id: 'eyedropper', icon: <Pipette size={16} />, label: 'Pick Color (I)' },
    ];

    const handleToolSelect = (id: EditorToolType) => {
        setActiveTool(id);
        // Always reset to editor target when manually picking a tool
        setColorPickerTarget('editor');
    };

    return (
        <div className="w-12 bg-[#2a2a2b] border-r-2 border-black flex flex-col items-center py-2 gap-2 z-30 shrink-0 relative">
            {/* Tools */}
            <div className="flex flex-col gap-1 w-full px-1">
                {tools.map((tool) => (
                    <button
                        key={tool.id}
                        onClick={() => handleToolSelect(tool.id)}
                        className={`
                            p-2 flex items-center justify-center transition-all relative group rounded-sm
                            ${activeTool === tool.id 
                                ? 'bg-[#5b6ee1] text-white shadow-[inset_2px_2px_0_rgba(0,0,0,0.2)]' 
                                : 'text-gray-400 hover:bg-white/10 hover:text-gray-200'
                            }
                        `}
                        title={tool.label}
                    >
                        {tool.icon}
                        
                        {/* Tooltip Label on Hover */}
                        <span className="absolute left-full ml-2 bg-black border border-[#404040] text-white text-[9px] px-2 py-1 uppercase font-bold whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-50 shadow-lg">
                            {tool.label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Properties Popup (Only shows when relevant tool active) */}
            {(activeTool === 'pencil' || activeTool === 'eraser' || activeTool === 'bucket') && (
                <div className="absolute left-full top-0 ml-1 bg-[#2a2a2b] border-2 border-black shadow-[4px_4px_0_rgba(0,0,0,0.5)] p-2 flex flex-col gap-3 animate-in fade-in zoom-in-95 z-50">
                    {/* Color */}
                    {activeTool !== 'eraser' && (
                        <div className="flex flex-col gap-1">
                            <label className="text-[8px] font-bold uppercase text-gray-500">Color</label>
                            <div className="flex gap-2">
                                <div className="relative w-8 h-8 border border-white/20 cursor-pointer shadow-inner" style={{ backgroundColor: editorColor }}>
                                    <input 
                                        type="color" 
                                        value={editorColor} 
                                        onChange={(e) => setEditorColor(e.target.value)}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 justify-center">
                                    {['#000000', '#ffffff', '#ff00ff', '#5b6ee1'].map(c => (
                                        <button 
                                            key={c} 
                                            className="w-3 h-3 border border-gray-600 hover:scale-110 transition-transform" 
                                            style={{ backgroundColor: c }}
                                            onClick={() => setEditorColor(c)}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Size */}
                    {(activeTool === 'pencil' || activeTool === 'eraser') && (
                        <div className="flex flex-col gap-1">
                            <label className="text-[8px] font-bold uppercase text-gray-500">Size: {brushSize}px</label>
                            <input 
                                type="range" 
                                min="1" 
                                max="10" 
                                value={brushSize} 
                                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                                className="w-24 h-1 bg-black appearance-none cursor-pointer"
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
