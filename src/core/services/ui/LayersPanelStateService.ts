/**
 * LayersPanelStateService
 * 
 * Manages UI state for LayersPanel:
 * - Item selection (multi-select, range-select)
 * - Context menu state
 * - Collapse states (groups, sections)
 * 
 * Singleton pattern for global state access
 */

import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    itemId: string | null;
    itemType: 'node' | 'group' | null;
    isLoaded: boolean;
}

export class LayersPanelStateService {
    private static instance: LayersPanelStateService | null = null;

    // Selection state
    private selectedItems: Set<string> = new Set();
    private lastSelectedId: string | null = null;

    // Context menu state
    private contextMenu: ContextMenuState = {
        visible: false,
        x: 0,
        y: 0,
        itemId: null,
        itemType: null,
        isLoaded: false
    };

    // Collapse states
    private collapsedGroups: Set<string> = new Set();
    private ungroupedCollapsed: boolean = true;
    private unloadedGroupsCollapsed: boolean = true;

    // Listeners for state changes
    private stateChangeListeners: Set<() => void> = new Set();

    private constructor() {
        // PHASE 0.10.5: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('layers-panel-state', () => {
            console.log('[LayersPanelState] 🎯 TRIGGERED - State:', {
                selectedItemsCount: this.selectedItems.size,
                lastSelectedId: this.lastSelectedId,
                contextMenuVisible: this.contextMenu.visible,
                collapsedGroupsCount: this.collapsedGroups.size
            });
        });

        // EXAMPLE FLOW: Demonstriert UI-State-Operationen
        DataflowServiceRegistry.registerExampleCallback('layers-panel-state', async () => {
            console.log('[LayersPanelState] 🧪 EXAMPLE FLOW - Starting UI state demo...');
            
            try {
                // Track initial state
                const initialSelectedCount = this.selectedItems.size;
                const initialCollapsedCount = this.collapsedGroups.size;
                console.log('[LayersPanelState] 🧪 Step 1 - Initial state:', { 
                    selectedItems: initialSelectedCount, 
                    collapsedGroups: initialCollapsedCount 
                });

                // Step 2: Add items to selection
                this.addToSelection('__mock-layer-item-1__');
                this.addToSelection('__mock-layer-item-2__');
                console.log('[LayersPanelState] 🧪 Step 2 - Added mock items to selection:', {
                    selectedItems: this.selectedItems.size,
                    contains1: this.selectedItems.has('__mock-layer-item-1__'),
                    contains2: this.selectedItems.has('__mock-layer-item-2__')
                });

                // Step 3: Toggle group collapse
                const testGroupId = '__mock-group-folder__';
                this.toggleGroupCollapse(testGroupId);
                const isCollapsed = this.isGroupCollapsed(testGroupId);
                console.log('[LayersPanelState] 🧪 Step 3 - Toggled mock group collapse:', {
                    groupId: testGroupId,
                    isCollapsed
                });

                // Step 4: Toggle selection
                this.toggleSelection('__mock-layer-item-1__');
                console.log('[LayersPanelState] 🧪 Step 4 - Toggled item-1 selection:', {
                    selectedItems: this.selectedItems.size,
                    contains1: this.selectedItems.has('__mock-layer-item-1__')
                });

                await new Promise(resolve => setTimeout(resolve, 150));

                // Step 5: Cleanup
                this.removeFromSelection('__mock-layer-item-2__');
                if (isCollapsed) {
                    this.toggleGroupCollapse(testGroupId); // Toggle back
                }
                this.collapsedGroups.delete(testGroupId); // Ensure cleanup
                console.log('[LayersPanelState] 🧪 Step 5 - Cleanup complete:', {
                    selectedItems: this.selectedItems.size,
                    collapsedGroups: this.collapsedGroups.size
                });

                console.log('[LayersPanelState] ✅ EXAMPLE FLOW COMPLETE:', {
                    initialSelectedCount,
                    finalSelectedCount: this.selectedItems.size,
                    cleanedUp: !this.collapsedGroups.has(testGroupId)
                });

                return { success: true, cleanedUp: true };
            } catch (error) {
                console.error('[LayersPanelState] ❌ EXAMPLE FLOW ERROR:', error);
                return { success: false, error: String(error) };
            }
        });
    }

    public static getInstance(): LayersPanelStateService {
        if (!this.instance) {
            this.instance = new LayersPanelStateService();
        }
        return this.instance;
    }

    // ============================================================================
    // SELECTION MANAGEMENT
    // ============================================================================

    public getSelectedItems(): Set<string> {
        return new Set(this.selectedItems);
    }

    public setSelectedItems(items: Set<string>): void {
        this.selectedItems = new Set(items);
        this.notifyStateChange();
    }

    public addToSelection(id: string): void {
        this.selectedItems.add(id);
        this.notifyStateChange();
    }

    public removeFromSelection(id: string): void {
        this.selectedItems.delete(id);
        this.notifyStateChange();
    }

    public toggleSelection(id: string): void {
        if (this.selectedItems.has(id)) {
            this.selectedItems.delete(id);
        } else {
            this.selectedItems.add(id);
        }
        this.notifyStateChange();
    }

    public clearSelection(): void {
        this.selectedItems.clear();
        this.lastSelectedId = null;
        this.notifyStateChange();
    }

    public isSelected(id: string): boolean {
        return this.selectedItems.has(id);
    }

    public getLastSelectedId(): string | null {
        return this.lastSelectedId;
    }

    public setLastSelectedId(id: string | null): void {
        this.lastSelectedId = id;
    }

    /**
     * Handle item click with modifier keys (CTRL, Shift)
     */
    public handleItemClick(
        id: string,
        isGroup: boolean,
        ctrlKey: boolean,
        shiftKey: boolean,
        allSelectableIds: string[]
    ): void {
        if (ctrlKey) {
            // CTRL: Toggle single item
            this.toggleSelection(id);
            this.lastSelectedId = id;
        } else if (shiftKey && this.lastSelectedId) {
            // Shift: Range select
            const startIndex = allSelectableIds.indexOf(this.lastSelectedId);
            const endIndex = allSelectableIds.indexOf(id);

            if (startIndex !== -1 && endIndex !== -1) {
                const minIdx = Math.min(startIndex, endIndex);
                const maxIdx = Math.max(startIndex, endIndex);
                const rangeIds = allSelectableIds.slice(minIdx, maxIdx + 1);

                rangeIds.forEach(rangeId => this.selectedItems.add(rangeId));
                this.notifyStateChange();
            } else {
                // Fallback: single select
                this.selectedItems = new Set([id]);
                this.lastSelectedId = id;
                this.notifyStateChange();
            }
        } else {
            // Single select
            this.selectedItems = new Set([id]);
            this.lastSelectedId = id;
            this.notifyStateChange();
        }
    }

    // ============================================================================
    // CONTEXT MENU MANAGEMENT
    // ============================================================================

    public getContextMenu(): ContextMenuState {
        return { ...this.contextMenu };
    }

    public showContextMenu(x: number, y: number, itemId: string, itemType: 'node' | 'group', isLoaded: boolean): void {
        this.contextMenu = {
            visible: true,
            x,
            y,
            itemId,
            itemType,
            isLoaded
        };
        this.notifyStateChange();
    }

    public hideContextMenu(): void {
        this.contextMenu = { ...this.contextMenu, visible: false };
        this.notifyStateChange();
    }

    // ============================================================================
    // COLLAPSE STATE MANAGEMENT
    // ============================================================================

    public isGroupCollapsed(groupId: string): boolean {
        return this.collapsedGroups.has(groupId);
    }

    public toggleGroupCollapse(groupId: string): void {
        if (this.collapsedGroups.has(groupId)) {
            this.collapsedGroups.delete(groupId);
        } else {
            this.collapsedGroups.add(groupId);
        }
        this.notifyStateChange();
    }

    public isUngroupedCollapsed(): boolean {
        return this.ungroupedCollapsed;
    }

    public setUngroupedCollapsed(collapsed: boolean): void {
        this.ungroupedCollapsed = collapsed;
        this.notifyStateChange();
    }

    public isUnloadedGroupsCollapsed(): boolean {
        return this.unloadedGroupsCollapsed;
    }

    public setUnloadedGroupsCollapsed(collapsed: boolean): void {
        this.unloadedGroupsCollapsed = collapsed;
        this.notifyStateChange();
    }

    // ============================================================================
    // STATE CHANGE NOTIFICATIONS
    // ============================================================================

    public addStateChangeListener(listener: () => void): void {
        this.stateChangeListeners.add(listener);
    }

    public removeStateChangeListener(listener: () => void): void {
        this.stateChangeListeners.delete(listener);
    }

    private notifyStateChange(): void {
        this.stateChangeListeners.forEach(listener => listener());
    }

    // ============================================================================
    // RESET
    // ============================================================================

    public reset(): void {
        this.selectedItems.clear();
        this.lastSelectedId = null;
        this.contextMenu = {
            visible: false,
            x: 0,
            y: 0,
            itemId: null,
            itemType: null,
            isLoaded: false
        };
        this.collapsedGroups.clear();
        this.ungroupedCollapsed = true;
        this.unloadedGroupsCollapsed = true;
        this.notifyStateChange();
    }
}
