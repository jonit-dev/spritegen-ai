
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface ContextMenuItem {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    danger?: boolean;
    shortcut?: string;
    disabled?: boolean;
}

interface ContextMenuProps {
    x: number;
    y: number;
    visible: boolean;
    onClose: () => void;
    items: ContextMenuItem[];
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, visible, onClose, items }) => {
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        if (visible) {
            window.addEventListener('mousedown', handleClickOutside);
            window.addEventListener('keydown', (e) => { if(e.key === 'Escape') onClose() });
        }
        return () => {
            window.removeEventListener('mousedown', handleClickOutside);
        };
    }, [visible, onClose]);

    if (!visible) return null;

    // Prevent overflow
    const safeX = Math.min(x, window.innerWidth - 200);
    const safeY = Math.min(y, window.innerHeight - (items.length * 40));

    return createPortal(
        <div 
            ref={menuRef}
            className="fixed z-[100] bg-[#2a2a2b] border-2 border-black shadow-[4px_4px_0_0_rgba(0,0,0,0.5)] min-w-[160px] py-1 animate-in fade-in zoom-in-95 duration-100"
            style={{ top: safeY, left: safeX }}
            onContextMenu={(e) => e.preventDefault()} // Prevent nested native menus
        >
            {items.map((item, i) => (
                <button
                    key={i}
                    onClick={() => { 
                        if(!item.disabled) {
                            item.onClick(); 
                            onClose(); 
                        }
                    }}
                    disabled={item.disabled}
                    className={`
                        w-full text-left px-3 py-2 flex items-center gap-2 text-xs uppercase font-bold
                        ${item.danger 
                            ? 'text-red-400 hover:bg-red-500/20' 
                            : 'text-gray-300 hover:bg-[#5b6ee1] hover:text-white'
                        }
                        ${item.disabled ? 'opacity-50 cursor-not-allowed hover:bg-transparent' : ''}
                        transition-colors
                    `}
                >
                    {item.icon && <span className="w-4 h-4 flex items-center justify-center">{item.icon}</span>}
                    <span className="flex-1">{item.label}</span>
                    {item.shortcut && <span className="text-[9px] opacity-60 font-mono ml-2">{item.shortcut}</span>}
                </button>
            ))}
        </div>,
        document.body
    );
};
