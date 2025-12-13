/**
 * LogicGraphContext - React Context API for LogicGraphPanel state management
 * 
 * PURPOSE: Eliminates prop-drilling (200+ lines of props passing across 4 component levels)
 * STRATEGY: Converts existing useLogicGraphState hook into Context Provider
 * 
 * PHASE 6: Context API Migration
 * Target: Reduce LogicGraphPanel.tsx from ~1288 → ~500 lines (-788 lines, 61% reduction)
 * 
 * ARCHITECTURE:
 * - LogicGraphProvider wraps entire Logic Graph editor
 * - useLogicGraph() hook provides state/setters to child components
 * - NO MORE PROPS: All child components (Canvas, Nodes, Connections, Toolbar) use context
 * 
 * PERFORMANCE OPTIMIZATION:
 * - useMemo for context value prevents re-render loops
 * - React.memo for child components (if needed)
 * 
 * @author AI Assistant (Phase 6 Implementation - 2025-11-21)
 */

import React, { createContext, useContext, useState, useRef, useMemo, useReducer, useCallback } from 'react';
import { Graph } from '../../../graph/Graph';
import { NodeBase } from '../../../graph/NodeBase';
import { Connection } from '../../../graph/Connection';
import { EventBus } from '../../../ecs/EventBus';
import { LogicGraphConnectionDragService, type ConnectionDragState } from '../../../services/logicgraph/LogicGraphConnectionDragService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphConnectionService } from '../../../services/logicgraph/LogicGraphConnectionService';

// ===== CONTEXT VALUE INTERFACE =====

/**
 * Complete state interface for Logic Graph Panel
 * Includes: Graph state, Selection, Viewport, Drag, Dialogs, Services
 */
export interface LogicGraphContextValue {
    // === Core Graph Instance ===
    graph: Graph;
    forceUpdate: () => void; // Force re-render for graph mutations

    // === Derived Graph Data ===
    nodes: NodeBase[];
    connections: Connection[];

    // === Graph Counters ===
    nodeCount: number;
    setNodeCount: (count: number) => void;
    connectionCount: number;
    setConnectionCount: (count: number) => void;
    layoutRevision: number;
    setLayoutRevision: React.Dispatch<React.SetStateAction<number>>;

    // === Selection State ===
    selectedConnectionId: string | null;
    setSelectedConnectionId: (id: string | null) => void;

    // === Layout State ===
    selectedLayout: 'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr';
    setSelectedLayout: (layout: 'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr') => void;
    showConfirmClear: boolean;
    setShowConfirmClear: (show: boolean) => void;

    // === Context Menu State ===
    canvasMenu: { open: boolean; x: number; y: number };
    setCanvasMenu: (menu: { open: boolean; x: number; y: number }) => void;

    // === Box Select State ===
    boxSelectState: {
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    };
    setBoxSelectState: React.Dispatch<React.SetStateAction<{
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    }>>;

    // === Toast/Message State ===
    overlapMessage: { show: boolean; text: string };
    setOverlapMessage: (msg: { show: boolean; text: string }) => void;
    showSuccessToast: { show: boolean; message: string };
    setShowSuccessToast: (toast: { show: boolean; message: string }) => void;

    // === Dialog Visibility State ===
    showSaveDialog: boolean;
    setShowSaveDialog: (show: boolean) => void;
    showLoadDialog: boolean;
    setShowLoadDialog: (show: boolean) => void;
    showCreateGroupDialog: boolean;
    setShowCreateGroupDialog: (show: boolean) => void;
    showRenameGroupDialog: boolean;
    setShowRenameGroupDialog: (show: boolean) => void;
    showDeleteConfirm: { show: boolean; key: string; name: string };
    setShowDeleteConfirm: (confirm: { show: boolean; key: string; name: string }) => void;

    // === Save/Load Dialog Form State ===
    saveName: string;
    setSaveName: (name: string) => void;
    saveDescription: string;
    setSaveDescription: (desc: string) => void;
    isFunction: boolean;
    setIsFunction: (value: boolean) => void;
    isAsset: boolean;
    setIsAsset: (value: boolean) => void;
    selectedGroupId: string | null;
    setSelectedGroupId: (id: string | null) => void;

    // === Create Group Dialog State ===
    createGroupNodeIds: string[];
    setCreateGroupNodeIds: (ids: string[]) => void;
    newGroupName: string;
    setNewGroupName: (name: string) => void;

    // === Rename Group Dialog State ===
    renameGroupId: string | null;
    setRenameGroupId: (id: string | null) => void;
    renameGroupName: string;
    setRenameGroupName: (name: string) => void;

    // === Settings State ===
    hotkeyHintsEnabled: boolean;
    setHotkeyHintsEnabled: (enabled: boolean) => void;

    // === Connection Drag State (Bug #2 Fix) ===
    connectionDragState: ConnectionDragState;
    setConnectionDragState: React.Dispatch<React.SetStateAction<ConnectionDragState>>;

    // === Refs ===
    skipNextCanvasClickClearRef: React.MutableRefObject<boolean>;
    svgRef: React.RefObject<SVGSVGElement | null>;

    // === Services (Injected) ===
    eventBus: EventBus;
}

// ===== CONTEXT CREATION =====

const LogicGraphContext = createContext<LogicGraphContextValue | null>(null);

// ===== PROVIDER COMPONENT =====

interface LogicGraphProviderProps {
    children: React.ReactNode;
    graph: Graph;
    eventBus: EventBus;
}

/**
 * LogicGraphProvider - Context Provider for Logic Graph Panel
 * 
 * USAGE:
 * ```tsx
 * <LogicGraphProvider graph={graph} eventBus={eventBus}>
 *   <LogicGraphPanelInner />
 * </LogicGraphProvider>
 * ```
 * 
 * PERFORMANCE:
 * - useMemo prevents re-render loops (only re-creates value when dependencies change)
 * - forceUpdate via useReducer for graph mutations (Graph class mutations don't trigger React re-renders)
 */
export const LogicGraphProvider: React.FC<LogicGraphProviderProps> = ({
    children,
    graph,
    eventBus
}) => {
    // Force update hook (for service event subscriptions & graph mutations)
    // BUGFIX BUG-009: Expose counter for useMemo dependency
    const [forceUpdateCounter, forceUpdate] = useReducer(x => x + 1, 0);

    // === Graph Counters ===
    const [nodeCount, setNodeCount] = useState(graph.nodes.size);
    const [connectionCount, setConnectionCount] = useState(graph.connections.size);

    // Derived graph data (computed from graph instance)
    // CRITICAL: useMemo prevents infinite re-render loop (new arrays on every render)
    // Dependencies: nodeCount/connectionCount (state) trigger re-computation when graph changes
    // BUGFIX BUG-009: Added forceUpdateCounter to ensure re-computation after unload/load cycle
    const nodes: NodeBase[] = useMemo(() => Array.from(graph.nodes.values()), [nodeCount, forceUpdateCounter]);
    const connections: Connection[] = useMemo(() => Array.from(graph.connections.values()), [connectionCount, forceUpdateCounter]);
    const [layoutRevision, setLayoutRevision] = useState(0);

    // === Selection State ===
    const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);

    // === Layout State ===
    const [selectedLayout, setSelectedLayout] = useState<'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr'>('hierarchical');
    const [showConfirmClear, setShowConfirmClear] = useState(false); // Dialog always hidden on startup

    // === Context Menu State ===
    const [canvasMenu, setCanvasMenu] = useState<{ open: boolean; x: number; y: number }>({
        open: false,
        x: 0,
        y: 0,
    });

    // === Box Select State ===
    const [boxSelectState, setBoxSelectState] = useState<{
        active: boolean;
        startX: number;
        startY: number;
        currentX: number;
        currentY: number;
    }>({
        active: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
    });

    // === Toast/Message State ===
    const [overlapMessage, setOverlapMessage] = useState<{ show: boolean; text: string }>({
        show: false,
        text: '',
    });
    const [showSuccessToast, setShowSuccessToast] = useState<{ show: boolean; message: string }>({
        show: false,
        message: '',
    });

    // === Dialog Visibility State ===
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [showLoadDialog, setShowLoadDialog] = useState(false);
    const [showCreateGroupDialog, setShowCreateGroupDialog] = useState(false);
    const [showRenameGroupDialog, setShowRenameGroupDialog] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ show: boolean; key: string; name: string }>({
        show: false,
        key: '',
        name: '',
    });

    // === Save/Load Dialog Form State ===
    const [saveName, setSaveName] = useState('');
    const [saveDescription, setSaveDescription] = useState('');
    const [isFunction, setIsFunction] = useState(false);
    const [isAsset, setIsAsset] = useState(false);
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

    // === Create Group Dialog State ===
    const [createGroupNodeIds, setCreateGroupNodeIds] = useState<string[]>([]);
    const [newGroupName, setNewGroupName] = useState('');

    // === Rename Group Dialog State ===
    const [renameGroupId, setRenameGroupId] = useState<string | null>(null);
    const [renameGroupName, setRenameGroupName] = useState('');

    // === Settings State ===
    const [hotkeyHintsEnabled, setHotkeyHintsEnabled] = useState<boolean>(() => {
        try {
            return localStorage.getItem('settings:hotkey-hints') === 'true';
        } catch {
            return true;
        }
    });

    // === Connection Drag State (Bug #2 Fix - Context Integration) ===
    // NOTE: connectionDragService is initialized in LogicGraphCanvas for SVG context
    // Here we just maintain the state in context for re-render propagation
    const [connectionDragState, setConnectionDragState] = useState<ConnectionDragState>({
        isDragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
        fromNodeId: null,
        fromPortId: null,
        fromPortType: null,
        isOutput: false,
        hoveredPortId: null,
        hoveredNodeId: null,
        existingConnectionId: null,
        isValidConnection: true,
    });

    // === Refs ===
    const skipNextCanvasClickClearRef = useRef(false);
    const svgRef = useRef<SVGSVGElement>(null);

    // === Service Initialization (TEMP GROUP ARCHITECTURE) ===
    React.useEffect(() => {
        // Initialize SelectionService with Graph reference
        const selectionService = LogicGraphSelectionService.getInstance();
        selectionService.setGraph(graph);

        // FIX for Bug #4: Initialize ConnectionService with Graph reference
        // Without this, canConnect() always returns false -> Red lines everywhere
        const connectionService = LogicGraphConnectionService.getInstance();
        connectionService.setGraph(graph);

        // DEBUG: Expose to global for testing/consistency
        // This ensures external scripts and internal React code use the SAME objects
        if ((window as any).GameForge) {
            (window as any).GameForge.graph = graph;
            (window as any).GameForge.connectionService = connectionService;
            // console.log("[LogicGraphContext] Synced Graph and ConnectionService to Global GameForge");
        }
    }, [graph]);

    // === Event Subscriptions (Force Re-Render on Graph Changes) ===
    React.useEffect(() => {
        const unsubNodes = eventBus.subscribe('logicgraph:nodes-updated', (data: any) => {
            setNodeCount(data.nodeCount || graph.nodes.size);
            forceUpdate(); // Force component re-render
        });

        const unsubConns = eventBus.subscribe('logicgraph:connections-updated', (data: any) => {
            setConnectionCount(data.connectionCount || graph.connections.size);
            forceUpdate();
        });

        // BUGFIX LG-ARCH-4: Subscribe to canvas item events for immediate UI refresh
        const unsubCanvasLoaded = eventBus.subscribe('canvas:item-loaded', (data: any) => {
            // Force re-computation of nodes array
            setNodeCount(graph.nodes.size);
            forceUpdate();
        });

        const unsubCanvasUnloaded = eventBus.subscribe('canvas:item-unloaded', (data: any) => {
            // Force re-computation of nodes array
            setNodeCount(graph.nodes.size);
            forceUpdate();
        });

        return () => {
            if (unsubNodes) unsubNodes();
            if (unsubConns) unsubConns();
            if (unsubCanvasLoaded) unsubCanvasLoaded();
            if (unsubCanvasUnloaded) unsubCanvasUnloaded();
        };
    }, [eventBus, graph]);

    // === CONTEXT VALUE MEMOIZATION ===
    // CRITICAL: useMemo prevents re-render loops (only re-creates value when dependencies change)
    const value = useMemo<LogicGraphContextValue>(() => ({
        // Core
        graph,
        forceUpdate,
        nodes,
        connections,

        // Counters
        nodeCount,
        setNodeCount,
        connectionCount,
        setConnectionCount,
        layoutRevision,
        setLayoutRevision,

        // Selection
        selectedConnectionId,
        setSelectedConnectionId,

        // Layout
        selectedLayout,
        setSelectedLayout,
        showConfirmClear,
        setShowConfirmClear,

        // Context Menu
        canvasMenu,
        setCanvasMenu,

        // Box Select
        boxSelectState,
        setBoxSelectState,

        // Toast/Message
        overlapMessage,
        setOverlapMessage,
        showSuccessToast,
        setShowSuccessToast,

        // Dialogs
        showSaveDialog,
        setShowSaveDialog,
        showLoadDialog,
        setShowLoadDialog,
        showCreateGroupDialog,
        setShowCreateGroupDialog,
        showRenameGroupDialog,
        setShowRenameGroupDialog,
        showDeleteConfirm,
        setShowDeleteConfirm,

        // Save/Load Form
        saveName,
        setSaveName,
        saveDescription,
        setSaveDescription,
        isFunction,
        setIsFunction,
        isAsset,
        setIsAsset,
        selectedGroupId,
        setSelectedGroupId,

        // Create Group
        createGroupNodeIds,
        setCreateGroupNodeIds,
        newGroupName,
        setNewGroupName,

        // Rename Group
        renameGroupId,
        setRenameGroupId,
        renameGroupName,
        setRenameGroupName,

        // Settings
        hotkeyHintsEnabled,
        setHotkeyHintsEnabled,

        // Connection Drag
        connectionDragState,
        setConnectionDragState,

        // Refs
        skipNextCanvasClickClearRef,
        svgRef,

        // Services
        eventBus
    }), [
        // Dependencies for useMemo (only re-create value when these change)
        // CRITICAL: graph/nodes/connections NOT in deps!
        // - graph: Stable reference (useState in LogicGraphPanel)
        // - nodes/connections: useMemo themselves (tracked via counters)
        // - We track changes via nodeCount/connectionCount instead
        nodeCount,
        connectionCount,
        layoutRevision,
        selectedConnectionId,
        selectedLayout,
        showConfirmClear,
        canvasMenu,
        boxSelectState,
        overlapMessage,
        showSuccessToast,
        showSaveDialog,
        showLoadDialog,
        showCreateGroupDialog,
        showRenameGroupDialog,
        showDeleteConfirm,
        saveName,
        saveDescription,
        isFunction,
        isAsset,
        selectedGroupId,
        createGroupNodeIds,
        newGroupName,
        renameGroupId,
        renameGroupName,
        hotkeyHintsEnabled,
        connectionDragState,
        eventBus
    ]);

    return (
        <LogicGraphContext.Provider value={value}>
            {children}
        </LogicGraphContext.Provider>
    );
};

// ===== CUSTOM HOOK =====

/**
 * useLogicGraph - Custom hook to access LogicGraphContext
 * 
 * USAGE:
 * ```tsx
 * const { nodes, setNodes, selectedLayout, ... } = useLogicGraph();
 * ```
 * 
 * ERROR HANDLING:
 * Throws error if used outside LogicGraphProvider (prevents undefined context bugs)
 */
export const useLogicGraph = (): LogicGraphContextValue => {
    const context = useContext(LogicGraphContext);

    if (!context) {
        throw new Error(
            'useLogicGraph must be used within LogicGraphProvider. ' +
            'Wrap your component tree with <LogicGraphProvider>.'
        );
    }

    return context;
};

// ===== EXPORTS =====

export { LogicGraphContext };
export type { LogicGraphProviderProps };
