/**
 * UIEditorPanel
 * DATAFLOW DEBUG: ui-editor-panel
 */
import React, { useCallback, useRef, useEffect, useState } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
// DataflowServiceRegistry.registerTriggerCallback('ui-editor-panel', () => {
// console.log('[UIEditorPanel] 🎯 MODULE-LEVEL TRIGGERED');
// });

// Debug Flags für Dataflow Debugging
declare global {
    interface Window {
        __DEBUG_UI_EDITOR_PANEL__?: boolean;
        __TRIGGER_UI_EDITOR_PANEL__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_UI_EDITOR_PANEL__ ?? false;
const TRIGGER = () => window.__TRIGGER_UI_EDITOR_PANEL__ ?? false;

import useDynamicSpacer from './hooks/useDynamicSpacer';
import { CANVAS_SPACING } from './canvasSpacingConfig';
import { CANVAS_DESIGN } from './canvasDesignConfig';
import TaskListWidget from './widgets/TaskListWidget';
import CreateTaskFormWidget from './widgets/CreateTaskFormWidget';
import HeadingWidget from './widgets/HeadingWidget';
import Section from './layout/Section';
import { EventBus } from '../ecs/EventBus';
import SpacerWidget from './widgets/SpacerWidget';
import ImageWidget from './widgets/ImageWidget';
import ButtonWidget from './widgets/ButtonWidget';
import SnakeBoardWidget from './widgets/custom/SnakeBoardWidget';
import ContextMenu from './ContextMenu';
import WidgetPicker from './WidgetPicker';
import ClickCounterWidget from './widgets/ClickCounterWidget';
import DisplayNodeValueWidget from './widgets/DisplayNodeValueWidget';
import ProgressBarWidget from './widgets/ProgressBarWidget';
import PercentageDisplayWidget from './widgets/PercentageDisplayWidget';
import LabelWidget from './widgets/LabelWidget';
import { HotReloadManager } from '../dev/HotReloadManager';
import { WidgetRegistry } from '../services/WidgetRegistry';

// --- DATA TYPES for the new Layout System ---
export interface WidgetData {
    id: string;
    componentType: string;
    props: Record<string, any>;
    styles?: Record<string, any>;
}
export interface ColumnData {
    id: string;
    widgets: (WidgetData | SectionData)[];
    styles?: {
        backgroundColor?: string;
        padding?: string;
        rowGap?: number;
        height?: string;
        minHeight?: string;
        alignItems?: string;
    };
    enableCollisionDetection?: boolean;
}
export interface SectionData {
    id: string;
    columnLayout: number;
    columns: ColumnData[];
    isSpacer?: boolean;
    columnGap?: number;
    padding?: string;
    margin?: string;
    backgroundColor?: string;
    backgroundImage?: string;
    backgroundSize?: string;
    backgroundPosition?: string;
    backgroundRepeat?: string;
    height?: string;
    minHeight?: string;
    maxHeight?: string;
    alignItems?: string;
    columnWidths?: number[];
    widgetHeight?: number;
    autoMaxHeight?: boolean;
    enableCollisionDetection?: boolean;
}

import type { WindowDesignSummary } from '../services/WindowDefinitionService';

interface UIEditorPanelProps {
    layout?: SectionData[];
    onLayoutChange?: (newLayout: SectionData[] | ((prevLayout: SectionData[]) => SectionData[])) => void;
    widgetManifest?: any;
    onDuplicateSection?: (sectionId: string) => void;
    activeMainView?: 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';
    // Custom Widgets support
    projectId?: string;
    customDesigns?: WindowDesignSummary[];
}

// NOTE: The following imports ensure widgets self-register in WidgetRegistry via side-effects.
// Prevent tree-shaking by explicitly referencing imports
void (TaskListWidget);
void (CreateTaskFormWidget);
void (HeadingWidget);
void (SpacerWidget);
void (ImageWidget);
void (ButtonWidget);
void (ClickCounterWidget);
void (DisplayNodeValueWidget);
void (ProgressBarWidget);
void (PercentageDisplayWidget);
void (LabelWidget);
void (SnakeBoardWidget);

// Hot-reload support for widget components
let hotReloadManager: HotReloadManager | null = null;

/**
 * Update widget component in registry (called by hot-reload system)
 */
export function updateWidgetComponent(widgetId: string, component: React.ComponentType<any>): void {
    // Update WidgetRegistry (Self-Manifest System)
    WidgetRegistry.updateComponent(widgetId, component);
}

const findSectionRecursively = (items: (SectionData | WidgetData)[], sectionId: string): SectionData | null => {
    for (const item of items) {
        if (!('componentType' in item)) { // It's a SectionData
            if (item.id === sectionId) return item;
            for (const col of item.columns) {
                const found = findSectionRecursively(col.widgets, sectionId);
                if (found) return found;
            }
        }
    }
    return null;
};


const UIEditorPanel: React.FC<UIEditorPanelProps> = ({
    layout = [], // Provide default empty array
    onLayoutChange = ((newLayout: SectionData[] | ((prevLayout: SectionData[]) => SectionData[])) => { }) as any, // No-op default with overload support
    widgetManifest = { widgets: [] }, // Default empty manifest
    onDuplicateSection = (sectionId: string) => { }, // No-op default with proper signature
    activeMainView = 'ui-editor', // Default view
    projectId,
    customDesigns = [],
}) => {
    // Validate layout prop and widgetManifest
    if (!Array.isArray(layout)) {
        console.error('UIEditorPanel: layout prop must be an array');
        return null;
    }

    if (!widgetManifest || !Array.isArray(widgetManifest.widgets)) {
        console.error('UIEditorPanel: widgetManifest.widgets must be an array');
        return null;
    }
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasContentRef = useRef<HTMLDivElement | null>(null);
    // Use CANVAS_SPACING to prevent excessive bottom growth (⚠️ kritisch bei vielen Sections!)
    const canvasSpacerHeight = useDynamicSpacer(canvasContentRef, containerRef, { minPx: CANVAS_SPACING.dynamicSpacerMinPx, bufferPx: CANVAS_SPACING.dynamicSpacerBufferPx });
    const [sectionContextMenu, setSectionContextMenu] = useState<{ x: number; y: number; sectionId: string } | null>(null);
    const [widgetContextMenu, setWidgetContextMenu] = useState<{ x: number; y: number; widgetId: string } | null>(null);
    const [pickerState, setPickerState] = useState<{ anchorEl: HTMLElement, onSelect: (widgetType: string) => void } | null>(null);
    const [showTopDropIndicator, setShowTopDropIndicator] = useState(false);
    const [isCanvasHovered, setIsCanvasHovered] = useState(false);
    const [isTopInserterHovered, setIsTopInserterHovered] = useState(false);
    const [isBottomInserterHovered, setIsBottomInserterHovered] = useState(false);

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;

        DataflowServiceRegistry.registerTriggerCallback('ui-editor-panel', () => {
            console.log('[UIEditorPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                activeMainView,
                projectId,
                layoutSectionCount: layout.length,
                widgetManifestCount: widgetManifest?.widgets?.length ?? 0,
                customDesignsCount: customDesigns.length
            });
        });

        // Kein cleanup return - Callback bleibt registriert
    }, []);

    // Hot-reload initialization for development
    useEffect(() => {
        if (process.env.NODE_ENV === 'development') {
            if (!hotReloadManager) {
                hotReloadManager = HotReloadManager.getInstance();

                // Enable hot-reload in development
                hotReloadManager.enable();

                // Register callback for widget updates
                hotReloadManager.onReload((widgetId: string, component: React.ComponentType<any>) => {
                    updateWidgetComponent(widgetId, component);
                    // Force re-render by triggering layout change
                    onLayoutChange(prevLayout => [...prevLayout]);
                });

                // Register all existing widgets for hot-reload watching from WidgetRegistry
                WidgetRegistry.getAll().forEach(entry => {
                    hotReloadManager?.watchWidget(entry.manifest.id, entry.component);
                });

                if (DEBUG()) console.log('🔥 Hot-reload enabled for UI Editor');
            }
        }

        // Cleanup on unmount
        return () => {
            if (hotReloadManager) {
                WidgetRegistry.getAll().forEach(entry => {
                    hotReloadManager?.unwatchWidget(entry.manifest.id);
                });
            }
        };
    }, []);

    // Subscribe to EventBus events for Inspector changes
    useEffect(() => {
        const eventBus = EventBus.getInstance();

        // [AUTO-QA] BUG-001-A: Test WidgetRegistry availability on mount
        // setTimeout(() => {
        //     const allWidgets = WidgetRegistry.getAll();
        //     const widgetIds = allWidgets.map(w => w.manifest.id);
        //     const testWidget = widgetIds[0]; // Get first registered widget
        //     const testManifest = testWidget ? WidgetRegistry.getManifest(testWidget) : null;
        //     console.log('[AUTO-QA] [BUG-001-A] WidgetRegistry Status:', JSON.stringify({
        //         status: allWidgets.length > 0 ? 'SUCCESS' : 'FAIL',
        //         registeredWidgets: widgetIds,
        //         testLookup: testWidget ? { id: testWidget, found: !!testManifest } : null
        //     }));
        // }, 2000);

        const handleSectionPropertyChange = (payload: { sectionId: string, propName: string, value: any }) => {
            onLayoutChange(prevLayout => {
                const updateRecursively = (items: (SectionData | WidgetData)[]): (SectionData | WidgetData)[] => {
                    return items.map(item => {
                        if ('componentType' in item) return item;
                        const section = item as SectionData;
                        if (section.id === payload.sectionId) {
                            return { ...section, [payload.propName]: payload.value };
                        }
                        const updatedColumns = section.columns.map(col => ({
                            ...col,
                            widgets: updateRecursively(col.widgets)
                        }));
                        return { ...section, columns: updatedColumns };
                    });
                };
                return updateRecursively(prevLayout) as SectionData[];
            });
        };

        const handleSectionColumnCountChange = (payload: { sectionId: string, count: number }) => {
            onLayoutChange(prevLayout => {
                const updateRecursively = (items: (SectionData | WidgetData)[]): (SectionData | WidgetData)[] => {
                    return items.map(item => {
                        if ('componentType' in item) return item;
                        const section = item as SectionData;
                        if (section.id === payload.sectionId) {
                            let newColumns = [...section.columns];
                            if (payload.count > newColumns.length) {
                                for (let i = newColumns.length; i < payload.count; i++) {
                                    newColumns.push({ id: crypto.randomUUID(), widgets: [], styles: {} });
                                }
                            } else if (payload.count < newColumns.length) {
                                const widgetsToMove = newColumns.slice(payload.count).flatMap(col => col.widgets);
                                newColumns = newColumns.slice(0, payload.count);
                                if (newColumns.length > 0) {
                                    newColumns[newColumns.length - 1].widgets.push(...widgetsToMove);
                                }
                            }
                            return { ...section, columnLayout: payload.count, columns: newColumns };
                        }
                        const updatedColumns = section.columns.map(col => ({
                            ...col,
                            widgets: updateRecursively(col.widgets)
                        }));
                        return { ...section, columns: updatedColumns };
                    });
                };
                return updateRecursively(prevLayout) as SectionData[];
            });
        };

        const handleWidgetPropertyChange = (payload: { widgetId: string, propName: string, value: any }) => {
            onLayoutChange(prevLayout => {
                const updateRecursively = (items: (SectionData | WidgetData)[]): (SectionData | WidgetData)[] => {
                    return items.map(item => {
                        if ('componentType' in item) {
                            if (item.id === payload.widgetId) {
                                return { ...item, [payload.propName]: payload.value };
                            }
                            return item;
                        }
                        const section = item as SectionData;
                        const updatedColumns = section.columns.map(col => ({
                            ...col,
                            widgets: updateRecursively(col.widgets)
                        }));
                        return { ...section, columns: updatedColumns };
                    });
                };
                return updateRecursively(prevLayout) as SectionData[];
            });
        };

        const handleColumnPropertyChange = (payload: { columnId: string, propName: string, value: any }) => {
            onLayoutChange(prevLayout => {
                const newLayout = JSON.parse(JSON.stringify(prevLayout));
                const findAndApply = (secs: SectionData[]): boolean =>
                    secs.some(s => s.columns.some(c => {
                        if (c.id === payload.columnId) {
                            c.styles = { ...c.styles, [payload.propName]: payload.value };
                            return true;
                        }
                        return findAndApply(c.widgets.filter(w => !('componentType' in w)) as SectionData[]);
                    }));
                findAndApply(newLayout);
                return newLayout;
            });
        };

        const handleWidgetDelete = (payload: { widgetId: string }) => {
            onLayoutChange(prevLayout => {
                const removeRecursively = (items: (SectionData | WidgetData)[]): (SectionData | WidgetData)[] => {
                    return items
                        .filter(item => {
                            // Remove widget if it matches the widgetId
                            if ('componentType' in item) {
                                return item.id !== payload.widgetId;
                            }
                            return true;
                        })
                        .map(item => {
                            if ('componentType' in item) return item;
                            const section = item as SectionData;
                            const updatedColumns = section.columns.map(col => ({
                                ...col,
                                widgets: removeRecursively(col.widgets)
                            }));
                            return { ...section, columns: updatedColumns };
                        });
                };
                return removeRecursively(prevLayout) as SectionData[];
            });
        };

        const handleWidgetMoveEvent = (payload: { source: any, target: any }) => {
            const { source, target } = payload;

            onLayoutChange(prevLayout => {
                // Deep copy layout
                const newLayout = JSON.parse(JSON.stringify(prevLayout));

                // Find and remove widget from source
                let movedWidget: WidgetData | SectionData | null = null;

                const removeFromSource = (sections: (SectionData | WidgetData)[]): boolean => {
                    for (const item of sections) {
                        if ('componentType' in item) continue; // Skip widgets

                        const section = item as SectionData;
                        if (section.id === source.sourceSectionId) {
                            const column = section.columns[source.sourceColumnIndex];
                            if (column) {
                                const widgetIndex = column.widgets.findIndex((w: any) => w.id === source.widgetId);
                                if (widgetIndex !== -1) {
                                    [movedWidget] = column.widgets.splice(widgetIndex, 1);
                                    return true;
                                }
                            }
                        }
                        // Recurse into nested sections
                        for (const col of section.columns) {
                            if (removeFromSource(col.widgets)) return true;
                        }
                    }
                    return false;
                };

                removeFromSource(newLayout);

                if (!movedWidget) {
                    console.error('[UIEditorPanel] Could not find widget to move');
                    return prevLayout;
                }

                // Insert widget at target position
                const insertAtTarget = (sections: (SectionData | WidgetData)[]): boolean => {
                    for (const item of sections) {
                        if ('componentType' in item) continue; // Skip widgets

                        const section = item as SectionData;
                        if (section.id === target.targetSectionId) {
                            const column = section.columns[target.targetColumnIndex];
                            if (column) {
                                column.widgets.splice(target.targetDropIndex, 0, movedWidget!);
                                return true;
                            }
                        }
                        // Recurse into nested sections
                        for (const col of section.columns) {
                            if (insertAtTarget(col.widgets)) return true;
                        }
                    }
                    return false;
                };

                const inserted = insertAtTarget(newLayout);
                if (!inserted) {
                    console.error('[UIEditorPanel] Could not insert widget at target');
                    return prevLayout;
                }

                return newLayout;
            });
        };

        eventBus.subscribe('ui-section:update-prop', handleSectionPropertyChange);
        eventBus.subscribe('ui-widget:update-prop', handleWidgetPropertyChange);
        eventBus.subscribe('ui-section:column-count-change', handleSectionColumnCountChange);
        eventBus.subscribe('ui-column:update-prop', handleColumnPropertyChange);
        eventBus.subscribe('ui-widget:delete', handleWidgetDelete);
        eventBus.subscribe('ui-widget:move', handleWidgetMoveEvent);

        return () => {
            eventBus.unsubscribe('ui-section:update-prop', handleSectionPropertyChange);
            eventBus.unsubscribe('ui-widget:update-prop', handleWidgetPropertyChange);
            eventBus.unsubscribe('ui-section:column-count-change', handleSectionColumnCountChange);
            eventBus.unsubscribe('ui-column:update-prop', handleColumnPropertyChange);
            eventBus.unsubscribe('ui-widget:delete', handleWidgetDelete);
            eventBus.unsubscribe('ui-widget:move', handleWidgetMoveEvent);
        };
    }, [onLayoutChange]); // No layout dependency needed - using functional updates

    const handleAddSection = useCallback((position: 'start' | 'end') => {
        const newSection: SectionData = {
            id: crypto.randomUUID(),
            columnLayout: 1,
            columns: [{ id: crypto.randomUUID(), widgets: [], styles: { backgroundColor: 'transparent', padding: '0px', rowGap: 0 } }],
            padding: '0px',
            margin: '0',
            height: 'auto',
            minHeight: '100px',
            alignItems: 'stretch',
        };

        if (position === 'start') {
            onLayoutChange([newSection, ...layout]);
        } else {
            onLayoutChange([...layout, newSection]);
        }
    }, [layout, onLayoutChange]);

    const handleSectionAdd = useCallback((targetId: string, position: 'before' | 'after') => {
        const newSection: SectionData = {
            id: crypto.randomUUID(),
            columnLayout: 1,
            columns: [{ id: crypto.randomUUID(), widgets: [], styles: { backgroundColor: 'transparent', padding: '0px', rowGap: 0 } }],
            padding: '0px',
            margin: '0',
            height: 'auto',
            minHeight: '100px',
            alignItems: 'stretch',
        };

        const newLayout = [...layout];
        const targetIndex = newLayout.findIndex(s => s.id === targetId);
        if (targetIndex !== -1) {
            const insertIndex = position === 'before' ? targetIndex : targetIndex + 1;
            newLayout.splice(insertIndex, 0, newSection);
            onLayoutChange(newLayout);
        }
    }, [layout, onLayoutChange]);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const droppedType = e.dataTransfer.getData('text/plain');

        // DEBUG BUG-001: Log drop attempt
        console.log('[UIEditorPanel] handleDrop called:', { droppedType, showTopDropIndicator });

        // Handle section drops
        if (droppedType === 'layout-section') {
            const newSection: SectionData = {
                id: crypto.randomUUID(),
                columnLayout: 1,
                columns: [{ id: crypto.randomUUID(), widgets: [], styles: { backgroundColor: 'transparent', padding: '0px', rowGap: 0 } }],
                padding: '0px',
                margin: '0',
                height: 'auto',
                minHeight: '100px',
                alignItems: 'stretch',
            };

            if (showTopDropIndicator) {
                onLayoutChange([newSection, ...layout]);
            } else {
                onLayoutChange([...layout, newSection]);
            }

            setShowTopDropIndicator(false);
            return;
        }

        // NEW: Handle Custom Widget drops (custom-window:XXX format)
        const isCustomWidget = droppedType.startsWith('custom-window:');
        if (isCustomWidget) {
            const customDesignId = droppedType.replace('custom-window:', '');
            const customDesign = customDesigns?.find(d => d.id === customDesignId);

            if (customDesign) {
                // All designs now use empty-function as universal placeholder
                const widgetType = 'empty-function';

                const newWidget: WidgetData = {
                    id: crypto.randomUUID(),
                    componentType: widgetType,
                    props: {
                        functionId: customDesignId, // Always use functionId regardless of displayMode
                        projectId: projectId || '',
                        title: customDesign.name
                    },
                    styles: {}
                };

                // Create new section with widget
                const newSection: SectionData = {
                    id: crypto.randomUUID(),
                    columnLayout: 1,
                    columns: [{
                        id: crypto.randomUUID(),
                        widgets: [newWidget],
                        styles: { backgroundColor: 'transparent', padding: '10px', rowGap: 10 }
                    }],
                    padding: '10px',
                    margin: '10px 0',
                    height: 'auto',
                    minHeight: '100px',
                    alignItems: 'stretch',
                };

                if (showTopDropIndicator) {
                    onLayoutChange([newSection, ...layout]);
                } else {
                    onLayoutChange([...layout, newSection]);
                }

                setShowTopDropIndicator(false);
                return;
            }
        }

        // Handle standard widget drops (WidgetRegistry)
        const widgetExists = WidgetRegistry.has(droppedType);
        console.log('[UIEditorPanel] Widget check:', { droppedType, widgetExists, allWidgets: WidgetRegistry.getAll().map(e => e.manifest.id) });
        if (widgetExists) {
            // Get widget definition from WidgetRegistry (Self-Manifest) or widgetManifest (Legacy)
            const widgetManifest_new = WidgetRegistry.getManifest(droppedType);
            const widgetDef = widgetManifest_new || widgetManifest?.widgets.find((w: any) => w.id === droppedType);

            const defaultProps = widgetDef?.properties?.reduce((acc: any, prop: any) => {
                acc[prop.name] = prop.defaultValue;
                return acc;
            }, {} as Record<string, any>) || {};

            const defaultStyles: Record<string, any> = {};
            if (widgetDef?.styles) {
                Object.entries(widgetDef.styles).forEach(([groupName, props]: [string, any]) => {
                    if (Array.isArray(props)) {
                        defaultStyles[groupName] = props.reduce((acc: any, prop: any) => {
                            acc[prop.name] = prop.defaultValue;
                            return acc;
                        }, {});
                    }
                });
            }

            const newWidget: WidgetData = {
                id: crypto.randomUUID(),
                componentType: droppedType,
                props: defaultProps,
                styles: defaultStyles
            };

            // Create new section with widget
            const newSection: SectionData = {
                id: crypto.randomUUID(),
                columnLayout: 1,
                columns: [{
                    id: crypto.randomUUID(),
                    widgets: [newWidget],
                    styles: { backgroundColor: 'transparent', padding: '10px', rowGap: 10 }
                }],
                padding: '10px',
                margin: '10px 0',
                height: 'auto',
                minHeight: '100px',
                alignItems: 'stretch',
            };

            if (showTopDropIndicator) {
                onLayoutChange([newSection, ...layout]);
            } else {
                onLayoutChange([...layout, newSection]);
            }

            setShowTopDropIndicator(false);
            return;
        }
    }, [layout, onLayoutChange, showTopDropIndicator, widgetManifest]);

    const handleCanvasDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        const isSectionDrag = e.dataTransfer.types.includes('text/plain') && e.dataTransfer.getData('text/plain') === 'layout-section';

        if (isSectionDrag && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const topDropZoneHeight = 40;
            if (e.clientY < rect.top + topDropZoneHeight && layout.length > 0) {
                setShowTopDropIndicator(true);
            } else {
                setShowTopDropIndicator(false);
            }
        }
    }, [layout.length]);

    const handleCanvasDragLeave = useCallback(() => {
        setShowTopDropIndicator(false);
    }, []);

    const handleWidgetDrop = useCallback((sectionId: string, columnIndex: number, droppedType: string, dropIndex: number) => {
        // DEBUG BUG-001: Log widget drop to section
        console.log('[UIEditorPanel] handleWidgetDrop:', { sectionId, columnIndex, droppedType, dropIndex });

        // VALIDATION: Reject invalid drop data (UI text content, multi-line strings, etc.)
        const isValidWidgetId = droppedType &&
            !droppedType.includes('\n') &&
            !droppedType.includes('\r') &&
            droppedType.trim() === droppedType &&
            droppedType.length < 100;

        if (!isValidWidgetId) {
            console.warn('[UIEditorPanel] Invalid drop data ignored (not a widget ID):', droppedType?.substring(0, 50));
            return;
        }

        if (!widgetManifest) {
            console.warn('[UIEditorPanel] widgetManifest not loaded!');
            return;
        }

        const isWindowWidget = widgetManifest.widgets.some((w: any) => w.id === droppedType && w.category === 'Windows');

        if (isWindowWidget) {
            if (activeMainView === 'ui-editor') {
                EventBus.getInstance().publish('window:create-design', { id: droppedType });
                return;
            } else if (activeMainView === 'windows') {
                alert("Cannot place a window inside another window.");
                return;
            }
        }

        let newItem: WidgetData | SectionData;

        if (droppedType === 'layout-section') {
            newItem = {
                id: crypto.randomUUID(),
                columnLayout: 1,
                columns: [{ id: crypto.randomUUID(), widgets: [], styles: { backgroundColor: 'transparent', padding: '0px', rowGap: 0 } }],
                padding: '0px',
                margin: '0',
                backgroundColor: 'rgba(0,0,0,0.1)',
                height: 'auto',
                minHeight: '100px',
                alignItems: 'stretch',
            };
        } else if (droppedType.startsWith('custom-window:')) {
            const customDesignId = droppedType.replace('custom-window:', '');
            const customDesign = customDesigns?.find(d => d.id === customDesignId);

            // All designs now use empty-function as universal placeholder
            const widgetType = 'empty-function';
            const propKey = 'functionId'; // Always use functionId regardless of displayMode

            // Build EmptyFunction widget with bound ID
            const emptyManifest = WidgetRegistry.getManifest(widgetType) || widgetManifest?.widgets.find((w: any) => w.id === widgetType);

            const defaultProps = emptyManifest?.properties?.reduce((acc: any, prop: any) => {
                acc[prop.name] = prop.defaultValue;
                return acc;
            }, {} as Record<string, any>) || {};

            const defaultStyles: Record<string, any> = {};
            if (emptyManifest?.styles) {
                Object.entries(emptyManifest.styles).forEach(([groupName, props]: [string, any]) => {
                    if (Array.isArray(props)) {
                        defaultStyles[groupName] = props.reduce((acc: any, prop: any) => {
                            acc[prop.name] = prop.defaultValue;
                            return acc;
                        }, {});
                    }
                });
            }

            newItem = {
                id: crypto.randomUUID(),
                componentType: widgetType,
                props: {
                    ...defaultProps,
                    [propKey]: customDesignId,
                    projectId: projectId || '',
                    title: customDesign?.name || 'Custom Widget'
                },
                styles: defaultStyles
            };
        } else if (WidgetRegistry.has(droppedType)) {
            // Get manifest from WidgetRegistry (Self-Manifest) or widgetManifest (Legacy)
            const widgetManifest_new = WidgetRegistry.getManifest(droppedType);
            const widgetDef = widgetManifest_new || widgetManifest?.widgets.find((w: any) => w.id === droppedType);

            if (!widgetDef) {
                console.warn('[UIEditorPanel] Widget definition not found in manifest:', droppedType);
            }

            // Safe access to properties with fallback to empty object
            const defaultProps = widgetDef?.properties?.reduce((acc: any, prop: any) => {
                acc[prop.name] = prop.defaultValue;
                return acc;
            }, {} as Record<string, any>) || {};

            const defaultStyles: Record<string, any> = {};
            if (widgetDef?.styles) {
                Object.entries(widgetDef.styles).forEach(([groupName, props]: [string, any]) => {
                    if (Array.isArray(props)) {
                        defaultStyles[groupName] = props.reduce((acc: any, prop: any) => {
                            acc[prop.name] = prop.defaultValue;
                            return acc;
                        }, {});
                    }
                });
            }

            newItem = {
                id: crypto.randomUUID(),
                componentType: droppedType,
                props: defaultProps,
                styles: defaultStyles
            };
        } else {
            console.error('[UIEditorPanel] Widget not found in WidgetRegistry:', droppedType);
            return; // Dropped type is not a valid widget or section
        }

        const newLayout = JSON.parse(JSON.stringify(layout)); // Deep copy for safe mutation

        function findAndInsert(sections: SectionData[]): boolean {
            for (const section of sections) {
                if (section.id === sectionId) {
                    const column = section.columns[columnIndex];
                    if (column) {
                        column.widgets.splice(dropIndex, 0, newItem);
                        return true;
                    }
                }
                // Recurse
                for (const col of section.columns) {
                    if (findAndInsert(col.widgets.filter(w => !('componentType' in w)) as SectionData[])) {
                        return true;
                    }
                }
            }
            return false;
        }

        findAndInsert(newLayout);
        onLayoutChange(newLayout);

    }, [widgetManifest, layout, onLayoutChange, activeMainView, projectId]);

    const handleSectionReorder = useCallback((draggedId: string, targetId: string, position: 'before' | 'after') => {
        const newLayout = [...layout];
        const draggedIndex = newLayout.findIndex(s => s.id === draggedId);
        if (draggedIndex === -1) return;

        const [draggedItem] = newLayout.splice(draggedIndex, 1);

        const newTargetIndex = newLayout.findIndex(s => s.id === targetId);
        if (newTargetIndex === -1) {
            onLayoutChange([...newLayout, draggedItem]); // Drop at the end if target is somehow not found
            return;
        }

        const insertIndex = position === 'before' ? newTargetIndex : newTargetIndex + 1;

        newLayout.splice(insertIndex, 0, draggedItem);
        onLayoutChange(newLayout);
    }, [layout, onLayoutChange]);

    const handleWidgetMove = useCallback((sourceInfo: any, targetInfo: any) => {
        EventBus.getInstance().publish('ui-widget:move', {
            source: sourceInfo,
            target: targetInfo
        });
    }, []);

    const handleWidgetSelect = async (widgetData: WidgetData, columnId: string, sectionId: string) => {
        let widgetDefinition: any = null;

        // PRIORITY 1: Try WidgetRegistry (Self-Manifest System) first
        const registryManifest = WidgetRegistry.getManifest(widgetData.componentType);
        if (registryManifest) {
            widgetDefinition = registryManifest;
            console.log(`[handleWidgetSelect] Found in WidgetRegistry: ${widgetData.componentType}`);
        }

        // PRIORITY 2: Try static manifest (Legacy fallback)
        if (!widgetDefinition && widgetManifest?.widgets) {
            widgetDefinition = widgetManifest.widgets.find((w: any) => w.id === widgetData.componentType);
            if (widgetDefinition) {
                console.log(`[handleWidgetSelect] Found in Legacy Manifest: ${widgetData.componentType}`);
            }
        }

        // PRIORITY 3: Try loading from database
        if (!widgetDefinition) {
            try {
                // Import dataService dynamically to avoid circular dependency
                const { dataService } = await import('../data/dataService');
                const dbWidgets = await dataService.getAll<any>('WIDGETS');
                const dbWidget = dbWidgets.find((w: any) => w.id === widgetData.componentType);

                if (dbWidget && dbWidget.config) {
                    // Parse config JSON string to get properties and styles
                    const config = JSON.parse(dbWidget.config);
                    widgetDefinition = {
                        id: dbWidget.id,
                        name: dbWidget.name,
                        description: dbWidget.description || '',
                        category: dbWidget.category,
                        properties: config.properties || [],
                        styles: config.styles || {}
                    };
                    console.log(`[handleWidgetSelect] Found in Database: ${widgetData.componentType}`);
                }
            } catch (error) {
                console.warn(`[handleWidgetSelect] Failed to load widget definition for ${widgetData.componentType} from database:`, error);
            }
        }

        // FALLBACK: Warn if no definition found
        if (!widgetDefinition) {
            console.warn(`[handleWidgetSelect] No widget definition found for: ${widgetData.componentType}`);
        }

        const parentSectionData = findSectionRecursively(layout, sectionId);
        EventBus.getInstance().publish('ui-element:selected', { type: 'widget', data: { widgetData, widgetDefinition, columnId, sectionId, parentSectionData } });
    };

    const handleSectionSelect = (sectionId: string | null) => {
        if (sectionId) {
            const sectionData = findSectionRecursively(layout, sectionId);
            if (sectionData) EventBus.getInstance().publish('ui-element:selected', { type: 'section', data: sectionData });
        } else {
            EventBus.getInstance().publish('ui-element:deselected');
        }
    };

    const handleColumnSelect = (columnId: string | null) => {
        if (columnId) {
            const findRecursively = (items: (SectionData | WidgetData)[]): ColumnData | null => {
                for (const item of items) {
                    if (!('componentType' in item)) {
                        for (const col of item.columns) {
                            if (col.id === columnId) return col;
                            const found = findRecursively(col.widgets);
                            if (found) return found;
                        }
                    }
                }
                return null;
            }
            const columnData = findRecursively(layout);
            if (columnData) EventBus.getInstance().publish('ui-element:selected', { type: 'column', data: columnData });
        } else {
            EventBus.getInstance().publish('ui-element:deselected');
        }
    };


    const handleSectionContextMenuRequest = (e: React.MouseEvent, sectionId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setSectionContextMenu({ x: e.clientX, y: e.clientY, sectionId });
    };

    const handleWidgetContextMenuRequest = useCallback((e: React.MouseEvent, widgetId: string) => {
        e.preventDefault();
        e.stopPropagation();
        setWidgetContextMenu({ x: e.clientX, y: e.clientY, widgetId });
    }, []);


    const handleCloseContextMenu = () => {
        setSectionContextMenu(null);
        setWidgetContextMenu(null);
    };

    const handleDeleteSection = (sectionId: string) => {
        onLayoutChange(layout.filter(s => s.id !== sectionId));
        handleSectionSelect(null);
    };

    const handleOpenPicker = (sectionId: string, columnIndex: number, insertIndex: number, anchorEl: HTMLElement) => {
        const onSelect = (widgetType: string) => {
            handleWidgetDrop(sectionId, columnIndex, widgetType, insertIndex);
            setPickerState(null);
        };
        setPickerState({ anchorEl, onSelect });
    };

    const sectionContextMenuItems = sectionContextMenu ? [
        { label: 'Duplicate Section', onClick: () => onDuplicateSection(sectionContextMenu.sectionId) },
        { label: 'Delete Section', onClick: () => handleDeleteSection(sectionContextMenu.sectionId) },
    ] : [];

    const [deleteWidgetId, setDeleteWidgetId] = useState<string | null>(null);
    const widgetContextMenuItems = widgetContextMenu ? [
        {
            label: 'Delete Widget', onClick: () => {
                // Open custom confirmation modal instead of browser confirm
                setDeleteWidgetId(widgetContextMenu.widgetId);
            }
        },
    ] : [];

    const customWidgetEntries = (customDesigns || []).map(d => ({
        id: `custom-window:${d.id}`,
        name: d.name,
        description: 'Gespeichertes Fenster/Popup Design (platzierbar als Funktion)',
        category: 'Funktionen Visual'
    }));

    // Include ALL widgets (do NOT filter out Windows) and append custom designs category
    const uiWidgets = widgetManifest ? {
        ...widgetManifest,
        widgets: [
            ...widgetManifest.widgets,
            ...customWidgetEntries
        ]
    } : null;


    if (!widgetManifest) {
        return <div id="DEBUG_CANVAS_CONTAINER" data-debug-id="DEBUG_CANVAS_CONTAINER" style={styles.container}><p style={styles.loadingText}>Loading UI Editor...</p></div>;
    }

    return (
        <div
            ref={containerRef}
            id="DEBUG_CANVAS_CONTAINER"
            data-debug-id="DEBUG_CANVAS_CONTAINER"
            className="scroll-container-gutter"
            style={styles.container}
            onDragOver={handleCanvasDragOver}
            onDrop={handleDrop}
            onDragLeave={handleCanvasDragLeave}
            onContextMenu={(e) => e.preventDefault()}
            onClick={() => {
                handleCloseContextMenu();
                setPickerState(null);
                EventBus.getInstance().publish('ui-element:deselected');
            }}
        >
            {showTopDropIndicator && <div style={styles.topDropIndicator}>Add Section Here</div>}
            {layout.length === 0 ? (
                <div style={styles.placeholder} onClick={(e) => { e.stopPropagation(); handleAddSection('start'); }}>
                    <div style={styles.addFirstSectionButton}>
                        <span style={styles.addIcon}>+</span> Add Section
                    </div>
                </div>
            ) : (
                <div
                    data-debug-id="DEBUG_CANVAS_CONTENT"
                    ref={canvasContentRef}
                    style={styles.canvas}
                >
                    <div style={styles.sectionInserter}>
                        <button
                            style={{
                                ...styles.inserterButton,
                                backgroundColor: isTopInserterHovered ? 'rgba(0, 122, 204, 0.4)' : 'rgba(0, 122, 204, 0.2)',
                                borderColor: isTopInserterHovered ? 'rgba(0, 170, 255, 0.6)' : 'rgba(0, 170, 255, 0.4)',
                            }}
                            onMouseEnter={() => setIsTopInserterHovered(true)}
                            onMouseLeave={() => setIsTopInserterHovered(false)}
                            onClick={(e) => { e.stopPropagation(); handleAddSection('start'); }}
                            title="Add section at the top"
                        >
                            + Add Section
                        </button>
                    </div>
                    {layout.map(sectionData => (
                        <Section
                            key={sectionData.id}
                            sectionData={sectionData}
                            onWidgetDrop={handleWidgetDrop}
                            onWidgetSelect={handleWidgetSelect}
                            onSectionDrop={handleSectionReorder}
                            onWidgetMove={handleWidgetMove}
                            onSectionSelect={handleSectionSelect}
                            onColumnSelect={handleColumnSelect}
                            onContextMenuRequest={handleSectionContextMenuRequest}
                            onAddWidgetClick={handleOpenPicker}
                            isNested={false}
                            onWidgetContextMenuRequest={handleWidgetContextMenuRequest}
                            onSectionAdd={handleSectionAdd}
                        />
                    ))}
                    <div style={styles.sectionInserter}>
                        <button
                            style={{
                                ...styles.inserterButton,
                                backgroundColor: isBottomInserterHovered ? 'rgba(0, 122, 204, 0.4)' : 'rgba(0, 122, 204, 0.2)',
                                borderColor: isBottomInserterHovered ? 'rgba(0, 170, 255, 0.6)' : 'rgba(0, 170, 255, 0.4)',
                            }}
                            onMouseEnter={() => setIsBottomInserterHovered(true)}
                            onMouseLeave={() => setIsBottomInserterHovered(false)}
                            onClick={(e) => { e.stopPropagation(); handleAddSection('end'); }}
                            title="Add section at the bottom"
                        >
                            + Add Section
                        </button>
                    </div>
                    {/* dynamic spacer at the very end to keep last content reachable */}
                    <div data-dynamic-spacer="true" style={{ height: canvasSpacerHeight, flexShrink: 0 }} />
                </div>
            )}
            {sectionContextMenu && (
                <ContextMenu
                    x={sectionContextMenu.x}
                    y={sectionContextMenu.y}
                    items={sectionContextMenuItems}
                    onClose={handleCloseContextMenu}
                />
            )}
            {widgetContextMenu && (
                <ContextMenu
                    x={widgetContextMenu.x}
                    y={widgetContextMenu.y}
                    items={widgetContextMenuItems}
                    onClose={handleCloseContextMenu}
                />
            )}
            {pickerState && uiWidgets && (
                <WidgetPicker
                    widgetManifest={uiWidgets}
                    anchorEl={pickerState.anchorEl}
                    onSelect={pickerState.onSelect}
                    onClose={() => setPickerState(null)}
                />
            )}
            {deleteWidgetId && (
                <div
                    style={{
                        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 10000,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    onClick={() => setDeleteWidgetId(null)}
                >
                    <div
                        style={{
                            backgroundColor: '#2a2a2a', border: '1px solid #444', borderRadius: 8,
                            padding: '1.25rem', width: '360px'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h4 style={{ margin: '0 0 0.75rem 0', color: '#fff', fontSize: '1rem' }}>Widget löschen?</h4>
                        <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#ccc' }}>
                            Dieses Widget wird aus dem Layout entfernt. Aktion kann nicht rückgängig gemacht werden.
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <button
                                style={{
                                    background: '#3e3e42', color: '#ccc', border: '1px solid #555',
                                    padding: '0.5rem 1rem', borderRadius: 4, cursor: 'pointer', fontSize: '0.8rem'
                                }}
                                onClick={() => setDeleteWidgetId(null)}
                            >Abbrechen</button>
                            <button
                                style={{
                                    background: '#b0413e', color: '#fff', border: '1px solid #c04f4b',
                                    padding: '0.5rem 1rem', borderRadius: 4, cursor: 'pointer', fontSize: '0.8rem'
                                }}
                                onClick={() => {
                                    EventBus.getInstance().publish('ui-widget:delete', { widgetId: deleteWidgetId });
                                    setDeleteWidgetId(null);
                                }}
                            >Löschen</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        position: 'relative',
        // Dimensionen & Layout aus CANVAS_DESIGN
        width: CANVAS_DESIGN.containerWidth,
        display: CANVAS_DESIGN.containerDisplay,
        flex: CANVAS_DESIGN.containerFlex,
        minHeight: CANVAS_DESIGN.containerMinHeight,
        maxHeight: CANVAS_DESIGN.containerMaxHeight,
        // Overflow aus CANVAS_DESIGN
        overflow: CANVAS_DESIGN.containerOverflowY,
        // Styling aus CANVAS_DESIGN
        backgroundColor: CANVAS_DESIGN.containerBackgroundColor,
        padding: '0',
        boxSizing: 'border-box',
    },
    loadingText: {
        color: '#999',
        textAlign: 'center',
        paddingTop: '2rem',
    },
    canvas: {
        // Layout aus CANVAS_DESIGN
        display: CANVAS_DESIGN.canvasDisplay,
        flexDirection: CANVAS_DESIGN.canvasFlexDirection,
        width: CANVAS_DESIGN.canvasWidth,
        // Styling aus CANVAS_DESIGN
        backgroundColor: CANVAS_DESIGN.canvasBackgroundColor,
        boxShadow: CANVAS_DESIGN.sectionShadow,
        boxSizing: 'border-box',
        position: 'relative',
        // Nutze konfigurierten unteren Abstand; Reachability übernimmt dynamic spacer
        paddingBottom: CANVAS_SPACING.bottomSpacing,
    },
    placeholder: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flex: 1,
        minHeight: '400px',
        backgroundColor: '#2d2d2d',
        cursor: 'pointer',
    },
    addFirstSectionButton: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        fontSize: '1.2rem',
        color: '#ccc',
        padding: '1rem 2rem',
        border: '2px dashed #555',
        borderRadius: '8px',
        transition: 'background-color 0.2s, border-color 0.2s',
    },
    addIcon: {
        fontSize: '2rem',
        lineHeight: 1,
    },
    sectionInserter: {
        height: '40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'opacity 0.2s ease-in-out',
        position: 'relative',
        margin: '8px 0',
        opacity: 0.6,
    },
    inserterButton: {
        backgroundColor: 'rgba(0, 122, 204, 0.2)',
        border: '2px dashed rgba(0, 170, 255, 0.4)',
        color: '#00aaff',
        cursor: 'pointer',
        borderRadius: '4px',
        width: '100%',
        maxWidth: '200px',
        height: '36px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '18px',
        lineHeight: '36px',
        fontWeight: 'bold',
        boxShadow: 'none',
        transition: 'all 0.2s',
    },
    topDropIndicator: {
        position: 'absolute',
        top: '0',
        left: '0',
        right: '0',
        height: '40px',
        backgroundColor: 'rgba(0, 170, 255, 0.2)',
        border: '2px dashed #00aaff',
        zIndex: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#00aaff',
        fontWeight: 'bold',
        fontSize: '0.9rem',
    },
};

export default UIEditorPanel;
