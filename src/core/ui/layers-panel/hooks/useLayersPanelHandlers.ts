/**
 * useLayersPanelHandlers - Action Handler Manager für LayersPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_HOOK_LAYERS_PANEL_HANDLERS__?: boolean;
        __TRIGGER_HOOK_LAYERS_PANEL_HANDLERS__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_HOOK_LAYERS_PANEL_HANDLERS__ ?? (window as any).LayersPanelDebug?.isEnabled?.('HANDLERS') ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Context Menu Action]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ handleContextMenuAction │ → Route to specific handler
 *   └──────────┬──────────────┘
 *          │
 *     ┌────┴────┬────────┬─────────┬────────────┐
 *     ▼         ▼        ▼         ▼            ▼
 *   [load]  [unload]  [rename]  [delete]  [ungroup]
 *     │         │        │         │            │
 *     ▼         ▼        ▼         ▼            ▼
 *   ┌─────────────────────────────────────────────┐
 *   │ Service Calls                               │
 *   │ - CanvasSession.loadItem/unloadItem         │
 *   │ - LayerLibrary.updateItem/removeItem        │
 *   │ - GroupService.deleteGroup/removeNodeFrom...│
 *   └──────────┬──────────────────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ onCloseContextMenu()    │ → Auto-close menu after action
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Multi-Select support für alle Actions (BUG-LG-022)
 * - Load/Unload with correct status tracking (BUG-CM-001)
 * - Delete bei unloaded Groups (BUG-CM-002)
 * - Ungroup dissolve logic (BUG-LG-021)
 * 
 * @version 1.0.0 (2025-11-29)
 * @author GameForge Studio AI Architect
 */

import React from 'react';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { EventBus } from '../../../ecs/EventBus';
import type { LayerItem, GroupMetadata } from '../../../services/logicgraph/types/LayerLibrary.types';
import type { NodeBase } from '../../../graph/NodeBase';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

// Register trigger callback
if (typeof window !== 'undefined') {
    DataflowServiceRegistry.registerTriggerCallback('hook-layers-panel-handlers', () => {
        console.log('[useLayersPanelHandlers] 🎯 TRIGGERED - React Hook for action handlers');
    });
}

interface UseLayersPanelHandlersProps {
    layerLibrary: LayerLibraryService;
    canvasSession: CanvasSessionService;
    groupService: LogicGraphGroupService;
    selectionService: LogicGraphSelectionService;
    eventBus: EventBus;
    layerItems: LayerItem[];
    nodes: NodeBase[];
    contextMenu: { itemId: string | null; itemType: 'node' | 'group' | null; visible: boolean; x: number; y: number; isLoaded: boolean };
    setEditingItemId: (id: string | null) => void;
    setEditedName: (name: string) => void;
    onCloseContextMenu: () => void;
    getSelectedItems: () => string[];
    getSelectionCount: () => number;
    isItemSelected: (id: string) => boolean;
    forceUpdate: () => void;
}

interface UseLayersPanelHandlersReturn {
    handleLoadToCanvas: (layerItemId: string) => void;
    handleUnloadFromCanvas: (layerItemId: string) => void;
    handleContextMenuAction: (action: 'load' | 'unload' | 'rename' | 'delete' | 'ungroup-dissolve', contextMenu: { itemId: string | null; itemType: 'node' | 'group' | null }) => void;
    handleNameSave: (editingItemId: string | null, editedName: string, setEditingItemId: (id: string | null) => void, setEditedName: (name: string) => void) => void;
    handleNameCancel: (setEditingItemId: (id: string | null) => void, setEditedName: (name: string) => void) => void;
}

/**
 * Custom Hook: Manages all action handlers for LayersPanel component.
 * 
 * Actions:
 * - Load/Unload: Toggle items on canvas
 * - Delete: Permanent removal from LayerLibrary + Canvas
 * - Rename: Update item name (LayerLibrary + Canvas)
 * - Ungroup: Dissolve group, nodes become ungrouped
 * 
 * @param props - Configuration for action handlers
 */
export function useLayersPanelHandlers(props: UseLayersPanelHandlersProps): UseLayersPanelHandlersReturn {
    const {
        layerLibrary,
        canvasSession,
        groupService,
        selectionService,
        eventBus,
        layerItems,
        nodes,
        contextMenu,
        setEditingItemId,
        setEditedName,
        onCloseContextMenu,
        getSelectedItems,
        getSelectionCount,
        isItemSelected,
        forceUpdate
    } = props;

    /**
     * Load item to canvas via CanvasSessionService
     */
    const handleLoadToCanvas = React.useCallback((layerItemId: string) => {
        // BUGFIX PHASE 4: Check if already on CANVAS (not just mapping!)
        const item = layerLibrary.getItem(layerItemId);
        const canvasId = canvasSession.getCanvasIdForLayerItem(layerItemId);
        const onCanvas = canvasId && nodes.some(n => n.id === canvasId);

        if (onCanvas) {
            return;
        }

        // BUGFIX: If canvasStatus says 'loaded' but not on canvas, reset status first
        if (item && item.canvasStatus === 'loaded') {
            layerLibrary.markAsUnloaded(layerItemId);
        }

        const loadedItem = canvasSession.loadItem(layerItemId);
        if (!loadedItem) {
            // DEBUG: Enhanced error logging to help diagnose load failures
            const layerItem = layerLibrary.getItem(layerItemId);
            console.error('[LayersPanelHandlers] Load failed:', {
                layerItemId,
                reason: !layerItem ? 'LayerItem not found in LayerLibrary' : 'loadItem returned null',
                itemExists: !!layerItem,
                itemType: layerItem?.type,
                availableItems: layerLibrary.getAllItems().length
            });
        } else {
            forceUpdate(); // Force UI refresh
        }
    }, [layerLibrary, canvasSession, nodes, forceUpdate]);

    /**
     * Unload item from canvas via CanvasSessionService
     * CRITICAL FIX #7: Groups müssen ALL nodes unloaden (Badge Click Route)
     * Unload = Temporary removal (keeps in LayerLibrary), not Delete!
     * BUGFIX BUG-009: Now persists and removes connections!
     */
    const handleUnloadFromCanvas = React.useCallback((layerItemId: string) => {
        // Get graph reference for connection handling
        const graph = (window as any).GameForge?.graph;

        // Check if it's a group
        const itemLayerItem = layerItems.find(item => item.id === layerItemId);
        const canvasItemId = canvasSession.getCanvasIdForLayerItem(layerItemId);

        if (itemLayerItem?.type === 'group') {
            // FIX #7: Unload Group FIRST to ensure metadata (nodeIds) is saved correctly
            // CanvasSessionService.unloadItem(group) reads current nodeIds to update LayerLibrary
            // If we unload nodes first, the mapping is lost and metadata becomes empty!
            const groupToUnload = groupService.getGroup(canvasItemId || layerItemId);
            const nodesToUnload = groupToUnload?.nodeIds ? [...groupToUnload.nodeIds] : [];

            // BUGFIX BUG-009: Save connections BEFORE unloading
            if (graph && nodesToUnload.length > 0) {
                const nodeIdSet = new Set(nodesToUnload);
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

                // Save connections to LayerLibrary
                if (connectionsToPersist.length > 0) {
                    const groupLayerItem = layerLibrary.getItem(layerItemId);
                    if (groupLayerItem?.metadata) {
                        const metadata = groupLayerItem.metadata as any;
                        if (metadata.groupData) {
                            metadata.groupData.connections = connectionsToPersist;
                            metadata.groupData.canvasNodeIds = nodesToUnload;
                            layerLibrary.updateItem(layerItemId, { metadata });
                            console.log('[LayersPanelHandlers] 🔗 Saved connections:', connectionsToPersist.length);
                        }
                    }
                }

                // Remove connections from graph BEFORE unloading nodes
                connectionsToPersist.forEach(conn => {
                    if (graph.connections.has(conn.id)) {
                        const connection = graph.connections.get(conn.id);
                        if (connection && typeof connection.destroy === 'function') {
                            connection.destroy();
                        }
                        graph.connections.delete(conn.id);
                    }
                });
                console.log('[LayersPanelHandlers] 🔗 Removed connections from graph:', connectionsToPersist.length);
            }

            // STEP 1: Unload group from canvas (Updates Metadata + Removes Group Entity)
            if (canvasItemId) {
                canvasSession.unloadItem(canvasItemId);
                console.log(`[LOG-UNLOAD] → unloaded group="${canvasItemId}" (Metadata saved)`);
            } else {
                console.error('[LayersPanelHandlers] Unload group failed: No canvas mapping', layerItemId);
            }

            // STEP 2: Unload all nodes from canvas (keeps them in LayerLibrary)
            if (nodesToUnload.length > 0) {
                console.log(`[LOG-UNLOAD] handleUnloadFromCanvas: unloading ${nodesToUnload.length} child nodes`);
                nodesToUnload.forEach(nodeId => {
                    canvasSession.unloadItem(nodeId);
                    console.log(`[LOG-UNLOAD] → unloaded child node="${nodeId}"`);
                });
            }
        } else {
            // NODE: Simple unload
            if (canvasItemId) {
                canvasSession.unloadItem(canvasItemId);
                console.log(`[LOG-UNLOAD] unloaded node="${canvasItemId}"`);
            } else {
                console.error('[LayersPanelHandlers] Unload failed: No canvas mapping', layerItemId);
            }
        }
    }, [canvasSession, layerItems, groupService, layerLibrary]);

    /**
     * Resolve LayerItem ID from Canvas ID or LayerItem ID
     */
    const resolveLayerItemId = React.useCallback((itemId: string): string => {
        // First check if it's a LayerItem ID directly
        const layerItem = layerItems.find(item => item.id === itemId);
        if (layerItem) return itemId;

        // Otherwise try to get LayerItem ID from Canvas mapping
        const layerIdFromCanvas = canvasSession.getLayerIdForCanvasItem(itemId);
        return layerIdFromCanvas || itemId;
    }, [layerItems, canvasSession]);

    /**
     * Handle Context Menu Actions with Multi-Select support
     */
    const handleContextMenuAction = React.useCallback((
        action: 'load' | 'unload' | 'rename' | 'delete' | 'ungroup-dissolve'
    ) => {
        if (!contextMenu.itemId) {
            console.error('[LayersPanelHandlers] Context menu action aborted: itemId is null!');
            return;
        }

        const layerItemId = resolveLayerItemId(contextMenu.itemId);
        const allSelectedItems = getSelectedItems();
        const isMultiSelect = getSelectionCount() > 1 && isItemSelected(contextMenu.itemId);

        switch (action) {
            case 'load':
                // BUG-LG-022 FIX: Multi-Select Support für Load
                const itemsToLoad = isMultiSelect ? allSelectedItems : [contextMenu.itemId];

                itemsToLoad.forEach(itemId => {
                    const resolvedId = resolveLayerItemId(itemId);
                    handleLoadToCanvas(resolvedId);
                });
                break;

            case 'unload':
                // BUG-LG-022 FIX: Multi-Select Support für Unload
                const rawItems = isMultiSelect ? allSelectedItems : [contextMenu.itemId];

                // Resolve all items to LayerItems
                const resolvedItems = rawItems.map(id => {
                    const layerId = resolveLayerItemId(id);
                    return layerItems.find(li => li.id === layerId);
                }).filter((item): item is LayerItem => item !== undefined);

                const groupsToUnload = resolvedItems.filter(i => i.type === 'group');
                const nodesToUnload = resolvedItems.filter(i => i.type === 'node');

                // Filter out nodes that are children of any group being unloaded
                // This prevents "double unload" where a node is unloaded before its group,
                // causing the group to lose the node mapping in its metadata save.
                const groupsNodeIds = new Set<string>();
                groupsToUnload.forEach(g => {
                    // Check metadata (static source)
                    const meta = g.metadata as any;
                    if (meta?.groupData?.nodeIds) {
                        meta.groupData.nodeIds.forEach((nid: string) => groupsNodeIds.add(nid));
                    }

                    // Check runtime group (dynamic source - more accurate for active session)
                    const canvasId = canvasSession.getCanvasIdForLayerItem(g.id);
                    if (canvasId) {
                        const runtimeGroup = groupService.getGroup(canvasId);
                        if (runtimeGroup?.nodeIds) {
                            runtimeGroup.nodeIds.forEach(nid => {
                                const layerId = canvasSession.getLayerIdForCanvasItem(nid);
                                if (layerId) groupsNodeIds.add(layerId);
                                // Also add canvas ID just in case
                                groupsNodeIds.add(nid);
                            });
                        }
                    }
                });

                // Only unload nodes that are NOT part of a group being unloaded
                const independentNodes = nodesToUnload.filter(n => !groupsNodeIds.has(n.id));

                console.log('[LayersPanelHandlers] Unload Action:', {
                    totalSelected: rawItems.length,
                    groups: groupsToUnload.length,
                    independentNodes: independentNodes.length,
                    skippedChildNodes: nodesToUnload.length - independentNodes.length
                });

                // 1. Unload Groups (this will recursively unload their children)
                groupsToUnload.forEach(g => handleUnloadFromCanvas(g.id));

                // 2. Unload remaining independent nodes
                independentNodes.forEach(n => handleUnloadFromCanvas(n.id));
                break;

            case 'rename':
                // PHASE 5: Inline rename - enter edit mode
                const itemToRename = layerLibrary.getItem(layerItemId);
                if (itemToRename) {
                    setEditingItemId(layerItemId);
                    setEditedName(itemToRename.name);
                }
                break;

            case 'delete':
                // PERMANENT DELETE: Entfernt Items aus LayerLibrary UND Canvas
                const itemsToDelete = isMultiSelect ? allSelectedItems : [contextMenu.itemId];

                itemsToDelete.forEach(itemId => {
                    const resolvedId = resolveLayerItemId(itemId);
                    const itemLayerItem = layerItems.find(item => item.id === resolvedId);
                    const isGroup = itemLayerItem?.type === 'group' || itemId.startsWith('group-');

                    if (isGroup) {
                        // GROUP DELETION: Löscht Gruppe UND alle enthaltenen Nodes!
                        const canvasId = canvasSession.getCanvasIdForLayerItem(resolvedId) || itemId;

                        // BUG-CM-002 FIX: Check if group is loaded on canvas
                        const groupToDelete = groupService.getGroup(canvasId);

                        if (groupToDelete) {
                            // GROUP IS LOADED: Delete nodes + group from canvas
                            if (groupToDelete.nodeIds) {
                                groupToDelete.nodeIds.forEach(nodeId => {
                                    const nodeLayerId = canvasSession.getLayerIdForCanvasItem(nodeId) || nodeId;

                                    // Fire event to remove from Graph
                                    window.dispatchEvent(new CustomEvent('layer:delete-node', {
                                        detail: {
                                            nodeId: nodeId,
                                            layerItemId: nodeLayerId
                                        }
                                    }));

                                    // Unload from Canvas Session
                                    canvasSession.unloadItem(nodeId);

                                    // Delete from LayerLibrary
                                    layerLibrary.removeItem(nodeLayerId);
                                });
                            }

                            // Delete from Canvas (GroupService)
                            groupService.deleteGroup(canvasId, true); // true = nodes already deleted
                        } else {
                            // GROUP IS UNLOADED: Only in LayerLibrary
                            const groupLayerItem = layerLibrary.getItem(resolvedId);
                            const groupMetadata = groupLayerItem?.metadata as GroupMetadata | undefined;

                            if (groupMetadata?.groupData?.nodeIds) {
                                // Delete all referenced nodes from LayerLibrary
                                groupMetadata.groupData.nodeIds.forEach(nodeLayerId => {
                                    layerLibrary.removeItem(nodeLayerId);
                                });
                            }
                        }

                        // Delete from LayerLibrary (persistent)
                        layerLibrary.removeItem(resolvedId);
                    } else {
                        // NODE DELETION:
                        const canvasId = canvasSession.getCanvasIdForLayerItem(resolvedId) || itemId;

                        // Fire event to remove from Graph
                        window.dispatchEvent(new CustomEvent('layer:delete-node', {
                            detail: {
                                nodeId: canvasId,
                                layerItemId: resolvedId
                            }
                        }));

                        // Remove from all groups
                        if (canvasId) {
                            groupService.removeNodeFromAllGroups(canvasId);
                        }

                        // Unload from Canvas Session mapping
                        if (canvasId) {
                            canvasSession.unloadItem(canvasId);
                        }

                        // Delete from LayerLibrary
                        const removed = layerLibrary.removeItem(resolvedId);

                        // FALLBACK: If LayerItem not found by resolvedId, try with canvas ID directly
                        if (!removed && canvasId !== resolvedId) {
                            const itemByOriginal = layerItems.find(item =>
                                (item.metadata as any)?.originalCanvasId === canvasId ||
                                (item.metadata as any)?.originalCanvasId === itemId
                            );
                            if (itemByOriginal) {
                                layerLibrary.removeItem(itemByOriginal.id);
                            }
                        }
                    }
                });

                // Clear selection after delete
                selectionService.clearSelection();
                forceUpdate();
                break;

            case 'ungroup-dissolve':
                // BUG-LG-021 FIX: UNGROUP - Löst Gruppe auf, Nodes werden zu "Ungrouped"
                // BUG-LG-022 FIX: Multi-Select Support für Ungroup
                if (contextMenu.itemType === 'group') {
                    const groupsToUngroup = isMultiSelect
                        ? allSelectedItems.filter(itemId => {
                            const item = layerItems.find(li => li.id === resolveLayerItemId(itemId));
                            return item?.type === 'group' || itemId.startsWith('group-');
                        })
                        : [contextMenu.itemId];

                    if (DEBUG) console.log(`[PHASE-7][HANDLERS] Ungrouping ${groupsToUngroup.length} group(s)`);

                    groupsToUngroup.forEach(groupItemId => {
                        const groupLayerItemId = resolveLayerItemId(groupItemId);
                        const canvasId = canvasSession.getCanvasIdForLayerItem(groupLayerItemId) || groupItemId;
                        const groupToUngroup = groupService.getGroup(canvasId);

                        if (groupToUngroup) {
                            const nodeCount = groupToUngroup.nodeIds?.length || 0;

                            // STEP 1: Get all node IDs BEFORE deletion
                            const nodeIds = groupService.getNodeIdsInGroup(canvasId);

                            // STEP 2: Remove each node individually (triggers syncGroupToLayerLibrary!)
                            nodeIds.forEach((nodeId: string) => {
                                groupService.removeNodeFromGroup(nodeId, canvasId);
                            });

                            // STEP 3: Delete group from Canvas (GroupService)
                            groupService.deleteGroup(canvasId, true);

                            // STEP 4: Delete group from LayerLibrary
                            layerLibrary.removeItem(groupLayerItemId);

                            // STEP 5: Trigger UI updates
                            eventBus.publish('logicgraph:groups-updated', {
                                groups: groupService.getAllGroups()
                            });

                            if (DEBUG) console.log(`[PHASE-7][HANDLERS] UNGROUP SUCCESS: ${nodeCount} nodes released`);
                        }
                    });

                    forceUpdate();
                }
                break;
        }

        // HYPOTHESE A FIX: Auto-close context menu after action completed
        onCloseContextMenu();
    }, [
        contextMenu,
        onCloseContextMenu,
        layerItems,
        canvasSession,
        layerLibrary,
        groupService,
        selectionService,
        eventBus,
        getSelectedItems,
        getSelectionCount,
        isItemSelected,
        resolveLayerItemId,
        handleLoadToCanvas,
        handleUnloadFromCanvas,
        forceUpdate
    ]);

    /**
     * Save inline name edit
     */
    const handleNameSave = React.useCallback((
        editingItemId: string | null,
        editedName: string,
        setEditingItemId: (id: string | null) => void,
        setEditedName: (name: string) => void
    ) => {
        if (!editingItemId || !editedName.trim()) {
            setEditingItemId(null);
            return;
        }

        if (DEBUG) console.log('[PHASE-7][HANDLERS] RENAME SAVE:', { editingItemId, editedName });

        const item = layerLibrary.getItem(editingItemId);
        if (!item) {
            setEditingItemId(null);
            return;
        }

        // Update LayerLibrary
        layerLibrary.updateItem(editingItemId, { name: editedName.trim() });

        // If item is on canvas, update canvas name
        if (item.type === 'group') {
            const canvasId = canvasSession.getCanvasIdForLayerItem(editingItemId);
            if (canvasId) {
                groupService.updateGroup(canvasId, { name: editedName.trim() });
                window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                    detail: { groups: groupService.getAllGroups(), nodes: [] }
                }));
            }
        }

        setEditingItemId(null);
        setEditedName('');
        forceUpdate();

        if (DEBUG) console.log('[PHASE-7][HANDLERS] RENAME SUCCESS:', editedName.trim());
    }, [layerLibrary, canvasSession, groupService, forceUpdate]);

    /**
     * Cancel inline name edit
     */
    const handleNameCancel = React.useCallback((
        setEditingItemId: (id: string | null) => void,
        setEditedName: (name: string) => void
    ) => {
        if (DEBUG) console.log('[PHASE-7][HANDLERS] RENAME CANCEL');
        setEditingItemId(null);
        setEditedName('');
    }, []);

    return {
        handleLoadToCanvas,
        handleUnloadFromCanvas,
        handleContextMenuAction,
        handleNameSave,
        handleNameCancel
    };
}
