/**
 * useLogicGraphLifecycle - Service & EventBus Lifecycle Manager
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import React, { useEffect, useRef, useState } from 'react';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
    interface Window {
        __DEBUG_HOOK_LOGIC_GRAPH_LIFECYCLE__?: boolean;
        __TRIGGER_HOOK_LOGIC_GRAPH_LIFECYCLE__?: boolean;
        // Legacy aliases
        __DEBUG_LG_LIFECYCLE_HOOK__?: boolean;
        __TRIGGER_LG_LIFECYCLE_HOOK__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_HOOK_LOGIC_GRAPH_LIFECYCLE__ ?? window.__DEBUG_LG_LIFECYCLE_HOOK__ ?? false;
const TRIGGER = () => window.__TRIGGER_HOOK_LOGIC_GRAPH_LIFECYCLE__ ?? window.__TRIGGER_LG_LIFECYCLE_HOOK__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Component Mount]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ ServiceLifecycleManager │ → initializeForProject() (Phase 1-6)
 *   │ - Phase 1: LayerLibrary │
 *   │ - Phase 2: CanvasSession│
 *   │ - Phase 3: GroupService │
 *   │ - Phase 4: DragService  │
 *   │ - Phase 5: ZoomService  │
 *   │ - Phase 6: Persistence  │
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus Subscriptions  │ → groups-updated, group-locked
 *   │                         │ → group-expanded, group-collapsed
 *   │                         │ → viewbox-changed, selection-changed
 *   │                         │ → drag:connection-created/cancelled
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ localStorage Sync       │ → Load positions on mount
 *   │                         │ → Save on nodes/layout change
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Layer Panel Broadcast   │ → groups-updated, node-visibility-changed
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Cleanup (Unmount)       │ → DragService.cleanup(), ZoomService.cleanup()
 *   │                         │ → ServiceLifecycleManager.reset()
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - ServiceLifecycleManager orchestration (Phase 1-6)
 * - EventBus subscription management
 * - localStorage persistence (node positions + hidden state)
 * - Layer Panel event broadcasting
 * - Dropdown click-outside handlers
 */

import { EventBus } from '../../../ecs/EventBus';
import { Graph } from '../../../graph/Graph';
import { NodeBase } from '../../../graph/NodeBase';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphConnectionService } from '../../../services/logicgraph/LogicGraphConnectionService';
import { LogicGraphPersistenceService } from '../../../services/logicgraph/LogicGraphPersistenceService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { NodeCreationService } from '../../../services/logicgraph/NodeCreationService';
import { ServiceLifecycleManager } from '../../../services/logicgraph/ServiceLifecycleManager';
import { LogicGraphZoomService } from '../../../services/logicgraph/LogicGraphZoomService';
import { createNode } from '../../../graph/nodeFactory';
import { Connection } from '../../../graph/Connection';
import { LogicGraphDebugService } from '../../../services/debug/LogicGraphDebugService';
import { GroupBoundsService } from '../../../services/logicgraph/GroupBoundsService';
import { userSessionService } from '../../../services/UserSessionService';

/**
 * Props for useLogicGraphLifecycle hook
 */
export interface UseLogicGraphLifecycleProps {
    graph: Graph;
    nodes: NodeBase[];
    nodeCount: number;
    layoutRevision: number;
    showLayoutDropdown: boolean;
    showUIOptions: boolean;
    svgRef: React.RefObject<SVGSVGElement>;
    setLayoutRevision: React.Dispatch<React.SetStateAction<number>>;
    setShowLayoutDropdown: (show: boolean) => void;
    setShowUIOptions: (show: boolean) => void;
    setNodeCount: (count: number) => void;
    setConnectionCount: (count: number) => void;
    forceUpdate: () => void;
    saveNodesToLocalStorage: () => void;
}

/**
 * Custom hook for lifecycle management in LogicGraphPanel
 * 
 * **Responsibilities:**
 * - Service initialization (Group, Drag, Zoom, Connection, Persistence)
 * - EventBus subscriptions (groups-updated, viewbox-changed, selection-changed, etc.)
 * - localStorage persistence (node positions + hidden state)
 * - Layer Panel event broadcasting
 * - Dropdown click-outside handlers
 * 
 * **Service Initialization (Phase 3-6):**
 * - **Phase 3**: GroupService - Project ID + EventBus subscriptions
 * - **Phase 4**: DragService - Graph + SVG + Selection + Groups + Debug window exposure
 * - **Phase 5**: ZoomService - Canvas dimensions + EventBus subscriptions
 * - **Phase 6**: PersistenceService - Graph + EventBus + Project ID
 * 
 * **EventBus Subscriptions:**
 * - `logicgraph:groups-updated` - Group mutations (create/update/delete)
 * - `logicgraph:group-locked` - Lock icon updates
 * - `viewbox:changed` - Zoom/Pan updates
 * - `canvas:selection-changed` - Selection sync with DragService
 * - `logicgraph:drag:connection-created` - Connection count sync
 * - `logicgraph:drag:connection-cancelled` - Re-render after cancel
 * 
 * **localStorage Persistence:**
 * - Load: On mount (restore node positions + hidden state)
 * - Save: On nodes/nodeCount/layoutRevision change
 * 
 * **Layer Panel Broadcasting:**
 * - `logicgraph:groups-updated` - Sync groups with LayersPanel
 * - `layer:node-visibility-changed` - Node visibility from LayersPanel
 * 
 * **Click-Outside Handlers:**
 * - Layout dropdown close
 * - UI options dropdown close
 * 
 * @param props - Lifecycle hook props (graph, nodes, state, refs, setters)
 */
export function useLogicGraphLifecycle(props: UseLogicGraphLifecycleProps): void {
    const {
        graph,
        nodes,
        nodeCount,
        layoutRevision,
        showLayoutDropdown,
        showUIOptions,
        svgRef,
        setLayoutRevision,
        setShowLayoutDropdown,
        setShowUIOptions,
        setNodeCount,
        setConnectionCount,
        forceUpdate,
        saveNodesToLocalStorage
    } = props;

    const groupService = LogicGraphGroupService.getInstance();
    const persistenceService = LogicGraphPersistenceService.getInstance();
    const selectionService = LogicGraphSelectionService.getInstance();

    // BUGFIX PHASE 5 (2025-11-27): Verhindere doppelte groupExpandedHandler-Ausführung
    // MUST be at top level (React Hooks Rule)
    const processedExpandEvents = useRef<Set<string>>(new Set());

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;

        DataflowServiceRegistry.registerTriggerCallback('logic-graph-lifecycle', () => {
            if (DEBUG()) console.log('[useLogicGraphLifecycle] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                nodeCount,
                layoutRevision,
                showLayoutDropdown,
                showUIOptions,
                graphNodeCount: graph?.nodes?.size ?? 0,
                groupServiceActive: !!groupService
            });
        });

        // Kein cleanup return - Callback bleibt registriert
    }, []);

    // ===========================
    // SERVICE INITIALIZATION
    // ===========================

    // ===========================
    // SERVICE LIFECYCLE INITIALIZATION (PHASE 2 REFACTORING)
    // ===========================

    /**
     * Phase 2: ServiceLifecycleManager - Centralized Service Initialization
     * 
     * BEFORE (Monolithic):
     * - LayerLibraryService.initialize() + setTimeout(50ms) hack
     * - Manual group restoration with race conditions
     * - React StrictMode double-mount issues
     * 
     * AFTER (Phase-based):
     * - ServiceLifecycleManager orchestrates Phase 1-6
     * - No setTimeout hacks
     * - Guaranteed service init order
     * - State machine: idle → loading → ready → error
     */
    const [initState, setInitState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');

    useEffect(() => {
        let cancelled = false; // React StrictMode double-mount protection
        const projectId = userSessionService.getLogicGraphProjectId();
        const eventBus = EventBus.getInstance();
        const manager = ServiceLifecycleManager.getInstance();

        // CRITICAL FIX (BUG-004): Cleanup function MUST always be returned!
        // Problem: Early returns skipped cleanup → Groups/Nodes duplicated on editor switch
        const doCleanup = () => {
            cancelled = true;

            // [BUG-003] Cleanup services when leaving Logic Graph
            if (DEBUG()) console.log('[useLogicGraphLifecycle] Cleanup: Releasing Logic Graph services');

            // NOTE: LogicGraphDragService no longer exists (replaced with group delegation architecture)
            // Cleanup ZoomService (removes wheel listeners, resets state)
            const zoomSvc = LogicGraphZoomService.getInstance();
            zoomSvc.cleanup();

            // Reset ServiceLifecycleManager state (allows re-init on return)
            manager.reset();
        };

        // Guard: Skip if already ready (prevents double-init in StrictMode)
        if (manager.isReady()) {
            setInitState('ready');
            return doCleanup; // ← MUST return cleanup!
        }

        // Guard: Skip if initialization already in progress
        if (manager.isLoading()) {
            return doCleanup; // ← MUST return cleanup!
        }

        // Start ServiceLifecycleManager initialization
        setInitState('loading');

        manager
            .initializeForProject(projectId, graph, eventBus)
            .then(() => {
                if (!cancelled) {
                    setInitState('ready');
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    setInitState('error');
                    console.error('[useLogicGraphLifecycle] ❌ Service initialization failed:', error);
                }
            });

        // Cleanup: Use shared doCleanup function
        return doCleanup;
    }, [graph]);

    // ===========================
    // LEGACY CODE (DEACTIVATED - REPLACED BY ServiceLifecycleManager)
    // ===========================
    /**
     * LEGACY: Old monolithic initialization (DEACTIVATED)
     * 
     * This code is kept for reference but should NOT be executed.
     * ServiceLifecycleManager handles all initialization now.
     */
    const LEGACY_INITIALIZATION_DEACTIVATED = () => {
        const projectId = userSessionService.getLogicGraphProjectId();
        let isCancelled = false;

        const layerLibrary = LayerLibraryService.getInstance();
        layerLibrary.initialize(projectId).then(() => {
            if (isCancelled) return;

            const nodeCreationService = NodeCreationService.getInstance();
            const migratedCount = nodeCreationService.migrateFromLegacyStorage(projectId);
            if (migratedCount > 0) {
                if (DEBUG()) console.log(`[useLogicGraphLifecycle] Migrated ${migratedCount} nodes from legacy storage`);
            }

            const canvasSession = CanvasSessionService.getInstance();

            setTimeout(() => {
                if (isCancelled) return;

                const groupItems = layerLibrary.getGroupItems();
                if (DEBUG()) console.log(`[useLogicGraphLifecycle] Restoring ${groupItems.length} groups from LayerLibrary`);

                const alreadyLoadedCount = groupItems.filter(item => canvasSession.isLoaded(item.id)).length;

                // Load groups if not already loaded
                if (alreadyLoadedCount < groupItems.length && groupItems.length > 0) {
                    if (DEBUG()) console.log('[useLogicGraphLifecycle] Loading groups from LayerLibrary...');
                    groupItems.forEach(item => {
                        try {
                            if (!canvasSession.isLoaded(item.id)) {
                                canvasSession.loadItem(item.id);
                            }
                        } catch (e) {
                            console.warn('[useLogicGraphLifecycle] Failed to restore group from LayerLibrary', { id: item.id, error: e });
                        }
                    });
                }

                // FIX 57: Korrigiere Bounds für ALLE expanded Groups NACH dem kompletten Laden
                // WICHTIG: Muss NACH loadItem() Calls passieren, wenn alle Nodes geladen sind!
                if (groupItems.length > 0) {
                    if (DEBUG()) console.log('[FIX 57] Triggering bounds correction after group load...');
                    // Warte kurz bis alle Nodes sicher geladen sind
                    setTimeout(() => {
                        canvasSession.correctAllExpandedGroupBounds();

                        // Force React re-render
                        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                            detail: { groups: groupService.getAllGroups(), nodes: Array.from(graph.nodes.values()) }
                        }));
                    }, 100);
                }

                if (groupItems.length === 0) {
                    console.warn('[useLogicGraphLifecycle] No groups in LayerLibrary. Falling back to GroupService localStorage load');
                    try {
                        groupService.loadFromLocalStorage(projectId);

                        const groups = groupService.getAllGroups();
                        const currentNodes = Array.from(graph.nodes.values());

                        if (DEBUG()) console.log(`[useLogicGraphLifecycle] Restoring node membership for ${groups.length} groups`);

                        // FIX 57: Get GroupBoundsService for bounds recalculation
                        const boundsService = GroupBoundsService.getInstance();

                        groups.forEach(group => {
                            const canvasNodeIds: string[] = [];

                            if (group.nodeIds && group.nodeIds.length > 0) {
                                currentNodes.forEach(node => {
                                    if (node.x >= group.x &&
                                        node.x <= group.x + group.width &&
                                        node.y >= group.y &&
                                        node.y <= group.y + group.height) {
                                        canvasNodeIds.push(node.id);
                                    }
                                });
                            }

                            if (canvasNodeIds.length > 0) {
                                // FIX 57: Recalculate bounds for expanded groups AFTER nodes are loaded
                                if (!(group as any).collapsed) {
                                    const recalculatedBounds = boundsService.calculateBoundsFromNodes(
                                        canvasNodeIds,
                                        currentNodes as any,
                                        30
                                    );

                                    if (recalculatedBounds) {
                                        if (DEBUG()) console.log(`[FIX 57] Group "${group.name}" bounds corrected:`, {
                                            old: { h: group.height },
                                            new: { h: recalculatedBounds.height },
                                            diff: group.height - recalculatedBounds.height
                                        });

                                        groupService.updateGroup(group.id, {
                                            nodeIds: canvasNodeIds,
                                            ...recalculatedBounds
                                        });
                                    } else {
                                        groupService.updateGroup(group.id, { nodeIds: canvasNodeIds });
                                    }
                                } else {
                                    groupService.updateGroup(group.id, { nodeIds: canvasNodeIds });
                                }

                                if (DEBUG()) console.log(`[useLogicGraphLifecycle] Restored ${canvasNodeIds.length} nodes to group "${group.name}" (fallback bounds-check)`);
                            } else {
                                console.warn(`[useLogicGraphLifecycle] No nodes restored for group "${group.name}" - may be empty or nodes not loaded yet`);
                            }
                        });

                        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                            detail: { groups: groupService.getAllGroups(), nodes: currentNodes }
                        }));
                    } catch (e) {
                        console.error('[useLogicGraphLifecycle] Fallback loadFromLocalStorage failed', e);
                    }
                }
            }, 50);
        });

        const canvasSession = CanvasSessionService.getInstance();
        canvasSession.initialize(graph, groupService);

        const nodeCreationService = NodeCreationService.getInstance();
        nodeCreationService.initialize(graph);

        return () => {
            isCancelled = true;
        };
    };
    // END LEGACY CODE (DEACTIVATED)

    /**
     * Phase 2.6: REMOVED - Demo Nodes Creation
     * 
     * REASON: Demo nodes interfered with LayerLibrary persistence.
     * - User creates nodes manually or loads from LayerLibrary
     * - LayerLibrary persists nodes in LocalStorage (survives F5)
     * - Demo nodes were overwriting LocalStorage data on every reload
     * 
     * DEBUG SERVICE: DISABLED - Manual activation only via DebugToolsPanel
     */
    // REMOVED: Auto-start of Debug Service
    // Debug tests should only run when manually triggered via Admin > Debug Tools
    // useEffect(() => {
    //     const debugService = LogicGraphDebugService.getInstance();
    //     debugService.trackServiceInit('Logic Graph Lifecycle', true, { nodeCount: graph.nodes.size });
    //     setTimeout(() => {
    //         console.log('\n🔍 Starting automated Logic Graph tests...');
    //         debugService.runAutomatedTests();
    //     }, 3000);
    // }, [graph]);

    /**
     * Phase 3: GroupService integration - Initialize on mount
     */
    useEffect(() => {
        const projectId = userSessionService.getLogicGraphProjectId();
        groupService.setProjectId(projectId);

        // Subscribe to group events for re-renders
        // CRITICAL: GroupService fires 'logicgraph:groups-updated' for ALL mutations (create/update/delete)
        // This is the ONLY event that triggers on updateGroup() calls!
        const eventBus = EventBus.getInstance();
        eventBus.subscribe('logicgraph:groups-updated', () => forceUpdate());
        eventBus.subscribe('logicgraph:group-locked', () => forceUpdate()); // For lock icon updates

        // BUG FIX: Nodes mitverschieben beim Group Expand
        const groupExpandedHandler = async (data: any) => {
            const { groupId, deltaX, deltaY, nodeIds, oldX, oldY, oldWidth, oldHeight } = data;

            // BUGFIX PHASE 5 (2025-11-27): Verhindere doppelte Ausführung
            // Check if this expand event was already processed
            const eventKey = `${groupId}-${Date.now()}`;
            if (processedExpandEvents.current.has(groupId)) {
                console.warn('[useLogicGraphLifecycle] Skipping duplicate expand event for group:', groupId);
                return;
            }
            processedExpandEvents.current.add(groupId);
            setTimeout(() => processedExpandEvents.current.delete(groupId), 1000); // Cleanup after 1s

            let effectiveNodeIds: string[] = Array.isArray(nodeIds) ? nodeIds : [];
            if (effectiveNodeIds.length === 0 && oldX !== undefined && oldY !== undefined) {
                // Fallback: Erkenne Nodes geometrisch in alter BoundingBox (VOR Expand)
                const boxW = oldWidth || 400;
                const boxH = oldHeight || 300;
                effectiveNodeIds = Array.from(graph.nodes.values())
                    .filter(n => {
                        // Node liegt INNERHALB der alten expanded Box
                        return n.x >= oldX && n.x <= oldX + boxW && n.y >= oldY && n.y <= oldY + boxH;
                    })
                    .map(n => n.id);
                console.warn('[useLogicGraphLifecycle] Fallback node detection used', {
                    count: effectiveNodeIds.length,
                    searchBox: { oldX, oldY, oldWidth: boxW, oldHeight: boxH }
                });
            }

            if (effectiveNodeIds.length > 0) {
                const nodePositions: Array<{ id: string; x: number; y: number; width?: number; height?: number }> = [];

                effectiveNodeIds.forEach((nodeId: string) => {
                    const node = graph.nodes.get(nodeId) as NodeBase | undefined;
                    if (node) {
                        const before = { x: node.x, y: node.y };
                        node.x += deltaX;
                        node.y += deltaY;
                        const after = { x: node.x, y: node.y };

                        // BUGFIX PHASE 5 (2025-11-27): Expand macht Nodes wieder sichtbar
                        (node as any).hidden = false;

                        // BUGFIX PHASE 5 (2025-11-27): Expand macht Nodes wieder sichtbar
                        (node as any).hidden = false;
                    }
                });

                // BUGFIX (2025-11-27): Bounds werden BEREITS in toggleCollapse() via GroupBoundsService berechnet
                // Hook muss nur Nodes sichtbar machen + speichern
                // KEINE zusätzliche Bounds-Recalc nötig (würde toggleCollapse() überschreiben)

                saveNodesToLocalStorage();
                forceUpdate();
            } else {
                console.warn('[useLogicGraphLifecycle] group-expanded: no nodes to move (empty after fallback)');
            }
        };

        // BUGFIX LG-ARCH-4: Handler for group-drag - ONLY save, DO NOT move nodes!
        // Nodes are already moved in LogicGraphGroups.tsx during mousemove
        // This handler only persists the changes to localStorage
        const groupDragMovedHandler = (event: any) => {
            const { groupId, movedGroupIds, deltaX, deltaY } = event;

            // REMOVED: Node movement - this was causing DOUBLE movement!
            // Nodes are already moved inline in LogicGraphGroups.tsx handleMouseMove

            // Only save and update UI
            saveNodesToLocalStorage();
            forceUpdate();
        };

        // BUGFIX PHASE 5 (2025-11-27): Handler für Collapse - versteckt Nodes
        const groupCollapsedHandler = (data: any) => {
            const { groupId, collapsed } = data;
            const group = groupService.getGroup(groupId);

            if (group && group.nodeIds) {
                group.nodeIds.forEach((nodeId: string) => {
                    const node = graph.nodes.get(nodeId) as NodeBase | undefined;
                    if (node) {
                        (node as any).hidden = collapsed; // collapsed=true → hide, collapsed=false → show
                    }
                });
                forceUpdate();
            }
        };

        eventBus.subscribe('logicgraph:group-expanded', groupExpandedHandler);
        eventBus.subscribe('logicgraph:drag:group-moved', groupDragMovedHandler);
        eventBus.subscribe('logicgraph:group-collapsed', groupCollapsedHandler);

        // CRITICAL: Cleanup to prevent duplicate subscriptions on re-render
        return () => {
            eventBus.unsubscribe('logicgraph:group-expanded', groupExpandedHandler);
            eventBus.unsubscribe('logicgraph:drag:group-moved', groupDragMovedHandler);
            eventBus.unsubscribe('logicgraph:group-collapsed', groupCollapsedHandler);
        };
    }, [groupService, forceUpdate, graph, saveNodesToLocalStorage]);

    /**
     * Phase 4.4: GroupContextMenu Event Handlers
     */
    useEffect(() => {
        const eventBus = EventBus.getInstance();

        // Unload group from canvas (hide)
        const handleGroupUnload = (event: any) => {
            const { groupId } = event;
            const canvasSession = CanvasSessionService.getInstance();
            const layerLibrary = LayerLibraryService.getInstance();

            if (DEBUG()) console.log('[UNLOAD DEBUG] handleGroupUnload triggered:', { groupId });

            // 1. Get group and its nodes BEFORE any modifications
            const group = groupService.getGroup(groupId);
            if (!group) {
                console.error('[UNLOAD DEBUG] Group not found:', groupId);
                return;
            }

            const nodeIds = [...(group.nodeIds || [])];
            if (DEBUG()) console.log('[UNLOAD DEBUG] Group has nodes:', { groupId, nodeIds, count: nodeIds.length });

            // 2. Get Layer IDs for all nodes (for persistence)
            const nodeLayerIds: string[] = [];
            nodeIds.forEach(nodeId => {
                const layerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                if (DEBUG()) console.log('[UNLOAD DEBUG] Node mapping:', { nodeId, layerId });
                if (layerId) nodeLayerIds.push(layerId);
            });

            // 3. Get Layer ID for the group
            const groupLayerId = canvasSession.getLayerIdForCanvasItem(groupId);
            if (DEBUG()) console.log('[UNLOAD DEBUG] Group Layer ID:', { groupId, groupLayerId });

            // 4. CRITICAL: Capture ALL connections involving nodes in this group BEFORE removal
            const nodeIdSet = new Set(nodeIds);
            const connectionsToPersist: Array<{
                id: string;
                fromNodeId: string;
                fromPortId: string;
                toNodeId: string;
                toPortId: string;
            }> = [];

            graph.connections.forEach((conn: any, connId: string) => {
                // Save connections where BOTH nodes are in the group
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
            if (DEBUG()) console.log('[UNLOAD DEBUG] Connections to persist:', connectionsToPersist.length);

            // 5. CRITICAL: Update LayerLibrary with current state BEFORE unloading
            if (groupLayerId) {
                const groupLayerItem = layerLibrary.getItem(groupLayerId);
                if (groupLayerItem && groupLayerItem.metadata) {
                    const metadata = groupLayerItem.metadata as any;
                    const updatedGroupData = {
                        ...metadata.groupData,
                        x: group.x,
                        y: group.y,
                        width: group.width,
                        height: group.height,
                        nodeIds: nodeLayerIds, // CRITICAL: Persist LAYER IDs (not Canvas IDs)
                        canvasNodeIds: nodeIds,
                        originalCanvasId: groupId,
                        // NEW: Persist connections!
                        connections: connectionsToPersist
                    };
                    metadata.groupData = updatedGroupData;

                    if (DEBUG()) console.log('[UNLOAD DEBUG] Updated groupData:', {
                        ...updatedGroupData,
                        connections: `${connectionsToPersist.length} connections`
                    });
                    layerLibrary.updateItem(groupLayerId, { metadata });
                }
            } else {
                console.error('[UNLOAD DEBUG] No groupLayerId found! Group will lose node membership.');
            }

            // 6. Update each node's position in LayerLibrary BEFORE unloading
            nodeIds.forEach((nodeId, index) => {
                const node = graph.nodes.get(nodeId);
                const nodeLayerId = nodeLayerIds[index];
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
                }
            });

            // 6.5. CRITICAL: Remove persisted connections from Graph BEFORE unloading
            // This prevents orphaned connections from causing render errors
            connectionsToPersist.forEach(conn => {
                if (graph.connections.has(conn.id)) {
                    const connection = graph.connections.get(conn.id);
                    if (connection && typeof connection.destroy === 'function') {
                        connection.destroy();
                    }
                    graph.connections.delete(conn.id);
                    if (DEBUG()) console.log('[UNLOAD DEBUG] Removed connection from graph:', conn.id);
                }
            });

            // 7. NOW unload from runtime (LayerLibrary already has the data)
            // Unload GROUP FIRST (so it still has its nodeIds reference)
            if (DEBUG()) console.log('[UNLOAD DEBUG] Unloading group from canvas...');
            canvasSession.unloadItem(groupId);

            // 8. Unload nodes
            nodeIds.forEach((nodeId: string) => {
                if (canvasSession.isLoaded(nodeId)) {
                    canvasSession.unloadItem(nodeId);
                }
            });

            groupService.updateGroup(groupId, { hidden: true });
            if (DEBUG()) console.log('[UNLOAD DEBUG] Unload complete for group:', groupId);
            forceUpdate();
        };

        // Delete group permanently from panel
        const handleGroupDeletePermanent = (event: any) => {
            const { groupId } = event;
            const canvasSession = CanvasSessionService.getInstance();
            const layerLibrary = LayerLibraryService.getInstance();

            // Get all nodes in group BEFORE deletion
            const nodeIds = groupService.getNodeIdsInGroup(groupId);

            // Delete group
            groupService.deleteGroup(groupId, false);
            const layerItemId = canvasSession.getLayerIdForCanvasItem(groupId);
            if (layerItemId) {
                layerLibrary.removeItem(layerItemId);
            }

            // Delete all nodes in the group
            nodeIds.forEach((nodeId: string) => {
                graph.removeNode(nodeId);
                const nodeLayerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                if (nodeLayerId) {
                    layerLibrary.removeItem(nodeLayerId);
                }
            });

            forceUpdate();
        };

        // Gruppe auflösen: Nodes werden ungrouped
        const handleGroupUngroup = (event: any) => {
            const { groupId } = event;
            const canvasSession = CanvasSessionService.getInstance();
            const layerLibrary = LayerLibraryService.getInstance();

            // Get nodes before deletion
            const nodeIds = groupService.getNodeIdsInGroup(groupId);

            // Remove nodes from group
            nodeIds.forEach((nodeId: string) => {
                groupService.removeNodeFromGroup(nodeId, groupId);
            });

            // Delete only the group (nodes stay as ungrouped)
            groupService.deleteGroup(groupId, true);
            const layerItemId = canvasSession.getLayerIdForCanvasItem(groupId);
            if (layerItemId) {
                layerLibrary.removeItem(layerItemId);
            }

            forceUpdate();
        };

        // Duplicate group with nodes
        const handleGroupDuplicate = (event: any) => {
            const { groupId } = event;
            groupService.duplicateGroupWithNodes(graph, groupId, 50);
            forceUpdate();
        };

        // Clear selection
        const handleClearSelection = () => {
            LogicGraphSelectionService.getInstance().clearSelection();
            forceUpdate();
        };

        // BUGFIX LG-ARCH-4: Persist node positions to LayerLibrary on drag events
        const handleNodeMoved = (event: any) => {
            const { nodeId } = event;
            const node = graph.nodes.get(nodeId);
            if (node) {
                const canvasSession = CanvasSessionService.getInstance();
                const layerLibrary = LayerLibraryService.getInstance();
                const layerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                if (layerId) {
                    const item = layerLibrary.getItem(layerId);
                    if (item && item.type === 'node') {
                        const metadata: any = item.metadata || { nodeType: 'UnknownNode', properties: {} };
                        if (!metadata.properties) metadata.properties = {};
                        metadata.properties.x = node.x;
                        metadata.properties.y = node.y;
                        layerLibrary.updateItem(layerId, { metadata });
                    }
                }
            }
        };

        const handleMultiNodeMoved = (event: any) => {
            const { nodeIds } = event;
            if (!nodeIds || nodeIds.length === 0) return;
            const canvasSession = CanvasSessionService.getInstance();
            const layerLibrary = LayerLibraryService.getInstance();
            nodeIds.forEach((nodeId: string) => {
                const node = graph.nodes.get(nodeId);
                if (node) {
                    const layerId = canvasSession.getLayerIdForCanvasItem(nodeId);
                    if (layerId) {
                        const item = layerLibrary.getItem(layerId);
                        if (item && item.type === 'node') {
                            const metadata: any = item.metadata || { nodeType: 'UnknownNode', properties: {} };
                            if (!metadata.properties) metadata.properties = {};
                            metadata.properties.x = node.x;
                            metadata.properties.y = node.y;
                            layerLibrary.updateItem(layerId, { metadata });
                        }
                    }
                }
            });
        };

        eventBus.subscribe('logicgraph:drag:node-moved', handleNodeMoved);
        eventBus.subscribe('logicgraph:drag:multi-node-moved', handleMultiNodeMoved);
        eventBus.subscribe('logicgraph:group-unload', handleGroupUnload);
        eventBus.subscribe('logicgraph:group-delete-permanent', handleGroupDeletePermanent);
        eventBus.subscribe('logicgraph:group-ungroup', handleGroupUngroup);
        eventBus.subscribe('logicgraph:group-duplicate', handleGroupDuplicate);
        eventBus.subscribe('canvas:clear-selection', handleClearSelection);

        return () => {
            eventBus.unsubscribe('logicgraph:drag:node-moved', handleNodeMoved);
            eventBus.unsubscribe('logicgraph:drag:multi-node-moved', handleMultiNodeMoved);
            eventBus.unsubscribe('logicgraph:group-unload', handleGroupUnload);
            eventBus.unsubscribe('logicgraph:group-delete-permanent', handleGroupDeletePermanent);
            eventBus.unsubscribe('logicgraph:group-duplicate', handleGroupDuplicate);
            eventBus.unsubscribe('canvas:clear-selection', handleClearSelection);
        };
    }, [groupService, graph, forceUpdate]);

    /**
     * Phase 4: ConnectionService initialization - Initialize on mount
     */
    useEffect(() => {
        // Initialize ConnectionService graph reference
        LogicGraphConnectionService.getInstance().setGraph(graph);

        // DEBUG: Expose to window for console debugging
        if (!(window as any).GameForge) (window as any).GameForge = {};
        (window as any).GameForge.groupService = groupService;
        (window as any).GameForge.graph = graph;

        // LEGACY: Also expose with old naming for debug scripts compatibility
        (window as any).__GAMEFORGE_GRAPH__ = graph;
        (window as any).__GAMEFORGE_GROUP_SERVICE__ = groupService;
    }, [graph, selectionService, groupService, svgRef]);

    /**
     * Phase 5: ZoomService integration - Initialize on mount
     */
    useEffect(() => {
        const zoomService = LogicGraphZoomService.getInstance();
        const eventBus = EventBus.getInstance();

        // Initialize with canvas dimensions
        if (svgRef.current) {
            const rect = svgRef.current.getBoundingClientRect();
            zoomService.initialize(rect.width, rect.height);
        }

        // Subscribe to viewbox changes for re-rendering
        eventBus.subscribe('viewbox:changed', () => {
            forceUpdate();
        });

        // No cleanup - EventBus subscriptions are global (consistent with GroupService pattern)
    }, [svgRef, forceUpdate]);

    /**
     * Phase 6: PersistenceService integration - Initialize ONLY (no auto-save for Logic Graph!)
     */
    useEffect(() => {
        const eventBus = EventBus.getInstance();
        const projectId = userSessionService.getLogicGraphProjectId();

        // Initialize PersistenceService (HIGHEST PRIORITY per user: "Absolut wichtigste")
        persistenceService.initialize(graph, eventBus, projectId);

        // NOTE: Auto-save + Browser Warning removed - Logic Graph = Manual Save/Load only (SA/Dev Tool)
        // Auto-save is Template Admin feature (Windows Editor), not for Logic Graph!
    }, [graph, persistenceService]);

    // ===========================
    // LOCALSTORAGE PERSISTENCE
    // ===========================

    /**
     * Load nodes from localStorage on mount
     */
    const loadedRef = useRef(false);
    useEffect(() => {
        if (loadedRef.current) return; // Prevent repeated execution causing update loop
        loadedRef.current = true;
        const projectId = userSessionService.getLogicGraphProjectId();
        try {
            const stored = localStorage.getItem(`gfs-nodes:${projectId}`);
            if (stored) {
                const nodeStates = JSON.parse(stored);
                nodeStates.forEach((state: any) => {
                    const node = nodes.find(n => n.id === state.id);
                    if (node) {
                        (node as any).hidden = state.hidden;
                    }
                });
                // Only trigger a single re-render after initial load
                setLayoutRevision(prev => prev + 1);
            }
        } catch (e) {
            console.error('[LogicGraphPanel] Failed to load nodes from localStorage', e);
        }
    }, []); // Run exactly once on mount

    /**
     * Save nodes whenever they change
     */
    useEffect(() => {
        saveNodesToLocalStorage();
    }, [nodes, nodeCount, layoutRevision, saveNodesToLocalStorage]);

    // ===========================
    // LAYER PANEL BROADCASTING
    // ===========================

    /**
     * Broadcast groups updates to LeftSidebar (LayersPanel)
     * 
     * BUG FIX (2025-01-XX): Get nodes directly from graph instead of props!
     * REASON: nodes prop is ASYNC from parent component re-renders
     * SYMPTOM: Empty events {nodes: 0} overwrite correct events {nodes: 2}
     * SOLUTION: Array.from(graph.nodes.values()) = ALWAYS current data
     */
    useEffect(() => {
        const groups = groupService.getAllGroups();
        const currentNodes = Array.from(graph.nodes.values()); // ✅ Direct from graph!

        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
            detail: { groups, nodes: currentNodes }
        }));
    }, [groupService, nodeCount, layoutRevision, graph]); // Changed dep: nodes → graph

    /**
     * Listen for node visibility changes from LayersPanel
     */
    useEffect(() => {
        const handleNodeVisibilityChanged = (e: CustomEvent) => {
            const { nodeId, hidden } = e.detail;
            const node = nodes.find(n => n.id === nodeId);
            if (node) {
                (node as any).hidden = hidden;
                saveNodesToLocalStorage();
                setLayoutRevision(prev => prev + 1); // Trigger re-render
            }
        };
        window.addEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);
        return () => window.removeEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);
    }, [nodes, saveNodesToLocalStorage, setLayoutRevision]);

    // ===========================
    // EVENTBUS SUBSCRIPTIONS
    // ===========================

    /**
     * Broadcast selection changes to Layer Panel
     */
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
    }, [forceUpdate]);

    /**
     * Listen to connection created/cancelled to sync counts without relying on local state
     */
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
    }, [graph, setConnectionCount, forceUpdate]);

    // ===========================
    // DROPDOWN CLICK-OUTSIDE HANDLERS
    // ===========================

    /**
     * Click outside to close layout dropdown
     */
    useEffect(() => {
        if (!showLayoutDropdown) return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-layout-dropdown]')) {
                setShowLayoutDropdown(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showLayoutDropdown, setShowLayoutDropdown]);

    /**
     * Click outside to close UI options dropdown
     */
    useEffect(() => {
        if (!showUIOptions) return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-ui-options]')) {
                setShowUIOptions(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showUIOptions, setShowUIOptions]);

    /**
     * BUGFIX BUG-005: Save node positions before F5 reload
     * Ensures positions are persisted even if user reloads without dragging
     */
    useEffect(() => {
        const handleBeforeUnload = () => {
            try {
                CanvasSessionService.getInstance().syncPositionsToLayerLibrary();
                // Only log if DEBUG is enabled
                if ((window as any).__DEBUG_LOGIC_GRAPH__) {
                    if (DEBUG()) console.log('[useLogicGraphLifecycle] 💾 Saved node positions before unload');
                }
            } catch (error) {
                console.warn('[useLogicGraphLifecycle] Failed to save positions on beforeunload:', error);
            }
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, []); // Empty deps - register once
}
