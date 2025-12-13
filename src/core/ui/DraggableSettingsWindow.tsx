import React, { useState, useRef, useEffect, ReactNode } from 'react';
import BooleanCheckbox from './inputs/BooleanCheckbox';
import NumberInput from './inputs/NumberInput';
// FIX: Corrected the import path for AppSettings from the root index to the data types definition file.
import { AppSettings } from '../data/types';


interface DraggableSettingsWindowProps {
    isOpen: boolean;
    onClose: () => void;
    children?: ReactNode;
    settings: AppSettings;
    onSettingsChange: (newSettings: AppSettings) => void;
    profiles: Record<string, AppSettings>;
    activeProfile: string;
    onProfileChange: (profileName: string) => void;
    onSaveNewProfile: (profileName: string) => void;
    onDeleteProfile: (profileName: string) => void;
}

type Category = 'Editor' | 'Saving & Automation';

const DraggableSettingsWindow: React.FC<DraggableSettingsWindowProps> = ({ 
    isOpen, 
    onClose, 
    children, 
    settings, 
    onSettingsChange,
    profiles,
    activeProfile,
    onProfileChange,
    onSaveNewProfile,
    onDeleteProfile 
}) => {
    const [position, setPosition] = useState({ x: 100, y: 100 });
    const [isDragging, setIsDragging] = useState(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const windowRef = useRef<HTMLDivElement>(null);
    const [activeCategory, setActiveCategory] = useState<Category>('Saving & Automation');
    
    // State for the custom "Save As" modal
    const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState(false);
    const [newProfileName, setNewProfileName] = useState('');

    const [localSettings, setLocalSettings] = useState<AppSettings>(settings);
    
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

    useEffect(() => {
        // When the settings prop changes (e.g., from profile switch), reset local state
        setLocalSettings(settings);
    }, [settings]);

    const handleLocalChange = (setting: keyof AppSettings, value: boolean | number) => {
        setLocalSettings(prev => ({ ...prev, [setting]: value }));
    };
    
    const isDirty = JSON.stringify(localSettings) !== JSON.stringify(settings);

    const handleSaveChanges = () => {
        onSettingsChange(localSettings);
    };

    const handleRevertChanges = () => {
        setLocalSettings(settings);
    };


    useEffect(() => {
        // Center the window when it opens
        if (isOpen && windowRef.current) {
            const { innerWidth, innerHeight } = window;
            const { clientWidth, clientHeight } = windowRef.current;
            setPosition({
                x: (innerWidth - clientWidth) / 2,
                y: (innerHeight - clientHeight) / 3,
            });
        }
    }, [isOpen]);


    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!windowRef.current) return;
        // Only allow dragging from the header
        if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
            setIsDragging(true);
            const rect = windowRef.current.getBoundingClientRect();
            dragOffset.current = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
            };
            e.preventDefault();
        }
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragOffset.current.x,
            y: e.clientY - dragOffset.current.y,
        });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);
    
    const handleSaveAs = () => {
        setNewProfileName(`Copy of ${activeProfile}`);
        setIsSaveAsModalOpen(true);
    };
    
    const handleConfirmSaveAs = () => {
        if (newProfileName.trim()) {
            onSaveNewProfile(newProfileName.trim());
        }
        setIsSaveAsModalOpen(false);
    };


    const handleDelete = () => {
        setIsDeleteConfirmOpen(true);
    };
    
    const handleConfirmDelete = () => {
        onDeleteProfile(activeProfile);
        setIsDeleteConfirmOpen(false);
    };

    if (!isOpen) {
        return null;
    }

    const renderContent = () => {
        switch (activeCategory) {
            case 'Saving & Automation':
                return (
                    <>
                        <div style={styles.settingGroup}>
                            <h4 style={styles.groupHeader}>Saving</h4>
                            <div style={styles.settingItem}>
                                <BooleanCheckbox
                                    label="Enable Auto-Save"
                                    value={localSettings.autoSave}
                                    onChange={(val) => handleLocalChange('autoSave', val)}
                                />
                            </div>
                            <div style={styles.settingItem}>
                                <BooleanCheckbox
                                    label="Show Save Notifications"
                                    value={localSettings.showSaveNotifications}
                                    onChange={(val) => handleLocalChange('showSaveNotifications', val)}
                                />
                            </div>
                        </div>
                        <div style={styles.settingGroup}>
                             <h4 style={styles.groupHeader}>Automation</h4>
                             <div style={styles.settingItem}>
                                <NumberInput
                                     label="Time Interval (seconds)"
                                     value={localSettings.automationInterval}
                                     onChange={(val) => handleLocalChange('automationInterval', val)}
                                 />
                             </div>
                        </div>
                    </>
                );
            case 'Editor':
            default:
                return (
                     <div style={styles.settingGroup}>
                        <h4 style={styles.groupHeader}>Editor Settings</h4>
                        <p>General editor settings will be displayed here.</p>
                    </div>
                );
        }
    };
    
    const categories: Category[] = ['Editor', 'Saving & Automation'];
    const isDefaultProfile = ['Default', 'Performance', 'Safe Mode'].includes(activeProfile);

    return (
        <>
            <div
                ref={windowRef}
                style={{ ...styles.window, top: `${position.y}px`, left: `${position.x}px` }}
                onMouseDown={handleMouseDown}
            >
                <div
                    style={styles.header}
                    data-drag-handle
                >
                    <span style={styles.title}>Settings</span>
                    <button onClick={onClose} style={styles.closeButton} aria-label="Close settings">
                        &times;
                    </button>
                </div>
                <div style={styles.mainContent}>
                    <div style={styles.sidebar}>
                        <div style={styles.profileSection}>
                            <label style={styles.profileLabel}>Settings Profile</label>
                            <select value={activeProfile} onChange={(e) => onProfileChange(e.target.value)} style={styles.profileSelect}>
                                {Object.keys(profiles).map(name => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                            <div style={styles.profileActions}>
                                <button onClick={handleSaveAs} style={styles.profileButton}>Save As...</button>
                                <button 
                                    onClick={handleDelete} 
                                    disabled={isDefaultProfile} 
                                    style={isDefaultProfile ? {...styles.profileButton, ...styles.profileButtonDisabled} : styles.profileButton}
                                    title={isDefaultProfile ? "Cannot delete default profiles" : "Delete current profile"}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                        <div style={styles.divider} />

                        {categories.map(cat => (
                             <button 
                                key={cat}
                                onClick={() => setActiveCategory(cat)}
                                style={activeCategory === cat ? {...styles.sidebarButton, ...styles.sidebarButtonActive} : styles.sidebarButton}
                             >
                                {cat}
                             </button>
                        ))}
                    </div>
                    <div style={styles.content}>
                        {renderContent()}
                        {children}
                    </div>
                </div>
                 <div style={styles.footer}>
                    <button onClick={handleRevertChanges} disabled={!isDirty} style={isDirty ? styles.footerButton : {...styles.footerButton, ...styles.footerButtonDisabled}}>
                        Revert
                    </button>
                    <button onClick={handleSaveChanges} disabled={!isDirty} style={isDirty ? {...styles.footerButton, ...styles.saveButton} : {...styles.footerButton, ...styles.footerButtonDisabled}}>
                        Save Changes
                    </button>
                </div>
            </div>
            {isSaveAsModalOpen && (
                 <div style={styles.modalOverlay} onClick={() => setIsSaveAsModalOpen(false)}>
                    <div style={styles.saveAsModal} onClick={(e) => e.stopPropagation()}>
                        <h4 style={styles.modalHeader}>Save New Profile</h4>
                        <input
                            type="text"
                            value={newProfileName}
                            onChange={(e) => setNewProfileName(e.target.value)}
                            style={styles.modalInput}
                            autoFocus
                        />
                        <div style={styles.modalActions}>
                            <button onClick={() => setIsSaveAsModalOpen(false)} style={styles.modalButton}>Cancel</button>
                            <button onClick={handleConfirmSaveAs} style={{...styles.modalButton, ...styles.modalSaveButton}}>Save</button>
                        </div>
                    </div>
                </div>
            )}
            {isDeleteConfirmOpen && (
                <div style={styles.modalOverlay} onClick={() => setIsDeleteConfirmOpen(false)}>
                   <div style={styles.saveAsModal} onClick={(e) => e.stopPropagation()}>
                       <h4 style={styles.modalHeader}>Confirm Deletion</h4>
                       <p style={styles.modalText}>Are you sure you want to delete the profile "{activeProfile}"?</p>
                       <div style={styles.modalActions}>
                           <button onClick={() => setIsDeleteConfirmOpen(false)} style={styles.modalButton}>Cancel</button>
                           <button onClick={handleConfirmDelete} style={{...styles.modalButton, ...styles.modalDeleteButton}}>Confirm Delete</button>
                       </div>
                   </div>
               </div>
           )}
        </>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    window: {
        position: 'fixed',
        width: '600px',
        minHeight: '450px',
        backgroundColor: '#2a2a2a',
        borderRadius: '8px',
        border: '1px solid #444',
        boxShadow: '0 8px 25px rgba(0, 0, 0, 0.4)',
        zIndex: 1002,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden', // Prevent content from spilling out
    },
    header: {
        padding: '0.75rem 1rem',
        backgroundColor: '#3a3a3a',
        cursor: 'move',
        userSelect: 'none',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopLeftRadius: '8px',
        borderTopRightRadius: '8px',
        borderBottom: '1px solid #444',
        flexShrink: 0,
    },
    title: {
        fontWeight: 'bold',
        color: '#eee',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '1.5rem',
        lineHeight: 1,
        padding: '0 0.5rem',
    },
    mainContent: {
        display: 'flex',
        flex: 1,
        minHeight: 0, // Allow flex children to shrink
    },
    sidebar: {
        width: '180px',
        backgroundColor: '#333',
        padding: '0.5rem',
        borderRight: '1px solid #444',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    },
    sidebarButton: {
        width: '100%',
        padding: '0.75rem',
        border: 'none',
        backgroundColor: 'transparent',
        color: '#ccc',
        textAlign: 'left',
        cursor: 'pointer',
        borderRadius: '4px',
        fontSize: '0.9rem',
    },
    sidebarButtonActive: {
        backgroundColor: '#007acc',
        color: 'white',
        fontWeight: 'bold',
    },
    content: {
        padding: '1.5rem',
        color: '#ccc',
        flex: 1,
        overflowY: 'auto',
    },
    settingGroup: {
        marginBottom: '1.5rem',
    },
    groupHeader: {
        margin: '0 0 1rem 0',
        color: '#ccc',
        fontSize: '1.2rem',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
    },
    settingItem: {
        marginBottom: '1rem',
        padding: '0.75rem',
        backgroundColor: '#333',
        borderRadius: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    profileSection: {
        padding: '0.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
    },
    profileLabel: {
        fontSize: '0.8rem',
        color: '#999',
        marginBottom: '0.25rem',
        padding: '0 0.25rem'
    },
    profileSelect: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
    },
    profileActions: {
        display: 'flex',
        gap: '0.5rem',
        marginTop: '0.5rem'
    },
    profileButton: {
        flex: 1,
        padding: '0.5rem',
        backgroundColor: '#555',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer'
    },
    profileButtonDisabled: {
        backgroundColor: '#444',
        color: '#888',
        cursor: 'not-allowed',
    },
    divider: {
        height: '1px',
        backgroundColor: '#444',
        margin: '0.5rem 0',
    },
    footer: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
        padding: '1rem',
        backgroundColor: '#3a3a3a',
        borderTop: '1px solid #444',
        flexShrink: 0,
    },
    footerButton: {
        padding: '0.5rem 1rem',
        border: '1px solid #666',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    footerButtonDisabled: {
        backgroundColor: '#444',
        color: '#888',
        cursor: 'not-allowed',
        border: '1px solid #555',
    },
    saveButton: {
        backgroundColor: '#007acc',
        color: 'white',
        border: '1px solid #005a99',
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1003,
    },
    saveAsModal: {
        backgroundColor: '#3a3a3a',
        padding: '1.5rem',
        borderRadius: '8px',
        border: '1px solid #555',
        boxShadow: '0 5px 15px rgba(0,0,0,0.4)',
        width: '350px',
    },
    modalHeader: {
        margin: '0 0 1rem 0',
        color: '#eee',
    },
    modalText: {
        color: '#ccc',
        marginBottom: '1.5rem',
    },
    modalInput: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        boxSizing: 'border-box',
        marginBottom: '1rem',
    },
    modalActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.5rem',
    },
    modalButton: {
        padding: '0.5rem 1rem',
        backgroundColor: '#555',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer'
    },
    modalSaveButton: {
        backgroundColor: '#007acc',
        border: '1px solid #005a99',
    },
    modalDeleteButton: {
        backgroundColor: '#c0392b',
        border: '1px solid #9e2b25',
    }
};

export default DraggableSettingsWindow;
