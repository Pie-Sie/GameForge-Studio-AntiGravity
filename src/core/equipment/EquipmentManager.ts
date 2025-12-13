/**
 * EquipmentManager - Equipment System Management
 * 
 * Features:
 * - Equip/Unequip items to/from equipment slots
 * - Stat modifier integration (apply/remove bonuses)
 * - Equipment requirements validation (level, stats, class)
 * - Durability system (damage, repair, break)
 * - Equipment set bonuses
 * - EventBus integration
 * 
 * @module EquipmentManager
 * @see Task 295
 */

import { EventBus } from '../ecs/EventBus';
import { StatManager } from '../ecs/StatManager';
import { InventoryManager } from '../inventory/InventoryManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { 
    EquippableItem, 
    EquipmentSlot, 
    EquipmentSlotType, 
    EquipmentResult,
    EquipmentSetBonus 
} from '../../types/Equipment.types';

export class EquipmentManager {
    private static instance: EquipmentManager;
    private eventBus: EventBus;
    private statManager: StatManager;
    private inventoryManager: InventoryManager;
    
    // Storage: entityId → slotType → equippedItem
    private equipment: Map<string, Map<EquipmentSlotType, EquippableItem>>;
    
    // Equipment set definitions
    private equipmentSets: Map<string, EquipmentSetBonus>;
    
    // Active set bonuses: entityId → setId → piece count
    private activeSetBonuses: Map<string, Map<string, number>>;

    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.statManager = StatManager.getInstance();
        this.inventoryManager = InventoryManager.getInstance();
        this.equipment = new Map();
        this.equipmentSets = new Map();
        this.activeSetBonuses = new Map();
        
        // Debug log only when DEBUG flag is enabled
        if ((window as any).__DEBUG_EQUIPMENT_MANAGER__) {
            console.log('[EquipmentManager] Initialized');
        }

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('equipment-manager', () => {
            console.log('[EquipmentManager] 🎯 TRIGGERED - State:', {
                equippedEntitiesCount: this.equipment.size,
                definedSetsCount: this.equipmentSets.size,
                activeBonusesCount: this.activeSetBonuses.size
            });
        });
    }

    public static getInstance(): EquipmentManager {
        if (!EquipmentManager.instance) {
            EquipmentManager.instance = new EquipmentManager();
        }
        return EquipmentManager.instance;
    }

    // ==================== EQUIPMENT OPERATIONS ====================

    /**
     * Equips an item from inventory to equipment slot
     * 
     * @param entityId - Entity ID
     * @param inventorySlotIndex - Inventory slot containing item
     * @param equipmentSlot - Target equipment slot
     * @returns Result with success status and details
     * 
     * @example
     * ```typescript
     * const result = manager.equipItem('player-1', 0, 'weapon');
     * if (result.success) {
     *   console.log('Equipped weapon!');
     * } else {
     *   console.log(`Failed: ${result.error}`);
     * }
     * ```
     */
    public equipItem(
        entityId: string,
        inventorySlotIndex: number,
        equipmentSlot: EquipmentSlotType
    ): EquipmentResult {
        // Get item from inventory
        const inventory = this.inventoryManager.getInventory(entityId);
        if (!inventory) {
            return { success: false, error: 'Inventory not found' };
        }

        const slot = inventory.slots[inventorySlotIndex];
        if (!slot || !slot.item) {
            return { success: false, error: 'No item in slot' };
        }

        const item = slot.item as EquippableItem;

        // Validate item is equippable
        if (!item.isEquippable) {
            return { 
                success: false, 
                reason: 'item_not_equippable',
                error: 'Item is not equippable' 
            };
        }

        // Validate equipment slot type
        if (item.equipmentSlot !== equipmentSlot) {
            return { 
                success: false, 
                reason: 'wrong_slot_type',
                error: `Item requires ${item.equipmentSlot} slot, not ${equipmentSlot}` 
            };
        }

        // Check durability
        if (item.durability === 0) {
            return { 
                success: false, 
                reason: 'item_broken',
                error: 'Item is broken and cannot be equipped' 
            };
        }

        // Check requirements
        if (item.requirements) {
            const requirementCheck = this.checkRequirements(entityId, item);
            if (!requirementCheck.success) {
                return requirementCheck;
            }
        }

        // Unequip previous item in this slot (if any)
        let previousItem: EquippableItem | undefined;
        const currentItem = this.getEquippedItem(entityId, equipmentSlot);
        if (currentItem) {
            const unequipResult = this.unequipItem(entityId, equipmentSlot);
            if (!unequipResult.success) {
                return { 
                    success: false, 
                    error: 'Failed to unequip previous item' 
                };
            }
            previousItem = currentItem;
        }

        // Remove from inventory
        this.inventoryManager.removeItem(entityId, inventorySlotIndex);

        // Add to equipment
        if (!this.equipment.has(entityId)) {
            this.equipment.set(entityId, new Map());
        }
        this.equipment.get(entityId)!.set(equipmentSlot, item);

        // Apply stat modifiers
        for (const modifier of item.statModifiers) {
            this.statManager.addModifier(entityId, modifier.statKey, {
                ...modifier,
                source: `equipment:${equipmentSlot}`,
            });
        }

        // Check for set bonuses
        this.updateSetBonuses(entityId);

        // Emit event
        this.eventBus.publish('equipment:equipped', { 
            entityId, 
            equipmentSlot, 
            item,
            previousItem 
        });

        console.log(`[EquipmentManager] Equipped ${item.displayName} to ${equipmentSlot} for ${entityId}`);
        return { success: true, previousItem };
    }

    /**
     * Unequips an item from equipment slot to inventory
     * 
     * @param entityId - Entity ID
     * @param equipmentSlot - Equipment slot to unequip
     * @returns Result with success status
     * 
     * @example
     * ```typescript
     * if (manager.unequipItem('player-1', 'weapon').success) {
     *   console.log('Unequipped weapon');
     * }
     * ```
     */
    public unequipItem(
        entityId: string,
        equipmentSlot: EquipmentSlotType
    ): EquipmentResult {
        const item = this.getEquippedItem(entityId, equipmentSlot);
        if (!item) {
            return { success: false, error: 'No item equipped in slot' };
        }

        // Try to add back to inventory
        const addResult = this.inventoryManager.addItem(entityId, item);
        if (!addResult.success) {
            return { 
                success: false, 
                reason: 'inventory_full',
                error: 'Inventory is full, cannot unequip' 
            };
        }

        // Remove stat modifiers
        this.statManager.removeModifiersBySource(entityId, `equipment:${equipmentSlot}`);

        // Remove from equipment
        this.equipment.get(entityId)?.delete(equipmentSlot);

        // Update set bonuses
        this.updateSetBonuses(entityId);

        // Emit event
        this.eventBus.publish('equipment:unequipped', { 
            entityId, 
            equipmentSlot, 
            item 
        });

        console.log(`[EquipmentManager] Unequipped ${item.displayName} from ${equipmentSlot} for ${entityId}`);
        return { success: true };
    }

    /**
     * Gets equipped item in specific slot
     * 
     * @param entityId - Entity ID
     * @param equipmentSlot - Equipment slot
     * @returns Equipped item or null
     */
    public getEquippedItem(
        entityId: string,
        equipmentSlot: EquipmentSlotType
    ): EquippableItem | null {
        return this.equipment.get(entityId)?.get(equipmentSlot) ?? null;
    }

    /**
     * Gets all equipped items for an entity
     * 
     * @param entityId - Entity ID
     * @returns Map of equipment slots to items
     */
    public getAllEquippedItems(entityId: string): Map<EquipmentSlotType, EquippableItem> {
        return this.equipment.get(entityId) ?? new Map();
    }

    /**
     * Checks if an item slot is equipped
     * 
     * @param entityId - Entity ID
     * @param equipmentSlot - Equipment slot
     * @returns true if slot has item equipped
     */
    public isSlotEquipped(entityId: string, equipmentSlot: EquipmentSlotType): boolean {
        return this.getEquippedItem(entityId, equipmentSlot) !== null;
    }

    // ==================== REQUIREMENTS CHECK ====================

    /**
     * Checks if entity meets equipment requirements
     * 
     * @param entityId - Entity ID
     * @param item - Equippable item
     * @returns Result with success status
     * @private
     */
    private checkRequirements(entityId: string, item: EquippableItem): EquipmentResult {
        if (!item.requirements) return { success: true };

        const req = item.requirements;

        // Level requirement
        if (req.level !== undefined) {
            // TODO: Integrate with Level System (Phase 1.4)
            // For now, assume level requirement is met
        }

        // Stat requirements
        if (req.stats) {
            for (const [statKey, requiredValue] of Object.entries(req.stats)) {
                const currentValue = this.statManager.getStat(entityId, statKey);
                if (currentValue < requiredValue) {
                    return { 
                        success: false, 
                        reason: 'requirements_not_met',
                        error: `Requires ${statKey} ${requiredValue} (current: ${currentValue})` 
                    };
                }
            }
        }

        // Class requirement
        if (req.class) {
            // TODO: Integrate with Character System
            // For now, assume class requirement is met
        }

        // Race requirement
        if (req.race) {
            // TODO: Integrate with Character System
            // For now, assume race requirement is met
        }

        return { success: true };
    }

    // ==================== DURABILITY SYSTEM ====================

    /**
     * Damages equipment durability
     * 
     * @param entityId - Entity ID
     * @param equipmentSlot - Equipment slot
     * @param amount - Damage amount
     * 
     * @example
     * ```typescript
     * manager.damageDurability('player-1', 'weapon', 5);
     * ```
     */
    public damageDurability(
        entityId: string,
        equipmentSlot: EquipmentSlotType,
        amount: number
    ): void {
        const item = this.getEquippedItem(entityId, equipmentSlot);
        if (!item) return;

        const previousDurability = item.durability;
        item.durability = Math.max(0, item.durability - amount);

        console.log(`[EquipmentManager] Damaged ${item.displayName}: ${previousDurability} → ${item.durability}`);

        // Item broken
        if (item.durability === 0 && previousDurability > 0) {
            // Remove stat modifiers (item no longer provides bonuses)
            this.statManager.removeModifiersBySource(entityId, `equipment:${equipmentSlot}`);
            
            this.eventBus.publish('equipment:broken', { 
                entityId, 
                equipmentSlot, 
                item 
            });

            console.log(`[EquipmentManager] ${item.displayName} broke!`);
        }
    }

    /**
     * Repairs equipment durability
     * 
     * @param entityId - Entity ID
     * @param equipmentSlot - Equipment slot
     * @param amount - Repair amount
     * 
     * @example
     * ```typescript
     * manager.repairDurability('player-1', 'weapon', 20);
     * ```
     */
    public repairDurability(
        entityId: string,
        equipmentSlot: EquipmentSlotType,
        amount: number
    ): void {
        const item = this.getEquippedItem(entityId, equipmentSlot);
        if (!item) return;

        const previousDurability = item.durability;
        const wasBroken = previousDurability === 0;
        
        item.durability = Math.min(item.maxDurability, item.durability + amount);

        console.log(`[EquipmentManager] Repaired ${item.displayName}: ${previousDurability} → ${item.durability}`);

        // Reapply stat modifiers if item was broken
        if (wasBroken && item.durability > 0) {
            for (const modifier of item.statModifiers) {
                this.statManager.addModifier(entityId, modifier.statKey, {
                    ...modifier,
                    source: `equipment:${equipmentSlot}`,
                });
            }
        }

        this.eventBus.publish('equipment:repaired', { 
            entityId, 
            equipmentSlot, 
            item,
            amount 
        });
    }

    // ==================== EQUIPMENT SETS ====================

    /**
     * Registers an equipment set
     * 
     * @param setBonus - Equipment set definition
     * 
     * @example
     * ```typescript
     * manager.registerEquipmentSet({
     *   setId: 'dragonborn-armor',
     *   setName: 'Dragonborn Armor Set',
     *   pieces: ['dragonborn-helmet', 'dragonborn-chest', 'dragonborn-legs'],
     *   bonuses: [
     *     { requiredPieces: 2, statModifiers: [{ statKey: 'defense', value: 10 }] },
     *     { requiredPieces: 3, statModifiers: [{ statKey: 'health', value: 50 }] }
     *   ]
     * });
     * ```
     */
    public registerEquipmentSet(setBonus: EquipmentSetBonus): void {
        this.equipmentSets.set(setBonus.setId, setBonus);
        console.log(`[EquipmentManager] Registered equipment set: ${setBonus.setName}`);
    }

    /**
     * Updates set bonuses for an entity
     * Checks all equipped items for set membership
     * 
     * @param entityId - Entity ID
     * @private
     */
    private updateSetBonuses(entityId: string): void {
        const equipped = this.getAllEquippedItems(entityId);
        const setCounts = new Map<string, number>();

        // Count set pieces
        for (const item of equipped.values()) {
            if (item.equipmentSet) {
                setCounts.set(item.equipmentSet, (setCounts.get(item.equipmentSet) ?? 0) + 1);
            }
        }

        // Get previous set bonuses
        const previousBonuses = this.activeSetBonuses.get(entityId) ?? new Map();

        // Remove old bonuses
        for (const [setId, count] of previousBonuses.entries()) {
            const set = this.equipmentSets.get(setId);
            if (set) {
                for (const bonus of set.bonuses) {
                    if (count >= bonus.requiredPieces) {
                        // Remove bonus modifiers
                        this.statManager.removeModifiersBySource(entityId, `equipment_set:${setId}:${bonus.requiredPieces}`);
                    }
                }
            }
        }

        // Apply new bonuses
        for (const [setId, count] of setCounts.entries()) {
            const set = this.equipmentSets.get(setId);
            if (set) {
                for (const bonus of set.bonuses) {
                    if (count >= bonus.requiredPieces) {
                        // Apply bonus modifiers
                        for (const modifier of bonus.statModifiers) {
                            this.statManager.addModifier(entityId, modifier.statKey, {
                                ...modifier,
                                source: `equipment_set:${setId}:${bonus.requiredPieces}`,
                            });
                        }

                        // Emit event if this is a new bonus
                        const previousCount = previousBonuses.get(setId) ?? 0;
                        if (previousCount < bonus.requiredPieces) {
                            this.eventBus.publish('equipment:set_bonus_activated', {
                                entityId,
                                setId,
                                bonus: bonus.statModifiers
                            });
                        }
                    }
                }
            }
        }

        // Update active bonuses
        if (!this.activeSetBonuses.has(entityId)) {
            this.activeSetBonuses.set(entityId, new Map());
        }
        this.activeSetBonuses.set(entityId, setCounts);
    }

    /**
     * Gets active set bonus count for an entity
     * 
     * @param entityId - Entity ID
     * @param setId - Set ID
     * @returns Number of pieces equipped
     */
    public getSetBonusCount(entityId: string, setId: string): number {
        return this.activeSetBonuses.get(entityId)?.get(setId) ?? 0;
    }
}
