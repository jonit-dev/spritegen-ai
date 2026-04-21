import React from 'react';

export const DragOverlay: React.FC = () => (
    <div className="absolute inset-0 z-50 bg-black/80 border-8 border-dashed border-[#5b6ee1] flex items-center justify-center pointer-events-none backdrop-blur-sm">
        <div className="text-center animate-bounce">
            <div className="text-6xl mb-4">📂</div>
            <h2 className="text-3xl font-bold text-white tracking-widest uppercase drop-shadow-md">Drop Spritesheet Here</h2>
        </div>
    </div>
);