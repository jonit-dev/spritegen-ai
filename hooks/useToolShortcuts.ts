import { useEffect, useRef } from 'react';
import { useUIStore, EditorToolType } from '../store/useUIStore';

export const useToolShortcuts = () => {
  const { setActiveTool, activeTool } = useUIStore();
  
  // Track previous tool for temporary switches (like holding Space)
  const previousToolRef = useRef<EditorToolType>('hand');
  const isSpacePressedRef = useRef(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        // Ignore if input/textarea is focused or modal is open (basic check)
        if (
            e.target instanceof HTMLInputElement || 
            e.target instanceof HTMLTextAreaElement ||
            (e.target as HTMLElement).isContentEditable
        ) return;

        // Spacebar for Hand Tool (Pan)
        if (e.code === 'Space' && !isSpacePressedRef.current && !e.repeat) {
            e.preventDefault();
            isSpacePressedRef.current = true;
            previousToolRef.current = activeTool;
            setActiveTool('hand');
            return;
        }

        // Ignore modifiers for single-key shortcuts
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

        switch (e.key.toLowerCase()) {
            case 'v': setActiveTool('move'); break;
            case 'm': setActiveTool('select'); break; // Box Select
            case 'w': setActiveTool('magicWand'); break;
            case 'p': setActiveTool('pencil'); break;
            case 'e': setActiveTool('eraser'); break;
            case 'g': setActiveTool('bucket'); break; // Fill
            case 'i': setActiveTool('eyedropper'); break;
            case 'l': setActiveTool('line'); break; // Bonus
            case 'r': setActiveTool('rect'); break; // Bonus
            case 'c': setActiveTool('circle'); break; // Bonus
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') {
             e.preventDefault();
             if (isSpacePressedRef.current) {
                 isSpacePressedRef.current = false;
                 setActiveTool(previousToolRef.current);
             }
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeTool, setActiveTool]);
};