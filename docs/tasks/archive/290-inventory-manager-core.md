# Task 290: InventoryManager Core - Inventory CRUD & Management

**Phase:** 1.3 Inventory System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 14-16 Stunden  
**Abhängigkeiten:** Task 250 (EntityManager), Task 270 (StatManager)

## 🎯 Ziel
Implementierung des **InventoryManager** - Zentrale Verwaltung von Inventaren & Items.

---

## 📋 Anforderungen

### Funktionale Anforderungen:

1. **Inventory CRUD:**
   - `createInventory(entityId, config)` - Neues Inventory erstellen
   - `getInventory(entityId)` - Inventory abrufen
   - `deleteInventory(entityId)` - Inventory löschen
   - `configureInventory(entityId, config)` - Konfiguration ändern

2. **Item Management:**
   - `addItem(entityId, item, slotIndex?)` - Item hinzufügen
   - `removeItem(entityId, slotIndex)` - Item entfernen
   - `moveItem(entityId, fromSlot, toSlot)` - Item verschieben
   - `swapItems(entityId, slotA, slotB)` - Items tauschen
   - `getItem(entityId, slotIndex)` - Item abrufen
   - `getAllItems(entityId)` - Alle Items

3. **Slot System:**
   - Fixed Slots (0-N)
   - Dynamic Slots (auto-expand)
   - Slot Types (general, weapon, armor, consumable)
   - Slot Locking (read-only slots)

4. **Item Stacking:**
   - Stackable Items (max stack size)
   - Auto-stack when adding
   - Split stacks
   - Merge stacks

5. **Capacity Management:**
   - Max Slots
   - Weight Limit (optional)
   - Volume Limit (optional)

6. **EventBus Integration:**
   - `inventory:created`
   - `item:added`, `item:removed`, `item:moved`
   - `inventory:full`
   - `inventory:updated`

---

## 🏗️ Technische Architektur

### Core Types:

```typescript
// src/types/Inventory.types.ts

export interface Inventory {
  entityId: string;
  slots: InventorySlot[];
  maxSlots: number;
  isDynamic: boolean; // Auto-expand?
  weightLimit?: number;
  volumeLimit?: number;
  currentWeight: number;
  currentVolume: number;
  allowedItemTypes?: string[]; // null = alle
  metadata?: Record<string, any>;
}

export interface InventorySlot {
  index: number;
  item: Item | null;
  type?: string; // "general", "weapon", "armor", etc.
  locked: boolean;
  acceptedTypes?: string[]; // Welche Item-Typen erlaubt
}

export interface Item {
  id: string;
  templateId: string; // Reference to ItemTemplate
  displayName: string;
  description: string;
  icon?: string;
  type: string; // "weapon", "armor", "consumable", "quest", "material"
  stackable: boolean;
  maxStackSize: number;
  currentStack: number;
  weight: number;
  volume: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  stats?: Record<string, number>; // Item-Boni (z.B. +10 Damage)
  durability?: number; // 0-100
  metadata?: Record<string, any>;
}

export interface ItemTemplate {
  id: string;
  displayName: string;
  description: string;
  icon?: string;
  type: string;
  stackable: boolean;
  maxStackSize: number;
  weight: number;
  volume: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  defaultStats?: Record<string, number>;
  defaultDurability?: number;
}

export interface InventoryConfig {
  maxSlots: number;
  isDynamic?: boolean;
  weightLimit?: number;
  volumeLimit?: number;
  allowedItemTypes?: string[];
  slotTypes?: Array<{ index: number; type: string; acceptedTypes?: string[] }>;
}

export interface AddItemResult {
  success: boolean;
  item?: Item;
  slotIndex?: number;
  error?: string;
  reason?: 'inventory_full' | 'weight_exceeded' | 'volume_exceeded' | 'item_type_not_allowed' | 'slot_type_mismatch';
}
```

### InventoryManager Implementierung:

```typescript
// src/core/inventory/InventoryManager.ts

import { EventBus } from '../events/EventBus';
import { EntityManager } from '../entity/EntityManager';
import type { 
  Inventory, 
  InventorySlot, 
  Item, 
  ItemTemplate, 
  InventoryConfig,
  AddItemResult 
} from '../../types/Inventory.types';

export class InventoryManager {
  private static instance: InventoryManager;
  private eventBus: EventBus;
  private entityManager: EntityManager;
  private inventories: Map<string, Inventory>; // entityId → Inventory
  private itemTemplates: Map<string, ItemTemplate>;

  private constructor() {
    this.eventBus = EventBus.getInstance();
    this.entityManager = EntityManager.getInstance();
    this.inventories = new Map();
    this.itemTemplates = new Map();
  }

  public static getInstance(): InventoryManager {
    if (!InventoryManager.instance) {
      InventoryManager.instance = new InventoryManager();
    }
    return InventoryManager.instance;
  }

  // ==================== INVENTORY CRUD ====================

  /**
   * Erstellt ein neues Inventory für ein Entity
   */
  public createInventory(entityId: string, config: InventoryConfig): Inventory {
    const entity = this.entityManager.getEntity(entityId);
    if (!entity) {
      throw new Error(`Entity not found: ${entityId}`);
    }

    if (this.inventories.has(entityId)) {
      throw new Error(`Inventory already exists for entity: ${entityId}`);
    }

    // Slots initialisieren
    const slots: InventorySlot[] = [];
    for (let i = 0; i < config.maxSlots; i++) {
      const slotType = config.slotTypes?.find(st => st.index === i);
      slots.push({
        index: i,
        item: null,
        type: slotType?.type ?? 'general',
        locked: false,
        acceptedTypes: slotType?.acceptedTypes
      });
    }

    const inventory: Inventory = {
      entityId,
      slots,
      maxSlots: config.maxSlots,
      isDynamic: config.isDynamic ?? false,
      weightLimit: config.weightLimit,
      volumeLimit: config.volumeLimit,
      currentWeight: 0,
      currentVolume: 0,
      allowedItemTypes: config.allowedItemTypes
    };

    this.inventories.set(entityId, inventory);
    this.eventBus.emit('inventory:created', { entityId, inventory });

    return inventory;
  }

  /**
   * Ruft ein Inventory ab
   */
  public getInventory(entityId: string): Inventory | undefined {
    return this.inventories.get(entityId);
  }

  /**
   * Löscht ein Inventory
   */
  public deleteInventory(entityId: string): void {
    this.inventories.delete(entityId);
    this.eventBus.emit('inventory:deleted', { entityId });
  }

  // ==================== ITEM TEMPLATES ====================

  /**
   * Registriert ein Item Template
   */
  public registerItemTemplate(template: ItemTemplate): void {
    this.itemTemplates.set(template.id, template);
  }

  /**
   * Erstellt ein Item aus einem Template
   */
  public createItemFromTemplate(templateId: string, quantity: number = 1): Item {
    const template = this.itemTemplates.get(templateId);
    if (!template) {
      throw new Error(`Item template not found: ${templateId}`);
    }

    return {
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
      durability: template.defaultDurability
    };
  }

  // ==================== ITEM MANAGEMENT ====================

  /**
   * Fügt ein Item zum Inventory hinzu
   */
  public addItem(entityId: string, item: Item, slotIndex?: number): AddItemResult {
    const inventory = this.getInventory(entityId);
    if (!inventory) {
      return { success: false, error: 'Inventory not found' };
    }

    // Capacity Checks
    if (inventory.weightLimit && inventory.currentWeight + item.weight > inventory.weightLimit) {
      return { success: false, reason: 'weight_exceeded', error: 'Weight limit exceeded' };
    }

    if (inventory.volumeLimit && inventory.currentVolume + item.volume > inventory.volumeLimit) {
      return { success: false, reason: 'volume_exceeded', error: 'Volume limit exceeded' };
    }

    // Item Type Check
    if (inventory.allowedItemTypes && !inventory.allowedItemTypes.includes(item.type)) {
      return { success: false, reason: 'item_type_not_allowed', error: `Item type '${item.type}' not allowed` };
    }

    // Auto-Stack (wenn stackable)
    if (item.stackable) {
      const existingSlot = this.findStackableSlot(inventory, item);
      if (existingSlot !== null) {
        const slot = inventory.slots[existingSlot];
        const spaceLeft = slot.item!.maxStackSize - slot.item!.currentStack;
        const toAdd = Math.min(item.currentStack, spaceLeft);

        slot.item!.currentStack += toAdd;
        item.currentStack -= toAdd;

        this.updateWeightVolume(inventory);
        this.eventBus.emit('item:added', { entityId, item: slot.item, slotIndex: existingSlot });

        // Remaining items?
        if (item.currentStack > 0) {
          return this.addItem(entityId, item, slotIndex); // Rekursiv
        }

        return { success: true, item: slot.item, slotIndex: existingSlot };
      }
    }

    // Find empty slot
    let targetSlot = slotIndex;
    if (targetSlot === undefined || inventory.slots[targetSlot].item !== null) {
      targetSlot = this.findEmptySlot(inventory, item);
    }

    if (targetSlot === null) {
      // Dynamic expand?
      if (inventory.isDynamic) {
        targetSlot = inventory.slots.length;
        inventory.slots.push({
          index: targetSlot,
          item: null,
          type: 'general',
          locked: false
        });
        inventory.maxSlots++;
      } else {
        return { success: false, reason: 'inventory_full', error: 'Inventory full' };
      }
    }

    // Add item
    inventory.slots[targetSlot].item = item;
    this.updateWeightVolume(inventory);
    this.eventBus.emit('item:added', { entityId, item, slotIndex: targetSlot });

    return { success: true, item, slotIndex: targetSlot };
  }

  /**
   * Entfernt ein Item aus einem Slot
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
    this.eventBus.emit('item:removed', { entityId, item, slotIndex });

    return item;
  }

  /**
   * Verschiebt ein Item von Slot A nach Slot B
   */
  public moveItem(entityId: string, fromSlot: number, toSlot: number): boolean {
    const inventory = this.getInventory(entityId);
    if (!inventory) return false;

    const from = inventory.slots[fromSlot];
    const to = inventory.slots[toSlot];

    if (!from.item || from.locked || to.locked) return false;

    // Slot-Typ Check
    if (to.acceptedTypes && !to.acceptedTypes.includes(from.item.type)) {
      return false;
    }

    // Target leer?
    if (!to.item) {
      to.item = from.item;
      from.item = null;
      this.eventBus.emit('item:moved', { entityId, fromSlot, toSlot });
      return true;
    }

    // Stack merge?
    if (from.item.stackable && 
        from.item.templateId === to.item.templateId && 
        to.item.currentStack < to.item.maxStackSize) {
      
      const spaceLeft = to.item.maxStackSize - to.item.currentStack;
      const toMove = Math.min(from.item.currentStack, spaceLeft);

      to.item.currentStack += toMove;
      from.item.currentStack -= toMove;

      if (from.item.currentStack === 0) {
        from.item = null;
      }

      this.eventBus.emit('item:moved', { entityId, fromSlot, toSlot });
      return true;
    }

    return false;
  }

  /**
   * Tauscht Items zwischen zwei Slots
   */
  public swapItems(entityId: string, slotA: number, slotB: number): boolean {
    const inventory = this.getInventory(entityId);
    if (!inventory) return false;

    const a = inventory.slots[slotA];
    const b = inventory.slots[slotB];

    if (a.locked || b.locked) return false;

    // Slot-Typ Checks
    if (a.item && b.acceptedTypes && !b.acceptedTypes.includes(a.item.type)) {
      return false;
    }
    if (b.item && a.acceptedTypes && !a.acceptedTypes.includes(b.item.type)) {
      return false;
    }

    // Swap
    const temp = a.item;
    a.item = b.item;
    b.item = temp;

    this.eventBus.emit('item:swapped', { entityId, slotA, slotB });
    return true;
  }

  // ==================== HELPERS ====================

  private findEmptySlot(inventory: Inventory, item: Item): number | null {
    for (const slot of inventory.slots) {
      if (!slot.item && !slot.locked) {
        // Slot-Typ Check
        if (slot.acceptedTypes && !slot.acceptedTypes.includes(item.type)) {
          continue;
        }
        return slot.index;
      }
    }
    return null;
  }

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

    this.eventBus.emit('inventory:updated', { entityId: inventory.entityId, inventory });
  }

  // ==================== QUERIES ====================

  /**
   * Findet alle Items eines bestimmten Typs
   */
  public findItemsByType(entityId: string, type: string): Item[] {
    const inventory = this.getInventory(entityId);
    if (!inventory) return [];

    return inventory.slots
      .filter(slot => slot.item && slot.item.type === type)
      .map(slot => slot.item!);
  }

  /**
   * Zählt Items (berücksichtigt Stacks)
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
}
```

---

## 🧪 Testing Requirements (28 Tests)

```typescript
describe('InventoryManager', () => {
  // Inventory CRUD (6)
  test('Create inventory');
  test('Get inventory');
  test('Delete inventory');
  test('Duplicate inventory throws error');
  test('Invalid entity throws error');
  test('Configure inventory');

  // Item Templates (4)
  test('Register item template');
  test('Create item from template');
  test('Invalid template throws error');
  test('Template with defaults');

  // Add Item (8)
  test('Add item to empty slot');
  test('Add item to specific slot');
  test('Add stackable item (auto-stack)');
  test('Add item exceeds weight limit');
  test('Add item exceeds volume limit');
  test('Add item type not allowed');
  test('Add item to full inventory (static)');
  test('Add item to full inventory (dynamic expand)');

  // Remove Item (4)
  test('Remove item from slot');
  test('Remove from locked slot fails');
  test('Remove from empty slot returns null');
  test('Weight/Volume updated after remove');

  // Move/Swap (6)
  test('Move item to empty slot');
  test('Move item stack merge');
  test('Move to wrong slot type fails');
  test('Swap two items');
  test('Swap with slot type check');
  test('Locked slots prevent move/swap');
});
```

---

## 📚 Dokumentation
- Tutorial: "Inventory System Basics"
- API Reference
- Examples: RPG Inventory, Crafting Materials
- Troubleshooting

---

## ✅ Definition of Done
- [ ] InventoryManager implementiert
- [ ] Alle 28 Tests bestehen
- [ ] EventBus integriert
- [ ] Slot-Typen funktionieren
- [ ] Stacking funktioniert
- [ ] Weight/Volume Limits
- [ ] Dokumentation vollständig
