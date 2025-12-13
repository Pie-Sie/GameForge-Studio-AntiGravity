/**
 * LayersPanelComputationService
 * 
 * Computes derived data for LayersPanel:
 * - Ungrouped nodes (nodes not in any group)
 * - Unloaded groups (groups in LayerLibrary but not on Canvas)
 * - Selectable items list (for range selection)
 * 
 * BUGFIX: Considers BOTH Canvas groups AND LayerLibrary groups
 * to prevent nodes showing as "ungrouped" when their parent group is unloaded
 */

import { NodeBase } from '../../graph/NodeBase';
import { LayerItem } from '../logicgraph/types/LayerLibrary.types';
import { isGroupMetadata } from '../logicgraph/types/LayerLibrary.types';
import { CanvasSessionService } from '../logicgraph/CanvasSessionService';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

interface Group {
    id: string;
    nodeIds?: string[];
}

export class LayersPanelComputationService {
    private static instance: LayersPanelComputationService | null = null;

    private canvasSession: CanvasSessionService;

    private constructor() {
        this.canvasSession = CanvasSessionService.getInstance();

        // PHASE 0.10.6: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('layers-panel-computation', () => {
            console.log('[LayersPanelComputation] 🎯 TRIGGERED - State:', {
                hasCanvasSession: !!this.canvasSession
            });
        });
    }

    public static getInstance(): LayersPanelComputationService {
        if (!this.instance) {
            this.instance = new LayersPanelComputationService();
        }
        return this.instance;
    }

    // ============================================================================
    // UNGROUPED NODES COMPUTATION
    // ============================================================================

    /**
     * Compute ungrouped nodes from BOTH canvas AND layer library
     * 
     * BUGFIX LG-ARCH-4: Also check LayerLibrary groups (including unloaded groups!)
     * to prevent nodes showing as "ungrouped" after F5 when their parent group is not yet loaded
     */
    public computeUngroupedNodes(
        groups: Group[],
        nodes: NodeBase[],
        layerItems: LayerItem[]
    ): string[] {
        // Step 1: Collect all node IDs that are in any group (Canvas OR LayerLibrary)
        const groupedNodeIds = new Set<string>();

        // 1a: From loaded Canvas groups
        groups.forEach(g => {
            const nodeIds = g.nodeIds || [];
            nodeIds.forEach((id: string) => groupedNodeIds.add(id));
        });

        // 1b: From LayerLibrary groups (including unloaded groups!)
        // This ensures nodes don't show as "ungrouped" when their parent group is not loaded yet
        layerItems.filter(item => item.type === 'group').forEach(item => {
            if (isGroupMetadata(item.metadata)) {
                const groupData = item.metadata.groupData;
                // Add Layer Node IDs
                (groupData.nodeIds || []).forEach((layerNodeId: string) => {
                    groupedNodeIds.add(layerNodeId);
                    // Mapping auf Canvas ID ergänzen falls geladen
                    const mappedCanvasId = this.canvasSession.getCanvasIdForLayerItem(layerNodeId);
                    if (mappedCanvasId) {
                        groupedNodeIds.add(mappedCanvasId);
                    }
                });
                // Add eventuell persistierte Canvas IDs direkt
                (groupData.canvasNodeIds || []).forEach((nodeId: string) => groupedNodeIds.add(nodeId));
            }
        });

        // Step 2: Build unified list of ungrouped nodes (Canvas + LayerLibrary)
        const result: string[] = [];
        const seenIds = new Set<string>();

        // 2a: Canvas nodes that are not in any group
        nodes.forEach(n => {
            if (!groupedNodeIds.has(n.id)) {
                result.push(n.id);
                seenIds.add(n.id);
                // Also track by layer ID if available
                const layerId = this.canvasSession.getLayerIdForCanvasItem(n.id);
                if (layerId) seenIds.add(layerId);
            }
        });

        // 2b: LayerLibrary items that are not on canvas and not in any group
        layerItems.filter(item => item.type === 'node').forEach(item => {
            const canvasId = this.canvasSession.getCanvasIdForLayerItem(item.id);

            // Skip if already added or in a group
            if (seenIds.has(item.id) || seenIds.has(canvasId || '')) return;
            if (groupedNodeIds.has(item.id) || (canvasId && groupedNodeIds.has(canvasId))) return;

            // BUGFIX LG-ARCH-4: Skip legacy/migrated nodes (they have legacyId property)
            // These are old nodes from deprecated storage and should not appear in the UI
            if (this.isLegacyNode(item)) return;

            result.push(item.id);
            seenIds.add(item.id);
        });

        return result;
    }

    // ============================================================================
    // UNLOADED GROUPS COMPUTATION
    // ============================================================================

    /**
     * Compute unloaded groups from LayerLibrary
     */
    public computeUnloadedGroups(
        groups: Group[],
        layerItems: LayerItem[]
    ): LayerItem[] {
        const loadedGroupIds = new Set(groups.map(g => g.id));

        // Get all group LayerItems that are NOT currently loaded on canvas
        return layerItems
            .filter(item => item.type === 'group')
            .filter(item => {
                // Check if this group is already on canvas
                const canvasId = this.canvasSession.getCanvasIdForLayerItem(item.id);
                if (canvasId && loadedGroupIds.has(canvasId)) return false;

                // Also check by LayerItem ID directly
                if (loadedGroupIds.has(item.id)) return false;

                return true;
            });
    }

    // ============================================================================
    // SELECTABLE ITEMS LIST
    // ============================================================================

    /**
     * Build flat list of all selectable IDs for range selection
     */
    public buildSelectableIdsList(
        unloadedGroups: LayerItem[],
        ungroupedNodeIds: string[],
        groups: Group[]
    ): string[] {
        const allSelectableIds: string[] = [];

        // 1. Unloaded Groups
        unloadedGroups.forEach(item => allSelectableIds.push(item.id));

        // 2. Ungrouped Nodes
        ungroupedNodeIds.forEach(id => allSelectableIds.push(id));

        // 3. Groups + their nodes
        groups.forEach(g => {
            allSelectableIds.push(g.id);
            (g.nodeIds || []).forEach(nId => allSelectableIds.push(nId));
        });

        return allSelectableIds;
    }

    // ============================================================================
    // HELPER METHODS
    // ============================================================================

    /**
     * Check if a LayerItem is a legacy/migrated node that should be filtered out
     * Legacy nodes have:
     * - Name starting with "Migrated:"
     * - metadata.properties.legacyId set
     */
    private isLegacyNode(item: LayerItem): boolean {
        // Check name prefix
        if (item.name && item.name.startsWith('Migrated:')) {
            return true;
        }

        // Check for legacyId in metadata properties
        if (item.metadata && 'properties' in item.metadata) {
            const properties = (item.metadata as any).properties;
            if (properties && properties.legacyId) {
                return true;
            }
        }

        return false;
    }
}
