/**
 * useLayersPanelSelection - Selection Logic Manager für LayersPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_HOOK_LAYERS_PANEL_SELECTION__?: boolean;
    __TRIGGER_HOOK_LAYERS_PANEL_SELECTION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_LAYERS_PANEL_SELECTION__ ?? (window as any).LayersPanelDebug?.isEnabled?.('SELECTION') ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Item Click]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ handleItemClick()       │ → Check modifier keys
 *   └──────────┬──────────────┘
 *          │
 *     ┌────┴────┬────────────────┐
 *     ▼         ▼                ▼
 *   [Ctrl]   [Shift]         [Normal]
 *     │         │                │
 *     ▼         ▼                ▼
 *   Toggle   Range Select    Single Select
 *   Item     (lastSelected   (clear prev)
 *            → clicked)
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ SelectionService        │ → selectNode/selectGroup/clearSelection
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus Publish        │ → layer:node-selected / layer:group-selected
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Multi-Select (Ctrl+Click): Toggle einzelne Items
 * - Range-Select (Shift+Click): Alle Items zwischen lastSelected und clicked
 * - Single-Select (Normal Click): Clear previous + select clicked
 * - Correct ID resolution: Canvas ID vs Layer ID (BUG-LG-022)
 * 
 * @version 1.0.0 (2025-11-29)
 * @author GameForge Studio AI Architect
 */

import React from 'react';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { EventBus } from '../../../ecs/EventBus';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';
import type { NodeBase } from '../../../graph/NodeBase';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

// Register trigger callback
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-layers-panel-selection', () => {
    console.log('[useLayersPanelSelection] 🎯 TRIGGERED - React Hook for selection logic');
  });
}

interface Group {
    id: string;
    nodeIds?: string[];
}

interface UseLayersPanelSelectionProps {
    groups: Group[];
    nodes: NodeBase[];
    layerItems: LayerItem[];
    canvasSession: CanvasSessionService;
    layerLibrary: LayerLibraryService;
    eventBus: EventBus;
}

interface UseLayersPanelSelectionReturn {
    handleItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
    getSelectedItems: () => string[];
    isItemSelected: (id: string) => boolean;
    getSelectionCount: () => number;
    lastSelectedId: string | null;
}

/**
 * Custom Hook: Manages all selection logic for LayersPanel component.
 * 
 * Selection Modes:
 * - Ctrl/Cmd+Click: Toggle item in selection (multi-select)
 * - Shift+Click: Range select from lastSelectedId to clicked item
 * - Normal Click: Single select (clear previous selection)
 * 
 * @param props - Configuration for selection handlers
 */
export function useLayersPanelSelection(props: UseLayersPanelSelectionProps): UseLayersPanelSelectionReturn {
    const {
        groups,
        nodes,
        layerItems,
        canvasSession,
        layerLibrary,
        eventBus
    } = props;

    // Calculate unloadedGroups and ungroupedNodeIds internally (same logic as LayersPanel.tsx useMemo)
    const unloadedGroups = React.useMemo(() => {
        return layerItems.filter(item =>
            item.type === 'group' && !canvasSession.isLoaded(item.id)
        );
    }, [layerItems, canvasSession]);

    const ungroupedNodeIds = React.useMemo(() => {
        const groupedNodeIds = new Set<string>();
        groups.forEach(g => {
            const nodeIds = (g as any).nodeIds || [];
            nodeIds.forEach((id: string) => groupedNodeIds.add(id));
        });
        layerItems.filter(item => item.type === 'group').forEach(item => {
            if ((item.metadata as any)?.groupData) {
                const groupData = (item.metadata as any).groupData;
                (groupData.nodeIds || []).forEach((nodeId: string) => groupedNodeIds.add(nodeId));
                (groupData.canvasNodeIds || []).forEach((nodeId: string) => groupedNodeIds.add(nodeId));
            }
        });
        const allNodeIds = new Set(nodes.map(n => n.id));
        layerItems.filter(item => item.type === 'node').forEach(item => allNodeIds.add(item.id));
        return Array.from(allNodeIds).filter(id => !groupedNodeIds.has(id));
    }, [groups, nodes, layerItems]);

    // BUG-LG-022 FIX: Use LogicGraphSelectionService instead of local state
    const selectionService = LogicGraphSelectionService.getInstance();
    const [lastSelectedId, setLastSelectedId] = React.useState<string | null>(null);

    // Helper functions to access selection service
    const getSelectedItems = (): string[] => {
        const selectedNodes = Array.from(selectionService.getSelectedNodes());
        const selectedGroups = Array.from(selectionService.getSelectedGroups());
        return [...selectedNodes, ...selectedGroups];
    };

    const isItemSelected = (id: string): boolean => {
        return selectionService.isSelected(id);
    };

    const getSelectionCount = (): number => {
        return selectionService.getSelectionCount();
    };

    /**
     * BUG-LG-022 FIX: Build flat list of all selectable IDs for range selection.
     * CRITICAL: Use SAME ID logic as onClick handlers (selectionId, not raw id)!
     */
    const buildSelectableIdsList = React.useCallback((): string[] => {
        const allSelectableIds: string[] = [];

        // 1. Unloaded Groups (LayerItem IDs)
        unloadedGroups.forEach(item => allSelectableIds.push(item.id));

        // 2. Ungrouped Nodes (resolve to selectionId: Canvas ID if loaded, else LayerItem ID)
        ungroupedNodeIds.forEach(nodeId => {
            const canvasNode = nodes.find(n => n.id === nodeId);
            const layerItemId = canvasSession.getLayerIdForCanvasItem(nodeId);
            const isLoaded = layerItemId ? canvasSession.isLoaded(layerItemId) : !!canvasNode;
            // BUG-LG-022 FIX: Use EXACT SAME logic as click handlers
            const selectionId = isLoaded && canvasNode ? canvasNode.id : (layerItemId || nodeId);
            allSelectableIds.push(selectionId);
        });

        // 3. Groups + their nodes (Canvas IDs for loaded groups, layerItemId for nodes)
        groups.forEach(g => {
            allSelectableIds.push(g.id); // Group ID (Canvas ID)
            (g.nodeIds || []).forEach(nodeId => {
                const canvasNode = nodes.find(n => n.id === nodeId);
                const layerItemId = canvasSession.getLayerIdForCanvasItem(nodeId);
                const isLoaded = layerItemId ? canvasSession.isLoaded(layerItemId) : !!canvasNode;
                // BUG-LG-022 FIX: Use EXACT SAME logic as click handlers
                const selectionId = isLoaded && canvasNode ? canvasNode.id : (layerItemId || nodeId);
                allSelectableIds.push(selectionId);
            });
        });

        return allSelectableIds;
    }, [groups, nodes, unloadedGroups, ungroupedNodeIds, canvasSession]);

    /**
     * Handle item click (node or group).
     * HOTKEY FIX: STRG+LMB = Toggle einzelne Items, Shift+LMB = Range Select
     */
    const handleItemClick = React.useCallback((id: string, isGroup: boolean, e: React.MouseEvent) => {
        e.stopPropagation();
        
        const allSelectableIds = buildSelectableIdsList();

        if (e.ctrlKey || e.metaKey) {
            // STRG+LMB / CMD+LMB: Toggle einzelnes Item
            const wasSelected = selectionService.isSelected(id);
            console.log('[SELECTION] CTRL+Click:', { id, isGroup, wasSelected, selectedBefore: getSelectedItems() });
            
            if (wasSelected) {
                // Remove from selection
                if (isGroup) {
                    selectionService.deselectGroup(id);
                } else {
                    selectionService.deselectNode(id);
                }
                console.log('[SELECTION] Deselected:', id, 'selectedAfter:', getSelectedItems());
            } else {
                // Add to selection
                if (isGroup) {
                    selectionService.selectGroup(id, false);
                } else {
                    selectionService.selectNode(id, false);
                }
                console.log('[SELECTION] Selected (multi):', id, 'selectedAfter:', getSelectedItems());
            }
            setLastSelectedId(id); // Update last selected for future range
        } else if (e.shiftKey && lastSelectedId) {
            // Shift+LMB: Range Select (von lastSelectedId bis id)
            const startIndex = allSelectableIds.indexOf(lastSelectedId);
            const endIndex = allSelectableIds.indexOf(id);

            if (startIndex !== -1 && endIndex !== -1) {
                const minIdx = Math.min(startIndex, endIndex);
                const maxIdx = Math.max(startIndex, endIndex);
                const rangeIds = allSelectableIds.slice(minIdx, maxIdx + 1);

                // BUG-LG-022 FIX: Use selectionService to select range
                selectionService.clearSelection(); // Clear previous
                rangeIds.forEach(rangeId => {
                    // Determine if ID is group or node
                    if (rangeId.startsWith('group-')) {
                        selectionService.selectGroup(rangeId, false);
                    } else {
                        selectionService.selectNode(rangeId, false);
                    }
                });
            } else {
                // Fallback: just select the clicked item
                if (isGroup) {
                    selectionService.selectGroup(id, true);
                } else {
                    selectionService.selectNode(id, true);
                }
                setLastSelectedId(id);
            }
        } else {
            // Single select (no modifier)
            if (isGroup) {
                selectionService.selectGroup(id, true); // true = clear previous
            } else {
                selectionService.selectNode(id, true);
            }
            setLastSelectedId(id);
        }

        // PHASE 5: Notify Inspector via EventBus (nicht DOM events!)
        // BUGFIX: `id` kann Canvas ID oder Layer ID sein - resolve Layer ID!
        if (!isGroup) {
            // Try direct LayerItem lookup first
            let layerItem = layerLibrary.getItem(id);
            let layerItemId = id;

            // If not found, id might be Canvas ID → resolve Layer ID
            if (!layerItem) {
                const resolvedLayerId = canvasSession.getLayerIdForCanvasItem(id);
                if (resolvedLayerId) {
                    layerItem = layerLibrary.getItem(resolvedLayerId);
                    layerItemId = resolvedLayerId;
                }
            }

            if (layerItem) {
                eventBus.publish('layer:node-selected', { nodeId: layerItemId, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey });

                // FEATURE: Trigger Canvas Selection Highlight
                const canvasId = canvasSession.getCanvasIdForLayerItem(layerItemId);
                if (canvasId) {
                    const clearPrevious = !(e.ctrlKey || e.metaKey || e.shiftKey);
                    selectionService.selectNode(canvasId, clearPrevious);
                }
            }

            // Legacy: Behalte DOM event für alte Listener
            window.dispatchEvent(new CustomEvent('layer:node-selected', { detail: { nodeId: id, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey } }));
        } else {
            // Try direct LayerItem lookup first
            let layerItem = layerLibrary.getItem(id);
            let layerItemId = id;

            // If not found, id might be Canvas ID → resolve Layer ID
            if (!layerItem) {
                const resolvedLayerId = canvasSession.getLayerIdForCanvasItem(id);
                if (resolvedLayerId) {
                    layerItem = layerLibrary.getItem(resolvedLayerId);
                    layerItemId = resolvedLayerId;
                }
            }

            if (layerItem) {
                eventBus.publish('layer:group-selected', { groupId: layerItemId, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey });
            }

            // Legacy: Behalte DOM event für alte Listener
            window.dispatchEvent(new CustomEvent('layer:group-selected', { detail: { groupId: id, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey } }));
        }
    }, [lastSelectedId, selectionService, buildSelectableIdsList, canvasSession, layerLibrary, eventBus]);

    // Debug: Register snapshot for DebugRegistry
    React.useEffect(() => {
        if ((window as any).LayersPanelDebug) {
            (window as any).LayersPanelDebug.registerSnapshot?.('selection', () => ({
                selectedItems: getSelectedItems(),
                lastSelectedId,
                selectionCount: getSelectionCount()
            }));
        }
    }, [lastSelectedId]);

    return {
        handleItemClick,
        getSelectedItems,
        isItemSelected,
        getSelectionCount,
        lastSelectedId
    };
}
