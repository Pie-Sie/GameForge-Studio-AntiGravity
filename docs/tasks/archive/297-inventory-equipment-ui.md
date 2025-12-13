# Task 297: Equipment & Inventory UI Components

**Phase:** 1.3 Inventory System  
**Priority:** 🟡 HIGH  
**Geschätzte Zeit:** 14-16 Stunden  
**Abhängigkeiten:** Task 290, 295

## 🎯 Ziel
React Components für Inventory + Equipment UI: InventoryGrid, ItemSlot, EquipmentPanel, ItemTooltip.

---

## 📋 Components

### 1. ItemSlot Component

**Features:**
- Display Item (Icon + Stack Badge)
- Empty Slot
- Hover → Tooltip
- Drag & Drop Support
- Locked Slot Indicator

**Props:**
```typescript
interface ItemSlotProps {
  entityId: string;
  slotIndex: number;
  inventory: Inventory;
  onDragStart?: (slotIndex: number) => void;
  onDrop?: (fromSlot: number, toSlot: number) => void;
  onClick?: (slotIndex: number) => void;
}
```

### 2. InventoryGrid Component

**Features:**
- Grid Layout (z.B. 6x5 = 30 Slots)
- Drag & Drop between Slots
- Filter/Sort
- Search Items
- Capacity Display (12/30)

**Props:**
```typescript
interface InventoryGridProps {
  entityId: string;
  columns?: number;
  rows?: number;
  filter?: (item: Item) => boolean;
  sort?: (a: Item, b: Item) => number;
}
```

### 3. EquipmentPanel Component

**Features:**
- Equipment Slots (Weapon, Armor, etc.)
- Drag Item from Inventory → Equipment
- Right-Click to Unequip
- Stat Bonuses Display
- Durability Bar

**Props:**
```typescript
interface EquipmentPanelProps {
  entityId: string;
  slots: string[]; // ["weapon", "armor", "helmet", ...]
  onEquip?: (item: Item, slot: string) => void;
  onUnequip?: (slot: string) => void;
}
```

### 4. ItemTooltip Component

**Features:**
- Item Name + Rarity Color
- Description
- Stats (Damage, Armor, etc.)
- Weight/Volume
- Requirements (red if not met)
- "Equipped" Badge

**Props:**
```typescript
interface ItemTooltipProps {
  item: Item;
  entityId: string; // für Requirement-Check
  position: { x: number; y: number };
}
```

### 5. InventoryInspector Component (Kombiniert Inventory + Equipment)

**Features:**
- Left: Inventory Grid
- Right: Equipment Panel
- Bottom: Item Details
- Drag & Drop between Panels

---

## 🎨 CSS

```css
/* Inventory Grid */
.inventory-grid {
  display: grid;
  grid-template-columns: repeat(6, 64px);
  gap: 4px;
  padding: 16px;
  background: #2a2a2a;
  border-radius: 8px;
}

.item-slot {
  width: 64px;
  height: 64px;
  background: #1e1e1e;
  border: 2px solid #444;
  border-radius: 4px;
  position: relative;
  cursor: pointer;
  transition: border-color 0.2s;
}

.item-slot:hover {
  border-color: #888;
}

.item-slot.locked {
  background: #333;
  cursor: not-allowed;
  opacity: 0.5;
}

.item-slot.drag-over {
  border-color: #4caf50;
}

.item-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 4px;
}

.stack-badge {
  position: absolute;
  bottom: 2px;
  right: 2px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  font-size: 12px;
  font-weight: bold;
  padding: 2px 4px;
  border-radius: 2px;
}

/* Item Rarity Colors */
.item-slot.common { border-color: #9e9e9e; }
.item-slot.uncommon { border-color: #4caf50; }
.item-slot.rare { border-color: #2196f3; }
.item-slot.epic { border-color: #9c27b0; }
.item-slot.legendary { border-color: #ff9800; }

/* Equipment Panel */
.equipment-panel {
  display: grid;
  grid-template-columns: repeat(3, 80px);
  gap: 8px;
  padding: 16px;
}

.equipment-slot {
  width: 80px;
  height: 80px;
  background: #1e1e1e;
  border: 2px solid #666;
  border-radius: 4px;
  position: relative;
  cursor: pointer;
}

.equipment-slot-label {
  position: absolute;
  bottom: -20px;
  width: 100%;
  text-align: center;
  font-size: 10px;
  color: #888;
}

.durability-bar {
  position: absolute;
  bottom: 2px;
  left: 2px;
  right: 2px;
  height: 4px;
  background: #333;
  border-radius: 2px;
  overflow: hidden;
}

.durability-fill {
  height: 100%;
  background: #4caf50;
  transition: width 0.3s;
}

/* Item Tooltip */
.item-tooltip {
  position: fixed;
  background: #1e1e1e;
  border: 2px solid #444;
  border-radius: 4px;
  padding: 12px;
  min-width: 200px;
  z-index: 10000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.item-tooltip-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.item-tooltip-name {
  font-size: 16px;
  font-weight: bold;
}

.item-tooltip-name.common { color: #9e9e9e; }
.item-tooltip-name.uncommon { color: #4caf50; }
.item-tooltip-name.rare { color: #2196f3; }
.item-tooltip-name.epic { color: #9c27b0; }
.item-tooltip-name.legendary { color: #ff9800; }

.item-tooltip-stats {
  margin-top: 8px;
  border-top: 1px solid #444;
  padding-top: 8px;
}

.item-tooltip-requirements {
  margin-top: 8px;
  color: #888;
}

.item-tooltip-requirements.not-met {
  color: #f44336;
}
```

---

## 🧪 Testing (20 Tests)
- ItemSlot renders item
- ItemSlot shows stack badge
- ItemSlot empty state
- ItemSlot locked state
- InventoryGrid renders all slots
- InventoryGrid drag & drop
- InventoryGrid filter works
- InventoryGrid sort works
- EquipmentPanel renders slots
- EquipmentPanel equip item
- EquipmentPanel unequip item
- EquipmentPanel durability bar
- ItemTooltip shows info
- ItemTooltip rarity color
- ItemTooltip requirements check
- ItemTooltip positioning
- InventoryInspector integration
- Drag from inventory to equipment
- Drag from equipment to inventory
- Performance: 100 items

---

## ✅ DoD
- [ ] Alle 5 Components implementiert
- [ ] CSS vollständig
- [ ] Drag & Drop funktioniert
- [ ] 20 Tests bestehen
- [ ] Responsive
- [ ] Accessibility
