# Task 293: Item Stacking System

**Phase:** 1.3 Inventory System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 8-10 Stunden  
**Abhängigkeiten:** Task 290

## 🎯 Ziel
Erweiterte **Item Stacking** Features: Split, Merge, Auto-Stack, Stack Limit.

---

## 📋 Features

### 1. Stack Splitting
```typescript
/**
 * Teilt einen Stack in zwei Hälften
 */
public splitStack(
  entityId: string, 
  slotIndex: number, 
  quantity: number
): AddItemResult;
```

### 2. Stack Merging
```typescript
/**
 * Merged zwei Stacks manuell
 */
public mergeStacks(
  entityId: string, 
  sourceSlot: number, 
  targetSlot: number
): boolean;
```

### 3. Auto-Stack beim Pickup
```typescript
/**
 * Stackt automatisch beim Hinzufügen (bereits in Task 290)
 */
private findStackableSlot(inventory: Inventory, item: Item): number | null;
```

### 4. Stack Limits pro Item-Typ
```typescript
interface ItemTemplate {
  maxStackSize: number; // z.B. 99 für Potions, 1 für Weapons
}
```

### 5. Stack Visualization
- UI zeigt "x64" Badge
- Hover → Stack Details

---

## 🏗️ Implementierung

```typescript
// src/core/inventory/InventoryManager.ts (erweitert)

export class InventoryManager {
  /**
   * Teilt einen Stack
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
    if (!slot.item || !slot.item.stackable) {
      return { success: false, error: 'Item not stackable' };
    }

    if (quantity >= slot.item.currentStack) {
      return { success: false, error: 'Cannot split entire stack' };
    }

    if (quantity <= 0) {
      return { success: false, error: 'Invalid quantity' };
    }

    // Neues Item mit quantity erstellen
    const newItem: Item = {
      ...slot.item,
      id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      currentStack: quantity
    };

    // Original-Stack reduzieren
    slot.item.currentStack -= quantity;

    // Neues Item hinzufügen
    return this.addItem(entityId, newItem);
  }

  /**
   * Merged zwei Stacks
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

    if (!source.item || !target.item) return false;
    if (source.item.templateId !== target.item.templateId) return false;
    if (!source.item.stackable) return false;

    const spaceLeft = target.item.maxStackSize - target.item.currentStack;
    const toMove = Math.min(source.item.currentStack, spaceLeft);

    target.item.currentStack += toMove;
    source.item.currentStack -= toMove;

    if (source.item.currentStack === 0) {
      source.item = null;
    }

    this.updateWeightVolume(inventory);
    this.eventBus.emit('stacks:merged', { entityId, sourceSlot, targetSlot, quantity: toMove });

    return true;
  }

  /**
   * Konsolidiert alle Stacks (räumt Inventory auf)
   */
  public consolidateStacks(entityId: string): number {
    const inventory = this.getInventory(entityId);
    if (!inventory) return 0;

    let mergedCount = 0;

    // Gruppiere nach templateId
    const stacks = new Map<string, number[]>(); // templateId → slotIndices

    for (const slot of inventory.slots) {
      if (slot.item && slot.item.stackable) {
        if (!stacks.has(slot.item.templateId)) {
          stacks.set(slot.item.templateId, []);
        }
        stacks.get(slot.item.templateId)!.push(slot.index);
      }
    }

    // Merge Stacks
    for (const [templateId, slots] of stacks.entries()) {
      if (slots.length > 1) {
        // Merge alle in den ersten Slot
        const targetSlot = slots[0];
        
        for (let i = 1; i < slots.length; i++) {
          if (this.mergeStacks(entityId, slots[i], targetSlot)) {
            mergedCount++;
          }
        }
      }
    }

    return mergedCount;
  }
}
```

---

## 🧪 Testing (12 Tests)
- Split stack (half)
- Split stack (specific quantity)
- Split entire stack fails
- Split non-stackable fails
- Merge two stacks
- Merge different items fails
- Merge to full stack (partial)
- Merge non-stackable fails
- Consolidate stacks (multiple)
- Consolidate stacks (already consolidated)
- UI Badge shows "x64"
- UI Stack tooltip

---

## ✅ DoD
- [ ] Split/Merge implementiert
- [ ] Consolidate funktioniert
- [ ] Alle 12 Tests bestehen
- [ ] UI Badge + Tooltip
- [ ] Dokumentation
