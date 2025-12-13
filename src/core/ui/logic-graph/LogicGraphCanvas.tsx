import React from 'react';
import { useLogicGraph } from './context/LogicGraphContext';
import { LogicGraphConnectionDragService } from '../../services/logicgraph/LogicGraphConnectionDragService';
import { LogicGraphConnectionService } from '../../services/logicgraph/LogicGraphConnectionService';
import { LogicGraphSelectionService } from '../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphZoomService } from '../../services/logicgraph/LogicGraphZoomService';
import { NodeCreationService } from '../../services/logicgraph/NodeCreationService';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
// TempConnectionLine removed - rendered in LogicGraphPanel instead (Bug #2 Fix)

// ============================================================
// MODULE-LEVEL: DataflowServiceRegistry Callback
// Wird beim Import ausgeführt, NICHT in useEffect (das wäre zu spät)!
// ============================================================
DataflowServiceRegistry.registerTriggerCallback('lg-canvas', () => {
    console.log('[LogicGraphCanvas] 🎯 MODULE-LEVEL TRIGGERED');
});

export interface BoxSelectState {
    active: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
}

/**
 * LogicGraphCanvas - Phase 6: NO PROPS, uses Context API
 * Extracted wrapper for Logic Graph main SVG canvas including grid pattern and box-select rectangle.
 * Responsibilities kept minimal: structural SVG, grid, selection box. All node/group/connection rendering comes from children.
 */
export const LogicGraphCanvas: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // PHASE 6: Get all state from Context instead of props
    const {
        graph,
        nodes,
        svgRef,
        boxSelectState,
        setBoxSelectState,
        setNodeCount,
        setConnectionCount,
        setCanvasMenu,
        skipNextCanvasClickClearRef,
        setLayoutRevision,
        forceUpdate,
        setConnectionDragState // BUG FIX Bug #2: Need for handleMouseMove connection drag
    } = useLogicGraph();

    // Services (Singleton Instances)
    const connectionDragService = React.useMemo(() => LogicGraphConnectionDragService.getInstance(), []);
    const selectionService = React.useMemo(() => LogicGraphSelectionService.getInstance(), []);
    const zoomService = React.useMemo(() => LogicGraphZoomService.getInstance(), []);
    // Local render tick to force re-render for non-reactive service updates (viewBox/group collapse)
    const [renderTick, setRenderTick] = React.useState(0);

    // Dataflow Debug: Registration moved to module-level for AUTO-QA compatibility

    // Import for handlers
    const createNode = (window as any).GameForge?.createNode || (() => null);

    // ===== EVENT HANDLERS (Phase 6: Moved from LogicGraphPanel) =====

    const handleDragOver = React.useCallback((e: React.DragEvent<SVGSVGElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
    }, []);

    const handleDrop = React.useCallback((e: React.DragEvent<SVGSVGElement>) => {
        e.preventDefault();

        // Check for layer:node drag from LayersPanel FIRST
        const layerNodeId = e.dataTransfer.getData('layer:node');
        if (layerNodeId && svgRef.current) {
            return; // Don't create new node
        }

        // Try custom MIME type first, fallback to text/plain
        const data = e.dataTransfer.getData('application/x-gameforge-nodetype') || e.dataTransfer.getData('text/plain');
        if (!data || !svgRef.current) return;

        // Convert mouse coordinates to SVG coordinates
        const svgPoint = svgRef.current.createSVGPoint();
        svgPoint.x = e.clientX;
        svgPoint.y = e.clientY;
        const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());

        const eventBus = (window as any).GameForge?.eventBus;

        // PHASE LG-ARCH-4: Use NodeCreationService for 2-Layer Integration
        const nodeCreationService = NodeCreationService.getInstance();

        if (data.startsWith('task:')) {
            const result = nodeCreationService.createNode({
                nodeType: 'TaskNode',
                x: transformedPoint.x,
                y: transformedPoint.y
            });
            if (result.success) {
                setNodeCount(graph.nodes.size);
                // CRITICAL: Trigger Context re-render (fixes render-on-click bug)
                if (eventBus) {
                    eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                }
            }
        } else {
            const result = nodeCreationService.createNode({
                nodeType: data,
                x: transformedPoint.x,
                y: transformedPoint.y
            });
            if (result.success) {
                setNodeCount(graph.nodes.size);
                // CRITICAL: Trigger Context re-render via EventBus (fixes render-on-click bug)
                if (eventBus) {
                    eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                }
            }
        }
    }, [graph, svgRef, setNodeCount, createNode]);

    // ===== ZOOM HANDLER (Phase 7.1 - BUG-003 FIX) =====
    // Note: preventDefault removed - we use passive: false listener in useEffect instead
    const handleWheel = React.useCallback((e: WheelEvent) => {
        e.preventDefault(); // Now works because listener is non-passive

        if (!svgRef.current) return;

        // Convert mouse position to SVG coordinates
        const svgPoint = svgRef.current.createSVGPoint();
        svgPoint.x = e.clientX;
        svgPoint.y = e.clientY;
        const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());

        // Calculate zoom delta (negative deltaY = zoom in)
        const zoomDelta = -Math.sign(e.deltaY) * zoomService.getConfig().wheelZoomFactor;

        // Zoom towards mouse position
        zoomService.zoomToPoint(transformedPoint.x, transformedPoint.y, zoomDelta);

        // Force re-render to apply viewBox changes
        // Trigger both global and local re-render (some consumers rely on provider, canvas needs its own tick)
        forceUpdate();
        setRenderTick(t => t + 1);
    }, [svgRef, zoomService, forceUpdate]);

    // Register wheel listener with passive: false to enable preventDefault
    React.useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;

        svg.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            svg.removeEventListener('wheel', handleWheel);
        };
    }, [handleWheel, svgRef]);

    // ===== PAN HANDLER (Phase 7.1 - BUG-004 FIX) =====
    const [isPanning, setIsPanning] = React.useState(false);
    const [panStart, setPanStart] = React.useState({ x: 0, y: 0 });
    const [spaceKeyPressed, setSpaceKeyPressed] = React.useState(false);

    const handlePanStart = React.useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        // Pan with Middle Mouse Button OR Space+Left Mouse Button
        if (e.button === 1 || (e.button === 0 && spaceKeyPressed)) {
            e.preventDefault();
            setIsPanning(true);
            setPanStart({ x: e.clientX, y: e.clientY });
            zoomService.startPan(e.clientX, e.clientY);
        }
    }, [spaceKeyPressed, zoomService]);

    const handlePanMove = React.useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        if (!isPanning) return;

        zoomService.updatePan(e.clientX, e.clientY);
        forceUpdate();
        setRenderTick(t => t + 1);
    }, [isPanning, zoomService, forceUpdate]);

    const handlePanEnd = React.useCallback(() => {
        if (!isPanning) return;

        setIsPanning(false);
        zoomService.endPan();
        // BUGFIX: Prevent the subsequent click event from clearing selection after pan
        skipNextCanvasClickClearRef.current = true;
    }, [isPanning, zoomService, skipNextCanvasClickClearRef]);

    // Space key tracking for Pan
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space' && !e.repeat) {
                e.preventDefault();
                setSpaceKeyPressed(true);
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                setSpaceKeyPressed(false);
                // End pan if active
                if (isPanning) {
                    setIsPanning(false);
                    zoomService.endPan();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [isPanning, zoomService]);

    // Pointer-based replacement for unreliable mouse events
    const handlePointerMove = React.useCallback((e: React.PointerEvent<SVGSVGElement>) => {
        // Pan Update (highest priority - overrides other interactions)
        if (isPanning) {
            handlePanMove(e as any);
            return; // Don't process other mouse moves while panning
        }

        // Box Select Update
        if (boxSelectState.active && svgRef.current) {
            const svgPoint = svgRef.current.createSVGPoint();
            svgPoint.x = e.clientX;
            svgPoint.y = e.clientY;
            const transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
            setBoxSelectState(prev => ({ ...prev, currentX: transformedPoint.x, currentY: transformedPoint.y }));
        }

        // Connection Drag Update (DragService)
        // Use e.buttons to ensure left button still pressed during drag
        if (svgRef.current && (e.buttons & 1) === 1) {
            const p = svgRef.current.createSVGPoint();
            p.x = e.clientX;
            p.y = e.clientY;
            const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
            connectionDragService.updateConnectionDrag(tp.x, tp.y, nodes as any[]);

            // BUG FIX Bug #2: Update connectionDragState to trigger TempConnectionLine re-render
            const connState = connectionDragService.getConnectionDragState();
            if (connState.isDragging) {
                setConnectionDragState({ ...connState }); // Clone to trigger React re-render
            }
        }
    }, [boxSelectState.active, nodes, connectionDragService, svgRef, setBoxSelectState, setConnectionDragState, isPanning, handlePanMove]);

    const handlePointerUp = React.useCallback((e?: React.PointerEvent<SVGSVGElement>) => {
        // Pan End
        if (isPanning) {
            handlePanEnd();
            if (e) {
                try { (e.currentTarget as any).releasePointerCapture(e.pointerId); } catch { }
            }
            return;
        }

        // Box Select End - select all nodes in rectangle
        if (boxSelectState.active) {
            const minX = Math.min(boxSelectState.startX, boxSelectState.currentX);
            const maxX = Math.max(boxSelectState.startX, boxSelectState.currentX);
            const minY = Math.min(boxSelectState.startY, boxSelectState.currentY);
            const maxY = Math.max(boxSelectState.startY, boxSelectState.currentY);

            // Only select if box has minimum size (prevent accidental clicks)
            const boxWidth = Math.abs(boxSelectState.currentX - boxSelectState.startX);
            const boxHeight = Math.abs(boxSelectState.currentY - boxSelectState.startY);

            if (boxWidth > 5 || boxHeight > 5) {
                const selectedNodeIds = new Set<string>();
                const selectedGroupIds = new Set<string>();

                // FIX BUG-LG-018: Get all groups from GroupService to check membership
                const groupService = LogicGraphGroupService.getInstance();
                const allGroups = groupService.getAllGroups() || [];

                // Build lookup: nodeId → groupId (to exclude nodes in groups)
                const nodeToGroupMap = new Map<string, string>();
                allGroups.forEach((group: any) => {
                    if (group.nodeIds && Array.isArray(group.nodeIds)) {
                        group.nodeIds.forEach((nodeId: string) => {
                            nodeToGroupMap.set(nodeId, group.id);
                        });
                    }
                });

                // Check Nodes (exclude nodes that belong to groups)
                nodes.forEach(node => {
                    // SKIP nodes that are in a group (user requirement)
                    if (nodeToGroupMap.has(node.id)) {
                        return;
                    }

                    // Check if node BOUNDS overlap with box (not just center!)
                    const nodeLeft = node.x;
                    const nodeRight = node.x + 200; // NODE_WIDTH
                    const nodeTop = node.y;
                    const nodeBottom = node.y + 80; // Approximate node height

                    // Node is selected if ANY part overlaps with box
                    const overlaps = !(nodeRight < minX || nodeLeft > maxX ||
                        nodeBottom < minY || nodeTop > maxY);

                    if (overlaps) {
                        selectedNodeIds.add(node.id);
                    }
                });

                // FIX BUG-LG-018: Check Groups (collapsed OR expanded Bounds)
                allGroups.forEach((group: any) => {
                    const groupLeft = group.x;
                    const groupRight = group.x + group.width;
                    const groupTop = group.y;
                    const groupBottom = group.y + group.height;
                    const overlaps = !(groupRight < minX || groupLeft > maxX ||
                        groupBottom < minY || groupTop > maxY);
                    if (overlaps) {
                        selectedGroupIds.add(group.id);
                    }
                });

                // AUTO-QA: Log selection for validation
                console.log('[AUTO-QA] [BUG-LG-018] Box-Select:', {
                    boxBounds: { minX, maxX, minY, maxY },
                    selectedNodes: Array.from(selectedNodeIds),
                    selectedGroups: Array.from(selectedGroupIds),
                    excludedNodesInGroups: nodeToGroupMap.size
                });

                // Box Select: single batched selection via service
                selectionService.selectInRectangle(
                    Array.from(selectedNodeIds),
                    Array.from(selectedGroupIds),
                    true
                );
                // Prevent the subsequent click event from clearing the just-made selection
                skipNextCanvasClickClearRef.current = true;
            }

            setBoxSelectState({ active: false, startX: 0, startY: 0, currentX: 0, currentY: 0 });
            return;
        }

        // End connection drag via service (only if drag is active)
        const connState = connectionDragService.getConnectionDragState();
        if (connState.isDragging) {
            // FIX (Bug #4): Restore Connection Creation Logic (previously lost in Context rewrite)
            if (connState.hoveredNodeId && connState.hoveredPortId && connState.isValidConnection) {
                if (connState.fromNodeId && connState.fromPortId) {
                    const connService = LogicGraphConnectionService.getInstance();
                    const result = connState.isOutput ?
                        connService.createConnection(connState.fromNodeId, connState.fromPortId, connState.hoveredNodeId!, connState.hoveredPortId!) :
                        connService.createConnection(connState.hoveredNodeId!, connState.hoveredPortId!, connState.fromNodeId, connState.fromPortId);

                    if (result.ok) {
                        setConnectionCount(graph.connections.size);
                    }
                }
            }

            const created = connectionDragService.endConnectionDrag();
            if (created) {
                setConnectionCount(graph.connections.size);
            }
            // BUG FIX: Reset connectionDragState to trigger TempConnectionLine unmount
            const newState = connectionDragService.getConnectionDragState();
            setConnectionDragState({ ...newState }); // Clone to trigger re-render
        }
    }, [boxSelectState, nodes, selectionService, connectionDragService, graph, setBoxSelectState, setConnectionCount, setConnectionDragState, skipNextCanvasClickClearRef, isPanning, handlePanEnd]);

    const handlePointerDown = React.useCallback((e: React.PointerEvent<SVGSVGElement>) => {
        const target = e.target as SVGElement;
        const tag = target.tagName.toLowerCase();

        // Normalize: prevent middle-click auto-scroll & space+drag stray selection
        if (e.button === 1) {
            e.preventDefault();
            e.stopPropagation();
        }
        // Pan Start (Middle Mouse OR Space+Left Mouse) - HIGHEST PRIORITY
        if (e.button === 1 || (e.button === 0 && spaceKeyPressed)) {
            (e.currentTarget as any).setPointerCapture(e.pointerId);
            handlePanStart(e as any);
            return;
        }

        // Ignore clicks on interactive child elements (nodes, groups) for box select
        const isCanvasBg = tag === 'svg' || (tag === 'rect' && target.getAttribute('fill') === 'url(#grid)');
        if (e.button === 0 && isCanvasBg && svgRef.current) {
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
            (e.currentTarget as any).setPointerCapture(e.pointerId);
        }
    }, [svgRef, setBoxSelectState, spaceKeyPressed, handlePanStart]);

    const onCanvasClick = React.useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        const target = e.target as SVGElement;
        if (target.tagName === 'svg' || (target.tagName === 'rect' && target.getAttribute('fill') === 'url(#grid)')) {
            if (skipNextCanvasClickClearRef.current) {
                skipNextCanvasClickClearRef.current = false;
                return;
            }
            // Clear selection + close canvas menu
            selectionService.clearSelection();
            setCanvasMenu({ open: false, x: 0, y: 0 });
        }
    }, [skipNextCanvasClickClearRef, selectionService, setCanvasMenu]);

    const onContextMenu = React.useCallback((e: React.MouseEvent<SVGSVGElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (!svgRef.current) return;
        const p = svgRef.current.createSVGPoint();
        p.x = e.clientX;
        p.y = e.clientY;
        const tp = p.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
        setCanvasMenu({ open: true, x: tp.x, y: tp.y });
    }, [svgRef, setCanvasMenu]);

    // Container ref for drag events (SVG doesn't bubble drag events properly)
    const containerRef = React.useRef<HTMLDivElement>(null);

    // ViewBox from ZoomService (not hardcoded!)
    const viewBox = zoomService.getViewBoxString();
    // Re-evaluated on every render (renderTick changes trigger render)

    // Subscribe to service events that should trigger canvas re-render even without other state changes
    React.useEffect(() => {
        const eventBus = (window as any).GameForge?.eventBus;
        if (!eventBus) return;
        const unsubView = eventBus.subscribe('viewbox:changed', () => setRenderTick(t => t + 1));
        const unsubGroups = eventBus.subscribe('logicgraph:groups-updated', () => setRenderTick(t => t + 1));
        const unsubGroupCollapsed = eventBus.subscribe('logicgraph:group-collapsed', () => setRenderTick(t => t + 1));
        const unsubGroupLocked = eventBus.subscribe('logicgraph:group-locked', () => setRenderTick(t => t + 1));
        const unsubSelection = eventBus.subscribe('canvas:selection-changed', () => setRenderTick(t => t + 1));
        return () => {
            if (unsubView) unsubView();
            if (unsubGroups) unsubGroups();
            if (unsubGroupLocked) unsubGroupLocked();
            if (unsubGroupCollapsed) unsubGroupCollapsed();
            if (unsubSelection) unsubSelection();
        };
    }, []);

    // AUTO-QA: BUG-LG-018 Box-Select Groups Validation
    React.useEffect(() => {
        const timer = setTimeout(() => {
            const groupService = (window as any).GameForge?.groupService;
            if (!groupService) {
                console.log('[AUTO-QA] [BUG-LG-018] ⚠️ GroupService not available');
                return;
            }

            const groups = groupService.getAllGroups();
            const nodeToGroupMap = new Map<string, string>();
            groups.forEach((group: any) => {
                if (group.nodeIds && Array.isArray(group.nodeIds)) {
                    group.nodeIds.forEach((nodeId: string) => {
                        nodeToGroupMap.set(nodeId, group.id);
                    });
                }
            });

            // BUG-LG-018 Test Instructions deaktiviert - Feature vollständig getestet
        }, 5000);

        return () => clearTimeout(timer);
    }, []); // Run once on mount

    // Styles updated: neutral gray background, dynamic cursor during pan
    const styles = {
        canvasContainer: {
            flex: 1,
            overflow: 'hidden',
            position: 'relative' as const,
            background: '#242424' // Fix: remove bluish tint, consistent editor gray
        },
        svgCanvas: {
            width: '100%',
            height: '100%',
            cursor: isPanning ? 'grabbing' : (spaceKeyPressed ? 'grab' : 'default')
        }
    };
    const renderBoxSelect = () => {
        if (!boxSelectState.active) return null;
        const x = Math.min(boxSelectState.startX, boxSelectState.currentX);
        const y = Math.min(boxSelectState.startY, boxSelectState.currentY);
        const width = Math.abs(boxSelectState.currentX - boxSelectState.startX);
        const height = Math.abs(boxSelectState.currentY - boxSelectState.startY);
        return (
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                fill="rgba(100, 150, 255, 0.1)"
                stroke="rgba(100, 150, 255, 0.5)"
                strokeWidth={2}
                strokeDasharray="5,5"
                pointerEvents="none"
            />
        );
    };

    return (
        <div
            ref={containerRef}
            style={styles.canvasContainer}
            data-logic-graph-canvas-wrapper
            onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={(e) => {
                e.preventDefault();
                handleDrop(e as any);
            }}
        >
            <svg
                ref={svgRef}
                width="100%"
                height="100%"
                viewBox={viewBox}
                style={styles.svgCanvas}
                data-logic-graph-canvas
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerDown={handlePointerDown}
                onPointerLeave={handlePointerUp}
                onClick={onCanvasClick}
                onContextMenu={onContextMenu}
            >
                <defs>
                    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#333" strokeWidth="1" />
                    </pattern>
                </defs>
                {/* Infinite grid: render very large rect to avoid edge cutoff when panning/zooming */}
                <rect x={-5000} y={-5000} width={10000} height={10000} fill="url(#grid)" />
                {children}
                {renderBoxSelect()}

                {/* TempConnectionLine removed - rendered in LogicGraphPanel instead to avoid duplicate rendering (Bug #2 Fix) */}
            </svg>
        </div>
    );
};

export default LogicGraphCanvas;
