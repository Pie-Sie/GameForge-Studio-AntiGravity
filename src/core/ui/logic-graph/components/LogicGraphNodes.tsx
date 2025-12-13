import React from 'react';
import Node from '../../graph/Node';
import type { NodeBase } from '../../../graph/NodeBase';
import { calculateGroupBounds } from '../../../utils/nodeGeometry';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { NodeCreationService } from '../../../services/logicgraph/NodeCreationService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { useLogicGraph } from '../context/LogicGraphContext';

/**
 * Renders all visible nodes in the Logic Graph - Phase 6: NO PROPS, uses Context API
 * 
 * Responsibilities:
 * - Renders Node components via foreignObject
 * - Handles node selection (single/multi with Shift/Ctrl)
 * - Handles node deletion (with group cleanup)
 * - Multi-drag support (keeps selection if clicking already selected node)
 * 
 * Features:
 * - Selection highlight (blue border via Node component)
 * - Multi-select with Shift/Ctrl keys
 * - Multi-drag (click on selected node keeps selection)
 * - Group membership updates on node deletion
 * - Auto-recalculate group bounds after deletion
 * 
 * @component
 */
export const LogicGraphNodes: React.FC = React.memo(() => {
    // PHASE 6: Get all state from Context instead of props
    const { graph, nodes, selectedConnectionId, setSelectedConnectionId, setNodeCount, setConnectionCount, forceUpdate } = useLogicGraph();
    const selectionService = LogicGraphSelectionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();
    
    // VISIBILITY LOGIC: Filter hidden/collapsed nodes (Phase 6 Fix)
    const [visibilityRevision, setVisibilityRevision] = React.useState(0);

    // Subscribe to collapse/visibility events for immediate node hiding without extra clicks
    // CRITICAL FIX (2025-11-22): Added nodes-updated listener to fix render-on-click bug
    // BUGFIX (2025-11-22): Added selection-changed listener to fix node highlight not updating
    // FIX (2025-12-10): nodes-updated now calls forceUpdate() directly for smooth position updates during drag
    React.useEffect(() => {
        const eventBus = (window as any).GameForge?.eventBus;
        if (!eventBus) return;
        const unsubCollapse = eventBus.subscribe('logicgraph:group-collapsed', () => setVisibilityRevision(r => r + 1));
        const unsubGroups = eventBus.subscribe('logicgraph:groups-updated', () => setVisibilityRevision(r => r + 1));
        const unsubLocked = eventBus.subscribe('logicgraph:group-locked', () => setVisibilityRevision(r => r + 1));
        const unsubVisibility = eventBus.subscribe('logicgraph:group-visibility-changed', () => setVisibilityRevision(r => r + 1));
        // FIX: nodes-updated now triggers forceUpdate() for smooth real-time position updates during drag
        const unsubNodesUpdated = eventBus.subscribe('logicgraph:nodes-updated', () => {
            forceUpdate(); // Trigger component re-render with new node positions
            if (window.__DEBUG_NODE_DRAG__) console.log('[LogicGraphNodes] forceUpdate called for position sync');
        });
        const unsubSelection = eventBus.subscribe('canvas:selection-changed', () => setVisibilityRevision(r => r + 1));
        return () => { 
            if (unsubCollapse) unsubCollapse(); 
            if (unsubGroups) unsubGroups(); 
            if (unsubLocked) unsubLocked(); 
            if (unsubVisibility) unsubVisibility(); 
            if (unsubNodesUpdated) unsubNodesUpdated();
            if (unsubSelection) unsubSelection();
        };
    }, [forceUpdate]);

    const visibleNodes = React.useMemo(() => {
        const allGroups = groupService.getAllGroups();
        if (!allGroups.length) return nodes.filter(n => !(n as any).hidden);
        // BUGFIX: Separate hidden groups (nodes invisible) from noFrame groups (frame invisible, nodes visible)
        const hiddenGroupIds = new Set(allGroups.filter(g => g.hidden && !g.noFrame).map(g => g.id));
        const collapsedGroupIds = new Set(allGroups.filter(g => g.collapsed).map(g => g.id));
        const collapsedNodeIds = groupService.getCollapsedNodeIds();
        // Precompute group membership map for performance
        const groupMembership: Record<string,string[]> = {};
        allGroups.forEach(g => { (g.nodeIds||[]).forEach(id => { groupMembership[id] = groupMembership[id] ? [...groupMembership[id], g.id] : [g.id]; }); });
        return nodes.filter(n => {
            // ONLY check collapsedNodeIds Set (group membership) - NO bounding-box fallback!
            // REASON: Bounding-box hides nodes that are NOT in group but happen to be in same area
            if (collapsedNodeIds.has(n.id)) return false;
            
            // Check group membership for hidden/collapsed parent groups
            const groups = groupMembership[n.id];
            if (groups && groups.length) {
                // Hide if ANY parent group hidden or collapsed (but NOT noFrame)
                for (const gid of groups) {
                    if (hiddenGroupIds.has(gid) || collapsedGroupIds.has(gid)) return false;
                }
                // Node-level hidden flag still applies
                if ((n as any).hidden) return false;
                return true;
            }
            // Ungrouped or no membership recorded: only node-level hidden flag remains (bounding-box already checked)
            return !(n as any).hidden;
        });
    }, [nodes, groupService, visibilityRevision]);
    
    return (
        <>
            {visibleNodes.map((node: NodeBase) => (
                <Node 
                    key={node.id} 
                    node={node} 
                    graph={graph}
                    selected={selectionService.getSelectedNodes().has(node.id)}
                    onSelect={(nodeId, e) => {
                        setSelectedConnectionId(null);
                        
                        // Check shift/ctrl at time of click
                        if (e && (e.shiftKey || e.ctrlKey || e.metaKey)) {
                            // Multi-select mode: toggle selection
                            selectionService.toggleSelection(nodeId);
                            // EventBus subscription triggers forceUpdate automatically
                        } else {
                            // MULTI-DRAG FIX: If clicked node is already part of selection, keep selection (enables multi-node drag)
                            const selectedNodes = selectionService.getSelectedNodes();
                            if (selectedNodes.has(nodeId) && selectedNodes.size > 1) {
                                // Node bereits selektiert in Multi-Selection → KEINE Änderung
                                return;
                            }
                            // Single select mode: clear and select only clicked node
                            selectionService.clearSelection();
                            selectionService.selectNode(nodeId);
                            // EventBus subscription triggers forceUpdate automatically
                        }
                    }}
                    onDelete={(nodeId) => {
                        // PHASE LG-ARCH-4: X-Button = Unload from Canvas (NOT delete)
                        // Node bleibt in LayerLibrary, wird nur vom Canvas entfernt
                        const canvasSession = CanvasSessionService.getInstance();
                        const nodeCreationService = NodeCreationService.getInstance();
                        
                        // Prüfen ob Node ein LayerItem-Mapping hat
                        const layerItemId = canvasSession.getLayerIdForCanvasItem(nodeId);
                        
                        if (layerItemId) {
                            // Hat LayerItem → Proper Unload via CanvasSession
                            const success = nodeCreationService.unloadNodeFromCanvas(nodeId);
                            if (success) {
                                console.log(`[LogicGraphNodes] Unloaded node ${nodeId} from canvas (LayerItem: ${layerItemId})`);
                            }
                        } else {
                            // Kein LayerItem (Legacy Node) → Fallback: Hidden setzen
                            const node = nodes.find(n => n.id === nodeId);
                            if (node) {
                                (node as any).hidden = true;
                                window.dispatchEvent(new CustomEvent('layer:node-visibility-changed', { 
                                    detail: { nodeId, hidden: true } 
                                }));
                            }
                        }
                        
                        // Update Node Count
                        setNodeCount(graph.nodes.size);
                        
                        // Selection Cleanup
                        if (selectionService.getSelectedNodes().has(nodeId)) {
                            selectionService.deselectNode(nodeId);
                        }
                        
                        // Trigger Re-Render
                        forceUpdate();
                    }}
                    onDeleteTriggered={() => {
                        // Notify parent to trigger forceUpdate (for group re-rendering)
                        // EventBus subscription already triggers forceUpdate
                    }}
                />
            ))}
        </>
    );
});

LogicGraphNodes.displayName = 'LogicGraphNodes';
