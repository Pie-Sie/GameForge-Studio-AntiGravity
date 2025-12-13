import React from 'react';
import { DialogStyles } from './DialogStyles';

export interface DeleteConfirmDialogProps {
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Generic reusable confirmation dialog for delete operations
 * Replaces window.confirm() with custom modal
 * Used by LoadDialog and other components
 */
export const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({
    title,
    message,
    onConfirm,
    onCancel,
}) => {
    return (
        <div style={DialogStyles.overlay}>
            <div style={DialogStyles.modal}>
                <h3 style={DialogStyles.title}>{title}</h3>
                <p style={{ color: '#ccc', fontSize: '14px', marginBottom: '20px' }}>
                    {message}
                </p>
                <div style={DialogStyles.actions}>
                    <button style={DialogStyles.cancelButton} onClick={onCancel}>
                        Cancel
                    </button>
                    <button style={DialogStyles.dangerButton} onClick={onConfirm}>
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
};
