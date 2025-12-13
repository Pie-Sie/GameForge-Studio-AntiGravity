/**
 * useLogicGraphEvents - Canvas Event Handler für LogicGraphPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import React, { useCallback, useEffect } from 'react';
import { EventBus } from '../../../ecs/EventBus';
import { Graph } from '../../../graph/Graph';
import { NodeBase } from '../../../graph/NodeBase';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphConnectionDragService } from '../../../services/logicgraph/LogicGraphConnectionDragService';
import { LogicGraphConnectionService } from '../../../services/logicgraph/LogicGraphConnectionService';
import { GroupBoundsService } from '../../../services/logicgraph/GroupBoundsService';
import { useLogicGraph } from '../context/LogicGraphContext';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';
import { AssetManagerService } from '../../../services/AssetManagerService';

declare global {
    interface Window {
        __DEBUG_HOOK_LOGIC_GRAPH_EVENTS__?: boolean;
        __TRIGGER_HOOK_LOGIC_GRAPH_EVENTS__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_HOOK_LOGIC_GRAPH_EVENTS__ ?? false;

// Register trigger callback
if (typeof window !== 'undefined') {
    DataflowServiceRegistry.registerTriggerCallback('hook-logic-graph-events', () => {
        console.log('[useLogicGraphEvents] 🎯 TRIGGERED - React Hook for canvas events');
    });
}

/**
 * EXECUTION FLOW:
 * 
 *   [SVG Canvas Events]
 *          │
 *     ┌────┴────┬────────┬──────────┬───────────────┐
 *     ▼         ▼        ▼          ▼               ▼
 *   MouseMove MouseUp  MouseDown  Click      ContextMenu
 *     │         │        │          │               │
 *     ▼         ▼        ▼          ▼               ▼
 *   ┌─────────────────────────────────────────────────┐
 *   │ Box Selection Logic                             │
 *   │ - Start on canvas mousedown                     │
 *   │ - Update rect on mousemove                      │
 *   │ - Select nodes in rect on mouseup               │
 *   └──────────┬──────────────────────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Connection Drag Logic   │ → DragService.update/end
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Window Event Listeners  │ → startconnectiondrag, nodedragged, nodedragend
 *   │                         │ → LayerPanel events (50+ handlers)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Box selection (drag to select multiple nodes)
 * - Connection drag via DragService
 * - Canvas context menu
 * - Layer Panel integration (node/group actions)
 */

/**
 * Box Selection State
 */
export interface BoxSelectState {
    active: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
}

/**
 * Canvas Menu State
 */
export interface CanvasMenuState {
    open: boolean;
    x: number;
    y: number;
}

/**
 * Props for useLogicGraphEvents hook
 */
export interface UseLogicGraphEventsProps {
    graph: Graph;
    nodes: NodeBase[];
    svgRef: React.RefObject<SVGSVGElement>;
    boxSelectState: BoxSelectState;
    setBoxSelectState: React.Dispatch<React.SetStateAction<BoxSelectState>>;
    canvasMenu: CanvasMenuState;
    setCanvasMenu: React.Dispatch<React.SetStateAction<CanvasMenuState>>;
    setConnectionCount: (count: number) => void;
    setLayoutRevision: React.Dispatch<React.SetStateAction<number>>;
    skipNextCanvasClickClearRef: React.MutableRefObject<boolean>;
    forceUpdate: () => void;
    getNodeBounds: (node: NodeBase) => { x: number; y: number; width: number; height: number };
    // setConnectionDragState removed - Hook gets it from Context now (Bug #2 Fix)
}

/**
 * Return type for useLogicGraphEvents hook
 */
export interface LogicGraphEventHandlers {
    handleMouseMove: (e: React.MouseEvent<SVGSVGElement>) => void;
    handleMouseUp: () => void;
    handleCanvasMouseDown: (e: React.MouseEvent<SVGSVGElement>) => void;
    handleCanvasClick: (e: React.MouseEvent<SVGSVGElement>) => void;
    handleCanvasContextMenu: (e: React.MouseEvent<SVGSVGElement>) => void;
    // handleStartConnectionDrag removed - now inline in useEffect (Bug #2 fix)
}

/**
 * Custom hook for event handling in LogicGraphPanel
 * 
 * **Responsibilities:**
 * - Mouse event handlers (move, up, down, click, context menu)
 * - Box selection (drag to select multiple nodes)
 * - Connection drag (via DragService)
 * - Canvas menu (right-click context menu)
 * - Custom event listeners (node drag, layer panel integration)
 * 
 * **Event Handlers:**
 * - **handleMouseMove**: Box select update + connection drag update
 * - **handleMouseUp**: Box select end + connection creation
 * - **handleCanvasMouseDown**: Start box selection on canvas background
 * - **handleCanvasClick**: Clear selection when clicking canvas background
 * - **handleCanvasContextMenu**: Show canvas context menu
 * - **handleStartConnectionDrag**: REMOVED - now inline in useEffect (Bug #2 fix)
 * 
 * **Custom Events (window.addEventListener):**
 * - `logicgraph:startconnectiondrag` - Connection drag start
 * - `logicgraph:nodedragged` - Node position changed (multi-drag via DragService)
 * - `logicgraph:nodedragend` - Node drag ended (update group bounds)
 * - Layer Panel events (50+ event listeners - see Layer Panel Integration section)
 * 
 * @param props - Event hook props (graph, nodes, refs, state setters)
 * @returns Event handler functions (attach to SVG/Canvas)
 */
export function useLogicGraphEvents(props: UseLogicGraphEventsProps): LogicGraphEventHandlers {
    const {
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
        // setConnectionDragState removed from props
    } = props;

    // BUG FIX Bug #2: Get setConnectionDragState from Context instead of Props
    const { setConnectionDragState } = useLogicGraph();

    const selectionService = LogicGraphSelectionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();
    const connectionDragService = LogicGraphConnectionDragService.getInstance();

    // BUG FIX (Bug #2): Stable refs to prevent infinite useEffect loop
    // Problem: graph/setConnectionCount/forceUpdate in useCallback deps cause constant re-creation
    // Solution: Store in refs, access via .current in event handlers
    const graphRef = React.useRef(graph);
    const setConnectionCountRef = React.useRef(setConnectionCount);
    const forceUpdateRef = React.useRef(forceUpdate);
    const nodesRef = React.useRef(nodes);

    // Keep refs in sync with latest values
    React.useEffect(() => {
        graphRef.current = graph;
        setConnectionCountRef.current = setConnectionCount;
        forceUpdateRef.current = forceUpdate;
        nodesRef.current = nodes;
    }, [graph, setConnectionCount, forceUpdate, nodes]);

    // ===========================
    // MOUSE EVENT HANDLERS
    // ===========================

    /**
     * Mouse move handler: Box Select + Connection Drag
     */
    const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        if (boxSelectState.active && svgRef.current) {
            const svgPoint = svgRef.current.createSVGPoint();
            svgPoint.x = e.clientX;
            svgPoint.y = e.clientY;
            const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
            setBoxSelectState(prev => ({ ...prev, currentX: transformedPoint.x, currentY: transformedPoint.y }));
        }
        if (svgRef.current) {
            const p = svgRef.current.createSVGPoint();
            p.x = e.clientX; p.y = e.clientY;
            const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
            connectionDragService.updateConnectionDrag(tp.x, tp.y);

            // BUG FIX Bug #2: Update connectionDragState to trigger TempConnectionLine re-render
            const connState = connectionDragService.getConnectionDragState();
            if (connState.isDragging && setConnectionDragState) {
                setConnectionDragState({ ...connState }); // Clone to trigger React re-render
            }
        }
    }, [boxSelectState.active, connectionDragService, svgRef, setBoxSelectState, setLayoutRevision]);

    /**
     * Mouse up handler: Box Select end + Connection creation
     */
    const handleMouseUp = useCallback(() => {
        // Box Select end - select all nodes in rectangle
        if (boxSelectState.active) {
            const minX = Math.min(boxSelectState.startX, boxSelectState.currentX);
            const maxX = Math.max(boxSelectState.startX, boxSelectState.currentX);
            const minY = Math.min(boxSelectState.startY, boxSelectState.currentY);
            const maxY = Math.max(boxSelectState.startY, boxSelectState.currentY);

            // Only select if box has minimum size (prevent accidental clicks)
            const boxWidth = Math.abs(boxSelectState.currentX - boxSelectState.startX);
            const boxHeight = Math.abs(boxSelectState.currentY - boxSelectState.startY);

            if (boxWidth > 5 || boxHeight > 5) {
                const selectedIds = new Set<string>();
                nodes.forEach(node => {
                    // Check if node BOUNDS overlap with box (not just center!)
                    const nodeLeft = node.x;
                    const nodeRight = node.x + 200; // NODE_WIDTH
                    const nodeTop = node.y;
                    const nodeBottom = node.y + 80; // Approximate node height

                    // Node is selected if ANY part overlaps with box
                    const overlaps = !(nodeRight < minX || nodeLeft > maxX ||
                        nodeBottom < minY || nodeTop > maxY);

                    if (overlaps) {
                        selectedIds.add(node.id);
                    }
                });


                // Box Select: single batched selection via service (one EventBus publish)
                selectionService.selectInRectangle(Array.from(selectedIds), [], true);
                // Local React state now syncs via EventBus subscription (see useEffect below)
                // Prevent the subsequent click event from clearing the just-made selection
                skipNextCanvasClickClearRef.current = true;
            }

            setBoxSelectState({ active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
            return;
        }

        // BUG FIX (Bug #1): Connection Creation Logic
        // Previously missing!
        const dragState = connectionDragService.getConnectionDragState();
        if (dragState.isDragging && dragState.hoveredNodeId && dragState.hoveredPortId && dragState.isValidConnection) {
            const connService = LogicGraphConnectionService.getInstance();
            if (dragState.fromNodeId && dragState.fromPortId) {
                const result = dragState.isOutput ?
                    connService.createConnection(dragState.fromNodeId, dragState.fromPortId, dragState.hoveredNodeId!, dragState.hoveredPortId!) :
                    connService.createConnection(dragState.hoveredNodeId!, dragState.hoveredPortId!, dragState.fromNodeId, dragState.fromPortId);

                if (result.ok) {
                    setConnectionCount(graph.connections.size);
                }
            }
        }

        // End connection drag via service
        connectionDragService.endConnectionDrag();
        // Removed broken 'if (created)' check

        // BUG FIX (Bug #2): Force update to clear temp connection line
        if (setConnectionDragState) {
            setConnectionDragState({ ...connectionDragService.getConnectionDragState() });
        }

    }, [boxSelectState, nodes, selectionService, connectionDragService, graph, setBoxSelectState, setConnectionCount, skipNextCanvasClickClearRef, setConnectionDragState]);

    /**
     * Canvas mouse down handler: Start box selection
     */
    const handleCanvasMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        // Start Box Select on LMB click on canvas (not on nodes/groups)
        const target = e.target as SVGElement;
        if (e.button === 0 && (target.tagName === 'svg' || (target.tagName === 'rect' && target.getAttribute('fill') === 'url(#grid)')) && svgRef.current) {
            const svgPoint = svgRef.current.createSVGPoint();
            svgPoint.x = e.clientX;
            svgPoint.y = e.clientY;
            const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());

            setBoxSelectState({
                active: true,
                startX: transformedPoint.x,
                startY: transformedPoint.y,
                currentX: transformedPoint.x,
                currentY: transformedPoint.y
            });
        }
    }, [svgRef, setBoxSelectState]);

    /**
     * Canvas click handler: Clear selection on canvas background
     */
    const handleCanvasClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        // Clear canvas menu and selection ONLY when clicking on canvas background (not nodes/groups)
        const target = e.target as SVGElement;
        // CRITICAL: Only clear if clicked directly on svg or grid rect, NOT node children
        if (target.tagName === 'svg' || (target.tagName === 'rect' && target.getAttribute('fill') === 'url(#grid)')) {
            // Skip clear immediately after box-select mouseup (prevents instant deselection)
            if (skipNextCanvasClickClearRef.current) {
                skipNextCanvasClickClearRef.current = false;
                return;
            }
            selectionService.clearSelection();
            setCanvasMenu({ open: false, x: 0, y: 0 });
        }
    }, [selectionService, setCanvasMenu, skipNextCanvasClickClearRef]);

    /**
     * Canvas context menu handler: Show canvas menu
     */
    const handleCanvasContextMenu = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!svgRef.current) return;
        const p = svgRef.current.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
        const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
        setCanvasMenu({ open: true, x: tp.x, y: tp.y });
    }, [svgRef, setCanvasMenu]);

    // ===========================
    // CUSTOM EVENT LISTENERS
    // ===========================

    /**
     * Node Drag Events + Connection Start Event
     * 
     * BUG FIX (Bug #2): INLINE FUNCTION PATTERN - NO useCallback!
     * Problem: handleStartConnectionDrag useCallback re-created → useEffect deps changed → infinite UNMOUNTING/MOUNTING loop
     * Solution: Define ALL handler logic INLINE in useEffect with EMPTY DEPENDENCIES []
     * Result: useEffect runs ONCE on mount, event listeners stay registered permanently
     * 
     * DRAG-TO-DISCONNECT FEATURE:
     * If dragging from an input port that already has a connection,
     * disconnect it first, then allow creating a new connection.
     */
    useEffect(() => {

        // Inline Connection Start Handler (no useCallback wrapper!)
        const handleStartDrag = (e: Event) => {
            const customEvent = e as CustomEvent;
            const { nodeId, portName, portType, isOutput, x, y, existingConnectionId } = customEvent.detail;

            // DRAG-TO-DISCONNECT: Remove existing connection if present
            if (existingConnectionId) {
                graphRef.current.removeConnection(existingConnectionId);
                setConnectionCountRef.current(graphRef.current.connections.size);
            }

            // Coordinate Transformation: Client (Screen) -> SVG User Space
            let startX = x;
            let startY = y;

            if (svgRef.current) {
                const p = svgRef.current.createSVGPoint();
                p.x = x;
                p.y = y;
                // Transform to SVG coordinate space
                const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
                startX = tp.x;
                startY = tp.y;
            }

            // Start connection drag via dragService (Singleton - stable reference)
            connectionDragService.startConnectionDrag(nodeId, portName, portType, isOutput, startX, startY);

            // BUG FIX Bug #2: Update connectionDragState to trigger TempConnectionLine render
            if (setConnectionDragState) {
                const connState = connectionDragService.getConnectionDragState();
                setConnectionDragState({ ...connState }); // Clone to trigger React re-render
            }
        };

        // BUG FIX (BUG-LG-021 / BUG-LG-012 - 2025-12-10): REMOVED handleNodeDragged listener
        // ROOT CAUSE: This listener was blocking multi-select drag in old architecture
        // OLD APPROACH: window.addEventListener('logicgraph:nodedragged', handleNodeDragged)
        // PROBLEM: Event listeners never fired (broken CustomEvent architecture)
        //
        // NEW ARCHITECTURE (2025-12-10):
        // - Multi-select creates invisible temp selection group via SelectionService
        // - Node.tsx checks if node is in group (regular or temp) and delegates drag to GroupService
        // - Same drag logic for temp groups as regular groups (consistency, performance)
        // - No event system needed - direct group delegation in Node.tsx
        //
        // REMOVED: window.addEventListener('logicgraph:nodedragged', ...) and cleanup

        const handleNodeDragEnd = (e: Event) => {
            const customEvent = e as CustomEvent;
            const { nodeId } = customEvent.detail || {};
            if (!nodeId) return;

            // BUGFIX (2025-11-27): Nutze GroupBoundsService (zentrale Bounds-Berechnung)
            const boundsService = GroupBoundsService.getInstance();
            boundsService.updateAffectedGroupBounds(nodeId, nodesRef.current, groupService);

            // PHASE 4 TASK 4.3: Sync positions to LayerLibrary after drag
            import('../../../services/logicgraph/CanvasSessionService').then(({ CanvasSessionService }) => {
                CanvasSessionService.getInstance().syncPositionsToLayerLibrary();
            });

            setLayoutRevision(prev => prev + 1); // Trigger re-render
        };

        window.addEventListener('logicgraph:startconnectiondrag', handleStartDrag);
        window.addEventListener('logicgraph:nodedragend', handleNodeDragEnd);

        return () => {
            window.removeEventListener('logicgraph:startconnectiondrag', handleStartDrag);
            window.removeEventListener('logicgraph:nodedragend', handleNodeDragEnd);
        };
    }, []); // BUG FIX (Bug #2): EMPTY DEPS - useEffect runs ONCE, listeners stay registered forever!

    /**
     * Layer Panel Integration Events
     * (50+ event listeners - node/group actions from LayersPanel)
     */
    useEffect(() => {
        const handleNavigateNode = (nodeId: string) => {
            if (!nodeId) return;
            const node = graph.nodes.get(nodeId);
            if (node) {
                selectionService.clearSelection();
                selectionService.selectNode(nodeId);
                forceUpdate();
                console.log(`[useLogicGraphEvents] Navigated to node: ${nodeId}`);
            }
        };
        EventBus.getInstance().subscribe('navigate:node', handleNavigateNode);

        const handleDelete = (e: CustomEvent) => {
            const groupId: string = e.detail.groupId;
            groupService.deleteGroup(groupId, true); // BUGFIX: Delete group + nodes
        };
        const handleShow = (e: CustomEvent) => {
            groupService.updateGroup(e.detail.groupId, { hidden: false });
        };
        const handleHide = (e: CustomEvent) => {
            groupService.updateGroup(e.detail.groupId, { hidden: true });
        };
        window.addEventListener('logicgraph:delete-group' as any, handleDelete);
        window.addEventListener('logicgraph:show-group' as any, handleShow);
        window.addEventListener('logicgraph:hide-group' as any, handleHide);
        const handleOpenCanvasMenu = (e: CustomEvent) => {
            const { x, y } = e.detail || {};
            if (typeof x === 'number' && typeof y === 'number') {
                setCanvasMenu({ open: true, x, y });
            }
        };
        window.addEventListener('logicgraph:open-canvas-menu' as any, handleOpenCanvasMenu);

        // REMOVED (2025-11-27): handleLayerNodeSelected - now handled by LogicGraphSelectionService
        // REMOVED (2025-11-27): handleLayerGroupSelected - now handled by LogicGraphSelectionService
        // These handlers were incorrectly selecting NODES instead of the GROUP itself

        const handleLayerGroupItems = (e: CustomEvent) => {
            const { itemIds } = e.detail;
            if (!itemIds || itemIds.length < 2) return;

            // Filter to only nodes (ignore group IDs)
            const nodeIds = itemIds.filter((id: string) => nodes.some(n => n.id === id));
            if (nodeIds.length < 2) return;

            // Calculate bounding box
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            nodeIds.forEach((id: string) => {
                const n = nodes.find(node => node.id === id);
                if (n) {
                    const b = getNodeBounds(n);
                    minX = Math.min(minX, b.x);
                    minY = Math.min(minY, b.y);
                    maxX = Math.max(maxX, b.x + b.width);
                    maxY = Math.max(maxY, b.y + b.height);
                }
            });

            // CRITICAL FIX: Validate bounding box - abort if no valid nodes found
            if (minX === Infinity || minY === Infinity || maxX === -Infinity || maxY === -Infinity) {
                console.warn('[LogicGraphPanel] Context Menu Group: No valid nodes found');
                return; // Abort group creation
            }

            const padding = 20;
            const groupCount = groupService.getAllGroups().length;
            groupService.createGroup({
                x: minX - padding,
                y: minY - padding,
                width: (maxX - minX) + padding * 2,
                height: (maxY - minY) + padding * 2,
                name: `Group ${groupCount + 1}`,
                nodeIds: nodeIds
            });
        };

        const handleLayerGroupGroups = (e: CustomEvent) => {
            const { groupIds } = e.detail;
            if (!groupIds || groupIds.length < 2) return;

            // Calculate bounding box of all selected groups
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            groupIds.forEach((id: string) => {
                const g = groupService.getGroup(id);
                if (g) {
                    minX = Math.min(minX, g.x);
                    minY = Math.min(minY, g.y);
                    maxX = Math.max(maxX, g.x + g.width);
                    maxY = Math.max(maxY, g.y + g.height);
                }
            });

            const padding = 20;
            const groupCount = groupService.getAllGroups().length;
            const parentGroup = groupService.createGroup({
                x: minX - padding,
                y: minY - padding,
                width: (maxX - minX) + padding * 2,
                height: (maxY - minY) + padding * 2,
                name: `Parent Group ${groupCount + 1}`
            });

            // Set parentId for selected groups
            groupIds.forEach((id: string) => groupService.setParentGroup(id, parentGroup.id));
        };

        const handleLayerGroupDroppedToGroup = (e: CustomEvent) => {
            const { childGroupId, parentGroupId } = e.detail;
            if (!childGroupId || !parentGroupId) return;

            groupService.setParentGroup(childGroupId, parentGroupId);
        };

        const handleLayerGroupDroppedToCanvas = (e: CustomEvent) => {
            const { groupId } = e.detail;
            if (!groupId) return;

            groupService.setParentGroup(groupId, undefined);
        };

        // REMOVED: Duplicate handler (already in useLogicGraphHandlers.ts)
        // This was causing nodes to be added to groups TWICE
        const handleLayerNodeDroppedToGroup = (e: CustomEvent) => {
            // NO-OP: Handler removed - already handled in useLogicGraphHandlers.ts
        };

        const handleLayerRenameGroup = (e: CustomEvent) => {
            const { groupId } = e.detail;
            const group = groupService.getGroup(groupId);
            if (!group) return;

            const newName = prompt('Group Name:', group.name);
            if (newName && newName !== group.name) {
                groupService.updateGroup(groupId, { name: newName });

                // Update LayersPanel
                window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                    detail: { groups: groupService.getAllGroups(), nodes }
                }));

                // BUG 3 FIX: Fire lock event if name contains "lock" to sync LayersPanel
                if (newName.toLowerCase().includes('lock')) {
                    window.dispatchEvent(new CustomEvent('logicgraph:group-locked', { detail: { groupId } }));
                }

                setLayoutRevision(prev => prev + 1);
            }
        };

        const handleNodeVisibilityChanged = (e: CustomEvent) => {
            // BUG 3 FIX: Re-render when node visibility changes from LayersPanel
            forceUpdate();
        };

        // LAYER PANEL DELETE: Permanently delete node from Graph
        const handleLayerDeleteNode = (e: CustomEvent) => {
            const { nodeId, layerItemId } = e.detail;
            if (!nodeId) return;

            // Remove node from Graph (this also removes connections)
            graphRef.current.removeNode(nodeId);

            // GHOST-NODE FIX: Update AssetManager localStorage to persist deletion across reloads
            try {
                const assetManager = AssetManagerService.getInstance();
                const loadedAssets = assetManager.getLoadedAssets();

                if (loadedAssets.length > 0) {
                    // Single Asset Mode: Update the currently loaded asset
                    const currentAsset = loadedAssets[0];
                    const updatedManifest = {
                        ...currentAsset,
                        defaultTemplate: {
                            ...currentAsset.defaultTemplate,
                            logicGraph: graphRef.current.serialize()
                        }
                    };

                    // Force-update the asset in memory and localStorage
                    assetManager['loadedAssets'].set(currentAsset.id, updatedManifest);
                    assetManager['saveLoadedAssetsToStorage']();

                    if (DEBUG()) {
                        console.log(`[useLogicGraphEvents] ✅ Updated AssetManager manifest after node deletion: ${nodeId}`);
                    }
                }
            } catch (error) {
                console.error('[useLogicGraphEvents] Failed to update AssetManager after node deletion:', error);
            }

            // Update counters
            setConnectionCountRef.current(graphRef.current.connections.size);

            // Notify other components
            const eventBus = (window as any).GameForge?.eventBus;
            if (eventBus) {
                eventBus.publish('logicgraph:nodes-updated', { nodeCount: graphRef.current.nodes.size });
            }

            console.log(`[useLogicGraphEvents] ✓ Permanently deleted node from Graph: ${nodeId}`);
            forceUpdateRef.current();
            setLayoutRevision(prev => prev + 1);
        };

        // REMOVED (2025-11-27): layer:node-selected and layer:group-selected - handled by LogicGraphSelectionService
        window.addEventListener('layer:group-items' as any, handleLayerGroupItems);
        window.addEventListener('layer:group-groups' as any, handleLayerGroupGroups);
        window.addEventListener('layer:node-dropped-to-group' as any, handleLayerNodeDroppedToGroup);
        window.addEventListener('layer:group-dropped-to-group' as any, handleLayerGroupDroppedToGroup);
        window.addEventListener('layer:group-dropped-to-canvas' as any, handleLayerGroupDroppedToCanvas);
        window.addEventListener('layer:rename-group' as any, handleLayerRenameGroup);
        window.addEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);
        window.addEventListener('layer:delete-node' as any, handleLayerDeleteNode);

        return () => {
            EventBus.getInstance().unsubscribe('navigate:node', handleNavigateNode);
            window.removeEventListener('logicgraph:delete-group' as any, handleDelete);
            window.removeEventListener('logicgraph:show-group' as any, handleShow);
            window.removeEventListener('logicgraph:hide-group' as any, handleHide);
            window.removeEventListener('logicgraph:open-canvas-menu' as any, handleOpenCanvasMenu);
            // REMOVED (2025-11-27): layer:node-selected and layer:group-selected - handled by LogicGraphSelectionService
            window.removeEventListener('layer:group-items' as any, handleLayerGroupItems);
            window.removeEventListener('layer:group-groups' as any, handleLayerGroupGroups);
            window.removeEventListener('layer:node-dropped-to-group' as any, handleLayerNodeDroppedToGroup);
            window.removeEventListener('layer:group-dropped-to-group' as any, handleLayerGroupDroppedToGroup);
            window.removeEventListener('layer:group-dropped-to-canvas' as any, handleLayerGroupDroppedToCanvas);
            window.removeEventListener('layer:rename-group' as any, handleLayerRenameGroup);
            window.removeEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);
            window.removeEventListener('layer:delete-node' as any, handleLayerDeleteNode);
        };
    }, [groupService, nodes, selectionService, setCanvasMenu, forceUpdate, getNodeBounds, setLayoutRevision]);

    return {
        handleMouseMove,
        handleMouseUp,
        handleCanvasMouseDown,
        handleCanvasClick,
        handleCanvasContextMenu
        // handleStartConnectionDrag removed - now inline in useEffect (Bug #2 fix)
    };
}
