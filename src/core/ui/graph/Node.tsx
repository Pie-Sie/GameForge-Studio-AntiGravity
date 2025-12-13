import React, { useState, useRef, useEffect, useCallback } from 'react';
import { NodeBase } from '../../graph/NodeBase';
import { INodeInput, INodeOutput } from '../../graph/types';
import { LogicGraphConnectionService } from '../../services/logicgraph/LogicGraphConnectionService';
import { LogicGraphSelectionService } from '../../services/logicgraph/LogicGraphSelectionService';

/**
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_NODE_DRAG__?: boolean;
        __TRIGGER_NODE_DRAG__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_NODE_DRAG__ ?? false;
const TRIGGER = () => window.__TRIGGER_NODE_DRAG__ ?? false;

interface NodeProps {
    node: NodeBase;
    graph?: any; // Optional graph reference for disconnect feature
    selected?: boolean;
    onSelect?: (nodeId: string, e?: React.MouseEvent) => void;
    onDelete?: (nodeId: string) => void;
}

const PORT_RADIUS = 8;
const PORT_MARGIN_Y = 20;
const HEADER_HEIGHT = 30;

const Node: React.FC<NodeProps> = ({ node, graph, selected = false, onSelect, onDelete }) => {
    // FIX: Explicitly cast array from map iterator to resolve potential 'unknown[]' type inference issue.
    const inputsArray: INodeInput[] = Array.from(node.inputs.values());
    const outputsArray: INodeOutput[] = Array.from(node.outputs.values());

    const [contextMenuVisible, setContextMenuVisible] = useState(false);
    const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });
    const [showCopiedToast, setShowCopiedToast] = useState(false);

    // Node dragging state
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    // BUG FIX (Bug #2): Refs for port circles (native event listeners required on SVG)
    const inputPortRefs = useRef<(SVGCircleElement | null)[]>([]);
    const outputPortRefs = useRef<(SVGCircleElement | null)[]>([]);

    // FIX (2025-12-10): Ref to root <g> element for imperative SVG transform updates during drag
    // Needed because React re-renders are too slow for smooth visual feedback
    const rootGroupRef = useRef<SVGGElement>(null);

    // Register this node's ref in global registry for multi-node drag updates
    // Use callback ref to ensure registration happens immediately when DOM element is created
    const handleGroupRef = useCallback((el: SVGGElement | null) => {
        rootGroupRef.current = el;
        if (el) {
            if (!window.GameForge) window.GameForge = {};
            if (!window.GameForge.nodeRefs) window.GameForge.nodeRefs = {};
            window.GameForge.nodeRefs[node.id] = el;
            if (DEBUG()) console.log(`[Node] Registered ref for node ${node.id}`);
        } else {
            delete window.GameForge?.nodeRefs?.[node.id];
            if (DEBUG()) console.log(`[Node] Unregistered ref for node ${node.id}`);
        }
    }, [node.id]);

    const nodeHeight = HEADER_HEIGHT + Math.max(inputsArray.length, outputsArray.length) * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
    const nodeWidth = 200;

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Forward to canvas context menu so RMB works uniformly on nodes and empty canvas
        const svg = (e.target as SVGElement).ownerSVGElement;
        if (svg) {
            const p = svg.createSVGPoint();
            p.x = e.clientX; p.y = e.clientY;
            const tp = p.matrixTransform(svg.getScreenCTM()?.inverse());
            window.dispatchEvent(new CustomEvent('logicgraph:open-canvas-menu', { detail: { x: tp.x, y: tp.y } }));
            return;
        }
        // Fallback: open node-specific menu if SVG not available
        setContextMenuPos({ x: e.clientX, y: e.clientY });
        setContextMenuVisible(true);
    };

    const handleCopyId = () => {
        navigator.clipboard.writeText(node.id);
        setContextMenuVisible(false);
        setShowCopiedToast(true);
        setTimeout(() => setShowCopiedToast(false), 2000);
    };

    const handleCloseContextMenu = () => {
        setContextMenuVisible(false);
    };

    // Close context menu when clicking outside
    React.useEffect(() => {
        if (contextMenuVisible) {
            document.addEventListener('click', handleCloseContextMenu);
            return () => document.removeEventListener('click', handleCloseContextMenu);
        }
    }, [contextMenuVisible]);

    /**
     * Start dragging node (NEW ARCHITECTURE 2025-12-10)
     * 
     * NEW BEHAVIOR (TEMP SELECTION GROUP DELEGATION):
     * 1. If node is in a group (regular or temp selection group):
     *    - Delegate to GroupService.updateGroup() to move entire group
     *    - All nodes in group move synchronously by same delta
     * 2. If node is NOT in a group:
     *    - Single-node drag (existing logic)
     * 
     * This architecture fixes BUG-LG-012 where multi-select drag only moved clicked node.
     * Multi-select creates invisible temp group via SelectionService -> GroupService.createTempSelectionGroup()
     * Node drag automatically delegates to group drag, providing consistency.
     * 
     * **BUGFIX (2025-11-22):** Check if node is in locked group BEFORE allowing drag
     * **BUGFIX (2025-12-10):** Implement group delegation instead of broken event system
     */
    const handleNodeMouseDown = (e: React.MouseEvent) => {
        // Only drag on header, not on ports
        if ((e.target as SVGElement).tagName === 'circle') return;

        e.stopPropagation();

        // FIX (2025-12-10): Set a flag to prevent click handlers from clearing selection after drag
        const wasDragging = isDragging;

        // Always trigger selection logic (LogicGraphPanel handles multi-select properly)
        if (onSelect) {
            onSelect(node.id, e);
        }

        // Get services
        const groupService = (window as any).GameForge?.groupService;
        if (!groupService) {
            console.warn('[Node] GroupService not available, skipping drag');
            return;
        }

        // Check if node is in a locked group (BLOCKING)
        const allGroups = groupService.getAllGroups();
        const lockedGroup = allGroups.find((g: any) =>
            g.locked && g.nodeIds && g.nodeIds.includes(node.id)
        );
        if (lockedGroup) {
            console.log(`[Node] Drag prevented: Node ${node.id} is in locked group ${lockedGroup.id}`);
            return; // Abort drag start if node is in locked group
        }

        // Get node's parent group (regular or temp selection group)
        const parentGroup = groupService.getGroupForNode(node.id);

        // BUGFIX (2025-12-10): Disable group delegation for temp selection group
        // Reason: Temp group drag causes visual glitches and inconsistent state
        // Fallback to single-node drag (LogicGraphPanel handles multi-select drag via selection)
        const isTempGroup = parentGroup && parentGroup.id === '__temp_selection_group__';

        // BUGFIX BUG-007 (2025-12-12): Only delegate if group ITSELF is selected (or is temp group)
        // If unselected, this allows arranging nodes WITHIN the group frame!
        const selectionService = LogicGraphSelectionService.getInstance();
        const isGroupSelected = parentGroup && selectionService.getSelectedGroups().has(parentGroup.id);

        if (parentGroup && (isTempGroup || isGroupSelected)) {
            // ===== GROUP DELEGATION PATH =====
            // Node is in a regular group
            // Delegate to GroupService for synchronized multi-node movement
            if (DEBUG()) console.log(`[Node] Node ${node.id} is in group ${parentGroup.id}, delegating drag to GroupService`);

            setIsDragging(true);

            // Calculate offset from node position to mouse position
            const svg = (e.target as SVGElement).ownerSVGElement;
            if (!svg) {
                setIsDragging(false);
                return;
            }

            const svgPoint = svg.createSVGPoint();
            svgPoint.x = e.clientX;
            svgPoint.y = e.clientY;
            const transformedPoint = svgPoint.matrixTransform(svg.getScreenCTM()?.inverse());

            // For group drag, we track the group's initial position (bounds)
            // Then move all nodes in group by the same delta
            const groupInitialX = parentGroup.x || 0;
            const groupInitialY = parentGroup.y || 0;

            const offset = {
                x: transformedPoint.x - groupInitialX,
                y: transformedPoint.y - groupInitialY
            };

            let lastX = groupInitialX;
            let lastY = groupInitialY;
            let rafId: number | null = null;
            let pendingUpdate = false;

            const handleMouseMove = (moveEvent: MouseEvent) => {
                moveEvent.preventDefault();

                if (pendingUpdate) return; // Skip if RAF already scheduled
                pendingUpdate = true;

                rafId = requestAnimationFrame(() => {
                    const svgElement = document.querySelector('svg');
                    if (!svgElement) {
                        pendingUpdate = false;
                        return;
                    }

                    const point = svgElement.createSVGPoint();
                    point.x = moveEvent.clientX;
                    point.y = moveEvent.clientY;
                    const transformed = point.matrixTransform(svgElement.getScreenCTM()?.inverse());

                    const newX = transformed.x - offset.x;
                    const newY = transformed.y - offset.y;

                    const deltaX = newX - lastX;
                    const deltaY = newY - lastY;

                    if (deltaX === 0 && deltaY === 0) {
                        pendingUpdate = false;
                        return;
                    }

                    // Update all nodes in the group by the same delta
                    if (parentGroup.nodeIds) {
                        for (const nodeIdInGroup of parentGroup.nodeIds) {
                            const nodeInGroup = graph?.nodes.get(nodeIdInGroup);
                            if (nodeInGroup) {
                                nodeInGroup.x += deltaX;
                                nodeInGroup.y += deltaY;

                                // FIX (2025-12-10): Update style.transform imperatively for ALL nodes in group
                                // Use global nodeRefs Map for reliable access to all node SVG elements
                                const nodeRef = (window as any).GameForge?.nodeRefs?.[nodeIdInGroup];
                                if (nodeRef) {
                                    nodeRef.style.transform = `translate(${nodeInGroup.x}px, ${nodeInGroup.y}px)`;
                                }
                            }
                        }
                    }

                    // Update group bounds
                    parentGroup.x = newX;
                    parentGroup.y = newY;

                    lastX = newX;
                    lastY = newY;
                    pendingUpdate = false;

                    // Dispatch event for final React re-render sync on mouseUp
                    window.dispatchEvent(new CustomEvent('logicgraph:nodes-updated'));

                    if (DEBUG()) console.log(`[Node] Group drag: ${parentGroup.id} moved by (${deltaX.toFixed(2)}, ${deltaY.toFixed(2)})`);
                });
            };

            const handleMouseUp = () => {
                setIsDragging(false);

                // Cancel pending RAF if any
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }

                // Optionally: Update group frame bounds for temp selection groups
                if (parentGroup.id === '__temp_selection_group__' && graph) {
                    // Recalculate bounds after drag
                    const nodeIds = parentGroup.nodeIds || [];
                    if (nodeIds.length > 0) {
                        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                        for (const nid of nodeIds) {
                            const n = graph.nodes.get(nid);
                            if (n) {
                                minX = Math.min(minX, n.x);
                                minY = Math.min(minY, n.y);
                                maxX = Math.max(maxX, n.x + 200); // 200 = default node width
                                maxY = Math.max(maxY, n.y + (30 + Math.random() * 100)); // rough estimate
                            }
                        }
                        if (minX !== Infinity) {
                            parentGroup.x = minX;
                            parentGroup.y = minY;
                            parentGroup.width = maxX - minX;
                            parentGroup.height = maxY - minY;
                        }
                    }
                }

                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);

                // BUGFIX BUG-008: Notify system that drag ended (triggers GroupBounds update)
                window.dispatchEvent(new CustomEvent('logicgraph:nodedragend', { detail: { nodeId: node.id } }));
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);

        } else {
            // ===== SINGLE NODE DRAG PATH =====
            // Node is NOT in a group, use single-node drag
            if (DEBUG()) console.log(`[Node] Node ${node.id} is not in a group, using single-node drag`);

            setIsDragging(true);

            const svg = (e.target as SVGElement).ownerSVGElement;
            if (!svg) {
                setIsDragging(false);
                return;
            }

            const svgPoint = svg.createSVGPoint();
            svgPoint.x = e.clientX;
            svgPoint.y = e.clientY;
            const transformedPoint = svgPoint.matrixTransform(svg.getScreenCTM()?.inverse());

            const offset = {
                x: transformedPoint.x - node.x,
                y: transformedPoint.y - node.y
            };
            setDragOffset(offset);

            let lastX = node.x;
            let lastY = node.y;
            let rafId: number | null = null;
            let pendingUpdate = false;

            const handleMouseMove = (moveEvent: MouseEvent) => {
                moveEvent.preventDefault();

                if (pendingUpdate) return; // Skip if RAF already scheduled
                pendingUpdate = true;

                rafId = requestAnimationFrame(() => {
                    const svgElement = document.querySelector('svg');
                    if (!svgElement) {
                        pendingUpdate = false;
                        return;
                    }

                    const point = svgElement.createSVGPoint();
                    point.x = moveEvent.clientX;
                    point.y = moveEvent.clientY;
                    const transformed = point.matrixTransform(svgElement.getScreenCTM()?.inverse());

                    const newX = transformed.x - offset.x;
                    const newY = transformed.y - offset.y;

                    const deltaX = newX - lastX;
                    const deltaY = newY - lastY;

                    node.x = newX;
                    node.y = newY;

                    // FIX (2025-12-10): Update style.transform imperatively for smooth visual feedback
                    // SVG style.transform is updated directly without waiting for React re-render
                    if (rootGroupRef.current) {
                        rootGroupRef.current.style.transform = `translate(${newX}px, ${newY}px)`;
                    }

                    // BUGFIX (2025-12-10): Multi-Select Drag Support
                    // If this node is part of a temp selection group, move all other nodes in the group
                    if (isTempGroup && parentGroup && parentGroup.nodeIds) {
                        parentGroup.nodeIds.forEach(nid => {
                            if (nid === node.id) return; // Skip current node (already moved)

                            const otherNode = graph?.nodes.get(nid);
                            if (otherNode) {
                                otherNode.x += deltaX;
                                otherNode.y += deltaY;

                                // Imperative update for other nodes
                                const nodeRef = (window as any).GameForge?.nodeRefs?.[nid];
                                if (nodeRef) {
                                    nodeRef.style.transform = `translate(${otherNode.x}px, ${otherNode.y}px)`;
                                }
                            }
                        });
                    }

                    lastX = newX;
                    lastY = newY;
                    pendingUpdate = false;

                    // Dispatch event for final React re-render sync on mouseUp
                    window.dispatchEvent(new CustomEvent('logicgraph:nodes-updated'));

                    if (DEBUG()) console.log(`[Node] Single-node drag: ${node.id} moved by (${deltaX.toFixed(2)}, ${deltaY.toFixed(2)})`);
                });
            };

            const handleMouseUp = () => {
                setIsDragging(false);

                // Cancel pending RAF if any
                if (rafId !== null) {
                    cancelAnimationFrame(rafId);
                    rafId = null;
                }

                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);

                // BUGFIX BUG-008: Notify system that drag ended (triggers GroupBounds update)
                window.dispatchEvent(new CustomEvent('logicgraph:nodedragend', { detail: { nodeId: node.id } }));
            };

            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
    };

    /**
     * BUG FIX (Bug #2): Native event listeners for port circles
     * React synthetic events (onMouseDown) DON'T WORK on SVG elements!
     * Same issue as Bug #1 (Node Drag & Drop from NodeLibrary)
     */
    useEffect(() => {
        const cleanupFunctions: (() => void)[] = [];

        // Input ports
        inputsArray.forEach((input, index) => {
            const circle = inputPortRefs.current[index];
            if (!circle) return;

            const portY = HEADER_HEIGHT + PORT_MARGIN_Y + index * (PORT_RADIUS * 2 + PORT_MARGIN_Y);

            const handleMouseDown = (e: MouseEvent) => {
                e.stopPropagation();
                e.preventDefault();

                // Check if this input port already has a connection
                let existingConnection: any = null;
                if (graph) {
                    for (const [connId, conn] of graph.connections) {
                        if (conn.toNodeId === node.id && conn.toPortId === input.id) {
                            existingConnection = conn;
                            break;
                        }
                    }
                }

                // Dispatch custom event for connection drag
                const event = new CustomEvent('logicgraph:startconnectiondrag', {
                    detail: {
                        nodeId: node.id,
                        portName: input.id,
                        portType: input.dataType,
                        isOutput: false,
                        x: node.x + 0,
                        y: node.y + portY,
                        existingConnectionId: existingConnection ? existingConnection.id : null,
                    }
                });
                window.dispatchEvent(event);
            };

            circle.addEventListener('mousedown', handleMouseDown);
            cleanupFunctions.push(() => circle.removeEventListener('mousedown', handleMouseDown));
        });

        // Output ports
        outputsArray.forEach((output, index) => {
            const circle = outputPortRefs.current[index];
            if (!circle) return;

            const portY = HEADER_HEIGHT + PORT_MARGIN_Y + index * (PORT_RADIUS * 2 + PORT_MARGIN_Y);

            const handleMouseDown = (e: MouseEvent) => {
                e.stopPropagation();
                e.preventDefault();

                // Dispatch custom event for connection drag
                const event = new CustomEvent('logicgraph:startconnectiondrag', {
                    detail: {
                        nodeId: node.id,
                        portName: output.id,
                        portType: output.dataType,
                        isOutput: true,
                        x: node.x + nodeWidth,
                        y: node.y + portY,
                    }
                });
                window.dispatchEvent(event);
            };

            circle.addEventListener('mousedown', handleMouseDown);
            cleanupFunctions.push(() => circle.removeEventListener('mousedown', handleMouseDown));
        });

        // Cleanup all listeners on unmount
        return () => {
            cleanupFunctions.forEach(cleanup => cleanup());
        };
    }, [inputsArray, outputsArray, node, graph, nodeWidth]);

    // Note: Node dragging now handled directly in handleNodeMouseDown (lines 103-151)
    // Previous useEffect with [isDragging] dependency removed to prevent race condition

    // BUG FIX (2025-12-11): Port Hover & Validation Logic
    // Required to enable connection creation in handleMouseUp (useLogicGraphEvents)
    const handlePortMouseEnter = useCallback((portId: string, isOutput: boolean) => {
        // Dynamic imports to avoid circular dependencies if any, or just standard usage since we are in a component
        const dragService = (window as any).GameForge?.connectionDragService;
        const connectionService = (window as any).GameForge?.activeGraph ?
            // @ts-ignore - Singleton access pattern might differ, relying on window global for consistency with existing code
            (window as any).GameForge.activeGraph['connectionService'] : null;

        // Fallback to direct Singleton usage if window globals are missing
        // We use the pattern seen in other files
        // const dragService = LogicGraphConnectionDragService.getInstance();
        // const connectionService = LogicGraphConnectionService.getInstance();

        // Quick check via window global which seems to be the "Architecture" way here for inter-module comms 
        // referencing `useEffect` in LogicGraphPanel.tsx (lines 420+)

        if (dragService) {
            const state = dragService.getConnectionDragState();
            if (state.isDragging) {
                // Determine source and target
                const fromNodeId = state.fromNodeId;
                const fromPortId = state.fromPortId;

                // Validate
                // Validate
                const connService = LogicGraphConnectionService.getInstance();

                // Helper to check validity
                let isValid = false;
                // Prevent self-connection and wrong port type
                // FIX (2025-12-11): Correct direction for validation (Output -> Input)
                // If Hovered(isOutput) is true, it is the SOURCE. Drag(Input) is TARGET.
                // If Hovered(isOutput) is false (Input), Drag(Output) is SOURCE.
                if (fromNodeId !== node.id && state.isOutput !== isOutput) {
                    const validation = isOutput ?
                        connService.canConnect(node.id, portId, fromNodeId!, fromPortId!) :
                        connService.canConnect(fromNodeId!, fromPortId!, node.id, portId);
                    isValid = validation.valid;
                }

                dragService.setHoveredPort(node.id, portId, isValid);
            }
        }
    }, [node.id]);

    const handlePortMouseLeave = useCallback(() => {
        const dragService = (window as any).GameForge?.connectionDragService;
        if (dragService) {
            dragService.setHoveredPort(null, null);
        }
    }, []);

    return (
        <>
            <g
                ref={handleGroupRef}
                style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
                onContextMenu={handleContextMenu}
                onMouseDown={handleNodeMouseDown}
                onClick={(e) => {
                    // CRITICAL: Prevent click event from bubbling to SVG canvas (which would clear selection)
                    e.stopPropagation();
                }}
            >
                {/* Node Body */}
                <rect
                    width={nodeWidth}
                    height={nodeHeight}
                    rx={8}
                    ry={8}
                    fill="#3a3a3a"
                    stroke={selected ? '#4da3ff' : '#555'}
                    strokeWidth={selected ? 3 : 2}
                    style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                />
                {/* Header */}
                <rect
                    width={nodeWidth}
                    height={HEADER_HEIGHT}
                    rx={8}
                    ry={8}
                    fill="#4a4a4a"
                    style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}
                />
                <text
                    x={nodeWidth / 2}
                    y={HEADER_HEIGHT / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#eee"
                    style={{ fontSize: '0.9rem', fontWeight: 'bold', pointerEvents: 'none', userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' }}
                >
                    {node.constructor.name.replace('Node', '')}
                </text>
                {/* Delete X icon in header - BUGFIX: Only show if node is NOT in a group */}
                {(() => {
                    const groupService = (window as any).GameForge?.groupService;
                    const isInGroup = groupService?.getAllGroups()?.some((g: any) => g.nodeIds?.includes(node.id)) ?? false;
                    if (isInGroup) return null; // Hide X-Button for grouped nodes
                    return (
                        <g transform={`translate(${nodeWidth - 16}, 8)`} onClick={(e) => { e.stopPropagation(); onDelete && onDelete(node.id); }} style={{ cursor: 'pointer' }}>
                            <rect x={0} y={0} width={14} height={14} rx={3} ry={3} fill="#7a0000" stroke="#400" strokeWidth={1} />
                            <text x={7} y={10} textAnchor="middle" fontSize={10} fill="#fff" style={{ pointerEvents: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>✖</text>
                        </g>
                    );
                })()}

                {/* Input Ports */}
                {inputsArray.map((input, index) => {
                    const portY = HEADER_HEIGHT + PORT_MARGIN_Y + index * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
                    return (
                        <g
                            key={input.id}
                            transform={`translate(0, ${portY})`}
                            onMouseEnter={() => handlePortMouseEnter(input.id, false)}
                            onMouseLeave={handlePortMouseLeave}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                const rect = e.currentTarget.getBoundingClientRect();

                                // BUGFIX BUG-010: Find existing connection to this input port
                                let existingConnectionId: string | null = null;
                                if (graph) {
                                    graph.connections.forEach((conn: any) => {
                                        if (conn.toNodeId === node.id && conn.toPortId === input.id) {
                                            existingConnectionId = conn.id;
                                        }
                                    });
                                }

                                window.dispatchEvent(new CustomEvent('logicgraph:startconnectiondrag', {
                                    detail: {
                                        nodeId: node.id,
                                        portName: input.id,
                                        portType: (input as any).type,
                                        isOutput: false,
                                        x: rect.left + rect.width / 2,
                                        y: rect.top + rect.height / 2,
                                        existingConnectionId // BUGFIX BUG-010: Send for drag-to-disconnect
                                    }
                                }));
                            }}
                        >
                            <circle
                                cx={0}
                                cy={0}
                                r={PORT_RADIUS * 2.5}
                                fill="transparent"
                                style={{ cursor: 'crosshair', pointerEvents: 'all' }}
                            />
                            <circle
                                ref={(el) => (inputPortRefs.current[index] = el)}
                                cx={0}
                                cy={0}
                                r={PORT_RADIUS}
                                fill="#007acc"
                                stroke="#eee"
                                strokeWidth="2"
                                style={{ cursor: 'crosshair', userSelect: 'none', pointerEvents: 'none' }}
                            />
                            <text x={PORT_RADIUS + 10} y={0} dominantBaseline='middle' fill='#ccc' style={{ pointerEvents: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>{input.name}</text>
                        </g>
                    );
                })}

                {/* Output Ports */}
                {outputsArray.map((output, index) => {
                    const portY = HEADER_HEIGHT + PORT_MARGIN_Y + index * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
                    return (
                        <g
                            key={output.id}
                            transform={`translate(${nodeWidth}, ${portY})`}
                            onMouseEnter={() => handlePortMouseEnter(output.id, true)}
                            onMouseLeave={handlePortMouseLeave}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                const rect = e.currentTarget.getBoundingClientRect();
                                window.dispatchEvent(new CustomEvent('logicgraph:startconnectiondrag', {
                                    detail: {
                                        nodeId: node.id,
                                        portName: output.id,
                                        portType: (output as any).type,
                                        isOutput: true,
                                        x: rect.left + rect.width / 2,
                                        y: rect.top + rect.height / 2
                                    }
                                }));
                            }}
                        >
                            <circle
                                cx={0}
                                cy={0}
                                r={PORT_RADIUS * 2.5}
                                fill="transparent"
                                style={{ cursor: 'crosshair', pointerEvents: 'all' }}
                            />
                            <circle
                                ref={(el) => (outputPortRefs.current[index] = el)}
                                cx={0}
                                cy={0}
                                r={PORT_RADIUS}
                                fill="#4CAF50"
                                stroke="#eee"
                                strokeWidth="2"
                                style={{ cursor: 'crosshair', userSelect: 'none', pointerEvents: 'none' }}
                            />
                            <text x={-(PORT_RADIUS + 10)} y={0} textAnchor='end' dominantBaseline='middle' fill='#ccc' style={{ pointerEvents: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>{output.name}</text>
                        </g>
                    );
                })}
            </g>

            {/* Context Menu (rendered outside SVG as HTML) */}
            {contextMenuVisible && (
                <div
                    style={{
                        position: 'fixed',
                        top: contextMenuPos.y,
                        left: contextMenuPos.x,
                        backgroundColor: '#2a2a2a',
                        border: '1px solid #444',
                        borderRadius: '4px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                        zIndex: 10000,
                        minWidth: '180px',
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        onClick={handleCopyId}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            width: '100%',
                            padding: '0.75rem 1rem',
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: '#e0e0e0',
                            textAlign: 'left',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3a3a3a'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        <span style={{ fontSize: '1.2rem' }}>📋</span>
                        <span>Copy Node ID</span>
                    </button>
                    <button
                        onClick={() => {
                            setContextMenuVisible(false);
                            onDelete && onDelete(node.id);
                        }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            width: '100%',
                            padding: '0.75rem 1rem',
                            backgroundColor: 'transparent',
                            border: 'none',
                            color: '#ff6b6b',
                            textAlign: 'left',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            borderTop: '1px solid #333',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#3a3a3a'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        <span style={{ fontSize: '1.2rem' }}>🗑️</span>
                        <span>Delete Node</span>
                    </button>
                    <div style={{
                        padding: '0.5rem 1rem',
                        fontSize: '0.7rem',
                        color: '#888',
                        borderTop: '1px solid #333',
                        fontFamily: 'monospace',
                        wordBreak: 'break-all'
                    }}>
                        ID: {node.id.substring(0, 16)}...
                    </div>
                </div>
            )}

            {/* Copied Toast */}
            {showCopiedToast && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        backgroundColor: '#4caf50',
                        color: 'white',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '4px',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
                        zIndex: 10001,
                        fontSize: '0.9rem',
                    }}
                >
                    ✓ Node ID copied to clipboard
                </div>
            )}
        </>
    );
};

export default Node;