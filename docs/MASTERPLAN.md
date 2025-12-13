# 🎯 MASTERPLAN - GameForge Studio
**Version:** 1.0  
**Datum:** 2025-11-09  
**Status:** In Development - Phase 0 (Editor Foundation)

---

## 🌟 VISION & KERN-ZIEL

**GameForge Studio** ist eine **No-Code Mod-Creation Plattform**, die es Template Admins ermöglicht, **individuell anpassbare Mods** aus vorgefertigten **Asset-Bibliotheken** zu erstellen.

### **Das Geschäftsmodell:**

```
┌─────────────────────────────────────────────────────────┐
│  SUPERADMIN (Platform Developer)                        │
│  • Entwickelt Core-Systems (Mini Game Engine)          │
│  • Erstellt Assets (Node-Sammlungen)                   │
│  • VERKAUFT Assets an Template Admins                  │
└─────────────────────────────────────────────────────────┘
          │
          │ Lizenzierung, Marketplace
          ▼
┌─────────────────────────────────────────────────────────┐
│  TEMPLATE ADMIN (Mod Creator)                           │
│  • KAUFT Assets (z.B. "Fitness Tracker System")        │
│  • KONFIGURIERT Assets (Werte, UI, Features)           │
│  • KOMBINIERT Assets (mehrere Assets = ein Mod)        │
│  • PUBLIZIERT Mods für End-Users                       │
│  ❌ KANN KEINE neuen Nodes/Funktionen erstellen        │
└─────────────────────────────────────────────────────────┘
          │
          │ Mod-Store, Installation
          ▼
┌─────────────────────────────────────────────────────────┐
│  END-USER (Mod Consumer)                                │
│  • INSTALLIERT Mods über Launcher                      │
│  • NUTZT Mods (Self-Org, Games, etc.)                  │
│  • PROFITIERT von Cross-Mod-Features                   │
└─────────────────────────────────────────────────────────┘
```

---

## 🏗️ ARCHITEKTUR-ÜBERSICHT

### **1. Der Launcher (Master-Mod)**

Der **Launcher** ist selbst ein Mod - die **Self-Organization Plattform**:

```
┌─────────────────────────────────────────────────────────┐
│         LAUNCHER MOD (Self-Org Platform)                │
├─────────────────────────────────────────────────────────┤
│  ✅ To-Do System (Tasks, Deadlines, Priorities)        │
│  ✅ Habit Tracker (Daily/Weekly Habits)                │
│  ✅ Pomodoro Timer (Focused Work Sessions)             │
│  ✅ Gantt Chart (Project Planning)                     │
│  ✅ Character System (User Avatar mit Stats)           │
│  ✅ Gamification (XP, Levels, Achievements)            │
│  ✅ Mod-Store (Browse, Install, Manage Mods)           │
│                                                         │
│  🔗 DROP-SYSTEM (Kern-Feature):                        │
│  Task erledigt → DROP Event → Game Mod erhält Item     │
│  Game Mod Achievement → REWARD Event → Launcher XP     │
└─────────────────────────────────────────────────────────┘
```

### **2. Asset-System**

**Assets** sind wiederverwendbare **Funktions-Sammlungen**:

```
ASSET = Nodes + Widgets + DB Schema + Manifest

Beispiel: "Fitness Tracker Asset"
├─ Nodes:
│  ├─ CreateWorkoutNode
│  ├─ TrackCaloriesNode
│  └─ UpdateFitnessStatNode (custom)
├─ Widgets:
│  ├─ WorkoutTrackerWidget
│  └─ FitnessStatsWidget
├─ DB Schema:
│  ├─ WORKOUTS Collection
│  └─ FITNESS_STATS Collection
└─ Manifest:
   ├─ Stat Definitions (Cardio, Strength, etc.)
   ├─ Achievement Definitions
   └─ Configurable Properties
```

**Template Admin kann:**
- ✅ Asset kaufen
- ✅ Werte konfigurieren (z.B. Cardio Base Value = 50)
- ✅ UI gestalten (Farben, Layouts, Styles)
- ✅ Features aktivieren/deaktivieren
- ✅ Assets kombinieren (Fitness + Task System)
- ❌ KEINE neuen Nodes erstellen
- ❌ KEINE Node-Logik ändern

---

## 📊 DEVELOPMENT ROADMAP

### **✅ PHASE -1: FOUNDATION (COMPLETED)**
**Status:** ✅ Abgeschlossen  
**Was wurde erreicht:**
- Windows Editor (Widget-Platzierung, Drag&Drop)
- UI Editor (Layout-System: Sections/Columns)
- Widget Registry System
- EventBus (Widget ↔ Node Communication)
- WindowDesign Persistierung
- LibraryPanel (Widget-Auswahl)

---

### **🔄 PHASE 0: EDITOR-WIDGET-NODE-INTEGRATION (IN PROGRESS)**
**Status:** 🔄 80% Complete  
**Ziel:** Template Admins können Widgets MIT Nodes verbinden (im Editor!)

#### **✅ P0.1: Node-Config Panel** (DONE)
**Datei:** `src/core/ui/WidgetInspector.tsx`
```typescript
// NEU: ⚡ Node Configuration Section
- nodeId Dropdown (Select which Node to connect)
- Warning wenn keine Node verbunden
- Info-Text: "Without a Node, widget is visual-only"
```

#### **✅ P0.2: Event-Binding System UI** (DONE)
**Datei:** `src/core/ui/WidgetInspector.tsx`
```typescript
// NEU: 🔗 Event Bindings Section
- onClick Action Dropdown (increment, decrement, toggle, reset)
- onChange Action Dropdown (update-value, validate, save)
- Info-Box: EventBus Pattern-Anzeige
```

#### **✅ P0.3: Feature-Toggle System UI** (DONE)
**Datei:** `src/core/ui/WidgetInspector.tsx`
```typescript
// NEU: ✨ Widget Features Section
- Dynamische Checkboxen für optional Features
- enable_decrementButton, enable_resetButton, etc.
- Geladen aus Widget-Manifest (features Array)
```

#### **🔄 P0.4: Beispiel-Widget MIT Node** (IN PROGRESS)
**Dateien:**
- `src/core/library/CounterNode.ts` - Logic Layer
- `src/core/ui/widgets/ClickCounterWidget.tsx` - UI Layer
- Widget Manifest in DB (WIDGETS Collection)

**Test-Szenario:**
1. Widget im Windows Editor platzieren
2. Inspector: Node verbinden (Counter Node)
3. Inspector: Event-Binding setzen (onClick = increment)
4. Inspector: Feature-Toggle nutzen (Reset-Button deaktivieren)
5. Widget funktioniert: Counter +/-

#### **📋 P0.5: Live-Preview System** (PLANNED)
- Widget-Änderungen sofort sichtbar (kein Reload)
- Node-Execution Visualisierung
- EventBus Logging (DevTools)

---

### **📋 PHASE 1: CORE-SYSTEMS (MINI GAME ENGINE)**
**Status:** 📋 Geplant  
**Ziel:** Basis-Systeme die ALLE Mods nutzen können

#### **1.1: Entity Management System**
**Foundation für ALLES:**
- CRUD Nodes (Create, Read, Update, Delete)
- Entity Types: Character, Item, NPC, Pet, Custom
- Relationship Management (owns, equips, contains)
- DB: ENTITIES, ENTITY_RELATIONSHIPS

**Nodes:**
```typescript
- CreateEntityNode(type, data)
- GetEntityNode(entityId)
- UpdateEntityNode(entityId, changes)
- DeleteEntityNode(entityId)
- QueryEntitiesNode(filters, sort)
- AddRelationshipNode(parentId, childId, type)
```

**Widgets:**
```typescript
- EntitySelectorWidget (Dropdown mit Search)
- EntityGridWidget (Thumbnail-Grid)
- EntityDetailsWidget (Show all Data)
```

#### **1.2: Stat & Attribute System**
**Flexible Stats für JEDEN Mod-Typ:**

**Game Mod Beispiel:**
```json
{
  "strength": { "base": 10, "derived": false },
  "attack": { "formula": "strength * 2 + level", "derived": true }
}
```

**Fitness Mod Beispiel:**
```json
{
  "cardio": { "base": 0, "derived": false },
  "fitness_score": { "formula": "cardio * 0.6 + strength * 0.4", "derived": true }
}
```

**Nodes:**
```typescript
- CreateStatDefinitionNode(name, baseValue, formula?)
- GetStatValueNode(entityId, statName)
- UpdateStatNode(entityId, statName, modifier)
- CalculateDerivedStatNode(formula, inputs)
- ApplyBuffNode(entityId, buffType, value, duration)
```

**DB:** STAT_DEFINITIONS, ENTITY_STATS

#### **1.3: Inventory & Storage System**
**Universal für alle Mod-Typen:**
- Items speichern, stacken, sortieren
- Slot-System (fixed size)
- Drag & Drop (Widget-Feature)

**Nodes:**
```typescript
- AddItemToInventoryNode(entityId, itemId, quantity, slot?)
- RemoveItemFromInventoryNode(inventoryEntryId, quantity?)
- GetInventoryItemsNode(entityId, filters?)
- TransferItemNode(fromEntityId, toEntityId, itemId)
- StackItemNode(inventoryEntryId, quantity)
```

**Widgets:**
```typescript
- InventoryGridWidget (Visual Slots)
- ItemSlotWidget (Single Slot, Icon, Quantity)
- ItemDetailsPopup (Hover/Click)
```

**DB:** INVENTORY (entityId, itemId, quantity, slot)

#### **1.4: Task/Quest System**
**Kern für Launcher UND Game Mods:**
- Objectives, Progress-Tracking
- Task Chains (parent/child)
- Rewards (DROP-System Trigger!)

**Nodes:**
```typescript
- CreateTaskNode(title, description, objectives, rewards)
- GetTasksNode(filters, status?)
- UpdateTaskProgressNode(taskId, objectiveId, progress)
- CompleteTaskNode(taskId) → Triggers DROP!
- CheckObjectiveNode(taskId, objectiveId, currentValue)
```

**DB:** TASKS, USER_TASK_PROGRESS

#### **1.5: Drop & Reward System**
**KRITISCH für Launcher ↔ Mod Communication:**

**Drop Table Config UI:**
```
┌─────────────────────────────────────────────┐
│ Source: [Task Completion ▼]                │
│ Task Type: [Pomodoro ▼]                    │
│ Difficulty: [Hard ▼]                        │
│                                             │
│ Drops:                                      │
│ Item: [Rare Pet Egg ▼]   Chance: 10%      │
│ Target Mod: [Pet RPG ▼]                    │
│ [+ Add Drop]                                │
└─────────────────────────────────────────────┘
```

**Nodes:**
```typescript
- CreateDropTableNode(name, entries)
- RollDropTableNode(dropTableId)
- FireDropEventNode(eventType, contextData)
- GetLauncherDropNode(modId) → Empfängt Drops
- SendRewardToLauncherNode(rewardType, amount) → Reverse Drop
```

**DB:** DROP_TABLES, LAUNCHER_DROP_RULES

#### **1.6: Progression & Achievement System**
**Gamification Foundation:**
- XP & Levels
- Achievements (Tracking, Unlocking)
- Titles & Cosmetics

**Nodes:**
```typescript
- AddXPNode(entityId, amount, source?)
- LevelUpNode(entityId) → Triggers rewards
- UnlockAchievementNode(userId, achievementId)
- TrackAchievementProgressNode(achievementId, progress)
- GrantTitleNode(userId, titleId)
```

**DB:** ACHIEVEMENT_DEFINITIONS, USER_ACHIEVEMENTS, USER_PROGRESSION

---

### **📋 PHASE 2: ASSET CREATION WORKFLOW**
**Status:** 📋 Geplant  
**Ziel:** SuperAdmins können Assets erstellen & verkaufen

#### **2.1: Asset Creation Guide**
**Datei:** `docs/ASSET_CREATION_GUIDE.md` ✅ ERSTELLT

**Inhalt:**
- Was ist ein Asset?
- Fitness Coach Mod Beispiel
- Node-Reuse-Check-Prozess
- Asset-Manifest erstellen
- Template-Admin-Restrictions
- Best Practices

#### **2.2: Node-Reuse-Check-System**
**Externes System (Parallel-Entwicklung):**

```typescript
// API Integration
const existingNodes = await NodeValidationAPI.search({
    functionality: 'track workout completion',
    domain: 'fitness | task | goal'
});

// Ergebnis:
// ✅ CompleteTaskNode - WIEDERVERWENDEN!
// ❌ TrackCaloriesBurnedNode - NEU ERSTELLEN
```

**Kriterien:**
- Funktionale Ähnlichkeit (Inputs/Outputs)
- Semantic Search (Beschreibung)
- Code-Analyse (AST-Vergleich)

#### **2.3: Asset-Marketplace**
- Asset Store UI (Browse, Search, Filter)
- Lizenz-Management (wer hat was gekauft?)
- Versionierung (Updates, Changelog)
- Pricing & Payment Integration

#### **2.4: Asset Template vs. Instance**
**WICHTIG für Updates:**

```
Asset Template (v1.2) - Read-only vom SuperAdmin
  ↓
Asset Instance (v1.2 + Overrides) - Template Admin's Kopie
  ↓
Template Admin kann:
  - Werte überschreiben (Node-Parameter)
  - UI anpassen (Styles, Layouts)
  - Features deaktivieren
  
Template Admin erhält Updates:
  - Option: Update auf v1.3 (Overrides behalten)
  - Option: Reset auf Template (Overrides verwerfen)
```

---

### **📋 PHASE 3: MOD-PUBLISHING & DISTRIBUTION**
**Status:** 📋 Geplant  
**Ziel:** End-Users können Mods finden & installieren

#### **3.1: Mod-Export System**
- Packaging (alle Assets, Configs, UI)
- Dependency-Resolution (Mod A braucht Mod B)
- Version-Compatibility-Check

#### **3.2: Mod-Store (für End-Users)**
- Browse, Search, Filter
- Ratings, Reviews
- Install, Update, Uninstall

#### **3.3: Mod-Registry System**
**DB: INSTALLED_MODS**
```json
{
  "userId": "user-42",
  "installedMods": [
    {
      "modId": "pet-rpg",
      "version": "1.2.0",
      "acceptsDrops": true,
      "dropInterfaces": ["item", "currency"],
      "sendRewards": true
    }
  ]
}
```

#### **3.4: Cross-Mod Event-Routing**
- Launcher → Mod A → Launcher → Mod B
- Mod-Permissions (was darf Mod zugreifen?)
- Event-Bridge Architecture

---

## 🎓 DOKUMENTATION-STRATEGIE

### **Prinzip: "Learn by Doing" - IMMER dokumentieren!**

#### **Für Template Admins:**

**1. Asset Documentation (pro Asset):**
```
📁 assets/fitness-tracker/
  ├─ README.md              ← Was kann dieses Asset?
  ├─ QUICK_START.md         ← 5-Minuten-Tutorial
  ├─ CONFIGURATION.md       ← Alle konfigurierbaren Werte
  ├─ EXAMPLES.md            ← Beispiel-Konfigurationen
  ├─ VIDEO_TUTORIAL.mp4     ← Screencast
  └─ nodes/
     ├─ CreateWorkoutNode.md  ← Hover-Doku im Editor
     └─ TrackCaloriesNode.md
```

**2. Interactive Tooltips (im Editor):**
```typescript
// Jedes Widget-Property hat helpText
{
  "name": "nodeId",
  "type": "string",
  "helpText": "Select which Node provides data/logic for this widget. 
               Without a Node, the widget is visual-only."
}

// Hover über Node im LogicGraph → Popup mit:
// - Was macht diese Node?
// - Welche Inputs braucht sie?
// - Welche Outputs liefert sie?
// - Beispiel-Verwendung
```

**3. Wizard-System (Step-by-Step):**
```
┌─────────────────────────────────────────────┐
│  Create Fitness Mod Wizard                  │
├─────────────────────────────────────────────┤
│  Step 1/5: Choose Base Assets              │
│  ☑ Task System                             │
│  ☑ Stat System                             │
│  ☐ Inventory System (not needed)           │
│                                             │
│  Step 2/5: Configure Stats                 │
│  Cardio: Base Value [50]                   │
│  Strength: Base Value [30]                 │
│                                             │
│  [Back] [Next]                              │
└─────────────────────────────────────────────┘
```

**4. Example Gallery:**
- Fertige Mod-Templates zum Kopieren
- "Fitness Coach Starter Template"
- "RPG Game Template"
- "Habit Tracker Template"

#### **Für SuperAdmins:**

**1. Development Guidelines:**
- `docs/ASSET_CREATION_GUIDE.md` ✅
- `docs/NODE_DEVELOPMENT_GUIDE.md` (TODO)
- `docs/WIDGET_DEVELOPMENT_GUIDELINES.md` ✅
- `docs/CORE_SYSTEMS_OVERVIEW.md` (TODO)

**2. API Documentation:**
- JSDoc für JEDEN Node
- TypeScript Interfaces für alle Datenstrukturen
- EventBus Event-Katalog

**3. Architecture Decision Records (ADRs):**
- Warum EventBus statt Direct References?
- Warum Asset Template vs. Instance?
- Warum Node-Reuse-Check?

---

## 🔍 AKTUELLE HERAUSFORDERUNGEN

### **1. Node-Library-Restriction Enforcement**

**Problem:** Template Admins sehen ALLE Nodes, nicht nur Asset-Nodes

**Fix nötig in:** `src/core/ui/LibraryPanel.tsx`
```typescript
// ❌ Aktuell:
const nodes = getAllNodes(); // Zeigt globale Bibliothek

// ✅ Sollte sein:
const nodes = isSuperAdmin 
    ? getAllNodes() 
    : getAssetNodes(currentProject.assetId); // Nur Asset-Nodes!
```

### **2. Live-Preview System**

**Problem:** Widget-Änderungen erst nach Reload sichtbar

**Lösung:**
- Hot-Reload für Widgets
- EventBus Live-Logging
- Node-Execution Visualization

### **3. Drop-System Implementation**

**Problem:** Cross-Mod-Communication existiert noch nicht

**Benötigt:**
- Event-Bridge Architecture
- Mod-Registry System
- Drop-Routing Logic

---

## 📏 SUCCESS CRITERIA

### **Phase 0 (Editor Integration):**
- [ ] Template Admin kann Widget platzieren
- [ ] Template Admin kann Node im Inspector verbinden
- [ ] Template Admin kann Events im Inspector konfigurieren
- [ ] Template Admin kann Features im Inspector togglen
- [ ] Widget funktioniert (Counter +/- Beispiel)

### **Phase 1 (Core Systems):**
- [ ] Entity System funktioniert (Create, Read, Update, Delete)
- [ ] Stat System funktioniert (flexible Stats für jedes Genre)
- [ ] Inventory System funktioniert (Items speichern/stacken)
- [ ] Task System funktioniert (Objectives, Completion)
- [ ] Drop System funktioniert (Launcher → Mod)
- [ ] Progression System funktioniert (XP, Levels, Achievements)

### **Phase 2 (Asset Creation):**
- [ ] SuperAdmin kann Asset erstellen
- [ ] Node-Reuse-Check funktioniert
- [ ] Asset kann in Marketplace hochgeladen werden
- [ ] Template Admin kann Asset kaufen
- [ ] Template Admin kann Asset konfigurieren

### **Phase 3 (Mod Publishing):**
- [ ] Template Admin kann Mod exportieren
- [ ] End-User kann Mod installieren
- [ ] Cross-Mod-Communication funktioniert
- [ ] Drop-System funktioniert (Task → Game Mod)
- [ ] Reverse-Drop funktioniert (Game Mod → Launcher)

---

## 🚀 NEXT STEPS (Immediate)

### **1. P0.4 fertigstellen (Click Counter)**
- [ ] `CounterNode.ts` implementieren
- [ ] `ClickCounterWidget.tsx` implementieren
- [ ] Widget-Manifest in DB erstellen
- [ ] Im Windows Editor testen
- [ ] Inspector-Features validieren

### **2. Node-Library-Restriction fixen**
- [ ] `LibraryPanel.tsx` updaten
- [ ] Asset-Node-Filter implementieren
- [ ] SuperAdmin vs. Template Admin unterscheiden

### **3. Asset Creation Guide finalisieren**
- [ ] Screenshots hinzufügen
- [ ] Video-Tutorial aufnehmen
- [ ] Example-Code testen

### **4. Erste Core-System planen**
- [ ] Entity Management System detaillieren
- [ ] DB Schema finalisieren
- [ ] Node-Spezifikationen schreiben

---

## 📚 RELATED DOCUMENTS

- **Architektur:** `docs/Technischens-Konzept.md`
- **Asset Guide:** `docs/ASSET_CREATION_GUIDE.md`
- **Widget Guidelines:** `WIDGET_DEVELOPMENT_GUIDELINES.md`
- **User System:** `ARCHITEKTUR_USER_SYSTEM.md`
- **Development Workflow:** `DEV_WORKFLOW.md`
- **Project Management:** `GEMINI.md`

---

## 🎯 VISION STATEMENT

> "GameForge Studio ermöglicht es JEDEM, individuelle Mods zu erstellen - ohne Code zu schreiben. SuperAdmins bauen die Bausteine (Assets), Template Admins kombinieren sie kreativ, End-Users profitieren von unendlichen Möglichkeiten."

**Der Unterschied zu anderen No-Code-Plattformen:**
- ✅ Asset-basiert (wiederverwendbare Funktions-Sammlungen)
- ✅ Node-System (Visual Scripting ohne Chaos)
- ✅ Cross-Mod-Communication (Launcher ↔ Mods)
- ✅ Gamification Built-In (Drop-System, Achievements)
- ✅ Template-Admin-Restrictions (keine "Riesigen" Mods)

**Das Ziel:**
Ein florierendes **Ökosystem** wo SuperAdmins Assets verkaufen, Template Admins Mods erstellen, und End-Users davon profitieren.
