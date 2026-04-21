
import React, { useState } from 'react';
import { Eraser, Pipette, RotateCcw, Sparkles } from 'lucide-react';
import { Button } from '../Button';
import { CollapsibleSection } from './CollapsibleSection';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';
import { getPixelColor, rgbToHex } from '../../services/imageProcessor';

export const CleanupPanel: React.FC = () => {
  const { 
      transparencyColor, setTransparencyColor, 
      tolerance, setTolerance,
      processBackgroundRemoval, 
      loadedImgElement,
      activeSheet
  } = useProjectStore();
  
  const { isRemovingBg, setRemovingBg, setActiveTool, setColorPickerTarget, colorPickerTarget, activeTool } = useUIStore();
  const [bgMode, setBgMode] = useState<'manual' | 'ai'>('manual');

  if (!activeSheet) return null;

  const handlePickTransparency = () => {
      setActiveTool('eyedropper');
      setColorPickerTarget('transparency');
  };

  const handleRemoveBackground = () => {
      processBackgroundRemoval(false);
  };

  const handleRemoveBackgroundAI = async () => {
      setRemovingBg(true);
      try {
          await processBackgroundRemoval(true);
      } catch (e) {
          alert("AI Background Removal Failed");
      } finally {
          setRemovingBg(false);
      }
  };
  
  const isPicking = activeTool === 'eyedropper' && colorPickerTarget === 'transparency';

  return (
    <CollapsibleSection title="Prep & Cleanup" icon={<Eraser size={12}/>}>
        <div className="flex items-center justify-between mb-2">
            <span className="text-[8px] text-gray-500 uppercase">Mode</span>
            <div className="flex gap-1">
                 <button 
                    onClick={() => setBgMode('manual')}
                    className={`text-[8px] px-1.5 py-0.5 border ${bgMode === 'manual' ? 'bg-[#5b6ee1] text-white border-black' : 'bg-transparent text-gray-500 border-transparent hover:text-gray-300'}`}
                 >
                    MANUAL
                 </button>
                 <button 
                    onClick={() => setBgMode('ai')}
                    className={`text-[8px] px-1.5 py-0.5 border ${bgMode === 'ai' ? 'bg-[#5b6ee1] text-white border-black' : 'bg-transparent text-gray-500 border-transparent hover:text-gray-300'}`}
                 >
                    AI AUTO
                 </button>
            </div>
        </div>
        
        {bgMode === 'manual' ? (
            <>
                <div className="flex gap-2 mb-2">
                    <div className="flex-1 flex gap-1 h-7">
                        <div className="relative flex-1 bg-black border border-[#404040] flex items-center px-1 group">
                            <div className="w-3 h-3 border border-white/20 shrink-0 mr-2" style={{ backgroundColor: transparencyColor }}></div>
                            <input type="text" value={transparencyColor.toUpperCase()} onChange={(e) => setTransparencyColor(e.target.value)} className="bg-transparent text-[9px] font-mono w-full outline-none uppercase text-white" />
                            <input type="color" className="absolute inset-0 opacity-0 cursor-pointer" value={transparencyColor} onChange={(e) => setTransparencyColor(e.target.value)} />
                        </div>
                        <Button 
                            variant={isPicking ? 'primary' : 'secondary'} 
                            className={`w-7 h-7 !p-0 flex items-center justify-center ${isPicking ? 'animate-pulse' : ''}`} 
                            onClick={handlePickTransparency} 
                            title="Pick Transparency Color from Canvas"
                        >
                            <Pipette size={12}/>
                        </Button>
                    </div>
                </div>
                
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[9px] text-gray-500 font-bold w-8">TOL: {tolerance}%</span>
                    <input type="range" min="1" max="100" value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="flex-1 h-1 bg-black rounded-lg appearance-none cursor-pointer" />
                </div>

                <div className="flex gap-2">
                        <Button variant="secondary" onClick={handleRemoveBackground} className="flex-1 h-7 text-[10px] whitespace-nowrap" icon={<Eraser size={12} />}>Remove Color</Button>
                </div>
            </>
        ) : (
            <div className="space-y-2">
                 <p className="text-[9px] text-gray-400">
                    Uses Imgly AI to remove background from the <strong>entire sheet</strong>.
                 </p>
                <div className="flex gap-2">
                    <Button 
                        variant="secondary" 
                        onClick={handleRemoveBackgroundAI} 
                        className="flex-1 h-7 text-[10px] whitespace-nowrap" 
                        icon={<Sparkles size={12} />}
                        loading={isRemovingBg}
                    >
                        {isRemovingBg ? 'Processing...' : 'Run AI Removal'}
                    </Button>
                </div>
            </div>
        )}
    </CollapsibleSection>
  );
};
