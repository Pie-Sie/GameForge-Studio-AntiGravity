import React, { useState, useEffect, useRef } from 'react';
import { FrameConfig } from '../rendering/Renderer';
import { devicePresets } from './SettingsPanel';
import LoadWindowDialog from './LoadWindowDialog';
import { WindowDesignSummary } from '../services/WindowDefinitionService';
import { userSessionService } from '../services/UserSessionService';

interface ViewportControlsProps {
    frameConfig: FrameConfig;
    onFrameConfigChange: (newConfig: Partial<FrameConfig>) => void;
    activeLayoutKey: string;
    onLayoutSwitch: (layoutKey: string) => void;
    onSave: () => void;
    // Windows View (optional)
    isWindowsView?: boolean;
    savedDesigns?: { id: string; name: string }[];
    selectedSavedDesignId?: string;
    onSelectSavedDesignId?: (id: string) => void;
    onWindowSave?: () => void;
    onWindowSaveAs?: () => void;
    onWindowLoad?: () => void;
    onWindowDelete?: () => void;
    onWindowExport?: () => void; // NEW: Export design as .zip
    onOpenDesignManager?: () => void;
    // Main View Type (for conditional UI)
    mainView?: 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';
}

const presetToLayoutKey: Record<string, string> = {
    'Desktop': 'desktop',
    'Tablet': 'tablet',
    'Mobile': 'mobile',
};

const layoutKeyToPresetName: Record<string, string> = {
    'desktop': 'Desktop',
    'tablet': 'Tablet',
    'mobile': 'Mobile',
    'default': 'Desktop',
};


const ViewportControls: React.FC<ViewportControlsProps> = ({ frameConfig, onFrameConfigChange, activeLayoutKey, onLayoutSwitch, onSave, isWindowsView = false, savedDesigns = [], selectedSavedDesignId, onSelectSavedDesignId, onWindowSave, onWindowSaveAs, onWindowLoad, onWindowDelete, onWindowExport, onOpenDesignManager, mainView }) => {
    const [favoriteLayout, setFavoriteLayout] = useState(() => localStorage.getItem(userSessionService.getStorageKey('gameforge-favorite-layout')));

    const handleSetFavorite = () => {
        localStorage.setItem(userSessionService.getStorageKey('gameforge-favorite-layout'), activeLayoutKey);
        setFavoriteLayout(activeLayoutKey);
    };

    const isFavorite = activeLayoutKey === favoriteLayout;

    const handleFrameValueChange = (key: keyof FrameConfig, value: any) => {
        onFrameConfigChange({ [key]: value });
    };

    // Local dialog state for "Load Window Dialog"
    const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false);

    const handleLoadWindowFromDialog = (designId: string) => {
        onSelectSavedDesignId?.(designId);
        // Note: The actual loading logic is handled by parent (WindowEditorPanel)
    };

    const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const presetName = e.target.value;
        const layoutKey = presetToLayoutKey[presetName] || 'desktop';
        onLayoutSwitch(layoutKey);

        const selectedPreset = devicePresets.find(p => p.name === presetName);
        if (selectedPreset) {
            onFrameConfigChange({
                isVisible: true,
                width: selectedPreset.width,
                height: selectedPreset.height,
                orientation: selectedPreset.width > selectedPreset.height ? 'landscape' : 'portrait'
            });
        } else {
            onFrameConfigChange({ isVisible: false });
        }
    };

    const handleOrientationToggle = () => {
        const newOrientation = frameConfig.orientation === 'landscape' ? 'portrait' : 'landscape';
        handleFrameValueChange('orientation', newOrientation);
    };

    const selectedValue = layoutKeyToPresetName[activeLayoutKey] || 'Desktop';

    // State for Daten-Menu dropdown
    const [isDatenMenuOpen, setIsDatenMenuOpen] = useState(false);
    const [hoveredItem, setHoveredItem] = useState<string | null>(null);
    const datenMenuRef = useRef<HTMLDivElement>(null);

    // Close Daten-Menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (datenMenuRef.current && !datenMenuRef.current.contains(e.target as Node)) {
                setIsDatenMenuOpen(false);
            }
        };
        if (isDatenMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isDatenMenuOpen]);

    return (
        <div style={styles.container}>
            {/* DATEN-MENU (Save/Load/Export) - NUR IN WINDOWS VIEW */}
            {isWindowsView && (
                <div style={styles.controlGroup} ref={datenMenuRef}>
                    <button
                        onClick={() => setIsDatenMenuOpen(!isDatenMenuOpen)}
                        style={styles.menuButton}
                        title="Daten Menu"
                    >
                        Daten {isDatenMenuOpen ? '▲' : '▼'}
                    </button>
                    {isDatenMenuOpen && (
                        <div style={styles.dropdownMenu}>
                            <div
                                style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'save-project' ? '#3e3e42' : 'transparent' }}
                                onClick={() => { onSave(); setIsDatenMenuOpen(false); }}
                                onMouseEnter={() => setHoveredItem('save-project')}
                                onMouseLeave={() => setHoveredItem(null)}
                            >
                                Save Project
                            </div>
                            {isWindowsView && (
                                <>
                                    <div style={styles.dropdownDivider}></div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'load' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { setIsLoadDialogOpen(true); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('load')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Load Window
                                    </div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'save-window' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { onWindowSave?.(); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('save-window')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Save
                                    </div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'save-as' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { onWindowSaveAs?.(); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('save-as')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Save As...
                                    </div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'export' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { onWindowExport?.(); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('export')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Export Design
                                    </div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'delete' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { onWindowDelete?.(); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('delete')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Delete Window
                                    </div>
                                    <div
                                        style={{ ...styles.dropdownItem, backgroundColor: hoveredItem === 'manage-designs' ? '#3e3e42' : 'transparent' }}
                                        onClick={() => { onOpenDesignManager?.(); setIsDatenMenuOpen(false); }}
                                        onMouseEnter={() => setHoveredItem('manage-designs')}
                                        onMouseLeave={() => setHoveredItem(null)}
                                    >
                                        Manage Designs
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            )}
            {!isWindowsView && mainView !== 'logic-graph' && (
                <>
                    <div style={styles.divider}></div>
                    <div style={styles.controlGroup}>
                        <label htmlFor="preset-select" style={styles.label}>Device:</label>
                        <select id="preset-select" onChange={handlePresetChange} value={selectedValue} style={styles.select}>
                            {devicePresets.map((preset) => (
                                <option key={preset.name} value={preset.name}>
                                    {preset.name}
                                </option>
                            ))}
                        </select>
                        <button onClick={handleSetFavorite} style={isFavorite ? { ...styles.favButton, ...styles.favButtonActive } : styles.favButton} aria-label="Set as favorite device">
                            {isFavorite ? 'Fav' : 'Fav'}
                        </button>
                    </div>
                </>
            )}
            {isWindowsView && (
                <>
                    <div style={styles.divider}></div>
                    <div style={{ ...styles.controlGroup, position: 'relative' as const }}>
                        <label htmlFor="saved-window-select" style={styles.label}>Window:</label>
                        <select
                            id="saved-window-select"
                            value={selectedSavedDesignId || ''}
                            onChange={(e) => onSelectSavedDesignId && onSelectSavedDesignId(e.target.value)}
                            style={styles.select}
                        >
                            <option value="">— Select —</option>
                            {savedDesigns.map(d => (
                                <option key={d.id} value={d.id}>{d.name}</option>
                            ))}
                        </select>
                        <button onClick={onWindowSave} style={styles.saveButton} title="Save Current Window">
                            Save
                        </button>
                        <button onClick={onWindowLoad} style={styles.loadButton} title="Load Selected Window">
                            Load
                        </button>
                    </div>
                </>
            )}

            {/* Load Window Dialog */}
            {isLoadDialogOpen && (
                <LoadWindowDialog
                    savedDesigns={savedDesigns as WindowDesignSummary[]}
                    onLoad={handleLoadWindowFromDialog}
                    onClose={() => setIsLoadDialogOpen(false)}
                />
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        display: 'flex',
        alignItems: 'center',
        gap: '1.5rem',
        flexShrink: 0,
    },
    controlGroup: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        position: 'relative' as const,
    },
    label: {
        color: '#ccc',
        fontSize: '0.85rem',
    },
    select: {
        backgroundColor: '#333',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.2rem 0.4rem',
        fontSize: '0.8rem',
    },
    favButton: {
        background: 'none',
        border: 'none',
        color: '#999',
        fontSize: '1.5rem',
        cursor: 'pointer',
        padding: '0 8px',
        lineHeight: 1,
    },
    favButtonActive: {
        color: '#ffc107',
    },
    toggleButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.2rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        textTransform: 'capitalize',
    },
    divider: {
        width: '1px',
        height: '24px',
        backgroundColor: '#444',
        marginLeft: '0.5rem',
        marginRight: '0.5rem',
    },
    menuButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.4rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.85rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.3rem',
        position: 'relative' as const,
        zIndex: 1,
    },
    dropdownMenu: {
        position: 'absolute' as const,
        top: 'calc(100% + 0.5rem)',
        left: 0,
        backgroundColor: '#2b2b2b',
        border: '1px solid #555',
        borderRadius: '4px',
        boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
        zIndex: 10000,
        minWidth: '200px',
    },
    dropdownItem: {
        padding: '0.6rem 1rem',
        cursor: 'pointer',
        color: '#eee',
        fontSize: '0.85rem',
        borderBottom: '1px solid #333',
        transition: 'background-color 0.2s',
        userSelect: 'none' as const,
    },
    dropdownDivider: {
        height: '1px',
        backgroundColor: '#555',
        margin: '0.25rem 0',
    },
    iconButton: {
        backgroundColor: 'rgba(45, 45, 45, 0.75)',
        border: 'none',
        color: '#eee',
        cursor: 'pointer',
        borderRadius: '4px',
        fontSize: '1.2rem',
        width: '36px',
        height: '36px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        transition: 'background-color 0.2s'
    },
    smallButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.2rem 0.6rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    saveButton: {
        backgroundColor: '#2d7a3e',
        color: '#fff',
        border: '1px solid #338f4a',
        padding: '0.2rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    loadButton: {
        backgroundColor: '#2d5b8a',
        color: '#fff',
        border: '1px solid #336b9f',
        padding: '0.2rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    smallButtonDanger: {
        backgroundColor: '#7a2d2d',
        color: '#fff',
        border: '1px solid #8a3d3d',
        padding: '0.2rem 0.6rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    smallButtonAccent: {
        backgroundColor: '#2d5b8a',
        color: '#fff',
        border: '1px solid #336b9f',
        padding: '0.2rem 0.6rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    // Reuse styles from Toolbar for modal/popup look
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
    },
    confirmModal: {
        backgroundColor: '#2b2b2b',
        border: '1px solid #444',
        borderRadius: '6px',
        padding: '1rem',
        minWidth: '320px',
        color: '#eee',
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)'
    },
    popoverTitle: {
        margin: '0 0 0.75rem 0',
        fontSize: '1rem',
        color: '#fff'
    },
    popoverLabel: {
        fontSize: '0.85rem',
        color: '#ccc',
        marginTop: '0.5rem'
    },
    projectNameInput: {
        width: '100%',
        backgroundColor: '#333',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.3rem 0.5rem',
        fontSize: '0.85rem',
        boxSizing: 'border-box' as any
    },
    modalActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.5rem',
        marginTop: '0.75rem'
    },
    popoverButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.3rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.85rem',
    }
};

export default ViewportControls;
