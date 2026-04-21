
import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Settings, Zap, Move, Grid3X3 } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

export const SettingsModal: React.FC = () => {
    const { 
        isSettingsOpen, setSettingsOpen,
        disableAnimations, setDisableAnimations,
        defaultAutoCenter, setDefaultAutoCenter,
        gridColor, gridOpacity, gridLineWidth, setGridSettings
    } = useUIStore();

    if (!isSettingsOpen) return null;

    return (
        <Modal
            isOpen={isSettingsOpen}
            onClose={() => setSettingsOpen(false)}
            title={<><Settings size={16} className="text-[#5b6ee1]" /> Settings</>}
            className="max-w-md"
            footer={
                <Button variant="primary" onClick={() => setSettingsOpen(false)}>
                    Close
                </Button>
            }
        >
            <div className="p-5 space-y-6">
                {/* Grid Settings */}
                <div className="space-y-3">
                     <div className="flex items-center gap-2 text-gray-300">
                        <Grid3X3 size={14} />
                        <span className="text-xs font-bold uppercase tracking-widest">Grid Appearance</span>
                     </div>
                     
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Color</label>
                            <div className="flex gap-2 h-7">
                                <div className="relative w-8 bg-black border border-[#404040]">
                                    <div className="absolute inset-0.5" style={{ backgroundColor: gridColor }}></div>
                                    <input 
                                        type="color" 
                                        value={gridColor} 
                                        onChange={(e) => setGridSettings({ color: e.target.value })}
                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                    />
                                </div>
                                <input 
                                    type="text" 
                                    value={gridColor}
                                    onChange={(e) => setGridSettings({ color: e.target.value })}
                                    className="flex-1 bg-black border border-[#404040] text-white px-2 text-[10px] font-mono outline-none"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Width ({gridLineWidth}px)</label>
                             <input 
                                type="range" 
                                min="0.5" 
                                max="5" 
                                step="0.5"
                                value={gridLineWidth}
                                onChange={(e) => setGridSettings({ width: parseFloat(e.target.value) })}
                                className="w-full h-1 bg-black appearance-none cursor-pointer mt-3"
                             />
                        </div>
                     </div>

                     <div className="space-y-1">
                        <label className="text-[9px] text-gray-500 font-bold uppercase">Opacity ({Math.round(gridOpacity * 100)}%)</label>
                        <input 
                            type="range" 
                            min="0.1" 
                            max="1" 
                            step="0.05"
                            value={gridOpacity}
                            onChange={(e) => setGridSettings({ opacity: parseFloat(e.target.value) })}
                            className="w-full h-1 bg-black appearance-none cursor-pointer"
                        />
                     </div>
                </div>

                <div className="border-t border-[#404040]"></div>

                {/* Performance */}
                <div className="flex items-center justify-between">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2 text-[#b86f3d]">
                            <Zap size={14} />
                            <span className="text-xs font-bold uppercase tracking-widest">Performance Mode</span>
                        </div>
                        <p className="text-[10px] text-gray-500">
                            Disable animated selection outlines ("Marching Ants") to save CPU.
                        </p>
                     </div>
                     <input 
                        type="checkbox" 
                        checked={disableAnimations}
                        onChange={(e) => setDisableAnimations(e.target.checked)}
                        className="w-5 h-5 accent-[#b86f3d] cursor-pointer"
                     />
                </div>

                <div className="border-t border-[#404040]"></div>

                {/* Defaults */}
                <div className="flex items-center justify-between">
                     <div className="space-y-1">
                        <div className="flex items-center gap-2 text-gray-300">
                            <Move size={14} />
                            <span className="text-xs font-bold uppercase tracking-widest">Default Auto-Center</span>
                        </div>
                        <p className="text-[10px] text-gray-500">
                            Automatically center content when slicing new frames.
                        </p>
                     </div>
                     <input 
                        type="checkbox" 
                        checked={defaultAutoCenter}
                        onChange={(e) => setDefaultAutoCenter(e.target.checked)}
                        className="w-5 h-5 accent-gray-500 cursor-pointer"
                     />
                </div>
            </div>
        </Modal>
    );
};
