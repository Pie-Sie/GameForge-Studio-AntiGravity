import React, { useState, useEffect, useCallback } from 'react';
import TabSystem, { Tab } from './TabSystem';
import { EventBus } from '../ecs/EventBus';
import { World } from '../ecs/World';
import { IComponent } from '../ecs/Component';
import ComponentInspector from './ComponentInspector';
import { CommandManager } from '../commands/CommandManager';
import { UpdateComponentCommand } from '../commands/UpdateComponentCommand';
import PreviewInspector from './PreviewInspector';
import LayerInspectorPanel from './LayerInspectorPanel';
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService';
import { FrameConfig } from '../rendering/Renderer';
import BooleanCheckbox from './inputs/BooleanCheckbox';
import NumberInput from './inputs/NumberInput';
import useDynamicSpacer from './hooks/useDynamicSpacer';
import { INSPECTOR_SPACING } from './inspectorSpacingConfig';
import { INSPECTOR_DESIGN } from './inspectorDesignConfig';
import WidgetInspector from './WidgetInspector';
import { SectionData, ColumnData, WidgetData } from './UIEditorPanel';
import SectionInspector from './SectionInspector';
import ColumnInspector from './ColumnInspector';
import { useSafeAuth } from '../auth/AuthContext';
import { dataService } from '../data/dataService';
// FIX: Direct JSON imports instead of fetch (Vite doesn't serve src/ files)
import nodeManifestData from '../graph/node-manifest.json';
import templateManifestData from '../assets/template-manifest.json';

interface RightSidebarProps {
    world: World | null;
    frameConfig: FrameConfig;
    onFrameConfigChange: (newConfig: Partial<FrameConfig>) => void;
    isInspectorHelpVisible: boolean;
    onToggleInspectorHelp: () => void;
    activeMainView?: 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';
}

interface SelectedElement {
    type: 'entity' | 'template' | 'node' | 'widget' | 'section' | 'column';
    data: any;
}

const RightSidebar: React.FC<RightSidebarProps> = ({ 
    world,
    frameConfig, 
    onFrameConfigChange, 
    isInspectorHelpVisible,
    onToggleInspectorHelp,
    activeMainView = 'ui-editor',
}) => {
    const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
    const [templates, setTemplates] = useState<any[]>([]);
    const [nodes, setNodes] = useState<any[]>([]);
    const [selectedLayerItemId, setSelectedLayerItemId] = useState<string | null>(null);
    const [showLayerInspector, setShowLayerInspector] = useState(false);
    const auth = useSafeAuth();
    const user = auth?.user ?? null;

    // [BUG-001-B] Clear inspector state when editor view changes
    useEffect(() => {
        if ((window as any).__DEBUG_RIGHT_SIDEBAR__) {
            console.log(`[RightSidebar] Editor changed to: ${activeMainView} - clearing inspector state`);
        }
        setSelectedElement(null);
        setShowLayerInspector(false);
        setSelectedLayerItemId(null);
        
        // Publish deselection event to sync all components
        EventBus.getInstance().publish('ui-element:deselected');
    }, [activeMainView]);

    useEffect(() => {
        const fetchManifests = async () => {
            try {
                // Load templates from database with user permissions
                let loadedTemplates: any[] = [];
                try {
                    loadedTemplates = await dataService.getAll('ENTITY_TEMPLATES');
                    
                    // Filter templates based on user permissions
                    if (user) {
                        const isSuperAdmin = user.labels?.includes('superadmin') || user.labels?.includes('admin') || false;
                        if (!isSuperAdmin) {
                            // Normal users only see their own templates
                            // For now, we'll show all templates but mark admin ones
                            // TODO: Add user ownership field to templates
                            loadedTemplates = loadedTemplates.map(template => ({
                                ...template,
                                isAdminTemplate: false // Placeholder - will be determined by ownership
                            }));
                        } else {
                            // Superadmin sees all templates with admin attribution
                            loadedTemplates = loadedTemplates.map(template => ({
                                ...template,
                                isAdminTemplate: true // All templates are admin templates for superadmin
                            }));
                        }
                    }
                } catch (error) {
                    console.warn('Failed to load templates from database, falling back to static manifest:', error);
                    // Fallback to static manifest (directly imported - no fetch needed)
                    loadedTemplates = templateManifestData.templates.map((t: any) => ({
                        ...t,
                        isAdminTemplate: false
                    }));
                }

                // Load nodes from static manifest (directly imported - no fetch needed)
                const loadedNodes = nodeManifestData.nodes || [];

                setTemplates(loadedTemplates);
                setNodes(loadedNodes);
            } catch (error) {
                console.error("Failed to fetch manifests for inspector preview:", error);
            }
        };
        fetchManifests();
    }, [user]);
    
    const updateComponents = useCallback((entityId: number) => {
        if (world) {
            const components = world.getComponentsForEntity(entityId);
            setSelectedElement({ type: 'entity', data: { id: entityId, components }});
        }
    }, [world]);

    useEffect(() => {
        const eventBus = EventBus.getInstance();

        const handleEntitySelection = (payload: { entityId: number }) => {
            if (payload && typeof payload.entityId === 'number') {
                updateComponents(payload.entityId);
            }
        };
        
        const handleCommandExecuted = () => {
            if (selectedElement?.type === 'entity') {
                updateComponents(selectedElement.data.id);
            }
        };

        const handlePreviewTemplate = (payload: { templateId: string }) => {
            const item = templates.find(t => t.id === payload.templateId);
            if (item) setSelectedElement({ type: 'template', data: item });
        };

        const handlePreviewNode = (payload: { nodeType: string }) => {
            const item = nodes.find(n => n.type === payload.nodeType);
            if (item) setSelectedElement({ type: 'node', data: item });
        };

        const handleLibraryWidgetSelected = (payload: { item: any }) => {
            // Show a lightweight preview panel with basic manifest info
            setSelectedElement({ type: 'library-widget', data: payload.item });
        };
        
        const handleUiElementSelected = (payload: { type: 'widget' | 'section' | 'column', data: any }) => {
            setSelectedElement({ type: payload.type, data: payload.data });
        };
        
        const handleDeselection = () => {
            setSelectedElement(null);
        };
        
        // This handles updates from property changes to keep the inspector's local state in sync.
        const handleUiPropUpdate = (payload: { widgetId?: string, sectionId?: string, columnId?: string, propName: string, value: any }) => {
            setSelectedElement(prev => {
                if (!prev) return null;

                let idMatch = false;
                if (prev.type === 'widget' && prev.data.widgetData.id === payload.widgetId) idMatch = true;
                if (prev.type === 'section' && prev.data.id === payload.sectionId) idMatch = true;
                if (prev.type === 'column' && prev.data.id === payload.columnId) idMatch = true;
                
                if (idMatch) {
                    let newData = { ...prev.data };
                    
                    if (prev.type === 'widget') {
                        // payload.propName is 'props' or 'styles', and payload.value is the entire new object.
                        if (payload.propName === 'props') {
                            newData.widgetData.props = payload.value;
                        } else if (payload.propName === 'styles') {
                            newData.widgetData.styles = payload.value;
                        }
                    } else if (prev.type === 'column') {
                        // For columns, propName is a specific style property.
                        newData.styles = { ...newData.styles, [payload.propName]: payload.value };
                    }
                    else { // section
                         // For sections, propName is a specific top-level property.
                        newData = { ...newData, [payload.propName]: payload.value };
                    }
                    return { ...prev, data: newData };
                }
                return prev;
            });
        };

        // PHASE 5: LayersPanel Selection Handlers (MUST BE DEFINED BEFORE SUBSCRIBE!)
        const handleLayerNodeSelected = (payload: any) => {
            setSelectedLayerItemId(payload.nodeId);
            setShowLayerInspector(true);
            setSelectedElement(null); // Clear other inspector content
        };
        
        const handleLayerGroupSelected = (payload: any) => {
            setSelectedLayerItemId(payload.groupId);
            setShowLayerInspector(true);
            setSelectedElement(null); // Clear other inspector content
        };
        
        // PHASE 5: Canvas Selection Handler (LogicGraphSelectionService)
        const handleCanvasSelectionChanged = (payload: any) => {
            const { selectedNodes, selectedGroups } = payload;
            
            // Show Inspector if single node or group selected
            if (selectedNodes.length === 1 && selectedGroups.length === 0) {
                // Single node selected - resolve Layer ID
                const canvasSession = CanvasSessionService.getInstance();
                const layerId = canvasSession.getLayerIdForCanvasItem(selectedNodes[0]);
                if (layerId) {
                    setSelectedLayerItemId(layerId);
                    setShowLayerInspector(true);
                    setSelectedElement(null);
                }
            } else if (selectedGroups.length === 1 && selectedNodes.length === 0) {
                // Single group selected - resolve Layer ID
                const canvasSession = CanvasSessionService.getInstance();
                const layerId = canvasSession.getLayerIdForCanvasItem(selectedGroups[0]);
                if (layerId) {
                    setSelectedLayerItemId(layerId);
                    setShowLayerInspector(true);
                    setSelectedElement(null);
                }
            } else if (selectedNodes.length === 0 && selectedGroups.length === 0) {
                // Nothing selected - clear inspector
                setShowLayerInspector(false);
                setSelectedLayerItemId(null);
            }
            // Multi-selection: Do nothing (keep current inspector state)
        };
        
        // Subscribe to all events AFTER handlers are defined
        eventBus.subscribe('entity:selected', handleEntitySelection);
        eventBus.subscribe('command:executed', handleCommandExecuted);
        eventBus.subscribe('preview:template', handlePreviewTemplate);
        eventBus.subscribe('preview:node', handlePreviewNode);
        eventBus.subscribe('library:widget:selected', handleLibraryWidgetSelected);
        eventBus.subscribe('ui-element:selected', handleUiElementSelected);
        
        // Listen to multiple deselect events
        eventBus.subscribe('entity:deselected', handleDeselection);
        eventBus.subscribe('preview:clear', handleDeselection);
        eventBus.subscribe('ui-element:deselected', handleDeselection);
        
        // Listen to property updates to keep inspector in sync without full re-renders
        eventBus.subscribe('ui-widget:update-prop', handleUiPropUpdate);
        eventBus.subscribe('ui-section:update-prop', handleUiPropUpdate);
        eventBus.subscribe('ui-column:update-prop', handleUiPropUpdate);
        
        // PHASE 5: LayersPanel & Canvas subscriptions
        eventBus.subscribe('layer:node-selected', handleLayerNodeSelected);
        eventBus.subscribe('layer:group-selected', handleLayerGroupSelected);
        eventBus.subscribe('canvas:selection-changed', handleCanvasSelectionChanged);

        return () => {
            eventBus.unsubscribe('entity:selected', handleEntitySelection);
            eventBus.unsubscribe('command:executed', handleCommandExecuted);
            eventBus.unsubscribe('preview:template', handlePreviewTemplate);
            eventBus.unsubscribe('preview:node', handlePreviewNode);
            eventBus.unsubscribe('library:widget:selected', handleLibraryWidgetSelected);
            eventBus.unsubscribe('ui-element:selected', handleUiElementSelected);
            
            eventBus.unsubscribe('entity:deselected', handleDeselection);
            eventBus.unsubscribe('preview:clear', handleDeselection);
            eventBus.unsubscribe('ui-element:deselected', handleDeselection);
            
            eventBus.unsubscribe('ui-widget:update-prop', handleUiPropUpdate);
            eventBus.unsubscribe('ui-section:update-prop', handleUiPropUpdate);
            eventBus.unsubscribe('ui-column:update-prop', handleUiPropUpdate);
            
            eventBus.unsubscribe('layer:node-selected', handleLayerNodeSelected);
            eventBus.unsubscribe('layer:group-selected', handleLayerGroupSelected);
            eventBus.unsubscribe('canvas:selection-changed', handleCanvasSelectionChanged);
        };
    }, [world, updateComponents, templates, nodes]);

    const handleComponentUpdate = (componentName: string, propertyKey: string, value: any) => {
        if (world && selectedElement?.type === 'entity') {
            const entityId = selectedElement.data.id;
            const componentTuple = selectedElement.data.components.find(([name]: [string]) => name === componentName);
            if (componentTuple) {
                const oldValue = (componentTuple[1] as any)[propertyKey];
                if (oldValue === value) return;
                const command = new UpdateComponentCommand(world, entityId, componentName, propertyKey, oldValue, value);
                CommandManager.getInstance().executeCommand(command);
            }
        }
    };
    
    const inspectorContentRef = React.useRef<HTMLDivElement | null>(null);
    const inspectorScrollContainerRef = React.useRef<HTMLDivElement | null>(null);
    
    // Convert bottomSpacing (rem/px string) to number for useDynamicSpacer
    const bottomSpacingPx = parseFloat(INSPECTOR_SPACING.bottomSpacing) * (INSPECTOR_SPACING.bottomSpacing.includes('rem') ? 16 : 1);
    const inspectorSpacerHeight = useDynamicSpacer(inspectorContentRef, inspectorScrollContainerRef, { 
        minPx: bottomSpacingPx, // Use bottomSpacing from Config as minimum!
        bufferPx: INSPECTOR_SPACING.dynamicSpacerBufferPx 
    });

    const LayoutSettingsPanel = () => (
        <div style={styles.layoutSettingsContainer}>
            <h5 style={styles.entityHeader}>Layout Settings</h5>
             <div style={styles.settingItem}>
                <BooleanCheckbox label="Auto Height" value={frameConfig.autoHeight || false} onChange={(val) => onFrameConfigChange({ autoHeight: val })} />
            </div>
            <div style={styles.settingItem}>
                <NumberInput label="Height (px)" value={frameConfig.height} onChange={(val) => onFrameConfigChange({ height: val })} disabled={frameConfig.autoHeight} />
            </div>
        </div>
    );

    let inspectorContent;

    // PHASE 5: LayerInspectorPanel has priority over other inspector content
    if (showLayerInspector && selectedLayerItemId) {
        inspectorContent = <LayerInspectorPanel selectedLayerItemId={selectedLayerItemId} />;
    } else if (selectedElement) {
        switch(selectedElement.type) {
            case 'section':
                inspectorContent = <SectionInspector sectionData={selectedElement.data} isHelpVisible={isInspectorHelpVisible} />;
                break;
            case 'column':
                inspectorContent = <ColumnInspector columnData={selectedElement.data} isHelpVisible={isInspectorHelpVisible} />;
                break;
            case 'widget':
                 inspectorContent = (
                    <WidgetInspector 
                        widgetData={selectedElement.data.widgetData} 
                        widgetDefinition={selectedElement.data.widgetDefinition}
                        isHelpVisible={isInspectorHelpVisible}
                        parentSectionData={selectedElement.data.parentSectionData}
                        columnId={selectedElement.data.columnId}
                        onSelectParentColumn={() => {
                            EventBus.getInstance().publish('ui-element:request-selection', { type: 'column', id: selectedElement.data.columnId });
                        }}
                    />
                );
                break;
            case 'entity':
                 inspectorContent = (
                    <div>
                        <h5 style={styles.entityHeader}>Entity: {selectedElement.data.id}</h5>
                        {selectedElement.data.components.map(([name, data]: [string, IComponent]) => (
                            <ComponentInspector key={name} componentName={name} componentData={data} onDataChange={handleComponentUpdate} />
                        ))}
                    </div>
                );
                break;
            case 'template':
            case 'node':
            case 'library-widget':
                inspectorContent = <PreviewInspector item={selectedElement.data} type={selectedElement.type as any} />;
                break;
            default:
                inspectorContent = <p>Select an item on the canvas or in a library to inspect its properties.</p>;
        }
    } else {
        inspectorContent = <p>Select an item on the canvas or in a library to inspect its properties.</p>;
    }
    
    const tabs: Tab[] = [
        {
            id: 'inspector',
            label: (
                <div style={styles.inspectorTabHeader}>
                    <span>Inspector</span>
                </div>
            ),
            content: (
                <div
                    data-debug-id="DEBUG_INSPECTOR_CONTENT"
                    ref={inspectorContentRef}
                    style={{
                        // FIX: Kein height: 100%, damit Content natural height hat und TabSystem scrollt
                        width: INSPECTOR_DESIGN.contentWidth,
                        display: INSPECTOR_DESIGN.contentDisplay,
                        boxSizing: INSPECTOR_DESIGN.contentBoxSizing,
                        padding: INSPECTOR_SPACING.tabContentPadding,
                        paddingBottom: 0, // KEIN paddingBottom - dynamic spacer übernimmt!
                    }}
                >
                    {frameConfig.isVisible && <LayoutSettingsPanel />}
                    {inspectorContent}
                    <div data-dynamic-spacer="true" data-debug-id="DEBUG_INSPECTOR_SPACER" style={{ height: inspectorSpacerHeight }} />
                </div>
            )
        }
    ];
    
    return (
        <div data-debug-id="DEBUG_INSPECTOR_SIDEBAR" style={styles.sidebarContainer}>
            <div style={styles.sidebarHeader}> {/* New div for header content */}
                <span style={{ flexGrow: 1, paddingLeft: '1rem' }}>Inspector</span>
                <button onClick={onToggleInspectorHelp} style={styles.helpToggle} title="Toggle help tooltips">
                    ⓘ
                </button>
            </div>
            <div style={styles.tabSystemWrapper}>
                <TabSystem 
                    tabs={tabs} 
                    contentId="inspector-content" 
                    enableScrollbar={true}
                    scrollContainerRef={inspectorScrollContainerRef}
                />
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    sidebarContainer: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        backgroundColor: '#252526',
        overflow: 'hidden', // BUGFIX (2025-11-18): 'hidden' verhindert doppelte Scrollbars! TabSystem scrollt intern
        minHeight: 0, // Flex-Child collapse fix (WICHTIG für nested flex!)
        // BUGFIX: scrollbar-gutter ENTFERNT - TabSystem managed eigene Scrollbar
    },
    sidebarHeader: {
        display: 'flex',
        alignItems: 'center',
        padding: '0.5rem 0',
        borderBottom: '1px solid #444',
        color: '#fff',
        fontSize: '1rem',
        backgroundColor: '#333333',
        flexShrink: 0,
    },
    tabSystemWrapper: {
        position: 'relative',
        flex: 1,
        minHeight: 0, // 🔥 CRITICAL: Flex-Child collapse fix - MUSS vorhanden sein!
        display: 'flex', // Flex-Container für TabSystem
        flexDirection: 'column', // Vertikal strecken
    },
    inspectorTabHeader: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%'
    },
    helpToggle: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '1.2rem',
        lineHeight: 1,
        padding: '0 4px',
    },
    entityHeader: {
        margin: '0 0 1rem 0',
        color: '#eee',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontSize: '1rem'
    },
    layoutSettingsContainer: {
        marginBottom: '1.5rem'
    },
    settingItem: {
        marginBottom: '0.5rem',
        padding: '0.5rem',
        backgroundColor: '#333',
        borderRadius: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    }
};

export default RightSidebar;
