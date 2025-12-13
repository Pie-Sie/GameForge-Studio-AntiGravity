import React from 'react';
import { DialogStyles, handleDialogInputKeyDown } from './DialogStyles';

export interface RenameGroupDialogProps {
    renameGroupName: string;
    setRenameGroupName: (name: string) => void;
    renameGroupId: string | null;
    onClose: () => void;
    onRename: () => void;
}

/**
 * Dialog for renaming an existing group
 * Triggered from group context menu "Rename Group" action
 */
export const RenameGroupDialog: React.FC<RenameGroupDialogProps> = ({
    renameGroupName,
    setRenameGroupName,
    renameGroupId,
    onClose,
    onRename,
}) => {
    const handleSubmit = () => {
        if (renameGroupName.trim() && renameGroupId) {
            onRename();
        }
    };
    
    return (
        <div style={DialogStyles.overlay}>
            <div style={DialogStyles.modalCustomWidth('400px')}>
                <h3 style={DialogStyles.title}>✏️ Rename Group</h3>
                
                <div style={DialogStyles.fieldContainer}>
                    <div>
                        <label style={DialogStyles.label}>Group Name *</label>
                        <input 
                            type="text" 
                            value={renameGroupName} 
                            onChange={(e) => setRenameGroupName(e.target.value)}
                            placeholder="e.g. HP System"
                            autoFocus
                            style={DialogStyles.input}
                            onKeyDown={(e) => {
                                handleDialogInputKeyDown(e);
                                
                                if (e.key === 'Enter' && renameGroupName.trim()) {
                                    handleSubmit();
                                }
                            }}
                        />
                    </div>
                </div>
                
                <div style={DialogStyles.actions}>
                    <button style={DialogStyles.cancelButton} onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        style={renameGroupName.trim() ? DialogStyles.primaryButton : DialogStyles.disabledButton}
                        onClick={handleSubmit}
                        disabled={!renameGroupName.trim()}
                    >
                        Rename Group
                    </button>
                </div>
            </div>
        </div>
    );
};
