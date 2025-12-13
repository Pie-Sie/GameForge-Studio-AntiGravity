import React from 'react';
import { DialogStyles, handleDialogInputKeyDown } from './DialogStyles';

export interface CreateGroupDialogProps {
    newGroupName: string;
    setNewGroupName: (name: string) => void;
    createGroupNodeIds: string[];
    onClose: () => void;
    onCreate: () => void;
}

/**
 * Dialog for creating a new group from selected nodes
 * Triggered from context menu "Create Group" action
 */
export const CreateGroupDialog: React.FC<CreateGroupDialogProps> = ({
    newGroupName,
    setNewGroupName,
    createGroupNodeIds,
    onClose,
    onCreate,
}) => {
    const handleSubmit = () => {
        if (newGroupName.trim()) {
            onCreate();
        }
    };
    
    return (
        <div style={DialogStyles.overlay}>
            <div style={DialogStyles.modalCustomWidth('400px')}>
                <h3 style={DialogStyles.title}>📦 Create Group</h3>
                
                <div style={DialogStyles.fieldContainer}>
                    <div>
                        <label style={DialogStyles.label}>Group Name *</label>
                        <input 
                            type="text" 
                            value={newGroupName} 
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="e.g. HP System"
                            autoFocus
                            style={DialogStyles.input}
                            onKeyDown={(e) => {
                                handleDialogInputKeyDown(e);
                                
                                if (e.key === 'Enter' && newGroupName.trim()) {
                                    handleSubmit();
                                }
                            }}
                        />
                    </div>
                    
                    <div style={DialogStyles.infoText}>
                        ℹ️ {createGroupNodeIds.length} nodes will be grouped
                    </div>
                </div>
                
                <div style={DialogStyles.actions}>
                    <button style={DialogStyles.cancelButton} onClick={onClose}>
                        Cancel
                    </button>
                    <button
                        style={newGroupName.trim() ? DialogStyles.primaryButton : DialogStyles.disabledButton}
                        onClick={handleSubmit}
                        disabled={!newGroupName.trim()}
                    >
                        Create Group
                    </button>
                </div>
            </div>
        </div>
    );
};
