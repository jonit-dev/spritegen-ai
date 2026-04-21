
import React, { useRef } from 'react';
import { Trash2, Plus, BrainCircuit, Sparkles, Upload } from 'lucide-react';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';
import { detectAnimationSequences } from '../../services/geminiService';
import { stitchFrames } from '../../services/imageProcessor';
import { AnimationSequence } from '../../types';

interface SequenceListProps {
    onDropOnSequence: (e: React.DragEvent, id: string) => void;
    setDragOverSeqId: (id: string | null) => void;
    dragOverSeqId: string | null;
}

export const SequenceList: React.FC<SequenceListProps> = ({
    onDropOnSequence,
    setDragOverSeqId,
    dragOverSeqId
}) => {
    const { 
        sequences, activeSequenceId, setActiveSequenceId, 
        addSequence, deleteSequence, renameSequence,
        setSequences, getRawFrames, activeSheet, // Updated from image/gridConfig
        importSheet // Updated from importImage
    } = useProjectStore();

    const { isAutoSorting, setAutoSorting, setAIEditModalOpen, setAIEditTarget, addToast, requestConfirmation } = useUIStore();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleAutoSort = async () => {
        if (!activeSheet) return;
        const allFrames = getRawFrames();
        if (allFrames.length === 0) return;
    
        setAutoSorting(true);
        try {
            const detectedSequences = await detectAnimationSequences(
                activeSheet.data, 
                activeSheet.gridConfig.rows, 
                activeSheet.gridConfig.cols
            );
            
            if (detectedSequences.length === 0) {
                addToast('info', "AI could not identify distinct sequences. Try manual organization.");
                return;
            }
    
            const newSequences: AnimationSequence[] = detectedSequences.map(ds => {
                return {
                    id: crypto.randomUUID(),
                    name: ds.name,
                    frames: ds.indices
                        .filter(idx => idx < allFrames.length) 
                        .map(idx => ({
                            id: crypto.randomUUID(),
                            data: allFrames[idx],
                            originalIndex: idx
                        }))
                };
            });
    
            // Add 'All Frames' as fallback
            const allSeq: AnimationSequence = {
                id: 'all-frames',
                name: 'All Frames',
                frames: allFrames.map((f, i) => ({ id: crypto.randomUUID(), data: f, originalIndex: i }))
            };
            
            setSequences([allSeq, ...newSequences]);
            setActiveSequenceId(newSequences[0]?.id || 'all-frames');
            addToast('success', `Sorted into ${newSequences.length} sequences!`);
    
        } catch (e: any) {
            console.error("Auto Sort Error", e);
            addToast('error', "Failed to sort sequences.");
        } finally {
            setAutoSorting(false);
        }
    };

    const handleEditSequenceAI = async (e: React.MouseEvent, seq: AnimationSequence) => {
        e.stopPropagation();
        if (seq.frames.length === 0) return;
        
        // Stitch frames to strip for editing
        const stitched = await stitchFrames(seq.frames.map(f => f.data));
        setAIEditTarget({
            type: 'sequence',
            id: seq.id,
            data: stitched
        });
        setAIEditModalOpen(true);
    };

    const handleImportSheet = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = async (evt) => {
                if (evt.target?.result) {
                    // This will create a new sheet and auto-slice a new sequence
                    await importSheet(evt.target.result as string, file.name);
                    addToast('success', 'Sheet imported!');
                }
            };
            reader.readAsDataURL(file);
        }
        // Reset input
        e.target.value = '';
    };

    const handleDeleteSequence = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        requestConfirmation({
            title: "Delete Sequence?",
            message: "Are you sure you want to delete this animation sequence? This cannot be undone.",
            variant: 'danger',
            confirmLabel: 'Delete',
            onConfirm: () => deleteSequence(id)
        });
    };

    return (
        <div className="w-48 bg-[#2a2a2b] border-r-2 border-black flex flex-col shrink-0">
            <div className="p-2 border-b border-[#404040] flex items-center justify-between bg-[#202020]">
                <span className="text-[10px] font-bold uppercase text-[#9fabdd]">Actions</span>
                <button onClick={handleAutoSort} disabled={isAutoSorting || !activeSheet} className="text-[9px] text-[#00ffff] border border-[#00ffff] px-1 hover:bg-[#00ffff]/10 flex items-center gap-1 disabled:opacity-50" title="AI Auto-Sort Frames">
                    {isAutoSorting ? <span className="animate-spin">⏳</span> : <BrainCircuit size={10}/>} Sort
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-1 space-y-1">
                {sequences.map(seq => (
                    <div 
                        key={seq.id}
                        onDragOver={(e) => { e.preventDefault(); setDragOverSeqId(seq.id); }}
                        onDragLeave={() => setDragOverSeqId(null)}
                        onDrop={(e) => onDropOnSequence(e, seq.id)}
                        onClick={() => setActiveSequenceId(seq.id)}
                        className={`
                            group relative p-2 border cursor-pointer transition-all select-none
                            ${activeSequenceId === seq.id ? 'bg-[#5b6ee1] border-black shadow-[2px_2px_0_black]' : 'bg-[#383838] border-[#404040] hover:border-gray-500'}
                            ${dragOverSeqId === seq.id ? 'border-[#00ffff] bg-[#00ffff]/20' : ''}
                        `}
                    >
                        <div className="flex justify-between items-center mb-1">
                            <input 
                                value={seq.name}
                                onChange={(e) => renameSequence(seq.id, e.target.value)}
                                className={`bg-transparent text-xs font-bold uppercase w-24 outline-none ${activeSequenceId === seq.id ? 'text-white placeholder-white/50' : 'text-gray-300'}`}
                                placeholder="Name..."
                                onClick={(e) => e.stopPropagation()}
                            />
                            <span className={`text-[9px] font-mono ${activeSequenceId === seq.id ? 'text-white/70' : 'text-gray-500'}`}>
                                {seq.frames.length}
                            </span>
                        </div>
                        
                        <div className="flex justify-end opacity-0 group-hover:opacity-100 gap-1 absolute right-1 top-1/2 -translate-y-1/2">
                             {/* AI Edit Button for Sequence */}
                             <button 
                                onClick={(e) => handleEditSequenceAI(e, seq)}
                                className="p-1 hover:bg-white/20 text-white"
                                title="Edit Entire Action with AI"
                             >
                                <Sparkles size={10} />
                             </button>

                             {sequences.length > 1 && (
                                <button 
                                    onClick={(e) => handleDeleteSequence(e, seq.id)}
                                    className="p-1 hover:bg-red-500/50 text-white"
                                >
                                    <Trash2 size={10} />
                                </button>
                            )}
                        </div>
                    </div>
                ))}
                
                <div className="grid grid-cols-2 gap-1 pt-1">
                    <button onClick={addSequence} className="py-1.5 border border-dashed border-gray-600 text-gray-500 text-[10px] uppercase hover:border-gray-400 hover:text-gray-300 flex items-center justify-center gap-1">
                        <Plus size={10} /> New
                    </button>
                    
                    <button onClick={() => fileInputRef.current?.click()} className="py-1.5 border border-dashed border-gray-600 text-gray-500 text-[10px] uppercase hover:border-gray-400 hover:text-gray-300 flex items-center justify-center gap-1">
                        <Upload size={10} /> Add Sheet
                    </button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleImportSheet} 
                    />
                </div>
            </div>
        </div>
    );
};
