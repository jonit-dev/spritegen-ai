
import React, { useEffect } from 'react';
import { Inspector } from './components/Inspector';
import { AssetBrowser } from './components/AssetBrowser';
import { Header } from './components/Header';
import { GridEditor } from './components/GridEditor';
import { EditorToolbar } from './components/Editor/EditorToolbar';
import { EditorTabs } from './components/Editor/EditorTabs';
import { Preview } from './components/Preview/index';
import { DragOverlay } from './components/DragOverlay';
import { AIEditModal } from './components/AIEditModal';
import { BgRemovalModal } from './components/BgRemovalModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { GenerationSettingsModal } from './components/GenerationSettingsModal'; // New
import { ToastManager } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAppController } from './hooks/useAppController';
import { useDragDrop } from './hooks/useDragDrop';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useToolShortcuts } from './hooks/useToolShortcuts';
import { useProjectStore } from './store/useProjectStore';

const App: React.FC = () => {
  const { handleAction, handleUpload } = useAppController();
  const { isDragging, dragHandlers } = useDragDrop({ onDropFile: handleUpload });
  const { initPersistence, hydrated } = useProjectStore();
  
  useKeyboardShortcuts();
  useToolShortcuts();

  useEffect(() => {
      initPersistence();
  }, []);

  if (!hydrated) {
      return (
          <div className="h-screen w-screen bg-[#2a2a2b] flex items-center justify-center">
              <div className="text-[#5b6ee1] font-pixel animate-pulse text-xl uppercase tracking-widest">
                  Loading Project...
              </div>
          </div>
      );
  }

  return (
    <ErrorBoundary>
      <div 
          className="flex flex-col h-screen w-screen bg-[#2a2a2b] text-[#d4d4d4] overflow-hidden font-pixel select-none relative"
          {...dragHandlers}
          onContextMenu={(e) => e.preventDefault()}
      >
        {isDragging && <DragOverlay />}
        
        <ToastManager />
        <ConfirmationModal />
        <SettingsModal />
        <ShortcutsModal />
        <GenerationSettingsModal /> 
        <AIEditModal />
        <BgRemovalModal />

        {/* Top: Global Header */}
        <Header onAction={handleAction} onUpload={handleUpload} />

        {/* Main Layout: 3 Columns */}
        <div className="flex flex-1 min-h-0">
          
          {/* Left: Assets */}
          <AssetBrowser />

          {/* Tool Dock (Thin Strip) */}
          <EditorToolbar />

          {/* Center: Workspace */}
          <div className="flex-1 flex flex-col min-w-0 relative bg-[#202020]">
              {/* Editor Tabs */}
              <EditorTabs />

              {/* Canvas Area */}
              <div className="flex-1 relative min-h-0 border-b-4 border-black">
                  <GridEditor />
              </div>

              {/* Bottom: Timeline & Preview */}
              <Preview />
          </div>
          
          {/* Right: Inspector */}
          <Inspector />
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default App;
