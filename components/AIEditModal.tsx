
import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Sparkles, ArrowRight, Check, X, RotateCw } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useProjectStore } from '../store/useProjectStore';
import { refineSpriteSheet } from '../services/geminiService';
import { sliceStrip, removeBackgroundColor, hexToRgb } from '../services/imageProcessor';

export const AIEditModal: React.FC = () => {
    const { aiEditTarget, isAIEditModalOpen, setAIEditModalOpen, setAIEditTarget } = useUIStore();
    const { updateFrame, updateActiveSequenceFrames, sequences, transparencyColor, tolerance } = useProjectStore();
    
    const [prompt, setPrompt] = useState('');
    const [generatedData, setGeneratedData] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    
    // Cleanup on close
    const handleClose = () => {
        setAIEditModalOpen(false);
        setGeneratedData(null);
        setPrompt('');
        setAIEditTarget(null);
    };

    // Generate Logic
    const handleGenerate = async () => {
        if (!aiEditTarget || !prompt) return;
        setIsLoading(true);
        setGeneratedData(null);
        
        const fullPrompt = `${prompt}. Preserve everything else of the original sprite.`;

        try {
            const result = await refineSpriteSheet(aiEditTarget.data, fullPrompt);
            setGeneratedData(result);
        } catch (e) {
            console.error(e);
            alert("Generation failed.");
        } finally {
            setIsLoading(false);
        }
    };

    // Apply Changes
    const handleApply = async () => {
        if (!aiEditTarget || !generatedData) return;

        // Verify sequence still exists (Fix for "Wrong Action" bug potential)
        if (aiEditTarget.type === 'sequence' || aiEditTarget.type === 'frame') {
             const currentSeqs = useProjectStore.getState().sequences;
             const seqExists = currentSeqs.some(s => s.id === aiEditTarget.id);
             if (!seqExists) {
                 alert("The sequence you are editing no longer exists.");
                 handleClose();
                 return;
             }
        }

        // 1. Apply Background Removal Filter automatically
        let processedData = generatedData;
        const rgb = hexToRgb(transparencyColor);
        
        if (rgb) {
             try {
                const img = new Image();
                await new Promise((resolve, reject) => { 
                    img.onload = resolve; 
                    img.onerror = reject; 
                    img.src = generatedData; 
                });
                // Use the existing project tolerance
                processedData = removeBackgroundColor(img, rgb, tolerance);
             } catch (e) {
                 console.error("Failed to apply BG removal to AI result", e);
             }
        }

        // 2. Save processed data
        if (aiEditTarget.type === 'frame' && aiEditTarget.index !== undefined) {
            updateFrame(aiEditTarget.id, aiEditTarget.index, processedData);
        } 
        else if (aiEditTarget.type === 'sequence') {
            const seq = sequences.find(s => s.id === aiEditTarget.id);
            if (seq) {
                try {
                    const newFramesData = await sliceStrip(processedData, seq.frames.length);
                    const newFrames = seq.frames.map((f, i) => ({
                        ...f,
                        data: newFramesData[i] || f.data 
                    }));
                    updateActiveSequenceFrames(newFrames);
                } catch (e) {
                    console.error(e);
                    alert("Failed to slice sequence strip.");
                    return;
                }
            }
        }

        handleClose();
    };

    if (!isAIEditModalOpen || !aiEditTarget) return null;

    const isSequence = aiEditTarget.type === 'sequence';

    return (
        <Modal
            isOpen={isAIEditModalOpen}
            onClose={handleClose}
            title={<><Sparkles size={16} className="text-[#5b6ee1]" /> AI Edit {isSequence ? 'Sequence' : 'Frame'}</>}
            className="max-w-2xl"
            footer={
                <>
                    {generatedData ? (
                         <>
                            <Button variant="secondary" onClick={() => setGeneratedData(null)}>
                                <RotateCw size={14} /> Try Again
                            </Button>
                             <Button variant="danger" onClick={handleClose}>
                                <X size={14} /> Discard
                            </Button>
                            <Button variant="primary" onClick={handleApply} className="bg-green-600 hover:bg-green-500">
                                <Check size={14} /> Apply Changes
                            </Button>
                         </>
                    ) : (
                        <>
                            <Button variant="secondary" onClick={handleClose}>Cancel</Button>
                            <Button variant="primary" onClick={handleGenerate} loading={isLoading} disabled={!prompt.trim()}>
                                <Sparkles size={14} /> Generate
                            </Button>
                        </>
                    )}
                </>
            }
        >
            <div className="p-4 space-y-4">
                {/* Input Section */}
                {!generatedData && (
                    <div className="space-y-2">
                         <label className="text-xs font-bold uppercase text-gray-400">Instruction</label>
                         <div className="relative">
                            <input 
                                type="text" 
                                autoFocus
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="e.g. Make the armor red, Add a helmet, Add fire effect..."
                                className="w-full bg-black border border-[#404040] text-white p-3 text-sm font-pixel focus:border-[#5b6ee1] outline-none"
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                            />
                         </div>
                         <p className="text-[10px] text-gray-500">Note: Changes will only affect the selected area. We automatically tell the AI to preserve other details.</p>
                    </div>
                )}

                {/* Comparison View */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-gray-500">
                        <span>Original</span>
                        {generatedData && <span>AI Result</span>}
                    </div>
                    
                    <div className={`flex items-stretch gap-4 ${isSequence ? 'flex-col' : 'flex-row'}`}>
                        {/* Original */}
                        <div className="flex-1 bg-[#202020] border border-[#404040] checkerboard p-4 flex items-center justify-center h-[200px]">
                            <img src={aiEditTarget.data} className="pixelated w-full h-full object-contain drop-shadow-md" alt="Original" />
                        </div>

                        {generatedData && (
                            <>
                                <div className="flex items-center justify-center text-gray-600 px-2">
                                    <ArrowRight size={24} className={isSequence ? 'rotate-90' : ''} />
                                </div>

                                {/* Generated */}
                                <div className="flex-1 bg-[#202020] border-2 border-[#5b6ee1] checkerboard p-4 flex items-center justify-center h-[200px] relative">
                                     <div className="absolute top-0 right-0 bg-[#5b6ee1] text-white text-[9px] px-2 py-0.5 font-bold z-10">NEW</div>
                                     <img src={generatedData} className="pixelated w-full h-full object-contain drop-shadow-md" alt="Generated" />
                                </div>
                            </>
                        )}
                    </div>
                </div>
                
                {generatedData && (
                    <div className="bg-[#2a2a2b] border border-[#404040] p-2 text-[10px] text-gray-400 text-center">
                        Please review carefully. Clicking "Apply Changes" will overwrite the {isSequence ? 'sequence frames' : 'current frame'}.
                    </div>
                )}
            </div>
        </Modal>
    );
};
