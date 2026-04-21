
import React from 'react';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useUIStore } from '../store/useUIStore';

export const ToastManager: React.FC = () => {
    const { toasts, removeToast } = useUIStore();

    return (
        <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
            {toasts.map(toast => (
                <div 
                    key={toast.id}
                    className={`
                        pointer-events-auto min-w-[240px] max-w-xs p-3 border-2 border-black shadow-[4px_4px_0_rgba(0,0,0,0.5)]
                        flex items-start gap-3 animate-in slide-in-from-right-full duration-300
                        ${toast.type === 'success' ? 'bg-[#4b8a4b] text-white' : ''}
                        ${toast.type === 'error' ? 'bg-[#ac3232] text-white' : ''}
                        ${toast.type === 'info' ? 'bg-[#383838] text-gray-200' : ''}
                    `}
                >
                    <div className="pt-0.5 shrink-0">
                        {toast.type === 'success' && <CheckCircle2 size={16} />}
                        {toast.type === 'error' && <AlertTriangle size={16} />}
                        {toast.type === 'info' && <Info size={16} />}
                    </div>
                    <div className="flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest mb-1 opacity-70">
                            {toast.type}
                        </p>
                        <p className="text-xs font-pixel leading-tight">
                            {toast.message}
                        </p>
                    </div>
                    <button onClick={() => removeToast(toast.id)} className="hover:bg-black/20 p-0.5 rounded">
                        <X size={14} />
                    </button>
                </div>
            ))}
        </div>
    );
};
