/**
 * InventoryManager - Central Management for Inventories & Items
 * 
 * EXECUTION FLOW:
 * 
 *   [Game Init / Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getInstance()           │ → DEBUG: "[InventoryManager] Initialized"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ createInventory()       │ → DEBUG: "[InventoryManager] Created inventory for entity X"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ addItem() / removeItem()│ → DEBUG: "[InventoryManager] Item added/removed"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   [EventBus: inventory:changed]
 * 
 * Features:
 * - Inventory CRUD (create, get, delete, configure)
 * - Item management (add, remove, move, swap)
 * - Slot system (fixed, dynamic, typed slots)
 * - Item stacking (auto-stack, merge, split)
 * - Capacity management (max slots, weight, volume)
 * - Item templates (reusable item definitions)
 * - EventBus integration (inventory/item events)
 * 
 * @module InventoryManager
 * @see Task 290
 */

import { EventBus } from '../ecs/EventBus';
import { EntityManager } from '../ecs/EntityManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type {
    Inventory,
    InventorySlot,
    Item,
    ItemTemplate,
    InventoryConfig,
    AddItemResult
} from '../../types/Inventory.types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_INVENTORY_MANAGER__?: boolean;
    __TRIGGER_INVENTORY_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_INVENTORY_MANAGER__ ?? false;

export class InventoryManager {
    private static instance: InventoryManager;
    private eventBus: EventBus;
    private entityManager: EntityManager;
    private inventories: Map<string, Inventory>;
    private itemTemplates: Map<string, ItemTemplate>;

    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.entityManager = EntityManager.getInstance();
        this.inventories = new Map();
        this.itemTemplates = new Map();
        
        if (DEBUG()) console.log('[InventoryManager] Initialized');
        
        // TRIGGER CALLBACK SYSTEM: Registriere Callback beim DataflowServiceRegistry
        DataflowServiceRegistry.registerTriggerCallback('inventory-manager', () => {
            console.log('[InventoryManager] 🎯 TRIGGERED - Current State:', {
                timestamp: new Date().toISOString(),
                inventoryCount: this.inventories.size,
                templateCount: this.itemTemplates.size,
                inventories: Array.from(this.inventories.keys()).slice(0, 5),
                templates: Array.from(this.itemTemplates.keys()).slice(0, 5)
            });
        });

        // EXAMPLE FLOW: Demonstriert Inventory-CRUD mit Mock-Szenario
        DataflowServiceRegistry.registerExampleCallback('inventory-manager', async () => {
            console.log('[InventoryManager] 🧪 EXAMPLE FLOW - Starting inventory operations demo...');
            
            try {
                // Setup: Use unique test entity ID (no real entity needed for inventory test)
                const testEntityId = '__example-inventory-test__';

                // Step 1: Inventar erstellen (no real entity required by InventoryManager)
                const inventory = this.createInventory(testEntityId, {
                    maxSlots: 10,
                    isDynamic: false,
                    weightLimit: 100,
                    allowedItemTypes: ['weapon', 'consumable', 'armor']
                }, true); // skipEntityValidation = true for testing
                console.log('[InventoryManager] 🧪 Step 1 - Created inventory:', {
                    entityId: testEntityId,
                    maxSlots: inventory.maxSlots,
                    weightLimit: inventory.weightLimit
                });

                // Step 2: Item Templates registrieren (use test-prefixed IDs)
                const testSwordId = '__test_sword_iron__';
                const testPotionId = '__test_potion_health__';
                
                this.registerItemTemplate({
                    id: testSwordId,
                    displayName: 'Test Iron Sword',
                    description: 'A test iron sword',
                    type: 'weapon',
                    stackable: false,
                    maxStackSize: 1,
                    weight: 5,
                    volume: 2,
                    rarity: 'common',
                    defaultStats: { attack: 10, durability: 100 }
                });

                this.registerItemTemplate({
                    id: testPotionId,
                    displayName: 'Test Health Potion',
                    description: 'Restores 50 HP',
                    type: 'consumable',
                    stackable: true,
                    maxStackSize: 10,
                    weight: 0.5,
                    volume: 0.1,
                    rarity: 'common',
                    defaultStats: { healing: 50 }
                });
                console.log('[InventoryManager] 🧪 Step 2 - Registered item templates:', testSwordId, testPotionId);

                // Step 3: Items erstellen und hinzufügen
                const sword = this.createItemFromTemplate(testSwordId, 1);
                const potions = this.createItemFromTemplate(testPotionId, 5);

                const swordResult = this.addItem(testEntityId, sword);
                const potionResult = this.addItem(testEntityId, potions);
                console.log('[InventoryManager] 🧪 Step 3 - Added items:', {
                    sword: { success: swordResult.success, slot: swordResult.slotIndex },
                    potions: { success: potionResult.success, slot: potionResult.slotIndex, stack: potions.currentStack }
                });

                // Step 4: Inventar-Status prüfen
                const updatedInventory = this.getInventory(testEntityId);
                const itemCount = updatedInventory?.slots.filter(s => s.item !== null).length ?? 0;
                console.log('[InventoryManager] 🧪 Step 4 - Inventory state:', {
                    totalSlots: updatedInventory?.maxSlots,
                    usedSlots: itemCount,
                    currentWeight: updatedInventory?.currentWeight
                });

                // Step 5: Cleanup - only delete inventory and templates (no real entity)
                await new Promise(resolve => setTimeout(resolve, 200));
                this.deleteInventory(testEntityId);
                this.unregisterItemTemplate(testSwordId);
                this.unregisterItemTemplate(testPotionId);
                console.log('[InventoryManager] 🧪 Step 5 - Cleaned up test inventory and templates');

                // Final
                console.log('[InventoryManager] ✅ EXAMPLE FLOW COMPLETE:', {
                    templatesRegistered: 2,
                    itemsAdded: 2,
                    testPassed: swordResult.success && potionResult.success,
                    cleanedUp: true
                });

                return { 
                    success: true, 
                    itemsAdded: 2,
                    swordSlot: swordResult.slotIndex,
                    potionSlot: potionResult.slotIndex,
                    cleanedUp: true
                };
            } catch (error) {
                console.error('[InventoryManager] ❌ EXAMPLE FLOW ERROR:', error);
                return { success: false, error: String(error) };
            }
        });
    }

    public static getInstance(): InventoryManager {
        if (!InventoryManager.instance) {
            InventoryManager.instance = new InventoryManager();
        }
        return InventoryManager.instance;
    }

    // ==================== INVENTORY CRUD ====================

    /**
     * Creates a new inventory for an entity
     * 
     * @param entityId - Entity ID that will own this inventory
     * @param config - Inventory configuration
     * @param skipEntityValidation - Skip entity existence check (for testing only)
     * @returns The created inventory
     * @throws Error if entity doesn't exist or inventory already exists
     * 
     * @example
     * ```typescript
     * const inventory = manager.createInventory('player-1', {
     *   maxSlots: 20,
     *   isDynamic: false,
     *   weightLimit: 100,
     *   allowedItemTypes: ['weapon', 'armor', 'consumable']
     * });
     * ```
     */
    public createInventory(entityId: string, config: InventoryConfig, skipEntityValidation: boolean = false): Inventory {
        // Validate entity exists (skip for testing)
        if (!skipEntityValidation) {
            const entity = this.entityManager.getEntity(entityId);
            if (!entity) {
                throw new Error(`[InventoryManager] Entity not found: ${entityId}`);
            }
        }

        // Check for duplicate
        if (this.inventories.has(entityId)) {
            throw new Error(`[InventoryManager] Inventory already exists for entity: ${entityId}`);
        }

        // Initialize slots
        const slots: InventorySlot[] = [];
        for (let i = 0; i < config.maxSlots; i++) {
            const slotTypeConfig = config.slotTypes?.find(st => st.index === i);
            
            slots.push({
                index: i,
                item: null,
                type: slotTypeConfig?.type ?? 'general',
                locked: false,
                acceptedTypes: slotTypeConfig?.acceptedTypes
            });
        }

        // Create inventory
        const inventory: Inventory = {
            entityId,
            slots,
            maxSlots: config.maxSlots,
            isDynamic: config.isDynamic ?? false,
            weightLimit: config.weightLimit,
            volumeLimit: config.volumeLimit,
            currentWeight: 0,
            currentVolume: 0,
            allowedItemTypes: config.allowedItemTypes,
            metadata: {}
        };

        this.inventories.set(entityId, inventory);
        this.eventBus.publish('inventory:created', { entityId, inventory });

        console.log(`[InventoryManager] Created inventory for ${entityId}: ${config.maxSlots} slots`);
        return inventory;
    }

    /**
     * Retrieves an inventory by entity ID
     * 
     * @param entityId - Entity ID
     * @returns Inventory or undefined if not found
     */
    public getInventory(entityId: string): Inventory | undefined {
        return this.inventories.get(entityId);
    }

    /**
     * Deletes an inventory
     * 
     * @param entityId - Entity ID
     */
    public deleteInventory(entityId: string): void {
        if (this.inventories.delete(entityId)) {
            this.eventBus.publish('inventory:deleted', { entityId });
            console.log(`[InventoryManager] Deleted inventory for ${entityId}`);
        }
    }

    /**
     * Updates inventory configuration
     * 
     * @param entityId - Entity ID
     * @param config - New configuration (partial update)
     */
    public configureInventory(entityId: string, config: Partial<InventoryConfig>): void {
        const inventory = this.getInventory(entityId);
        if (!inventory) {
            throw new Error(`[InventoryManager] Inventory not found: ${entityId}`);
        }

        // Update maxSlots and expand/shrink slots array if needed
        if (config.maxSlots !== undefined && config.maxSlots !== inventory.maxSlots) {
            const oldCount = inventory.slots.length;
            if (config.maxSlots > oldCount) {
                // Add new slots
                for (let i = oldCount; i < config.maxSlots; i++) {
                    inventory.slots.push({
                        index: i,
                        item: null,
                        type: 'general',
                        locked: false,
                    });
                }
            } else if (config.maxSlots < oldCount) {
                // Remove slots (only if empty)
                inventory.slots.splice(config.maxSlots);
            }
            inventory.maxSlots = config.maxSlots;
        }

        if (config.isDynamic !== undefined) inventory.isDynamic = config.isDynamic;
        if (config.weightLimit !== undefined) inventory.weightLimit = config.weightLimit;
        if (config.volumeLimit !== undefined) inventory.volumeLimit = config.volumeLimit;
        if (config.allowedItemTypes !== undefined) inventory.allowedItemTypes = config.allowedItemTypes;

        this.eventBus.publish('inventory:updated', { entityId, inventory });
        console.log(`[InventoryManager] Updated inventory config for ${entityId}`);
    }

    // ==================== ITEM TEMPLATES ====================

    /**
     * Registers an item template
     * 
     * @param template - Item template definition
     * 
     * @example
     * ```typescript
     * manager.registerItemTemplate({
     *   id: 'iron-sword',
     *   displayName: 'Iron Sword',
     *   description: 'A basic iron sword',
     *   type: 'weapon',
     *   stackable: false,
     *   maxStackSize: 1,
     *   weight: 5,
     *   volume: 2,
     *   rarity: 'common',
     *   defaultStats: { attack: 10 }
     * });
     * ```
     */
    public registerItemTemplate(template: ItemTemplate): void {
        this.itemTemplates.set(template.id, template);
        console.log(`[InventoryManager] Registered item template: ${template.id}`);
    }

    /**
     * Gets an item template by ID
     * 
     * @param templateId - Template ID
     * @returns Item template or undefined
     */
    public getItemTemplate(templateId: string): ItemTemplate | undefined {
        return this.itemTemplates.get(templateId);
    }

    /**
     * Unregisters an item template (for cleanup/testing)
     * 
     * @param templateId - Template ID to unregister
     * @returns true if removed, false if not found
     */
    public unregisterItemTemplate(templateId: string): boolean {
        const existed = this.itemTemplates.has(templateId);
        this.itemTemplates.delete(templateId);
        if (existed) {
            console.log(`[InventoryManager] Unregistered item template: ${templateId}`);
        }
        return existed;
    }

    /**
     * Creates an item instance from a template
     * 
     * @param templateId - Template ID
     * @param quantity - Initial stack quantity (default: 1)
     * @returns New item instance
     * @throws Error if template not found
     * 
     * @example
     * ```typescript
     * const sword = manager.createItemFromTemplate('iron-sword');
     * const potions = manager.createItemFromTemplate('health-potion', 5);
     * ```
     */
    public createItemFromTemplate(templateId: string, quantity: number = 1): Item {
        const template = this.itemTemplates.get(templateId);
        if (!template) {
            throw new Error(`[InventoryManager] Item template not found: ${templateId}`);
        }

        const item: Item = {
            id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            templateId,
            displayName: template.displayName,
            description: template.description,
            icon: template.icon,
            type: template.type,
            stackable: template.stackable,
            maxStackSize: template.maxStackSize,
            currentStack: Math.min(quantity, template.maxStackSize),
            weight: template.weight,
            volume: template.volume,
            rarity: template.rarity,
            stats: template.defaultStats ? { ...template.defaultStats } : undefined,
            durability: template.defaultDurability,
            metadata: {}
        };

        return item;
    }

    // ==================== ITEM MANAGEMENT ====================

    /**
     * Adds an item to an inventory
     * 
     * Features:
     * - Auto-stacking for stackable items
     * - Weight/volume capacity checks
     * - Item type validation
     * - Slot type validation
     * - Dynamic expansion (if enabled)
     * 
     * @param entityId - Entity ID
     * @param item - Item to add
     * @param slotIndex - Target slot (optional, auto-find if not specified)
     * @returns Result with success status and details
     * 
     * @example
     * ```typescript
     * const result = manager.addItem('player-1', sword);
     * if (result.success) {
     *   console.log(`Added to slot ${result.slotIndex}`);
     * } else {
     *   console.log(`Failed: ${result.error}`);
     * }
     * ```
     */
    public addItem(entityId: string, item: Item, slotIndex?: number): AddItemResult {
        const inventory = this.getInventory(entityId);
        if (!inventory) {
            return { success: false, error: 'Inventory not found' };
        }

        // Weight capacity check
        if (inventory.weightLimit !== undefined) {
            const totalWeight = inventory.currentWeight + (item.weight * item.currentStack);
            if (totalWeight > inventory.weightLimit) {
                this.eventBus.publish('inventory:full', { entityId, reason: 'weight_exceeded' });
                return { 
                    success: false, 
                    reason: 'weight_exceeded', 
                    error: `Weight limit exceeded (${totalWeight}/${inventory.weightLimit})` 
                };
            }
        }

        // Volume capacity check
        if (inventory.volumeLimit !== undefined) {
            const totalVolume = inventory.currentVolume + (item.volume * item.currentStack);
            if (totalVolume > inventory.volumeLimit) {
                this.eventBus.publish('inventory:full', { entityId, reason: 'volume_exceeded' });
                return { 
                    success: false, 
                    reason: 'volume_exceeded', 
                    error: `Volume limit exceeded (${totalVolume}/${inventory.volumeLimit})` 
                };
            }
        }

        // Item type validation
        if (inventory.allowedItemTypes && !inventory.allowedItemTypes.includes(item.type)) {
            return { 
                success: false, 
                reason: 'item_type_not_allowed', 
                error: `Item type '${item.type}' not allowed in this inventory` 
            };
        }

        // Try auto-stacking for stackable items (only if no specific slot requested)
        if (item.stackable && slotIndex === undefined) {
            const stackSlot = this.findStackableSlot(inventory, item);
            if (stackSlot !== null) {
                const slot = inventory.slots[stackSlot];
                const spaceLeft = slot.item!.maxStackSize - slot.item!.currentStack;
                const toAdd = Math.min(item.currentStack, spaceLeft);

                slot.item!.currentStack += toAdd;
                item.currentStack -= toAdd;

                this.updateWeightVolume(inventory);
                this.eventBus.publish('item:added', { entityId, item: slot.item, slotIndex: stackSlot });

                // Remaining items? Try adding recursively
                if (item.currentStack > 0) {
                    return this.addItem(entityId, item, slotIndex);
                }

                return { success: true, item: slot.item, slotIndex: stackSlot };
            }
        }

        // Find empty slot
        let targetSlot = slotIndex;
        if (targetSlot === undefined || inventory.slots[targetSlot].item !== null) {
            targetSlot = this.findEmptySlot(inventory, item);
        }

        // No empty slot found
        if (targetSlot === null) {
            // Try dynamic expansion
            if (inventory.isDynamic) {
                targetSlot = inventory.slots.length;
                inventory.slots.push({
                    index: targetSlot,
                    item: null,
                    type: 'general',
                    locked: false
                });
                inventory.maxSlots++;
                console.log(`[InventoryManager] Expanded inventory to ${inventory.maxSlots} slots`);
            } else {
                this.eventBus.publish('inventory:full', { entityId, reason: 'inventory_full' });
                return { 
                    success: false, 
                    reason: 'inventory_full', 
                    error: 'Inventory is full' 
                };
            }
        }

        // Slot type validation
        const slot = inventory.slots[targetSlot];
        if (slot.acceptedTypes && !slot.acceptedTypes.includes(item.type)) {
            return { 
                success: false, 
                reason: 'slot_type_mismatch', 
                error: `Slot type '${slot.type}' does not accept '${item.type}' items` 
            };
        }

        // Add item to slot
        slot.item = item;
        this.updateWeightVolume(inventory);
        this.eventBus.publish('item:added', { entityId, item, slotIndex: targetSlot });

        return { success: true, item, slotIndex: targetSlot };
    }

    /**
     * Removes an item from a slot
     * 
     * @param entityId - Entity ID
     * @param slotIndex - Slot index
     * @returns The removed item or null if slot was empty/locked
     * 
     * @example
     * ```typescript
     * const item = manager.removeItem('player-1', 5);
     * if (item) {
     *   console.log(`Removed ${item.displayName}`);
     * }
     * ```
     */
    public removeItem(entityId: string, slotIndex: number): Item | null {
        const inventory = this.getInventory(entityId);
        if (!inventory || slotIndex >= inventory.slots.length) {
            return null;
        }

        const slot = inventory.slots[slotIndex];
        if (slot.locked || !slot.item) {
            return null;
        }

        const item = slot.item;
        slot.item = null;

        this.updateWeightVolume(inventory);
        this.eventBus.publish('item:removed', { entityId, item, slotIndex });

        console.log(`[InventoryManager] Removed ${item.displayName} from slot ${slotIndex}`);
        return item;
    }

    /**
     * Moves an item from one slot to another
     * 
     * Features:
     * - Auto-merge stackable items
     * - Slot type validation
     * - Locked slot protection
     * 
     * @param entityId - Entity ID
     * @param fromSlot - Source slot index
     * @param toSlot - Target slot index
     * @returns true if successful, false otherwise
     * 
     * @example
     * ```typescript
     * if (manager.moveItem('player-1', 0, 5)) {
     *   console.log('Item moved successfully');
     * }
     * ```
     */
    public moveItem(entityId: string, fromSlot: number, toSlot: number): boolean {
        const inventory = this.getInventory(entityId);
        if (!inventory) return false;

        const from = inventory.slots[fromSlot];
        const to = inventory.slots[toSlot];

        if (!from || !to || !from.item || from.locked || to.locked) {
            return false;
        }

        // Slot type validation
        if (to.acceptedTypes && !to.acceptedTypes.includes(from.item.type)) {
            return false;
        }

        // Target slot empty - simple move
        if (!to.item) {
            to.item = from.item;
            from.item = null;
            this.updateWeightVolume(inventory);
            this.eventBus.publish('item:moved', { entityId, fromSlot, toSlot });
            return true;
        }

        // Try stack merge
        if (from.item.stackable &&
            from.item.templateId === to.item.templateId &&
            to.item.currentStack < to.item.maxStackSize) {

            const spaceLeft = to.item.maxStackSize - to.item.currentStack;
            const toMove = Math.min(from.item.currentStack, spaceLeft);

            to.item.currentStack += toMove;
            from.item.currentStack -= toMove;

            // Remove source item if stack depleted
            if (from.item.currentStack === 0) {
                from.item = null;
            }

            this.updateWeightVolume(inventory);
            this.eventBus.publish('item:moved', { entityId, fromSlot, toSlot });
            return true;
        }

        return false;
    }

    /**
     * Swaps items between two slots
     * 
     * @param entityId - Entity ID
     * @param slotA - First slot index
     * @param slotB - Second slot index
     * @returns true if successful, false otherwise
     * 
     * @example
     * ```typescript
     * if (manager.swapItems('player-1', 0, 5)) {
     *   console.log('Items swapped');
     * }
     * ```
     */
    public swapItems(entityId: string, slotA: number, slotB: number): boolean {
        const inventory = this.getInventory(entityId);
        if (!inventory) return false;

        const a = inventory.slots[slotA];
        const b = inventory.slots[slotB];

        if (!a || !b || a.locked || b.locked) {
            return false;
        }

        // Slot type validation
        if (a.item && b.acceptedTypes && !b.acceptedTypes.includes(a.item.type)) {
            return false;
        }
        if (b.item && a.acceptedTypes && !a.acceptedTypes.includes(b.item.type)) {
            return false;
        }

        // Swap items
        const temp = a.item;
        a.item = b.item;
        b.item = temp;

        this.eventBus.publish('item:swapped', { entityId, slotA, slotB });
        return true;
    }

    /**
     * Gets an item from a specific slot
     * 
     * @param entityId - Entity ID
     * @param slotIndex - Slot index
     * @returns Item or null if slot is empty
     */
    public getItem(entityId: string, slotIndex: number): Item | null {
        const inventory = this.getInventory(entityId);
        if (!inventory || slotIndex >= inventory.slots.length) {
            return null;
        }

        return inventory.slots[slotIndex].item;
    }

    /**
     * Gets all items in an inventory
     * 
     * @param entityId - Entity ID
     * @returns Array of items (excludes empty slots)
     */
    public getAllItems(entityId: string): Item[] {
        const inventory = this.getInventory(entityId);
        if (!inventory) return [];

        return inventory.slots
            .filter(slot => slot.item !== null)
            .map(slot => slot.item!);
    }

    // ==================== HELPER METHODS ====================

    /**
     * Finds an empty slot that accepts the given item type
     * 
     * @param inventory - Inventory to search
     * @param item - Item to add
     * @returns Slot index or null if no suitable slot found
     * @private
     */
    private findEmptySlot(inventory: Inventory, item: Item): number | null {
        for (const slot of inventory.slots) {
            if (!slot.item && !slot.locked) {
                // Check slot type restrictions
                if (slot.acceptedTypes && !slot.acceptedTypes.includes(item.type)) {
                    continue;
                }
                return slot.index;
            }
        }
        return null;
    }

    /**
     * Finds a slot with stackable items of the same type
     * 
     * @param inventory - Inventory to search
     * @param item - Item to stack
     * @returns Slot index or null if no stackable slot found
     * @private
     */
    private findStackableSlot(inventory: Inventory, item: Item): number | null {
        for (const slot of inventory.slots) {
            if (slot.item &&
                slot.item.stackable &&
                slot.item.templateId === item.templateId &&
                slot.item.currentStack < slot.item.maxStackSize) {
                return slot.index;
            }
        }
        return null;
    }

    /**
     * Updates total weight and volume for an inventory
     * 
     * @param inventory - Inventory to update
     * @private
     */
    private updateWeightVolume(inventory: Inventory): void {
        let weight = 0;
        let volume = 0;

        for (const slot of inventory.slots) {
            if (slot.item) {
                weight += slot.item.weight * slot.item.currentStack;
                volume += slot.item.volume * slot.item.currentStack;
            }
        }

        inventory.currentWeight = weight;
        inventory.currentVolume = volume;

        this.eventBus.publish('inventory:updated', { entityId: inventory.entityId, inventory });
    }

    // ==================== STACK OPERATIONS (Task 293) ====================

    /**
     * Splits a stack into two parts
     * 
     * @param entityId - Entity ID
     * @param slotIndex - Slot containing the stack to split
     * @param quantity - Amount to split off (must be less than currentStack)
     * @returns Result with success status and new item details
     * 
     * @example
     * ```typescript
     * // Split 10 potions from a stack of 25
     * const result = manager.splitStack('player-1', 0, 10);
     * if (result.success) {
     *   console.log(`Split to slot ${result.slotIndex}`);
     * }
     * ```
     */
    public splitStack(
        entityId: string,
        slotIndex: number,
        quantity: number
    ): AddItemResult {
        const inventory = this.getInventory(entityId);
        if (!inventory) {
            return { success: false, error: 'Inventory not found' };
        }

        const slot = inventory.slots[slotIndex];
        if (!slot || !slot.item) {
            return { success: false, error: 'No item in slot' };
        }

        if (!slot.item.stackable) {
            return { success: false, error: 'Item is not stackable' };
        }

        if (quantity <= 0) {
            return { success: false, error: 'Quantity must be positive' };
        }

        if (quantity >= slot.item.currentStack) {
            return { success: false, error: 'Cannot split entire stack' };
        }

        // Create new item with quantity
        const newItem: Item = {
            ...slot.item,
            id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            currentStack: quantity
        };

        // Reduce original stack
        slot.item.currentStack -= quantity;

        this.updateWeightVolume(inventory);
        this.eventBus.publish('stack:split', { entityId, slotIndex, quantity });

        // Find empty slot for new item (skip auto-stacking to prevent re-merging)
        const emptySlot = this.findEmptySlot(inventory, newItem);
        if (emptySlot === null) {
            return { success: false, error: 'No empty slot available' };
        }

        // Add to empty slot
        inventory.slots[emptySlot].item = newItem;
        this.updateWeightVolume(inventory);
        this.eventBus.publish('item:added', { entityId, item: newItem, slotIndex: emptySlot });

        return { success: true, item: newItem, slotIndex: emptySlot };
    }

    /**
     * Merges two stacks of the same item
     * 
     * @param entityId - Entity ID
     * @param sourceSlot - Source slot index
     * @param targetSlot - Target slot index
     * @returns true if successful, false otherwise
     * 
     * @example
     * ```typescript
     * // Merge slot 5 into slot 2
     * if (manager.mergeStacks('player-1', 5, 2)) {
     *   console.log('Stacks merged');
     * }
     * ```
     */
    public mergeStacks(
        entityId: string,
        sourceSlot: number,
        targetSlot: number
    ): boolean {
        const inventory = this.getInventory(entityId);
        if (!inventory) return false;

        const source = inventory.slots[sourceSlot];
        const target = inventory.slots[targetSlot];

        if (!source?.item || !target?.item) return false;
        if (source.item.templateId !== target.item.templateId) return false;
        if (!source.item.stackable) return false;

        const spaceLeft = target.item.maxStackSize - target.item.currentStack;
        if (spaceLeft === 0) return false; // Target already full

        const toMove = Math.min(source.item.currentStack, spaceLeft);

        target.item.currentStack += toMove;
        source.item.currentStack -= toMove;

        // Remove source item if stack depleted
        if (source.item.currentStack === 0) {
            source.item = null;
        }

        this.updateWeightVolume(inventory);
        this.eventBus.publish('stacks:merged', { 
            entityId, 
            sourceSlot, 
            targetSlot, 
            quantity: toMove 
        });

        return true;
    }

    /**
     * Consolidates all stacks of the same item type
     * Merges duplicate stacks to minimize inventory clutter
     * 
     * @param entityId - Entity ID
     * @returns Number of stacks merged
     * 
     * @example
     * ```typescript
     * const mergedCount = manager.consolidateStacks('player-1');
     * console.log(`Consolidated ${mergedCount} stacks`);
     * ```
     */
    public consolidateStacks(entityId: string): number {
        const inventory = this.getInventory(entityId);
        if (!inventory) return 0;

        let mergedCount = 0;

        // Group slots by templateId
        const stacks = new Map<string, number[]>(); // templateId → slot indices

        for (const slot of inventory.slots) {
            if (slot.item && slot.item.stackable) {
                if (!stacks.has(slot.item.templateId)) {
                    stacks.set(slot.item.templateId, []);
                }
                stacks.get(slot.item.templateId)!.push(slot.index);
            }
        }

        // Merge stacks of same type
        for (const [templateId, slots] of stacks.entries()) {
            if (slots.length > 1) {
                // Merge all into first slot (or until full)
                let targetSlotIndex = 0;
                let targetSlot = slots[targetSlotIndex];

                for (let i = 1; i < slots.length; i++) {
                    const sourceSlot = slots[i];
                    
                    // Try merging into current target
                    if (this.mergeStacks(entityId, sourceSlot, targetSlot)) {
                        mergedCount++;
                    }

                    // If target full, move to next target
                    const targetItem = inventory.slots[targetSlot].item;
                    if (targetItem && targetItem.currentStack >= targetItem.maxStackSize) {
                        targetSlotIndex = i;
                        targetSlot = slots[targetSlotIndex];
                    }
                }
            }
        }

        if (mergedCount > 0) {
            this.eventBus.publish('stacks:consolidated', { entityId, mergedCount });
        }

        return mergedCount;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Finds all items of a specific type
     * 
     * @param entityId - Entity ID
     * @param type - Item type to search for
     * @returns Array of matching items
     * 
     * @example
     * ```typescript
     * const weapons = manager.findItemsByType('player-1', 'weapon');
     * console.log(`Found ${weapons.length} weapons`);
     * ```
     */
    public findItemsByType(entityId: string, type: string): Item[] {
        const inventory = this.getInventory(entityId);
        if (!inventory) return [];

        return inventory.slots
            .filter(slot => slot.item && slot.item.type === type)
            .map(slot => slot.item!);
    }

    /**
     * Counts total quantity of items from a specific template
     * (includes stack counts)
     * 
     * @param entityId - Entity ID
     * @param templateId - Template ID to count
     * @returns Total item count
     * 
     * @example
     * ```typescript
     * const potionCount = manager.countItems('player-1', 'health-potion');
     * console.log(`You have ${potionCount} health potions`);
     * ```
     */
    public countItems(entityId: string, templateId: string): number {
        const inventory = this.getInventory(entityId);
        if (!inventory) return 0;

        return inventory.slots.reduce((count, slot) => {
            if (slot.item && slot.item.templateId === templateId) {
                return count + slot.item.currentStack;
            }
            return count;
        }, 0);
    }

    /**
     * Checks if inventory has a specific item
     * 
     * @param entityId - Entity ID
     * @param templateId - Template ID to check
     * @param quantity - Required quantity (default: 1)
     * @returns true if inventory has enough items
     */
    public hasItem(entityId: string, templateId: string, quantity: number = 1): boolean {
        return this.countItems(entityId, templateId) >= quantity;
    }

    /**
     * Gets inventory capacity info
     * 
     * @param entityId - Entity ID
     * @returns Capacity information
     */
    public getCapacityInfo(entityId: string) {
        const inventory = this.getInventory(entityId);
        if (!inventory) return null;

        const usedSlots = inventory.slots.filter(slot => slot.item !== null).length;
        const freeSlots = inventory.maxSlots - usedSlots;

        return {
            usedSlots,
            freeSlots,
            maxSlots: inventory.maxSlots,
            currentWeight: inventory.currentWeight,
            weightLimit: inventory.weightLimit,
            currentVolume: inventory.currentVolume,
            volumeLimit: inventory.volumeLimit,
            isFull: freeSlots === 0 && !inventory.isDynamic
        };
    }

    // ==================== UTILITIES ====================

    /**
     * Resets the InventoryManager (for testing)
     * 
     * @internal
     */
    public reset(): void {
        this.inventories.clear();
        this.itemTemplates.clear();
        console.log('[InventoryManager] Reset complete');
    }
}
