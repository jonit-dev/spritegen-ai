
import React from 'react';
import { Play, Pause, SkipForward, Package, Film } from 'lucide-react';
import { Button } from '../Button';
import { AnimationFrame } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';
import { useUIStore } from '../../store/useUIStore';

interface PlayerProps {
    frames: AnimationFrame[];
    currentFrame: AnimationFrame | undefined;
    frameIndex: number;
    isPlaying: boolean;
    setIsPlaying: (b: boolean) => void;
    fps: number;
    setFps: (n: number) => void;
    nextFrame: () => void;
}

export const Player: React.FC<PlayerProps> = ({
    frames,
    currentFrame,
    frameIndex,
    isPlaying,
    setIsPlaying,
    fps,
    setFps,
    nextFrame,
}) => {
    const { sequences, activeSequenceId, activeSheet } = useProjectStore();
    const { setExportModalOpen } = useUIStore();
    
    const activeSequence = sequences.find(s => s.id === activeSequenceId) || sequences[0];

    const downloadStrip = async () => {
        if (frames.length === 0) return;
        try {
            const loadedFrames = await Promise.all(frames.map(f => {
                return new Promise<HTMLImageElement>((resolve) => {
                    const img = new Image();
                    img.onload = () => resolve(img);
                    img.src = f.data;
                });
            }));
            const frameW = loadedFrames[0].naturalWidth;
            const frameH = loadedFrames[0].naturalHeight;
            
            const canvas = document.createElement('canvas');
            canvas.width = frameW * loadedFrames.length;
            canvas.height = frameH;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            ctx.imageSmoothingEnabled = false;
            for (let i = 0; i < loadedFrames.length; i++) {
                ctx.drawImage(loadedFrames[i], 0, 0, frameW, frameH, i * frameW, 0, frameW, frameH);
            }
            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = `${activeSequence.name}_strip.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch(e) { console.error(e); }
    };

    return (
        <div className="flex h-32 border-b-2 border-black">
            {/* Preview Box */}
            <div className="w-32 bg-[#202020] border-r-2 border-black checkerboard flex items-center justify-center relative overflow-hidden shrink-0">
                {currentFrame ? (
                    <img 
                        src={currentFrame.data} 
                        alt="Preview" 
                        className="pixelated w-full h-full object-contain p-2" 
                    />
                ) : (
                    <span className="text-[9px] text-gray-600 text-center px-2">EMPTY ACTION</span>
                )}
                <div className="absolute top-0 left-0 bg-black/50 text-white text-[9px] px-1 font-mono">
                    #{frameIndex + 1}
                </div>
            </div>

            {/* Controls & Info */}
            <div className="flex-1 bg-[#2a2a2b] p-3 flex flex-col justify-between">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-[#5b6ee1] text-sm font-bold uppercase tracking-widest">{activeSequence?.name}</h3>
                        <p className="text-[9px] text-gray-500 font-mono mt-0.5">{frames.length} Frames</p>
                    </div>
                    <div className="flex gap-2">
                        <Button 
                            variant="secondary"
                            onClick={downloadStrip}
                            className="h-6 text-[9px] px-2"
                            icon={<Film size={12}/>}
                            disabled={frames.length === 0}
                        >
                            Strip
                        </Button>
                        <Button 
                            variant="primary"
                            onClick={() => setExportModalOpen(true)} 
                            disabled={sequences.length === 0}
                            className="h-6 text-[9px] px-3 bg-[#4b8a4b] hover:bg-[#5ba65b]"
                            icon={<Package size={12}/>}
                        >
                            Export All
                        </Button>
                    </div>
                </div>

                <div className="flex items-center gap-3 bg-[#202020] p-1.5 border border-[#404040] w-fit">
                    <button onClick={() => setIsPlaying(!isPlaying)} className="w-6 h-6 flex items-center justify-center bg-[#5b6ee1] text-white hover:bg-[#6b7ef1] border border-black shadow-[1px_1px_0_black] active:translate-y-[1px] active:shadow-none">
                        {isPlaying ? <Pause size={10} fill="currentColor"/> : <Play size={10} fill="currentColor"/>}
                    </button>
                    <button onClick={nextFrame} className="w-6 h-6 flex items-center justify-center bg-[#383838] text-gray-300 hover:bg-[#454545] border border-black">
                        <SkipForward size={10}/>
                    </button>
                    <div className="h-4 w-[1px] bg-[#404040]"></div>
                    <div className="flex items-center gap-1">
                        <span className="text-[9px] font-mono text-gray-500">FPS</span>
                        <input type="range" min="1" max="60" value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-16 h-1 bg-black appearance-none cursor-pointer" />
                        <span className="text-[9px] font-mono text-white w-4">{fps}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
