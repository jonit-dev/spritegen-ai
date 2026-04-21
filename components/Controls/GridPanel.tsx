
import React from 'react';
import { Scan, BrainCircuit, Move, Settings2, Grid3X3, Ruler, Eye, EyeOff } from 'lucide-react';
import { CollapsibleSection } from './CollapsibleSection';
import { GridConfig } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';
import { detectSpriteLayout } from '../../services/geminiService';
import { detectGrid } from '../../services/imageProcessor';

export const GridPanel: React.FC = () => {
  const { activeSheet, updateGridConfig, loadedImgElement, updateActiveSheet } = useProjectStore();
  const { isDetectingAI, setDetectingAI, showGrid, setShowGrid } = useUIStore();

  if (!activeSheet) return null;
  const gridConfig = activeSheet.gridConfig;

  // Smart Switch: Syncs values when switching modes to prevent visual jumping
  const syncAndSwitchMode = (targetMode: 'count' | 'size') => {
    if (gridConfig.mode === targetMode) return;
    
    if (targetMode === 'size' && loadedImgElement) {
         const w = Math.floor((loadedImgElement.naturalWidth - gridConfig.offsetX) / Math.max(1, gridConfig.cols));
         const h = Math.floor((loadedImgElement.naturalHeight - gridConfig.offsetY) / Math.max(1, gridConfig.rows));
         updateGridConfig({ cellWidth: Math.max(1, w), cellHeight: Math.max(1, h), mode: 'size' });
    } else if (targetMode === 'count' && loadedImgElement) {
         const c = Math.floor((loadedImgElement.naturalWidth - gridConfig.offsetX) / Math.max(1, gridConfig.cellWidth));
         const r = Math.floor((loadedImgElement.naturalHeight - gridConfig.offsetY) / Math.max(1, gridConfig.cellHeight));
         updateGridConfig({ cols: Math.max(1, c), rows: Math.max(1, r), mode: 'count' });
    } else {
        updateGridConfig({ mode: targetMode });
    }
  };

  const handleChange = (key: keyof GridConfig, value: number | string | boolean) => {
    let newMode = gridConfig.mode;
    if (key === 'cellWidth' || key === 'cellHeight') newMode = 'size';
    if (key === 'rows' || key === 'cols') newMode = 'count';
    updateGridConfig({ [key]: value, mode: newMode });
  };

  const handleAutoDetect = () => {
      if (!loadedImgElement) return;
      const detected = detectGrid(loadedImgElement);
      if (detected.cols && detected.rows) {
          updateGridConfig(detected);
      } else {
          alert("Could not detect grid visually.");
      }
  };

  const handleAIDetect = async () => {
    if (!activeSheet) return;
    setDetectingAI(true);
    try {
        const layout = await detectSpriteLayout(activeSheet.data);
        updateActiveSheet({
            gridConfig: {
                ...gridConfig,
                mode: 'count',
                rows: layout.rows,
                cols: layout.cols,
                offsetX: 0,
                offsetY: 0
            }
        });
    } catch (e: any) {
        alert(`AI Detection Failed: ${e.message}`);
    } finally {
        setDetectingAI(false);
    }
  };

  return (
    <CollapsibleSection title="Grid Slicing" icon={<Settings2 size={12}/>}>
        <div className="space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-[#404040]">
                <span className="text-[9px] text-gray-400 font-mono uppercase">Overlay</span>
                <button 
                    onClick={() => setShowGrid(!showGrid)}
                    className={`flex items-center gap-1 px-2 py-0.5 text-[9px] border font-bold uppercase rounded-full transition-all ${showGrid ? 'bg-[#5b6ee1]/20 border-[#5b6ee1] text-[#5b6ee1]' : 'border-gray-600 text-gray-500'}`}
                >
                    {showGrid ? <><Eye size={10}/> Visible</> : <><EyeOff size={10}/> Hidden</>}
                </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <button onClick={handleAutoDetect} className="flex items-center justify-center gap-1 py-1.5 bg-[#2a2a2b] border border-[#404040] hover:border-[#00ffff] hover:text-[#00ffff] text-gray-400 text-[9px] font-bold uppercase transition-colors shadow-sm active:translate-y-[1px]">
                    <Scan size={12} /> Scan
                </button>
                <button onClick={handleAIDetect} disabled={isDetectingAI} className="flex items-center justify-center gap-1 py-1.5 bg-[#2a2a2b] border border-[#404040] hover:border-[#ff00ff] hover:text-[#ff00ff] text-gray-400 text-[9px] font-bold uppercase transition-colors shadow-sm active:translate-y-[1px] disabled:opacity-50">
                    {isDetectingAI ? <span className="animate-pulse">Thinking...</span> : <><BrainCircuit size={12} /> AI Auto</>}
                </button>
            </div>

            <div className="flex p-0.5 bg-black border border-[#404040] mt-2">
                <button onClick={() => syncAndSwitchMode('count')} className={`flex-1 py-1 text-[8px] font-bold uppercase transition-colors ${gridConfig.mode === 'count' ? 'bg-[#5b6ee1] text-white' : 'text-gray-500 hover:text-gray-300'}`}>Count Mode</button>
                <div className="w-[1px] bg-[#404040]"></div>
                <button onClick={() => syncAndSwitchMode('size')} className={`flex-1 py-1 text-[8px] font-bold uppercase transition-colors ${gridConfig.mode === 'size' ? 'bg-[#5b6ee1] text-white' : 'text-gray-500 hover:text-gray-300'}`}>Size Mode</button>
            </div>

            <div className={`grid grid-cols-2 gap-2 transition-opacity duration-200 ${gridConfig.mode === 'size' ? 'opacity-40 hover:opacity-100' : 'opacity-100'}`}>
                <div className="space-y-0.5">
                    <label className="text-[8px] text-gray-500 uppercase font-bold flex items-center gap-1"><Grid3X3 size={8}/> Cols</label>
                    <input 
                        type="number" 
                        className="w-full ase-input py-0.5 pl-2 text-[10px] font-bold h-6 focus:border-[#5b6ee1]" 
                        value={gridConfig.cols} 
                        onChange={(e) => handleChange('cols', parseInt(e.target.value) || 1)}
                        onFocus={() => syncAndSwitchMode('count')}
                    />
                </div>
                <div className="space-y-0.5">
                    <label className="text-[8px] text-gray-500 uppercase font-bold flex items-center gap-1"><Grid3X3 size={8}/> Rows</label>
                    <input 
                        type="number" 
                        className="w-full ase-input py-0.5 pl-2 text-[10px] font-bold h-6 focus:border-[#5b6ee1]" 
                        value={gridConfig.rows} 
                        onChange={(e) => handleChange('rows', parseInt(e.target.value) || 1)} 
                        onFocus={() => syncAndSwitchMode('count')}
                    />
                </div>
            </div>

            <div className={`grid grid-cols-2 gap-2 transition-opacity duration-200 ${gridConfig.mode === 'count' ? 'opacity-40 hover:opacity-100' : 'opacity-100'}`}>
                <div className="space-y-0.5">
                    <label className="text-[8px] text-gray-500 uppercase font-bold flex items-center gap-1"><Ruler size={8}/> Width (px)</label>
                    <input 
                        type="number" 
                        className="w-full ase-input py-0.5 pl-2 text-[10px] font-bold h-6 focus:border-[#5b6ee1]" 
                        value={gridConfig.cellWidth} 
                        onChange={(e) => handleChange('cellWidth', parseInt(e.target.value) || 1)}
                        onFocus={() => syncAndSwitchMode('size')}
                    />
                </div>
                <div className="space-y-0.5">
                    <label className="text-[8px] text-gray-500 uppercase font-bold flex items-center gap-1"><Ruler size={8}/> Height (px)</label>
                    <input 
                        type="number" 
                        className="w-full ase-input py-0.5 pl-2 text-[10px] font-bold h-6 focus:border-[#5b6ee1]" 
                        value={gridConfig.cellHeight} 
                        onChange={(e) => handleChange('cellHeight', parseInt(e.target.value) || 1)} 
                        onFocus={() => syncAndSwitchMode('size')}
                    />
                </div>
            </div>

            <div className="flex gap-2 items-center pt-1">
                 <span className="text-[8px] text-gray-500 font-bold uppercase w-8">Offset</span>
                 <div className="flex-1 flex gap-1">
                    <input type="number" className="w-full ase-input py-0.5 pl-1 text-[10px] font-bold h-6 text-center" placeholder="X" value={gridConfig.offsetX} onChange={(e) => handleChange('offsetX', parseInt(e.target.value) || 0)} />
                    <input type="number" className="w-full ase-input py-0.5 pl-1 text-[10px] font-bold h-6 text-center" placeholder="Y" value={gridConfig.offsetY} onChange={(e) => handleChange('offsetY', parseInt(e.target.value) || 0)} />
                 </div>
            </div>

            <button 
                className={`w-full flex items-center justify-center gap-1 py-1 border text-[9px] uppercase font-bold transition-all ${gridConfig.autoCenter ? 'bg-[#5b6ee1]/10 border-[#5b6ee1] text-[#5b6ee1]' : 'border-[#404040] text-gray-500 hover:bg-white/5'}`}
                onClick={() => handleChange('autoCenter', !gridConfig.autoCenter)}
            >
                <Move size={10} /> Auto-Center
            </button>
        </div>
    </CollapsibleSection>
  );
};
