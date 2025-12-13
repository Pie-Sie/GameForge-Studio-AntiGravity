/**
 * LayersPanelActionsService
 * 
 * Handles user actions in LayersPanel:
 * - Load/Unload items from Canvas
 * - Delete items (permanent)
 * - Rename items
 * - Drag & Drop operations
 * 
 * Delegates to:
 * - CanvasSessionService (load/unload)
 * - LayerLibraryService (delete)
 * - LogicGraphGroupService (group operations)
 */

import { CanvasSessionService } from '../logicgraph/CanvasSessionService';
import { LayerLibraryService } from '../logicgraph/LayerLibraryService';
import { LogicGraphGroupService } from '../logicgraph/LogicGraphGroupService';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export class LayersPanelActionsService {
    private static instance: LayersPanelActionsService | null = null;

    private canvasSession: CanvasSessionService;
    private layerLibrary: LayerLibraryService;
    private groupService: LogicGraphGroupService;
    private eventBus: EventBus;

    private constructor() {
        this.canvasSession = CanvasSessionService.getInstance();
        this.layerLibrary = LayerLibraryService.getInstance();
        this.groupService = LogicGraphGroupService.getInstance();
        this.eventBus = EventBus.getInstance();

        // PHASE 0.10.5: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('layers-panel-actions', () => {
            console.log('[LayersPanelActions] 🎯 TRIGGERED - State:', {
                hasCanvasSession: !!this.canvasSession,
                hasLayerLibrary: !!this.layerLibrary,
                hasGroupService: !!this.groupService
            });
        });
    }

    public static getInstance(): LayersPanelActionsService {
        if (!this.instance) {
            this.instance = new LayersPanelActionsService();
        }
        return this.instance;
    }

    // ============================================================================
    // LOAD / UNLOAD
    // ============================================================================

    /**
     * Load item from LayerLibrary to Canvas
     */
    public loadToCanvas(layerItemId: string): boolean {
        console.log(`[LayersPanelActions] loadToCanvas: ${layerItemId}`);

        // Check if already loaded
        if (this.canvasSession.isLoaded(layerItemId)) {
            console.warn(`[LayersPanelActions] Item already loaded: ${layerItemId}`);
            return false;
        }

        // Check canvasStatus and reset if stale
        const item = this.layerLibrary.getItem(layerItemId);
        if (item && item.canvasStatus === 'loaded') {
            console.log(`[LayersPanelActions] Resetting stale canvasStatus for: ${layerItemId}`);
            this.layerLibrary.markAsUnloaded(layerItemId);
        }

        // Load via CanvasSession
        const loadedItem = this.canvasSession.loadItem(layerItemId);
        
        if (loadedItem) {
            console.log(`[LayersPanelActions] ✓ Loaded item: ${layerItemId}`);
            return true;
        } else {
            console.error(`[LayersPanelActions] Failed to load item: ${layerItemId}`);
            return false;
        }
    }

    /**
     * Unload item from Canvas (keep in LayerLibrary)
     */
    public unloadFromCanvas(layerItemId: string): boolean {
        console.log(`[LayersPanelActions] unloadFromCanvas: ${layerItemId}`);

        const canvasId = this.canvasSession.getCanvasIdForLayerItem(layerItemId);
        if (!canvasId) {
            console.warn(`[LayersPanelActions] Item not loaded on canvas: ${layerItemId}`);
            return false;
        }

        const success = this.canvasSession.unloadItem(canvasId);
        
        if (success) {
            console.log(`[LayersPanelActions] ✓ Unloaded item: ${layerItemId}`);
        } else {
            console.error(`[LayersPanelActions] Failed to unload item: ${layerItemId}`);
        }

        return success;
    }

    /**
     * Unload GROUP from Canvas
     * For groups, we use deleteGroup (not unloadItem) to properly remove from GroupService
     */
    public unloadGroupFromCanvas(layerItemId: string): boolean {
        console.log(`[LayersPanelActions] unloadGroupFromCanvas: ${layerItemId}`);

        const canvasId = this.canvasSession.getCanvasIdForLayerItem(layerItemId);
        if (!canvasId) {
            console.warn(`[LayersPanelActions] Group not loaded on canvas: ${layerItemId}`);
            return false;
        }

        // Delete group from GroupService (this removes from canvas)
        this.groupService.deleteGroup(canvasId, false); // false = don't delete nodes
        console.log(`[LayersPanelActions] ✓ Unloaded group: ${layerItemId}`);
        
        return true;
    }

    // ============================================================================
    // DELETE (PERMANENT)
    // ============================================================================

    /**
     * Delete items permanently (from Canvas AND LayerLibrary)
     */
    public deleteItems(itemIds: string[]): void {
        console.log('[LayersPanelActions] Starting permanent delete for:', itemIds);

        itemIds.forEach(itemId => {
            this.deleteItem(itemId);
        });
    }

    private deleteItem(itemId: string): void {
        // Resolve LayerItem ID
        const layerItemId = this.resolveLayerItemId(itemId);
        console.log(`[LayersPanelActions DELETE] itemId=${itemId} → layerItemId=${layerItemId}`);

        const item = this.layerLibrary.getItem(layerItemId);
        const isGroup = item?.type === 'group' || itemId.startsWith('group-');

        if (isGroup) {
            this.deleteGroup(layerItemId, itemId);
        } else {
            this.deleteNode(layerItemId, itemId);
        }
    }

    private deleteGroup(layerItemId: string, originalId: string): void {
        // 1. Delete from Canvas (GroupService)
        const canvasId = this.canvasSession.getCanvasIdForLayerItem(layerItemId) || originalId;
        this.groupService.deleteGroup(canvasId, false); // false = don't delete nodes inside
        console.log(`[LayersPanelActions DELETE] Deleted group from GroupService: ${canvasId}`);

        // 2. Delete from LayerLibrary (persistent)
        const removed = this.layerLibrary.removeItem(layerItemId);
        console.log(`[LayersPanelActions DELETE] LayerLibrary.removeItem(${layerItemId}) = ${removed}`);
    }

    private deleteNode(layerItemId: string, originalId: string): void {
        // 1. Get Canvas ID for removal
        const canvasId = this.canvasSession.getCanvasIdForLayerItem(layerItemId) || originalId;
        console.log(`[LayersPanelActions DELETE] Node canvasId=${canvasId}`);

        // 2. Fire event to remove from Graph (LogicGraphPanel listens)
        window.dispatchEvent(new CustomEvent('layer:delete-node', {
            detail: {
                nodeId: canvasId,
                layerItemId
            }
        }));

        // 3. Unload from Canvas Session mapping
        if (canvasId) {
            this.canvasSession.unloadItem(canvasId);
        }

        // 4. Delete from LayerLibrary (persistent)
        const removed = this.layerLibrary.removeItem(layerItemId);
        console.log(`[LayersPanelActions DELETE] LayerLibrary.removeItem(${layerItemId}) = ${removed}`);

        // 5. FALLBACK: Try to find by originalCanvasId in metadata
        if (!removed && canvasId !== layerItemId) {
            const allItems = this.layerLibrary.getAllItems();
            const itemByOriginal = allItems.find(item =>
                (item.metadata as any)?.originalCanvasId === canvasId ||
                (item.metadata as any)?.originalCanvasId === originalId
            );
            if (itemByOriginal) {
                const fallbackRemoved = this.layerLibrary.removeItem(itemByOriginal.id);
                console.log(`[LayersPanelActions DELETE] FALLBACK: LayerLibrary.removeItem(${itemByOriginal.id}) = ${fallbackRemoved}`);
            }
        }
    }

    // ============================================================================
    // RENAME
    // ============================================================================

    public renameGroup(layerItemId: string): void {
        const canvasId = this.canvasSession.getCanvasIdForLayerItem(layerItemId) || layerItemId;
        window.dispatchEvent(new CustomEvent('layer:rename-group', { detail: { groupId: canvasId } }));
    }

    public renameNode(layerItemId: string): void {
        // TODO: Implement node rename
        console.log('[LayersPanelActions] Node rename not yet implemented');
    }

    // ============================================================================
    // DRAG & DROP
    // ============================================================================

    public handleNodeDropToGroup(nodeId: string, groupId: string): void {
        window.dispatchEvent(new CustomEvent('layer:node-dropped-to-group', {
            detail: { nodeId, groupId }
        }));
    }

    public handleGroupDropToGroup(childGroupId: string, parentGroupId: string): void {
        window.dispatchEvent(new CustomEvent('layer:group-dropped-to-group', {
            detail: { childGroupId, parentGroupId }
        }));
    }

    public handleGroupDropToCanvas(groupId: string): void {
        window.dispatchEvent(new CustomEvent('layer:group-dropped-to-canvas', {
            detail: { groupId }
        }));
    }

    // ============================================================================
    // HELPERS
    // ============================================================================

    private resolveLayerItemId(itemId: string): string {
        // First check if it's a LayerItem ID directly
        const layerItem = this.layerLibrary.getItem(itemId);
        if (layerItem) return itemId;

        // Otherwise try to get LayerItem ID from Canvas mapping
        const layerIdFromCanvas = this.canvasSession.getLayerIdForCanvasItem(itemId);
        return layerIdFromCanvas || itemId;
    }
}
