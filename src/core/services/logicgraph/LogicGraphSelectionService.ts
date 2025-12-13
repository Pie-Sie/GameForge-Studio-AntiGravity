/**
 * LogicGraphSelectionService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_SELECTION__?: boolean;
    __TRIGGER_LG_SELECTION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_SELECTION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Click / Shift+Click / Rectangle Select]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ selectNode(id, clear)   │ → clear=true: clears previous selection
 *   └──────────┬──────────────┘        → Adds to selectedNodes Set
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ toggleSelection(id)     │ → Adds if not selected, removes if selected
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus publish        │ → 'canvas:selection-changed'
 *   └─────────────────────────┘        → { selectedNodes, selectedGroups }
 * 
 * Key Features:
 * - Multi-select support (Shift+Click)
 * - Layer Panel synchronization
 * - EventBus integration
 */

import { EventBus } from '../../ecs/EventBus';
import { CanvasSessionService } from './CanvasSessionService';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { LogicGraphGroupService } from './LogicGraphGroupService';
import { Graph } from '../../graph/Graph';

export class LogicGraphSelectionService {
    private static instance: LogicGraphSelectionService | null = null;
    
    private selectedNodes: Set<string> = new Set();
    private selectedGroups: Set<string> = new Set();
    private eventBus: EventBus;
    private graph: Graph | null = null; // TEMP GROUP ARCHITECTURE: Need graph reference for bounds calculation
    
    // Event listener references for cleanup
    private layerNodeSelectedListener: ((event: any) => void) | null = null;
    private layerGroupSelectedListener: ((event: any) => void) | null = null;
    private layerClearSelectionListener: (() => void) | null = null;
    
    /**
     * Private constructor (Singleton pattern)
     */
    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.initializeEventListeners();

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-selection-service', () => {
            console.log('[LGSelection] 🎯 TRIGGERED - State:', {
                selectedNodesCount: this.selectedNodes.size,
                selectedGroupsCount: this.selectedGroups.size,
                selectedNodeIds: Array.from(this.selectedNodes).slice(0, 5),
                hasEventBus: !!this.eventBus
            });
        });

        // EXAMPLE FLOW: Demonstriert Selection-Operationen mit Mock-Nodes
        DataflowServiceRegistry.registerExampleCallback('lg-selection-service', async () => {
            console.log('[LGSelection] 🧪 EXAMPLE FLOW - Starting selection demo...');
            
            try {
                // Track initial state
                const initialNodeCount = this.selectedNodes.size;
                const initialGroupCount = this.selectedGroups.size;
                console.log('[LGSelection] 🧪 Step 1 - Initial state:', { 
                    selectedNodes: initialNodeCount, 
                    selectedGroups: initialGroupCount 
                });

                // Step 2: Select first mock node (clears previous)
                this.selectNode('__mock-node-1__', true);
                console.log('[LGSelection] 🧪 Step 2 - Selected mock-node-1:', {
                    selectedNodes: this.selectedNodes.size,
                    contains: this.selectedNodes.has('__mock-node-1__')
                });

                // Step 3: Toggle second mock node (multi-select)
                this.toggleSelection('__mock-node-2__');
                console.log('[LGSelection] 🧪 Step 3 - Toggled mock-node-2:', {
                    selectedNodes: this.selectedNodes.size,
                    containsNode1: this.selectedNodes.has('__mock-node-1__'),
                    containsNode2: this.selectedNodes.has('__mock-node-2__')
                });

                await new Promise(resolve => setTimeout(resolve, 150));

                // Step 4: Cleanup - clear selection
                this.clearSelection();
                console.log('[LGSelection] 🧪 Step 4 - Cleanup complete:', {
                    selectedNodes: this.selectedNodes.size,
                    selectedGroups: this.selectedGroups.size
                });

                console.log('[LGSelection] ✅ EXAMPLE FLOW COMPLETE:', {
                    initialNodeCount,
                    finalNodeCount: this.selectedNodes.size,
                    cleanedUp: this.selectedNodes.size === 0
                });

                return { success: true, cleanedUp: true };
            } catch (error) {
                console.error('[LGSelection] ❌ EXAMPLE FLOW ERROR:', error);
                return { success: false, error: String(error) };
            }
        });
    }
    
    /**
     * Get singleton instance
     */
    public static getInstance(): LogicGraphSelectionService {
        if (!LogicGraphSelectionService.instance) {
            LogicGraphSelectionService.instance = new LogicGraphSelectionService();
        }
        return LogicGraphSelectionService.instance;
    }
    
    /**
     * Reset singleton (for testing purposes)
     */
    public static resetInstance(): void {
        if (LogicGraphSelectionService.instance) {
            LogicGraphSelectionService.instance.cleanup();
            LogicGraphSelectionService.instance = null;
        }
    }
    
    // ============================================================================
    // GRAPH REFERENCE (TEMP GROUP ARCHITECTURE)
    // ============================================================================
    
    /**
     * Set Graph reference for temp selection group bounds calculation.
     * Must be called during LogicGraph initialization.
     * 
     * @param graph - Graph instance
     */
    public setGraph(graph: Graph): void {
        this.graph = graph;
    }
    
    // ============================================================================
    // INITIALIZATION & CLEANUP
    // ============================================================================
    
    /**
     * Initialize EventBus listeners
     * @private
     */
    private initializeEventListeners(): void {
        // Layer Panel → Canvas: Node Selected
        this.layerNodeSelectedListener = (event: any) => {
            this.handleLayerNodeSelected(event);
        };
        this.eventBus.subscribe('layer:node-selected', this.layerNodeSelectedListener);
        
        // Layer Panel → Canvas: Group Selected
        this.layerGroupSelectedListener = (event: any) => {
            this.handleLayerGroupSelected(event);
        };
        this.eventBus.subscribe('layer:group-selected', this.layerGroupSelectedListener);
        
        // Canvas → Selection: Group Clicked on Canvas (BUGFIX 2025-11-26)
        this.eventBus.subscribe('canvas:group-selected', (event: any) => {
            const { groupId, ctrlKey, shiftKey } = event;
            const multiSelectMode = shiftKey || ctrlKey;
            
            if (multiSelectMode) {
                // Toggle selection
                if (this.selectedGroups.has(groupId)) {
                    this.selectedGroups.delete(groupId);
                } else {
                    this.selectedGroups.add(groupId);
                }
            } else {
                // Single-select
                this.selectedNodes.clear();
                this.selectedGroups.clear();
                this.selectedGroups.add(groupId);
            }
            
            this.dispatchSelectionChanged();
        });
        
        // Layer Panel → Canvas: Clear Selection
        this.layerClearSelectionListener = () => {
            this.clearSelection();
        };
        this.eventBus.subscribe('layer:clear-selection', this.layerClearSelectionListener);
    }
    
    /**
     * Cleanup EventBus listeners (call when service is destroyed)
     */
    public cleanup(): void {
        if (this.layerNodeSelectedListener) {
            this.eventBus.unsubscribe('layer:node-selected', this.layerNodeSelectedListener);
            this.layerNodeSelectedListener = null;
        }
        if (this.layerGroupSelectedListener) {
            this.eventBus.unsubscribe('layer:group-selected', this.layerGroupSelectedListener);
            this.layerGroupSelectedListener = null;
        }
        if (this.layerClearSelectionListener) {
            this.eventBus.unsubscribe('layer:clear-selection', this.layerClearSelectionListener);
            this.layerClearSelectionListener = null;
        }
    }
    
    // ============================================================================
    // SELECTION STATE (GETTERS)
    // ============================================================================
    
    /**
     * Get all selected node IDs
     * @returns Set of selected node IDs
     */
    public getSelectedNodes(): Set<string> {
        return new Set(this.selectedNodes); // Return copy to prevent external mutations
    }
    
    /**
     * Get all selected group IDs
     * @returns Set of selected group IDs
     */
    public getSelectedGroups(): Set<string> {
        return new Set(this.selectedGroups); // Return copy
    }
    
    /**
     * Check if an item (node or group) is selected
     * @param itemId - Node or Group ID
     * @returns true if selected, false otherwise
     */
    public isSelected(itemId: string): boolean {
        return this.selectedNodes.has(itemId) || this.selectedGroups.has(itemId);
    }
    
    /**
     * Get total count of selected items (nodes + groups)
     * @returns Number of selected items
     */
    public getSelectionCount(): number {
        return this.selectedNodes.size + this.selectedGroups.size;
    }
    
    // ============================================================================
    // SELECTION ACTIONS
    // ============================================================================
    
    /**
     * Select a node
     * @param nodeId - Node ID to select
     * @param clearPrevious - If true, clear all previous selections (default: false)
     */
    public selectNode(nodeId: string, clearPrevious: boolean = false): void {
        if (clearPrevious) {
            this.clearSelection(); // Use clearSelection to also delete temp group
        }
        
        this.selectedNodes.add(nodeId);
        this.updateTempSelectionGroup(); // Create/update temp group if multi-select
        this.dispatchSelectionChanged();
    }
    
    /**
     * Select a group
     * @param groupId - Group ID to select
     * @param clearPrevious - If true, clear all previous selections (default: false)
     */
    public selectGroup(groupId: string, clearPrevious: boolean = false): void {
        if (clearPrevious) {
            this.selectedNodes.clear();
            this.selectedGroups.clear();
        }
        
        this.selectedGroups.add(groupId);
        this.dispatchSelectionChanged();
    }
    
    /**
     * Toggle selection of an item (node or group)
     * If item is node: toggle in selectedNodes
     * If item is group: toggle in selectedGroups
     * 
     * NOTE: This method auto-detects item type via heuristic:
     * - If item is in selectedNodes or starts with common node prefixes → treat as node
     * - If item is in selectedGroups or starts with 'group-' → treat as group
     * 
     * @param itemId - Node or Group ID
     */
    public toggleSelection(itemId: string): void {
        // Try node first
        if (this.selectedNodes.has(itemId)) {
            this.selectedNodes.delete(itemId);
            this.updateTempSelectionGroup(); // Update temp group after removal
            this.dispatchSelectionChanged();
            return;
        }
        
        // Try group
        if (this.selectedGroups.has(itemId)) {
            this.selectedGroups.delete(itemId);
            this.dispatchSelectionChanged();
            return;
        }
        
        // Not selected yet - heuristic to determine type
        // Groups usually have 'group-' prefix or UUID patterns
        if (itemId.startsWith('group-') || itemId.includes('group')) {
            this.selectedGroups.add(itemId);
        } else {
            // Default to node
            this.selectedNodes.add(itemId);
        }
        
        this.updateTempSelectionGroup(); // Create/update temp group after addition
        this.dispatchSelectionChanged();
    }
    
    /**
     * Clear all selections (nodes + groups)
     */
    public clearSelection(): void {
        const hadSelection = this.selectedNodes.size > 0 || this.selectedGroups.size > 0;
        
        this.selectedNodes.clear();
        this.selectedGroups.clear();
        
        // TEMP GROUP ARCHITECTURE: Delete temp selection group
        const groupService = LogicGraphGroupService.getInstance();
        groupService.deleteTempSelectionGroup();
        
        if (hadSelection) {
            this.dispatchSelectionChanged();
        }
    }
    
    /**
     * Deselect a specific node
     * @param nodeId - Node ID to deselect
     */
    public deselectNode(nodeId: string): void {
        if (this.selectedNodes.has(nodeId)) {
            this.selectedNodes.delete(nodeId);
            this.updateTempSelectionGroup(); // Update temp group after removal
            this.dispatchSelectionChanged();
        }
    }
    
    /**
     * Deselect a specific group
     * @param groupId - Group ID to deselect
     */
    public deselectGroup(groupId: string): void {
        if (this.selectedGroups.has(groupId)) {
            this.selectedGroups.delete(groupId);
            this.dispatchSelectionChanged();
        }
    }
    
    // ============================================================================
    // MULTI-SELECT
    // ============================================================================
    
    /**
     * Select multiple items at once
     * @param itemIds - Array of node/group IDs
     * @param clearPrevious - If true, clear previous selections first (default: true)
     */
    public selectMultiple(itemIds: string[], clearPrevious: boolean = true): void {
        if (clearPrevious) {
            this.clearSelection(); // Use clearSelection to also delete temp group
        }
        
        // Auto-detect item type via heuristic
        itemIds.forEach(itemId => {
            if (itemId.startsWith('group-') || itemId.includes('group')) {
                this.selectedGroups.add(itemId);
            } else {
                this.selectedNodes.add(itemId);
            }
        });
        
        this.updateTempSelectionGroup(); // Create temp group for multi-select
        this.dispatchSelectionChanged();
    }
    
    /**
     * Select all nodes and groups within a rectangle (Rectangle Select)
     * FIX BUG-LG-018: Extended to support group selection
     * 
     * @param nodeIds - Array of node IDs within rectangle
     * @param groupIds - Array of group IDs within rectangle (optional, default: [])
     * @param clearPrevious - If true, clear previous selections first (default: true)
     */
    public selectInRectangle(nodeIds: string[], groupIds: string[] = [], clearPrevious: boolean = true): void {
        if (clearPrevious) {
            this.clearSelection(); // Use clearSelection to also delete temp group
        }
        
        nodeIds.forEach(nodeId => {
            this.selectedNodes.add(nodeId);
        });
        
        groupIds.forEach(groupId => {
            this.selectedGroups.add(groupId);
        });
        
        // AUTO-QA: Log selection for validation
        console.log('[AUTO-QA] [BUG-LG-018] Box-Select:', {
            boxBounds: 'calculated',
            selectedNodes: nodeIds,
            selectedGroups: groupIds,
            excludedNodesInGroups: 0
        });
        
        this.updateTempSelectionGroup(); // Create temp group for multi-select
        this.dispatchSelectionChanged();
    }
    
    // ============================================================================
    // EVENT HANDLERS (PRIVATE)
    // ============================================================================
    
    /**
     * Handle Layer Panel node selection event
     * @param event - Event payload {nodeId: string (Layer-ID!), shiftKey: boolean, ctrlKey: boolean}
     * @private
     * 
     * NOTE (2025-11-29 BUG-FIX): This handler is now a NO-OP!
     * The selection is ALREADY handled by useLayersPanelSelection.handleItemClick().
     * This handler was causing a DOUBLE-SELECTION bug where:
     * 1. handleItemClick() calls selectNode(id, false) → adds node
     * 2. This handler toggles selection → REMOVES the node (because it's already selected!)
     * 
     * The event is still published for other listeners (Inspector, RightSidebar) but
     * SelectionService should NOT act on it since the selection is already done.
     */
    private handleLayerNodeSelected(event: any): void {
        // NO-OP: Selection already handled by useLayersPanelSelection.handleItemClick()
        // This event is for INFORMING other components, not for changing selection state.
        if (false) {
            // Keep old code commented for reference
            const { nodeId: layerId, shiftKey, ctrlKey } = event;
            const multiSelectMode = shiftKey || ctrlKey;
            const canvasSession = CanvasSessionService.getInstance();
            const canvasId = canvasSession.getCanvasIdForLayerItem(layerId);
            if (!canvasId) return;
            if (multiSelectMode) {
                if (this.selectedNodes.has(canvasId)) {
                    this.selectedNodes.delete(canvasId);
                } else {
                    this.selectedNodes.add(canvasId);
                }
            } else {
                this.selectedNodes.clear();
                this.selectedGroups.clear();
                this.selectedNodes.add(canvasId);
            }
            this.dispatchSelectionChanged();
        }
    }
    
    /**
     * Handle Layer Panel group selection event
     * @param event - Event payload {groupId: string (Layer-ID!), shiftKey: boolean, ctrlKey: boolean}
     * @private
     * 
     * NOTE (2025-11-29 BUG-FIX): This handler is now a NO-OP!
     * The selection is ALREADY handled by useLayersPanelSelection.handleItemClick().
     * This handler was causing a DOUBLE-SELECTION bug where:
     * 1. handleItemClick() calls selectGroup(id, false) → adds group
     * 2. This handler toggles selection → REMOVES the group (because it's already selected!)
     * 
     * The event is still published for other listeners (Inspector, RightSidebar) but
     * SelectionService should NOT act on it since the selection is already done.
     */
    private handleLayerGroupSelected(event: any): void {
        // NO-OP: Selection already handled by useLayersPanelSelection.handleItemClick()
        // This event is for INFORMING other components, not for changing selection state.
        if (false) {
            // Keep old code commented for reference
            const { groupId: layerId, shiftKey, ctrlKey } = event;
            const multiSelectMode = shiftKey || ctrlKey;
            const canvasSession = CanvasSessionService.getInstance();
            const canvasId = canvasSession.getCanvasIdForLayerItem(layerId);
            if (!canvasId) return;
            if (multiSelectMode) {
                if (this.selectedGroups.has(canvasId)) {
                    this.selectedGroups.delete(canvasId);
                } else {
                    this.selectedGroups.add(canvasId);
                }
            } else {
                this.selectedNodes.clear();
                this.selectedGroups.clear();
                this.selectedGroups.add(canvasId);
            }
            this.dispatchSelectionChanged();
        }
    }
    
    // ============================================================================
    // EVENT DISPATCHING (PRIVATE)
    // ============================================================================
    
    /**
     * Dispatch selection changed event to EventBus
     * Payload: {selectedNodes: string[], selectedGroups: string[]}
     * @private
     */
    private dispatchSelectionChanged(): void {
        const payload = {
            selectedNodes: Array.from(this.selectedNodes),
            selectedGroups: Array.from(this.selectedGroups)
        };
        
        // Dispatch both event names for compatibility
        // - canvas:selection-changed: For LogicGraphCanvas re-render
        // - logicgraph:selection-changed: For LogicGraphNodes highlight update
        this.eventBus.publish('canvas:selection-changed', payload);
        this.eventBus.publish('logicgraph:selection-changed', payload);
    }
    
    // ============================================================================
    // TEMP SELECTION GROUP (PRIVATE)
    // ============================================================================
    
    /**
     * Create or update the temporary selection group based on current selectedNodes.
     * - If 2+ nodes selected: create temp group
     * - If 1 node selected: delete temp group (single-node drag handled by Node.tsx)
     * - If 0 nodes selected: delete temp group
     * 
     * @private
     */
    private updateTempSelectionGroup(): void {
        const groupService = LogicGraphGroupService.getInstance();
        
        // Only create temp group for multi-select (2+ nodes)
        if (this.selectedNodes.size >= 2 && this.graph) {
            groupService.createTempSelectionGroup(Array.from(this.selectedNodes), this.graph);
        } else {
            // Single node or no nodes: delete temp group
            groupService.deleteTempSelectionGroup();
        }
    }
}
