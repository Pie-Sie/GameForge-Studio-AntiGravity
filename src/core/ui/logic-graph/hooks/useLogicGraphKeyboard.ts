/**
 * useLogicGraphKeyboard - Keyboard Event Handler für LogicGraphPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import React, { useEffect } from 'react';
import { Graph } from '../../../graph/Graph';
import { NodeBase } from '../../../graph/NodeBase';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphConnectionService } from '../../../services/logicgraph/LogicGraphConnectionService';
import { LogicGraphZoomService } from '../../../services/logicgraph/LogicGraphZoomService';
import { LogicGraphPositioningService } from '../../../services/logicgraph/LogicGraphPositioningService';
import { NodeCreationService } from '../../../services/logicgraph/NodeCreationService';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';
// BUGFIX BUG-DROP-001: Import LayerLibrary & CanvasSession for persistent delete
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';

declare global {
  interface Window {
    __DEBUG_HOOK_LOGIC_GRAPH_KEYBOARD__?: boolean;
    __TRIGGER_HOOK_LOGIC_GRAPH_KEYBOARD__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_LOGIC_GRAPH_KEYBOARD__ ?? false;

// Register trigger callback
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-logic-graph-keyboard', () => {
    console.log('[useLogicGraphKeyboard] 🎯 TRIGGERED - React Hook for keyboard shortcuts');
  });
}

/**
 * EXECUTION FLOW:
 * 
 *   [Window Keydown Event]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ handleKeyDown()         │ → Check if input/textarea focused (skip)
 *   └──────────┬──────────────┘
 *          │
 *     ┌────┴────┬────────┬──────────┬───────┬───────┐
 *     ▼         ▼        ▼          ▼       ▼       ▼
 *   [ESC]   [CTRL+A]  [CTRL+D]  [CTRL+G] [CTRL+H] [DEL]
 *     │         │        │          │       │       │
 *     ▼         ▼        ▼          ▼       ▼       ▼
 *   Clear    Select   Duplicate   Group  Toggle  Delete
 *   Select   All      Selection   Nodes  Visible Items
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Service Calls           │ → Selection, Group, Connection Services
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ forceUpdate()           │ → Trigger re-render
 *   └─────────────────────────┘
 * 
 * Keyboard Shortcuts:
 * - ESC: Clear selection
 * - CTRL+A: Select all nodes AND groups
 * - CTRL+D: Duplicate selected nodes + groups + connections
 * - CTRL+G: Group selected nodes (min 2, auto-move for collision)
 * - CTRL+H: Toggle visibility of selected nodes/groups
 * - DELETE/BACKSPACE: Delete (priority: connection → groups → nodes)
 * - F: Focus/fit selected items to screen
 */

/**
 * Props for useLogicGraphKeyboard hook
 */
export interface UseLogicGraphKeyboardProps {
    graph: Graph;
    nodes: NodeBase[];
    selectedConnectionId: string | null;
    setSelectedConnectionId: (id: string | null) => void;
    setNodeCount: (count: number) => void;
    setConnectionCount: (count: number) => void;
    setLayoutRevision: React.Dispatch<React.SetStateAction<number>>;
    setOverlapMessage: React.Dispatch<React.SetStateAction<{ show: boolean; text: string }>>;
    forceUpdate: () => void;
    getNodeBounds: (node: NodeBase) => { x: number; y: number; width: number; height: number };
}

/**
 * Custom hook for keyboard event handling in LogicGraphPanel
 * 
 * **Keyboard Shortcuts:**
 * - **ESC**: Clear selection
 * - **CTRL+A**: Select all nodes (prevents browser default)
 * - **CTRL+D**: Duplicate selected nodes + groups + connections
 * - **CTRL+G**: Group selected nodes (min 2 nodes required)
 * - **CTRL+H**: Toggle visibility of selected nodes/groups
 * - **DELETE/BACKSPACE**: Delete selected items (priority: connection → groups → nodes)
 * 
 * **Priority Order (DELETE/BACKSPACE):**
 * 1. Selected connection (highest priority)
 * 2. Selected groups (delete group only, NOT nodes)
 * 3. Selected nodes (delete nodes + connections)
 * 
 * **Auto-Move Algorithm (CTRL+G):**
 * - Checks for overlap with existing groups
 * - Spiral pattern search for free space (10 positions)
 * - Moves nodes when group is auto-moved
 * - Shows warning if no free space found
 * 
 * @param props - Keyboard hook props (graph, nodes, state setters, utilities)
 * @returns void (attaches global keydown listener)
 */
export function useLogicGraphKeyboard(props: UseLogicGraphKeyboardProps): void {
    const {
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
    } = props;

    const selectionService = LogicGraphSelectionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();
    const connService = LogicGraphConnectionService.getInstance();

    // TEST-INJECT entfernt: Workflow Validierung abgeschlossen

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Skip if focus is on input/textarea
            const target = e.target as HTMLElement;
            if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
                return;
            }
            
            // ESC: Clear selection
            if (e.key === 'Escape') {
                selectionService.clearSelection();
                setSelectedConnectionId(null);
                return;
            }

            // CTRL+A: Select all nodes AND groups
            if (e.ctrlKey && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                
                // Select all nodes
                graph.nodes.forEach(node => selectionService.selectNode(node.id));
                
                // Also select all groups
                const allGroups = groupService.getAllGroups();
                allGroups.forEach(group => selectionService.selectGroup(group.id));
                
                // Fire selection changed event to update UI
                const eventBus = (window as any).GameForge?.eventBus;
                if (eventBus) {
                    eventBus.publish('canvas:selection-changed', {
                        selectedNodes: Array.from(selectionService.getSelectedNodes()),
                        selectedGroups: Array.from(selectionService.getSelectedGroups())
                    });
                }
                
                forceUpdate(); // Force re-render to show selection
                setLayoutRevision(prev => prev + 1); // Also trigger layout update
                return;
            }

            // CTRL+D: Duplicate selected nodes + groups + connections
            if (e.ctrlKey && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                const selectedNodes = new Set(selectionService.getSelectedNodes());
                const selectedGroups = new Set(selectionService.getSelectedGroups());
                if (selectedNodes.size === 0 && selectedGroups.size === 0) return;

                const offset = 50;
                const nodeIdMap = new Map<string, string>();
                const duplicatedGroupIds: string[] = [];
                const indirectlyDuplicatedGroupIds: string[] = []; // Groups created from node selection
                const nodesAlreadyDuplicated = new Set<string>();

                // 1. Duplicate selected groups using consolidated service method
                selectedGroups.forEach(groupId => {
                    const result = groupService.duplicateGroupWithNodes(graph, groupId, offset);
                    if (!result) return;
                    duplicatedGroupIds.push(result.newGroup.id);
                    // Merge nodeIdMap returned by service
                    result.nodeIdMap.forEach((newId, oldId) => {
                        nodeIdMap.set(oldId, newId);
                        nodesAlreadyDuplicated.add(oldId); // Mark as already handled
                    });
                });

                // 2. Duplicate standalone selected nodes (exclude those already duplicated via groups)
                selectedNodes.forEach(oldId => {
                    if (nodesAlreadyDuplicated.has(oldId)) return;
                    const oldNode = graph.nodes.get(oldId);
                    if (!oldNode) return;
                    const NodeClass = oldNode.constructor as any;
                    const newNode = new NodeClass();
                    newNode.x = oldNode.x + offset;
                    newNode.y = oldNode.y + offset;
                    Object.keys(oldNode).forEach(key => {
                        if (key !== 'id' && key !== 'x' && key !== 'y') {
                            (newNode as any)[key] = (oldNode as any)[key];
                        }
                    });
                    graph.addNode(newNode);
                    nodeIdMap.set(oldId, newNode.id);
                });

                // 3. Duplicate connections between duplicated nodes
                graph.connections.forEach(conn => {
                    if (nodeIdMap.has(conn.fromNodeId) && nodeIdMap.has(conn.toNodeId)) {
                        connService.createConnection(
                            nodeIdMap.get(conn.fromNodeId)!,
                            conn.fromPortId,
                            nodeIdMap.get(conn.toNodeId)!,
                            conn.toPortId
                        );
                    }
                });

                // 4. Duplicate groups that contain (only) selected nodes (excluding groups already duplicated) mit kollisionsfreier Position
                const groupsContainingNodes = groupService.getAllGroups().filter(g => {
                    if (g.id === '__temp_selection_group__') return false; // BUGFIX (2025-12-10): Ignore temp group
                    const intersects = g.nodeIds?.some(nId => selectedNodes.has(nId));
                    return intersects && !selectedGroups.has(g.id);
                });
                groupsContainingNodes.forEach(oldGroup => {
                    const mappedNodeIds: string[] = [];
                    oldGroup.nodeIds?.forEach(nId => {
                        const mapped = nodeIdMap.get(nId);
                        if (mapped) mappedNodeIds.push(mapped);
                    });
                    if (mappedNodeIds.length === 0) return;
                    const free = groupService.computeCollisionFreePosition(oldGroup.x + offset, oldGroup.y + offset, oldGroup.width, oldGroup.height);
                    const finalX = free.x;
                    const finalY = free.y;
                    const newGroup = groupService.createGroup({
                        x: finalX,
                        y: finalY,
                        width: oldGroup.width,
                        height: oldGroup.height,
                        name: oldGroup.name + ' Copy',
                        nodeIds: mappedNodeIds
                    });
                    indirectlyDuplicatedGroupIds.push(newGroup.id);
                });

                // 5. Select duplicated nodes
                selectionService.clearSelection();
                // Select all duplicated groups (direct + indirect)
                duplicatedGroupIds.forEach(gid => selectionService.selectGroup(gid));
                indirectlyDuplicatedGroupIds.forEach(gid => selectionService.selectGroup(gid));
                // Then select duplicated nodes
                nodeIdMap.forEach(newId => selectionService.selectNode(newId));

                setNodeCount(graph.nodes.size);
                setConnectionCount(graph.connections.size);
                setLayoutRevision(prev => prev + 1);

                const eventBus = (window as any).GameForge?.eventBus;
                if (eventBus) {
                    eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                    eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                }
                return;
            }

            // CTRL+G: Group selected nodes (preventDefault BEFORE check!)
            if (e.ctrlKey && e.key.toLowerCase() === 'g') {
                e.preventDefault(); // CRITICAL: Prevent browser defaults!
                const selectedNodes = selectionService.getSelectedNodes();
                if (selectedNodes.size >= 2) {
                    // BUG FIX: Block grouping if any selected node is already in a group
                    const existingGroups = groupService.getAllGroups().filter(g => g.id !== '__temp_selection_group__'); // BUGFIX (2025-12-10): Ignore temp group
                    const nodeInGroup = Array.from(selectedNodes).some(nodeId => {
                        return existingGroups.some(g => g.nodeIds?.includes(nodeId));
                    });
                    
                    if (nodeInGroup) {
                        console.warn('[useLogicGraphKeyboard] CTRL+G blocked: Selected nodes are already in a group!');
                        setOverlapMessage({ show: true, text: '❌ Cannot create group: Nodes are already grouped!' });
                        setTimeout(() => setOverlapMessage({ show: false, text: '' }), 3000);
                        return;
                    }
                    
                    // Calculate bounding box
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    selectedNodes.forEach(id => {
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
                        console.warn('[LogicGraphPanel] CTRL+G: No valid nodes found for grouping');
                        return; // Abort group creation
                    }

                    const padding = 30; // Erhöht von 20 auf 30px für Resize Handle Space
                    const groupCount = groupService.getAllGroups().length;
                    const selectedNodeIdArray = Array.from(selectedNodes) as string[];

                    // Calculate ideal group bounding box around selected nodes
                    const idealGroupRect = {
                        x: minX - padding,
                        y: minY - padding,
                        width: (maxX - minX) + padding * 2,
                        height: (maxY - minY) + padding * 2
                    };

                    // CRITICAL: Use LogicGraphPositioningService for collision-free positioning
                    const allGroups = groupService.getAllGroups();
                    const positioningService = LogicGraphPositioningService.getInstance();
                    const freePosition = positioningService.computeCollisionFreePosition(
                        allGroups,
                        idealGroupRect.x,
                        idealGroupRect.y,
                        idealGroupRect.width,
                        idealGroupRect.height
                    );

                    // Calculate offset between ideal and collision-free position
                    const deltaX = freePosition.x - idealGroupRect.x;
                    const deltaY = freePosition.y - idealGroupRect.y;

                    // Move all selected nodes by the same offset (if position changed)
                    if (deltaX !== 0 || deltaY !== 0) {
                        selectedNodeIdArray.forEach(nodeId => {
                            const node = graph.nodes.get(nodeId);
                            if (node) {
                                node.x += deltaX;
                                node.y += deltaY;
                            }
                        });
                        console.log(`[useLogicGraphKeyboard] CTRL+G: Auto-moved group to collision-free position: offset (${deltaX}, ${deltaY})`);
                    }

                    // Create group at collision-free position
                    const finalRect = {
                        x: freePosition.x,
                        y: freePosition.y,
                        width: idealGroupRect.width,
                        height: idealGroupRect.height
                    };

                    groupService.createGroup({
                        x: finalRect.x,
                        y: finalRect.y,
                        width: finalRect.width,
                        height: finalRect.height,
                        name: `Group ${groupCount + 1}`,
                        nodeIds: selectedNodeIdArray
                    });

                    // Increment layoutRevision to trigger groups-updated event + re-render!
                    setLayoutRevision(prev => prev + 1);
                }
                return;
            }

            // CTRL+H: Toggle visibility of selected nodes and groups
            if (e.ctrlKey && e.key.toLowerCase() === 'h') {
                e.preventDefault();
                const selectedNodeIds = Array.from(selectionService.getSelectedNodes());
                const selectedGroupIds = Array.from(selectionService.getSelectedGroups());

                // Handle selected nodes
                if (selectedNodeIds.length > 0) {
                    // Check if all selected nodes are hidden
                    const allNodesHidden = selectedNodeIds.every(id => {
                        const node = graph.nodes.get(id);
                        return (node as any)?.hidden === true;
                    });

                    // Toggle: If all hidden → show all, else → hide all
                    selectedNodeIds.forEach(id => {
                        const node = graph.nodes.get(id);
                        if (node) {
                            (node as any).hidden = !allNodesHidden;
                        }
                    });

                    // Also toggle groups containing these nodes
                    const affectedGroupIds = new Set<string>();
                    selectedNodeIds.forEach(nodeId => {
                        groupService.getAllGroups().forEach(g => {
                            if (g.nodeIds?.includes(nodeId)) {
                                affectedGroupIds.add(g.id);
                            }
                        });
                    });

                    affectedGroupIds.forEach(groupId => {
                        const group = groupService.getGroup(groupId);
                        if (group) {
                            groupService.updateGroup(groupId, { hidden: !allNodesHidden });
                        }
                    });

                    forceUpdate(); // Trigger canvas re-render
                }

                // Handle selected groups (independent from nodes)
                if (selectedGroupIds.length > 0) {
                    const allGroupsHidden = selectedGroupIds.every(gid => {
                        const g = groupService.getGroup(gid);
                        return g?.hidden === true;
                    });

                    selectedGroupIds.forEach(gid => {
                        groupService.updateGroup(gid, { hidden: !allGroupsHidden });
                    });

                    forceUpdate();
                }
                return;
            }

            // DELETE/BACKSPACE: Delete selected items (priority order)
            if (e.key === 'Delete' || e.key === 'Backspace') {
                // Priority: Delete connection first, then groups, then nodes

                if (selectedConnectionId) {
                    // 1. Delete selected connection (highest priority)
                    if (connService.removeConnection(selectedConnectionId)) {
                        setConnectionCount(graph.connections.size);
                    }
                    setSelectedConnectionId(null);
                } else if (selectionService.getSelectedGroups().size > 0) {
                    // 2. Delete selected groups (DELETE GROUP + ALL NODES INSIDE)
                    const groupIds = Array.from(selectionService.getSelectedGroups());
                    console.log(`[useLogicGraphKeyboard] DELETE: Deleting ${groupIds.length} groups`, groupIds);
                    groupIds.forEach(groupId => {
                        const groupToDelete = groupService.getGroup(groupId);
                        console.log(`[useLogicGraphKeyboard] DELETE: Group ${groupId}`, { 
                            found: !!groupToDelete, 
                            nodeIds: groupToDelete?.nodeIds,
                            nodeCount: groupToDelete?.nodeIds?.length || 0
                        });
                        
                        // BUGFIX: Delete all nodes from Graph first (visual update)
                        if (groupToDelete?.nodeIds) {
                            console.log(`[useLogicGraphKeyboard] DELETE: Removing ${groupToDelete.nodeIds.length} nodes from graph...`);
                            groupToDelete.nodeIds.forEach(nodeId => {
                                console.log(`[useLogicGraphKeyboard] DELETE: → Removing node ${nodeId}`);
                                graph.removeNode(nodeId);
                            });
                        } else {
                            console.warn(`[useLogicGraphKeyboard] DELETE: No nodeIds found for group ${groupId}`);
                        }
                        
                        // Delete child groups recursively
                        const childGroups = groupService.getAllGroups().filter(child => child.parentId === groupId);
                        groupService.deleteGroup(groupId, true);
                        
                        // Move child groups to root level
                        childGroups.forEach(child => groupService.setParentGroup(child.id, undefined));
                    });
                    selectionService.clearSelection();
                    setNodeCount(graph.nodes.size);
                    setConnectionCount(graph.connections.size);
                    setLayoutRevision(prev => prev + 1);
                    forceUpdate(); // CRITICAL: Trigger visual re-render after delete
                } else if (selectionService.getSelectedNodes().size > 0) {
                    // 3. Delete selected nodes
                    const ids = Array.from(selectionService.getSelectedNodes());
                    const layerLibrary = LayerLibraryService.getInstance();
                    const canvasSession = CanvasSessionService.getInstance();

                    ids.forEach(id => {
                        // BUGFIX BUG-DROP-001: Delete from ALL layers (not just canvas)
                        // 1. Remove from Graph (visual)
                        graph.removeNode(id);

                        // 2. Get LayerItem ID from Canvas Mapping
                        const layerItemId = canvasSession.getLayerIdForCanvasItem(id);

                        // 3. Unload from CanvasSession (clear mapping)
                        if (layerItemId) {
                            canvasSession.unloadItem(id);
                            // 4. Delete from LayerLibrary (persistence)
                            layerLibrary.removeItem(layerItemId);
                        }
                    });

                    setNodeCount(graph.nodes.size);
                    setConnectionCount(graph.connections.size);
                    selectionService.clearSelection();
                    forceUpdate(); // CRITICAL: Trigger visual re-render
                }
            }

            // F: Focus on selected nodes/groups (fit to screen)
            if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                const selectedNodes = selectionService.getSelectedNodes();
                const selectedGroups = selectionService.getSelectedGroups();
                
                // BUG-3 FIX: Support both node AND group selection
                if (selectedNodes.size > 0 || selectedGroups.size > 0) {
                    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                    
                    // Calculate bounds for selected nodes
                    selectedNodes.forEach(id => {
                        const node = nodes.find(n => n.id === id);
                        if (node) {
                            const bounds = getNodeBounds(node);
                            minX = Math.min(minX, bounds.x);
                            minY = Math.min(minY, bounds.y);
                            maxX = Math.max(maxX, bounds.x + bounds.width);
                            maxY = Math.max(maxY, bounds.y + bounds.height);
                        }
                    });
                    
                    // Calculate bounds for selected groups
                    const groupService = LogicGraphGroupService.getInstance();
                    selectedGroups.forEach(groupId => {
                        const group = groupService.getAllGroups().find(g => g.id === groupId);
                        if (group) {
                            minX = Math.min(minX, group.x);
                            minY = Math.min(minY, group.y);
                            maxX = Math.max(maxX, group.x + group.width);
                            maxY = Math.max(maxY, group.y + group.height);
                        }
                    });

                    if (minX !== Infinity && minY !== Infinity) {
                        // Use ZoomService to fit selected items in view
                        const zoomService = LogicGraphZoomService.getInstance();
                        zoomService.fitToScreen({ minX, minY, maxX, maxY }, 80);
                        forceUpdate();
                        setLayoutRevision(prev => prev + 1); // Force canvas re-render
                    }
                }
                return;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        graph,
        nodes,
        selectedConnectionId,
        setSelectedConnectionId,
        setNodeCount,
        setConnectionCount,
        setLayoutRevision,
        setOverlapMessage,
        forceUpdate,
        getNodeBounds,
        selectionService,
        groupService,
        connService
    ]);
}
