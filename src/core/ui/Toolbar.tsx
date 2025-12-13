/**
 * Toolbar
 * DATAFLOW DEBUG: toolbar
 */
import React, { useState, useRef, useEffect } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';
import { createPortal } from 'react-dom';
import DebugIdTooltip from './dev/DebugIdTooltip';
import { useSafeAuth } from '../auth/AuthContext';
import { EventBus } from '../ecs/EventBus';
import { AssetCreationDialog } from './dialogs/AssetCreationDialog';
import { AssetLoaderDialog } from './dialogs/AssetLoaderDialog';
import { AssetManagerService } from '../services/AssetManagerService';
import { AdminPermissionsService } from '../services/AdminPermissionsService';

// ============================================================
// MODULE-LEVEL: DataflowServiceRegistry Callback
// Wird beim Import ausgeführt, NICHT in useEffect (das wäre zu spät)!
// ============================================================
DataflowServiceRegistry.registerTriggerCallback('toolbar', () => {
    console.log('[Toolbar] 🎯 MODULE-LEVEL TRIGGERED');
});

interface ToolbarProps {
    onSave: () => void;
    onLoad: () => void;
    onPreview: () => void;
    onExportHTML: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onLogout: () => void;
    onAdminClick: () => void;
    onDebugScrollbarClick: () => void;
    projectName: string;
    onProjectNameChange: (name: string) => void;
    isProjectLive: boolean;
    onIsProjectLiveChange: (isLive: boolean) => void;
    onHelpClick: () => void;
    saveStatus: 'idle' | 'dirty' | 'saving' | 'saved';
    onSettingsClick: () => void;
    onDeleteProject: () => void;
    isProjectLoaded: boolean;
    onOpenAssetLoader?: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
    onSave, 
    onLoad, 
    onPreview, 
    onExportHTML, 
    onUndo, 
    onRedo, 
    onLogout,
    onAdminClick,
    onDebugScrollbarClick,
    onDashboardClick,
    projectName,
    onProjectNameChange,
    isProjectLive,
    onIsProjectLiveChange,
    onHelpClick,
    saveStatus,
    onSettingsClick,
    onDeleteProject,
    isProjectLoaded,
    onOpenAssetLoader,
}) => {
    const auth = useSafeAuth();
    const user = auth?.user ?? null;

    // FIX: Appwrite uses labels for roles, not a roles array
    // Note: During HMR transitions, auth may be null - gracefully handle this
    const isTemplateAdmin = user?.labels?.some((label: string) => label === 'templateadmin' || label === 'template-admin') || false;
    const isSuperadmin = user?.labels?.includes('superadmin') || false;
    const isAdmin = isTemplateAdmin || user?.labels?.includes('admin') || isSuperadmin || false;

    const [isFileMenuOpen, setIsFileMenuOpen] = React.useState(false);
    const [isEditPopoverOpen, setIsEditPopoverOpen] = React.useState(false);
    const [isSaveDialogOpen, setIsSaveDialogOpen] = React.useState(false);
    const [draftName, setDraftName] = React.useState(projectName);
    const [draftLive, setDraftLive] = React.useState(isProjectLive);
    const fileMenuRef = React.useRef<HTMLDivElement>(null);
    const fileMenuButtonRef = React.useRef<HTMLButtonElement>(null);
    const fileMenuPortalRef = React.useRef<HTMLDivElement>(null);
    const [fileMenuPos, setFileMenuPos] = React.useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 180 });
    const editPopoverRef = React.useRef<HTMLDivElement>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = React.useState(false);
    
    // Asset Dialog States
    const [isAssetCreationDialogOpen, setIsAssetCreationDialogOpen] = React.useState(false);
    // const [isAssetLoaderDialogOpen, setIsAssetLoaderDialogOpen] = React.useState(false); // MOVED TO MAIN APP
    
    // Loaded Assets State
    const [loadedAssets, setLoadedAssets] = React.useState<string[]>([]);
    
    // Listen for asset:loaded and asset:unloaded events
    React.useEffect(() => {
        const updateLoadedAssets = () => {
            const assetManager = AssetManagerService.getInstance();
            const assets = assetManager.getLoadedAssets();
            setLoadedAssets(assets.map(a => a.name));
        };
        
        const eventBus = EventBus.getInstance();
        eventBus.subscribe('asset:loaded', updateLoadedAssets);
        eventBus.subscribe('asset:unloaded', updateLoadedAssets);
        
        // Initial load
        updateLoadedAssets();
        
        return () => {
            eventBus.unsubscribe('asset:loaded', updateLoadedAssets);
            eventBus.unsubscribe('asset:unloaded', updateLoadedAssets);
        };
    }, []);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const insideFileButton = fileMenuRef.current?.contains(target) || fileMenuButtonRef.current?.contains(target);
            const insideFileMenu = fileMenuPortalRef.current?.contains(target);
            if (!insideFileButton && !insideFileMenu) {
                setIsFileMenuOpen(false);
            }
            if (editPopoverRef.current && !editPopoverRef.current.contains(target)) {
                setIsEditPopoverOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' || e.key === 'Esc') {
                setIsFileMenuOpen(false);
                setIsEditPopoverOpen(false);
            }
        };

        if (isFileMenuOpen || isEditPopoverOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isFileMenuOpen, isEditPopoverOpen]);

    // Dataflow Debug: Registration moved to module-level for AUTO-QA compatibility    // Close Save dialog on ESC
    React.useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.key === 'Escape' || e.key === 'Esc') && isSaveDialogOpen) {
                setIsSaveDialogOpen(false);
            }
        };
        if (isSaveDialogOpen) {
            document.addEventListener('keydown', onKeyDown);
        }
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isSaveDialogOpen]);

    const openFileMenu = () => {
        if (fileMenuButtonRef.current) {
            const rect = fileMenuButtonRef.current.getBoundingClientRect();
            const viewportW = window.innerWidth;
            const minWidth = Math.max(180, Math.floor(rect.width));
            let left = Math.floor(rect.left);
            left = Math.max(8, Math.min(left, viewportW - minWidth - 8));
            const top = Math.floor(rect.bottom + 6);
            setFileMenuPos({ top, left, width: minWidth });
        }
        setIsFileMenuOpen(true);
    };
    
    const handleSaveAsClick = () => {
        // Open unified save dialog instead of immediate save
        setDraftName(projectName);
        setDraftLive(isProjectLive);
        setIsSaveDialogOpen(true);
        setIsFileMenuOpen(false);
    };

    const handleConfirmDelete = () => {
        onDeleteProject();
        setIsDeleteConfirmOpen(false);
        setIsEditPopoverOpen(false); // Close parent popover
    };

    const getSaveButtonState = () => {
        switch (saveStatus) {
            case 'saving':
                return { icon: '💾', style: { ...styles.iconButton, animation: 'pulse 1s ease-in-out infinite' }, label: 'Saving template...' };
            case 'saved':
                return { icon: '✅', style: { ...styles.iconButton, color: '#4CAF50' }, label: 'Template saved' };
            case 'dirty':
                return { icon: '💾', style: { ...styles.iconButton, color: '#ff9800' }, label: 'Save Template (Unsaved changes)' };
            case 'idle':
            default:
                return { icon: '💾', style: styles.iconButton, label: 'Save Template' };
        }
    };

    const { icon: saveIcon, style: saveButtonStyle, label: saveAriaLabel } = getSaveButtonState();

    return (
        <div id="toolbar" style={styles.toolbar}>
            <div ref={fileMenuRef} style={styles.fileMenuContainer}>
                <DebugIdTooltip debugId="toolbar-file-menu">
                    <button
                        id="toolbar-file-button"
                        ref={fileMenuButtonRef}
                        style={styles.button}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isFileMenuOpen) {
                                setIsFileMenuOpen(false);
                            } else {
                                openFileMenu();
                            }
                        }}
                        aria-haspopup="menu"
                        aria-expanded={isFileMenuOpen}
                    >
                        Datei
                    </button>
                </DebugIdTooltip>
                {isFileMenuOpen && createPortal(
                    <div
                        id="toolbar-file-backdrop"
                        role="presentation"
                        style={{ position: 'fixed', inset: 0, zIndex: 2147482999, background: 'transparent' }}
                        onClick={() => setIsFileMenuOpen(false)}
                    >
                        <div
                            id="toolbar-file-dropdown"
                            ref={fileMenuPortalRef}
                            role="menu"
                            style={{
                                position: 'fixed',
                                top: fileMenuPos.top,
                                left: fileMenuPos.left,
                                minWidth: `${fileMenuPos.width}px`,
                                backgroundColor: '#3a3a3a',
                                borderRadius: '4px',
                                border: '1px solid #555',
                                boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
                                zIndex: 2147483000,
                                padding: '0.5rem 0',
                                display: 'flex',
                                flexDirection: 'column',
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {isSuperadmin && (
                                <button
                                    className="toolbar-file-item"
                                    role="menuitem"
                                    style={styles.dropdownItem}
                                    onClick={() => { setIsAssetCreationDialogOpen(true); setIsFileMenuOpen(false); }}
                                    title="Create new Asset from current project"
                                >
                                    Create new Asset
                                </button>
                            )}
                            <button className="toolbar-file-item" role="menuitem" style={styles.dropdownItem} onClick={() => { handleSaveAsClick(); }}>
                                Create new Template
                            </button>
                            <div style={styles.dropdownDivider}></div>
                            {isSuperadmin && (
                                <button
                                    className="toolbar-file-item"
                                    role="menuitem"
                                    style={styles.dropdownItem}
                                    onClick={() => { setIsAssetCreationDialogOpen(true); setIsFileMenuOpen(false); }}
                                    title="Save current project as Asset"
                                >
                                    Save Asset
                                </button>
                            )}
                            {/* BUG-C FIX: Show Save Asset for Template-Admin if permitted */}
                            {!isSuperadmin && isAdmin && AdminPermissionsService.getInstance().hasPermission('canUseSaveAsAsset') && (
                                <button
                                    className="toolbar-file-item"
                                    role="menuitem"
                                    style={styles.dropdownItem}
                                    onClick={() => { setIsAssetCreationDialogOpen(true); setIsFileMenuOpen(false); }}
                                    title="Save current project as Asset (Template-Admin)"
                                >
                                    Save Asset
                                </button>
                            )}
                            <button className="toolbar-file-item" role="menuitem" style={styles.dropdownItem} onClick={() => { handleSaveAsClick(); }}>
                                Save Template
                            </button>
                            <div style={styles.dropdownDivider}></div>
                            {(isAdmin || isSuperadmin) && (
                                <button
                                    className="toolbar-file-item"
                                    role="menuitem"
                                    style={styles.dropdownItem}
                                    onClick={() => { onOpenAssetLoader?.(); setIsFileMenuOpen(false); }}
                                    title="Load and manage Asset Templates"
                                >
                                    Asset Manager
                                </button>
                            )}
                            <button className="toolbar-file-item" role="menuitem" style={styles.dropdownItem} onClick={() => { EventBus.getInstance().publish('template:manager:open'); setIsFileMenuOpen(false); }}>
                                Template Manager
                            </button>
                            <div style={styles.dropdownDivider}></div>
                            <button className="toolbar-file-item" role="menuitem" style={styles.dropdownItem} onClick={() => { onExportHTML(); setIsFileMenuOpen(false); }}>
                                Export HTML
                            </button>
                        </div>
                    </div>,
                    document.body
                )}
            </div>
            <div style={styles.divider}></div>
            <DebugIdTooltip debugId="toolbar-undo">
                <button style={{...styles.button, ...styles.iconButton}} onClick={onUndo} aria-label="Undo">↺</button>
            </DebugIdTooltip>
            <DebugIdTooltip debugId="toolbar-redo">
                <button style={{...styles.button, ...styles.iconButton}} onClick={onRedo} aria-label="Redo">↻</button>
            </DebugIdTooltip>
            <DebugIdTooltip debugId="toolbar-save">
                <button
                    id="toolbar-save-button"
                    style={{...styles.button, ...saveButtonStyle}}
                    onClick={() => {
                        setDraftName(projectName);
                        setDraftLive(isProjectLive);
                        setIsSaveDialogOpen(true);
                    }}
                    aria-label={saveAriaLabel}
                >
                    {saveIcon}
                </button>
            </DebugIdTooltip>

            {/* Asset action icons removed; use Datei menu entries */}
            
            <div style={styles.spacer}>
                <div id="toolbar-project-info" style={styles.projectInfoContainer}>
                    <span 
                        style={{...styles.statusIndicator, backgroundColor: isProjectLive ? '#4CAF50' : '#666'}}
                        title={isProjectLive ? 'Template is Live' : 'Template is not Live'}
                    />
                    <span id="toolbar-project-name-display" style={styles.projectNameDisplay}>{projectName}</span>
                    
                    {/* Loaded Assets Display */}
                    {loadedAssets.length > 0 && (
                        <div style={styles.loadedAssetsContainer}>
                            {loadedAssets.map((assetName, index) => (
                                <span key={index} style={styles.assetBadge} title={`Asset: ${assetName}`}>
                                    📦 {assetName}
                                </span>
                            ))}
                        </div>
                    )}
                    
                    <button 
                        id="toolbar-edit-project-button"
                        style={styles.editButton} 
                        onClick={(e) => { e.stopPropagation(); setIsEditPopoverOpen(true); }}
                        aria-label="Edit template name and status"
                    >
                        ✏️
                    </button>
                </div>
                {isEditPopoverOpen && createPortal(
                    <div id="toolbar-edit-backdrop" role="presentation" style={styles.modalOverlay} onClick={() => setIsEditPopoverOpen(false)}>
                        <div id="toolbar-edit-dialog" ref={editPopoverRef} style={styles.confirmModal} onClick={(e) => e.stopPropagation()}>
                            <h5 style={styles.popoverTitle}>Edit Template</h5>
                            <label style={styles.popoverLabel}>Template Name</label>
                            <input
                                id="toolbar-edit-template-name"
                                type="text"
                                value={projectName}
                                onChange={(e) => onProjectNameChange(e.target.value)}
                                style={styles.projectNameInput}
                            />
                            <label style={styles.popoverCheckboxLabel}>
                                <input 
                                    id="toolbar-edit-template-live"
                                    type="checkbox"
                                    checked={isProjectLive}
                                    onChange={(e) => onIsProjectLiveChange(e.target.checked)}
                                />
                                Set Template Live
                            </label>
                            <div style={styles.modalActions}>
                                <button style={styles.popoverButton} onClick={() => setIsEditPopoverOpen(false)}>Close</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </div>

            <DebugIdTooltip debugId="toolbar-live-preview">
                <button style={{...styles.button, ...styles.previewButton}} onClick={onPreview}>Live Preview</button>
            </DebugIdTooltip>
            
            {isAdmin && (
                <DebugIdTooltip debugId="toolbar-admin-area">
                    <button style={styles.button} onClick={onAdminClick}>Admin Bereich</button>
                </DebugIdTooltip>
            )}

            {isSuperadmin && (
                <DebugIdTooltip debugId="toolbar-debug-scrollbar">
                    <button style={{...styles.button, backgroundColor: '#856404', borderColor: '#a77f0a'}} onClick={onDebugScrollbarClick}>🐛 Debug</button>
                </DebugIdTooltip>
            )}

            <DebugIdTooltip debugId="toolbar-logout">
                <button style={styles.button} onClick={onLogout}>Logout</button>
            </DebugIdTooltip>

            <DebugIdTooltip debugId="toolbar-settings">
                <button style={{...styles.button, ...styles.iconButton}} onClick={onSettingsClick} aria-label="Open Settings">⚙️</button>
            </DebugIdTooltip>

            <DebugIdTooltip debugId="toolbar-help">
                <button style={{...styles.button, ...styles.helpButton}} onClick={onHelpClick} aria-label="Open Help Manual">?</button>
            </DebugIdTooltip>
            {isDeleteConfirmOpen && (
                <div id="toolbar-delete-backdrop" style={styles.modalOverlay}>
                   <div id="toolbar-delete-dialog" style={styles.confirmModal}>
                       <h5 style={styles.popoverTitle}>Confirm Deletion</h5>
                       <p style={styles.modalText}>Are you sure you want to permanently delete the template "{projectName}"? This action cannot be undone.</p>
                       <div style={styles.modalActions}>
                           <button onClick={() => setIsDeleteConfirmOpen(false)} style={styles.popoverButton}>Cancel</button>
                           <button onClick={handleConfirmDelete} style={{...styles.popoverButton, ...styles.deleteButton}}>
                               Confirm Delete
                           </button>
                       </div>
                   </div>
               </div>
           )}

            {isSaveDialogOpen && createPortal(
                <div
                    id="toolbar-save-backdrop"
                    role="presentation"
                    style={styles.modalOverlay}
                    // Intentionally do NOT close on outside click to avoid accidental dismiss during text selection
                >
                    <div id="toolbar-save-dialog" style={styles.confirmModal} onClick={(e) => e.stopPropagation()}>
                        <h5 style={styles.popoverTitle}>Save Template</h5>
                        <label style={styles.popoverLabel}>Template Name</label>
                        <input
                            id="toolbar-save-template-name"
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            style={styles.projectNameInput}
                        />
                        <label style={styles.popoverCheckboxLabel}>
                            <input
                                id="toolbar-save-template-live"
                                type="checkbox"
                                checked={draftLive}
                                onChange={(e) => setDraftLive(e.target.checked)}
                            />
                            Set Template Live
                        </label>
                        <div style={styles.modalActions}>
                            <button style={styles.popoverButton} onClick={() => setIsSaveDialogOpen(false)}>Cancel</button>
                            <button
                                style={{...styles.popoverButton, backgroundColor: '#007acc', border: '1px solid #005a99'}}
                                onClick={() => {
                                    onProjectNameChange(draftName);
                                    onIsProjectLiveChange(draftLive);
                                    onSave();
                                    setIsSaveDialogOpen(false);
                                }}
                            >
                                Save Template
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Asset Creation Dialog */}
            <AssetCreationDialog
                isOpen={isAssetCreationDialogOpen}
                onClose={() => setIsAssetCreationDialogOpen(false)}
                userRole={getUserRole(user)}
            />
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    toolbar: {
        display: 'flex',
        alignItems: 'center',
        padding: '0.5rem 1rem',
        backgroundColor: '#333333',
        borderBottom: '1px solid #444',
        gap: '0.75rem',
        flexShrink: 0,
        overflowX: 'auto',
    },
    button: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        transition: 'background-color 0.2s'
    },
    iconButton: {
        padding: '0.5rem',
        width: '40px',
        fontSize: '1.2rem',
        lineHeight: 1,
    },
    helpButton: {
        backgroundColor: '#007acc',
        color: 'white',
        border: '1px solid #005a99',
        borderRadius: '50%',
        width: '26px',
        height: '26px',
        padding: 0,
        fontSize: '1rem',
        fontWeight: 'bold',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 1,
    },
    divider: {
        width: '1px',
        height: '24px',
        backgroundColor: '#444',
    },
    spacer: {
        flex: 1,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'relative',
    },
    projectInfoContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        backgroundColor: '#2a2a2a',
        padding: '0.25rem 0.75rem',
        borderRadius: '4px',
        border: '1px solid #555',
    },
    statusIndicator: {
        width: '12px',
        height: '12px',
        borderRadius: '50%',
        border: '1px solid #222',
    },
    projectNameDisplay: {
        color: '#eee',
        fontSize: '0.9rem',
        maxWidth: '300px',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    loadedAssetsContainer: {
        display: 'flex',
        gap: '8px',
        marginLeft: '12px',
        alignItems: 'center',
    },
    assetBadge: {
        backgroundColor: '#2d5f2d',
        color: '#90ee90',
        padding: '4px 10px',
        borderRadius: '12px',
        fontSize: '0.75rem',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        whiteSpace: 'nowrap',
        border: '1px solid #3d7f3d',
    },
    editButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '1rem',
        padding: '0.25rem',
        lineHeight: 1,
    },
    editPopover: {
        position: 'absolute',
        top: 'calc(100% + 10px)',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: '#3a3a3a',
        borderRadius: '6px',
        border: '1px solid #555',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
        zIndex: 110,
        padding: '1rem',
        width: '300px',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
    },
    popoverTitle: {
        margin: '0 0 0.5rem 0',
        fontSize: '1rem',
        color: '#eee',
        borderBottom: '1px solid #555',
        paddingBottom: '0.5rem',
    },
    popoverLabel: {
        fontSize: '0.8rem',
        color: '#aaa',
        marginBottom: '-0.5rem',
    },
    popoverCheckboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.9rem',
        color: '#ccc',
    },
    projectNameInput: {
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '4px',
        padding: '0.5rem',
        fontSize: '0.9rem',
        width: '100%',
        boxSizing: 'border-box',
    },
    popoverButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1rem',
        borderRadius: '4px',
        cursor: 'pointer',
        marginTop: '0.5rem',
    },
    deleteButton: {
        backgroundColor: '#c0392b',
        border: '1px solid #9e2b25',
    },
    disabledButton: {
        backgroundColor: '#444',
        color: '#888',
        cursor: 'not-allowed',
    },
    previewButton: {
        backgroundColor: '#007acc',
    },
    fileMenuContainer: {
        position: 'relative',
    },
    dropdownMenu: {
        position: 'absolute',
        top: 'calc(100% + 5px)',
        left: 0,
        backgroundColor: '#3a3a3a',
        borderRadius: '4px',
        border: '1px solid #555',
        boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
        zIndex: 100,
        padding: '0.5rem 0',
        minWidth: '180px',
        display: 'flex',
        flexDirection: 'column',
    },
    dropdownItem: {
        backgroundColor: 'transparent',
        border: 'none',
        color: '#eee',
        padding: '0.75rem 1rem',
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    dropdownDivider: {
        height: '1px',
        backgroundColor: '#555',
        margin: '0.5rem 0',
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1003,
    },
    confirmModal: {
        backgroundColor: '#3a3a3a',
        padding: '1.5rem',
        borderRadius: '8px',
        border: '1px solid #555',
        boxShadow: '0 5px 15px rgba(0,0,0,0.4)',
        width: '400px',
    },
    modalText: {
        color: '#ccc',
        marginBottom: '1.5rem',
    },
    modalActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
    },
};

// Helper: Get user role for Asset Dialog
const getUserRole = (user: any): 'superadmin' | 'template-admin' | 'end-user' => {
    const labels: string[] = user?.labels || [];
    if (labels.includes('superadmin')) return 'superadmin';
    if (labels.some(label => label === 'templateadmin' || label === 'template-admin' || label === 'admin')) return 'template-admin';
    return 'end-user';
};

export default Toolbar;
