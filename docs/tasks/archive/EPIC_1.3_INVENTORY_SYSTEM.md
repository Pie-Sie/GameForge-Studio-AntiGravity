# Phase 1.3: Inventory System - Epic Overview

**Tasks:** 290-310 (21 Tasks)  
**Geschätzte Zeit:** 55-65 Stunden Implementierung

## 🎯 Ziel
Inventory Management mit Items, Slots, Stacking, Equipment.

## 📋 Tasks

### Core Components (290-294):
- **290:** InventoryManager Core (CRUD Inventories)
- **291:** InventoryManager Tests
- **292:** Item System (Item Templates, Instances)
- **293:** Item Types (Consumable, Equipment, Quest, Material)
- **294:** Item Tests + Docs

### Slot System (295-299):
- **295:** Slot System (Grid, List, Bag)
- **296:** Slot Capacity (weight, size limits)
- **297:** Item Stacking (stackSize, maxStack)
- **298:** Slot Validation (can item fit?)
- **299:** Slot System Tests + Docs

### Equipment System (300-304):
- **300:** Equipment Slots (Head, Body, Weapon, etc.)
- **301:** Equip/Unequip Logic
- **302:** Equipment Stats (add stat modifiers)
- **303:** Equipment Sets (bonus for full set)
- **304:** Equipment Tests + Docs

### Inventory UI (305-310):
- **305:** InventoryWidget (Grid View)
- **306:** ItemTooltip Component
- **307:** Drag & Drop (item moving)
- **308:** Equipment Slots UI
- **309:** Item Context Menu (Use, Drop, Equip)
- **310:** Inventory UI Tests + Docs

## 🔗 Dependencies
- Requires: Phase 1.1 Entity System
- Requires: Phase 1.2 Stat System (Equipment Stats)
- Enables: Phase 1.5 Drop System (Loot)

## 📚 Key Concepts
- **Inventory:** Container for Items (character, chest, bag)
- **Item:** Instance of ItemTemplate (Sword +5)
- **Slot:** Position in Inventory (Grid[2,3])
- **Equipment:** Items worn by character (stat bonuses)
