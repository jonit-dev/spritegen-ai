
import React, { useRef, useState, useEffect } from 'react';
import { Button } from './Button';
import { Wand2, Paintbrush, Upload, Sparkles } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useProjectStore } from '../store/useProjectStore';

interface CommandBarProps {
    onAction: () => void;
    onUpload: (file: File) => void;
}

const PLACEHOLDERS = [
    "A running robot knight, side view, 4 frames...",
    "A floating magic potion, pixel art...",
    "Explosion animation sequence, 8 frames...",
    "Cyberpunk street character idle animation...",
    "Retro spaceship turning animation...",
    "A treasure chest opening..."
];

export const CommandBar: React.FC<CommandBarProps> = ({ onAction, onUpload }) => {
    const { 
        prompt, setPrompt, 
        commandMode, setCommandMode,
        isGenerating, isRefining
    } = useUIStore();
    
    const { activeSheet, editingFrame } = useProjectStore();
    const hasImage = !!activeSheet;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [placeholderIndex, setPlaceholderIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setPlaceholderIndex(current => (current + 1) % PLACEHOLDERS.length);
        }, 3500);
        return () => clearInterval(interval);
    }, []);

    const isDisabled = !!editingFrame;

    return (
        <div className={`bg-[#2a2a2b] border-y-2 border-black p-3 flex items-center gap-3 shrink-0 relative z-30 shadow-lg h-16 ${isDisabled ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
             {/* Mode Switch */}
             <div className="flex bg-black border border-[#404040] p-0.5 shrink-0 h-10">
                <button
                    onClick={() => setCommandMode('generate')}
                    className={`px-3 flex items-center gap-2 text-xs uppercase font-bold transition-colors ${commandMode === 'generate' ? 'bg-[#5b6ee1] text-white' : 'text-gray-500 hover:text-gray-300'}`}
                >
                    <Wand2 size={14} /> New
                </button>
                <div className="w-[1px] bg-[#404040]"></div>
                <button
                    onClick={() => { if(hasImage) setCommandMode('edit'); }}
                    disabled={!hasImage}
                    className={`px-3 flex items-center gap-2 text-xs uppercase font-bold transition-colors ${commandMode === 'edit' ? 'bg-[#b86f3d] text-white' : 'text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed'}`}
                    title={!hasImage ? "Generate or Upload an image first" : "Edit existing sprite"}
                >
                    <Paintbrush size={14} /> Edit
                </button>
             </div>

             {/* Input */}
             <div className="flex-1 relative group h-10">
                <input
                    type="text"
                    className="w-full h-full bg-black border border-[#404040] text-white px-3 text-sm font-pixel focus:border-[#5b6ee1] outline-none placeholder-gray-600 transition-all"
                    placeholder={commandMode === 'generate' ? PLACEHOLDERS[placeholderIndex] : "Describe changes (e.g. 'Make the armor red', 'Add a sword')..."}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onAction()}
                />
             </div>

             {/* Actions */}
             <div className="flex gap-2 h-10">
                {commandMode === 'generate' && (
                     <>
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/*" 
                            onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} 
                        />
                        <Button variant="secondary" onClick={() => fileInputRef.current?.click()} title="Upload Source Image" className="h-full aspect-square flex items-center justify-center !px-0">
                            <Upload size={16} />
                        </Button>
                     </>
                )}

                <Button
                    variant={commandMode === 'edit' ? 'primary' : 'primary'} 
                    className={`h-full min-w-[100px] ${commandMode === 'edit' ? '!bg-[#b86f3d] hover:!bg-[#c97f4d]' : ''}`}
                    onClick={onAction}
                    loading={isGenerating || isRefining}
                    disabled={!prompt.trim()}
                >
                    {commandMode === 'generate' ? (
                        <>Generate <Sparkles size={14} className="ml-1"/></>
                    ) : (
                        <>Refine <Sparkles size={14} className="ml-1"/></>
                    )}
                </Button>
             </div>
        </div>
    )
}
