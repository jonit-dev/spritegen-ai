
import React, { useRef, useState, useEffect } from 'react';
import { Button } from './Button';
import { Wand2, Paintbrush, Upload, Sparkles, Save, FolderOpen, Download, Grid3X3, Settings, HelpCircle, HardDrive, Sliders } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';
import { useProjectStore } from '../store/useProjectStore';
import { serializeProject, downloadProjectFile, validateProjectFile } from '../services/projectSerializer';

const PLACEHOLDERS = [
    "A running robot knight...",
    "A floating magic potion...",
    "Explosion animation...",
    "Cyberpunk street character...",
    "Retro spaceship turning...",
    "A treasure chest opening..."
];

interface HeaderProps {
    onAction: () => void;
    onUpload: (file: File) => void;
}

export const Header: React.FC<HeaderProps> = ({ onAction, onUpload }) => {
    const { 
        prompt, setPrompt, 
        commandMode, setCommandMode,
        isGenerating, isRefining,
        setExportModalOpen,
        setSettingsOpen,
        setShortcutsOpen,
        setGenSettingsOpen,
        addToast,
        loadProject: loadProjectUI 
    } = useUIStore();
    
    const { activeSheet, editingFrame, loadProject } = useProjectStore();
    const hasImage = !!activeSheet;

    const fileInputRef = useRef<HTMLInputElement>(null);
    const projectInputRef = useRef<HTMLInputElement>(null);
    const [placeholderIndex, setPlaceholderIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setPlaceholderIndex(current => (current + 1) % PLACEHOLDERS.length);
        }, 3500);
        return () => clearInterval(interval);
    }, []);

    const handleSaveProject = () => {
        try {
            const state = useProjectStore.getState();
            const json = serializeProject(state);
            downloadProjectFile(json, `spritegen_project_${Date.now()}.sgen`);
            addToast('success', 'Project saved successfully');
        } catch (e) {
            console.error(e);
            addToast('error', 'Failed to save project');
        }
    };

    const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    const json = JSON.parse(evt.target?.result as string);
                    if (validateProjectFile(json)) {
                        loadProject(json);
                        addToast('success', 'Project loaded successfully');
                    } else {
                        addToast('error', 'Invalid project file format');
                    }
                } catch (e) {
                    console.error(e);
                    addToast('error', 'Failed to parse project file');
                }
            };
            reader.readAsText(file);
        }
        e.target.value = '';
    }

    const isAIControlsDisabled = !!editingFrame;

    return (
        <div className="h-14 bg-[#2a2a2b] border-b-2 border-black flex items-center px-3 gap-4 shrink-0 shadow-md z-40 relative">
             <div className="flex items-center gap-2 mr-2 select-none">
                <div className="bg-[#5b6ee1] p-1.5 border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <Grid3X3 size={18} color="white" strokeWidth={3} />
                </div>
                <div>
                    <h1 className="text-xl text-white tracking-widest font-bold drop-shadow-md leading-none">SPRITEGEN</h1>
                    <div className="flex items-center gap-1">
                        <p className="text-[8px] text-gray-500 font-mono uppercase tracking-widest">AI Pixel Studio</p>
                        <span className="text-[8px] text-[#4b8a4b] bg-[#4b8a4b]/10 border border-[#4b8a4b] px-1 rounded-sm flex items-center gap-0.5">
                            <HardDrive size={8} /> AUTOSAVE
                        </span>
                    </div>
                </div>
            </div>

            <div className={`flex-1 flex max-w-4xl mx-auto h-9 ${isAIControlsDisabled ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
                 <div className="flex bg-black border border-[#404040] p-0.5 shrink-0">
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

                 <div className="flex-1 relative group">
                    <input
                        type="text"
                        className="w-full h-full bg-black border-y border-r border-[#404040] text-white px-3 text-sm font-pixel focus:border-[#5b6ee1] outline-none placeholder-gray-600 transition-all"
                        placeholder={commandMode === 'generate' ? PLACEHOLDERS[placeholderIndex] : "Describe changes (e.g. 'Make the armor red', 'Add a sword')..."}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onAction()}
                    />
                 </div>

                 <div className="flex gap-2 ml-2">
                    {commandMode === 'generate' && (
                        <>
                            <Button 
                                variant="secondary" 
                                onClick={() => setGenSettingsOpen(true)} 
                                title="Generation Settings & Specs" 
                                className="h-full aspect-square flex items-center justify-center !px-0"
                            >
                                <Sliders size={16} />
                            </Button>
                            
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
                        className={`h-full min-w-[120px] ${commandMode === 'edit' ? '!bg-[#b86f3d] hover:!bg-[#c97f4d]' : ''}`}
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

            <div className="flex items-center gap-2 ml-4 border-l border-[#404040] pl-4">
                 <button 
                    onClick={() => setSettingsOpen(true)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                    title="Settings"
                 >
                    <Settings size={18} />
                 </button>

                 <button 
                    onClick={() => setShortcutsOpen(true)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors"
                    title="Shortcuts & Help (?)"
                 >
                    <HelpCircle size={18} />
                 </button>

                 <button 
                    onClick={handleSaveProject}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors" 
                    title="Save Project (.sgen)"
                 >
                    <Save size={18} />
                 </button>
                 
                 <input type="file" ref={projectInputRef} className="hidden" onChange={handleLoadProject} accept=".json,.sgen" />
                 <button 
                    onClick={() => projectInputRef.current?.click()}
                    className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded transition-colors" 
                    title="Load Project"
                 >
                    <FolderOpen size={18} />
                 </button>

                 <div className="w-[1px] h-6 bg-[#404040] mx-1"></div>

                 <Button 
                    variant="primary" 
                    onClick={() => setExportModalOpen(true)}
                    className="h-8 text-xs bg-[#4b8a4b] hover:bg-[#5ba65b]"
                    icon={<Download size={14}/>}
                 >
                    Export
                 </Button>
            </div>
        </div>
    )
}
