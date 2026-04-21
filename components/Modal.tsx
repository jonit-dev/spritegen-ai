import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    className = "max-w-md",
    footer
}) => {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 font-pixel animate-in fade-in duration-200">
            <div 
                ref={modalRef}
                className={`bg-[#2a2a2b] border-2 border-black shadow-[0_0_20px_rgba(0,0,0,0.7)] w-full relative flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 ${className}`}
            >
                {/* Header */}
                <div className="bg-[#383838] border-b-2 border-black p-3 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2 text-white font-bold text-sm uppercase tracking-widest">
                        {title}
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
                        <X size={16} />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {children}
                </div>

                {/* Footer */}
                {footer && (
                    <div className="bg-[#202020] border-t-2 border-black p-3 flex justify-end gap-2 shrink-0">
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
};