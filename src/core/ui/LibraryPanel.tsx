/**
 * LibraryPanel
 * DATAFLOW DEBUG: library-panel
 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('library-panel', () => {
    console.log('[LibraryPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

// Debug Flags für Dataflow Debugging
declare global {
    interface Window {
        __DEBUG_LIBRARY_PANEL__?: boolean;
        __TRIGGER_LIBRARY_PANEL__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_LIBRARY_PANEL__ ?? false;
const TRIGGER = () => window.__TRIGGER_LIBRARY_PANEL__ ?? false;

import './styles/library.css';
import { createPortal } from 'react-dom';
import useDynamicSpacer from './hooks/useDynamicSpacer';
import { LIBRARY_SPACING } from './librarySpacingConfig';
import { LIBRARY_DESIGN } from './libraryDesignConfig';
import ComponentCard from './ComponentCard';
import { EventBus } from '../ecs/EventBus';
import { dataService } from '../data/dataService';
import { useAuth } from '../auth/AuthContext';
import { WindowDefinitionService } from '../services/WindowDefinitionService';
import { visibilityService } from '../services/VisibilityService';
import WidgetManifestService from '../services/WidgetManifestService'; // Import default

type MainView = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';

// Define the category structure (for category filter menu)
// NODE CATEGORIES REMOVED - now in Node Panel Tab (LeftSidebar "Nodes" Tab)
const LIBRARY_CATEGORIES = [
    'Layout',
    'Funktionen (Steuerung)',
    'Funktionen (Visuale Komponenten)',
    'Datengesteuerte Widgets', // NEW: Widgets with Node-Integration (Display Node Value, Progress Bar, Percentage Display)
    'Windows', // Saved window designs (displayMode='window')
    'Popups', // Saved popup designs (displayMode='popup')
    'Hover', // Saved hover designs (displayMode='hover')
    'Entity Templates'
] as const;

interface LibraryPanelProps {
    activeMainView: MainView;
    projectId: string | null;
}

interface ManifestItem {
    id: string;
    dbId?: string; // Original database UUID (for DB updates)
    name: string;
    description: string;
    category: string;
    type: 'widget' | 'template';
    componentType?: string; // NEW: For saved designs (empty-function/empty-window/empty-popup)
    metadata?: Record<string, any>; // NEW: Additional data for widget instantiation
    isAdminTemplate?: boolean;
    tileTitle?: string;
    listTitle?: string;
    previewImageUrl?: string;
    showPreviewImage?: boolean;
    detailText?: string;
    showDetailText?: boolean;
}

const LibraryPanel: React.FC<LibraryPanelProps> = ({ activeMainView, projectId }) => {
    const [libraryItems, setLibraryItems] = useState<ManifestItem[]>([]);
    const [customWidgets, setCustomWidgets] = useState<ManifestItem[]>([]);
    const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    // Auto-expand all categories by default
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(() => {
        const allExpanded: Record<string, boolean> = {};
        LIBRARY_CATEGORIES.forEach(cat => allExpanded[cat] = true);
        return allExpanded;
    });
    // View mode state (grid | list)
    const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => (localStorage.getItem('library:viewMode') as 'grid' | 'list') || 'grid');
    const [panelWidth, setPanelWidth] = useState<number>(0);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const contentRef = React.useRef<HTMLDivElement>(null);
    // Make #library-content the actual scroll container and compute spacer against it
    // Dynamischer Spacer nutzt konfigurierbare Werte (siehe librarySpacingConfig.ts)
    const spacerHeight = useDynamicSpacer(contentRef, contentRef, { minPx: LIBRARY_SPACING.dynamicSpacerMinPx, bufferPx: LIBRARY_SPACING.dynamicSpacerBufferPx });
    const { user } = useAuth();

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;

        DataflowServiceRegistry.registerTriggerCallback('library-panel', () => {
            // Debug: Check for Heading and Image widgets
            const headingWidget = libraryItems.find(item => item.name === 'Heading');
            const imageWidget = libraryItems.find(item => item.name === 'Image');

            console.log('[LibraryPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                activeMainView,
                projectId,
                libraryItemCount: libraryItems.length,
                customWidgetCount: customWidgets.length,
                isLoading,
                viewMode,
                // Debug: Heading/Image visibility
                headingWidget: headingWidget ? { id: headingWidget.id, category: headingWidget.category } : 'NOT FOUND',
                imageWidget: imageWidget ? { id: imageWidget.id, category: imageWidget.category } : 'NOT FOUND',
                allWidgetNames: libraryItems.filter(i => i.type === 'widget').map(i => i.name)
            });
        });

        // Kein cleanup return - Callback bleibt registriert
    }, []);

    // Load Saved Designs from WindowDefinitionService (categorize by displayMode)
    useEffect(() => {
        if (!projectId) {
            setCustomWidgets([]);
            return;
        }

        const loadSavedDesigns = async () => {
            try {
                const definitions = await WindowDefinitionService.getInstance().listFull(projectId);

                const savedDesignItems: ManifestItem[] = definitions.map(d => {
                    // Map displayMode to category + componentType
                    let category: string;
                    let componentType: string;
                    let description: string;

                    switch (d.displayMode) {
                        case 'function':
                            category = 'Funktionen (Visuale Komponenten)';
                            componentType = 'empty-function';
                            description = 'Saved function/component design';
                            break;
                        case 'window':
                            category = 'Windows';
                            componentType = 'empty-function'; // Use empty-function as universal placeholder
                            description = 'Saved window design';
                            break;
                        case 'popup':
                            category = 'Popups';
                            componentType = 'empty-function'; // Use empty-function as universal placeholder
                            description = 'Saved popup design';
                            break;
                        case 'hover':
                            category = 'Hover';
                            componentType = 'empty-function'; // Universal placeholder
                            description = 'Saved hover design';
                            break;
                        default:
                            category = 'Windows';
                            componentType = 'empty-function'; // Use empty-function as universal placeholder
                            description = 'Saved design (legacy)';
                    }

                    return {
                        id: `custom-window:${d.id}`, // Use custom-window format for drag&drop
                        name: d.name,
                        description,
                        category,
                        type: 'widget' as 'widget',
                        componentType, // Store componentType for widget instantiation
                        previewImageUrl: d.previewImageUrl,
                        showPreviewImage: !!d.previewImageUrl,
                        metadata: {
                            designId: d.id, // Store original design ID for loading
                            functionId: d.displayMode === 'function' ? d.id : undefined,
                            windowId: d.displayMode === 'window' ? d.id : undefined,
                            popupId: d.displayMode === 'popup' ? d.id : undefined,
                            projectId: projectId
                        }
                    };
                });
                setCustomWidgets(savedDesignItems);
            } catch (err) {
                console.error('[LibraryPanel] Failed to load saved designs:', err);
                setCustomWidgets([]);
            }
        };

        loadSavedDesigns();

        // Subscribe to window:saved event for live refresh
        const eventBus = EventBus.getInstance();
        const windowSavedHandler = (payload: any) => {
            if (payload.projectId === projectId) {
                loadSavedDesigns(); // Reload designs when new one is saved
            }
        };
        eventBus.subscribe('window:saved', windowSavedHandler);

        return () => {
            eventBus.unsubscribe('window:saved', windowSavedHandler);
        };
    }, [projectId]);

    // Task 235: Category filter menu state
    const [showCategoryFilterMenu, setShowCategoryFilterMenu] = useState(false);
    const [categoryConfigs, setCategoryConfigs] = useState<Record<string, string[]>>({});
    const [configIds, setConfigIds] = useState<Record<string, string>>({}); // categoryName -> documentId
    const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
    const isSuperAdmin = user?.labels?.includes('superadmin');

    // RMB Context Menu State for changing widget category
    const [contextMenuWidget, setContextMenuWidget] = useState<ManifestItem | null>(null);
    const [contextMenuPosition, setContextMenuPosition] = useState<{ top: number; left: number } | null>(null);

    // Handle RMB on widget to show category change menu
    const handleWidgetContextMenu = (e: React.MouseEvent, item: ManifestItem) => {
        e.preventDefault();
        e.stopPropagation();
        // Only allow superadmins to change widget categories
        if (!isSuperAdmin) return;
        setContextMenuWidget(item);
        setContextMenuPosition({ top: e.clientY, left: e.clientX });
    };

    // Change widget category in database
    const handleChangWidgetCategory = async (widget: ManifestItem, newCategory: string) => {
        try {
            // Use dbId (original UUID) for database update, fallback to id
            const dbId = widget.dbId || widget.id;

            // Update in database
            await dataService.update('WIDGETS', dbId, { category: newCategory } as any);

            // Update local state (match by id for UI)
            setLibraryItems(prev => prev.map(item =>
                item.id === widget.id ? { ...item, category: newCategory } : item
            ));

            console.log(`[LibraryPanel] Widget "${widget.name}" (dbId: ${dbId}) moved to category "${newCategory}"`);
            setContextMenuWidget(null);
            setContextMenuPosition(null);
        } catch (err: any) {
            console.error('[LibraryPanel] Failed to change widget category:', err);
            alert(`Fehler beim Ändern der Kategorie: ${err.message}`);
        }
    };

    // Close context menu on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (contextMenuWidget) {
                const target = e.target as HTMLElement;
                if (!target.closest('[data-widget-context-menu]')) {
                    setContextMenuWidget(null);
                    setContextMenuPosition(null);
                }
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [contextMenuWidget]);

    // Task 235: Load category configs from database
    useEffect(() => {
        const loadCategoryConfigs = async () => {
            try {
                const configs = await dataService.getAll<any>('EDITOR_LIBRARY_CONFIG');
                const configMap: Record<string, string[]> = {};
                const idMap: Record<string, string> = {};
                configs.forEach((config: any) => {
                    configMap[config.categoryName] = config.visibleInEditors || [];
                    idMap[config.categoryName] = config.id;
                });
                setCategoryConfigs(configMap);
                setConfigIds(idMap);
            } catch (err) {
                console.warn('[LibraryPanel] editor_library_config collection not found (will create on first save)');
            }
        };
        loadCategoryConfigs();
    }, []);

    useEffect(() => {
        const fetchManifests = async () => {
            try {
                setIsLoading(true);

                const [widgetData, templateData] = await Promise.all([
                    // FIX: Use uppercase constant for collection name as required by dataService.
                    dataService.getAll<any>('WIDGETS'),
                    // FIX: Use uppercase constant for collection name as required by dataService.
                    dataService.getAll<any>('ENTITY_TEMPLATES')
                    // NODES removed - now in Node Panel Tab (LeftSidebar)
                ]);

                // DEBUG: Log what we got from the database
                let filteredTemplates = templateData;

                // FIX: Appwrite uses labels for roles, not a roles array
                if (!isSuperAdmin) {
                    // Normal users only see their own templates
                    // For now, we'll show all templates but mark admin ones
                    // TODO: Add user ownership field to templates
                    filteredTemplates = templateData.map((template: any) => ({
                        ...template,
                        isAdminTemplate: false // Placeholder - will be determined by ownership
                    }));
                } else {
                    // Superadmin sees all templates with admin attribution
                    filteredTemplates = templateData.map((template: any) => ({
                        ...template,
                        isAdminTemplate: true // All templates are admin templates for superadmin
                    }));
                }


                const processedTemplates: ManifestItem[] = filteredTemplates.map((t: any) => ({
                    ...t,
                    category: t.category || 'Entity Templates',
                    type: 'template' as 'template',
                }));

                // FIX BUG-001: Create mapping from Database Widget Names to Self-Manifest componentType IDs
                // This ensures Drag&Drop uses the correct ID that WidgetRegistry understands
                const nameToComponentType: Record<string, string> = {
                    // Layout
                    'Section': 'layout-section',
                    'Spacer': 'spacer',
                    // Visual Components  
                    'Heading': 'heading',
                    'Image': 'image',
                    'Button': 'button',
                    'Label': 'label',
                    // Data Display
                    'Template Display (Data)': 'template-display-functional',
                    'Template Display (Visual)': 'template-display-visual',
                    'Task List': 'task-list',
                    'Create Task Form': 'create-task-form',
                    'Click Counter': 'click-counter',
                    // Node-Driven Widgets (Self-Manifest)
                    'Progress Bar': 'progress-bar',
                    'Percentage Display': 'percentage-display',
                    'Display Node Value': 'display-node-value',
                    // Functions
                    'Empty Function': 'empty-function',
                    // Profile
                    'Profile Widget': 'profile-widget',
                    'Profile Widget (Character Stats)': 'profile-widget', // Duplicate from DB, maps to same component
                    // Examples (Duplicates from Cleanup - map to deprecated to suppress warnings)
                    'Health Bar (Example)': 'health-bar-example',
                };

                // Define deprecated widget names to skip warnings
                const deprecatedWidgetNames = ['Empty Window', 'Empty Popup', 'Health Bar (Example)'];

                const processedWidgets: ManifestItem[] = widgetData.map((w: any) => {
                    const mappedId = nameToComponentType[w.name];
                    // DEBUG BUG-001: Log unmapped widgets (skip deprecated ones)
                    if (!mappedId && !deprecatedWidgetNames.includes(w.name)) {
                        console.warn(`[LibraryPanel] Widget name not mapped: "${w.name}" (UUID: ${w.id})`);
                    }

                    // Unpack config if present (backward compatibility)
                    let unpackProps: any = {};
                    if (w.config) {
                        try {
                            const parsed = JSON.parse(w.config);
                            unpackProps = parsed; // Contains properties, styles, metadata
                        } catch (e) {
                            console.warn('[LibraryPanel] Failed to parse config for widget:', w.name);
                        }
                    }

                    return {
                        ...w,
                        // Restore unpacked values if needed by UI/Inspector
                        // metadata is in ManifestItem interface, so we should restore it
                        metadata: unpackProps.metadata || w.metadata,
                        // properties/styles are not in ManifestItem but might be used by consumers
                        // casting to any. We restore them just in case.
                        properties: unpackProps.properties || w.properties,
                        styles: unpackProps.styles || w.styles,

                        id: mappedId || w.id, // Map name to componentType, fallback to UUID
                        dbId: w.id, // Store original DB UUID for category updates
                        type: 'widget' as 'widget',
                    };
                });

                // Ensure newly added template display widget categories are mapped if missing
                // They come from manifest with category 'widgets' which maps to 'Funktionen (Visuale Komponenten)'
                const augmentedWidgets = processedWidgets.map(w => {
                    if (w.category && w.category.toLowerCase() === 'widgets') {
                        return { ...w, category: 'Funktionen (Visuale Komponenten)' };
                    }
                    return w;
                });

                // Optionally expose System UI items for Superadmin
                // FIX: Appwrite uses labels for roles, not a roles array
                const systemItems: ManifestItem[] = isSuperAdmin ? [
                    { id: 'system-window-frame', name: 'System Window Frame', description: 'Base window skeleton (header/content/footer).', category: 'Funktionen (Steuerung)', type: 'widget' },
                    { id: 'system-modal', name: 'System Modal', description: 'Full-screen modal overlay + centered panel.', category: 'Funktionen (Steuerung)', type: 'widget' },
                    { id: 'system-tabs', name: 'System Tabs', description: 'Tab bar + content panes.', category: 'Funktionen (Steuerung)', type: 'widget' },
                ] : [];

                // Combine and de-duplicate by id (prefer database/persisted items over synthetic system items)
                // Include customWidgets from WindowDefinitionService
                // Nodes removed - now in Node Panel Tab (LeftSidebar)
                const combined: ManifestItem[] = [...augmentedWidgets, ...processedTemplates, ...systemItems, ...customWidgets];
                const uniqueById = Object.values(
                    combined.reduce((acc: Record<string, ManifestItem>, item) => {
                        if (!acc[item.id]) acc[item.id] = item; // first wins
                        return acc;
                    }, {} as Record<string, ManifestItem>)
                );

                // Filter out deprecated EmptyWindow/EmptyPopup widgets that may still exist in database
                // These widgets are legacy and should not appear in the library panel
                const deprecatedWidgetNamesFilter = ['Empty Window', 'Empty Popup'];
                let filteredUnique = uniqueById.filter(item => !deprecatedWidgetNamesFilter.includes(item.name));

                // ---------------------------------------------------------
                // PHASE 1.5.12: APPLY VISIBILITY RESTRICTIONS
                // Only apply for non-admin users. SuperAdmin/Admin always see everything.
                // ---------------------------------------------------------
                const userRole = user?.labels?.includes('superadmin') ? 'superadmin'
                    : user?.labels?.includes('admin') ? 'admin'
                        : 'user';

                // SuperAdmin and Admin see everything - skip visibility filtering
                if (userRole !== 'superadmin' && userRole !== 'admin' && visibilityService) {
                    filteredUnique = filteredUnique.filter(item => {
                        if (item.type === 'widget') {
                            // Check widget visibility
                            return visibilityService.isWidgetVisible(item.id);
                        } else {
                            // Templates are generally visible if they passed the DB query role check,
                            // but we could apply additional logic here if needed.
                            // For now, allow all templates that reached this point.
                            return true;
                        }
                    });
                    console.log(`[LibraryPanel] 🔒 Applied User Restrictions. Items remaining: ${filteredUnique.length}`);
                } else {
                    console.log(`[LibraryPanel] ✅ ${userRole} - Showing all ${filteredUnique.length} items (no restrictions)`);
                }
                // ---------------------------------------------------------

                setLibraryItems(filteredUnique);
                setError(null);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchManifests();
    }, [user, customWidgets]);

    useEffect(() => {
        const handleDeselect = () => {
            if (selectedItemId) {
                setSelectedItemId(null);
                EventBus.getInstance().publish('preview:clear');
            }
        };

        EventBus.getInstance().subscribe('entity:selected', handleDeselect);
        EventBus.getInstance().subscribe('ui-widget:selected', handleDeselect);

        return () => {
            EventBus.getInstance().unsubscribe('entity:selected', handleDeselect);
            EventBus.getInstance().unsubscribe('ui-widget:selected', handleDeselect);
        };
    }, [selectedItemId]);

    const handleSelectItem = (item: ManifestItem) => {
        const wasSelected = selectedItemId === item.id;
        const newSelectedId = wasSelected ? null : item.id;

        setSelectedItemId(newSelectedId);

        // Publish events AFTER setState to avoid render-phase updates
        if (newSelectedId) {
            if (item.type === 'template') {
                EventBus.getInstance().publish('preview:template', { templateId: newSelectedId });
            } else if (item.type === 'widget') {
                // Publish dedicated library selection so Inspector can show a preview of manifest info
                EventBus.getInstance().publish('library:widget:selected', { item });
            }
        } else {
            EventBus.getInstance().publish('preview:clear');
        }
    };

    const handleCategoryChange = async (widgetId: string, newCategory: string) => {
        try {
            // Update local state immediately for responsive UI
            setLibraryItems(prevItems => prevItems.map(item =>
                item.id === widgetId ? { ...item, category: newCategory } : item
            ));

            // Persist to database
            // Find the item to determine its type (widget or template)
            const item = libraryItems.find(i => i.id === widgetId);
            if (!item) return;

            const collection = item.type === 'widget' ? 'WIDGETS' : 'ENTITY_TEMPLATES';
            await dataService.update(collection, widgetId, { category: newCategory } as any);
        } catch (err: any) {
            console.error('❌ Fehler beim Speichern der Kategorie:', err);
            // Revert local state on error
            const item = libraryItems.find(i => i.id === widgetId);
            if (item) {
                setLibraryItems(prevItems => prevItems.map(i =>
                    i.id === widgetId ? { ...i, category: item.category } : i
                ));
            }
        }
    };

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => ({
            ...prev,
            [category]: !prev[category]
        }));
    };

    const handleOpenInWindowsEditor = (widgetId: string) => {
        // Publish event to create a new window design with this widget
        EventBus.getInstance().publish('window:create-design', widgetId);
    };

    // Task 235: Toggle central category filter menu
    const toggleCategoryFilterMenu = (event: React.MouseEvent) => {
        event.stopPropagation();

        if (showCategoryFilterMenu) {
            setShowCategoryFilterMenu(false);
            setMenuPosition(null);
        } else {
            const button = event.currentTarget as HTMLElement;
            const rect = button.getBoundingClientRect();
            setMenuPosition({
                top: rect.bottom + 4,
                left: rect.left
            });
            setShowCategoryFilterMenu(true);
        }
    };

    // Task 235: Toggle editor visibility for category
    const toggleEditorVisibility = async (category: string, editor: MainView) => {
        const configValue = categoryConfigs[category];
        // FIX: Treat empty arrays as "all editors visible"
        const currentVisibility = (configValue && configValue.length > 0)
            ? configValue
            : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
        const newVisibility = currentVisibility.includes(editor)
            ? currentVisibility.filter(e => e !== editor)
            : [...currentVisibility, editor];

        // Optimistic update
        const previousConfig = categoryConfigs[category];
        setCategoryConfigs(prev => ({ ...prev, [category]: newVisibility }));

        try {
            const existingConfigId = configIds[category];

            if (existingConfigId) {
                // Update existing config (no GET needed, we have the ID)
                await dataService.update('EDITOR_LIBRARY_CONFIG', existingConfigId, {
                    visibleInEditors: newVisibility
                } as any);
            } else {
                // Create new config
                const newConfig = await dataService.create('EDITOR_LIBRARY_CONFIG', {
                    categoryName: category,
                    visibleInEditors: newVisibility
                } as any);
                // Store the ID for future updates
                setConfigIds(prev => ({ ...prev, [category]: newConfig.id }));
            }
        } catch (err: any) {
            console.error('[LibraryPanel] Failed to save category config:', err);
            // Rollback on error
            setCategoryConfigs(prev => ({ ...prev, [category]: previousConfig || [] }));
        }
    };

    const visibleItems = useMemo(() => {
        // UPDATED CATEGORY REMAP: Behalte Windows & Popups immer sichtbar (auch im UI Editor)
        const categoryMapping: Record<string, string> = {
            'ui elements': 'Layout',
            'forms': 'Layout',
            'data display': 'Layout',
            'sections': 'Layout',
            'columns': 'Layout',
            'widgets': 'Funktionen (Visuale Komponenten)',
            'ui components': 'Funktionen (Visuale Komponenten)',
            'content': 'Funktionen (Visuale Komponenten)',
            'entity templates': 'Entity Templates',
            'graph nodes': 'Nodes',
            'logic': 'Funktionen (Steuerung)',
            'event handlers': 'Funktionen (Steuerung)',
            'system': 'Funktionen (Steuerung)'
        };
        return libraryItems.map(item => {
            const oldCategory = item.category.toLowerCase();
            const newCategory = categoryMapping[oldCategory] || item.category;
            return { ...item, category: newCategory };
        });
    }, [libraryItems]);

    const filteredItems = useMemo(() => {
        if (!searchTerm) return visibleItems;
        return visibleItems.filter(item =>
            item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            item.category.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [visibleItems, searchTerm]);

    const groupedItems = useMemo(() => {
        const hasConfigs = Object.keys(categoryConfigs).length > 0;

        // Task 235: Filter categories based on active editor
        // FIX: Show ALL items if categoryConfigs not yet loaded (empty object)
        // FIX2: Also handle empty arrays - treat them as "show in all editors"
        const filteredByEditor = hasConfigs
            ? filteredItems.filter(item => {
                const category = item.category || 'Uncategorized';
                const configValue = categoryConfigs[category];
                // FIX: If config exists but is empty array, treat as "all editors visible"
                const visibleEditors = (configValue && configValue.length > 0)
                    ? configValue
                    : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
                return visibleEditors.includes(activeMainView);
            })
            : filteredItems; // Show all items until configs load

        const grouped = filteredByEditor.reduce((acc, item) => {
            const category = item.category || 'Uncategorized';
            if (!acc[category]) {
                acc[category] = [];
            }
            acc[category].push(item);
            return acc;
        }, {} as Record<string, ManifestItem[]>);

        return grouped;
    }, [filteredItems, categoryConfigs, activeMainView]);

    const allCategories = useMemo(() => {
        // Always show all predefined categories, even if empty
        const existingCategories = [...new Set(libraryItems.filter(item => item.type === 'widget').map(w => w.category || 'Uncategorized'))];
        const allCats: string[] = [...LIBRARY_CATEGORIES];

        // Add any additional categories that aren't in the predefined list
        existingCategories.forEach((cat: string) => {
            if (!allCats.includes(cat)) {
                allCats.push(cat);
            }
        });

        return allCats;
    }, [libraryItems]);

    // Close Datei dropdown on outside click or ESC
    // Removed Datei menu logic (cleanup of old effect)

    // Compute menu position when opening (use fixed to escape overflow/stacking)
    // Track panel width to adapt card compaction (no auto switch of viewMode)
    useEffect(() => {
        const ro = new ResizeObserver(entries => {
            for (const entry of entries) {
                const w = Math.floor(entry.contentRect.width);
                setPanelWidth(w);
            }
        });
        if (panelRef.current) ro.observe(panelRef.current);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        localStorage.setItem('library:viewMode', viewMode);
    }, [viewMode]);

    // Task 235: Close category filter menu on outside click
    useEffect(() => {
        if (!showCategoryFilterMenu) return;

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            // Check if click is on checkbox or label inside menu
            const isCheckboxClick = target.closest('input[type="checkbox"]') || target.closest('label');
            if (isCheckboxClick && target.closest('[data-category-menu]')) {
                // Don't close menu on checkbox/label click
                return;
            }
            if (!target.closest('[data-category-menu]')) {
                setShowCategoryFilterMenu(false);
                setMenuPosition(null);
            }
        };

        // Use timeout to allow checkbox onChange to complete first
        const timer = setTimeout(() => {
            document.addEventListener('click', handleClickOutside);
        }, 0);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('click', handleClickOutside);
        };
    }, [showCategoryFilterMenu]);

    // Listen for widget metadata updates from Superadmin inspector
    useEffect(() => {
        const handleWidgetUpdated = (payload: any) => {
            const { widgetId, category, tileTitle, listTitle, showPreviewImage, showDetailText, previewImageUrl, detailText } = payload || {};
            setLibraryItems(prev => prev.map(item => {
                if (item.id !== widgetId) return item;
                return {
                    ...item,
                    category: category || item.category,
                    tileTitle: tileTitle ?? item.tileTitle,
                    listTitle: listTitle ?? item.listTitle,
                    showPreviewImage: showPreviewImage ?? item.showPreviewImage,
                    showDetailText: showDetailText ?? item.showDetailText,
                    previewImageUrl: previewImageUrl ?? item.previewImageUrl,
                    detailText: detailText ?? item.detailText,
                };
            }));
        };
        EventBus.getInstance().subscribe('library:widget:updated', handleWidgetUpdated);
        return () => EventBus.getInstance().unsubscribe('library:widget:updated', handleWidgetUpdated);
    }, []);

    // Close Datei dropdown on outside click or ESC
    // Removed Datei menu logic (second cleanup effect)

    return (
        <>
            <div id="library-panel" data-debug-id="DEBUG_LIBRARY_PANEL" ref={panelRef} style={styles.panelContainer}>
                <div id="library-header" data-debug-id="DEBUG_LIBRARY_HEADER" style={styles.searchContainer}>
                    {isSuperAdmin && (
                        <>
                            <button
                                style={styles.categoryFilterButton}
                                onClick={toggleCategoryFilterMenu}
                                title="Category Visibility Settings"
                                data-category-menu
                            >
                                ⋮
                            </button>
                        </>
                    )}
                    <input
                        type="text"
                        placeholder="Search library..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={styles.searchInput}
                    />
                    <div style={styles.viewToggleWrapper}>
                        <button
                            style={viewMode === 'grid' ? styles.toggleActive : styles.toggleButton}
                            title="Kachelansicht"
                            onClick={() => setViewMode('grid')}
                        >
                            □
                        </button>
                        <button
                            style={viewMode === 'list' ? styles.toggleActive : styles.toggleButton}
                            title="Listenansicht"
                            onClick={() => setViewMode('list')}
                        >
                            ≡
                        </button>
                    </div>
                </div>

                <div id="library-content" className="scroll-container-gutter" data-debug-id="DEBUG_LIBRARY_CONTENT" ref={contentRef} style={styles.contentContainer}>
                    {isLoading && <p>Loading library...</p>}
                    {error && <p style={styles.errorText}>Error: {error}</p>}
                    {!isLoading && !error && allCategories.map(category => {
                        const items = (groupedItems[category] || []) as ManifestItem[];
                        const isExpanded = !!expandedCategories[category];
                        const configValue = categoryConfigs[category];
                        // FIX: Treat empty arrays as "show in all editors"
                        const visibleEditors = (configValue && configValue.length > 0)
                            ? configValue
                            : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
                        const isVisibleInEditor = visibleEditors.includes(activeMainView);
                        if (!isVisibleInEditor) return null;
                        if (items.length === 0) return null;
                        return (
                            <div key={category}>
                                <h5 style={styles.groupHeader} onClick={() => toggleCategory(category)}>
                                    <span style={{ ...styles.arrow, transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>►</span>
                                    {category}
                                </h5>
                                {isExpanded && (
                                    <div style={viewMode === 'grid' ? styles.grid : styles.list}>
                                        {items.map(item => (
                                            <div
                                                key={item.id}
                                                onContextMenu={(e) => handleWidgetContextMenu(e, item)}
                                                style={{ display: 'contents' }}
                                            >
                                                <ComponentCard
                                                    templateId={item.id}
                                                    name={item.name}
                                                    description={item.description}
                                                    isSelected={selectedItemId === item.id}
                                                    onClick={() => handleSelectItem(item)}
                                                    isAdminTemplate={item.isAdminTemplate}
                                                    viewMode={viewMode}
                                                    panelWidth={panelWidth}
                                                    tileTitle={item.tileTitle}
                                                    listTitle={item.listTitle}
                                                    previewImageUrl={item.previewImageUrl}
                                                    showPreviewImage={item.showPreviewImage}
                                                    detailText={item.detailText}
                                                    showDetailText={item.showDetailText}
                                                    showOpenButton={false}
                                                    onOpenClick={() => handleOpenInWindowsEditor(item.id)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    <div data-dynamic-spacer="true" style={{ height: spacerHeight }} />
                </div>
            </div>
            {/* Task 235: Simple category filter menu for current editor only */}
            {showCategoryFilterMenu && menuPosition && createPortal(
                <div
                    style={{
                        ...styles.categoryDropdown,
                        position: 'fixed',
                        top: menuPosition.top,
                        left: menuPosition.left,
                        maxHeight: '400px',
                        overflowY: 'hidden'
                    }}
                    data-category-menu
                >
                    <div style={styles.dropdownHeader}>
                        Kategorien im {activeMainView === 'scene' ? 'Scene Editor' :
                            activeMainView === 'ui-editor' ? 'UI Editor' :
                                activeMainView === 'logic-graph' ? 'Logic Graph' :
                                    activeMainView === 'layers' ? 'Layers' : 'Windows Editor'}:
                    </div>
                    {allCategories.map(category => {
                        const configVal = categoryConfigs[category];
                        // FIX: Treat empty arrays as "all editors visible"
                        const visibleEditors = (configVal && configVal.length > 0)
                            ? configVal
                            : ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows'];
                        const isVisible = visibleEditors.includes(activeMainView);

                        return (
                            <label key={category} style={styles.categoryCheckboxLabel} data-category-menu>
                                <input
                                    type="checkbox"
                                    checked={isVisible}
                                    onChange={(e) => {
                                        e.stopPropagation();
                                        toggleEditorVisibility(category, activeMainView);
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    style={styles.checkbox}
                                    data-category-menu
                                />
                                <span style={styles.categoryLabelText}>{category}</span>
                            </label>
                        );
                    })}
                </div>,
                document.body
            )}

            {/* RMB Context Menu for Widget Category Change (SuperAdmin only) */}
            {/* Design: Exakt wie Logic Graph Context Menu (button-style items) */}
            {contextMenuWidget && contextMenuPosition && isSuperAdmin && createPortal(
                <div
                    data-widget-context-menu
                    style={{
                        ...styles.contextMenu,
                        position: 'fixed',
                        // BUGFIX: Prevent menu from being cut off at bottom of screen
                        top: Math.min(contextMenuPosition.top, window.innerHeight - (LIBRARY_CATEGORIES.length * 34 + 80)),
                        left: Math.min(contextMenuPosition.left, window.innerWidth - 220),
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div style={styles.contextMenuHeader}>
                        Kategorie ändern: {contextMenuWidget.name}
                    </div>
                    {LIBRARY_CATEGORIES.map(cat => (
                        <button
                            key={cat}
                            style={{
                                ...styles.contextMenuItem,
                                backgroundColor: contextMenuWidget.category === cat ? '#4a6a4a' : '#3a3a3d',
                                borderColor: contextMenuWidget.category === cat ? '#5a8a5a' : '#4a4a4e',
                            }}
                            onMouseEnter={(e) => {
                                if (contextMenuWidget.category !== cat) {
                                    e.currentTarget.style.backgroundColor = '#4a4a4e';
                                }
                            }}
                            onMouseLeave={(e) => {
                                if (contextMenuWidget.category !== cat) {
                                    e.currentTarget.style.backgroundColor = '#3a3a3d';
                                }
                            }}
                            onClick={() => handleChangWidgetCategory(contextMenuWidget, cat)}
                        >
                            {contextMenuWidget.category === cat && <span>✓</span>}
                            {cat}
                        </button>
                    ))}
                </div>,
                document.body
            )}
        </>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    panelContainer: {
        padding: LIBRARY_SPACING.panelPadding,
        flex: 1,
        display: 'flex',
        flexDirection: 'column' as const,
        minHeight: 0,
        overflow: 'hidden', // give scroll ownership to inner content container
    } as React.CSSProperties & { ['data-debug-id']?: string },
    searchContainer: {
        marginBottom: LIBRARY_SPACING.searchMarginBottom,
        display: 'flex',
        gap: LIBRARY_SPACING.searchGap,
        alignItems: 'center',
        position: 'relative',
        minWidth: 0,
        padding: LIBRARY_SPACING.searchPadding,
    },
    searchInput: {
        flex: '1 1 0', // allow shrinking while keeping toggle buttons visible
        minWidth: 0,
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        boxSizing: 'border-box'
    },
    fileMenuWrapper: {
        position: 'relative',
        flexShrink: 0,
    },
    viewToggleWrapper: {
        display: 'flex',
        gap: '0.25rem',
        flexShrink: 0,
        flex: '0 0 auto',
    },
    toggleButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        width: 28,
        height: 28,
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    toggleActive: {
        backgroundColor: '#007acc',
        color: '#fff',
        border: '1px solid #2a77b5',
        width: 28,
        height: 28,
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dropdownMenu: {
        // Position is overridden to 'fixed' when rendered to escape any clipping.
        position: 'absolute',
        top: 0,
        left: 0,
        backgroundColor: '#3a3a3a',
        borderRadius: '4px',
        border: '1px solid #555',
        boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
        zIndex: 10050,
        padding: '0.5rem 0',
        minWidth: '160px',
        display: 'flex',
        flexDirection: 'column',
    },
    dropdownItem: {
        backgroundColor: 'transparent',
        border: 'none',
        color: '#eee',
        padding: '0.5rem 0.75rem',
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        fontSize: '0.85rem',
    },
    errorText: {
        color: '#ff8080',
    },
    groupHeader: {
        color: '#ccc',
        fontSize: '0.7rem',
        textTransform: 'uppercase',
        borderBottom: '1px solid #343434',
        padding: `${LIBRARY_SPACING.headerPaddingY} 0 ${LIBRARY_SPACING.headerPaddingY} 0`,
        marginTop: LIBRARY_SPACING.headerMarginTop,
        marginBottom: LIBRARY_SPACING.headerMarginBottom,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        position: 'relative',
    },
    arrow: {
        display: 'inline-block',
        marginRight: '0.5rem',
        transition: 'transform 0.2s',
    },
    // Task 235: Central category filter button
    categoryFilterButton: {
        backgroundColor: '#555',
        color: '#eee',
        border: '1px solid #666',
        width: 28,
        height: 28,
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '1rem',
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginRight: '0.5rem',
    },
    categoryDropdown: {
        // Will be rendered as fixed via Portal, base styles only
        marginTop: '0.25rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
        padding: '0.75rem',
        minWidth: '250px',
        zIndex: 10000,
    },
    dropdownHeader: {
        color: '#aaa',
        fontSize: '0.75rem',
        textTransform: 'uppercase',
        marginBottom: '0.75rem',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontWeight: 'bold',
    },
    categoryCheckboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.5rem',
        fontSize: '0.85rem',
        color: '#ddd',
        cursor: 'pointer',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
    },
    categoryLabelText: {
        flex: 1,
    },
    checkbox: {
        cursor: 'pointer',
        accentColor: '#007acc',
        width: '16px',
        height: '16px',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
        gap: LIBRARY_SPACING.gridGap,
    },
    list: {
        display: 'flex',
        flexDirection: 'column',
        gap: LIBRARY_SPACING.listGap,
    },
    contentContainer: {
        // Layout & Dimensionen aus LIBRARY_DESIGN
        display: LIBRARY_DESIGN.contentDisplay,
        flexDirection: LIBRARY_DESIGN.contentFlexDirection,
        width: LIBRARY_DESIGN.contentWidth,
        flex: 1,
        minHeight: LIBRARY_DESIGN.contentMinHeight,
        maxHeight: LIBRARY_DESIGN.contentMaxHeight,
        // Overflow aus LIBRARY_DESIGN
        overflowY: LIBRARY_DESIGN.contentOverflowY,
        overflowX: LIBRARY_DESIGN.contentOverflowX,
        // Spacing aus LIBRARY_SPACING
        paddingRight: LIBRARY_SPACING.contentPaddingRight,
        paddingBottom: LIBRARY_SPACING.bottomSpacing,
        boxSizing: 'border-box',
    },
    // RMB Context Menu Styles (UNIFIED: Matches Logic Graph design exactly)
    // Reference: src/core/ui/logic-graph/LogicGraphStyles.ts
    contextMenu: {
        position: 'relative',
        backgroundColor: '#2d2d30', // Logic Graph standard
        border: '1px solid #3e3e42', // Logic Graph standard
        borderRadius: 6, // Logic Graph standard
        padding: 8, // Logic Graph standard
        color: '#ddd',
        display: 'flex',
        flexDirection: 'column' as const,
        gap: 6, // Logic Graph standard
        boxShadow: '0 8px 16px rgba(0,0,0,0.6)', // Logic Graph standard
        minWidth: 200,
        zIndex: 10001,
    },
    contextMenuHeader: {
        color: '#aaa',
        fontSize: 11, // Smaller header
        padding: '4px 8px',
        borderBottom: '1px solid #3e3e42',
        marginBottom: 4,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
    },
    contextMenuDivider: {
        height: '1px',
        backgroundColor: '#3e3e42', // Logic Graph standard
        margin: '4px 0', // Logic Graph standard
    },
    // Logic Graph button-style context menu item
    contextMenuItem: {
        background: '#3a3a3d', // Logic Graph standard
        color: '#fff', // Logic Graph standard
        border: '1px solid #4a4a4e', // Logic Graph standard
        borderRadius: 4, // Logic Graph standard
        padding: '6px 8px', // Logic Graph standard
        cursor: 'pointer',
        textAlign: 'left' as const,
        fontSize: 12, // Logic Graph standard
        display: 'flex',
        alignItems: 'center',
        gap: 6,
    },
};

export default LibraryPanel;
