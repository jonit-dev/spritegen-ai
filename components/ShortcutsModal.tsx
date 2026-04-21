
import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Keyboard, MousePointer2 } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

export const ShortcutsModal: React.FC = () => {
    const { isShortcutsOpen, setShortcutsOpen } = useUIStore();

    if (!isShortcutsOpen) return null;

    const sections = [
        {
            title: "Tools",
            items: [
                { key: "V", label: "Move Selection" },
                { key: "M", label: "Rect Selection" },
                { key: "W", label: "Magic Wand" },
                { key: "P", label: "Pencil" },
                { key: "E", label: "Eraser" },
                { key: "G", label: "Fill Bucket" },
                { key: "I", label: "Eyedropper" },
                { key: "Space", label: "Hold to Pan" },
            ]
        },
        {
            title: "Editor",
            items: [
                { key: "Ctrl + Z", label: "Undo" },
                { key: "Ctrl + Y", label: "Redo" },
                { key: "Ctrl + C", label: "Copy Frame/Selection" },
                { key: "Ctrl + V", label: "Paste Frame" },
                { key: "Del", label: "Delete Selection/Frame" },
                { key: "Scroll", label: "Zoom Canvas" },
                { key: "Right Click", label: "Context Menu" },
            ]
        },
        {
            title: "Timeline",
            items: [
                { key: "Arrows", label: "Navigate Frames" },
                { key: "Shift + Arrow", label: "Select Range" },
                { key: "Ctrl + Click", label: "Multi-Select" },
                { key: "Drag", label: "Reorder Frames" },
            ]
        }
    ];

    return (
        <Modal
            isOpen={isShortcutsOpen}
            onClose={() => setShortcutsOpen(false)}
            title={<><Keyboard size={16} className="text-[#5b6ee1]" /> Keyboard Shortcuts</>}
            className="max-w-2xl"
            footer={
                <Button variant="primary" onClick={() => setShortcutsOpen(false)}>
                    Close
                </Button>
            }
        >
            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-6">
                {sections.map((section) => (
                    <div key={section.title} className="space-y-3">
                        <div className="flex items-center gap-2 text-gray-400 border-b border-gray-700 pb-1">
                            <MousePointer2 size={12} />
                            <h3 className="text-xs font-bold uppercase tracking-widest">{section.title}</h3>
                        </div>
                        <ul className="space-y-2">
                            {section.items.map((item) => (
                                <li key={item.label} className="flex items-center justify-between text-xs">
                                    <span className="text-gray-300">{item.label}</span>
                                    <kbd className="bg-black border border-gray-700 rounded px-1.5 py-0.5 text-[10px] font-mono text-gray-400 min-w-[24px] text-center">
                                        {item.key}
                                    </kbd>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
            
            <div className="mx-4 mb-4 p-3 bg-[#5b6ee1]/10 border border-[#5b6ee1] text-[10px] text-gray-300 flex flex-col gap-1">
                <strong className="text-[#5b6ee1] uppercase">Pro Tip:</strong>
                <p>Use the "AI Edit" button in the timeline to generate variations of existing frames without redrawing them manually.</p>
            </div>
        </Modal>
    );
};
