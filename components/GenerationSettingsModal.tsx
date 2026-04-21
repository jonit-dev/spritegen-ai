
import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Sliders, Grid, Box, Eye, FileCode } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

export const GenerationSettingsModal: React.FC = () => {
    const { 
        isGenSettingsOpen, setGenSettingsOpen,
        generationSpecs, setGenerationSpecs
    } = useUIStore();

    if (!isGenSettingsOpen) return null;

    return (
        <Modal
            isOpen={isGenSettingsOpen}
            onClose={() => setGenSettingsOpen(false)}
            title={<><Sliders size={16} className="text-[#5b6ee1]" /> Generator Specs</>}
            className="max-w-md"
            footer={
                <Button variant="primary" onClick={() => setGenSettingsOpen(false)}>
                    Done
                </Button>
            }
        >
            <div className="p-5 space-y-6">
                
                {/* Perspective */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#b86f3d]">
                        <Eye size={14} />
                        <span className="text-xs font-bold uppercase tracking-widest">Perspective</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {['side', 'top-down', 'isometric'].map((p) => (
                            <button
                                key={p}
                                onClick={() => setGenerationSpecs({ perspective: p as any })}
                                className={`
                                    py-2 px-1 border text-[10px] uppercase font-bold transition-colors
                                    ${generationSpecs.perspective === p 
                                        ? 'bg-[#b86f3d] text-white border-black' 
                                        : 'bg-black border-[#404040] text-gray-500 hover:border-gray-300'}
                                `}
                            >
                                {p}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="border-t border-[#404040]"></div>

                {/* Grid / Layout */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#5b6ee1]">
                        <Grid size={14} />
                        <span className="text-xs font-bold uppercase tracking-widest">Layout Structure</span>
                    </div>
                    
                    <div className="flex gap-4">
                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Directions (Rows)</label>
                            <select 
                                value={generationSpecs.directions}
                                onChange={(e) => setGenerationSpecs({ directions: e.target.value as any })}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1.5 text-xs font-mono outline-none focus:border-[#5b6ee1]"
                            >
                                <option value="1">Single Direction (1 Row)</option>
                                <option value="4">4-Way (4 Rows)</option>
                                <option value="8">8-Way (8 Rows)</option>
                            </select>
                        </div>
                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Frames (Cols)</label>
                            <input 
                                type="number" 
                                min="1" max="16"
                                value={generationSpecs.framesPerDirection}
                                onChange={(e) => setGenerationSpecs({ framesPerDirection: parseInt(e.target.value) || 4 })}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1.5 text-xs font-mono outline-none focus:border-[#5b6ee1]"
                            />
                        </div>
                    </div>
                </div>

                <div className="border-t border-[#404040]"></div>

                {/* Dimensions & Style */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-gray-300">
                        <Box size={14} />
                        <span className="text-xs font-bold uppercase tracking-widest">Asset Specs</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Visual Style</label>
                            <select 
                                value={generationSpecs.style}
                                onChange={(e) => setGenerationSpecs({ style: e.target.value as any })}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1.5 text-xs font-mono outline-none"
                            >
                                <option value="16-bit">16-Bit Retro</option>
                                <option value="32-bit">32-Bit Modern</option>
                                <option value="8-bit">8-Bit Minimal</option>
                                <option value="vector">Flat Vector</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[9px] text-gray-500 font-bold uppercase">Approx Size</label>
                            <select 
                                value={generationSpecs.targetSize}
                                onChange={(e) => setGenerationSpecs({ targetSize: e.target.value as any })}
                                className="w-full bg-black border border-[#404040] text-white px-2 py-1.5 text-xs font-mono outline-none"
                            >
                                <option value="16px">Tiny (16px)</option>
                                <option value="32px">Standard (32px)</option>
                                <option value="64px">Large (64px)</option>
                                <option value="128px">X-Large (128px)</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="border-t border-[#404040]"></div>

                {/* Custom Parameters */}
                <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[#00ffff]">
                        <FileCode size={14} />
                        <span className="text-xs font-bold uppercase tracking-widest">Additional Parameters</span>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[9px] text-gray-500 font-bold uppercase">Custom Context (Injected directly into prompt)</label>
                        <textarea 
                            value={generationSpecs.customContext}
                            onChange={(e) => setGenerationSpecs({ customContext: e.target.value })}
                            placeholder="e.g. Use thick black outlines, GameBoy Color palette only, No dithering..."
                            className="w-full bg-black border border-[#404040] text-white px-3 py-2 text-xs font-mono outline-none focus:border-[#00ffff] min-h-[80px]"
                        />
                    </div>
                </div>

                {/* Preview Summary */}
                <div className="p-2 bg-[#202020] border border-[#404040] text-[10px] text-gray-500 font-mono">
                    REQ: {generationSpecs.perspective} view, {generationSpecs.directions} rows x {generationSpecs.framesPerDirection} cols. 
                    Target: {generationSpecs.targetSize} {generationSpecs.style}.
                </div>
            </div>
        </Modal>
    );
};
