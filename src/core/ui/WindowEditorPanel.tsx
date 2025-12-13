/**
 * WindowEditorPanel
 * DATAFLOW DEBUG: window-editor-panel
 */
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('window-editor-panel', () => {
    console.log('[WindowEditorPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

import TabSystem, { Tab } from './TabSystem';
import { EventBus } from '../ecs/EventBus';
import UIEditorPanel, { SectionData, WidgetData, ColumnData } from './UIEditorPanel';
import { FrameConfig } from '../rendering/Renderer';
import WidgetPicker from './WidgetPicker';
import { WindowDesign } from '../project/IProject';
import { WidgetRegistry } from '../services/WidgetRegistry';

interface WindowEditorPanelProps {
    activeMainView: 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';
    windowDesigns: Record<string, WindowDesign>;
    activeDesignId: string | null;
    onDesignsChange: React.Dispatch<React.SetStateAction<Record<string, WindowDesign>>>;
    onActiveDesignIdChange: React.Dispatch<React.SetStateAction<string | null>>;
}

const defaultFrameConfig: FrameConfig = {
    isVisible: true,
    width: 800,
    height: 600,
    color: 0x666666,
    orientation: 'landscape',
    autoHeight: false,
};

const WindowEditorPanel: React.FC<WindowEditorPanelProps> = ({ 
    activeMainView,
    windowDesigns,
    activeDesignId,
    onDesignsChange,
    onActiveDesignIdChange,
}) => {
    const widgetManifest = useMemo(() => ({ widgets: WidgetRegistry.getAllManifests() }), []);
    // Zugriff auf WidgetRegistry (Self-Manifest)
    const windowCounterRef = useRef(Object.keys(windowDesigns).length + 1);
    const [pickerState, setPickerState] = useState<{ anchorEl: HTMLElement } | null>(null);
    
    // Device/Orientation Dialog State
    const [isDeviceDialogOpen, setIsDeviceDialogOpen] = useState(false);
    const [selectedWidgetType, setSelectedWidgetType] = useState<string | null>(null);
    const [windowName, setWindowName] = useState('');
    const [targetDevices, setTargetDevices] = useState<string[]>(['all']); // desktop, mobile, tablet, custom, all
    const [customWidth, setCustomWidth] = useState('800');
    const [customHeight, setCustomHeight] = useState('600');
    // orientation can be 'landscape' | 'portrait' | 'all' (all = support both orientations)
    const [orientation, setOrientation] = useState<'landscape' | 'portrait' | 'all'>('all');
    
    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        
        DataflowServiceRegistry.registerTriggerCallback('window-editor-panel', () => {
            console.log('[WindowEditorPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                activeMainView,
                windowDesignCount: Object.keys(windowDesigns).length,
                activeDesignId,
                isDeviceDialogOpen
            });
        });
    }, []);
    
    // BUG FIX: Update default name when type changes
    useEffect(() => {
        if (!isDeviceDialogOpen || !selectedWidgetType) return;
        
        const defaultNames: Record<string, string> = {
            'empty-function': 'New Function',
            'empty-hover': 'New Hover'
        };
        
        const defaultName = defaultNames[selectedWidgetType] || 'New Window';
        
        // Only update if name is still default (not custom typed by user)
        const isDefaultName = windowName.startsWith('New Window') || 
                              windowName.startsWith('New Popup') || 
                              windowName.startsWith('New Function') ||
                              windowName.startsWith('New Hover');
        
        if (isDefaultName) {
            setWindowName(defaultName);
        }
    }, [selectedWidgetType, isDeviceDialogOpen]);
    
    const handleCreateWindow = useCallback((id: string, customName?: string, metadata?: any) => {
        // Determine displayMode from id
        // Map widget types to displayMode (all use 'empty-function' as universal placeholder)
        const mode: 'function' | 'window' | 'popup' | 'hover' = 
            id === 'empty-function' ? 'function' : 
            id === 'empty-window' ? 'window' :
            id === 'empty-popup' ? 'popup' :
            id === 'empty-hover' ? 'hover' :
            'function'; // Default fallback
        
        // Default name based on mode
        const defaultNames: Record<'function' | 'window' | 'popup' | 'hover', string> = {
            'function': 'New Function',
            'window': 'New Window',
            'popup': 'New Popup',
            'hover': 'New Hover'
        };
        let defaultName = defaultNames[mode];
        
        // Try to get widget def for better default name (optional)
        const widgetDef = WidgetRegistry.getManifest(id);
        if (widgetDef) {
            defaultName = widgetDef.name;
        }

        // BUG FIX: Use timestamp for truly unique IDs (prevents collision)
        const newTabId = `${id}-${Date.now()}`;
        const newTabLabel = customName || `${defaultName} ${windowCounterRef.current++}`;

        const newDesign: WindowDesign = {
            id: newTabId,
            name: newTabLabel,
            layout: [],
            frameConfig: { ...defaultFrameConfig },
            displayMode: mode,
            metadata: metadata || {},
        };
        
        onDesignsChange(prev => ({ ...prev, [newTabId]: newDesign }));
        onActiveDesignIdChange(newTabId);

    }, [onDesignsChange, onActiveDesignIdChange]);

    // --- Event Bus Subscription ---
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        eventBus.subscribe('window:create-design', handleCreateWindow);
        // NEW: Clone support – payload: { design: WindowDesign }
        const handleCloneDesign = (payload: { design: WindowDesign }) => {
            if (!payload || !payload.design) return;
            const original = payload.design;
            try {
                const clonedLayout = JSON.parse(JSON.stringify(original.layout || []));
                const newId = `${original.id}-clone-${Date.now()}`;
                const newName = `${original.name} (Clone)`;
                const cloned: WindowDesign = {
                    id: newId,
                    name: newName,
                    layout: clonedLayout,
                    frameConfig: { ...original.frameConfig },
                    displayMode: original.displayMode,
                    previewImageUrl: original.previewImageUrl,
                    metadata: original.metadata ? JSON.parse(JSON.stringify(original.metadata)) : undefined,
                };
                onDesignsChange(prev => ({ ...prev, [newId]: cloned }));
                onActiveDesignIdChange(newId);
            } catch (e) {
                console.error('[WindowEditorPanel] Failed to clone design:', e);
            }
        };
        eventBus.subscribe('window:clone-design', handleCloneDesign);
        
        const handleRequestSelection = (payload: { type: 'column', id: string }) => {
            if (activeMainView !== 'windows' || !activeDesignId || !windowDesigns[activeDesignId]) return;
            
            const findColumnDataInLayout = (layout: SectionData[], columnId: string | null): ColumnData | null => {
                if (!columnId) return null;
                for (const section of layout) {
                    const column = section.columns.find(c => c.id === columnId);
                    if (column) return column;
                    for (const col of section.columns) {
                        for (const item of col.widgets) {
                            if (!('componentType' in item)) {
                                const found = findColumnDataInLayout([item], columnId);
                                if (found) return found;
                            }
                        }
                    }
                }
                return null;
            };

            const colData = findColumnDataInLayout(windowDesigns[activeDesignId].layout, payload.id);
            if (colData) {
                EventBus.getInstance().publish('ui-element:selected', { type: 'column', data: colData });
            }
        };
        eventBus.subscribe('ui-element:request-selection', handleRequestSelection);

        return () => {
            eventBus.unsubscribe('window:create-design', handleCreateWindow);
            eventBus.unsubscribe('window:clone-design', handleCloneDesign);
            eventBus.unsubscribe('ui-element:request-selection', handleRequestSelection);
        };
    }, [handleCreateWindow, activeDesignId, windowDesigns, activeMainView]);
    
    const updateActiveDesign = (updater: (design: WindowDesign) => WindowDesign) => {
        if (activeDesignId) {
            onDesignsChange(prev => {
                const currentDesign = prev[activeDesignId];
                if (!currentDesign) {
                    console.error('[WindowEditorPanel] No design found for activeDesignId:', activeDesignId);
                    return prev;
                }
                return {
                    ...prev,
                    [activeDesignId]: updater(currentDesign),
                };
            });
        }
    };
    
    // --- Inspector Event Handlers for the Active Tab ---
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        if (!activeDesignId || activeMainView !== 'windows') return;

        const handleSectionPropertyChange = (payload: { sectionId: string, propName: string, value: any }) => {
            updateActiveDesign(d => {
                const updateRecursively = (items: (WidgetData | SectionData)[]): (WidgetData | SectionData)[] => {
                    if (!Array.isArray(items)) {
                        console.error('[WindowEditorPanel] updateRecursively received non-array:', items, 'from design:', d);
                        return [];
                    }
                    return items.map(item => {
                        if ('componentType' in item) return item;
                        let section = item as SectionData;
                        if (section.id === payload.sectionId) {
                            // Handle columnWidths specially - it's metadata, not a direct property replacement
                            if (payload.propName === 'columnWidths') {
                                return { ...section, columnWidths: payload.value };
                            }
                            return { ...section, [payload.propName]: payload.value };
                        }
                        const updatedColumns = section.columns.map(col => ({ ...col, widgets: updateRecursively(col.widgets) }));
                        return { ...section, columns: updatedColumns };
                    });
                };
                const newLayout = updateRecursively(d.layout || []);
                return { ...d, layout: newLayout as SectionData[]};
            });
        };

        const handleWidgetPropertyChange = (payload: { widgetId: string, propName: string, value: any }) => {
             updateActiveDesign(d => {
                const updateRecursively = (items: (WidgetData | SectionData)[]): (WidgetData | SectionData)[] => {
                    if (!Array.isArray(items)) return [];
                    return items.map(item => {
                        if ('componentType' in item && item.id === payload.widgetId) {
                            const widget = item as WidgetData;
                            if (payload.propName === 'props') {
                                return { ...widget, props: payload.value };
                            }
                            if (payload.propName === 'styles') {
                                return { ...widget, styles: payload.value };
                            }
                            return widget;
                        } else if (!('componentType' in item)) {
                            const section = item as SectionData;
                            const updatedColumns = section.columns.map(col => ({ ...col, widgets: updateRecursively(col.widgets) }));
                            return { ...section, columns: updatedColumns };
                        }
                        return item;
                    });
                };
                return { ...d, layout: updateRecursively(d.layout || []) as SectionData[]};
            });
        };

        const handleSectionColumnCountChange = (payload: { sectionId: string, count: number }) => {
             updateActiveDesign(d => {
                const updateRecursively = (items: (WidgetData | SectionData)[]): (WidgetData | SectionData)[] => {
                    if (!Array.isArray(items)) return [];
                    return items.map(item => {
                        if ('componentType' in item) return item;
                        const section = item as SectionData;
                        if (section.id === payload.sectionId) {
                            let newColumns = [...section.columns];
                            if (payload.count > newColumns.length) {
                                for (let i = newColumns.length; i < payload.count; i++) newColumns.push({ id: crypto.randomUUID(), widgets: [], styles: {} });
                            } else if (payload.count < newColumns.length) {
                                const widgetsToMove = newColumns.slice(payload.count).flatMap(col => col.widgets);
                                newColumns = newColumns.slice(0, payload.count);
                                if (newColumns.length > 0) newColumns[newColumns.length - 1].widgets.push(...widgetsToMove);
                            }
                            return { ...section, columnLayout: payload.count, columns: newColumns };
                        }
                        const updatedColumns = section.columns.map(col => ({ ...col, widgets: updateRecursively(col.widgets) }));
                        return { ...section, columns: updatedColumns };
                    });
                };
                return {...d, layout: updateRecursively(d.layout || []) as SectionData[]};
            });
        };
        const handleColumnPropertyChange = (payload: { columnId: string, propName: string, value: any }) => {
            updateActiveDesign(d => {
                const newLayout = JSON.parse(JSON.stringify(d.layout));
                const findAndApply = (secs: SectionData[]) => secs.some(s => s.columns.some(c => {
                    if (c.id === payload.columnId) { c.styles = { ...c.styles, [payload.propName]: payload.value }; return true; }
                    return findAndApply(c.widgets.filter(w => !('componentType' in w)) as SectionData[]);
                }));
                findAndApply(newLayout);
                return { ...d, layout: newLayout };
            });
        };

        eventBus.subscribe('ui-section:update-prop', handleSectionPropertyChange);
        eventBus.subscribe('ui-widget:update-prop', handleWidgetPropertyChange);
        eventBus.subscribe('ui-section:column-count-change', handleSectionColumnCountChange);
        eventBus.subscribe('ui-column:update-prop', handleColumnPropertyChange);
        
        return () => {
            eventBus.unsubscribe('ui-section:update-prop', handleSectionPropertyChange);
            eventBus.unsubscribe('ui-widget:update-prop', handleWidgetPropertyChange);
            eventBus.unsubscribe('ui-section:column-count-change', handleSectionColumnCountChange);
            eventBus.unsubscribe('ui-column:update-prop', handleColumnPropertyChange);
        };
    }, [activeDesignId, activeMainView, windowDesigns, onDesignsChange]);

    const handleOpenPicker = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        // Direkt den Konfigurationsdialog öffnen (kein Widget-Picker)
        setSelectedWidgetType('empty-function'); // Default to function
    setWindowName('New Function');
        setTargetDevices(['all']); // BUG FIX: Explizit 'all' als default (wird unten im Radio Button checked)
    setOrientation('all');
        setIsDeviceDialogOpen(true);
        setPickerState(null);
    };

    const handlePickerSelect = (widgetType: string) => {
        const widgetDef = widgetManifest.widgets.find((w: any) => w.id === widgetType);
        const defaultName = widgetDef ? widgetDef.name : 'Window';
        
        // Open Device/Orientation Dialog instead of prompt()
        setSelectedWidgetType(widgetType);
    setWindowName(defaultName);
        setTargetDevices(['all']);
    setOrientation('all');
        setIsDeviceDialogOpen(true);
        setPickerState(null);
    };
    
    const handleDeviceDialogConfirm = () => {
        if (!selectedWidgetType || !windowName.trim()) return;
        
        // BUG FIX: Ensure unique name (prevent duplicates like "Empty Window", "Empty Window")
        const existingNames = Object.values(windowDesigns).map((d: WindowDesign) => d.name);
        let finalName = windowName.trim();
        let counter = 1;
        while (existingNames.includes(finalName)) {
            finalName = `${windowName.trim()} (${counter++})`;
        }
        
        // Create window with device/orientation metadata
        const metadata = {
            targetDevices,
            customDimensions: targetDevices.includes('custom') ? { width: customWidth, height: customHeight } : undefined,
        orientation: orientation,
        };
        
        handleCreateWindow(selectedWidgetType, finalName, metadata);
        setIsDeviceDialogOpen(false);
        setSelectedWidgetType(null);
        setWindowName('');
    };

    const handleCloseTab = (tabIdToClose: string) => {
        onDesignsChange(prev => {
            const newDesigns = { ...prev };
            delete newDesigns[tabIdToClose];
            return newDesigns;
        });

        if (activeDesignId === tabIdToClose) {
            const remainingIds = Object.keys(windowDesigns).filter(id => id !== tabIdToClose);
            onActiveDesignIdChange(remainingIds[0] || null);
        }
    };

    const activeDesign = activeDesignId ? windowDesigns[activeDesignId] : null;

    // FIX: Explicitly type the 'design' parameter as 'WindowDesign' to resolve 'unknown' type errors.
    const tabs: Tab[] = Object.values(windowDesigns).map((design: WindowDesign) => ({
        id: design.id,
        label: design.name,
        content: (
            <UIEditorPanel
                key={design.id}
                layout={design.layout}
                onLayoutChange={newLayoutOrUpdater => {
                    onDesignsChange(prev => {
                        const currentDesign = prev[design.id];
                        if (!currentDesign) return prev;
                        return {
                            ...prev,
                            [design.id]: {
                                ...currentDesign,
                                layout: typeof newLayoutOrUpdater === 'function' 
                                    ? newLayoutOrUpdater(currentDesign.layout)
                                    : newLayoutOrUpdater
                            }
                        };
                    });
                }}
                widgetManifest={widgetManifest}
                onDuplicateSection={() => {}}
                activeMainView={activeMainView}
            />
        ),
        onClose: () => handleCloseTab(design.id),
    }));

    // Add placeholder tab if no designs exist
    if (tabs.length === 0) {
        tabs.push({
            id: 'placeholder',
            label: 'No Designs',
            content: (
                <div style={styles.placeholderContainer}>
                    <p style={styles.placeholderText}>Click the '+' to create a new window design.</p>
                </div>
            ),
        });
    }

    const [isNewButtonHovered, setIsNewButtonHovered] = useState(false);

    return (
        <div style={styles.container}>
            <TabSystem 
                tabs={tabs}
                contentId="windows-editor-tabs-content"
                enableScrollbar={false}
                onTabChange={(tab) => {
                    if (tab.id !== 'placeholder') {
                        onActiveDesignIdChange(tab.id as string);
                    }
                }}
            />
            <button 
                onClick={handleOpenPicker}
                onMouseEnter={() => setIsNewButtonHovered(true)}
                onMouseLeave={() => setIsNewButtonHovered(false)}
                style={{
                    ...styles.newTabButton,
                    backgroundColor: isNewButtonHovered ? 'rgba(40, 167, 69, 0.3)' : 'rgba(40, 167, 69, 0.15)',
                    borderColor: isNewButtonHovered ? 'rgba(40, 167, 69, 0.5)' : 'rgba(40, 167, 69, 0.3)',
                    color: isNewButtonHovered ? 'rgba(40, 167, 69, 1)' : 'rgba(40, 167, 69, 0.8)',
                }}
                title="Create a new window design"
            >
                +
            </button>
            {pickerState && (
                <WidgetPicker
                    widgetManifest={widgetManifest}
                    anchorEl={pickerState.anchorEl}
                    onSelect={handlePickerSelect}
                    onClose={() => setPickerState(null)}
                    activeMainView={activeMainView}
                    customDesigns={Object.values(windowDesigns).map((d: WindowDesign) => ({ 
                        id: d.id, 
                        name: d.name, 
                        displayMode: d.displayMode // Use actual displayMode from design
                    }))}
                />
            )}
            {isDeviceDialogOpen && (
                <div style={styles.modalOverlay}>
                    <div style={styles.deviceModal}>
                        <h3 style={styles.modalTitle}>Design Configuration</h3>

                        <label style={styles.modalLabel}>Type</label>
                        <select 
                            value={selectedWidgetType} 
                            onChange={(e) => setSelectedWidgetType(e.target.value)}
                            style={styles.modalInput}
                        >
                            <option value="empty-function">Funktion (visuelle Komponente)</option>
                            <option value="empty-window">Window (vollständiges Fenster-Design)</option>
                            <option value="empty-popup">Popup (Modal Dialog)</option>
                            <option value="empty-hover">Hover (Mouse-Over Tooltip/Overlay)</option>
                        </select>

                        <label style={styles.modalLabel}>Name</label>
                        <input 
                            type="text" 
                            value={windowName} 
                            onChange={(e) => setWindowName(e.target.value)}
                            style={styles.modalInput}
                            autoFocus
                        />
                        
                        <label style={styles.modalLabel}>Target Device</label>
                        <select 
                            value={targetDevices[0] || 'all'} 
                            onChange={(e) => setTargetDevices([e.target.value])}
                            style={styles.modalInput}
                        >
                            <option value="all">All</option>
                            <option value="desktop">Desktop</option>
                            <option value="mobile">Mobile</option>
                            <option value="tablet">Tablet</option>
                            <option value="custom">Custom</option>
                        </select>
                        
                        {targetDevices.includes('custom') && (
                            <div style={styles.customDimensions}>
                                <label style={styles.modalLabel}>Custom Dimensions</label>
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                    <input 
                                        type="number" 
                                        placeholder="Width" 
                                        value={customWidth}
                                        onChange={(e) => setCustomWidth(e.target.value)}
                                        style={{ ...styles.modalInput, flex: 1 }}
                                    />
                                    <span>×</span>
                                    <input 
                                        type="number" 
                                        placeholder="Height" 
                                        value={customHeight}
                                        onChange={(e) => setCustomHeight(e.target.value)}
                                        style={{ ...styles.modalInput, flex: 1 }}
                                    />
                                    <span>px</span>
                                </div>
                            </div>
                        )}
                        
                        <label style={styles.modalLabel}>Orientation</label>
                        <select 
                            value={orientation} 
                            onChange={(e) => setOrientation(e.target.value)}
                            style={styles.modalInput}
                        >
                            <option value="all">All (Both)</option>
                            <option value="landscape">Landscape (Querformat)</option>
                            <option value="portrait">Portrait (Hochformat)</option>
                        </select>
                        
                        <div style={styles.modalActions}>
                            <button 
                                onClick={() => setIsDeviceDialogOpen(false)}
                                style={styles.cancelButton}
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleDeviceDialogConfirm}
                                style={styles.confirmButton}
                                disabled={!windowName.trim()}
                            >
                                Create Design
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#1e1e1e',
    },
    tabBarContainer: {
        display: 'flex',
        alignItems: 'flex-end',
        backgroundColor: '#252526',
        borderBottom: '1px solid #444',
        paddingLeft: '0.5rem',
        gap: '4px',
        flexShrink: 0,
    },
    tabsWrapper: {
        display: 'flex',
        alignItems: 'flex-end',
        gap: '4px',
        overflowX: 'auto',
        overflowY: 'hidden',
        flex: 1,
        minWidth: 0,
        maxHeight: '40px',
        flexWrap: 'nowrap',
        scrollbarWidth: 'thin' as any,
        scrollbarColor: '#555 #252526' as any,
    },
    newTabButton: {
        position: 'absolute',
        top: '0.5rem',
        right: '1rem',
        padding: '0.4rem 0.8rem',
        cursor: 'pointer',
        backgroundColor: 'rgba(40, 167, 69, 0.15)',
        border: '1px solid rgba(40, 167, 69, 0.3)',
        color: 'rgba(40, 167, 69, 0.8)',
        fontSize: '1rem',
        fontWeight: 'normal',
        borderRadius: '4px',
        zIndex: 100,
        lineHeight: 1,
        transition: 'all 0.2s',
    },
    contentArea: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        minHeight: 0,
    },
    placeholderContainer: {
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#252526',
    },
    placeholderText: {
        padding: '1rem',
        color: '#999',
        textAlign: 'center',
    },
    modalOverlay: {
        position: 'fixed' as const,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
    },
    deviceModal: {
        backgroundColor: '#2b2b2b',
        border: '1px solid #555',
        borderRadius: '8px',
        padding: '1.5rem',
        minWidth: '400px',
        maxWidth: '500px',
        color: '#eee',
        boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    },
    modalTitle: {
        margin: '0 0 1rem 0',
        fontSize: '1.2rem',
        color: '#fff',
        fontWeight: 600,
    },
    modalLabel: {
        display: 'block',
        fontSize: '0.9rem',
        color: '#ccc',
        marginTop: '1rem',
        marginBottom: '0.5rem',
    },
    modalInput: {
        width: '100%',
        backgroundColor: '#333',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '4px',
        padding: '0.5rem',
        fontSize: '0.9rem',
        boxSizing: 'border-box' as const,
    },
    checkboxGroup: {
        display: 'flex',
        flexWrap: 'wrap' as const,
        gap: '0.75rem',
        marginTop: '0.5rem',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        fontSize: '0.9rem',
        color: '#ddd',
        cursor: 'pointer',
        userSelect: 'none' as const,
    },
    checkbox: {
        cursor: 'pointer',
    },
    customDimensions: {
        marginTop: '1rem',
    },
    modalActions: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
        marginTop: '1.5rem',
    },
    cancelButton: {
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem 1.25rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    confirmButton: {
        backgroundColor: '#2d5b8a',
        color: '#fff',
        border: '1px solid #336b9f',
        padding: '0.5rem 1.25rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
};

export default WindowEditorPanel;
