
import React from 'react';
import { SlidersHorizontal, Plus, Copy, RefreshCw } from 'lucide-react';
import { GridPanel } from './Controls/GridPanel';
import { CleanupPanel } from './Controls/CleanupPanel';
import { Button } from './Button';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';

export const Inspector: React.FC = () => {
  const { activeSheet, sliceActiveSheet, activeSequenceId, sequences } = useProjectStore();
  const { addToast, requestConfirmation } = useUIStore();

  const activeSeqName = sequences.find(s => s.id === activeSequenceId)?.name || 'Unknown';

  const handleSlice = (mode: 'new' | 'append' | 'overwrite') => {
      const performAction = () => {
        sliceActiveSheet(mode);
        if (mode === 'new') addToast('success', 'Created new animation sequence');
        else if (mode === 'overwrite') addToast('info', 'Overwrote active sequence frames');
        else addToast('info', 'Appended frames to active sequence');
      };

      if (mode === 'overwrite') {
          requestConfirmation({
              title: "Overwrite Animation?",
              message: (
                  <span>
                      Are you sure you want to replace all frames in <strong>{activeSeqName}</strong> with the current grid selection? 
                      <br/><br/>
                      This action cannot be undone.
                  </span>
              ),
              variant: 'danger',
              confirmLabel: 'Yes, Overwrite',
              onConfirm: performAction
          });
      } else {
          performAction();
      }
  };

  return (
    <div className="w-72 bg-[#2a2a2b] border-l-2 border-black flex flex-col h-full text-sm font-pixel shadow-xl z-20">
        <div className="p-3 border-b-2 border-black bg-[#202020] flex items-center gap-2">
            <SlidersHorizontal size={14} className="text-gray-400"/>
            <span className="text-xs font-bold uppercase tracking-widest text-white">Inspector</span>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3">
            {activeSheet ? (
                <>
                    <div className="p-2 bg-[#383838] border border-black text-[9px] text-gray-400 font-mono mb-2 break-all">
                        ID: {activeSheet.id.slice(0,8)}... <br/>
                        SRC: {activeSheet.width}x{activeSheet.height}
                    </div>
                    
                    <GridPanel />
                    
                    <div className="border-t border-b border-[#404040] py-3 space-y-2">
                        <p className="text-[9px] text-gray-500 font-bold uppercase">Grid Actions</p>
                        
                        {/* Main Action: Update Current or Create New */}
                        <div className="grid grid-cols-2 gap-2">
                             <Button 
                                variant="primary" 
                                className="text-[10px]" 
                                onClick={() => handleSlice('overwrite')}
                                disabled={!activeSequenceId}
                                title="Re-slice the grid and replace the frames in the currently selected animation."
                                icon={<RefreshCw size={12} />}
                            >
                                Update Seq
                            </Button>
                            <Button 
                                variant="secondary" 
                                className="text-[10px]" 
                                onClick={() => handleSlice('new')}
                                title="Create a brand new animation sequence from this grid."
                                icon={<Plus size={12} />}
                            >
                                New Seq
                            </Button>
                        </div>

                        {/* Secondary Action: Append */}
                        <Button 
                            variant="secondary" 
                            className="w-full text-[10px] bg-[#383838] border-dashed text-gray-400 hover:text-white" 
                            onClick={() => handleSlice('append')}
                            disabled={!activeSequenceId}
                            title="Add these frames to the END of the current sequence (e.g. stitching sheets)."
                            icon={<Copy size={12} />}
                        >
                            Append to End
                        </Button>
                    </div>
                    
                    <CleanupPanel />
                </>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-600 p-6 text-center">
                    <p className="text-xs uppercase font-bold mb-2">No Selection</p>
                    <p className="text-[10px]">Select a Sprite Sheet from the Assets panel to edit settings.</p>
                </div>
            )}
        </div>
    </div>
  );
};
