/**
 * useLogicGraphHandlers - Layer Panel Event Handler für LogicGraphPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
import { useCallback, useEffect } from 'react';
import { NodeBase } from '../../../graph/NodeBase';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { EventBus } from '../../../ecs/EventBus';
import { getSelectionBounds } from '../../../utils/selectionUtils';
import { type Group } from '../dialogs';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_HOOK_LOGIC_GRAPH_HANDLERS__?: boolean;
    __TRIGGER_HOOK_LOGIC_GRAPH_HANDLERS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_LOGIC_GRAPH_HANDLERS__ ?? false;

// Register trigger callback
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-logic-graph-handlers', () => {
    console.log('[useLogicGraphHandlers] 🎯 TRIGGERED - React Hook for event handlers');
  });
}

/**
 * EXECUTION FLOW:
 * 
 *   [Window Event Dispatch]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useEffect() Registration│ → Subscribe to 12+ window events
 *   └──────────┬──────────────┘
 *          │
 *     ┌────┴────┬────────┬──────────┬───────────┐
 *     ▼         ▼        ▼          ▼           ▼
 *   Group     Layer     Drag      Rename     Visibility
 *   Events    Events    Events    Events     Events
 *     │         │        │          │           │
 *     ▼         ▼        ▼          ▼           ▼
 *   ┌─────────────────────────────────────────────┐
 *   │ Service Calls                               │
 *   │ - GroupService: delete/show/hide/rename/lock│
 *   │ - SelectionService: bounds calculation      │
 *   │ - DragService: lock state sync              │
 *   └──────────┬──────────────────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ forceUpdate()           │ → Trigger canvas re-render
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Group operations (delete, show/hide, rename, lock)
 * - Layer Panel interactions (node/group selection, drag/drop)
 * - Canvas menu handlers
 * - Node visibility changes
 */

/**
 * useLogicGraphHandlers Hook
 * 
 * Encapsulates ALL event handlers for LogicGraphPanel:
 * - Layer Panel interactions (node/group selection, drag/drop)
 * - Group operations (delete, show/hide, rename, lock)
 * - Canvas menu handlers
 * - Node visibility changes
 * 
 * **Phase 7 Refactoring - Task 7.2.1**
 * Extracts handlers from LogicGraphPanel.tsx to reduce complexity (~400 lines)
 * 
 * **Bugfix (2025-11-22):** Lock handler now properly syncs state and triggers re-render
 * 
 * @param params Hook parameters containing services, state, and utility functions
 * @returns Object with all registered handlers
 */
export interface UseLogicGraphHandlersParams {
    groupService: LogicGraphGroupService;
    nodes: NodeBase[];
    forceUpdate: () => void;
    setCanvasMenu: (menu: { open: boolean; x: number; y: number }) => void;
    setLayoutRevision: (updater: (prev: number) => number) => void;
    getNodeBounds: (node: NodeBase) => { x: number; y: number; width: number; height: number };
    saveNodesToLocalStorage: () => void;
}

export function useLogicGraphHandlers(params: UseLogicGraphHandlersParams) {
    const {
        groupService,
        nodes,
        forceUpdate,
        setCanvasMenu,
        setLayoutRevision,
        getNodeBounds,
        saveNodesToLocalStorage
    } = params;

    // ============================================================================
    // GROUP ACTION HANDLERS (from LogicGraph event system)
    // ============================================================================

    const handleDelete = useCallback((e: CustomEvent) => {
        const groupId: string = e.detail.groupId;
        groupService.deleteGroup(groupId, false); // Delete group only, NOT nodes
    }, [groupService]);

    const handleShow = useCallback((e: CustomEvent) => {
        groupService.updateGroup(e.detail.groupId, { hidden: false });
    }, [groupService]);

    const handleHide = useCallback((e: CustomEvent) => {
        groupService.updateGroup(e.detail.groupId, { hidden: true });
    }, [groupService]);

    const handleOpenCanvasMenu = useCallback((e: CustomEvent) => {
        const { x, y } = e.detail || {};
        if (typeof x === 'number' && typeof y === 'number') {
            setCanvasMenu({ open: true, x, y });
        }
    }, [setCanvasMenu]);

    // ============================================================================
    // LAYER PANEL HANDLERS (from LayersPanel)
    // ============================================================================

    // REMOVED (2025-11-27): handleLayerNodeSelected - now handled by LogicGraphSelectionService
    // Handler was causing duplicate event handling and incorrect selection behavior
    
    // REMOVED (2025-11-27): handleLayerGroupSelected - now handled by LogicGraphSelectionService
    // Handler was selecting NODES instead of GROUP, causing the group frame not to highlight

    const handleLayerGroupItems = useCallback((e: CustomEvent) => {
        const { itemIds } = e.detail;
        if (!itemIds || itemIds.length < 2) return;
        
        // Filter to only nodes (ignore group IDs)
        const nodeIds = itemIds.filter((id: string) => nodes.some(n => n.id === id));
        if (nodeIds.length < 2) return;
        
        // Calculate bounding box using utility
        const selectedNodes = nodeIds
            .map((id: string) => nodes.find(n => n.id === id))
            .filter((n): n is NodeBase => n !== undefined);
        
        const bounds = getSelectionBounds(selectedNodes);
        
        // CRITICAL FIX: Validate bounding box - abort if no valid nodes found
        if (!bounds) {
            console.warn('[useLogicGraphHandlers] Context Menu Group: No valid nodes found');
            return; // Abort group creation
        }
        
        const padding = 20;
        const groupCount = groupService.getAllGroups().length;
        groupService.createGroup({
            x: bounds.x - padding,
            y: bounds.y - padding,
            width: bounds.width + padding * 2,
            height: bounds.height + padding * 2,
            name: `Group ${groupCount + 1}`,
            nodeIds: nodeIds
        });
    }, [groupService, nodes, getNodeBounds]);

    const handleLayerGroupGroups = useCallback((e: CustomEvent) => {
        const { groupIds } = e.detail;
        if (!groupIds || groupIds.length < 2) return;
        
        // Calculate bounding box of all selected groups using utility
        const groupBounds = groupIds
            .map((id: string) => groupService.getGroup(id))
            .filter((g): g is Group => g !== undefined)
            .map(g => ({ x: g.x, y: g.y, width: g.width, height: g.height }));
        
        if (groupBounds.length === 0) return;
        
        // Calculate encompassing bounds
        let minX = Math.min(...groupBounds.map(b => b.x));
        let minY = Math.min(...groupBounds.map(b => b.y));
        let maxX = Math.max(...groupBounds.map(b => b.x + b.width));
        let maxY = Math.max(...groupBounds.map(b => b.y + b.height));
        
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
    }, [groupService]);

    const handleLayerGroupDroppedToGroup = useCallback((e: CustomEvent) => {
        const { childGroupId, parentGroupId } = e.detail;
        if (!childGroupId || !parentGroupId) return;
        
        groupService.setParentGroup(childGroupId, parentGroupId);
    }, [groupService]);

    const handleLayerGroupDroppedToCanvas = useCallback((e: CustomEvent) => {
        const { groupId } = e.detail;
        if (!groupId) return;
        
        groupService.setParentGroup(groupId, undefined);
    }, [groupService]);

    const handleLayerNodeDroppedToGroup = useCallback((e: CustomEvent) => {
        const { nodeId, groupId } = e.detail;
        const node = nodes.find(n => n.id === nodeId);
        const group = groupService.getGroup(groupId);
        if (!node || !group) return;
        
        // BUGFIX LG-ARCH-4: Remove node from OLD group first (prevent duplicate counting)
        groupService.removeNodeFromAllGroups(nodeId);
        
        // Add node to NEW group's nodeIds (STATIC membership)
        groupService.addNodeToGroup(nodeId, groupId);
        
        // Update LayersPanel
        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', { 
            detail: { groups: groupService.getAllGroups(), nodes } 
        }));
        
        // Move node to center of group (visual positioning)
        const b = getNodeBounds(node);
        const centerX = group.x + group.width / 2 - b.width / 2;
        const centerY = group.y + group.height / 2 - b.height / 2;
        node.x = centerX;
        node.y = centerY;
        setLayoutRevision(prev => prev + 1);
    }, [groupService, nodes, getNodeBounds, setLayoutRevision]);

    const handleLayerRenameGroup = useCallback((e: CustomEvent) => {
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
    }, [groupService, nodes, setLayoutRevision]);

    /**
     * BUGFIX (2025-11-22): Lock handler now properly syncs state
     * 
     * Previous Bug: Handler only called groupService.toggleLock() but didn't trigger:
     * - Re-render (forceUpdate)
     * - LayersPanel update (groups-updated event)
     * - DragService groups update (lock check missed)
     * 
     * Result: Lock icon updated but group didn't lock functionally
     * 
     * Fix: After toggleLock, dispatch groups-updated + force re-render + update DragService
     */
    const handleLayerToggleLock = useCallback((e: CustomEvent) => {
        const { groupId } = e.detail;
        groupService.toggleLock(groupId);
        
        // NOTE: New architecture handles group lock via GroupService directly (no DragService)
        // Lock state is checked in Node.tsx during group delegation
        
        // CRITICAL: Dispatch groups-updated via EventBus AND window for LayersPanel sync
        const eventBus = EventBus.getInstance();
        eventBus.publish('logicgraph:groups-updated', { 
            groups: groupService.getAllGroups(), 
            nodes 
        });
        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', { 
            detail: { groups: groupService.getAllGroups(), nodes } 
        }));
        
        // CRITICAL: Force re-render to update Canvas visual state
        forceUpdate();
    }, [groupService, nodes, forceUpdate]);

    const handleNodeVisibilityChanged = useCallback((e: CustomEvent) => {
        const { nodeId, hidden } = e.detail;
        const node = nodes.find(n => n.id === nodeId);
        if (node) {
            (node as any).hidden = hidden;
            saveNodesToLocalStorage();
            setLayoutRevision(prev => prev + 1); // Trigger re-render
        }
    }, [nodes, saveNodesToLocalStorage, setLayoutRevision]);

    // ============================================================================
    // EVENT REGISTRATION
    // ============================================================================

    useEffect(() => {
        // LogicGraph events (global)
        window.addEventListener('logicgraph:delete-group' as any, handleDelete);
        window.addEventListener('logicgraph:show-group' as any, handleShow);
        window.addEventListener('logicgraph:hide-group' as any, handleHide);
        window.addEventListener('logicgraph:open-canvas-menu' as any, handleOpenCanvasMenu);

        // LayersPanel events (local canvas actions)
        // REMOVED (2025-11-27): layer:node-selected and layer:group-selected - handled by LogicGraphSelectionService
        window.addEventListener('layer:group-items' as any, handleLayerGroupItems);
        window.addEventListener('layer:group-groups' as any, handleLayerGroupGroups);
        window.addEventListener('layer:node-dropped-to-group' as any, handleLayerNodeDroppedToGroup);
        window.addEventListener('layer:group-dropped-to-group' as any, handleLayerGroupDroppedToGroup);
        window.addEventListener('layer:group-dropped-to-canvas' as any, handleLayerGroupDroppedToCanvas);
        window.addEventListener('layer:rename-group' as any, handleLayerRenameGroup);
        window.addEventListener('layer:toggle-lock' as any, handleLayerToggleLock);
        window.addEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);

        return () => {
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
            window.removeEventListener('layer:toggle-lock' as any, handleLayerToggleLock);
            window.removeEventListener('layer:node-visibility-changed' as any, handleNodeVisibilityChanged);
        };
    }, [
        handleDelete,
        handleShow,
        handleHide,
        handleOpenCanvasMenu,
        // REMOVED (2025-11-27): handleLayerNodeSelected, handleLayerGroupSelected
        handleLayerGroupItems,
        handleLayerGroupGroups,
        handleLayerNodeDroppedToGroup,
        handleLayerGroupDroppedToGroup,
        handleLayerGroupDroppedToCanvas,
        handleLayerRenameGroup,
        handleLayerToggleLock,
        handleNodeVisibilityChanged
    ]);

    // Return handlers for potential external use (though Hook manages registration internally)
    return {
        handleDelete,
        handleShow,
        handleHide,
        handleOpenCanvasMenu,
        handleLayerGroupItems,
        handleLayerGroupGroups,
        handleLayerNodeDroppedToGroup,
        handleLayerGroupDroppedToGroup,
        handleLayerGroupDroppedToCanvas,
        handleLayerRenameGroup,
        handleLayerToggleLock,
        handleNodeVisibilityChanged
    };
}
