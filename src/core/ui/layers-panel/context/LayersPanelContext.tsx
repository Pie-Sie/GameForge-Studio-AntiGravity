/**
 * LayersPanelContext.tsx
 * PHASE 8: Context Provider für LayersPanel Shared State + Services
 * 
 * @description Zentralisiert alle Services und State für LayersPanel
 * @created 2025-11-29
 * 
 * @provides
 * - Services: layerLibrary, canvasSession, groupService, selectionService, eventBus
 * - State: layerItems, contextMenu, editingItemId, editedName, collapsedGroups
 * - Setters: setLayerItems, setContextMenu, setEditingItemId, setEditedName, setCollapsedGroups, forceUpdate
 */

import React, { createContext, useContext, useState, useReducer, useEffect, useMemo } from 'react';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { EventBus } from '../../../ecs/EventBus';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';

// PHASE 8: Debug Flag
const DEBUG = (window as any).LayersPanelDebug?.isEnabled('CONTEXT');

// ============================================================================
// TYPES
// ============================================================================

/** Context Menu State */
export interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    itemId: string | null;
    itemType: 'node' | 'group' | null;
    isLoaded: boolean;
}

/** Context Value Interface */
export interface LayersPanelContextValue {
    // Services (stable references)
    layerLibrary: LayerLibraryService;
    canvasSession: CanvasSessionService;
    groupService: LogicGraphGroupService;
    selectionService: LogicGraphSelectionService;
    eventBus: EventBus;
    
    // State
    layerItems: LayerItem[];
    contextMenu: ContextMenuState;
    editingItemId: string | null;
    editedName: string;
    collapsedGroups: Set<string>;
    selectionRevision: number;
    draggedNodeId: string | null;
    draggedGroupId: string | null;
    
    // Setters
    setLayerItems: React.Dispatch<React.SetStateAction<LayerItem[]>>;
    setContextMenu: React.Dispatch<React.SetStateAction<ContextMenuState>>;
    setEditingItemId: React.Dispatch<React.SetStateAction<string | null>>;
    setEditedName: React.Dispatch<React.SetStateAction<string>>;
    setCollapsedGroups: React.Dispatch<React.SetStateAction<Set<string>>>;
    setSelectionRevision: React.Dispatch<React.SetStateAction<number>>;
    setDraggedNodeId: React.Dispatch<React.SetStateAction<string | null>>;
    setDraggedGroupId: React.Dispatch<React.SetStateAction<string | null>>;
    forceUpdate: () => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const LayersPanelContext = createContext<LayersPanelContextValue | null>(null);

// ============================================================================
// PROVIDER
// ============================================================================

interface LayersPanelProviderProps {
    children: React.ReactNode;
    projectId: string | null;
}

export const LayersPanelProvider: React.FC<LayersPanelProviderProps> = ({ children, projectId }) => {
    // Services (stable references - Singletons)
    const layerLibrary = useMemo(() => LayerLibraryService.getInstance(), []);
    const canvasSession = useMemo(() => CanvasSessionService.getInstance(), []);
    const groupService = useMemo(() => LogicGraphGroupService.getInstance(), []);
    const selectionService = useMemo(() => LogicGraphSelectionService.getInstance(), []);
    const eventBus = useMemo(() => EventBus.getInstance(), []);
    
    // Force re-render trigger
    const [, forceUpdateDispatch] = useReducer(x => x + 1, 0);
    const forceUpdate = () => forceUpdateDispatch();
    
    // Layer Items State (Primary Data Source)
    const [layerItems, setLayerItems] = useState<LayerItem[]>([]);
    
    // Context Menu State
    const [contextMenu, setContextMenu] = useState<ContextMenuState>({
        visible: false,
        x: 0,
        y: 0,
        itemId: null,
        itemType: null,
        isLoaded: false
    });
    
    // Inline Edit State
    const [editingItemId, setEditingItemId] = useState<string | null>(null);
    const [editedName, setEditedName] = useState<string>('');
    
    // Collapsed Groups State
    const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
    
    // Selection State
    const [selectionRevision, setSelectionRevision] = useState(0);
    
    // Drag State
    const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
    const [draggedGroupId, setDraggedGroupId] = useState<string | null>(null);
    
    // Debug: Register Context for Global Access
    useEffect(() => {
        if ((window as any).LayersPanelDebug) {
            (window as any).LayersPanelDebug.registerContext({
                getState: () => ({
                    layerItems,
                    contextMenu,
                    editingItemId,
                    collapsedGroups: Array.from(collapsedGroups)
                }),
                forceUpdate
            });
            if (DEBUG) console.log('[PHASE-8][CONTEXT] Context registered to LayersPanelDebug');
        }
    }, [layerItems, contextMenu, editingItemId, collapsedGroups]);
    
    // Debug: Log State Changes
    useEffect(() => {
        if (DEBUG) {
            console.log('[PHASE-8][CONTEXT] State changed:', {
                layerItemsCount: layerItems.length,
                contextMenuVisible: contextMenu.visible,
                editingItemId,
                collapsedGroupsCount: collapsedGroups.size
            });
        }
    }, [layerItems, contextMenu, editingItemId, collapsedGroups]);
    
    // Context Value (memoized to prevent unnecessary re-renders)
    const contextValue = useMemo<LayersPanelContextValue>(() => ({
        // Services
        layerLibrary,
        canvasSession,
        groupService,
        selectionService,
        eventBus,
        
        // State
        layerItems,
        contextMenu,
        editingItemId,
        editedName,
        collapsedGroups,
        selectionRevision,
        draggedNodeId,
        draggedGroupId,
        
        // Setters
        setLayerItems,
        setContextMenu,
        setEditingItemId,
        setEditedName,
        setCollapsedGroups,
        setSelectionRevision,
        setDraggedNodeId,
        setDraggedGroupId,
        forceUpdate
    }), [
        layerLibrary, canvasSession, groupService, selectionService, eventBus,
        layerItems, contextMenu, editingItemId, editedName, collapsedGroups,
        selectionRevision, draggedNodeId, draggedGroupId
    ]);
    
    return (
        <LayersPanelContext.Provider value={contextValue}>
            {children}
        </LayersPanelContext.Provider>
    );
};

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook to access LayersPanel Context
 * @throws Error if used outside LayersPanelProvider
 */
export const useLayersPanelContext = (): LayersPanelContextValue => {
    const context = useContext(LayersPanelContext);
    
    if (!context) {
        throw new Error('useLayersPanelContext must be used within a LayersPanelProvider');
    }
    
    return context;
};

// ============================================================================
// EXPORTS
// ============================================================================

export { LayersPanelContext };
