# Task 295: Equipment System - Equippable Items

**Phase:** 1.3 Inventory System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 10-12 Stunden  
**Abhängigkeiten:** Task 290, 270 (StatManager)

## 🎯 Ziel
**Equipment System** = Spezielle Inventory-Slots für Waffen, Rüstung, Accessoires mit Stat-Boni.

---

## 📋 Features

### Equipment Slots:
- `weapon` → Waffe equippen
- `armor` → Rüstung equippen
- `accessory1`, `accessory2` → Ringe, Amulette
- `helmet`, `chest`, `legs`, `boots` → RPG Standard

### Equipment Mechanics:
1. **Equip Item:**
   - Item aus Inventory → Equipment Slot
   - Stat Modifiers aktivieren
   - Previous item zurück ins Inventory

2. **Unequip Item:**
   - Equipment Slot → Inventory
   - Stat Modifiers deaktivieren

3. **Stat Modifiers:**
   - Equipped Sword: `+10 damage`, `+5% crit`
   - Equipped Armor: `+50 health`, `+10 defense`

4. **Equipment Requirements:**
   - Level Requirement (z.B. "Level 10+")
   - Stat Requirement (z.B. "Strength 20+")

5. **Durability System:**
   - Equipment verliert Durability bei Benutzung
   - 0 Durability = Item bricht (oder deaktiviert)

---

## 🏗️ Implementierung

### Types:

```typescript
// src/types/Equipment.types.ts

export interface EquipmentSlot extends InventorySlot {
  slotType: 'weapon' | 'armor' | 'helmet' | 'chest' | 'legs' | 'boots' | 'accessory';
  equippedItem: Item | null;
}

export interface EquippableItem extends Item {
  isEquippable: true;
  equipmentSlot: string; // "weapon", "armor", etc.
  requirements?: {
    level?: number;
    stats?: Record<string, number>; // z.B. { strength: 20 }
  };
  statModifiers: StatModifier[]; // Aus Task 273
  durability: number; // 0-100
  maxDurability: number;
}

export interface EquipmentConfig {
  slots: Array<{
    type: 'weapon' | 'armor' | 'helmet' | 'chest' | 'legs' | 'boots' | 'accessory';
    required: boolean; // Muss immer equipped sein?
  }>;
}
```

### EquipmentManager:

```typescript
// src/core/inventory/EquipmentManager.ts

import { StatManager } from '../stats/StatManager';
import { InventoryManager } from './InventoryManager';
import type { EquippableItem, EquipmentSlot } from '../../types/Equipment.types';

export class EquipmentManager {
  private static instance: EquipmentManager;
  private statManager: StatManager;
  private inventoryManager: InventoryManager;
  private equipment: Map<string, Map<string, EquippableItem>>; // entityId → slotType → item

  private constructor() {
    this.statManager = StatManager.getInstance();
    this.inventoryManager = InventoryManager.getInstance();
    this.equipment = new Map();
  }

  public static getInstance(): EquipmentManager {
    if (!EquipmentManager.instance) {
      EquipmentManager.instance = new EquipmentManager();
    }
    return EquipmentManager.instance;
  }

  /**
   * Equippt ein Item
   */
  public equipItem(entityId: string, inventorySlotIndex: number, equipmentSlot: string): boolean {
    const inventory = this.inventoryManager.getInventory(entityId);
    if (!inventory) return false;

    const slot = inventory.slots[inventorySlotIndex];
    if (!slot.item) return false;

    const item = slot.item as EquippableItem;
    if (!item.isEquippable || item.equipmentSlot !== equipmentSlot) {
      return false;
    }

    // Requirements Check
    if (item.requirements) {
      if (item.requirements.level) {
        // Check entity level (TODO: Level System)
      }
      if (item.requirements.stats) {
        for (const [statKey, requiredValue] of Object.entries(item.requirements.stats)) {
          const currentValue = this.statManager.getStat(entityId, statKey);
          if (currentValue < requiredValue) {
            return false; // Requirements not met
          }
        }
      }
    }

    // Unequip previous item in this slot
    const previousItem = this.getEquippedItem(entityId, equipmentSlot);
    if (previousItem) {
      this.unequipItem(entityId, equipmentSlot);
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
        source: `equipment:${equipmentSlot}`
      });
    }

    EventBus.getInstance().emit('equipment:equipped', { entityId, equipmentSlot, item });
    return true;
  }

  /**
   * Unequippt ein Item
   */
  public unequipItem(entityId: string, equipmentSlot: string): boolean {
    const item = this.getEquippedItem(entityId, equipmentSlot);
    if (!item) return false;

    // Remove stat modifiers
    this.statManager.removeModifiersBySource(entityId, `equipment:${equipmentSlot}`);

    // Add back to inventory
    const result = this.inventoryManager.addItem(entityId, item);
    if (!result.success) {
      // Inventory full → Cannot unequip
      return false;
    }

    // Remove from equipment
    this.equipment.get(entityId)?.delete(equipmentSlot);

    EventBus.getInstance().emit('equipment:unequipped', { entityId, equipmentSlot, item });
    return true;
  }

  /**
   * Ruft equipped item ab
   */
  public getEquippedItem(entityId: string, equipmentSlot: string): EquippableItem | null {
    return this.equipment.get(entityId)?.get(equipmentSlot) ?? null;
  }

  /**
   * Listet alle equipped items
   */
  public getAllEquippedItems(entityId: string): Map<string, EquippableItem> {
    return this.equipment.get(entityId) ?? new Map();
  }

  /**
   * Durability reduzieren
   */
  public damageDurability(entityId: string, equipmentSlot: string, amount: number): void {
    const item = this.getEquippedItem(entityId, equipmentSlot);
    if (!item) return;

    item.durability = Math.max(0, item.durability - amount);

    if (item.durability === 0) {
      // Item broken → unequip
      this.unequipItem(entityId, equipmentSlot);
      EventBus.getInstance().emit('equipment:broken', { entityId, equipmentSlot, item });
    }
  }

  /**
   * Durability reparieren
   */
  public repairDurability(entityId: string, equipmentSlot: string, amount: number): void {
    const item = this.getEquippedItem(entityId, equipmentSlot);
    if (!item) return;

    item.durability = Math.min(item.maxDurability, item.durability + amount);
  }
}
```

---

## 🧪 Testing (16 Tests)
- Equip weapon
- Equip armor
- Unequip item
- Equip replaces previous
- Stat modifiers applied
- Stat modifiers removed on unequip
- Requirements check (level)
- Requirements check (stats)
- Requirements not met (fail)
- Inventory full prevents unequip
- Durability damage
- Item breaks at 0 durability
- Repair durability
- Equip wrong slot type fails
- Multiple equipment slots
- EventBus integration

---

## ✅ DoD
- [ ] EquipmentManager implementiert
- [ ] Stat Modifiers Integration
- [ ] Requirements Check
- [ ] Durability System
- [ ] Alle 16 Tests bestehen
- [ ] Dokumentation
