/**
 * Equipment System Types
 * 
 * Defines types for equippable items, equipment slots, and equipment configurations.
 * Extends Inventory.types.ts with equipment-specific features.
 * 
 * @module Equipment.types
 * @see Task 295
 */

import type { Item, InventorySlot } from './Inventory.types';
import type { StatModifier } from '../core/ecs/types/Stat.types';

/**
 * Equipment stat modifier (extends StatModifier with target stat key)
 */
export interface EquipmentStatModifier extends Omit<StatModifier, 'id' | 'source'> {
  statKey: string; // Target stat (e.g., 'damage', 'defense')
}

/**
 * Equipment slot types for different body parts/positions
 */
export type EquipmentSlotType = 
  | 'weapon'      // Main weapon (sword, staff, bow)
  | 'offhand'     // Offhand weapon or shield
  | 'helmet'      // Head armor
  | 'chest'       // Body armor
  | 'legs'        // Leg armor
  | 'boots'       // Foot armor
  | 'gloves'      // Hand armor
  | 'accessory1'  // Ring, necklace, etc.
  | 'accessory2'  // Second accessory slot
  | 'accessory3'; // Third accessory slot

/**
 * Equipment slot in character's equipment panel
 * Extends InventorySlot with equipment-specific properties
 */
export interface EquipmentSlot {
  type: EquipmentSlotType;
  equippedItem: EquippableItem | null;
  locked: boolean; // Slot locked (requires unlock)
  required: boolean; // Slot required (cannot be empty)
}

/**
 * Item that can be equipped in equipment slots
 * Extends Item with equipment-specific properties
 */
export interface EquippableItem extends Item {
  isEquippable: true;
  equipmentSlot: EquipmentSlotType;
  statModifiers: EquipmentStatModifier[];
  requirements?: EquipmentRequirements;
  durability: number; // Current durability (0-maxDurability)
  maxDurability: number;
  repairCost?: number; // Cost to repair (gold, materials, etc.)
  equipmentSet?: string; // Set ID (for set bonuses)
}

/**
 * Requirements to equip an item
 */
export interface EquipmentRequirements {
  level?: number; // Minimum character level
  stats?: Record<string, number>; // Minimum stat values (e.g., { strength: 20 })
  class?: string; // Required class (e.g., "warrior")
  race?: string; // Required race (e.g., "elf")
}

/**
 * Configuration for equipment slots
 */
export interface EquipmentConfig {
  slots: Array<{
    type: EquipmentSlotType;
    required?: boolean;
    locked?: boolean;
  }>;
  allowDuplicateTypes?: boolean; // Allow multiple slots of same type
}

/**
 * Result of equipment operation
 */
export interface EquipmentResult {
  success: boolean;
  error?: string;
  reason?: 'requirements_not_met' | 'wrong_slot_type' | 'inventory_full' | 
           'item_not_equippable' | 'slot_locked' | 'item_broken';
  previousItem?: EquippableItem; // Item that was replaced
}

/**
 * Equipment set bonus definition
 */
export interface EquipmentSetBonus {
  setId: string;
  setName: string;
  pieces: string[]; // Item template IDs in set
  bonuses: Array<{
    requiredPieces: number; // Number of pieces needed
    statModifiers: EquipmentStatModifier[]; // Bonus stat modifiers
    description: string;
  }>;
}

/**
 * Equipment events for EventBus
 */
export interface EquipmentEvents {
  'equipment:equipped': {
    entityId: string;
    equipmentSlot: EquipmentSlotType;
    item: EquippableItem;
    previousItem?: EquippableItem;
  };
  'equipment:unequipped': {
    entityId: string;
    equipmentSlot: EquipmentSlotType;
    item: EquippableItem;
  };
  'equipment:broken': {
    entityId: string;
    equipmentSlot: EquipmentSlotType;
    item: EquippableItem;
  };
  'equipment:repaired': {
    entityId: string;
    equipmentSlot: EquipmentSlotType;
    item: EquippableItem;
    amount: number;
  };
  'equipment:set_bonus_activated': {
    entityId: string;
    setId: string;
    bonus: EquipmentStatModifier[];
  };
  'equipment:set_bonus_deactivated': {
    entityId: string;
    setId: string;
  };
}
