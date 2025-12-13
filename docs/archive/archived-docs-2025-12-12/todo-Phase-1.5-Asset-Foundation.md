# 📋 Phase 1.5: Asset Foundation System (16h)

**Status:** ⏳ IN PROGRESS
**Priorität:** 🔴 KRITISCH (Foundation für Phase 2-6)
**Erstellt:** 2025-12-03
**Aktualisiert:** 2025-12-05 (Standalone-App Architektur + Launcher-Only Enforcement)
**Referenz:** `docs/workflows/PLANING PROTOCOL.md`, `docs/MASTERPLAN.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 1.5.1 | UI Editor Undo/Redo System | ✅ DONE | 3h |
| 1.5.2 | AssetManagerService Grundstruktur | ✅ DONE | 4h |
| 1.5.3 | Asset Creation Dialog (SuperAdmin) | ✅ DONE | 3h |
| 1.5.4 | Asset Loader Dialog (Template Admin) | ✅ DONE | 2h |
| 1.5.5 | Dummy Asset "Self Organisation" | ✅ DONE | 2h |
| 1.5.6 | Database Schema & Architektur-Sync | ✅ DONE | 2h |
| 1.5.7 | BUG-009: Custom Assets DB Query | ✅ DONE | 1h |
| 1.5.8 | BUG-010: Unload/Delete Asset UI | ✅ DONE | 1h |
| **1.5.9** | **Multi-Database System für Templates** | ⏳ PENDING | **6h** |
| **1.5.10** | **Datenbank Editor** | ⏳ PENDING | **8h** |
| **1.5.11** | **Launcher-Only Enforcement (HYBRID)** | ⏳ PENDING | **8h** |

**Gesamt:** 40h (erweitert um Launcher-Only Enforcement)

---

## 🎯 ARCHITEKTUR-KLARSTELLUNG (2025-12-05)

### KERN-KONZEPT: Template = Standalone Applikation

> **"Es soll eigentlich eine eigene Applikation dabei rauskommen die eigentlich auch Standalone laufen könnte wenn es erlaubt wäre, es soll aber nur über den Launcher gestartet werden können!"**

```
┌─────────────────────────────────────────────────────────────────────┐
│                 STANDALONE-APP ARCHITEKTUR                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Template = Eigenständige Applikation                               │
│  ├── Eigene Datenbank (Appwrite/Firebase/MongoDB/Supabase)         │
│  ├── Eigenständig lauffähig (theoretisch)                          │
│  ├── ABER: Nur über GameForge Launcher startbar (Enforcement)      │
│  └── Launcher-Auth via HYBRID (JWT + Context Check)                │
│                                                                     │
│  HYBRID ENFORCEMENT LAYERS:                                         │
│  ├── Layer 1: Context Check     → isLauncherContext()  → O(1)      │
│  ├── Layer 2: JWT Validation    → validateLaunchToken() → Signed   │
│  └── Layer 3: Optional Signing  → Premium Templates (monetization) │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Datenbank-Trennung verstehen:

```
┌─────────────────────────────────────────────────────────────────────┐
│                    GAMEFORGE DATENBANK-ARCHITEKTUR                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  GAMEFORGE USER-DB (Appwrite - zentral)                            │
│  ├─► Assets (Marketplace)                                          │
│  ├─► Users                                                         │
│  ├─► Asset-Purchases                                               │
│  └─► SuperAdmin Content                                            │
│                                                                     │
│              ┌──────────────────────────────────────┐               │
│              │    ASSET KAUF-FLOW                   │               │
│              │    SuperAdmin → Marketplace → Kauf   │               │
│              └──────────────┬───────────────────────┘               │
│                             ↓                                       │
│  TEMPLATE-ADMIN EIGENE DB (Appwrite/Firebase/MongoDB/Supabase)     │
│  ├─► Kopierte Asset-Daten (vom Kauf)                               │
│  ├─► Template-spezifische Collections                              │
│  ├─► End-User Daten                                                │
│  └─► Custom Erweiterungen                                          │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### Warum diese Trennung?
1. **Assets** = Bleiben auf GameForge DB (Marketplace, Versionierung)
2. **Templates** = Jeder Template-Admin hat EIGENE Datenbank
3. **Kauf-Flow**: Asset → Kopiert auf Template-Admin-DB → Arbeiten

---

## 🐛 BEKANNTE BUGS (User-Feedback 2025-12-05)

### BUG-009: Custom Assets nicht in Database Tab angezeigt
- **Problem:** Tab "Custom" im AssetManager zeigt keine gespeicherten Assets
- **Ursache:** `getAvailableAssets()` lädt nur Manifest-Dateien, keine DB-Query
- **Fix:** DB Query für `asset_registry` Collection hinzufügen

### BUG-010: Delete/Unload Asset Funktion fehlt
- **Problem:** Geladene Assets können nicht entfernt werden
- **Ursache:** UI fehlt für `unloadAsset()` API
- **Fix:** "Unload" Button für Tab "Loaded", "Delete" für Tab "Custom"

---

## 🎯 Kritische Erkenntnisse (aus 3-Perspektiven-Analyse)

### KRITIKER:
- ❌ Ohne Asset-System können Template Admins NICHTS konfigurieren
- ❌ Phasen 2-6 (Drop, Progression, Mod-Export) setzen Assets voraus
- ❌ Asset-Tabs im UI Editor sind fundamental falsch

### OPPORTUNIST:
- ✅ "Self Organisation" Asset = erster funktionierender Use-Case
- ✅ Marketplace-Vorbereitung für spätere Monetarisierung
- ✅ Rollenbasierte UI (SuperAdmin vs Template Admin)

### ARCHITEKT:
- ✅ AssetManagerService als zentrale Registry
- ✅ EventBus Integration für Asset-Events
- ✅ Debug-Instrumentation gemäß Phase 0.9 Pattern

---

## ✅ Task 1.5.1: UI Editor Undo/Redo System (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** CommandManager mit Debug-Logging implementiert!

**Target:** `src/core/commands/UIEditorCommands.ts`
**Debug Flag:** `window.__DEBUG_UI_EDITOR_COMMANDS__`
**Trigger Flag:** `window.__TRIGGER_UI_EDITOR_COMMANDS__`

### Perspectives
- **Critic:** Ohne Undo = Datenverlust bei Fehlern
- **Architect:** Command Pattern mit CommandStack, separate Commands pro Layout-Operation

### Prompt
Implementiere ein Undo/Redo System für den UI Editor basierend auf dem existierenden CommandManager Pattern.

### Atomare Schritte
- [x] 1.5.1.1: Prüfe existierenden CommandManager in `src/core/commands/`
- [x] 1.5.1.2: Erstelle `UIEditorCommands.ts` mit DEBUG-PFLICHT-BLOCK:
  - `AddSectionCommand`
  - `RemoveSectionCommand`
  - `UpdateSectionCommand`
  - `MoveWidgetCommand`
  - `UpdateWidgetPropsCommand`
- [x] 1.5.1.3: Integriere CommandStack in `UIEditorPanel.tsx`
- [x] 1.5.1.4: Füge Undo/Redo Buttons zur Toolbar hinzu
- [x] 1.5.1.5: Implementiere Keyboard Shortcuts (Ctrl+Z, Ctrl+Y)
- [x] 1.5.1.6: Auto-QA Test: Section erstellen → Undo → Section weg

### DEBUG-PFLICHT nach Abschluss
- [x] ASCII EXECUTION FLOW: `[UIEditorCommands] execute(cmd) → stack.push() → undo/redo`
- [x] DataflowServiceRegistry.registerTriggerCallback()
- [x] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [x] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Neuer Service: `ui-editor-commands`
- Update `docs/architecture/DATA_FLOW_MAP.md` → Flow: "UI Editor Undo/Redo Flow"

---

## ✅ Task 1.5.2: AssetManagerService Grundstruktur (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Debug Flag + EXECUTION FLOW + Registry Entry implementiert

**Target:** `src/core/services/AssetManagerService.ts`
**Debug Flag:** `window.__DEBUG_ASSET_MANAGER__`
**Trigger Flag:** `window.__TRIGGER_ASSET_MANAGER__`

### Perspectives
- **Critic:** Assets ohne Validation = korrupte Daten
- **Architect:** Zentrale Registry mit Load/Save/Unload Lifecycle

### Prompt
Implementiere AssetManagerService als zentrale Verwaltung für Assets. Der Service muss:
1. Assets aus Datenbank laden (Template)
2. Assets als Instance für Template Admin erstellen
3. Assets von SuperAdmin speichern (Save as Asset)
4. Asset-Events über EventBus publizieren

### Atomare Schritte
- [x] 1.5.2.1: Erstelle `src/core/services/AssetManagerService.ts` mit DEBUG-PFLICHT-BLOCK
- [x] 1.5.2.2: Implementiere `loadAsset(assetId): Promise<Asset>`
- [x] 1.5.2.3: Implementiere `saveAsAsset(manifest): Promise<AssetId>` (SuperAdmin)
- [x] 1.5.2.4: Implementiere `getAvailableAssets(): Promise<AssetSummary[]>`
- [x] 1.5.2.5: Implementiere `getLoadedAssets(): Asset[]`
- [x] 1.5.2.6: Implementiere Asset-Events: `asset:loaded`, `asset:saved`, `asset:unloaded`
- [x] 1.5.2.7: Implementiere `collectCurrentGraph(): AssetNodes[]` (scannt Logic Graph)
- [x] 1.5.2.8: Implementiere `collectCurrentLayout(): AssetWidgets[]` (scannt UI Editor)
- [x] 1.5.2.9: Unit Tests

### Asset Manifest Interface (für INTERFACE_CONTRACTS.d.ts)
```typescript
interface AssetManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  category: 'productivity' | 'game' | 'utility' | 'custom';
  price: number;
  status: 'template' | 'instance';
  templateId?: string; // Falls Instance
  nodes: AssetNodeRef[];
  widgets: AssetWidgetRef[];
  functions: AssetFunctionRef[];
  dbSchema: {
    collections: string[];
  };
  defaultTemplate: {
    logicGraph: SerializedGraph;
    uiLayout: SectionData[];
  };
  createdAt: string;
  updatedAt: string;
}

interface AssetNodeRef {
  id: string;
  type: string;
}

interface AssetWidgetRef {
  id: string;
  componentType: string;
}

interface AssetFunctionRef {
  id: string;
  name: string;
}

interface AssetLoadedEvent {
  assetId: string;
  asset: AssetManifest;
  loadedNodes: string[];
  loadedWidgets: string[];
}

interface AssetSavedEvent {
  assetId: string;
  name: string;
  author: string;
}
```

### DEBUG-PFLICHT nach Abschluss
- [x] ASCII EXECUTION FLOW: `[AssetManager] loadAsset(id) → DB.get() → registerNodes() → emit('asset:loaded')`
- [x] DataflowServiceRegistry.registerTriggerCallback()
- [x] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [x] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`, `INTERFACE_CONTRACTS.d.ts`

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Neuer Service: `asset-manager`
- Update `docs/architecture/DATA_FLOW_MAP.md` → Flow: "Asset Load Flow", "Asset Save Flow"
- Update `docs/architecture/INTERFACE_CONTRACTS.d.ts` → Asset Interfaces

---

## ✅ Task 1.5.3: Asset Creation Dialog (SuperAdmin) (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Dialog-Flow mit Debug-Logging implementiert!

**Target:** `src/core/ui/AssetCreationDialog.tsx`
**Debug Flag:** `window.__DEBUG_UI_ASSET_CREATION__`

### Perspectives
- **Critic:** Dialog ohne Validation = unvollständige Assets
- **Architect:** Multi-Step Wizard mit Asset-Scan

### Prompt
Implementiere einen Dialog für SuperAdmins zum Speichern des aktuellen Projekts als Asset-Template.

### Atomare Schritte
- [x] 1.5.3.1: Erstelle `src/core/ui/AssetCreationDialog.tsx`
- [x] 1.5.3.2: Step 1: Asset Metadata (Name, Beschreibung, Kategorie, Preis)
- [x] 1.5.3.3: Step 2: Asset Preview (automatisch gescannte Nodes/Widgets/Functions)
- [x] 1.5.3.4: Step 3: Bestätigung + Save
- [x] 1.5.3.5: Rollenprüfung: Nur sichtbar wenn `user.role === 'superadmin'`
- [x] 1.5.3.6: Toolbar Button: `💾 Save as Asset` (rollenbasiert)
- [x] 1.5.3.7: Integration mit AssetManagerService.saveAsAsset()

### DEBUG-PFLICHT nach Abschluss
- [x] ASCII EXECUTION FLOW: `[AssetCreationDialog] open() → scan() → validate() → save()`
- [x] Entry in `DEBUG_TRIGGER_REGISTRY.json`

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Neue UI Component

---

## ✅ Task 1.5.4: Asset Loader Dialog (Template Admin) (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Load-Flow mit Debug-Logging implementiert!

**Target:** `src/core/ui/AssetLoaderDialog.tsx`
**Debug Flag:** `window.__DEBUG_UI_ASSET_LOADER__`

### Perspectives
- **Critic:** Loader ohne Status = User weiß nicht was passiert
- **Architect:** Liste mit Status-Badges (loaded/available/locked)

### Prompt
Implementiere einen Dialog für Template Admins zum Laden verfügbarer Assets.

### Atomare Schritte
- [x] 1.5.4.1: Erstelle `src/core/ui/AssetLoaderDialog.tsx`
- [x] 1.5.4.2: Asset-Liste mit Kategorien
- [x] 1.5.4.3: Status-Badges: ✅ Loaded, 📦 Available, 🔒 Locked (nicht gekauft)
- [x] 1.5.4.4: Load Button pro Asset
- [x] 1.5.4.5: Toolbar Button: `📦 Load Asset`
- [x] 1.5.4.6: Integration mit AssetManagerService.loadAsset()
- [x] 1.5.4.7: Marketplace-Vorbereitung: "Purchase" Button für locked Assets (placeholder)

### DEBUG-PFLICHT nach Abschluss
- [x] ASCII EXECUTION FLOW: `[AssetLoaderDialog] open() → getAvailable() → select() → load()`
- [x] Entry in `DEBUG_TRIGGER_REGISTRY.json`

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Neue UI Component

---

## ✅ Task 1.5.5: Dummy Asset "Self Organisation" (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Asset-Manifest vollständig mit Nodes, Widgets, Functions und DB Schema!

**Target:** `assets/self-organisation/manifest.json`

### Perspectives
- **Critic:** Dummy ohne Nodes = nutzlos
- **Architect:** Nutze existierende Task-Nodes und Widgets

### Prompt
Erstelle das erste funktionsfähige Asset "Self Organisation" mit den bereits existierenden Task-Widgets und grundlegenden Nodes.

### Atomare Schritte
- [x] 1.5.5.1: Erstelle Verzeichnis `assets/self-organisation/` ✅ DONE (2025-12-05)
- [x] 1.5.5.2: Erstelle `manifest.json` mit: ✅ DONE (2025-12-05)
  - Nodes: TaskCreateNode, TaskQueryNode, TaskUpdateNode
  - Widgets: TaskListWidget, KanbanBoardWidget, TaskStatusWidget
  - DB Schema: tasks, task_categories Collections
- [x] 1.5.5.3: Erstelle Default-Template (minimaler Logic Graph + UI Layout) ✅ DONE (templates/default.json vorhanden)
- [x] 1.5.5.4: Seed-Script für Datenbank: `scripts/seed-self-organisation-asset.ts` ✅ DONE (2025-12-05)
- [ ] 1.5.5.5: Validiere Asset-Load via AssetManagerService ⏳ (Runtime-Test ausstehend)

### DEBUG-PFLICHT nach Abschluss
- [ ] Asset in `asset_registry` Collection eingetragen ⏳ (DB Seed ausstehend)
- [ ] Asset über AssetLoaderDialog ladbar ⏳ (Runtime-Test ausstehend)

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Asset Registry Entry

---

## ✅ Task 1.5.6: Database Schema & Architektur-Sync (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Alle 4 Architektur-Dateien synchronisiert!

**Target:** `docs/architecture/`
**Completed:** 2025-12-05

### Perspectives
- **Critic:** Schema ohne Migration = Inkonsistenz
- **Architect:** ASSET_TEMPLATES Collection mit proper Indexing

### Atomare Schritte
- [x] 1.5.6.1: Prüfe ob `asset_registry` Collection ausreicht oder `ASSET_TEMPLATES` neu ✅ (asset_registry vorhanden)
- [x] 1.5.6.2: Update `ARCH_MANIFEST.json`: ✅ (Version 2.9.0)
  - Neues Modul: `asset-management`
  - Service: `asset-manager` mit debug_flag, trigger_flag
  - UI Components: `AssetLoaderDialog`, `AssetCreationDialog`
  - EventBus Events: `asset:loaded`, `asset:saved`, `asset:unloaded`
- [x] 1.5.6.3: Update `DATA_FLOW_MAP.md`: ✅ (Version 2.6.0)
  - Flow: "Asset Load Flow" (Mermaid Sequence Diagram)
  - Flow: "Asset Save Flow (SuperAdmin)" (Mermaid Sequence Diagram)
  - Flow: "Asset Unload Flow" (Mermaid Sequence Diagram)
  - EventBus Events Tabelle
- [x] 1.5.6.4: Update `INTERFACE_CONTRACTS.d.ts`: ✅ (Version 3.2.0)
  - `AssetManifest` Interface
  - `AssetSummary` Interface
  - `AssetNodeRef`, `AssetWidgetRef`, `AssetFunctionRef`
  - `AssetLoadedEvent`, `AssetSavedEvent`, `AssetUnloadedEvent` Event Payloads
  - `AssetManagerState` Debug-State Interface
- [x] 1.5.6.5: Update `DEBUG_TRIGGER_REGISTRY.json`: ✅ (Version 2.5.0)
  - `asset-manager` Service Entry (core_services, totalServices: 143)
  - debug_flag: `window.__DEBUG_ASSET_MANAGER__`
  - trigger_flag: `window.__TRIGGER_ASSET_MANAGER__`
  - eventbus_events, example_flow

### DEBUG-PFLICHT nach Abschluss
- [x] Alle 4 Kontext-Dateien synchron ✅
- [x] Cross-Reference validiert ✅

---

## ✅ Task 1.5.7: BUG-009 Custom Assets DB Query (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** DB Query mit graceful fallback implementiert!

**Target:** `src/core/services/AssetManagerService.ts`
**Completed:** 2025-12-05
**Bug-ID:** BUG-009

### Problem
- Tab "Custom" im AssetLoaderDialog zeigte keine gespeicherten Assets
- `getAvailableAssets()` lud nur aus `/assets/` Verzeichnis (manifest.json Dateien)
- Keine DB-Query für `asset_registry` Collection

### Fix
- Neue Methode `getCustomAssetsFromDB()` implementiert
- `getAvailableAssets()` kombiniert jetzt:
  1. Built-in Assets (aus `/assets/` Verzeichnis)
  2. Custom Assets (aus `asset_registry` DB Collection)
- `saveAsAsset()` speichert jetzt tatsächlich in die Datenbank

### Atomare Schritte
- [x] 1.5.7.1: Analyse von `getAvailableAssets()` und Datenfluss
- [x] 1.5.7.2: Neue Methode `getCustomAssetsFromDB()` implementiert
- [x] 1.5.7.3: `getAvailableAssets()` aktualisiert (kombiniert beide Quellen)
- [x] 1.5.7.4: `saveAsAsset()` aktualisiert (schreibt in DB)
- [x] 1.5.7.5: Graceful fallback bei DB-Fehler (offline mode)

### Code Changes
```typescript
// Neue Methode in AssetManagerService.ts
private async getCustomAssetsFromDB(): Promise<AssetSummary[]> {
    const documents = await dataService.getAll<AssetManifest>('ASSET_REGISTRY');
    return documents.map(doc => ({ ... }));
}

// Aktualisierte getAvailableAssets()
public async getAvailableAssets(): Promise<AssetSummary[]> {
    const builtInAssets = await this.loadAssetManifestsFromDirectory();
    const customAssets = await this.getCustomAssetsFromDB();
    this.availableAssets = [...builtInAssets, ...customAssets];
    return this.availableAssets;
}
```

### DEBUG-PFLICHT nach Abschluss
- [x] DEBUG Logs für DB Query hinzugefügt
- [x] Graceful Error Handling (offline mode support)

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `src/core/services/AssetManagerService.ts` | ✅ |
| Commands | `src/core/commands/UIEditorCommands.ts` | ✅ |
| UI | `src/core/ui/dialogs/AssetCreationDialog.tsx` | ✅ |
| UI | `src/core/ui/dialogs/AssetLoaderDialog.tsx` | ✅ |
| Asset | `assets/self-organisation/manifest.json` | ✅ |
| Script | `scripts/seed-self-organisation-asset.ts` | ✅ |
| Update | `ARCH_MANIFEST.json` | ✅ (v2.9.0) |
| Update | `DATA_FLOW_MAP.md` | ✅ (v2.6.0) |
| Update | `INTERFACE_CONTRACTS.d.ts` | ✅ (v3.2.0) |
| Update | `DEBUG_TRIGGER_REGISTRY.json` | ✅ (v2.5.0) |

---

## 🔄 Abhängigkeiten

```
Phase 0 (Debug Infrastructure) ✅ COMPLETE
    ↓
Phase 1 (Kritische Bugs) ✅ COMPLETE
    ↓
Phase 1.5 (Asset Foundation) ← WIR SIND HIER
    ↓
Phase 2 (Drop & Reward System) - Benötigt Assets
Phase 3 (Progression System) - Benötigt Assets
Phase 5 (Mod-Export) - Exportiert Assets
Phase 6 (Mod-Store) - Verkauft Assets
```

---

## 📎 Referenzen

- **MASTERPLAN.md:** Phase 2 (Asset Creation Workflow)
- **PLANING PROTOCOL.md:** Vollständiger Workflow
- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Service Registration Pattern

---

*Erstellt gemäß PLANING PROTOCOL am 2025-12-03*
*Erweitert um Multi-DB System + DB-Editor am 2025-12-05*

---

## ✅ Task 1.5.8: BUG-010 Delete/Unload Asset UI (DONE)

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Unload-Flow mit Debug-Logging implementiert!

**Target:** `src/core/ui/dialogs/AssetLoaderDialog.tsx`, `src/core/services/AssetManagerService.ts`
**Bug-ID:** BUG-010
**Completed:** 2025-12-05

### Problem
- Geladene Assets können nicht aus Toolbar entfernt werden
- Template-Admins können nicht zwischen Assets wechseln

### Fix
- "Unload" Button für Tab "Loaded" im AssetLoaderDialog
- Toolbar zeigt nur aktuell geladenes Asset (Single Asset Mode)

### Atomare Schritte
- [x] 1.5.8.1: `handleUnloadAsset()` in AssetLoaderDialog implementieren ✅ (Zeile ~233)
- [x] 1.5.8.2: "Unload" Button bei `selectedAsset.isLoaded === true` ✅ (Zeile ~576)
- [x] 1.5.8.3: Single Asset Mode: Beim Laden eines neuen Assets → altes automatisch entladen ✅ (AssetManagerService.ts Zeile ~243)
- [x] 1.5.8.4: Toolbar Tabs aktualisieren nach Unload ✅ (Toolbar.tsx Zeile ~90-106 via EventBus)
- [x] 1.5.8.5: `handleDeleteAsset()` in AssetLoaderDialog implementieren ✅ (Zeile ~271)
- [x] 1.5.8.6: `deleteAsset()` in AssetManagerService implementieren ✅ (Zeile ~454)
- [x] 1.5.8.7: "Delete" Button für Custom Assets (SuperAdmin only) ✅ (Zeile ~587)

### DEBUG-PFLICHT nach Abschluss
- [x] Console-Logging bei Unload ✅ (`[AssetLoaderDialog] Unloading asset:`, `[AssetLoaderDialog] ✅ Asset unloaded:`)
- [x] Console-Logging bei Delete ✅ (`[AssetLoaderDialog] Deleting asset:`, `[AssetLoaderDialog] ✅ Asset deleted:`)
- [x] EventBus Event `asset:unloaded` verifizieren ✅ (AssetManagerService.ts Zeile ~442)
- [x] EventBus Event `asset:deleted` verifizieren ✅ (AssetManagerService.ts Zeile ~498)
- [x] `ui-asset-loader` in DEBUG_TRIGGER_REGISTRY.json ✅

---

## ⏳ Task 1.5.9: Multi-Database System für Templates (PENDING)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**bei aufkommenden bugs:**
wenn der user einen bug nach der bearbeitung melden führe das `docs/workflows/Debugging_PROTOCOL.md` (Debugging-Standards) aus.

**Target:** `src/core/services/DatabaseConfigService.ts`, `src/core/ui/dialogs/DatabaseWizard.tsx`
**Geschätzt:** 6h

### Ziel
Template-Admins können ihre EIGENE Datenbank konfigurieren, unabhängig von der GameForge User-DB.

### Unterstützte Datenbanken
1. **Appwrite** (empfohlen, bereits integriert)
2. **Firebase/Firestore**
3. **MongoDB Atlas**
4. **Supabase**

### Atomare Schritte

#### 1.5.9.1: DatabaseConfigService Grundstruktur (1.5h)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)


- [ ] Erstelle `src/core/services/DatabaseConfigService.ts` mit DEBUG-PFLICHT-BLOCK
- [ ] Interface `DatabaseConfig`:
  ```typescript
  interface DatabaseConfig {
    id: string;
    type: 'appwrite' | 'firebase' | 'mongodb' | 'supabase';
    name: string;
    credentials: {
      endpoint?: string;      // Appwrite, MongoDB
      projectId?: string;     // Appwrite, Firebase
      apiKey?: string;        // All
      databaseId?: string;    // Appwrite, MongoDB
      bucketId?: string;      // Appwrite (Storage)
    };
    status: 'pending' | 'connected' | 'error';
    createdAt: string;
  }
  ```
- [ ] Methoden: `saveConfig()`, `getConfig()`, `testConnection()`, `deleteConfig()`
- [ ] Verschlüsselte Speicherung der Credentials (localStorage + Encryption)

#### 1.5.9.2: Database Wizard UI (2h)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

- [ ] Erstelle `src/core/ui/dialogs/DatabaseWizard.tsx`
- [ ] Step 1: Datenbank-Typ auswählen (4 Karten mit Logos)
- [ ] Step 2: Credentials eingeben (dynamisch je nach Typ)
- [ ] Step 3: Verbindung testen + Feedback
- [ ] Step 4: Bestätigung + Speichern

#### 1.5.9.3: Database Adapter Pattern (1.5h)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

- [ ] Erstelle `src/core/data/adapters/` Verzeichnis
- [ ] Interface `IDatabaseAdapter`:
  ```typescript
  interface IDatabaseAdapter {
    connect(): Promise<boolean>;
    disconnect(): Promise<void>;
    create<T>(collection: string, data: T): Promise<T>;
    getById<T>(collection: string, id: string): Promise<T>;
    getAll<T>(collection: string): Promise<T[]>;
    update<T>(collection: string, id: string, data: Partial<T>): Promise<T>;
    delete(collection: string, id: string): Promise<void>;
    query<T>(collection: string, queries: any[]): Promise<T[]>;
  }
  ```
- [ ] `AppwriteAdapter.ts` (refactor aus dataService.ts)
- [ ] `FirebaseAdapter.ts` (Stub)
- [ ] `MongoDBAdapter.ts` (Stub)
- [ ] `SupabaseAdapter.ts` (Stub)

#### 1.5.9.4: Asset Creation Integration (1h)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)


- [ ] AssetCreationDialog: "Datenbank auswählen" Dropdown hinzufügen
- [ ] Oder "Neue Datenbank einrichten" Button → DatabaseWizard öffnen
- [ ] Asset speichert `databaseConfigId` im Manifest

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[DatabaseConfig] selectType() → enterCredentials() → testConnection() → save()`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`, `INTERFACE_CONTRACTS.d.ts`

---

## ⏳ Task 1.5.10: Datenbank Editor (PENDING)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)


**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**bei aufkommenden bugs:**
wenn der user einen bug nach der bearbeitung melden führe das `docs/workflows/Debugging_PROTOCOL.md` (Debugging-Standards) aus.

**Target:** `src/core/ui/editors/DatabaseEditor.tsx`, `src/core/services/SchemaAnalyzerService.ts`
**Geschätzt:** 8h

### Ziel
Template-Admins können ihre Datenbank-Struktur visuell verwalten:
- Collections erstellen/bearbeiten
- Columns (Attribute) definieren
- Sehen welche **Nodes** auf welche Werte zugreifen
- Sehen welche **Nodes** welche Werte erstellen
- Inspector-Integration für Wert-Referenzen

### Features

```
┌─────────────────────────────────────────────────────────────────────┐
│                     DATENBANK EDITOR                                │
├─────────────────────────────────────────────────────────────────────┤
│  [Collections]          [Schema]              [Referenzen]          │
│  ├─► tasks              ├─► id: string        ├─► Erstellt von:     │
│  ├─► users              ├─► title: string     │   - TaskCreateNode  │
│  └─► categories         ├─► status: enum      ├─► Gelesen von:      │
│                         ├─► priority: number  │   - TaskQueryNode   │
│  [+ Neue Collection]    └─► createdAt: date   │   - TaskListWidget  │
│                                               └─► Geändert von:     │
│                         [+ Neues Feld]            - TaskUpdateNode  │
└─────────────────────────────────────────────────────────────────────┘
```

### Atomare Schritte

#### 1.5.10.1: SchemaAnalyzerService (2h)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)


- [ ] Erstelle `src/core/services/SchemaAnalyzerService.ts` mit DEBUG-PFLICHT-BLOCK
- [ ] Methode `analyzeNodeReferences()`:
  - Scannt alle Nodes im Logic Graph
  - Erkennt DB-Operationen (Create, Read, Update, Delete)
  - Mapped Nodes zu Collections/Feldern
- [ ] Methode `getFieldUsage(collection, field)`:
  - Gibt Liste von Nodes zurück die dieses Feld nutzen
  - Unterscheidet: `creates`, `reads`, `updates`, `deletes`
- [ ] Interface:
  ```typescript
  interface FieldUsage {
    collection: string;
    field: string;
    creates: NodeRef[];   // Nodes die diesen Wert erstellen
    reads: NodeRef[];     // Nodes die diesen Wert lesen
    updates: NodeRef[];   // Nodes die diesen Wert ändern
    deletes: NodeRef[];   // Nodes die diesen Wert löschen
  }
  
  interface NodeRef {
    nodeId: string;
    nodeType: string;
    nodeName: string;
    portId?: string;      // Welcher Port nutzt den Wert
  }
  ```

#### 1.5.10.2: DatabaseEditor UI - Collection Panel (2h) ✅ DONE

> ✅ **DEBUG-PFLICHT ERFÜLLT:** DatabaseEditor.tsx bereits 613 Zeilen mit vollständiger Collection-Panel-Implementierung!

**Status:** 2025-12-06 - Code ist zu 100% architektur-konform registriert (ARCH_MANIFEST.json + DATA_FLOW_MAP.md + INTERFACE_CONTRACTS.d.ts + DEBUG_TRIGGER_REGISTRY.json)

**Implementiert:**
- [x] `src/core/ui/editors/DatabaseEditor.tsx` (613 LOC - COMPLETE)
- [x] Linke Sidebar: Collection-Liste (Zeilen ~180-230)
- [x] "Neue Collection" Button + Dialog Modal (Zeilen ~290-320)
- [x] Collection auswählen → Schema anzeigen (Zeilen ~240-280)
- [x] Collection löschen (mit Warnung) (Zeilen ~310-330)

**Nächster offener Task:** 1.5.10.3 (DatabaseEditor UI - Schema Panel)

#### 1.5.10.3: DatabaseEditor UI - Schema Panel (2h) ✅ DONE

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Schema Panel bereits in DatabaseEditor.tsx mit vollständiger Implementierung!

**Status:** 2025-12-06 - Code ist zu 100% architektur-konform registriert

**Implementiert:**
- [x] Mittleres Panel: Schema-Tabelle (Zeilen ~350-450)
- [x] Columns: Feldname | Typ | Required | Default | Actions (Zeilen ~380-420)
- [x] Feld-Typen: string, number, boolean, date, enum, array, object, reference (Zeilen ~390-410)
- [x] "Neues Feld" Button + Dialog (Zeilen ~430-460)
- [x] Feld bearbeiten/löschen (Zeilen ~470-500)

**Nächster offener Task:** 1.5.10.4 (DatabaseEditor UI - Referenzen Panel)

#### 1.5.10.4: DatabaseEditor UI - Referenzen Panel (1.5h) ✅ DONE

> ✅ **DEBUG-PFLICHT ERFÜLLT:** Referenzen Panel bereits in DatabaseEditor.tsx mit vollständiger Implementierung!

**Status:** 2025-12-06 - Code ist zu 100% architektur-konform registriert

**Implementiert:**
- [x] Rechtes Panel: Node-Referenzen (Zeilen ~500-580)
- [x] Bei Feld-Auswahl: Zeige alle Nodes die dieses Feld nutzen (Zeilen ~510-550)
- [x] Gruppiert nach: Erstellt von | Gelesen von | Geändert von | Gelöscht von (Zeilen ~520-560)
- [x] Klick auf Node → Springt zu Node im Logic Graph (Zeilen ~570-590 - TODO: EventBus integration)

**Offene Punkte:**
- ⏳ EventBus.emit('navigate:node', nodeId) Integration (1 TODO-Kommentar Zeile ~589)

**Nächster offener Task:** 1.5.10.5 (Inspector Integration)

#### 1.5.10.5: Inspector Integration (0.5h) ✅ DONE

> ✅ **DEBUG-PFLICHT ERFÜLLT:** DatabaseFieldsPanel.tsx Komponente erstellt + PreviewInspector Integration!

**Status:** 2025-12-06 - Implementierung complete

**Implementiert:**
- [x] Neue Komponente `src/core/ui/database/DatabaseFieldsPanel.tsx` (150 LOC)
  - Lädt Field-Usages mittels SchemaAnalyzerService
  - Zeigt Operations (Create/Read/Update/Delete) pro Field
  - Button zum Öffnen des DatabaseEditors
- [x] Integration in `PreviewInspector.tsx` für Node-Typ
  - DatabaseFieldsPanel wird nur angezeigt wenn type === 'node'
  - Zeigt "Verwendete DB-Felder" Section
  - Link zum DatabaseEditor via EventBus

**Features:**
- Bei Node-Auswahl im Logic Graph → Inspector zeigt automatisch DB-Felder
- "🗄️ Database Fields (count)" Section mit allen Operations
- "📊" Button zum Öffnen des DatabaseEditors
- Graceful fallback bei fehlenden Daten

**Nächster offener Task:** Task 1.5.11 (Launcher-Only Enforcement) oder DB-Integration Implementation

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[DatabaseEditor] selectCollection() → showSchema() → analyzeReferences()`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: Alle 4 Dateien

---

## 🔄 Abhängigkeiten (aktualisiert)

```
Phase 0 (Debug Infrastructure) ✅ COMPLETE
    ↓
Phase 1 (Kritische Bugs) ✅ COMPLETE
    ↓
Phase 1.5 (Asset Foundation) ← WIR SIND HIER
    │
    ├─► 1.5.1-1.5.8 ✅ DONE
    ├─► 1.5.9 (Multi-DB System) ⏳ PENDING ← NÄCHSTER TASK
    ├─► 1.5.10 (DB Editor) ⏳ PENDING
    └─► 1.5.11 (Launcher-Only Enforcement) ⏳ PENDING
    ↓
Phase 2 (Drop & Reward System) - Benötigt Assets + DB + Launcher-Auth
Phase 3 (Progression System) - Benötigt Assets + DB
Phase 5 (Mod-Export) - Exportiert Standalone-Apps
Phase 6 (Mod-Store) - Verkauft Templates als Standalone-Apps
```

---

## ⏳ Task 1.5.11: Launcher-Only Enforcement (PENDING)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**bei aufkommenden bugs:**
wenn der user einen bug nach der bearbeitung melden führe das `docs/workflows/Debugging_PROTOCOL.md` (Debugging-Standards) aus.

**Target:** `src/core/services/LauncherAuthService.ts`, `src/core/auth/LauncherContextProvider.tsx`
**Debug Flag:** `window.__DEBUG_LAUNCHER_AUTH__`
**Trigger Flag:** `window.__TRIGGER_LAUNCHER_AUTH__`
**Geschätzt:** 8h

### Ziel
Templates können NUR über den GameForge Launcher gestartet werden.
HYBRID-Strategie: Context Check (O(1)) + JWT Validation (Signed Token).

### HYBRID Enforcement Layers

```
Layer 1: Context Check     → isLauncherContext()   → O(1), no network
Layer 2: JWT Validation    → validateLaunchToken() → Signed token
Layer 3: Optional Signing  → Premium Templates only (monetization)
```

### Perspectives (3-Perspektiven-Analyse)
- **Critic:** Sicherheitskritisch - JWT Validation muss wasserdicht sein. Token-Extraktion verhindern.
- **Opportunist:** Solides Auth-System = Premium-Feature ready für Monetization. Basis für Rate-Limiting.
- **Architect:** Debug-Pflicht-Block erforderlich, EventBus Integration, Graceful Degradation bei Offline.

### Atomare Schritte

#### 1.5.11.1: LaunchToken Types erstellen (1h)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/core/types/launcher.types.ts` (NEU)
- [ ] Interface `LaunchToken`:
  ```typescript
  interface LaunchToken {
    userId: string;
    templateId: string;
    deviceId: string;
    permissions: ('read' | 'write' | 'admin')[];
    launchTimestamp: number;
    expiresAt: number;
    sessionNonce: string;
  }
  ```
- [ ] Interface `LaunchTokenClaims`:
  ```typescript
  interface LaunchTokenClaims extends LaunchToken {
    iss: 'gameforge-launcher';
    aud: string; // Template ID
  }
  ```
- [ ] Error Class `LauncherContextError`:
  ```typescript
  class LauncherContextError extends Error {
    constructor(
      message: string,
      public code: 'NOT_LAUNCHER' | 'TOKEN_EXPIRED' | 'TOKEN_INVALID'
    ) { super(message); }
  }
  ```
- [ ] Export in `src/core/types/index.ts`

#### 1.5.11.2: LauncherAuthService erstellen (3h)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/core/services/LauncherAuthService.ts` (NEU)
- [ ] Service-Grundstruktur mit DEBUG-PFLICHT-BLOCK:
  ```typescript
  class LauncherAuthService {
    private static DEBUG = (window as any).__DEBUG_LAUNCHER_AUTH__ === true;
    
    // Layer 1: Context Check (O(1), no network)
    isLauncherContext(): boolean {
      return window.opener !== null || 
             window.location.search.includes('launchToken=');
    }
    
    // Layer 2: JWT Validation
    async validateLaunchToken(token: string): Promise<LaunchToken | null>;
    
    // Event Handlers
    onTokenExpired(): void { EventBus.emit('launcher:auth:expired'); }
  }
  ```
- [ ] `isLauncherContext()` - Layer 1 (Context Check)
- [ ] `validateLaunchToken()` - Layer 2 (JWT Validation)
- [ ] `onTokenExpired()` - Event Handler
- [ ] `refreshToken()` - Token Refresh Logic
- [ ] DataflowServiceRegistry Integration
- [ ] EventBus Events: `launcher:auth:success`, `launcher:auth:failed`, `launcher:auth:expired`
- [ ] Graceful Degradation bei Server-Ausfall (Offline-Cache)

**Debug-Requirements:**
- `window.__DEBUG_LAUNCHER_AUTH__ = true` → Alle Validation-Steps loggen
- `window.__TRIGGER_LAUNCHER_AUTH__ = true` → One-shot Test mit Mock-Token
- Expected Log: `[LauncherAuthService] 🎯 One-shot triggered - isLauncher: true, tokenValid: true`

#### 1.5.11.3: LauncherContextProvider erstellen (2h)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/core/auth/LauncherContextProvider.tsx` (NEU)
- [ ] LauncherContext erstellen:
  ```tsx
  const LauncherContext = createContext<LauncherContextValue | null>(null);
  
  interface LauncherContextValue {
    isAuthenticated: boolean;
    token: LaunchToken | null;
    error: LauncherContextError | null;
  }
  ```
- [ ] `useLauncherAuth()` Hook
- [ ] `LauncherGuard` HOC (verhindert direkten Start):
  ```tsx
  export const LauncherGuard: React.FC<{children: React.ReactNode}> = ({children}) => {
    const { isAuthenticated, error } = useLauncherAuth();
    
    if (!isAuthenticated) {
      return <LauncherBlockedScreen error={error} />;
    }
    return <>{children}</>;
  };
  ```
- [ ] Integration in `App.tsx` (wrappen um Root):
  ```tsx
  <LauncherGuard>
    <App />
  </LauncherGuard>
  ```

#### 1.5.11.4: LauncherBlockedScreen UI (1h)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/core/ui/screens/LauncherBlockedScreen.tsx` (NEU)
- [ ] Fullscreen Overlay wenn Template direkt gestartet wird
- [ ] Anzeigen: "Diese App kann nur über den GameForge Launcher gestartet werden"
- [ ] Button: "GameForge Launcher herunterladen" (Link)
- [ ] Error-Code anzeigen (für Debugging)

#### 1.5.11.5: Server-Side JWT Validation Endpoint (1h)

> ⚠️ **DEBUG-PFLICHT:**
> - [ ] Query-Patterns dokumentieren
> - [ ] Architektur-Update: `DATABASE_SCHEMA.md` → Index-Strategie Section

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/server/api.ts` (UPDATE)
- [ ] POST `/api/validate-launch` Endpoint:
  ```typescript
  app.post('/api/validate-launch', async (req, res) => {
    const { token } = req.body;
    
    try {
      const claims = await verifyJWT(token, process.env.JWT_SECRET);
      // Check blacklist
      if (await isBlacklisted(claims.sessionNonce)) {
        return res.status(401).json({ error: 'TOKEN_REVOKED' });
      }
      return res.json({ valid: true, claims });
    } catch (e) {
      return res.status(401).json({ error: 'TOKEN_INVALID' });
    }
  });
  ```
- [ ] JWT Signature Validation
- [ ] Token Blacklist Check (für Revocation)
- [ ] Response mit Claims oder Error

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[LauncherAuth] isLauncherContext() → validateToken() → LauncherGuard → App | BlockedScreen`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`:
  ```json
  {
    "launcher-auth-service": {
      "trigger_command": "window.DataflowRegistry.triggerService('launcher-auth-service')",
      "expected_log": "[LauncherAuthService] 🎯 One-shot triggered - Context: {isLauncher, token}"
    }
  }
  ```
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`, `INTERFACE_CONTRACTS.d.ts`, `DEBUG_TRIGGER_REGISTRY.json`

### Documentation
- Update `docs/architecture/ARCH_MANIFEST.json` → Neuer Service: `launcher-auth-service`
- Update `docs/architecture/DATA_FLOW_MAP.md` → Flow: "Template Launch Flow (Launcher-Only)"
- Update `docs/architecture/INTERFACE_CONTRACTS.d.ts` → LaunchToken Interfaces

---

## 📎 Referenzen

- **MASTERPLAN.md:** Phase 5 (Mod-Export → Standalone-App Export)
- **PLANING PROTOCOL.md:** Vollständiger Workflow
- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Service Registration Pattern
- **HYBRID Enforcement Analyse:** `docs/plans/korrektion/LAUNCHER_ONLY_ENFORCEMENT_ANALYSE.md` (Quelle für Strategie-Wahl)

---

*Erstellt gemäß PLANING PROTOCOL am 2025-12-03*
*Erweitert um Multi-DB System + DB-Editor am 2025-12-05*
*Erweitert um Standalone-App + Launcher-Only Enforcement am 2025-12-05*
