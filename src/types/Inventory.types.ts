/**
 * Inventory System Type Definitions
 * 
 * Defines types for:
 * - Inventories (containers for items)
 * - Items (instances of templates)
 * - Item Templates (definitions)
 * - Slots (positions in inventory)
 * - Configs & Results
 * 
 * @module Inventory.types
 * @see Task 290
 */

/**
 * Inventory Configuration
 * Used when creating a new inventory
 */
export interface InventoryConfig {
    /** Maximum number of slots */
    maxSlots: number;
    
    /** Allow dynamic expansion when full */
    isDynamic?: boolean;
    
    /** Maximum total weight allowed (optional) */
    weightLimit?: number;
    
    /** Maximum total volume allowed (optional) */
    volumeLimit?: number;
    
    /** Allowed item types (null = all types allowed) */
    allowedItemTypes?: string[];
    
    /** Slot type definitions (for specialized slots) */
    slotTypes?: Array<{
        index: number;
        type: string;
        acceptedTypes?: string[];
    }>;
}

/**
 * Inventory Slot
 * Represents a single position in an inventory
 */
export interface InventorySlot {
    /** Slot index (0-based) */
    index: number;
    
    /** Item in this slot (null if empty) */
    item: Item | null;
    
    /** Slot type (e.g., "general", "weapon", "armor") */
    type?: string;
    
    /** Whether this slot is locked (read-only) */
    locked: boolean;
    
    /** Which item types this slot accepts */
    acceptedTypes?: string[];
}

/**
 * Inventory
 * Container for items with capacity management
 */
export interface Inventory {
    /** Entity ID that owns this inventory */
    entityId: string;
    
    /** Array of inventory slots */
    slots: InventorySlot[];
    
    /** Maximum number of slots */
    maxSlots: number;
    
    /** Whether inventory can auto-expand */
    isDynamic: boolean;
    
    /** Maximum weight capacity (optional) */
    weightLimit?: number;
    
    /** Maximum volume capacity (optional) */
    volumeLimit?: number;
    
    /** Current total weight */
    currentWeight: number;
    
    /** Current total volume */
    currentVolume: number;
    
    /** Allowed item types (null = all) */
    allowedItemTypes?: string[];
    
    /** Additional metadata */
    metadata?: Record<string, any>;
}

/**
 * Item Rarity Levels
 */
export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

/**
 * Item Instance
 * Represents an actual item in an inventory
 */
export interface Item {
    /** Unique item instance ID */
    id: string;
    
    /** Reference to item template */
    templateId: string;
    
    /** Display name */
    displayName: string;
    
    /** Description text */
    description: string;
    
    /** Icon URL or emoji */
    icon?: string;
    
    /** Item type (e.g., "weapon", "armor", "consumable") */
    type: string;
    
    /** Whether this item can stack */
    stackable: boolean;
    
    /** Maximum stack size */
    maxStackSize: number;
    
    /** Current stack count */
    currentStack: number;
    
    /** Weight per item */
    weight: number;
    
    /** Volume per item */
    volume: number;
    
    /** Rarity level */
    rarity: ItemRarity;
    
    /** Stat bonuses (e.g., { attack: 10, defense: 5 }) */
    stats?: Record<string, number>;
    
    /** Durability (0-100, optional) */
    durability?: number;
    
    /** Additional metadata */
    metadata?: Record<string, any>;
}

/**
 * Item Template
 * Defines default properties for items
 */
export interface ItemTemplate {
    /** Unique template ID */
    id: string;
    
    /** Display name */
    displayName: string;
    
    /** Description text */
    description: string;
    
    /** Icon URL or emoji */
    icon?: string;
    
    /** Item type */
    type: string;
    
    /** Whether items from this template can stack */
    stackable: boolean;
    
    /** Default/maximum stack size */
    maxStackSize: number;
    
    /** Weight per item */
    weight: number;
    
    /** Volume per item */
    volume: number;
    
    /** Rarity level */
    rarity: ItemRarity;
    
    /** Default stat bonuses */
    defaultStats?: Record<string, number>;
    
    /** Default durability */
    defaultDurability?: number;
    
    /** Additional metadata */
    metadata?: Record<string, any>;
}

/**
 * Result of adding an item to inventory
 */
export interface AddItemResult {
    /** Whether the operation succeeded */
    success: boolean;
    
    /** The item that was added (if successful) */
    item?: Item;
    
    /** Slot index where item was placed */
    slotIndex?: number;
    
    /** Error message (if failed) */
    error?: string;
    
    /** Failure reason code */
    reason?: 'inventory_full' | 'weight_exceeded' | 'volume_exceeded' | 'item_type_not_allowed' | 'slot_type_mismatch';
}

/**
 * EventBus Event Types
 */
export interface InventoryEvents {
    'inventory:created': { entityId: string; inventory: Inventory };
    'inventory:deleted': { entityId: string };
    'inventory:updated': { entityId: string; inventory: Inventory };
    'inventory:full': { entityId: string };
    'item:added': { entityId: string; item: Item; slotIndex: number };
    'item:removed': { entityId: string; item: Item; slotIndex: number };
    'item:moved': { entityId: string; fromSlot: number; toSlot: number };
    'item:swapped': { entityId: string; slotA: number; slotB: number };
}
