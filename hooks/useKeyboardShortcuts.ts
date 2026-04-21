
import { useEffect } from 'react';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';

export const useKeyboardShortcuts = () => {
  const { undo, redo, pasteFrames, activeSequenceId } = useProjectStore();
  const { setShortcutsOpen, isShortcutsOpen } = useUIStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if input/textarea focused, unless it's a specific global override
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Help/Shortcuts: ? (Shift + /)
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShortcutsOpen(!isShortcutsOpen);
      }

      // Undo: Ctrl+Z
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
          e.preventDefault();
          undo();
      }
      
      // Redo: Ctrl+Y or Ctrl+Shift+Z
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
          e.preventDefault();
          redo();
      }
      
      // Paste: Ctrl+V (Global paste to active sequence)
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
          if (e.defaultPrevented) return;

          e.preventDefault();
          const state = useProjectStore.getState();
          const seq = state.sequences.find(s => s.id === activeSequenceId);
          if(seq) {
             pasteFrames(activeSequenceId, seq.frames.length);
          }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, pasteFrames, activeSequenceId, isShortcutsOpen, setShortcutsOpen]);
};
