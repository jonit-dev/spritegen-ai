
import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { useUIStore } from '../store/useUIStore';

export const ConfirmationModal: React.FC = () => {
    const { confirmation, closeConfirmation } = useUIStore();

    if (!confirmation) return null;

    const { title, message, variant = 'info', confirmLabel = 'Confirm', onConfirm } = confirmation;

    const handleConfirm = () => {
        onConfirm();
        closeConfirmation();
    };

    return (
        <Modal
            isOpen={!!confirmation}
            onClose={closeConfirmation}
            title={
                <div className={`flex items-center gap-2 ${variant === 'danger' ? 'text-red-400' : 'text-[#5b6ee1]'}`}>
                    {variant === 'danger' ? <AlertTriangle size={16} /> : <Info size={16} />}
                    {title}
                </div>
            }
            className="max-w-sm z-[60]" // Higher z-index to sit above other modals
            footer={
                <>
                    <Button variant="secondary" onClick={closeConfirmation}>
                        Cancel
                    </Button>
                    <Button 
                        variant={variant === 'danger' ? 'danger' : 'primary'} 
                        onClick={handleConfirm}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="p-4 text-sm text-gray-300 leading-relaxed">
                {message}
            </div>
        </Modal>
    );
};
