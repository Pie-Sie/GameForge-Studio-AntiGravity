# Widget-Node Integration: Übersicht & Reihenfolge

**Erstellt:** 2025-11-09  
**Zweck:** Schnellübersicht aller 12 Widgets mit Status, Priorität und Game Systems Mapping

---

## 🎮 Deine 4 Game Systems

| System | Widgets | Phase | Priority |
|--------|---------|-------|----------|
| 💎 **Drop System** | W3.2 Drop Table Editor | 3 | HIGH |
| 👤 **Character System** | W3.3 Character Stats, W4.2 Character Sheet | 3, 4 | HIGH |
| 🎒 **Inventory System** | W3.1 Simple Inventory | 3 | HIGH |
| 🐾 **Pet System** | W4.1 Pet Management (max 3, Level, Attributes, Skills) | 4 | **CRITICAL** |

---

## 📊 Alle 12 Widgets (Level 1-4)

### **Phase 1: Basis-Komponenten** (Level 1)
*Bausteine - Single Node, kein DB*

| ID | Widget | Node | Status | Task | Prompt |
|----|--------|------|--------|------|--------|
| W1.1 | StatDisplayWidget | CalculateStatNode | 🟡 Planned | [W1.1](../Tasks/W1.1-stat-display-widget.md) | [Prompt](../prompts/widget-w1.1-stat-display.md) |
| W1.2 | ProgressBarWidget | UpdateProgressNode | 🟡 Planned | `Tasks/W1.2-progress-bar-widget.md` | `prompts/widget-w1.2-progress-bar.md` |
| W1.3 | IconButtonWidget | TriggerActionNode | 🟡 Planned | `Tasks/W1.3-icon-button-widget.md` | `prompts/widget-w1.3-icon-button.md` |

**Erfolgskriterien Phase 1:**
- [ ] EventBus Pattern etabliert
- [ ] Richtlinien v0.1 (Single-Node Pattern)
- [ ] 3 Basis-Widgets produktiv

---

### **Phase 2: Entity Management** (Level 2)
*CRUD - Multi-Node, einfache DB*

| ID | Widget | Nodes | DB | Status | Task | Prompt |
|----|--------|-------|----|----|------|--------|
| W2.1 | ItemCardWidget | Create/Update/Delete Item | ITEMS | 🟡 Planned | `Tasks/W2.1-item-card-widget.md` | `prompts/widget-w2.1-item-card.md` |
| W2.2 | AttributeEditorWidget | Set/Get/Validate Attributes | CHARACTER_ATTRIBUTES | 🟡 Planned | `Tasks/W2.2-attribute-editor-widget.md` | `prompts/widget-w2.2-attribute-editor.md` |
| W2.3 | SkillSlotWidget | Assign/Remove/Get Skill | SKILLS, CHARACTER_SKILLS | 🟡 Planned | `Tasks/W2.3-skill-slot-widget.md` | `prompts/widget-w2.3-skill-slot.md` |

**Erfolgskriterien Phase 2:**
- [ ] CRUD Pattern dokumentiert
- [ ] Error Handling etabliert
- [ ] Richtlinien v0.2 (Multi-Node Pattern)

---

### **Phase 3: Game Systeme** (Level 3)
*Relations - Deine 4 Requirements (3 von 4)*

| ID | Widget | Game System | Nodes | DB | Priority | Status | Task | Prompt |
|----|--------|-------------|-------|----|----|--------|------|--------|
| W3.1 | 🎒 Simple Inventory | **Inventory** | GetInventory, AddItem, RemoveItem, GetItemDetails | INVENTORY, ITEMS | HIGH | 🟡 Planned | [W3.1](../Tasks/W3.1-simple-inventory-widget.md) | `prompts/widget-w3.1-inventory.md` |
| W3.2 | 💎 Drop Table Editor | **Drop System** | CreateDrop, GetDropTable, CalculateChance, GetItemsByRarity | DROP_TABLES | HIGH | 🟡 Planned | `Tasks/W3.2-drop-table-editor-widget.md` | `prompts/widget-w3.2-drop-table.md` |
| W3.3 | 👤 Character Stats | **Character** | GetCharacter, UpdateAttributes, CalculateDerivedStats, ValidatePoints | CHARACTERS | HIGH | 🟡 Planned | `Tasks/W3.3-character-stats-widget.md` | `prompts/widget-w3.3-character-stats.md` |

**Erfolgskriterien Phase 3:**
- [ ] 1:N Beziehungen funktionieren
- [ ] Dropdown-Populierung aus DB
- [ ] Richtlinien v0.3 (Relations Pattern)
- [ ] **3 von 4 Game Systems komplett**

---

### **Phase 4: Multi-Entity Systeme** (Level 4)
*Complex Integration - Pet System + Gesamt-Integration*

| ID | Widget | Game System | Nodes | DB | Priority | Status | Task | Prompt |
|----|--------|-------------|-------|----|----|--------|------|--------|
| **W4.1** | **🐾 Pet Management** | **Pet System** | 8 Nodes (GetPets, CreatePet, SetActive, AddXP, AssignSkill, etc.) | PETS, PET_SKILLS, PLAYER_ACTIVE_PETS | **CRITICAL** | 🟡 Planned | [W4.1](../Tasks/W4.1-pet-management-widget.md) | `prompts/widget-w4.1-pet-management.md` |
| W4.2 | 🎮 Character Sheet | **Integration** | 15+ (alle vorherigen) | Alle Collections | HIGH | 🟡 Planned | `Tasks/W4.2-character-sheet-widget.md` | `prompts/widget-w4.2-character-sheet.md` |
| W4.3 | ⚔️ Combat System | **Battle** | 12+ (Damage, Turns, Loot) | BATTLES, COMBAT_LOG | MEDIUM | 🟡 Planned | `Tasks/W4.3-combat-system-widget.md` | `prompts/widget-w4.3-combat-system.md` |

**Erfolgskriterien Phase 4:**
- [ ] **Pet System komplett: max 3 aktiv, Level, Attribute, Skills**
- [ ] Alle 4 Game Systems integriert
- [ ] Drag & Drop funktioniert
- [ ] Richtlinien v1.0 finalisiert
- [ ] Externes Widget-Package Import funktioniert

---

## 🎯 Pet System Details (W4.1)

### **Requirements:**
✅ Unbegrenzt viele Pets in Collection  
✅ **MAX 3 AKTIVE PETS** (Validation!)  
✅ Level 1-100 + XP System  
✅ Attribute: STR, DEX, VIT, INT  
✅ 4 Skill Slots pro Pet  
✅ Calculated Stats: HP, Attack, Defense (abgeleitet)  
✅ Drag & Drop: Pet → Active Slot  
✅ Drag & Drop: Skill → Skill Slot  

### **Database:**
- `PETS` (id, playerId, name, level, xp, baseAttributes{}, availablePoints)
- `PET_SKILLS` (petId, skillId, slot)
- `PLAYER_ACTIVE_PETS` (playerId, petId, slotIndex)

### **Nodes (8 Stück):**
1. GetPlayerPetsNode
2. CreatePetNode
3. UpdatePetNode
4. GetActivePetsNode
5. **SetActivePetsNode** (MAX 3 Validation!)
6. AssignPetSkillNode
7. CalculatePetStatsNode
8. AddPetXPNode (Level-Up Logic)

---

## 📈 Entwicklungsreihenfolge

### **Empfohlene Reihenfolge:**

1. **Phase 1 komplett** (W1.1 → W1.2 → W1.3)
   - Grund: EventBus Pattern etablieren
   - Zeit: ~3-5 Tage

2. **Phase 2 komplett** (W2.1 → W2.2 → W2.3)
   - Grund: CRUD Pattern + DB Integration lernen
   - Zeit: ~5-7 Tage

3. **Phase 3: W3.1 Inventory** (Requirement 3/4)
   - Grund: Wichtigste Basis für viele andere Systeme
   - Zeit: ~3-4 Tage

4. **Phase 3: W3.3 Character Stats** (Requirement 2/4)
   - Grund: Basis für Pet System Attributes
   - Zeit: ~2-3 Tage

5. **Phase 3: W3.2 Drop Table** (Requirement 1/4)
   - Grund: Eigenständiges System
   - Zeit: ~2-3 Tage

6. **Phase 4: W4.1 Pet System** (Requirement 4/4 - HAUPTFEATURE!)
   - Grund: Komplexestes Feature, braucht alle Vorarbeiten
   - Zeit: ~7-10 Tage

7. **Phase 4: W4.2 Character Sheet** (Integration)
   - Grund: Bringt alles zusammen
   - Zeit: ~4-5 Tage

8. **Phase 4: W4.3 Combat System** (Optional)
   - Grund: Nutzt alle Systeme
   - Zeit: ~5-7 Tage

**Gesamt: ~35-50 Tage für alle 12 Widgets**

---

## ✅ Milestones

| Milestone | Widgets Complete | Game Systems | Guidelines | Geschätzte Zeit |
|-----------|------------------|--------------|------------|----------------|
| **M1** | 3/12 (Phase 1) | 0/4 | v0.1 | ~1 Woche |
| **M2** | 6/12 (Phase 2) | 0/4 | v0.2 | ~2 Wochen |
| **M3** | 9/12 (Phase 3) | 3/4 | v0.3 | ~3.5 Wochen |
| **M4** | 10/12 (W4.1) | **4/4** ✅ | v0.9 | ~5 Wochen |
| **M5** | 12/12 (Phase 4) | 4/4 + Integration | **v1.0** ✅ | ~7 Wochen |

---

## 🚀 Nächste Schritte

1. ✅ ToDo.md aktualisiert
2. ✅ Task W1.1 erstellt (StatDisplayWidget)
3. ✅ Task W3.1 erstellt (Inventory)
4. ✅ Task W4.1 erstellt (Pet System)
5. ⏭️ **START:** Implementiere W1.1 mit Prompt `prompts/widget-w1.1-stat-display.md`

---

## 📚 Dokumente

- **Hauptdokumente:**
  - `ToDo.md` - Grobe Übersicht
  - `Tasks/WIDGET_NODE_INTEGRATION_ROADMAP.md` - Detaillierter Plan
  - `WIDGET_DEVELOPMENT_GUIDELINES.md` - Richtlinien (wächst)

- **Phase 1 Tasks:**
  - `Tasks/W1.1-stat-display-widget.md` ✅
  - `Tasks/W1.2-progress-bar-widget.md` (zu erstellen)
  - `Tasks/W1.3-icon-button-widget.md` (zu erstellen)

- **Phase 3 Tasks (Game Systems):**
  - `Tasks/W3.1-simple-inventory-widget.md` ✅
  - `Tasks/W3.2-drop-table-editor-widget.md` (zu erstellen)
  - `Tasks/W3.3-character-stats-widget.md` (zu erstellen)

- **Phase 4 Tasks:**
  - `Tasks/W4.1-pet-management-widget.md` ✅ (HAUPTFEATURE)
  - `Tasks/W4.2-character-sheet-widget.md` (zu erstellen)
  - `Tasks/W4.3-combat-system-widget.md` (zu erstellen)

- **Prompts:**
  - `prompts/widget-w1.1-stat-display.md` ✅
  - `prompts/widget-w3.1-inventory.md` (zu erstellen)
  - `prompts/widget-w4.1-pet-management.md` (zu erstellen)

---

## 🎮 Game Systems Mapping

```
Drop System (W3.2)
└── Enemies drop Items
    └── Inventory System (W3.1)
        └── Character besitzt Items
            └── Character System (W3.3 + W4.2)
                ├── Attributes
                ├── Stats
                └── Pet System (W4.1)
                    ├── 3 Active Pets
                    ├── Level + XP
                    ├── Attributes
                    └── 4 Skills
```

---

**Bereit zum Start? Verwende:** `prompts/widget-w1.1-stat-display.md` 🚀
