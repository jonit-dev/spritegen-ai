import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Download } from 'lucide-react';
import { Button } from './Button';
import { serializeProject, downloadProjectFile } from '../services/projectSerializer';
import { useProjectStore } from '../store/useProjectStore';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleEmergencySave = () => {
    try {
        // Attempt to access the store directly to save work
        const state = useProjectStore.getState();
        const json = serializeProject(state);
        downloadProjectFile(json, `CRASH_RECOVERY_${Date.now()}.sgen`);
    } catch (e) {
        alert("Could not create backup file. The application state may be corrupted.");
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen bg-[#2a2a2b] flex items-center justify-center font-pixel text-[#d4d4d4]">
          <div className="max-w-md bg-[#202020] border-2 border-red-500 shadow-[8px_8px_0_0_rgba(0,0,0,0.5)] p-6 flex flex-col items-center text-center">
            <AlertTriangle size={48} className="text-red-500 mb-4" />
            <h1 className="text-xl font-bold uppercase tracking-widest text-white mb-2">System Failure</h1>
            <p className="text-sm text-gray-400 mb-6 leading-relaxed">
              The application encountered a critical error. <br/>
              <span className="text-red-400 font-mono text-xs block mt-2 p-2 bg-black/30 border border-red-900/50 rounded">
                {this.state.error?.message || "Unknown Error"}
              </span>
            </p>
            
            <div className="flex gap-3 w-full">
              <Button 
                variant="secondary" 
                onClick={this.handleEmergencySave}
                className="flex-1"
                icon={<Download size={14} />}
              >
                Emergency Save
              </Button>
              <Button 
                variant="danger" 
                onClick={this.handleReload}
                className="flex-1"
                icon={<RefreshCcw size={14} />}
              >
                Reload App
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}