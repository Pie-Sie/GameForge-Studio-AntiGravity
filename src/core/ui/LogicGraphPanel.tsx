import React, { useState, useRef, useCallback, useEffect, useReducer } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';
import { Graph } from '../graph/Graph';
import { NodeBase } from '../graph/NodeBase';
import { Connection } from '../graph/Connection';
import Node from './graph/Node';
import ConnectionMenu from './graph/ConnectionMenu';
import ConnectionLine from './graph/ConnectionLine';
import { createNode } from '../graph/nodeFactory';
import DebugIdTooltip from './dev/DebugIdTooltip';
import { GraphLayoutService } from '../services/GraphLayoutService';
// PortType no longer needed locally; DragService manages connection drag state
import { EventBus } from '../ecs/EventBus';
import { LogicGraphSelectionService } from '../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../services/logicgraph/LogicGraphGroupService';
import { LogicGraphConnectionDragService, type ConnectionDragState } from '../services/logicgraph/LogicGraphConnectionDragService';
import { LogicGraphZoomService } from '../services/logicgraph/LogicGraphZoomService';
import { LogicGraphConnectionService } from '../services/logicgraph/LogicGraphConnectionService';
import { LogicGraphConnectionValidator } from '../services/logicgraph/LogicGraphConnectionValidator';
import { LogicGraphPersistenceService } from '../services/logicgraph/LogicGraphPersistenceService';
import { LogicGraphDebugService } from '../services/debug/LogicGraphDebugService';
import { NodeCreationService } from '../services/logicgraph/NodeCreationService';
import { LayerLibraryService } from '../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService';
import { AssetCreationService } from '../services/AssetCreationService';
import { calculateGroupBounds, getNodeBounds as getNodeBoundsUtil } from '../utils/nodeGeometry';
import { calculatePortPosition } from '../utils/portPositioning';
import { calculateBezierPath, type Point } from '../utils/connectionPaths';
import { getSelectionBounds, normalizeSelectionRect } from '../utils/selectionUtils';
import {
    CreateGroupDialog,
    RenameGroupDialog,
    SaveDialog,
    LoadDialog,
    DeleteConfirmDialog,
    type Group,
    type SavedFunction
} from './logic-graph/dialogs';
import { LogicGraphCanvas } from './logic-graph/LogicGraphCanvas';
import { LogicGraphGroups } from './logic-graph/LogicGraphGroups';
import { LogicGraphNodes, LogicGraphConnections, LogicGraphDialogs } from './logic-graph/components';
import { LogicGraphStyles } from './logic-graph/LogicGraphStyles';
import { LogicGraphToolbar, LogicGraphContextMenu, LogicGraphToast, type ContextMenuItem } from './logic-graph/ui';
import { useLogicGraphKeyboard } from './logic-graph/hooks/useLogicGraphKeyboard';
import { useLogicGraphState } from './logic-graph/hooks/useLogicGraphState';
import { useLogicGraphEvents } from './logic-graph/hooks/useLogicGraphEvents';
import { useLogicGraphLifecycle } from './logic-graph/hooks/useLogicGraphLifecycle';
import { useLogicGraphHandlers } from './logic-graph/hooks/useLogicGraphHandlers';
import { LogicGraphProvider, useLogicGraph } from './logic-graph/context/LogicGraphContext';
import { userSessionService } from '../services/UserSessionService';

// ============================================================
// MODULE-LEVEL: DataflowServiceRegistry Callback
// Wird beim Import ausgeführt, NICHT in useEffect (das wäre zu spät)!
// ============================================================
DataflowServiceRegistry.registerTriggerCallback('logic-graph-panel', () => {
    console.log('[LogicGraphPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

// Connection drag state is provided by LogicGraphDragService

/**
 * Temporary connection line component during drag
 * Renders a Bezier curve from source port to mouse position
 * Color: Green (valid) / Red (invalid)
 * 
 * REFACTORED: Phase 5.2.2 - Now uses utility functions from portPositioning & connectionPaths
 * BUG FIX Bug #2: Now uses Context instead of Props (eliminates prop-drilling)
 */
const TempConnectionLine: React.FC = () => {
    const { graph, connectionDragState: dragState } = useLogicGraph();

    // Early return if not dragging (Component is always rendered, check state internally)
    if (!dragState.isDragging) return null;

    const sourceNode = graph.nodes.get(dragState.fromNodeId!);
    if (!sourceNode) return null;

    // Calculate source port position using utility
    const sourcePortType = dragState.isOutput ? 'output' : 'input';
    const sourcePos = calculatePortPosition(sourceNode, dragState.fromPortId!, sourcePortType);
    if (!sourcePos) return null;

    // Target position (either mouse or target port)
    let targetPos: Point = {
        x: dragState.currentX,
        y: dragState.currentY
    };

    // If hovering over target port, snap to its position
    if (dragState.hoveredNodeId && dragState.hoveredPortId) {
        const targetNode = graph.nodes.get(dragState.hoveredNodeId);
        if (targetNode) {
            const targetPortType = dragState.isOutput ? 'input' : 'output';
            const calculatedTargetPos = calculatePortPosition(targetNode, dragState.hoveredPortId, targetPortType);
            if (calculatedTargetPos) {
                targetPos = calculatedTargetPos;
            }
        }
    }

    // Generate Bezier curve path using utility
    const path = calculateBezierPath(sourcePos, targetPos);

    // Color based on validation
    const strokeColor = dragState.isValidConnection ? '#4ade80' : '#ef4444'; // Green / Red
    const strokeWidth = dragState.isValidConnection ? 3 : 2;

    return (
        <>
            {/* Connection line */}
            <path
                d={path}
                fill="none"
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                opacity={0.8}
                strokeDasharray={dragState.isValidConnection ? '0' : '5,5'}
            />
            {/* Target circle (mouse position) */}
            <circle
                cx={targetPos.x}
                cy={targetPos.y}
                r={6}
                fill={strokeColor}
                opacity={0.6}
            />
        </>
    );
};

/**
 * LogicGraphPanel - Main wrapper component with Context Provider
 * PHASE 6: Context API Migration - Wraps entire editor in Provider
 */
const LogicGraphPanel: React.FC = () => {
    // The graph instance is stable, created once and reused
    const [graph] = useState(() => new Graph());

    // EventBus singleton instance
    const eventBus = EventBus.getInstance();

    // PHASE 6: Wrap entire editor with Context Provider
    return (
        <LogicGraphProvider graph={graph} eventBus={eventBus}>
            <LogicGraphPanelInner />
        </LogicGraphProvider>
    );
};

/**
 * LogicGraphPanelInner - Main editor component (uses Context)
 * PHASE 6: All state now from useLogicGraph() hook instead of local useState
 */
const LogicGraphPanelInner: React.FC = () => {
    // PHASE 6: Access all state from Context
    const context = useLogicGraph();
    const {
        graph,
        forceUpdate,
        nodes,
        connections,
        nodeCount,
        setNodeCount,
        connectionCount,
        setConnectionCount,
        layoutRevision,
        setLayoutRevision,
        showConfirmClear,
        setShowConfirmClear,
        selectedLayout,
        setSelectedLayout,
        selectedConnectionId,
        setSelectedConnectionId,
        canvasMenu,
        setCanvasMenu,
        boxSelectState,
        setBoxSelectState,
        overlapMessage,
        setOverlapMessage,
        showSaveDialog,
        setShowSaveDialog,
        showLoadDialog,
        setShowLoadDialog,
        showDeleteConfirm,
        setShowDeleteConfirm,
        showSuccessToast,
        setShowSuccessToast,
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
        showCreateGroupDialog,
        setShowCreateGroupDialog,
        createGroupNodeIds,
        setCreateGroupNodeIds,
        newGroupName,
        setNewGroupName,
        showRenameGroupDialog,
        setShowRenameGroupDialog,
        renameGroupId,
        setRenameGroupId,
        renameGroupName,
        setRenameGroupName,
        hotkeyHintsEnabled,
        setHotkeyHintsEnabled,
        skipNextCanvasClickClearRef,
        svgRef,
        eventBus
    } = context;

    // Dataflow Debug: State is logged when MODULE-LEVEL callback is triggered
    // Registration moved to module-level (top of file) for AUTO-QA compatibility

    // ===== PHASE 6: STATE NOW FROM CONTEXT (no more useLogicGraphState hook) =====
    // All state variables and setters are destructured from context above

    // Phase 3: GroupService integration
    const groupService = LogicGraphGroupService.getInstance();
    const selectionService = LogicGraphSelectionService.getInstance();

    // Phase 4: ConnectionDragService integration (minimal service for connection drag state)
    const connectionDragService = LogicGraphConnectionDragService.getInstance();

    // Phase 5: PersistenceService integration (SA/External Dev Save/Load Workflow)
    const persistenceService = LogicGraphPersistenceService.getInstance();

    // ===== PHASE 2 STEP 2.3: INTEGRATE useLogicGraphEvents HOOK =====
    // PHASE 6: nodes and connections now from Context (no need to recreate here)

    // Phase 5.2.1: Use utility function from nodeGeometry.ts instead of inline implementation
    const getNodeBounds = useCallback((node: NodeBase) => {
        return getNodeBoundsUtil(node);
    }, []);

    const eventHandlers = useLogicGraphEvents({
        graph,
        nodes,
        svgRef,
        boxSelectState,
        setBoxSelectState,
        canvasMenu,
        setCanvasMenu,
        setConnectionCount,
        setLayoutRevision,
        skipNextCanvasClickClearRef,
        forceUpdate,
        getNodeBounds
        // setConnectionDragState removed - Hook gets it from Context now
    });

    const {
        handleMouseMove,
        handleMouseUp,
        handleCanvasMouseDown,
        handleCanvasClick,
        handleCanvasContextMenu
    } = eventHandlers;
    // ===== END OF EVENTS HOOK INTEGRATION =====

    // Save nodes to localStorage (positions + hidden state) - needed for lifecycle hook
    const saveNodesToLocalStorage = useCallback(() => {
        const projectId = userSessionService.getLogicGraphProjectId();
        const nodeStates = nodes.map(n => ({
            id: n.id,
            x: n.x,
            y: n.y,
            hidden: (n as any).hidden || false
        }));
        try {
            // BUGFIX: Use user-specific key to prevent cross-account pollution (Logic Graph wird sonst übertragen!)
            const storageKey = userSessionService.getStorageKey(`gfs-nodes:${projectId}`);
            localStorage.setItem(storageKey, JSON.stringify(nodeStates));
        } catch (e) {
            console.error('[LogicGraphPanel] Error saving nodes to localStorage:', e);
        }
    }, [nodes]);

    // ===== PHASE 2 STEP 2.4: INTEGRATE useLogicGraphLifecycle HOOK =====
    useLogicGraphLifecycle({
        graph,
        nodes,
        nodeCount,
        layoutRevision,
        showLayoutDropdown: false,
        showUIOptions: false,
        svgRef,
        setLayoutRevision,
        setShowLayoutDropdown: () => { },
        setShowUIOptions: () => { },
        setNodeCount,
        setConnectionCount,
        forceUpdate,
        saveNodesToLocalStorage
    });
    // ===== END OF LIFECYCLE HOOK INTEGRATION =====

    // Connection dragging state now comes from DragService via getter

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();

        // BUG FIX: Check for layer:node drag from LayersPanel FIRST
        const layerNodeId = e.dataTransfer.getData('layer:node');
        if (layerNodeId && svgRef.current) {
            // Node from LayersPanel - DON'T create new node, just show RMB popup menu
            // TODO: Show context menu at drop position for "Create Connection"
            return;
        }

        // Try custom MIME type first, fallback to text/plain
        const data = e.dataTransfer.getData('application/x-gameforge-nodetype') || e.dataTransfer.getData('text/plain');
        if (!data || !svgRef.current) return;



        // Convert mouse coordinates to SVG coordinates
        const svgPoint = svgRef.current.createSVGPoint();
        svgPoint.x = e.clientX;
        svgPoint.y = e.clientY;
        const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());

        // PHASE LG-ARCH-4: Use NodeCreationService for 2-Layer Integration
        const nodeCreationService = NodeCreationService.getInstance();

        if (data.startsWith('task:')) {
            // Handle task drops - create a task node
            const taskId = data.substring(5);
            const result = nodeCreationService.createNode({
                nodeType: 'TaskNode',
                x: transformedPoint.x,
                y: transformedPoint.y
            });
            if (result.success) {
                setNodeCount(graph.nodes.size);
            }
        } else {
            // Handle regular node drops via NodeCreationService
            const result = nodeCreationService.createNode({
                nodeType: data,
                x: transformedPoint.x,
                y: transformedPoint.y
            });
            if (result.success) {
                setNodeCount(graph.nodes.size);
            }
        }
    }, [graph]);

    const handleNodeInserted = useCallback(() => {
        setNodeCount(graph.nodes.size);
        setConnectionCount(graph.connections.size);
    }, [graph]);

    // Layout handlers
    const handleApplyLayout = useCallback(() => {
        switch (selectedLayout) {
            case 'hierarchical':
                GraphLayoutService.applyHierarchicalLayout(graph);
                break;
            case 'grid':
                GraphLayoutService.applyGridLayout(graph);
                break;
            case 'force':
                GraphLayoutService.applyForceDirectedLayout(graph);
                break;
            case 'circular':
                GraphLayoutService.applyCircularLayout(graph);
                break;
            case 'ltr':
                GraphLayoutService.applyLeftToRightLayout(graph);
                break;
        }
    }, [graph, selectedLayout]);

    // ----- Event Handlers now from useLogicGraphEvents hook -----
    // Note: handleMouseMove, handleMouseUp, handleCanvasMouseDown, handleCanvasClick,
    // handleCanvasContextMenu, handleStartConnectionDrag all come from hook

    // ===========================
    // SERVICE INITIALIZATION
    // ===========================

    // BUG FIX (Bug #2 - 2025-11-21): REDUNDANTE Event Listener ENTFERNT!
    // Problem: LogicGraphPanel hatte DOPPELTE Registrierung für 'logicgraph:startconnectiondrag'
    // → useLogicGraphEvents.ts (Hook) hat BEREITS alle Event Listeners registriert!
    // → Dieser useEffect war KOMPLETT REDUNDANT vom Refactoring
    // REMOVED: startconnectiondrag, nodedragged, nodedragend useEffect
    // REASON: useLogicGraphEvents Hook handles ALL custom event listeners now!
    // IMPACT: Eliminiert Event-Duplikation die Connection Drag Line blockierte

    // Phase 7.1: Removed DUPLICATE GroupService event subscriptions
    // ❌ REMOVED: useEffect for 'logicgraph:groups-updated' & 'logicgraph:group-locked'
    // ✅ REASON: useLogicGraphEvents Hook ALREADY handles these events!
    // ✅ BENEFIT: Eliminates double-subscription bug (events fired twice)

    // Phase 3: GroupService initialization only (events moved to useLogicGraphEvents)
    useEffect(() => {
        const projectId = userSessionService.getLogicGraphProjectId();
        groupService.setProjectId(projectId);
        // Event subscriptions removed - handled by useLogicGraphEvents hook
    }, [groupService]);

    // Phase 4: ConnectionDragService integration - Initialize on mount
    // NOTE: Group drag is now handled directly in Node.tsx via GroupService delegation
    // No need to maintain group state in DragService anymore
    useEffect(() => {
        // Initialize ConnectionService graph reference
        LogicGraphConnectionService.getInstance().setGraph(graph);

        // DEBUG: Expose to window for console debugging
        if (!(window as any).GameForge) (window as any).GameForge = {};
        (window as any).GameForge.groupService = groupService;
        (window as any).GameForge.selectionService = selectionService; // For BUG tests
        (window as any).GameForge.graph = graph;
        (window as any).GameForge.activeGraph = graph; // For drag & drop compatibility
        (window as any).GameForge.connectionDragService = connectionDragService; // CRITICAL: Connection drag line needs this!
        (window as any).GameForge.createNode = (type: string, x: number, y: number) => {
            const newNode = createNode(type, x, y);
            return newNode;
        };

        // Expose LogicGraphDebugService for automated testing (Debug-Panel Integration)
        (window as any).GameForge.LogicGraphDebugService = LogicGraphDebugService;

        // LEGACY: Also expose with old naming for debug scripts compatibility
        (window as any).__GAMEFORGE_GRAPH__ = graph;
        (window as any).__GAMEFORGE_GROUP_SERVICE__ = groupService;
    }, [graph, selectionService, groupService]);

    // Phase 7.1: Removed DUPLICATE ZoomService event subscriptions
    // ❌ REMOVED: useEffect for 'viewbox:changed' subscription
    // ✅ REASON: useLogicGraphEvents Hook ALREADY handles this event!
    // ✅ BENEFIT: Eliminates double-subscription bug

    // Phase 5: ZoomService initialization only (events moved to useLogicGraphEvents)
    useEffect(() => {
        const zoomService = LogicGraphZoomService.getInstance();

        // Initialize with canvas dimensions
        if (svgRef.current) {
            const rect = svgRef.current.getBoundingClientRect();
            zoomService.initialize(rect.width, rect.height);
        }

        // Event subscriptions removed - handled by useLogicGraphEvents hook
    }, []);

    // Phase 6: PersistenceService integration - Initialize ONLY (no auto-save for Logic Graph!)
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        const projectId = userSessionService.getLogicGraphProjectId();

        // Initialize PersistenceService (HIGHEST PRIORITY per user: "Absolut wichtigste")
        persistenceService.initialize(graph, eventBus, projectId);

        // NOTE: Auto-save + Browser Warning removed - Logic Graph = Manual Save/Load only (SA/Dev Tool)
        // Auto-save is Template Admin feature (Windows Editor), not for Logic Graph!
    }, [graph, persistenceService]);
    // ===== PHASE 7.2.1: INTEGRATE useLogicGraphHandlers HOOK =====
    useLogicGraphHandlers({
        groupService,
        nodes,
        forceUpdate,
        setCanvasMenu,
        setLayoutRevision,
        getNodeBounds,
        saveNodesToLocalStorage
    });
    // ===== END OF HANDLERS HOOK INTEGRATION =====

    // ===== PHASE 2 STEP 2.1c: INTEGRATE useLogicGraphKeyboard HOOK =====
    useLogicGraphKeyboard({
        graph,
        nodes,
        selectedConnectionId,
        setSelectedConnectionId,
        setNodeCount,
        setConnectionCount,
        setLayoutRevision,
        setOverlapMessage,
        forceUpdate,
        getNodeBounds
    });
    // ===== END OF HOOK INTEGRATION =====

    // Broadcast selection changes to Layer Panel & keep DragService selection in sync
    // Replaced manual window dispatch with EventBus subscription to authoritative service events
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        const handleSelectionChanged = (payload: any) => {
            // Payload: {selectedNodes: string[], selectedGroups: string[]}
            // Trigger re-render when selection changes (service is already updated)
            // NOTE: Group drag is now handled directly in Node.tsx via GroupService delegation
            forceUpdate();
        };
        eventBus.subscribe('canvas:selection-changed', handleSelectionChanged);
        return () => {
            eventBus.unsubscribe('canvas:selection-changed', handleSelectionChanged);
        };
    }, []);

    // Listen to connection created/cancelled to sync counts without relying on local state
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        const handleCreated = () => setConnectionCount(graph.connections.size);
        const handleCancelled = () => forceUpdate();
        eventBus.subscribe('logicgraph:drag:connection-created', handleCreated);
        eventBus.subscribe('logicgraph:drag:connection-cancelled', handleCancelled);
        return () => {
            eventBus.unsubscribe('logicgraph:drag:connection-created', handleCreated);
            eventBus.unsubscribe('logicgraph:drag:connection-cancelled', handleCancelled);
        };
    }, [graph]);

    // Layout dropdown and UI options click-outside handlers moved to LogicGraphToolbar (Phase 4.2)

    return (
        <DebugIdTooltip debugId="logic-graph-canvas">
            <div style={styles.graphEditor}>
                {/* Toolbar Component (Phase 6: NO PROPS) */}
                <LogicGraphToolbar />

                {/* SVG Canvas (Phase 6: NO PROPS, uses Context) */}
                <LogicGraphCanvas>
                    <defs>
                        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#333" strokeWidth="1" />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />

                    {/* Groups under nodes */}
                    <LogicGraphGroups
                        graph={graph}
                        svgRef={svgRef}
                        forceUpdate={forceUpdate}
                        groupService={groupService}
                        selectionService={selectionService}
                        dragService={connectionDragService}
                        nodes={nodes}
                        setOverlapMessage={setOverlapMessage}
                    />

                    {/* Render connections (Phase 6: NO PROPS) */}
                    <LogicGraphConnections />

                    {/* Temp Connection Line (during drag) - BUG FIX Bug #2 - Uses Context */}
                    <TempConnectionLine />

                    {/* Render Box Select rectangle */}
                    {boxSelectState.active && (() => {
                        const rect = normalizeSelectionRect(
                            boxSelectState.startX,
                            boxSelectState.startY,
                            boxSelectState.currentX,
                            boxSelectState.currentY
                        );

                        return (
                            <rect
                                x={rect.x}
                                y={rect.y}
                                width={rect.width}
                                height={rect.height}
                                fill="rgba(100, 150, 255, 0.1)"
                                stroke="rgba(100, 150, 255, 0.5)"
                                strokeWidth={2}
                                strokeDasharray="5,5"
                                pointerEvents="none"
                            />
                        );
                    })()}

                    {/* Render nodes (PHASE 6: Visibility logic now in LogicGraphNodes component) */}
                    <LogicGraphNodes />
                </LogicGraphCanvas>

                {/* Canvas RMB Context Menu (Phase 4.3) */}
                {canvasMenu.open && (() => {
                    const items: ContextMenuItem[] = [];
                    const selectedNodes = Array.from(selectionService.getSelectedNodes());
                    const selectedGroups = Array.from(selectionService.getSelectedGroups());

                    // CREATE ASSETS (Background Click)
                    if (selectedNodes.length === 0 && selectedGroups.length === 0) {
                        items.push({ key: 'create-var', label: '➕ New Variable', onClick: () => AssetCreationService.getInstance().createAsset('variable', undefined, undefined, canvasMenu.x, canvasMenu.y) });
                        items.push({ key: 'create-date', label: '📅 New Date', onClick: () => AssetCreationService.getInstance().createAsset('date', undefined, undefined, canvasMenu.x, canvasMenu.y) });
                        items.push({ key: 'create-time', label: '⏰ New Time', onClick: () => AssetCreationService.getInstance().createAsset('time', undefined, undefined, canvasMenu.x, canvasMenu.y) });
                    }

                    // Rename Group (1 group selected)
                    if (selectedGroups.length === 1) {
                        const group = groupService.getAllGroups().find(g => g.id === selectedGroups[0]);
                        if (group) {
                            items.push({ key: 'rename', label: '✏️ Rename Group', onClick: () => { setRenameGroupId(group.id); setRenameGroupName(group.name); setShowRenameGroupDialog(true); } });
                            items.push({
                                key: 'duplicate-group', label: '📋 Duplicate Group', onClick: () => {
                                    const result = groupService.duplicateGroupWithNodes(graph, group.id);
                                    if (result) {
                                        setLayoutRevision(prev => prev + 1);
                                        setShowSuccessToast({ show: true, message: `✅ Group duplicated: ${result.newGroup.name}` });
                                        setTimeout(() => setShowSuccessToast({ show: false, message: '' }), 3000);
                                    }
                                }
                            });
                        }
                    }

                    // Rename Parent Group (nodes in same group)
                    if (selectedNodes.length > 0 && selectedGroups.length === 0) {
                        const parentGroups = groupService.getAllGroups().filter(g => g.nodeIds && selectedNodes.every(nId => g.nodeIds.includes(nId)));
                        if (parentGroups.length === 1) {
                            const group = parentGroups[0];
                            items.push({ key: 'rename-parent', label: `✏️ Rename Group "${group.name}"`, onClick: () => { setRenameGroupId(group.id); setRenameGroupName(group.name); setShowRenameGroupDialog(true); } });
                        }
                    }

                    // Create Group (2+ nodes)
                    if (selectedNodes.length > 1) {
                        items.push({ key: 'create-group', label: `📦 Create Group (${selectedNodes.length} nodes)`, onClick: () => { setCreateGroupNodeIds(selectedNodes); setNewGroupName(`Group ${selectedNodes.length} Nodes`); setShowCreateGroupDialog(true); } });
                    }

                    // Delete Nodes
                    if (selectedNodes.length > 0) {
                        items.push({
                            key: 'delete', label: `🗑️ Delete Selected Nodes (${selectedNodes.length})`, onClick: () => {
                                selectedNodes.forEach(id => graph.removeNode(id));
                                setNodeCount(graph.nodes.size); setConnectionCount(graph.connections.size); selectionService.clearSelection();
                                groupService.getAllGroups().forEach(group => {
                                    const updated = (group.nodeIds || []).filter(id => !selectedNodes.includes(id));
                                    if (updated.length !== (group.nodeIds || []).length) {
                                        groupService.updateGroup(group.id, { nodeIds: updated });
                                        if (updated.length > 0) groupService.updateGroup(group.id, calculateGroupBounds(nodes.filter(n => updated.includes(n.id)), 30));
                                    }
                                });
                            }
                        });
                    }

                    // Unload Groups (from canvas only - PRESERVE connections and group membership!)
                    if (selectedGroups.length > 0) {
                        items.push({
                            key: 'delete-groups', label: `📦 Unload`, onClick: () => {
                                const groupService = LogicGraphGroupService.getInstance();
                                const canvasSession = CanvasSessionService.getInstance();
                                const layerLibrary = LayerLibraryService.getInstance();

                                console.log('[UNLOAD DEBUG] Starting Unload for groups:', selectedGroups);

                                selectedGroups.forEach(groupId => {
                                    // 1. Get group and its nodes BEFORE any modifications
                                    const group = groupService.getGroup(groupId);
                                    if (!group) {
                                        console.error('[UNLOAD DEBUG] Group not found:', groupId);
                                        return;
                                    }

                                    const nodeIds = [...(group.nodeIds || [])];
                                    console.log('[UNLOAD DEBUG] Group nodeIds:', { groupId, nodeIds, nodeCount: nodeIds.length });

                                    // 2. Get Layer IDs for all nodes (for persistence)
                                    const nodeLayerIds: string[] = [];
                                    nodeIds.forEach(nodeId => {
                                        const layerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                                        console.log('[UNLOAD DEBUG] Node mapping:', { nodeId, layerId });
                                        if (layerId) nodeLayerIds.push(layerId);
                                    });

                                    console.log('[UNLOAD DEBUG] Collected Layer IDs:', { nodeLayerIds, count: nodeLayerIds.length });

                                    // 3. Get Layer ID for the group
                                    const groupLayerId = canvasSession.getLayerIdForCanvasItem(groupId);
                                    console.log('[UNLOAD DEBUG] Group Layer ID:', { groupId, groupLayerId });

                                    // 4. Update LayerLibrary with current state (positions, nodeIds)
                                    if (groupLayerId) {
                                        const groupLayerItem = layerLibrary.getItem(groupLayerId);
                                        console.log('[UNLOAD DEBUG] Group Layer Item:', groupLayerItem);

                                        if (groupLayerItem && groupLayerItem.metadata) {
                                            const metadata = groupLayerItem.metadata as any;

                                            // BUGFIX BUG-009: Collect connections BEFORE updating groupData
                                            const nodeIdSet = new Set(nodeIds);
                                            const connectionsToPersist: Array<{
                                                id: string;
                                                fromNodeId: string;
                                                fromPortId: string;
                                                toNodeId: string;
                                                toPortId: string;
                                            }> = [];

                                            graph.connections.forEach((conn: any, connId: string) => {
                                                if (nodeIdSet.has(conn.fromNodeId) && nodeIdSet.has(conn.toNodeId)) {
                                                    connectionsToPersist.push({
                                                        id: connId,
                                                        fromNodeId: conn.fromNodeId,
                                                        fromPortId: conn.fromPortId || conn.fromPort,
                                                        toNodeId: conn.toNodeId,
                                                        toPortId: conn.toPortId || conn.toPort
                                                    });
                                                }
                                            });
                                            console.log('[UNLOAD DEBUG] Connections to persist:', connectionsToPersist.length);

                                            const updatedGroupData = {
                                                ...metadata.groupData,
                                                x: group.x,
                                                y: group.y,
                                                width: group.width,
                                                height: group.height,
                                                nodeIds: nodeLayerIds, // Persist LAYER IDs (not Canvas IDs)
                                                canvasNodeIds: nodeIds,
                                                originalCanvasId: groupId,
                                                connections: connectionsToPersist // CRITICAL: Persist connections!
                                            };
                                            metadata.groupData = updatedGroupData;

                                            console.log('[UNLOAD DEBUG] Updated groupData:', { ...updatedGroupData, connections: `${connectionsToPersist.length} connections` });
                                            layerLibrary.updateItem(groupLayerId, { metadata });
                                        }

                                        // Mark group as unloaded
                                        layerLibrary.markAsUnloaded(groupLayerId);
                                        console.log('[UNLOAD DEBUG] Marked group as unloaded:', groupLayerId);
                                    } else {
                                        console.error('[UNLOAD DEBUG] No groupLayerId found! Group will lose node membership.');
                                    }

                                    // 5. Update each node's position in LayerLibrary  
                                    nodeIds.forEach((nodeId, index) => {
                                        const node = graph.nodes.get(nodeId);
                                        const nodeLayerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                                        console.log('[UNLOAD DEBUG] Processing node:', { nodeId, nodeLayerId, nodeExists: !!node });

                                        if (node && nodeLayerId) {
                                            const nodeLayerItem = layerLibrary.getItem(nodeLayerId);
                                            if (nodeLayerItem && nodeLayerItem.metadata) {
                                                const metadata = nodeLayerItem.metadata as any;
                                                if (!metadata.properties) metadata.properties = {};
                                                metadata.properties.x = node.x;
                                                metadata.properties.y = node.y;
                                                metadata.originalCanvasId = nodeId;
                                                layerLibrary.updateItem(nodeLayerId, { metadata });
                                            }
                                            layerLibrary.markAsUnloaded(nodeLayerId);
                                        }
                                    });

                                    // 6. Remove connections FIRST (before nodes, to prevent orphans)
                                    const nodeIdSetForRemoval = new Set(nodeIds);
                                    const connectionsToRemove: string[] = [];
                                    graph.connections.forEach((conn: any, connId: string) => {
                                        if (nodeIdSetForRemoval.has(conn.fromNodeId) || nodeIdSetForRemoval.has(conn.toNodeId)) {
                                            connectionsToRemove.push(connId);
                                        }
                                    });
                                    connectionsToRemove.forEach(connId => {
                                        const conn = graph.connections.get(connId);
                                        if (conn && typeof conn.destroy === 'function') {
                                            conn.destroy();
                                        }
                                        graph.connections.delete(connId);
                                    });
                                    console.log('[UNLOAD DEBUG] Removed connections:', connectionsToRemove.length);

                                    // 7. NOW remove from runtime (but LayerLibrary retains data)
                                    console.log('[UNLOAD DEBUG] Removing from runtime...');
                                    groupService.deleteGroup(groupId, false);

                                    // Remove nodes from Graph
                                    nodeIds.forEach(nodeId => {
                                        graph.removeNode(nodeId);
                                    });

                                    // Clear mappings
                                    if (groupLayerId) {
                                        canvasSession.clearMappingForItem(groupLayerId, groupId);
                                    }
                                    nodeIds.forEach((nodeId, i) => {
                                        if (nodeLayerIds[i]) {
                                            canvasSession.clearMappingForItem(nodeLayerIds[i], nodeId);
                                        }
                                    });

                                    console.log('[UNLOAD DEBUG] Unload complete for group:', groupId);
                                });

                                selectionService.clearSelection();
                                setNodeCount(graph.nodes.size);
                                setLayoutRevision(prev => prev + 1);
                            }
                        });
                    }

                    // PERMANENT DELETE: Delete from Library - Works for BOTH nodes AND groups
                    if (selectedNodes.length > 0 || selectedGroups.length > 0) {
                        items.push({
                            key: 'delete-panel', label: `🗑️ Delete`, onClick: () => {
                                const layerLibrary = LayerLibraryService.getInstance();
                                const canvasSession = CanvasSessionService.getInstance();

                                selectedNodes.forEach(nodeId => {
                                    // 1. Get LayerItem ID from mapping
                                    const layerItemId = canvasSession.getLayerIdForCanvasItem(nodeId) || nodeId;

                                    // 2. Remove from Graph
                                    graph.removeNode(nodeId);

                                    // 3. Unload from Canvas Session
                                    canvasSession.unloadItem(nodeId);

                                    // 4. Remove from LayerLibrary (permanent)
                                    layerLibrary.removeItem(layerItemId);

                                    console.log(`[LogicGraphPanel] ✓ PERMANENTLY deleted node: ${nodeId} (LayerItem: ${layerItemId})`);
                                });

                                // Delete groups permanently
                                selectedGroups.forEach(groupId => {
                                    const layerItemId = canvasSession.getLayerIdForCanvasItem(groupId) || groupId;
                                    groupService.deleteGroup(groupId, false);
                                    layerLibrary.removeItem(layerItemId);
                                    console.log(`[LogicGraphPanel] ✓ PERMANENTLY deleted group: ${groupId}`);
                                });

                                selectionService.clearSelection();
                                setNodeCount(graph.nodes.size);
                                setConnectionCount(graph.connections.size);
                                setLayoutRevision(prev => prev + 1);

                                // Notify LayersPanel to refresh
                                const eventBus = (window as any).GameForge?.eventBus;
                                if (eventBus) {
                                    eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                                    eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                }
                            }
                        });
                    }

                    // Clear Selection
                    items.push({ key: 'clear', label: '✖️ Clear Selection', onClick: () => selectionService.clearSelection() });

                    return <LogicGraphContextMenu open items={items} x={canvasMenu.x} y={canvasMenu.y} onClose={() => setCanvasMenu({ open: false, x: 0, y: 0 })} onReposition={(x, y) => setCanvasMenu({ open: true, x, y })} svgRef={svgRef} />;
                })()}
                {/* Confirm Clear Dialog */}
                {showConfirmClear && (
                    <div style={styles.confirmOverlay}>
                        <div style={styles.confirmModal}>
                            <h3 style={styles.confirmTitle}>Canvas aufräumen?</h3>
                            <p style={styles.confirmText}>Alle Gruppen und Nodes werden ausgeblendet (NICHT gelöscht!). Zum Wiederherstellen: Drag & Drop aus LayersPanel. ⚠️ Nicht gespeicherte Änderungen gehen bei Browser-Refresh verloren.</p>
                            <div style={styles.confirmActions}>
                                <button style={styles.cancelButton} onClick={() => setShowConfirmClear(false)}>Abbrechen</button>
                                <button
                                    style={styles.dangerButton}
                                    onClick={() => {
                                        // HIDE ALL: Groups + ungrouped nodes (persists in localStorage)
                                        groupService.getAllGroups().forEach(g => groupService.updateGroup(g.id, { hidden: true }));

                                        // Hide all ungrouped nodes
                                        nodes.forEach(n => {
                                            const inAnyGroup = groupService.getAllGroups().some(g => (g as any).nodeIds?.includes(n.id));
                                            if (!inAnyGroup) {
                                                (n as any).hidden = true;
                                            }
                                        });

                                        const selectionService = LogicGraphSelectionService.getInstance();
                                        selectionService.clearSelection();
                                        setLayoutRevision(prev => prev + 1);
                                        setShowConfirmClear(false);

                                        // Notify LayersPanel
                                        window.dispatchEvent(new CustomEvent('logicgraph:canvas-cleared'));
                                    }}
                                >
                                    Ausblenden
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Edit Group Modal - REMOVED - Feature will be redesigned with GroupService.updateGroup() */}
                {/* TODO: Implement group edit UI with groupService.updateGroup(groupId, { name, note }) */}

                {/* ALL DIALOGS EXTRACTED TO LogicGraphDialogs COMPONENT (Phase 7.3.1) */}
                <LogicGraphDialogs />







                {/* Success Toast (LogicGraphToast Component) */}
                <LogicGraphToast
                    show={showSuccessToast.show}
                    message={showSuccessToast.message}
                    onDismiss={() => setShowSuccessToast({ show: false, message: '' })}
                />

                {/* Overlap Message Overlay (non-blocking) */}
                {overlapMessage.show && (
                    <div style={styles.overlapOverlay}>
                        <div style={styles.overlapMessage}>
                            ⚠️ {overlapMessage.text}
                        </div>
                    </div>
                )}
            </div>
        </DebugIdTooltip>
    );
};

// Styles imported from LogicGraphStyles.ts
const styles = LogicGraphStyles;

export default LogicGraphPanel;

// Phase 5.2.1: getNodeBounds function removed (now imported from ../utils/nodeGeometry.ts)
// REASON: DRY principle - utility already exists in dedicated module
// IMPACT: -13 lines, better maintainability, single source of truth for node dimensions
