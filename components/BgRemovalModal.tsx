
import React, { useState, useEffect, useRef } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Eraser, Sparkles, Check, X, Pipette, ArrowRight } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useProjectStore } from '../store/useProjectStore';
import { removeBackgroundColor, removeBackgroundAI, hexToRgb, rgbToHex } from '../services/imageProcessor';

export const BgRemovalModal: React.FC = () => {
    const { 
        bgRemovalTarget, 
        isBgRemovalModalOpen, 
        setBgRemovalModalOpen, 
        setBgRemovalTarget 
    } = useUIStore();
    
    const { updateFrame, transparencyColor: globalColor, tolerance: globalTol } = useProjectStore();

    const [mode, setMode] = useState<'manual' | 'ai'>('manual');
    const [processedData, setProcessedData] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Local Manual Settings
    const [localColor, setLocalColor] = useState(globalColor);
    const [localTolerance, setLocalTolerance] = useState(globalTol);
    
    // Picking Mode
    const [isPicking, setIsPicking] = useState(false);
    const imageContainerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    // Reset on open
    useEffect(() => {
        if (isBgRemovalModalOpen) {
            setMode('manual');
            setProcessedData(null);
            setLocalColor(globalColor);
            setLocalTolerance(globalTol);
            setIsLoading(false);
            setIsPicking(false);
            canvasRef.current = null;
        }
    }, [isBgRemovalModalOpen, globalColor, globalTol]);

    // Cache Image to Canvas for Picking
    useEffect(() => {
        if (bgRemovalTarget && isBgRemovalModalOpen) {
            const img = new Image();
            img.onload = () => {
                const cvs = document.createElement('canvas');
                cvs.width = img.naturalWidth;
                cvs.height = img.naturalHeight;
                const ctx = cvs.getContext('2d', { willReadFrequently: true });
                ctx?.drawImage(img, 0, 0);
                canvasRef.current = cvs;
            };
            img.src = bgRemovalTarget.data;
        }
    }, [bgRemovalTarget, isBgRemovalModalOpen]);

    // Auto-preview manual changes
    useEffect(() => {
        if (!bgRemovalTarget || mode !== 'manual') return;

        const timer = setTimeout(async () => {
            const rgb = hexToRgb(localColor);
            if (!rgb) return;

            const img = new Image();
            img.onload = () => {
                const result = removeBackgroundColor(img, rgb, localTolerance);
                setProcessedData(result);
            };
            img.src = bgRemovalTarget.data;
        }, 100); // Debounce

        return () => clearTimeout(timer);
    }, [localColor, localTolerance, bgRemovalTarget, mode]);


    const handleClose = () => {
        setBgRemovalModalOpen(false);
        setBgRemovalTarget(null);
    };

    const handleAIProcess = async () => {
        if (!bgRemovalTarget) return;
        setIsLoading(true);
        try {
            const result = await removeBackgroundAI(bgRemovalTarget.data);
            setProcessedData(result);
        } catch (e) {
            console.error(e);
            alert("AI Background Removal failed.");
        } finally {
            setIsLoading(false);
        }
    };

    const togglePicking = () => {
        setIsPicking(!isPicking);
    };

    const getPixelColorFromEvent = (e: React.MouseEvent) => {
        if (!imageContainerRef.current || !canvasRef.current) return null;
        
        const rect = imageContainerRef.current.getBoundingClientRect();
        const imgW = canvasRef.current.width;
        const imgH = canvasRef.current.height;
        const containerW = rect.width;
        const containerH = rect.height;

        const imgRatio = imgW / imgH;
        const containerRatio = containerW / containerH;

        let renderW, renderH, offsetX, offsetY;

        if (imgRatio > containerRatio) {
            renderW = containerW;
            renderH = containerW / imgRatio;
            offsetX = 0;
            offsetY = (containerH - renderH) / 2;
        } else {
            renderH = containerH;
            renderW = containerH * imgRatio;
            offsetX = (containerW - renderW) / 2;
            offsetY = 0;
        }

        const relativeX = e.clientX - rect.left - offsetX;
        const relativeY = e.clientY - rect.top - offsetY;

        if (relativeX >= 0 && relativeX <= renderW && relativeY >= 0 && relativeY <= renderH) {
            const actualX = Math.floor((relativeX / renderW) * imgW);
            const actualY = Math.floor((relativeY / renderH) * imgH);
            
            const ctx = canvasRef.current.getContext('2d');
            if(!ctx) return null;
            
            // Bounds check
            if (actualX >= 0 && actualX < imgW && actualY >= 0 && actualY < imgH) {
                const p = ctx.getImageData(actualX, actualY, 1, 1).data;
                return rgbToHex(p[0], p[1], p[2]);
            }
        }
        return null;
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isPicking) return;
        const color = getPixelColorFromEvent(e);
        if (color) {
            setLocalColor(color);
        }
    };

    const handleImageMouseDown = (e: React.MouseEvent) => {
        if (!isPicking) return;
        
        const color = getPixelColorFromEvent(e);
        if (color) {
            setLocalColor(color);
        }
        setIsPicking(false);
    };

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        if (isPicking) setIsPicking(false);
    };

    const handleApply = () => {
        if (bgRemovalTarget && processedData) {
            updateFrame(bgRemovalTarget.id, bgRemovalTarget.index, processedData);
        }
        handleClose();
    };

    if (!isBgRemovalModalOpen || !bgRemovalTarget) return null;

    return (
        <Modal
            isOpen={isBgRemovalModalOpen}
            onClose={handleClose}
            title={<><Eraser size={16} className="text-[#5b6ee1]" /> Background Removal</>}
            className="max-w-2xl"
            footer={
                <>
                    <Button variant="secondary" onClick={handleClose}>Cancel</Button>
                    <Button 
                        variant="primary" 
                        onClick={handleApply} 
                        disabled={!processedData || isLoading}
                        className="bg-green-600 hover:bg-green-500"
                    >
                        <Check size={14} /> Apply
                    </Button>
                </>
            }
        >
            <div className="p-4 space-y-4">
                {/* Mode Switch */}
                <div className="flex p-0.5 bg-black border border-[#404040]">
                    <button 
                        onClick={() => setMode('manual')} 
                        className={`flex-1 py-2 text-xs font-bold uppercase transition-colors ${mode === 'manual' ? 'bg-[#5b6ee1] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        Manual Color
                    </button>
                    <div className="w-[1px] bg-[#404040]"></div>
                    <button 
                        onClick={() => setMode('ai')} 
                        className={`flex-1 py-2 text-xs font-bold uppercase transition-colors ${mode === 'ai' ? 'bg-[#5b6ee1] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        AI Auto (Imgly)
                    </button>
                </div>

                {/* Controls */}
                <div className="bg-[#202020] border border-[#404040] p-3">
                    {mode === 'manual' ? (
                        <div className="space-y-3 animate-in fade-in">
                            <div className="flex gap-2">
                                <div className="flex-1 flex gap-1 h-8">
                                    <div className="relative flex-1 bg-black border border-[#404040] flex items-center px-2 group">
                                        <div className="w-4 h-4 border border-white/20 shrink-0 mr-2" style={{ backgroundColor: localColor }}></div>
                                        <input type="text" value={localColor.toUpperCase()} onChange={(e) => setLocalColor(e.target.value)} className="bg-transparent text-xs font-mono w-full outline-none uppercase text-white" />
                                        <input type="color" className="absolute inset-0 opacity-0 cursor-pointer" value={localColor} onChange={(e) => setLocalColor(e.target.value)} />
                                    </div>
                                    <Button 
                                        variant={isPicking ? 'primary' : 'secondary'} 
                                        className={`w-8 h-8 !p-0 flex items-center justify-center ${isPicking ? 'animate-pulse' : ''}`}
                                        onClick={togglePicking} 
                                        title={isPicking ? "Click on Image to Pick Color" : "Pick Color"}
                                    >
                                        <Pipette size={14}/>
                                    </Button>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 font-bold w-16">TOL: {localTolerance}%</span>
                                <input type="range" min="1" max="100" value={localTolerance} onChange={(e) => setLocalTolerance(Number(e.target.value))} className="flex-1 h-1 bg-black rounded-lg appearance-none cursor-pointer" />
                            </div>
                            {isPicking && (
                                <div className="text-[10px] text-[#5b6ee1] text-center bg-[#5b6ee1]/10 p-1 border border-[#5b6ee1] animate-in fade-in">
                                    Click any pixel in the "Original" image below to select it. Right-click to cancel.
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-2 animate-in fade-in">
                            <p className="text-[10px] text-gray-400 mb-3 text-center">
                                Uses AI to detect and remove the background subject. <br/>
                                Works best on complex backgrounds where color keying fails.
                            </p>
                            <Button 
                                variant="primary" 
                                onClick={handleAIProcess} 
                                loading={isLoading}
                                icon={<Sparkles size={14} />}
                                className="w-full justify-center"
                            >
                                {isLoading ? 'Processing...' : 'Run AI Removal'}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Preview */}
                <div className="flex gap-4">
                     <div className="flex-1 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-gray-500">Original</span>
                        <div 
                            ref={imageContainerRef}
                            onMouseDown={handleImageMouseDown}
                            onMouseMove={handleMouseMove}
                            onContextMenu={handleContextMenu}
                            className={`bg-[#202020] border border-[#404040] checkerboard p-4 flex items-center justify-center h-[180px] relative transition-colors ${isPicking ? 'cursor-crosshair border-[#5b6ee1] hover:bg-[#5b6ee1]/5' : ''}`}
                        >
                             <img src={bgRemovalTarget.data} className="pixelated w-full h-full object-contain pointer-events-none" alt="Original" />
                        </div>
                     </div>

                     <div className="flex items-center justify-center text-gray-600 pt-4">
                        <ArrowRight size={20} />
                     </div>

                     <div className="flex-1 space-y-1">
                        <span className="text-[10px] font-bold uppercase text-[#5b6ee1]">Result</span>
                        <div className="bg-[#202020] border border-[#5b6ee1] checkerboard p-4 flex items-center justify-center h-[180px] relative">
                             {isLoading ? (
                                 <div className="text-[#5b6ee1] animate-pulse text-xs font-bold uppercase">Processing...</div>
                             ) : processedData ? (
                                 <img src={processedData} className="pixelated w-full h-full object-contain" alt="Processed" />
                             ) : (
                                 <div className="text-gray-600 text-[10px]">Preview</div>
                             )}
                        </div>
                     </div>
                </div>
            </div>
        </Modal>
    );
};
