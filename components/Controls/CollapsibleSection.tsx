
import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface CollapsibleSectionProps {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    defaultOpen?: boolean;
    className?: string;
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ 
    title, 
    icon, 
    children, 
    defaultOpen = true, 
    className = "" 
}) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    
    return (
        <div className={`bg-[#383838] border-2 border-black shadow-[2px_2px_0_0_rgba(0,0,0,0.5)] ${className}`}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-2.5 border-b border-white/5 hover:bg-[#404040] transition-colors text-left"
            >
                <div className="flex items-center gap-2 text-[#9fabdd] opacity-90 select-none">
                    {icon}
                    <span className="text-[10px] font-bold uppercase tracking-widest">{title}</span>
                </div>
                {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
            
            {isOpen && (
                <div className="p-2.5 animate-in slide-in-from-top-1 duration-150">
                    {children}
                </div>
            )}
        </div>
    );
};
