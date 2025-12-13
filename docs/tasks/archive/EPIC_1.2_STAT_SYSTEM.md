# Phase 1.2: Stat System - Epic Overview

**Tasks:** 270-285 (16 Tasks)  
**Geschätzte Zeit:** 40-50 Stunden Implementierung

## 🎯 Ziel
Stat Management System mit Modifiers, Calculations, Derived Stats.

## 📋 Tasks

### Core Components (270-274):
- **270:** StatManager Core (CRUD Stats)
- **271:** StatManager Tests
- **272:** Stat Types (Base, Modifier, Derived)
- **273:** Stat Calculator (Base + Modifiers = Final)
- **274:** Stat Calculator Tests

### Stat Modifiers (275-278):
- **275:** Modifier System (Flat, Percentage, Multiplicative)
- **276:** Modifier Priority (order of application)
- **277:** Temporary Modifiers (duration, expiry)
- **278:** Modifier Tests + Docs

### Derived Stats (279-281):
- **279:** Derived Stat System (Attack = Strength × 2)
- **280:** Stat Dependencies Graph
- **281:** Derived Stats Tests + Docs

### Stat UI (282-285):
- **282:** StatInspector Component
- **283:** StatModifierEditor
- **284:** StatWidget (Display Single Stat)
- **285:** Stat UI Tests + Docs

## 🔗 Dependencies
- Requires: Phase 1.1 Entity System (Tasks 250-265)
- Enables: Phase 1.3 Inventory System (Equipment Stats)

## 📚 Key Concepts
- **Base Stat:** Original value (HP: 100)
- **Modifier:** Temporary change (+20 HP, +10% HP)
- **Final Stat:** Base + all Modifiers (HP: 132)
- **Derived Stat:** Calculated from others (Attack = Strength × 2)
