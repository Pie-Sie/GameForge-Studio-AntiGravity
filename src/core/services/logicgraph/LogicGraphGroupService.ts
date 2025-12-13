/**
 * LogicGraphGroupService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_GROUP_SERVICE__?: boolean;
    __TRIGGER_LG_GROUP_SERVICE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_GROUP_SERVICE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Creates Group / Selects Nodes + Press G]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createGroup(options)    │ → Calculates bounds from selected nodes
 *   └──────────┬──────────────┘        → Assigns nodeIds to group
 *          │                            → Saves to localStorage
 *          ▼
 *   ┌─────────────────────────┐
 *   │ addNodeToGroup(nId,gId) │ → Updates group.nodeIds[]
 *   └──────────┬──────────────┘        → Publishes 'group:node-added'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ toggleCollapse(groupId) │ → collapsed=true: 200x40px title bar
 *   └──────────┬──────────────┘        → collapsed=false: restore bounds
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ toggleLock(groupId)     │ → locked=true: prevent node edit/delete
 *   └─────────────────────────┘        → Still allows drag
 * 
 * Key Features:
 * - Group CRUD (Create, Read, Update, Delete)
 * - Hierarchy (parent/child relationships)
 * - Lock mechanism (locked groups prevent edit/delete)
 * - Persistent node membership (nodeIds array)
 * - localStorage persistence per project
 */

import { EventBus } from '../../ecs/EventBus';
import { Graph } from '../../graph/Graph';
import { NodeBase } from '../../graph/NodeBase';
import { LogicGraphPositioningService } from './LogicGraphPositioningService';
import { CollisionDetectionService } from './CollisionDetectionService';
import { LayerLibraryService } from './LayerLibraryService';
import { CanvasSessionService } from './CanvasSessionService';
import { GroupBoundsService } from './GroupBoundsService';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * Group interface - represents a Logic Graph grouping frame
 */
export interface Group {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
    note?: string;
    hidden?: boolean;
    locked?: boolean;
    collapsed?: boolean; // FEATURE 6 (2025-11-20): Hide nodes, show only name bar
    originalWidth?: number; // BUGFIX (2025-11-22): Store width before collapse to restore on expand
    originalHeight?: number; // BUGFIX (2025-11-22): Store height before collapse to restore on expand
    originalY?: number; // BUGFIX PHASE 5 (2025-11-27): Store Y before collapse to restore on expand (Titlebar Position consistency)
    originalX?: number; // BUGFIX (2025-11-27): Store X before collapse to keep Titlebar centered (prevents horizontal jump)
    nodeOffsets?: Record<string, {dx: number, dy: number, width?: number, height?: number, absX?: number, absY?: number}>; // FIX 48: Store actual dimensions + absolute positions
    parentId?: string;
    nodeIds?: string[]; // Persistent node membership (NOT calculated dynamically!)
}

/**
 * LogicGraphGroupService
 * 
 * Manages Logic Graph groups (frames) with CRUD operations, hierarchy, and lock mechanism.
 * 
 * **Responsibilities:**
 * - Group CRUD (Create, Read, Update, Delete)
 * - Group hierarchy (parent/child relationships)
 * - Lock mechanism (locked groups prevent node edit/delete but allow drag)
 * - Persistent node membership (nodeIds array)
 * - Overlap detection & validation
 * - localStorage persistence per project
 * 
 * **Pattern:** Singleton
 * 
 * @example
 * ```typescript
 * const service = LogicGraphGroupService.getInstance();
 * const group = service.createGroup({ name: 'My Group', x: 100, y: 100, width: 400, height: 300 });
 * service.addNodeToGroup('node-123', group.id);
 * service.toggleLock(group.id); // Lock group
 * ```
 */
export class LogicGraphGroupService {
    private static instance: LogicGraphGroupService | null = null;
    
    private groups: Map<string, Group> = new Map();
    private eventBus: EventBus;
    private currentProjectId: string | null = null;
    private injectedStorage: Storage | null = null; // For testing: inject a mock
    // Track all nodeIds that belong to currently collapsed groups for fast visibility checks
    private collapsedNodeIds: Set<string> = new Set();
    // Suppress write-through sync when groups are created during LayerLibrary load
    private suppressLibrarySync: boolean = false;
    
    // TEMP SELECTION GROUP ARCHITECTURE (2025-12-10)
    // Multi-select creates an invisible temporary group to leverage existing group-drag logic
    private static readonly TEMP_SELECTION_GROUP_ID = '__temp_selection_group__';
    private tempGroupNodeIds: Set<string> = new Set(); // Track temp group nodes for fast lookup
    
    // Resolve storage (use injected if available, else resolve globally)
    private getStorage(): Storage | null {
        if (this.injectedStorage) {
            return this.injectedStorage;
        }
        
        // Prefer explicit Node global (Jest sets global.localStorage)
        try {
            const g: any = (global as any);
            if (g && g.localStorage && typeof g.localStorage.setItem === 'function' && typeof g.localStorage.getItem === 'function') {
                return g.localStorage as Storage;
            }
        } catch { /* ignore */ }

        // Fallback: globalThis (often window in jsdom)
        try {
            const gt: any = (globalThis as any);
            if (gt && gt.localStorage && typeof gt.localStorage.setItem === 'function' && typeof gt.localStorage.getItem === 'function') {
                return gt.localStorage as Storage;
            }
        } catch { /* ignore */ }

        // Fallback: window (browser/jsdom)
        try {
            const w: any = (window as any);
            if (w && w.localStorage && typeof w.localStorage.setItem === 'function' && typeof w.localStorage.getItem === 'function') {
                return w.localStorage as Storage;
            }
        } catch { /* ignore */ }

        return null;
    }
    
    /**
     * Inject a custom storage for testing purposes
     * @param storage - Storage implementation
     */
    public setStorage(storage: Storage | null): void {
        this.injectedStorage = storage;
    }
    
    // Event listener references for cleanup
    private layerGroupItemsListener: ((event: any) => void) | null = null;
    private layerGroupGroupsListener: ((event: any) => void) | null = null;
    private layerDeleteGroupListener: ((event: any) => void) | null = null;
    // BUGFIX (2025-11-22): layerToggleLockListener removed - handled in useLogicGraphHandlers
    private layerRenameGroupListener: ((event: any) => void) | null = null;
    
    /**
     * Private constructor (Singleton pattern)
     */
    private constructor() {
        this.eventBus = EventBus.getInstance();
        // NOTE: do not cache storage; resolve on each use to honor Jest mocks
        this.initializeEventListeners();
        
        if (DEBUG()) console.log('[LGGroupService] Initialized');
        
        // TRIGGER CALLBACK SYSTEM: Registriere Callback beim DataflowServiceRegistry
        DataflowServiceRegistry.registerTriggerCallback('lg-group-service', () => {
            console.log('[LGGroupService] 🎯 TRIGGERED - Current State:', {
                timestamp: new Date().toISOString(),
                groupCount: this.groups.size,
                groups: Array.from(this.groups.values()).map(g => ({
                    id: g.id,
                    name: g.name,
                    nodeCount: g.nodeIds?.length ?? 0,
                    collapsed: g.collapsed,
                    locked: g.locked
                })),
                currentProjectId: this.currentProjectId,
                collapsedNodeIds: this.collapsedNodeIds.size,
                suppressLibrarySync: this.suppressLibrarySync
            });
        });

        // EXAMPLE FLOW: Demonstriert Gruppen-CRUD mit Mock-Szenario
        DataflowServiceRegistry.registerExampleCallback('lg-group-service', async () => {
            console.log('[LGGroupService] 🧪 EXAMPLE FLOW - Starting group operations demo...');
            
            try {
                // Step 1: Get current groups
                const existingGroups = this.getAllGroups();
                console.log('[LGGroupService] 🧪 Step 1 - Existing groups:', existingGroups.length);
                
                // Step 2: Create example group (suppress sync to LayerLibrary for test)
                this.setSuppressLibrarySync(true);
                const exampleGroup = this.createGroup({
                    name: '🧪 Example Test Group',
                    x: 100,
                    y: 100,
                    width: 400,
                    height: 300,
                    nodeIds: [] // Empty - no real nodes needed for test
                });
                this.setSuppressLibrarySync(false);
                
                console.log('[LGGroupService] 🧪 Step 2 - Created group:', {
                    id: exampleGroup.id,
                    name: exampleGroup.name,
                    suppressedLayerSync: true
                });
                
                // Step 3: Update group (add note)
                this.setSuppressLibrarySync(true);
                this.updateGroup(exampleGroup.id, {
                    note: 'Created by Example Flow Test',
                    locked: false
                });
                this.setSuppressLibrarySync(false);
                console.log('[LGGroupService] 🧪 Step 3 - Updated group with note');
                
                // Step 4: Test getGroup
                const fetchedGroup = this.getGroup(exampleGroup.id);
                console.log('[LGGroupService] 🧪 Step 4 - Fetched group:', !!fetchedGroup);
                
                // Step 5: Clean up - delete the test group (no LayerLibrary item was created)
                await new Promise(resolve => setTimeout(resolve, 200)); // Small delay for visual feedback
                this.deleteGroup(exampleGroup.id);
                console.log('[LGGroupService] 🧪 Step 5 - Cleaned up test group');
                
                // Final state
                const finalGroups = this.getAllGroups();
                console.log('[LGGroupService] ✅ EXAMPLE FLOW COMPLETE:', {
                    initialGroupCount: existingGroups.length,
                    finalGroupCount: finalGroups.length,
                    testPassed: existingGroups.length === finalGroups.length
                });
                
                return { 
                    success: true, 
                    initialCount: existingGroups.length,
                    finalCount: finalGroups.length
                };
            } catch (error) {
                this.setSuppressLibrarySync(false); // Ensure sync is re-enabled on error
                console.error('[LGGroupService] ❌ EXAMPLE FLOW ERROR:', error);
                return { success: false, error: String(error) };
            }
        });
    }
    
    /**
     * Get singleton instance
     */
    public static getInstance(): LogicGraphGroupService {
        if (!LogicGraphGroupService.instance) {
            LogicGraphGroupService.instance = new LogicGraphGroupService();
        }
        return LogicGraphGroupService.instance;
    }
    
    /**
     * Reset singleton (for testing purposes)
     */
    public static resetInstance(): void {
        if (LogicGraphGroupService.instance) {
            LogicGraphGroupService.instance.cleanup();
            LogicGraphGroupService.instance = null;
        }
    }
    
    /**
     * Enable/disable write-through synchronization to LayerLibrary for group mutations.
     * Used by CanvasSessionService when creating groups from existing LayerLibrary items.
     */
    public setSuppressLibrarySync(value: boolean): void {
        this.suppressLibrarySync = value;
    }
    
    // ============================================================================
    // INITIALIZATION & CLEANUP
    // ============================================================================
    
    /**
     * Initialize EventBus listeners
     * @private
     */
    private initializeEventListeners(): void {
        // Layer Panel → Canvas: Group Items (add nodes to group)
        this.layerGroupItemsListener = (event: any) => {
            this.handleLayerGroupItems(event);
        };
        this.eventBus.subscribe('layer:group-items', this.layerGroupItemsListener);
        
        // Layer Panel → Canvas: Group Groups (set parent group)
        this.layerGroupGroupsListener = (event: any) => {
            this.handleLayerGroupGroups(event);
        };
        this.eventBus.subscribe('layer:group-groups', this.layerGroupGroupsListener);
        
        // Layer Panel → Canvas: Delete Group
        this.layerDeleteGroupListener = (event: any) => {
            this.handleLayerDeleteGroup(event);
        };
        this.eventBus.subscribe('layer:delete-group', this.layerDeleteGroupListener);
        
        // BUGFIX (2025-11-22): Removed layer:toggle-lock listener - handled in useLogicGraphHandlers
        // This prevents double-toggle bug (lock on → immediately off)
        
        // Layer Panel → Canvas: Rename Group
        this.layerRenameGroupListener = (event: any) => {
            this.handleLayerRenameGroup(event);
        };
        this.eventBus.subscribe('layer:rename-group', this.layerRenameGroupListener);
    }
    
    /**
     * Cleanup EventBus listeners
     */
    public cleanup(): void {
        if (this.layerGroupItemsListener) {
            this.eventBus.unsubscribe('layer:group-items', this.layerGroupItemsListener);
            this.layerGroupItemsListener = null;
        }
        if (this.layerGroupGroupsListener) {
            this.eventBus.unsubscribe('layer:group-groups', this.layerGroupGroupsListener);
            this.layerGroupGroupsListener = null;
        }
        if (this.layerDeleteGroupListener) {
            this.eventBus.unsubscribe('layer:delete-group', this.layerDeleteGroupListener);
            this.layerDeleteGroupListener = null;
        }
        // BUGFIX (2025-11-22): Removed layer:toggle-lock cleanup - listener removed
        if (this.layerRenameGroupListener) {
            this.eventBus.unsubscribe('layer:rename-group', this.layerRenameGroupListener);
            this.layerRenameGroupListener = null;
        }
    }
    
    // ============================================================================
    // PROJECT CONTEXT
    // ============================================================================
    
    /**
     * Set current project ID (for localStorage persistence)
     * Automatically loads groups from localStorage when projectId changes.
     * @param projectId - Project ID
     */
    public setProjectId(projectId: string): void {
        // Only react if projectId changed
        if (this.currentProjectId !== projectId) {
            this.currentProjectId = projectId;
            // IMPORTANT: Start with empty groups so CanvasSessionService can restore from LayerLibrary
            this.groups.clear();
            this.dispatchGroupsUpdated();
        } else {
        }
    }
    
    /**
     * Get current project ID
     * @returns Current project ID or null
     */
    public getProjectId(): string | null {
        return this.currentProjectId;
    }
    
    // ============================================================================
    // CRUD OPERATIONS
    // ============================================================================
    
    /**
     * Create a new group
     * @param params - Partial group parameters (id will be auto-generated if not provided)
     * @returns Created group
     */
    public createGroup(params: Partial<Group>): Group {
        const group: Group = {
            id: params.id || `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            x: params.x || 0,
            y: params.y || 0,
            width: params.width || 400,
            height: params.height || 300,
            name: params.name || 'New Group',
            note: params.note,
            hidden: params.hidden || false,
            locked: params.locked || false,
            parentId: params.parentId,
            nodeIds: params.nodeIds || []
        };
        
        // BUGFIX PHASE 5 (2025-11-27): collapsed + originalWidth/Height/Y Properties beim Load/Create setzen
        if ((params as any).collapsed !== undefined) {
            (group as any).collapsed = (params as any).collapsed;
        }
        if ((params as any).originalWidth !== undefined) {
            (group as any).originalWidth = (params as any).originalWidth;
        }
        if ((params as any).originalHeight !== undefined) {
            (group as any).originalHeight = (params as any).originalHeight;
        }
        if ((params as any).originalY !== undefined) {
            (group as any).originalY = (params as any).originalY;
        }
        if ((params as any).originalX !== undefined) {
            (group as any).originalX = (params as any).originalX;
        }
        
        this.groups.set(group.id, group);
        
        // BUGFIX PHASE 5 (2025-11-27): recomputeCollapsedNodeIds() nach Group-Erstellung
        // Ohne diesen Call wird collapsedNodeIds Map NICHT aktualisiert für collapsed Groups nach Reload
        if ((params as any).collapsed) {
            this.recomputeCollapsedNodeIds();
        }
        
        this.dispatchGroupsUpdated();
        this.eventBus.publish('logicgraph:group-created', { group });
        this.saveToLocalStorage();

        // Write-through: create LayerLibrary item + mapping when created from UI/runtime
        this.syncGroupToLayerLibrary(group.id, true);
        
        return group;
    }
    
    /**
     * Get a group by ID
     * @param groupId - Group ID
     * @returns Group or undefined if not found
     */
    public getGroup(groupId: string): Group | undefined {
        return this.groups.get(groupId);
    }
    
    /**
     * Get all groups
     * @returns Array of all groups
     */
    public getAllGroups(): Group[] {
        return Array.from(this.groups.values());
    }
    
    /**
     * Update a group (partial update)
     * @param groupId - Group ID
     * @param updates - Partial group updates
     */
    public updateGroup(groupId: string, updates: Partial<Group>): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        // FIX 48 v3: If group is COLLAPSED and position changes → move nodes with it!
        if (group.collapsed && (updates.x !== undefined || updates.y !== undefined)) {
            const deltaX = (updates.x ?? group.x) - group.x;
            const deltaY = (updates.y ?? group.y) - group.y;
            
            if (deltaX !== 0 || deltaY !== 0) {
                // Update absX/absY in nodeOffsets to reflect new position
                if (group.nodeOffsets) {
                    const updatedOffsets = { ...group.nodeOffsets };
                    Object.keys(updatedOffsets).forEach(nodeId => {
                        if (updatedOffsets[nodeId].absX !== undefined) {
                            updatedOffsets[nodeId].absX! += deltaX;
                        }
                        if (updatedOffsets[nodeId].absY !== undefined) {
                            updatedOffsets[nodeId].absY! += deltaY;
                        }
                    });
                    updates.nodeOffsets = updatedOffsets;
                }
            }
        }
        
        // Merge updates
        const updatedGroup: Group = { ...group, ...updates };
        
        // Prevent ID change
        updatedGroup.id = groupId;
        
        this.groups.set(groupId, updatedGroup);
        // Recompute collapsed node ids when membership or collapsed state changed
        if (typeof updates.collapsed !== 'undefined' || typeof updates.nodeIds !== 'undefined') {
            this.recomputeCollapsedNodeIds();
            this.eventBus.publish('logicgraph:group-visibility-changed', {
                collapsedNodeIds: Array.from(this.collapsedNodeIds)
            });
        }
        this.dispatchGroupsUpdated();
        this.saveToLocalStorage();

        // Write-through: update LayerLibrary item if exists
        this.syncGroupToLayerLibrary(groupId, false);
    }
    
    /**
     * Delete a group
     * @param groupId - Group ID
     * @param deleteChildren - If true, also delete all child groups (recursive)
     */
    public deleteGroup(groupId: string, deleteChildren: boolean = false): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        // Delete child groups if requested
        if (deleteChildren) {
            const childGroups = this.getChildGroups(groupId);
            childGroups.forEach(child => {
                this.deleteGroup(child.id, true); // Recursive
            });
        } else {
            // Move child groups to parent of deleted group
            const childGroups = this.getChildGroups(groupId);
            childGroups.forEach(child => {
                this.updateGroup(child.id, { parentId: group.parentId });
            });
        }
        
        this.groups.delete(groupId);
        this.dispatchGroupsUpdated();
        this.eventBus.publish('logicgraph:group-deleted', { groupId });
        this.saveToLocalStorage();
    }
    
    /**
     * Clear all groups (reset service state)
     */
    public clearAll(): void {
        this.groups.clear();
        this.tempGroupNodeIds.clear();
        this.dispatchGroupsUpdated();
        this.saveToLocalStorage();
    }
    
    // ============================================================================
    // TEMP SELECTION GROUP (Multi-Select Architecture - 2025-12-10)
    // ============================================================================
    
    /**
     * Create a temporary invisible group for multi-select drag operations.
     * This group is NOT persisted to localStorage and is automatically deleted on selection clear.
     * 
     * **Architecture Decision:**
     * Instead of using window.addEventListener for drag events (which proved unreliable),
     * we create a temporary group and leverage existing group-drag logic for consistency.
     * 
     * @param nodeIds - Array of selected node IDs
     * @param graph - Graph instance to calculate bounds
     */
    public createTempSelectionGroup(nodeIds: string[], graph: Graph): void {
        // Delete old temp group if exists
        this.deleteTempSelectionGroup();
        
        if (nodeIds.length === 0) return;
        
        // Calculate bounds from selected nodes
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        nodeIds.forEach(nodeId => {
            const node = graph.nodes.get(nodeId);
            if (node) {
                minX = Math.min(minX, node.x);
                minY = Math.min(minY, node.y);
                maxX = Math.max(maxX, node.x + (node.width || 200));
                maxY = Math.max(maxY, node.y + (node.height || 100));
            }
        });
        
        // Add padding
        const padding = 20;
        minX -= padding;
        minY -= padding;
        maxX += padding;
        maxY += padding;
        
        // Create invisible temp group
        const tempGroup: Group = {
            id: LogicGraphGroupService.TEMP_SELECTION_GROUP_ID,
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            name: '__TEMP_SELECTION__',
            noFrame: true, // No visual frame rendered (but nodes stay visible!)
            nodeIds: [...nodeIds],
            nodeOffsets: {}
        };
        
        // Calculate node offsets for drag operations
        nodeIds.forEach(nodeId => {
            const node = graph.nodes.get(nodeId);
            if (node && tempGroup.nodeOffsets) {
                tempGroup.nodeOffsets[nodeId] = {
                    dx: node.x - tempGroup.x,
                    dy: node.y - tempGroup.y,
                    width: node.width || 200,
                    height: node.height || 100,
                    absX: node.x,
                    absY: node.y
                };
            }
        });
        
        this.groups.set(LogicGraphGroupService.TEMP_SELECTION_GROUP_ID, tempGroup);
        this.tempGroupNodeIds = new Set(nodeIds);
        
        if (DEBUG()) {
            console.log('[GroupService] ✅ Temp selection group created:', {
                nodeCount: nodeIds.length,
                bounds: { x: minX, y: minY, width: maxX - minX, height: maxY - minY }
            });
        }
        
        // Do NOT dispatch groups-updated (temp group is internal, not for UI)
        // Do NOT save to localStorage (temp group is transient)
        
        // BUGFIX (2025-12-10): Dispatch groups-updated anyway so LayersPanel can filter it out
        // If we don't dispatch, LayersPanel might have stale state
        this.dispatchGroupsUpdated();
    }
    
    /**
     * Delete the temporary selection group.
     * Called automatically when selection is cleared.
     */
    public deleteTempSelectionGroup(): void {
        if (this.groups.has(LogicGraphGroupService.TEMP_SELECTION_GROUP_ID)) {
            this.groups.delete(LogicGraphGroupService.TEMP_SELECTION_GROUP_ID);
            this.tempGroupNodeIds.clear();
            
            if (DEBUG()) {
                console.log('[GroupService] 🗑️ Temp selection group deleted');
            }
            
            // Do NOT dispatch groups-updated or save to localStorage
            // BUGFIX (2025-12-10): Dispatch groups-updated anyway so LayersPanel can filter it out
            this.dispatchGroupsUpdated();
        }
    }
    
    /**
     * Check if a node is part of the temporary selection group.
     * @param nodeId - Node ID to check
     * @returns true if node is in temp selection group, false otherwise
     */
    public isNodeInTempSelectionGroup(nodeId: string): boolean {
        return this.tempGroupNodeIds.has(nodeId);
    }
    
    /**
     * Get the group that contains a specific node (including temp selection group).
     * Used by Node.tsx to determine if drag should be delegated to group.
     * 
     * @param nodeId - Node ID to find group for
     * @returns Group if node is in a group, undefined otherwise
     */
    public getGroupForNode(nodeId: string): Group | undefined {
        // Check temp group first (highest priority)
        if (this.tempGroupNodeIds.has(nodeId)) {
            return this.groups.get(LogicGraphGroupService.TEMP_SELECTION_GROUP_ID);
        }
        
        // Check regular groups
        for (const group of this.groups.values()) {
            if (group.nodeIds && group.nodeIds.includes(nodeId)) {
                return group;
            }
        }
        
        return undefined;
    }
    
    // ============================================================================
    // HIERARCHY
    // ============================================================================
    
    /**
     * Get all child groups of a parent group
     * @param parentId - Parent group ID
     * @returns Array of child groups
     */
    public getChildGroups(parentId: string): Group[] {
        return Array.from(this.groups.values()).filter(g => g.parentId === parentId);
    }
    
    /**
     * Get parent group of a group
     * @param groupId - Group ID
     * @returns Parent group or undefined if no parent
     */
    public getParentGroup(groupId: string): Group | undefined {
        const group = this.groups.get(groupId);
        if (!group || !group.parentId) {
            return undefined;
        }
        return this.groups.get(group.parentId);
    }
    
    /**
     * Set parent group of a group
     * @param groupId - Group ID
     * @param parentId - New parent ID (undefined to remove parent)
     */
    public setParentGroup(groupId: string, parentId: string | undefined): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        // Prevent circular dependency
        if (parentId && this.isDescendant(parentId, groupId)) {
            return;
        }
        
        this.updateGroup(groupId, { parentId });
    }
    
    /**
     * Check if targetId is a descendant of ancestorId (recursive)
     * @param targetId - Target group ID
     * @param ancestorId - Potential ancestor ID
     * @returns true if targetId is descendant of ancestorId
     * @private
     */
    private isDescendant(targetId: string, ancestorId: string): boolean {
        const target = this.groups.get(targetId);
        if (!target) return false;
        
        if (target.parentId === ancestorId) {
            return true;
        }
        
        if (target.parentId) {
            return this.isDescendant(target.parentId, ancestorId);
        }
        
        return false;
    }
    
    /**
     * Update group bounds from node positions (called by useLogicGraphLifecycle after expand)
     * BUGFIX PHASE 5 (2025-11-27): Berechnet BoundingBox aus aktuellen Node-Positionen
     * CRITICAL: Nodes wurden um deltaX/deltaY verschoben → muss kompensiert werden!
     * @param groupId - Group ID
     * @param nodes - Array of nodes with positions NACH Delta-Verschiebung
     * @param deltaX - X-Verschiebung durch Collision-Avoidance (muss subtrahiert werden)
     * @param deltaY - Y-Verschiebung durch Collision-Avoidance (muss subtrahiert werden)
     */
    public updateGroupBoundsFromNodes(
        groupId: string, 
        nodes: Array<{ id: string; x: number; y: number; width?: number; height?: number }>,
        deltaX: number = 0,
        deltaY: number = 0
    ): void {
        const group = this.groups.get(groupId);
        if (!group || nodes.length === 0) return;
        
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        nodes.forEach(node => {
            const nodeWidth = node.width || 160; // Default node width
            const nodeHeight = node.height || 80; // Default node height
            // Kompensiere die Delta-Verschiebung um ursprüngliche Positionen zu erhalten
            const originalX = node.x - deltaX;
            const originalY = node.y - deltaY;
            minX = Math.min(minX, originalX);
            minY = Math.min(minY, originalY);
            maxX = Math.max(maxX, originalX + nodeWidth);
            maxY = Math.max(maxY, originalY + nodeHeight);
        });
        
        // BoundingBox mit 30px Padding um ALLE Nodes (in ursprünglichen Koordinaten)
        const padding = 30;
        const newX = minX - padding + deltaX; // Re-apply delta für finale Position
        const newY = minY - padding + deltaY;
        const newWidth = (maxX - minX) + (padding * 2);
        const newHeight = (maxY - minY) + (padding * 2);
        
        this.updateGroup(groupId, { 
            x: newX,
            y: newY,
            width: newWidth, 
            height: newHeight 
        });
    }
    
    // ============================================================================
    // LOCK MECHANISM
    // ============================================================================
    
    /**
     * Toggle lock state of a group
     * @param groupId - Group ID
     */
    public toggleLock(groupId: string): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        const newLockState = !group.locked;
        this.updateGroup(groupId, { locked: newLockState });
        this.eventBus.publish('logicgraph:group-locked', { groupId, locked: newLockState });
    }
    
    /**
     * Check if a group is locked
     * @param groupId - Group ID
     * @returns true if locked, false otherwise
     */
    public isLocked(groupId: string): boolean {
        const group = this.groups.get(groupId);
        return group?.locked || false;
    }
    
    /**
     * FEATURE 6 (2025-11-20): Toggle collapse state of a group
     * When collapsed: Only show name bar in Canvas, hide nodes
     * @param groupId - Group ID
     */
    public toggleCollapse(groupId: string): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        const newCollapseState = !group.collapsed;
        
        // BUGFIX (2025-11-27): Handle collapsed frame width + height
        if (newCollapseState) {
            // Collapsing: Store original width + height, set to title-bar size (200x40px)
            // CRITICAL FIX: Rahmen muss ZENTRIERT und direkt unter Titelbar positioniert werden
            // 
            // Expanded Titelbar: (g.x + width/2, g.y - 20) → Center bei y - 20
            // Collapsed Titelbar: (originalX, newY + 20) → Center bei newY + 20
            // Damit Titelbar an gleicher Stelle: g.y - 20 = newY + 20 → newY = g.y - 40
            // 
            // Frame collapsed: newY (Frame-Top), Titelbar: newY + 20 (20px über Frame)
            const centerX = group.x + (group.width / 2);
            
            // FIX 48 (2025-11-27): Store absolute positions + dimensions
            const nodeOffsets: Record<string, {dx: number, dy: number, width: number, height: number, absX: number, absY: number}> = {};
            
            if (group.nodeIds && group.nodeIds.length > 0) {
                // Get nodes array from global state (same as STRG+G uses!)
                const nodes = (window as any).GameForge?.graph?.nodes;
                if (!nodes) {
                    return;
                }
                
                const nodesArray = Array.from(nodes.values());
                const getNodeBounds = (window as any).GameForge?.getNodeBounds;
                if (!getNodeBounds) {
                    return;
                }
                
                group.nodeIds.forEach((nodeId: string) => {
                    const node = nodesArray.find((n: any) => n.id === nodeId);
                    if (node) {
                        const bounds = getNodeBounds(node);
                        
                        nodeOffsets[nodeId] = {
                            dx: bounds.x - group.x,
                            dy: bounds.y - group.y,
                            absX: bounds.x,
                            absY: bounds.y,
                            width: bounds.width,
                            height: bounds.height
                        };
                    }
                });
            }
            this.updateGroup(groupId, { 
                collapsed: true, 
                originalWidth: group.width,
                originalHeight: group.height,
                originalY: group.y,
                originalX: centerX,
                nodeOffsets: nodeOffsets, // FIX 44: Store relative offsets + port counts
                x: centerX - 100,
                y: group.y - 40,
                width: 200,
                height: 40
            });
            
            // CRITICAL FIX: Update collapsedNodeIds Map nach Collapse
            this.recomputeCollapsedNodeIds();
        } else {
            const graph = (window as any).GameForge?.graph;
            if (!graph) {
                return;
            }
            
            // Store COLLAPSED bounds für Event (Node-Erkennung Fallback)
            const oldX = group.x;
            const oldY = group.y;
            const oldWidth = group.width;   // collapsed width (200px)
            const oldHeight = group.height; // collapsed height (40px)
            
            // FIX 37: Load CURRENT node positions from LocalStorage (IGNORE stored nodeOffsets!)
            // REASON: Nodes were moved during collapsed drag (FIX 24), so stored offsets are stale!
            let finalBounds: { x: number; y: number; width: number; height: number };
            
            if (this.currentProjectId && group.nodeIds && group.nodeIds.length > 0) {
                // FIX 37: Load CURRENT node positions (nodes already at correct position after drag!)
                try {
                    const storage = this.getStorage();
                    const nodesKey = `gfs-nodes:${this.currentProjectId}`;
                    const nodesData = storage?.getItem(nodesKey);
                    
                    if (nodesData) {
                        const allNodes = JSON.parse(nodesData);
                        const currentNodePositions: Record<string, {x: number, y: number}> = {};
                        
                        // FIX 48 v2: Use ABSOLUTE positions (absX/absY) - ignore dx/dy!
                        // REASON: dx/dy becomes invalid after group is dragged!
                        group.nodeIds.forEach((nodeId: string) => {
                            const nodeData = allNodes.find((n: any) => n.id === nodeId);
                            const offsetData = group.nodeOffsets?.[nodeId];
                            
                            if (offsetData?.absX !== undefined && offsetData?.absY !== undefined) {
                                currentNodePositions[nodeId] = {
                                    x: offsetData.absX,
                                    y: offsetData.absY
                                };
                            } else if (nodeData && offsetData) {
                                currentNodePositions[nodeId] = {
                                    x: group.x + offsetData.dx,
                                    y: group.y + offsetData.dy
                                };
                            } else if (nodeData) {
                                currentNodePositions[nodeId] = {
                                    x: nodeData.x,
                                    y: nodeData.y
                                };
                            }
                        });
                        

                        
                        // FIX 37: Update graph.nodes with CURRENT positions (create placeholders if needed)
                        let graphNodesUpdated = 0;
                        if (graph?.nodes) {
                            Object.keys(currentNodePositions).forEach((nodeId: string) => {
                                let node = graph.nodes.get(nodeId);
                                const pos = currentNodePositions[nodeId];
                                
                                if (!node && pos) {
                                    // Create placeholder if node not in graph yet
                                    node = {
                                        id: nodeId,
                                        x: pos.x,
                                        y: pos.y,
                                        width: 160,
                                        height: 80,
                                        hidden: false
                                    } as any;
                                    graph.nodes.set(nodeId, node as any);
                                    graphNodesUpdated++;
                                } else if (node && pos) {
                                    // Node exists - positions should already be correct (from collapsed drag)
                                    // but ensure they match LocalStorage
                                    node.x = pos.x;
                                    node.y = pos.y;
                                    graphNodesUpdated++;
                                }
                            });
                        }
                        
                        // FIX 58: Nach F5 > Expand - Berechne Bounds aus LIVE Graph-Nodes statt localStorage
                        // Problem: nodeOffsets können veraltete Höhen haben (falsches BOTTOM_PADDING)
                        // Lösung: Hole Nodes direkt aus graph.nodes für aktuelle Dimensionen
                        const boundsService = GroupBoundsService.getInstance();
                        
                        if (graph?.nodes && group.nodeIds && group.nodeIds.length > 0) {
                            const liveNodes = Array.from(graph.nodes.values()) as NodeBase[];
                            const calculatedBounds = boundsService.calculateBoundsFromNodes(
                                group.nodeIds,
                                liveNodes,
                                30
                            );
                            
                            if (!calculatedBounds) {
                                return;
                            }
                            
                            finalBounds = calculatedBounds;
                        } else {
                            return;
                        }
                    } else {
                        return;
                    }
                } catch (e) {
                    return;
                }
            } else {
                const boundsService = GroupBoundsService.getInstance();
                const allNodes = Array.from(graph.nodes.values()) as NodeBase[];
                
                const calculatedBounds = boundsService.calculateBoundsFromNodes(
                    group.nodeIds || [],
                    allNodes,
                    30
                );
                
                if (!calculatedBounds) {
                    // Fallback: use originalWidth/Height
                    const originalCenterX = (group as any).originalX;
                    const originalWidth = (group as any).originalWidth || 400;
                    finalBounds = {
                        x: originalCenterX ? originalCenterX - (originalWidth / 2) : group.x,
                        y: (group as any).originalY || group.y,
                        width: originalWidth,
                        height: (group as any).originalHeight || 300
                    };
                } else {
                    finalBounds = calculatedBounds;
                }
            }
            
            const deltaX = 0; // Nodes bleiben wo sie sind (absolute positioning)
            const deltaY = 0;
            
            this.updateGroup(groupId, { 
                collapsed: false, 
                x: finalBounds.x,
                y: finalBounds.y,
                width: finalBounds.width,
                height: finalBounds.height,
                originalWidth: undefined,
                originalHeight: undefined,
                originalY: undefined,
                originalX: undefined,
                nodeOffsets: undefined
            });
            
            // BUG FIX: Move nodes with group expand
            this.eventBus.publish('logicgraph:group-expanded', { 
                groupId, 
                deltaX, 
                deltaY, 
                nodeIds: group.nodeIds || [],
                oldX,
                oldY,
                oldWidth,
                oldHeight
            });
            
            // CRITICAL FIX: Update collapsedNodeIds Map nach Expand
            this.recomputeCollapsedNodeIds();
        }
        
        this.eventBus.publish('logicgraph:group-collapsed', { groupId, collapsed: newCollapseState });
    }
    
    /**
     * Check if a group is collapsed
     * @param groupId - Group ID
     * @returns true if collapsed, false otherwise
     */
    public isCollapsed(groupId: string): boolean {
        const group = this.groups.get(groupId);
        return group?.collapsed || false;
    }
    
    /**
     * Duplicate a group with offset position
     * BUGFIX (2025-11-22): Returns new group with cloned nodes
     * @param groupId - Group ID to duplicate
     * @param offsetX - X offset for new group position (default: 50)
     * @param offsetY - Y offset for new group position (default: 50)
     * @returns New group with duplicated structure
     */
    public duplicateGroup(groupId: string, offsetX: number = 50, offsetY: number = 50): { group: Group; nodeIdMap: Map<string, string> } | null {
        const sourceGroup = this.groups.get(groupId);
        if (!sourceGroup) {
            return null;
        }
        
        // Create new group with offset position
        const newGroup = this.createGroup({
            name: `${sourceGroup.name} Copy`,
            x: sourceGroup.x + offsetX,
            y: sourceGroup.y + offsetY,
            width: sourceGroup.originalWidth || sourceGroup.width, // Use original width if collapsed
            height: sourceGroup.height,
            note: sourceGroup.note,
            parentId: sourceGroup.parentId
        });
        
        // Return node ID mapping for caller to duplicate nodes
        // Caller must: 1) Create new nodes at offset positions, 2) Call addNodeToGroup with new IDs
        const nodeIdMap = new Map<string, string>();
        
        return { group: newGroup, nodeIdMap };
    }

    /**
     * Consolidated duplication: duplicates group AND its member nodes with collision-free placement.
     * Uses computeCollisionFreePosition for the frame, preserves relative node offsets.
     * Returns mapping for further connection duplication by caller.
     * @param graph Graph instance containing nodes
     * @param groupId Source group id
     * @param offset Positional base offset before collision search (default 50)
     * @param nameSuffix Suffix appended to group name (default ' Copy')
     */
    public duplicateGroupWithNodes(graph: Graph, groupId: string, offset: number = 50, nameSuffix: string = ' Copy'): { newGroup: Group; nodeIdMap: Map<string, string> } | null {
        const sourceGroup = this.groups.get(groupId);
        if (!sourceGroup) {
            return null;
        }
        
        // DEBUG (2025-11-28): Position-Debugging für Collapsed Groups
        const isCollapsed = sourceGroup.collapsed === true;
        console.log('[AUTO-QA] duplicateGroupWithNodes START', JSON.stringify({
            feature: 'CTRL+D_DUPLICATE',
            sourceGroupId: groupId,
            isCollapsed,
            sourceGroup: {
                x: sourceGroup.x,
                y: sourceGroup.y,
                width: sourceGroup.width,
                height: sourceGroup.height,
                originalX: (sourceGroup as any).originalX,
                originalY: (sourceGroup as any).originalY,
                originalWidth: sourceGroup.originalWidth,
                originalHeight: sourceGroup.originalHeight,
                nodeOffsets: sourceGroup.nodeOffsets
            }
        }, null, 2));
        
        // CRITICAL FIX v2 (2025-11-28): Bei collapsed Groups die PROJECTED expanded Position berechnen
        // Problem: collapsed Group wurde evtl. nach Collapse verschoben → originalX/Y sind stale!
        // Lösung: Von AKTUELLER collapsed Position die expanded Position rekonstruieren
        let sourceRefX = sourceGroup.x;
        let sourceRefY = sourceGroup.y;
        
        if (isCollapsed && sourceGroup.originalWidth !== undefined) {
            // Collapsed group.x = centerX - 100 (200px wide frame)
            // Expanded group.x = centerX - originalWidth/2
            // Also: sourceRefX = collapsed.x + 100 - originalWidth/2
            const collapsedCenterX = sourceGroup.x + 100; // collapsed frame is 200px wide
            sourceRefX = collapsedCenterX - sourceGroup.originalWidth / 2;
            
            // Collapsed group.y = original.y - 40 → sourceRefY = collapsed.y + 40
            sourceRefY = sourceGroup.y + 40;
            
            console.log('[AUTO-QA] duplicateGroupWithNodes COLLAPSED_POSITION_TRANSFORM', JSON.stringify({
                collapsedX: sourceGroup.x,
                collapsedY: sourceGroup.y,
                collapsedCenterX,
                projectedExpandedX: sourceRefX,
                projectedExpandedY: sourceRefY
            }, null, 2));
        }
        
        // CRITICAL: Bei collapsed Groups die ORIGINAL (expanded) Größe verwenden für neue Gruppe
        const actualWidth = isCollapsed && sourceGroup.originalWidth !== undefined
            ? sourceGroup.originalWidth
            : sourceGroup.width;
        const actualHeight = isCollapsed && sourceGroup.originalHeight !== undefined
            ? sourceGroup.originalHeight
            : sourceGroup.height;
        
        // FIX (2025-11-28 v2): Offset MUSS größer sein als die Source-Gruppe!
        // Problem v1: dynamicOffset = max(w,h)/4 + 50 = 150px für 400x300 Gruppe
        //             → baseX lag INNERHALB der Source-Gruppe → excludeGroupId ignoriert sie → Collision unerkannt
        // Lösung: baseX = source.x + source.width + SAFETY_MARGIN (startet RECHTS von Source)
        //         baseY = source.y + SMALL_OFFSET (leicht versetzt)
        // So startet die Collision-Suche AUSSERHALB der Source-Gruppe!
        const SAFETY_MARGIN = 30; // Abstand zwischen Source und Duplikat
        const baseX = sourceGroup.x + sourceGroup.width + SAFETY_MARGIN;
        const baseY = sourceGroup.y + 20; // Leicht versetzt diagonal
        
        console.log('[AUTO-QA] duplicateGroupWithNodes OFFSET_CALCULATION', JSON.stringify({
            originalOffset: offset,
            SAFETY_MARGIN,
            baseX,
            baseY,
            actualSize: { width: actualWidth, height: actualHeight }
        }));
        
        // CRITICAL FIX: Exclude source group from collision detection (wie bei toggleCollapse)
        // Problem: Source-Gruppe wird als Collision gezählt → Duplizierte Gruppe springt zu weit weg
        const freePos = this.computeCollisionFreePosition(baseX, baseY, actualWidth, actualHeight, sourceGroup.id);
        
        console.log('[AUTO-QA] duplicateGroupWithNodes NEW_GROUP_POSITION', JSON.stringify({
            feature: 'CTRL+D_DUPLICATE',
            sourceRefX,
            sourceRefY,
            baseOffset: { x: baseX, y: baseY },
            collisionFreePos: freePos,
            actualSize: { width: actualWidth, height: actualHeight }
        }, null, 2));
        
        const newGroup = this.createGroup({
            name: `${sourceGroup.name}${nameSuffix}`,
            x: freePos.x,
            y: freePos.y,
            width: actualWidth,
            height: actualHeight,
            parentId: sourceGroup.parentId,
            collapsed: false,  // BUG FIX: Immer expanded, auch wenn Source collapsed war
            nodeIds: []  // Empty array (wird unten gefüllt)
        });

        const nodeIdMap = new Map<string, string>();
        const nodeDebugInfo: any[] = [];
        
        (sourceGroup.nodeIds || []).forEach(oldNodeId => {
            const oldNode = graph.nodes.get(oldNodeId) as NodeBase | undefined;
            if (!oldNode) return;
            
            // CRITICAL FIX: Relative Position von PROJECTED expanded position berechnen
            const relX = oldNode.x - sourceRefX;
            const relY = oldNode.y - sourceRefY;
            
            const NodeClass = (oldNode.constructor as any);
            const newNode = new NodeClass();
            newNode.x = newGroup.x + relX;
            newNode.y = newGroup.y + relY;
            
            // DEBUG: Node-Position tracken
            nodeDebugInfo.push({
                oldNodeId,
                oldPos: { x: oldNode.x, y: oldNode.y },
                relativeToSourceRef: { relX, relY },
                newPos: { x: newNode.x, y: newNode.y }
            });
            
            Object.keys(oldNode).forEach(k => {
                if (k !== 'id' && k !== 'x' && k !== 'y') {
                    (newNode as any)[k] = (oldNode as any)[k];
                }
            });
            // BUG FIX (2025-11-28): Kopierte Nodes IMMER sichtbar machen
            // Problem: Source-Nodes in collapsed Gruppe haben hidden=true → wird kopiert → Nodes unsichtbar
            (newNode as any).hidden = false;
            graph.addNode(newNode);
            this.addNodeToGroup(newNode.id, newGroup.id);
            nodeIdMap.set(oldNode.id, newNode.id);
        });
        
        console.log('[AUTO-QA] duplicateGroupWithNodes NODES_CREATED', JSON.stringify({
            feature: 'CTRL+D_DUPLICATE',
            status: nodeIdMap.size > 0 ? 'SUCCESS' : 'FAIL',
            newGroupId: newGroup.id,
            newGroupBounds: { x: newGroup.x, y: newGroup.y, width: newGroup.width, height: newGroup.height },
            nodesCreated: nodeIdMap.size,
            nodePositions: nodeDebugInfo,
            timestamp: new Date().toISOString()
        }, null, 2));
        
        // Publish nodes-updated (groups-updated already triggered by createGroup)
        this.eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
        return { newGroup, nodeIdMap };
    }
    
    // ============================================================================
    // NODE MEMBERSHIP
    // ============================================================================
    
    /**
     * Get all node IDs in a group (persistent membership)
     * @param groupId - Group ID
     * @returns Array of node IDs
     */
    public getNodesInGroup(groupId: string): string[] {
        const group = this.groups.get(groupId);
        return group?.nodeIds || [];
    }
    
    /**
     * Alias for getNodesInGroup (backward compatibility)
     * @param groupId - Group ID
     * @returns Array of node IDs
     */
    public getNodeIdsInGroup(groupId: string): string[] {
        return this.getNodesInGroup(groupId);
    }
    
    /**
     * Add a node to a group (persistent membership)
     * @param nodeId - Node ID
     * @param groupId - Group ID
     */
    public addNodeToGroup(nodeId: string, groupId: string): void {
        const group = this.groups.get(groupId);
        if (!group) {
            return;
        }
        
        if (!group.nodeIds) {
            group.nodeIds = [];
        }
        
        // Avoid duplicates
        if (!group.nodeIds.includes(nodeId)) {
            group.nodeIds.push(nodeId);
            this.dispatchGroupsUpdated();
            this.saveToLocalStorage();
            // Keep LayerLibrary membership in sync
            this.syncGroupToLayerLibrary(groupId, false);
        }
    }
    
    /**
     * Remove a node from a group
     * @param nodeId - Node ID
     * @param groupId - Group ID
     */
    public removeNodeFromGroup(nodeId: string, groupId: string): void {
        const group = this.groups.get(groupId);
        if (!group || !group.nodeIds) {
            return;
        }
        
        const index = group.nodeIds.indexOf(nodeId);
        if (index !== -1) {
            group.nodeIds.splice(index, 1);
            this.dispatchGroupsUpdated();
            this.saveToLocalStorage();
            // Keep LayerLibrary membership in sync
            this.syncGroupToLayerLibrary(groupId, false);
        }
    }
    
    /**
     * Remove a node from ALL groups
     * @param nodeId - Node ID
     */
    public removeNodeFromAllGroups(nodeId: string): void {
        let changed = false;
        this.groups.forEach(group => {
            if (group.nodeIds && group.nodeIds.includes(nodeId)) {
                const index = group.nodeIds.indexOf(nodeId);
                group.nodeIds.splice(index, 1);
                changed = true;
            }
        });
        
        if (changed) {
            this.dispatchGroupsUpdated();
            this.saveToLocalStorage();
        }
    }
    
    // ============================================================================
    // VALIDATION
    // ============================================================================
    
    /**
     * Check if a rectangle overlaps with any existing group
     * 
     * **DELEGATION:** Uses CollisionDetectionService for overlap detection
     * 
     * @param rect - Rectangle to check {x, y, width, height}
     * @param excludeGroupId - Optional group ID to exclude from check (for resize operations)
     * @returns true if overlap detected, false otherwise
     */
    public checkOverlap(rect: { x: number; y: number; width: number; height: number }, excludeGroupId?: string): boolean {
        // DELEGATION: Use CollisionDetectionService
        // Benefits:
        // - Respects collapsed state (collapsed groups use 200x40px, not originalWidth/Height)
        // - Ignores hidden groups automatically
        // - Single source of truth for collision logic
        const collisionService = CollisionDetectionService.getInstance();
        return collisionService.hasOverlapWithGroups(rect, this.groups.values(), excludeGroupId, false);
    }

    /**
     * Compute a collision-freie Position für eine neue Gruppe relativ zu einer Basisposition.
     * Sucht in wachsenden "Ringen" (Spiral-/Raster-Muster) nach freiem Platz.
     * Fallback: Unterhalb der zuletzt tiefsten Gruppe platzieren.
     *
     * @param baseX Ausgangs-X (z.B. originalGroup.x + 50)
     * @param baseY Ausgangs-Y (z.B. originalGroup.y + 50)
     * @param width Breite der neuen Gruppe
     * @param height Höhe der neuen Gruppe
    @@     * @param excludeGroupId Optional: Group ID to exclude from collision check (for expand)
     * @returns { x, y } kollisionsfreie Koordinaten
     */
    public computeCollisionFreePosition(baseX: number, baseY: number, width: number, height: number, excludeGroupId?: string): { x: number; y: number } {
        // DELEGATION (2025-11-22): Zentralisierung der Platzierungslogik in LogicGraphPositioningService
        return LogicGraphPositioningService.getInstance().computeCollisionFreePosition(
            this.groups.values(),
            baseX,
            baseY,
            width,
            height,
            excludeGroupId
        );
    }
    
    // ============================================================================
    // PERSISTENCE (localStorage per project)
    // ============================================================================
    
    /**
     * Save groups to localStorage for current project
     */
    public saveToLocalStorage(): void {
        if (!this.currentProjectId) {
            return;
        }
        
        const key = `gfs-logic-graph-groups:${this.currentProjectId}`;
        // BUGFIX (2025-12-10): Filter out temp selection group to prevent persistence
        const data = Array.from(this.groups.values()).filter(g => g.id !== LogicGraphGroupService.TEMP_SELECTION_GROUP_ID);
        
        try {
            const storage = this.getStorage();
            if (!storage) {
                return;
            }
            const payload = JSON.stringify(data);
            storage.setItem(key, payload);
        } catch (error) {
        }
    }
    
    /**
     * Load groups from localStorage for a project
     * 
     * BUGFIX LG-ARCH-4 (2025-11-26): DO NOT clear nodeIds on load!
     * 
     * WHY THIS CHANGED:
     * - OLD APPROACH: Cleared nodeIds on load because they were "stale Canvas-IDs"
     * - PROBLEM: This broke group membership restoration after F5
     * - NEW APPROACH: Groups are loaded via LayerLibrary → CanvasSessionService
     *   which already maps Layer-IDs to new Canvas-IDs correctly
     * 
     * FLOW:
     * 1. CanvasSessionService.loadGroupItem() reads LayerLibrary metadata
     * 2. For each Layer-ID in groupData.nodeIds, it loads the node
     * 3. Creates group with NEW Canvas-IDs via createGroup({ nodeIds: [...] })
     * 4. This naturally overwrites any stale localStorage data
     * 
     * WHEN IS THIS USED:
     * - Fallback only when LayerLibrary has no groups (legacy data)
     * - In this case, nodes are assigned via bounds-checking (see useLogicGraphLifecycle)
     * 
     * @param projectId - Project ID
     */
    public loadFromLocalStorage(projectId: string): void {
        this.currentProjectId = projectId;
        const key = `gfs-logic-graph-groups:${projectId}`;
        
        try {
            const storage = this.getStorage();
            if (!storage) {
                this.groups.clear();
                this.dispatchGroupsUpdated();
                return;
            }
            const stored = storage.getItem(key);
            if (stored) {
                const data: Group[] = JSON.parse(stored);
                this.groups.clear();
                data.forEach(group => {
                    // BUGFIX LG-ARCH-4: Keep nodeIds as-is (fallback mode only)
                    // When loaded via LayerLibrary, CanvasSessionService overwrites this with correct IDs
                    this.groups.set(group.id, group);
                });
                this.dispatchGroupsUpdated();
            } else {
                // No saved groups for this project
                this.groups.clear();
                this.dispatchGroupsUpdated();
            }
        } catch (error) {
            this.groups.clear();
            this.dispatchGroupsUpdated();
        }
    }
    
    // ============================================================================
    // EVENT HANDLERS (PRIVATE)
    // ============================================================================
    
    /**
     * Handle Layer Panel group items event (add nodes to group)
     * @param event - {nodeIds: string[], groupId: string}
     * @private
     */
    private handleLayerGroupItems(event: any): void {
        const { nodeIds, groupId } = event;
        nodeIds.forEach((nodeId: string) => {
            this.addNodeToGroup(nodeId, groupId);
        });
    }
    
    /**
     * Handle Layer Panel group groups event (set parent group)
     * @param event - {groupIds: string[], parentGroupId: string}
     * @private
     */
    private handleLayerGroupGroups(event: any): void {
        const { groupIds, parentGroupId } = event;
        groupIds.forEach((groupId: string) => {
            this.setParentGroup(groupId, parentGroupId);
        });
    }
    
    /**
     * Handle Layer Panel delete group event
     * @param event - {groupId: string}
     * @private
     */
    private handleLayerDeleteGroup(event: any): void {
        const { groupId } = event;
        this.deleteGroup(groupId, false); // Don't delete children by default
    }
    
    /**
     * BUGFIX (2025-11-22): handleLayerToggleLock removed - lock toggle now handled
     * exclusively in useLogicGraphHandlers to prevent double-toggle bug
     */
    
    /**
     * Handle Layer Panel rename group event
     * @param event - {groupId: string, newName: string}
     * @private
     */
    private handleLayerRenameGroup(event: any): void {
        const { groupId, newName } = event;
        this.updateGroup(groupId, { name: newName });
    }
    
    // ============================================================================
    // EVENT DISPATCHING (PRIVATE)
    // ============================================================================
    
    /**
     * Dispatch groups-updated event
     * @private
     */
    private dispatchGroupsUpdated(): void {
        this.eventBus.publish('logicgraph:groups-updated', {
            groups: Array.from(this.groups.values())
        });
        // CRITICAL FIX: LayersPanel uses window.addEventListener, NOT EventBus!
        // Note: LogicGraphPanel useEffect will fire another event with nodes included
        // This event is for immediate updates (delete, visibility, etc.)
        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
            detail: { 
                groups: Array.from(this.groups.values()),
                nodes: [] // Empty - LogicGraphPanel will send full node list
            }
        }));
    }

    /**
     * Recompute aggregate collapsed node ids set
     */
    private recomputeCollapsedNodeIds(): void {
        const next = new Set<string>();
        for (const g of this.groups.values()) {
            if (g.collapsed && g.nodeIds && g.nodeIds.length) {
                for (const id of g.nodeIds) next.add(id);
            }
        }
        this.collapsedNodeIds = next;
    }

    /**
     * Get all nodeIds currently hidden due to group collapse
     */
    public getCollapsedNodeIds(): Set<string> {
        return this.collapsedNodeIds;
    }

    // ============================================================================
    // LAYER LIBRARY SYNC (PRIVATE)
    // ============================================================================

    /**
     * Synchronize a runtime group with the persistent LayerLibrary.
     * - If createIfMissing=true and no LayerItem exists, a new one is created and mapped.
     * - Otherwise only updates existing LayerItem.
     */
    private syncGroupToLayerLibrary(groupId: string, createIfMissing: boolean): void {
        if (this.suppressLibrarySync) return; // Skip during library-driven loads
        const group = this.groups.get(groupId);
        if (!group) return;

        // Resolve services lazily to avoid circular initializations
        const layerLibrary = LayerLibraryService.getInstance();
        const canvasSession = CanvasSessionService.getInstance();

        // Find existing LayerItem mapping for this group
        const existingLayerId = canvasSession.getLayerIdForCanvasItem(groupId);

        // Map Canvas nodeIds → Layer IDs (skip nodes without mapping)
        const layerNodeIds: string[] = [];
        const canvasNodeIds: string[] = [];
        (group.nodeIds || []).forEach(cid => {
            const lid = canvasSession.getLayerIdForCanvasItem(cid);
            if (lid) {
                layerNodeIds.push(lid);
                canvasNodeIds.push(cid);
            }
        });

        if (existingLayerId) {
            // Update existing LayerItem
            const existing = layerLibrary.getItem(existingLayerId);
            if (existing && existing.type === 'group') {
                const metadata: any = existing.metadata || { groupData: {} };
                metadata.groupData = {
                    x: group.x,
                    y: group.y,
                    width: group.width,
                    height: group.height,
                    nodeIds: layerNodeIds,
                    collapsed: group.collapsed || false,
                    hidden: group.hidden || false,
                    locked: group.locked || false
                };
                // Only include parentId if it exists (nested groups)
                if (group.parentId) {
                    metadata.groupData.parentId = group.parentId;
                }
                // BUGFIX PHASE 5 (2025-11-27): originalWidth/Height/Y in LayerLibrary persistieren
                if ((group as any).originalWidth !== undefined) {
                    metadata.groupData.originalWidth = (group as any).originalWidth;
                }
                if ((group as any).originalHeight !== undefined) {
                    metadata.groupData.originalHeight = (group as any).originalHeight;
                }
                if ((group as any).originalY !== undefined) {
                    metadata.groupData.originalY = (group as any).originalY;
                }
                if ((group as any).originalX !== undefined) {
                    metadata.groupData.originalX = (group as any).originalX;
                }
                // Supplement canvasNodeIds for UI diagnostics if schema allows
                try { metadata.groupData.canvasNodeIds = canvasNodeIds; } catch { /* optional */ }
                layerLibrary.updateItem(existingLayerId, { name: group.name, metadata });
            }
            return;
        }

        if (!createIfMissing) return; // Only update, do not create

        // Create new LayerItem for this group and register mapping
        try {
            const groupData: any = {
                x: group.x,
                y: group.y,
                width: group.width,
                height: group.height,
                nodeIds: layerNodeIds,
                collapsed: group.collapsed || false,
                hidden: group.hidden || false,
                locked: group.locked || false
            };
            // Only include parentId if it exists (nested groups)
            if (group.parentId) {
                groupData.parentId = group.parentId;
            }
            // BUGFIX PHASE 5 (2025-11-27): originalWidth/Height/Y beim CREATE in LayerLibrary schreiben
            if ((group as any).originalWidth !== undefined) {
                groupData.originalWidth = (group as any).originalWidth;
            }
            if ((group as any).originalHeight !== undefined) {
                groupData.originalHeight = (group as any).originalHeight;
            }
            if ((group as any).originalY !== undefined) {
                groupData.originalY = (group as any).originalY;
            }
            if ((group as any).originalX !== undefined) {
                groupData.originalX = (group as any).originalX;
            }
            const newItem = layerLibrary.addItem({
                type: 'group',
                name: group.name,
                metadata: { groupData },
                canvasStatus: 'loaded'
            });

            // Register mapping to keep Layer↔Canvas consistent
            canvasSession.registerMapping(newItem.id, group.id, 'group');
        } catch (e) {
        }
    }
}

