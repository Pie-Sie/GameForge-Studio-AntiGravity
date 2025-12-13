# GameForge Studio - Konsolidierte TODO (Import-Ready Architecture)

**Projekt:** GameForge Studio  
**Version:** 2.4.0  
**Status:** 🚨 KRITISCHE ARCHITEKTUR-ÄNDERUNG - 2-Ebenen Logic Graph System  
**Letzte Aktualisierung:** 2025-11-23  
**Architekt:** Software Architect mit 20+ Jahren Pre-Release Entwicklung  

---

## 🔥 KRITISCH: 2-EBENEN LOGIC GRAPH ARCHITEKTUR (PRIORITÄT 1)

**Status:** ✅ COMPLETED - Architektur implementiert, Phase 5 abgeschlossen  
**Aufwand:** ~12-16 Stunden (Microservice-basierte Architektur)  
**Breaking Changes:** JA - Fundamentale Änderung der Datenstruktur  
**Start:** 2025-11-23  
**Ende:** 2025-11-27  

### 🎯 ZIEL: Persistente Layer-Bibliothek + Non-Persistent Canvas Session

**EBENE 1: LayersPanel (PERSISTENT)**
- ✅ Speicher: LocalStorage (`layerLibrary_{projectId}`)
- ✅ Überlebt F5/Reload
- ✅ Zeigt ALLE Nodes/Groups (auch nicht im Canvas)
- ✅ Drag & Drop → Lädt in Canvas
- ✅ RMB Context Menu → "Add to Canvas"
- ✅ Selektieren → Inspector zeigt Properties

**EBENE 2: Canvas (NON-PERSISTENT)**
- ✅ Speicher: Runtime (Graph in Memory)
- ✅ Verliert Daten bei F5
- ✅ Zeigt nur aktiv geladene Nodes/Groups
- ✅ X-Button → Entfernt aus Canvas (bleibt in LayersPanel)
- ✅ Clear Canvas → Leert Canvas (LayersPanel unverändert)
- ✅ Selektieren → Inspector zeigt Properties

---

### 📦 PHASE LG-ARCH-1: LayerLibraryService (Microservice) - 3h

**Zweck:** Verwaltet persistente Node/Group-Definitionen (Single Source of Truth für Layer)

**Service-Verantwortlichkeiten:**
- ✅ CRUD für Layer Items (Nodes + Groups)
- ✅ LocalStorage Persistenz (`layerLibrary_{projectId}`)
- ✅ JSON Schema Validation
- ✅ EventBus Integration (`layer:item-added`, `layer:item-removed`, `layer:item-updated`)
- ❌ KEINE Canvas-Logik (Separation of Concerns)

**Files zu erstellen:**
```
src/core/services/logicgraph/
├── LayerLibraryService.ts       // Singleton Service (200-250 lines)
├── types/
│   └── LayerLibrary.types.ts    // TypeScript Interfaces
└── validation/
    └── LayerItemValidator.ts     // JSON Schema Validator (100 lines)
```

**TypeScript Interfaces:**
```typescript
interface LayerItem {
  id: string;
  type: 'node' | 'group';
  name: string;
  createdAt: number;
  metadata: {
    nodeType?: string;        // Für Nodes
    properties?: Record<string, any>;
    groupData?: {             // Für Groups
      nodeIds: string[];
      width: number;
      height: number;
    };
  };
  canvasStatus: 'loaded' | 'unloaded'; // Aktueller Canvas-Status
}

interface LayerLibrary {
  projectId: string;
  version: string;
  items: LayerItem[];
  lastModified: number;
}
```

**API Design:**
```typescript
class LayerLibraryService {
  // CRUD Operations
  addItem(item: Omit<LayerItem, 'id' | 'createdAt'>): LayerItem;
  removeItem(itemId: string): boolean;
  updateItem(itemId: string, updates: Partial<LayerItem>): LayerItem;
  getItem(itemId: string): LayerItem | null;
  getAllItems(): LayerItem[];
  
  // Filtering
  getNodeItems(): LayerItem[];
  getGroupItems(): LayerItem[];
  getLoadedItems(): LayerItem[];
  getUnloadedItems(): LayerItem[];
  
  // Canvas Status Management
  markAsLoaded(itemId: string): void;
  markAsUnloaded(itemId: string): void;
  
  // Persistence
  save(): Promise<void>;
  load(): Promise<LayerLibrary>;
  clear(): void;
  
  // EventBus
  private notifyItemAdded(item: LayerItem): void;
  private notifyItemRemoved(itemId: string): void;
  private notifyItemUpdated(item: LayerItem): void;
}
```

**LocalStorage Schema:**
```json
{
  "layerLibrary_project-123": {
    "projectId": "project-123",
    "version": "1.0.0",
    "items": [
      {
        "id": "layer-node-abc123",
        "type": "node",
        "name": "Add Node #1",
        "createdAt": 1732377600000,
        "metadata": {
          "nodeType": "AddNode",
          "properties": { "a": 5, "b": 10 }
        },
        "canvasStatus": "loaded"
      },
      {
        "id": "layer-group-def456",
        "type": "group",
        "name": "Math Operations",
        "createdAt": 1732377700000,
        "metadata": {
          "groupData": {
            "nodeIds": ["layer-node-abc123", "layer-node-xyz789"],
            "width": 400,
            "height": 300
          }
        },
        "canvasStatus": "unloaded"
      }
    ],
    "lastModified": 1732377800000
  }
}
```

---

### 📦 PHASE LG-ARCH-2: CanvasSessionService (Microservice) - 2h

**Zweck:** Verwaltet aktiv geladene Nodes/Groups im Canvas (Non-Persistent Runtime State)

**Service-Verantwortlichkeiten:**
- ✅ Lädt Layer Items in Canvas (erstellt Graph Nodes)
- ✅ Entfernt Items aus Canvas (behält Layer Items)
- ✅ Synchronisiert Canvas-Status mit LayerLibraryService
- ✅ EventBus Integration (`canvas:item-loaded`, `canvas:item-unloaded`, `canvas:cleared`)
- ❌ KEINE Persistenz (Runtime-Only)

**Files zu erstellen:**
```
src/core/services/logicgraph/
└── CanvasSessionService.ts      // Singleton Service (150-200 lines)
```

**API Design:**
```typescript
class CanvasSessionService {
  // Canvas Item Management
  loadItem(layerItemId: string): NodeBase | Group | null;
  unloadItem(canvasItemId: string): boolean;
  clearCanvas(): void;
  
  // Queries
  isLoaded(layerItemId: string): boolean;
  getLoadedItems(): Array<{ layerItemId: string, canvasId: string }>;
  getCanvasIdForLayerItem(layerItemId: string): string | null;
  getLayerIdForCanvasItem(canvasId: string): string | null;
  
  // Mapping zwischen Layer IDs und Canvas IDs
  private layerToCanvasMap: Map<string, string>;
  private canvasToLayerMap: Map<string, string>;
  
  // Integration
  private graph: Graph;
  private groupService: LogicGraphGroupService;
  private layerLibrary: LayerLibraryService;
  
  // EventBus
  private notifyItemLoaded(layerItemId: string, canvasId: string): void;
  private notifyItemUnloaded(layerItemId: string): void;
  private notifyCanvasCleared(): void;
}
```

---

### ✅ PHASE LG-ARCH-3: LayersPanel Refactoring - 4h (COMPLETED 2025-11-25)

**Status:** ✅ VOLLSTÄNDIG IMPLEMENTIERT  
**Aufwand:** 4h (geplant) / 2h (tatsächlich)  

**Implementiert:**
1. ✅ **Datenquelle:** `layerItems` State aus `LayerLibraryService.getAllItems()`
2. ✅ **Status-Badge:** Klickbar, zeigt `✓ ON` (grün) oder `○ LIB` (grau)
3. ✅ **EventBus Subscriptions:** `layer:item-added/removed/updated`, `canvas:item-loaded/unloaded`
4. ✅ **RMB Context Menu:** Add to Canvas, Remove from Canvas, Rename, Delete from Library
5. ✅ **Load/Unload Handlers:** Via `CanvasSessionService`

**Validation:**
- ✅ Build: 0 Errors (Vite 7.97s)
- ✅ Runtime: Console Ninja 0 Errors
- ✅ LocalStorage Persistenz funktioniert

---

### 📦 PHASE LG-ARCH-4: Canvas Integration - 3h

**Zweck:** Canvas nutzt CanvasSessionService für Node/Group Management

**Änderungen:**
1. **Node Creation:** Erstellt in LayerLibrary + lädt in Canvas
2. **X-Button:** Entfernt aus Canvas (markiert als `unloaded` in Library)
3. **Clear Canvas:** Button in Toolbar → `CanvasSessionService.clearCanvas()`
4. **Group Creation:** Erstellt in LayerLibrary + lädt in Canvas
5. **Delete Key:** Entfernt aus Canvas (nicht aus Library)

**Files zu ändern:**
```
src/core/ui/LogicGraphPanel.tsx                  // Node Creation Hook
src/core/ui/logic-graph/LogicGraphCanvas.tsx     // Drop Handler
src/core/ui/logic-graph/components/LogicGraphNodes.tsx  // X-Button Handler
src/core/ui/logic-graph/ui/LogicGraphToolbar.tsx // Clear Canvas Button
```

**Node Creation Flow (ALT vs. NEU):**
```typescript
// ALT (direkt in Graph)
const newNode = createNode('AddNode', x, y);
graph.addNode(newNode);

// NEU (via Services)
const layerItem = layerLibraryService.addItem({
  type: 'node',
  name: 'Add Node #1',
  metadata: { nodeType: 'AddNode', properties: {} }
});
const canvasNode = canvasSessionService.loadItem(layerItem.id);
// Graph.addNode() wird intern von CanvasSessionService aufgerufen
```

**X-Button Handler (ALT vs. NEU):**
```typescript
// ALT (löscht aus Graph)
graph.removeNode(nodeId);

// NEU (entfernt aus Canvas, bleibt in Library)
const layerItemId = canvasSessionService.getLayerIdForCanvasItem(nodeId);
if (layerItemId) {
  canvasSessionService.unloadItem(nodeId);
  // layerLibraryService.markAsUnloaded() wird intern aufgerufen
}
```

---

### 📦 PHASE LG-ARCH-5: Inspector Integration - 2h

**Zweck:** Inspector zeigt Properties für LayersPanel- UND Canvas-Selektionen

**Änderungen:**
1. **Selection Source Tracking:** Unterscheide LayersPanel vs. Canvas Selektion
2. **LayersPanel Selection:** Inspector zeigt Layer Item Properties (editierbar)
3. **Canvas Selection:** Inspector zeigt Canvas Node Properties (editierbar)
4. **Property Sync:** Änderungen an Layer Properties propagieren zu Canvas (falls geladen)

**Files zu ändern:**
```
src/core/ui/Inspector.tsx            // Selection Source Logic
src/core/ui/LayersPanel.tsx          // EventBus für Selektion
```

**Selection Event Schema:**
```typescript
// LayersPanel Selektion
window.dispatchEvent(new CustomEvent('selection:layer-item', { 
  detail: { 
    layerItemId: 'layer-node-abc123',
    source: 'layers-panel' 
  } 
}));

// Canvas Selektion
window.dispatchEvent(new CustomEvent('selection:canvas-item', { 
  detail: { 
    canvasId: 'node-xyz789',
    layerItemId: 'layer-node-abc123', // Mapping
    source: 'canvas' 
  } 
}));
```

---

### 📦 PHASE LG-ARCH-6: Persistence & Migration - 2h

**Zweck:** Automatische Migration bestehender Graphs zu Layer Library System

**Features:**
1. **Auto-Migration:** Beim ersten Start → alle Canvas Nodes → Layer Library
2. **Manual Save:** "Save Canvas to Library" Button
3. **Manual Load:** "Load Library to Canvas" Button
4. **Export/Import:** Layer Library als JSON exportieren/importieren

**Files zu erstellen:**
```
src/core/services/logicgraph/
└── LayerLibraryMigrationService.ts  // Migration Logic (100 lines)
```

**Migration Flow:**
```typescript
class LayerLibraryMigrationService {
  // Auto-Migration bei erstem Start
  async migrateGraphToLibrary(graph: Graph): Promise<void> {
    const nodes = Array.from(graph.nodes.values());
    const groups = groupService.getAllGroups();
    
    for (const node of nodes) {
      layerLibraryService.addItem({
        type: 'node',
        name: node.constructor.name,
        metadata: { nodeType: node.constructor.name, properties: node.toJSON() }
      });
    }
    
    for (const group of groups) {
      layerLibraryService.addItem({
        type: 'group',
        name: group.name,
        metadata: { groupData: { nodeIds: group.nodeIds, width: group.width, height: group.height } }
      });
    }
    
    await layerLibraryService.save();
  }
  
  // Check ob Migration nötig
  needsMigration(): boolean {
    const library = layerLibraryService.load();
    return !library || library.items.length === 0;
  }
}
```

---

### 📦 PHASE LG-ARCH-7: Testing & Documentation - 2h

**Testing:**
1. **Unit Tests:** LayerLibraryService + CanvasSessionService
2. **Integration Tests:** LayersPanel ↔ Canvas Synchronisation
3. **Browser Tests:** Drag & Drop, Context Menu, Inspector

**Documentation:**
```
docs/architecture/
├── LOGIC_GRAPH_2_LAYER_ARCHITECTURE.md  // Architektur-Übersicht
├── LAYER_LIBRARY_SERVICE.md             // Service API Docs
└── CANVAS_SESSION_SERVICE.md            // Service API Docs
```

---

## ⚠️ AKTUELLE PRIORITÄT: REFACTORING PLAN (Phase 7 - PAUSED!)

**Status:** ✅ PHASE 1-6 COMPLETE | 🔄 PHASE 7 IN PROGRESS  
**Aktueller Task:** Phase 7.2 - useLogicGraphHandlers Hook (Handler Extraction)  
**Dokument:** `sup-todo.md` (Phase 7 Arbeits-Dokument)  

**Fortschritt Phase 1-6 (ABGESCHLOSSEN - 2025-11-22):**  
- ✅ Phase 1: Dialogs Extraction (COMPLETED)  
- ✅ Phase 2: Hooks Extraction (COMPLETED - Cleanup done 2025-11-22)  
- ✅ Phase 3: Component Extraction (COMPLETED - 2025-11-21)  
- ✅ Phase 4: UI Components & Styles (COMPLETED - 2025-11-21)  
- ✅ Phase 5: Utility Functions Extraction (COMPLETED - 2025-11-22)  
- ✅ Phase 6: Context API Migration (COMPLETED - 2025-11-22)  
  - Context Provider integriert (`useLogicGraph()` Hook)
  - Alle Components nutzen Context statt Props
  - LogicGraphPanel: 2760 → 1241 lines (55% Reduktion!)

**Fortschritt Phase 7 (AKTUELL - 2025-11-22):**  
- ✅ 7.1: Duplicate Event Subscriptions REMOVED (-4 lines)  
- ✅ 7.1-BUG: Zoom & Pan Implementation COMPLETE (BUG-003/004 fixed)
- 🔄 7.2: useLogicGraphHandlers Hook (18 Handlers to extract) - **IN PROGRESS**
- ⏳ 7.3: LogicGraphDialogs Component Extraction (6 Dialogs) - PENDING
- ⏳ 7.4: Final Cleanup & Verification - PENDING

**Hotfix (2025-11-28):**
- ✅ BUG-LG-014: Group Height nach F5 Reload initial falsch - GELÖST (FIX 57/58)
  - FIX 57: Auto-Bounds-Korrektur nach Canvas Restore
  - FIX 58: Expand berechnet Bounds aus LIVE Nodes
  - Clean-Up: Debug-Ausgaben entfernt, läuft silent
- ✅ PERFORMANCE: FIX 53 Event-Debouncing (16ms) - verhindert Re-Render Spam beim App-Start
  - Vorher: 4 Events → 4 sofortige Re-Renders → FIX 53 Re-Fetch 4x
  - Nachher: Events gebatched → 1 Re-Render nach 16ms → FIX 53 Re-Fetch 1x

**Aktueller Stand:**
- **LogicGraphPanel.tsx:** 1241 lines (Ziel: ~300 lines nach Phase 7)
- **Cleanup:** 8 Phase 1-6 Test-Files entfernt ✅
- **Nächste Schritte:** Handler Hook Implementation → Dialog Extraction → Final Cleanup

---

## 🎯 OMNIPRÄSENTES ZIEL (ERWEITERT)

**GameForge Studio = No-Code Mod-Creation Plattform mit External Developer Ecosystem**

```
EXTERNE ENTWICKLER → Assets entwickeln & submitten (NEUES ZIEL!)
  ↓
SUPERADMIN → Assets reviewen & freigeben → Marketplace
  ↓
TEMPLATE ADMIN → Assets kaufen & konfigurieren → Mods publizieren
  ↓
END-USER → Mods installieren & nutzen
```

**KRITISCHE ÄNDERUNG:** Externe Entwickler können jetzt Assets beisteuern!  
**AKTUELLER FOKUS:** External Import System (Windows Editor → Guidelines → Sandbox → Validation → Pipeline)

---

## 🚨 ARCHITEKTUR-KORREKTUR (KRITISCH!)

**Problem erkannt:** Ursprüngliche Planung hatte Sandbox VOR Windows Editor → FALSCH!

**Warum falsch?**
- Externe Entwickler müssen Custom Widgets/Windows DESIGNEN können
- Design-Process = Windows Editor verwenden
- Sandbox OHNE Windows Editor = Nutzlos!

**Korrigierte Reihenfolge:**
1. **Windows Editor Functional** (mit Export!) ← FOUNDATION!
2. **Development Guidelines** (mit 2-3 Beispielen pro Typ)
3. **Sandbox Environment** (inkl. Windows Editor)
4. **Asset Validation System**
5. **Import Pipeline**

---

## 🐞 AKTUELLE BUGS

**HINWEIS:** Alle Bugs wurden nach `BUGLOG.md` verschoben für bessere Organisation.  
**Siehe:** `BUGLOG.md` für vollständige Bug-Liste mit Details, Status und Fix-Plänen.

**Kritische Bugs (BLOCKING):**
- BUG-CRITICAL: Box Select - 0 Selected Nodes → Siehe BUGLOG.md
- BUG-NEW: CTRL+D Group Duplicate - Frame Position Mismatch → Siehe BUGLOG.md
- BUG-A: Gruppen Select & Drag blockieren sich → Siehe BUGLOG.md
- BUG-B: Visibility Icon Position & Farbe falsch → Siehe BUGLOG.md

**High Priority Bugs:**
- BUG-010: Logic Graph - Nodes stapeln sich im Canvas → Siehe BUGLOG.md

**Medium Priority Bugs:**
- BUG-001: Header Widget nicht in Layout Kategorie → Siehe BUGLOG.md
- BUG-002: Admin Widget Table - Fehlende Category Dropdown → Siehe BUGLOG.md
- BUG-005: Layer Panel - Fokus Button fehlt → Siehe BUGLOG.md
- BUG-006: Layer Panel - Drag & Drop auf Canvas fehlt → Siehe BUGLOG.md
- BUG-009: Logic Graph - Layer Panel Lock Icon Symbol ändert sich nicht → Siehe BUGLOG.md

**Gelöste Bugs:**
- BUG-007: Logic Graph - Gruppen Rahmen nicht bewegbar am Namen ✅ GELÖST
- BUG-003: Logic Graph - Zoom nicht möglich ✅ GELÖST (2025-11-22 - Mousewheel Zoom implemented)
- BUG-004: Logic Graph - Pan/Padding nicht möglich ✅ GELÖST (2025-11-22 - Middle Mouse + Space+Drag Pan implemented)
- BUG-008: Logic Graph - Auto-Resize hat zu wenig Abstand ✅ GELÖST

---

## 🚀 NEUE FEATURES (Priorisiert nach Impact)

### FEATURE-001: Admin Widget Category Management
**Status:** 🔴 PLANNED  
**Beschreibung:** Admin Bereich benötigt separate Liste für Widget-Kategorien  
**Priorität:** High  
**Funktionen:**
- Neue Kategorie erstellen (Name, Beschreibung, Icon)
- Bestehende Kategorien editieren
- Kategorien löschen (mit Warnung wenn Widgets zugeordnet sind)
- Kategorien sortieren (Drag & Drop für Reihenfolge in Library)
**UI-Location:** Admin Dashboard → Widgets & Nodes Tab → Neue Sektion "Kategorien"  
**Datenbank:** Neue Collection `WIDGET_CATEGORIES` mit Feldern: `name`, `description`, `icon`, `order`, `createdAt`, `updatedAt`

### FEATURE-002: Admin Design Template Manager
**Status:** 🔴 PLANNED  
**Beschreibung:** Admin Bereich benötigt Liste für Design-Templates (Windows, Hover, Popups)  
**Priorität:** Medium  
**Funktionen:**
- Liste aller gespeicherten Designs anzeigen (grouped by displayMode)
- Design-Metadata editieren (Name, Description, Preview Image URL)
- Designs als "Template" markieren (verfügbar für alle Template Admins)
- Template-Export-Funktion (wie "Datei / Template Manager")
- Design löschen (mit Bestätigung)
**UI-Location:** Admin Dashboard → Neue Tab "Design Templates"  
**Datenbank:** Erweitere `WindowDesign` Schema mit `isTemplate: boolean`, `templateAuthor: string`

### FEATURE-003: Template Load Dialog - Search/Filter
**Status:** 🔴 PLANNED  
**Beschreibung:** Dialog "Datei → Load Template" benötigt Such- und Filter-Funktionen  
**Priorität:** Medium  
**Funktionen:**
- Such-Input: Filter Templates nach Name
- Filter-Dropdown: Nach displayMode (All, Windows, Popups, Hover, Functions)
- Filter-Dropdown: Nach Author (falls Templates von mehreren Usern)
- Sort-Buttons: Nach Name (A-Z), Datum (newest/oldest)
**UI-Location:** Bestehender Template-Picker-Dialog erweitern  
**Implementation:** Lokale Filter-Logik (kein Backend-Call nötig, alle Templates bereits geladen)


## 🔧 Refactoring Roadmap (Architektur ToDos)

Die folgenden Refactorings wurden aus `Anwendungsarchitektur.json` in diese ToDo-Liste übernommen, priorisiert nach Impact → Risiko:

- [ ] Index.tsx Entflechtung (God Component reduzieren)
  - Extract: `useProjectState`, `useProjectPersistence`, `useMainViewNavigation`, `useToastQueue`
  - Modals in eigene Komponenten: SettingsModal, ProjectLoadModal, ExportDialog, SaveAsDialog
  - ECS-Init auslagern: `registerCoreSystems(world)`
- [ ] EventBus Typisierung
  - `AppEvents` Mapping (EventName→PayloadType), generische `publish/subscribe`
  - Migration der bestehenden Events (UI/ECS/Graph)
- [ ] ECS World Entkopplung
  - Dependency Injection: `World(eventBus: IEventBus)` statt direktem Singleton
  - Ersetze direkte `EventBus.getInstance()` Aufrufe in `World`
- [ ] ProjectManager Entkoppeln
  - `ProjectSerializationAdapter` für ECS/Graph/UI Zustände
  - Reduziere Kopplung an konkrete Datenformate
- [ ] UI-Window-Editor Performance
  - `immer` verwenden statt Deep-Clones via `JSON.parse(JSON.stringify(...))`
  - Rekursive Update-Funktionen modularisieren
- [ ] TabSystem Scroll/Styles vereinheitlichen
  - Entferne duplizierte `overflowY`-Logik; zentrale Theme/Styles
- [ ] LogicGraph Editor Modul-Doku
  - Neues Architekturmodul: Verantwortung, Inputs/Outputs, Abhängigkeiten
- [ ] Event Namespacing
  - Einheitliche Präfixe: `graph:*`, `ui:*`, `ecs:*`, `project:*`
- [ ] ConfigService / .env Umschaltbarkeit
  - Ersetze `USE_REMOTE_DB` durch `.env` + `ConfigService`
- [ ] Komponenten-Serialisierung vereinheitlichen
  - Gemeinsame `toJSON/fromJSON` in `ComponentBase`

Reihenfolge (empfohlen): Index.tsx → EventBus → ECS/ProjectManager → WindowEditor → LogicGraph-Modul → TabSystem → Namespacing → Config → Serialisierung.

### 🔨 Ausführbare Refactoring-Tasks (atomar)

- [ ] R-1: Index.tsx entflechten – useProjectState
  - Akzeptanzkriterien:
    - [ ] `useProjectState` kapselt Projekt-Metadaten und UI-Status
    - [ ] Index.tsx importiert Hook und entfernt doppelte State-Definitionen
    - [ ] Unit-Test mit `@testing-library/react` (`renderHook`) vorhanden
  - Tests:
    - [ ] State-Init korrekt (Defaultwerte)
    - [ ] Setter ändern Werte und triggern Re-Render

- [ ] R-2: Index.tsx entflechten – useProjectPersistence
  - Akzeptanzkriterien:
    - [ ] `useProjectPersistence` kapselt Save/Load/Undo
    - [ ] `ProjectManager.saveProject` wird mit korrekten Daten aufgerufen
    - [ ] Unit-Test mit Mocks (`jest.fn()`) vorhanden
  - Tests:
    - [ ] Save/Load happy-path
    - [ ] Fehlerbehandlung (reject → Benutzerhinweis)

- [ ] R-3: Modals auslagern (Settings/Export/SaveAs/Load)
  - Akzeptanzkriterien:
    - [ ] Vier neue Komponenten-Dateien unter `src/core/ui/modals/`
    - [ ] Props: `isOpen`, `onClose`, spezifische Payloads
    - [ ] Integrationstests: Render bei `isOpen`, Close-Callback feuert
  - Tests:
    - [ ] Snapshot + Interaktion (Button Click → onClose)

- [ ] R-4: ECS-Initialisierung extrahieren
  - Akzeptanzkriterien:
    - [ ] `registerCoreSystems(world)` in separater Datei
    - [ ] Index.tsx ruft nur noch diese Methode auf
  - Tests:
    - [ ] Unit-Test: Registriert erwartete Systeme/Komponenten

- [ ] R-5: EventBus typisieren (AppEvents)
  - Akzeptanzkriterien:
    - [ ] `publish/subscribe` generisch über `AppEvents` Mapping
    - [ ] Mindestens 5 Kern-Events migriert (ui, ecs, graph)
  - Tests:
    - [ ] Typfehler bei falschem Payload-Typ

- [ ] R-6: ECS World entkoppeln (DI für EventBus)
  - Akzeptanzkriterien:
    - [ ] `World`-Konstruktor nimmt `eventBus: IEventBus` entgegen
    - [ ] Keine direkten `EventBus.getInstance()` Aufrufe in World
  - Tests:
    - [ ] Unit-Test mit MockEventBus (publish-Calls geprüft)

- [ ] R-7: ProjectManager entkoppeln (SerializationAdapter)
  - Akzeptanzkriterien:
    - [ ] Adapter transformiert ECS/Graph/UI Zustände
    - [ ] ProjectManager hängt nicht von konkreten ECS-Formaten ab
  - Tests:
    - [ ] Roundtrip: serialize → deserialize ergibt gleichen Zustand

- [ ] R-8: WindowEditor Performance (immer)
  - Akzeptanzkriterien:
    - [ ] `immer` installiert und verwendet (produce)
    - [ ] Keine `JSON.parse(JSON.stringify(...))` mehr
  - Tests:
    - [ ] Update-Funktionen deterministisch, ohne Seiteneffekte

- [ ] R-9: TabSystem Styles/Scroll vereinheitlichen
  - Akzeptanzkriterien:
    - [ ] Ein zentraler Scroll-Container, keine Duplikate
    - [ ] Theme/Styles zentral überschreibbar
  - Tests:
    - [ ] Visuelle Regression: Scrollbar-Konflikte gelöst

- [ ] R-10: ConfigService / .env statt USE_REMOTE_DB
  - Akzeptanzkriterien:
    - [ ] `ConfigService` liest `.env` Variablen
    - [ ] Umschaltbar DEV/PROD ohne Codeänderungen
  - Tests:
    - [ ] Integration: DEV vs. PROD Endpoints korrekt

- [ ] R-11: Komponenten-Serialisierung vereinheitlichen
  - Akzeptanzkriterien:
    - [ ] `ComponentBase` bietet `toJSON/fromJSON`
    - [ ] Mind. 3 Komponenten migriert
  - Tests:
    - [ ] Serialisierung/Deserialisierung konsistent

## 🚀 TIER S: KRITISCH - FOUNDATION FÜR IMPORT SYSTEM


### ⭐ Task W1.3.7: Windows Editor Functional + Export (HÖCHSTE PRIORITÄT!)
**Status:** ✅ ERLEDIGT (Export-Funktion & displayMode Architecture abgeschlossen 2025-11-16)  
**Priorität:** 🔥🔥🔥🔥 CRITICAL  
**Aufwand:** 2-3 Tage  
**Blocked by:** -


**⚠️ ARCHITEKTUR-UPDATE (2025-11-15):**
- ✅ displayMode Architecture implementiert (EmptyWindow/EmptyPopup ENTFERNT)
- ✅ SaveAs Dialog mit displayMode + previewImageUrl FERTIG
- ✅ LibraryPanel kategorisiert Designs korrekt nach displayMode
- ✅ Export-Funktion für Custom Designs implementiert (2025-11-16)

**WARUM KRITISCH:**
- Externe Entwickler können jetzt Custom Widgets designen UND exportieren
- Sandbox Environment ist jetzt nutzbar für externe Entwickler
- Development Guidelines können mit echten Export-Beispielen validiert werden
- Windows Editor = FOUNDATION für gesamtes External Import System!

**ARCHITEKTUR-EINSICHT:**
```
Windows Editor Functional
  ↓
Externe Entwickler können Custom Widgets DESIGNEN
  ↓
Export-Funktion → Widget Package erstellen
  ↓
Widget Package → Validation System
  ↓
Validation OK → Import in Registry
```

**Komponenten (displayMode-kompatibel):**

#### 1. ✅ ERLEDIGT: displayMode Architecture (2025-11-15)
**Implementiert:**
- WindowDesign.displayMode Property (function/window/popup/hover)
- SaveAs Dialog mit displayMode + previewImageUrl Inputs
- LibraryPanel kategorisiert Designs nach displayMode
- EmptyWindow/EmptyPopup ENTFERNT (obsolet)
- Universal Placeholder: empty-function für alle Designs

**Dateien geändert:**
- src/core/project/IProject.ts (WindowDesign.displayMode + previewImageUrl)
- index.tsx (SaveAs Dialog erweitert)
- src/core/ui/LibraryPanel.tsx (displayMode Kategorisierung)
- src/core/ui/Column.tsx (empty-function/empty-hover special case)
- src/core/ui/UIEditorPanel.tsx (empty-function universal placeholder)
- src/core/ui/WindowEditorPanel.tsx (Radio buttons für function/hover)
- src/core/services/WidgetManifestService.ts (EmptyWindow/EmptyPopup entfernt)
- Anwendungsarchitektur.json (displayMode Architecture dokumentiert)
- .github/copilot-instructions.md + GEMINI.md (Docs sync)

#### 2. ✅ ERLEDIGT: Export-Funktion (KRITISCH FÜR EXTERNAL IMPORT!)
**Funktion:** Custom Design → Export als Package (.zip) → Submit an Marketplace

**Neue Dateien:**
- `src/core/services/WidgetExportService.ts` - Export Logic
- `src/core/ui/admin/ExportDialog.tsx` - Export UI (in ViewportControls integriert)

**Dateien geändert:**
- `index.tsx` - "Export Design" Button in ViewportControls
- `src/core/ui/ViewportControls.tsx` - Save as Custom Widget Button
- `src/core/ui/UIEditorPanel.tsx` - Custom Widget Library Integration

**Export Package Structure:**
```
CharacterStatsPanel.zip
├── manifest.json (Widget Metadata)
├── design.json (WindowDefinition from WindowDefinitionService)
├── preview.png (Screenshot)
├── README.md (Usage Instructions)
└── tests/ (Optional - Unit Tests)
```

**manifest.json Schema:**
```json
{
    "type": "custom-widget",
    "name": "CharacterStatsPanel",
    "version": "1.0.0",
    "author": "TemplateAdminXY",
    "description": "Character stats display with health, mana, stamina",
    "category": "UI Elements",
    "displayMode": "window",
    "dependencies": [],
    "createdAt": "2025-11-14T10:30:00Z"
}
```

**Workflow:**
1. Template Admin designed Custom Widget
2. Klickt "Export Widget" Button
3. ExportDialog öffnet sich:
   - Package Name validieren
   - Metadata eingeben (Version, Description)
   - Preview Screenshot erstellen (auto-generate)
4. WidgetExportService.export() erstellt .zip Package
5. Download startet → Package kann submittet werden

**Acceptance Criteria (displayMode-updated):**
- [x] displayMode Architecture implementiert (2025-11-15)
- [x] SaveAs Dialog mit displayMode + previewImageUrl (2025-11-15)
- [x] LibraryPanel kategorisiert Designs korrekt (2025-11-15)
- [x] EmptyWindow/EmptyPopup entfernt, empty-function universal placeholder (2025-11-15)
- [x] Export-Funktion erstellt valides .zip Package (2025-11-16)
- [x] Exported Package enthält alle erforderlichen Dateien (manifest, design, preview, README)
- [x] Browser Tests passing (keine Console Errors)
- [x] Integration Tests: Save → Export → Re-Import (via Import Pipeline)

**Related Files:**
- src/core/services/WindowDefinitionService.ts (EXISTING - bereits verwendet)
- src/core/services/WidgetExportService.ts (NEW)
- src/core/ui/admin/ExportDialog.tsx (NEW)
- index.tsx (UPDATE - Export Button)
- src/core/ui/widgets/EmptyPopup.tsx (MODIFY - Lazy-Loading)
- src/core/ui/ViewportControls.tsx (MODIFY - Save as Custom Widget Button)
- src/core/ui/UIEditorPanel.tsx (MODIFY - Custom Widget Library)
- Tasks/W1.3.7-window-popup-storage.md (Task Details Reference)

---

## 🎯 TIER S: DEVELOPMENT GUIDELINES (MIT BEISPIELEN!)

### Task I-1: Development Guidelines für ALLE Asset-Typen (mit 2-3 Beispielen)
**Status:** 🔄 IN PROGRESS - DRAFT Guidelines erstellt, Beispiel-Widgets in Entwicklung  
**Priorität:** 🔥🔥🔥 CRITICAL  
**Aufwand:** 4-5 Tage  
**Blocked by:** W1.3.7 (Windows Editor muss functional sein für Widget-Beispiele) - ✅ ERLEDIGT

**⚠️ USER FEEDBACK (2025-11-18):** Guidelines wurden OHNE praktische Implementierung erstellt → FALSCH!  
**KORREKTUR:** Implementation-First Approach → Widgets/Nodes erstellen → Praktische Walkthrough → DANN Guidelines revise

**📋 SUBTASKS (AKTUALISIERT 2025-11-18):**

#### ✅ ERLEDIGT: Task I-1.1 - HealthBarWidget Implementation
**Status:** ✅ COMPLETED (2025-11-18)  
**Files:**
- `src/core/ui/widgets/examples/HealthBarWidget.tsx` (203 lines)
- `src/core/data/db-seed.json` (Database Entry mit 249 lines config)
- Database: Seeded successfully (14 widgets total)
- TypeScript Errors: 0

**Features:**
- 3-Mode System (Manual, Combined, Separate Nodes)
- EventBus Integration (subscribe/unsubscribe cleanup)
- Property-Template-Services (NodePropertyTemplateService, ColorPropertyService, FontPropertyService)
- Inline Styling mit Defaults
- Manifest: 9 properties, 3 style categories (colors, typography, sizing)

**⚠️ FEHLEND:** Validierungs-Checkliste + Browser Tests + Inspector Config Test

#### ✅ ERLEDIGT: Task I-1.2 - ProfileWidget Implementation
**Status:** ✅ COMPLETED (2025-11-18)  
**Files:**
- `src/core/ui/widgets/ProfileWidget.tsx` (400+ lines)
- `src/core/data/db-seed.json` (Database Entry mit 320+ lines config)
- Database: Seeded successfully (15 widgets total)
- TypeScript Errors: 0

**Features:**
- Multi-Stat System: HP, STR, AGILITY, INTELLIGENCE, MANA, LUCK, STAMINA
- Character Info: Profile Image, Level, Experience Bar
- Multi-Node Integration: 9 separate node subscriptions
- Dynamic Layout: Grid (2 columns) or List (vertical)
- Stat Colors: Unique color per stat
- Manifest: 27 properties, 4 style categories

**⚠️ FEHLEND:** Validierungs-Checkliste + Browser Tests + Multi-Node Integration Test

#### 🔄 IN PROGRESS: Task I-1.3 - InventoryGridWidget Implementation (ATOMARE PLANUNG ERFORDERLICH!)
**Status:** 🟡 PLANNING PHASE - Komplexe Logic muss atomar geplant werden  
**Aufwand:** 3-4 Tage (HIGH Complexity)  
**Priorität:** 🔥🔥 HIGH

**⚠️ USER CORRECTION:** "du plannt in atomaren schritten die Komplexe Logik und trägst sie als Suptask ensprechend deinen Richtlinen!"

**SUBTASKS (ATOMARE SCHRITTE - NOCH ZU ERSTELLEN):**
- [ ] Subtask I-1.3.1: Grid Layout Component (CSS Grid, responsive)
- [ ] Subtask I-1.3.2: Item Slot Component (single slot, item rendering)
- [ ] Subtask I-1.3.3: Drag & Drop System (HTML5 Drag API)
- [ ] Subtask I-1.3.4: Item Data Schema (InventoryItem interface)
- [ ] Subtask I-1.3.5: Inventory State Management (useState/useReducer)
- [ ] Subtask I-1.3.6: Node Integration (ItemNode connection)
- [ ] Subtask I-1.3.7: EventBus Integration (item:added, item:removed, item:moved)
- [ ] Subtask I-1.3.8: Inspector Config Properties
- [ ] Subtask I-1.3.9: Database Schema + Seed
- [ ] Subtask I-1.3.10: Unit Tests + Integration Tests
- [ ] Subtask I-1.3.11: Documentation + Usage Examples

**SIEHE:** `SUP-TODO.md` für detaillierte Subtask-Beschreibungen (NOCH ZU ERSTELLEN!)

#### 🔄 IN PROGRESS: Task I-1.4 - EquipmentWidget Implementation (ATOMARE PLANUNG ERFORDERLICH!)
**Status:** 🟡 PLANNING PHASE - Shares Nodes mit InventoryWidget  
**Aufwand:** 3-4 Tage (HIGH Complexity)  
**Priorität:** 🔥🔥 HIGH

**⚠️ USER CORRECTION:** Komplexe Logic atomar planen!

**SUBTASKS (ATOMARE SCHRITTE - NOCH ZU ERSTELLEN):**
- [ ] Subtask I-1.4.1: Equipment Slot Component (Weapon, Armor, Helmet, etc.)
- [ ] Subtask I-1.4.2: Slot Type System (SlotType enum: WEAPON, ARMOR, HELMET, BOOTS, GLOVES, etc.)
- [ ] Subtask I-1.4.3: Equippable Item Schema (extends InventoryItem mit slotType, statModifiers)
- [ ] Subtask I-1.4.4: Equip/Unequip Logic (Equipment → Inventory, Inventory → Equipment)
- [ ] Subtask I-1.4.5: Stat Modifier System (Equipment → Stats Calculation, EventBus → StatManager)
- [ ] Subtask I-1.4.6: Node Integration (ItemNode shared mit InventoryWidget, StatNode integration)
- [ ] Subtask I-1.4.7: EventBus Integration (item:equipped, item:unequipped, stats:updated)
- [ ] Subtask I-1.4.8: Inspector Config Properties
- [ ] Subtask I-1.4.9: Database Schema + Seed
- [ ] Subtask I-1.4.10: Unit Tests + Integration Tests
- [ ] Subtask I-1.4.11: Documentation + Usage Examples

**SIEHE:** `SUP-TODO.md` für detaillierte Subtask-Beschreibungen (NOCH ZU ERSTELLEN!)

#### 🔜 PLANNED: Task I-1.5 - QuestLogWidget Implementation
**Status:** 🔵 NOT STARTED  
**Aufwand:** 2-3 Tage (MEDIUM Complexity)  
**Priorität:** 🔥 MEDIUM

**SUBTASKS (NOCH ZU PLANEN):**
- TBD nach Inventory/Equipment Completion

**ARCHITEKTUR-ÄNDERUNG:** Guidelines MÜSSEN mit echten Beispielen validiert werden!

**WARUM KRITISCH:**
- Externe Entwickler brauchen KONKRETE Beispiele, nicht nur Theorie
- Jede Guideline = 2-3 vollständige Beispiele ERSTELLEN + DOKUMENTIEREN
- Beispiele = Proof-of-Concept für Guidelines

**Existierende Basis:**
- `docs/development-guidline-widgets.json` ✅ EXISTS (JSON Schema)
- `docs/development-guidline-nodes.json` ✅ EXISTS (JSON Schema)
- `docs/development-guidline-functions.json` ✅ EXISTS (JSON Schema)

**Deliverables (pro Asset-Typ):**

#### 1. Widget Development Guidelines
**Basis:** `development-guidline-widgets.json` (erweitern)

**2-3 Beispiel-Widgets ERSTELLEN:**
1. **Example 1: HealthBarWidget** (Simple Widget)
   - Dateien:
     - `src/core/ui/widgets/examples/HealthBarWidget.tsx`
     - `src/core/ui/widgets/examples/HealthBarWidget.module.css`
     - `tests/unit/HealthBarWidget.test.ts`
     - `docs/examples/widgets/HEALTH_BAR_WIDGET.md`
   - Features:
     - Property-Template-Services (FontPropertyService, ColorPropertyService)
     - Node Integration (3-Mode System)
     - Self-Manifest Pattern
   - Complexity: LOW (30-50 lines)

2. **Example 2: InventoryGridWidget** (Medium Widget)
   - Dateien:
     - `src/core/ui/widgets/examples/InventoryGridWidget.tsx`
     - `src/core/ui/widgets/examples/InventoryGridWidget.module.css`
     - `tests/unit/InventoryGridWidget.test.ts`
     - `docs/examples/widgets/INVENTORY_GRID_WIDGET.md`
   - Features:
     - Grid Layout (CSS Grid)
     - Item Slots (dynamic rendering)
     - Drag & Drop (zwischen Slots)
     - Property-Template-Services (LayoutPropertyService, SpacingPropertyService)
   - Complexity: MEDIUM (100-150 lines)

3. **Example 3: QuestLogWidget** (Complex Widget)
   - Dateien:
     - `src/core/ui/widgets/examples/QuestLogWidget.tsx`
     - `src/core/ui/widgets/examples/QuestLogWidget.module.css`
     - `tests/unit/QuestLogWidget.test.ts`
     - `docs/examples/widgets/QUEST_LOG_WIDGET.md`
   - Features:
     - Nested Sections (Collapsible)
     - Quest Progress Bars (ProgressBarWidget Integration)
     - Node Integration (Multiple Nodes: QuestListNode, QuestProgressNode)
     - EventBus (quest:completed, quest:updated)
   - Complexity: HIGH (200-300 lines)

**Finale Guideline:**
- `docs/import/WIDGET_IMPORT_GUIDELINES.md` (basiert auf 3 Beispielen)
- Abschnitte:
  - File Structure (von Beispielen abgeleitet)
  - Property-Template-Service Usage (Patterns aus Beispielen)
  - Self-Manifest Pattern (Code-Snippets aus Beispielen)
  - Testing Requirements (Test-Files aus Beispielen als Referenz)
  - Submission Checklist

#### 2. Node Development Guidelines
**Basis:** `development-guidline-nodes.json` (erweitern)

**2-3 Beispiel-Nodes ERSTELLEN:**
1. **Example 1: ClampNode** (Math Node - Simple)
   - Input: value (number), min (number), max (number)
   - Output: clampedValue (number)
   - Logic: Math.max(min, Math.min(value, max))
   - Complexity: LOW (20-30 lines)

2. **Example 2: GetItemCountNode** (Data Node - Medium)
   - Input: inventoryId (string), itemId (string)
   - Output: count (number)
   - Logic: Query InventoryManager, return item count
   - Complexity: MEDIUM (50-80 lines)

3. **Example 3: EquipItemNode** (Action Node - Complex)
   - Input: flow (flow), entityId (string), itemId (string), slotType (string)
   - Output: flow-success (flow), flow-failure (flow), equipped (boolean)
   - Logic: EquipmentManager.equipItem(), Error Handling, EventBus notification
   - Complexity: HIGH (100-150 lines)

**Finale Guideline:**
- `docs/import/NODE_IMPORT_GUIDELINES.md`

#### 3. Function Development Guidelines
**Basis:** `development-guidline-functions.json` (erweitern)

**2-3 Beispiel-Functions ERSTELLEN:**
1. **Example 1: CalculateDamageFunction** (Simple Calculation)
   - Inputs: baseDamage, critChance, critMultiplier
   - Outputs: finalDamage, isCrit
   - Internal Graph: 5 Nodes (Random, Compare, Multiply, Add, Output)

2. **Example 2: QuestCompletionFunction** (Medium Workflow)
   - Inputs: questId, playerId
   - Outputs: success, rewardItems, rewardXP
   - Internal Graph: 12 Nodes (Query, Validation, Reward Calculation, Inventory Update)

3. **Example 3: CombatRoundFunction** (Complex System)
   - Inputs: attackerId, defenderId
   - Outputs: damage, effects, combatLog
   - Internal Graph: 25+ Nodes (Stats Query, Damage Calculation, Effect Application, Event Emission)

**Finale Guideline:**
- `docs/import/FUNCTION_IMPORT_GUIDELINES.md`

#### 4. Asset Package Guidelines (NEW!)
**KEINE JSON-Basis vorhanden** → Komplett neu erstellen

**1 Beispiel-Asset ERSTELLEN:**
- **Example: RPG Combat System Asset**
  - Nodes: AttackNode, DefendNode, CalculateDamageNode
  - Widgets: HealthBarWidget, CombatLogWidget
  - Functions: CombatRoundFunction
  - Database Schema: combatStats Collection
  - Assets: Sound Effects, Icons

**Finale Guideline:**
- `docs/import/ASSET_IMPORT_GUIDELINES.md`

#### 5. Master Guide (EXTERNAL_DEVELOPER_GUIDE.md)
**Funktion:** Einstiegspunkt für externe Entwickler

**Abschnitte:**
- Welcome & Vision
- Quick Start (5-Minuten Setup)
- Asset Types Overview (Widget, Node, Function, Asset Package)
- Development Workflow (Design → Implement → Test → Submit)
- Submission Process (GitHub PR, Review, Approval)
- FAQ & Troubleshooting

**Acceptance Criteria:**
- [ ] 3 Widget-Beispiele vollständig implementiert (Code + Tests + Docs)
- [ ] 3 Node-Beispiele vollständig implementiert
- [ ] 3 Function-Beispiele vollständig implementiert
- [ ] 1 Asset Package Beispiel vollständig implementiert
- [ ] Alle 5 Guideline-Dokumente vollständig (basierend auf Beispielen)
- [ ] Master Guide (EXTERNAL_DEVELOPER_GUIDE.md) vollständig
- [ ] Template Repository für External Developers (GitHub)

**Related Files:**
- docs/development-guidline-widgets.json (BASIS - erweitern)
- docs/development-guidline-nodes.json (BASIS - erweitern)
- docs/development-guidline-functions.json (BASIS - erweitern)
- docs/WIDGET_DEVELOPMENT_GUIDELINES.md (Reference)
- docs/services/PROPERTY_TEMPLATE_SERVICES.md (Reference)

---

## 🌐 TIER A: SANDBOX ENVIRONMENT (MIT WINDOWS EDITOR!)

### Task I-3: Sandbox Environment (Light Version) - KORRIGIERT!
**Status:** 🟡 open  
**Priorität:** 🔥🔥 HIGH  
**Aufwand:** 3-4 Tage  
**Blocked by:** W1.3.7 (Windows Editor muss functional sein!)

**ARCHITEKTUR-KORREKTUR:** Sandbox MUSS Windows Editor enthalten!

**WARUM KORRIGIERT:**
- Ursprünglich: Sandbox = Latest Features + Self-Import
- Problem: Externe Entwickler können KEINE Custom Widgets designen ohne Windows Editor!
- Lösung: Sandbox = Latest Features + **Windows Editor** + Self-Import + Export

**Komponenten:**

#### 1. Sandbox App (Isolated Instance)
- `src/sandbox/SandboxApp.tsx` - Isolated App Instance
- Separate Port: http://localhost:3001
- Separate Database: MockDataService (in-memory)

#### 2. Latest GameForge Features (INKLUSIVE WINDOWS EDITOR!)
**Kritisch:** Windows Editor muss VOLL FUNKTIONAL sein!
- ✅ All Widgets/Nodes from Main App
- ✅ All Property-Template-Services
- ✅ **Windows Editor** (Design Custom Widgets!) ← NEU!
- ✅ **UI Editor** (Layout Custom Widgets)
- ✅ Logic Graph (Node Connections)

#### 3. Self-Import + Export Capability
- File Upload Interface (drag & drop .zip packages)
- Local File System Access (via File API)
- Hot-Reload on file change
- **Export-Funktion** (Custom Widget → .zip Package)

#### 4. Debugging Tools
- Enhanced Console Panel (filtered logs)
- Performance Metrics (render time, memory usage)
- Error Tracking (stack traces, component tree)
- EventBus Monitor (all events logged)

#### 5. Mock Data
- Pre-populated Projects (3 Beispiel-Projekte)
- Example Widgets/Nodes (aus Development Guidelines!)
- Sample Assets (Icons, Sounds)

**Workflow (Externer Entwickler):**
1. Developer öffnet Sandbox: http://localhost:3001
2. Wählt "Create Custom Widget" im Windows Editor
3. Designed Widget (Labels, Stats, Buttons) mit drag & drop
4. Klickt "Save as Custom Widget" → Name = "MyHealthBar"
5. Testet Widget im UI Editor (drag & drop aus Custom Widget Library)
6. Klickt "Export Widget" → Downloads `MyHealthBar.zip`
7. Submittet Package via GitHub PR

**Acceptance Criteria:**
- [ ] Sandbox App läuft auf Port 3001 (isoliert von Main App)
- [ ] **Windows Editor voll funktional** (Design + Save + Export)
- [ ] Self-Import funktioniert (upload .zip → auto-register → testable)
- [ ] Export-Funktion funktioniert (Custom Widget → .zip Download)
- [ ] Debugging Tools vollständig (Console, Performance, Errors, EventBus)
- [ ] Mock Data vollständig (3 Projects, 10 Widgets, 5 Nodes)
- [ ] Dokumentation: docs/sandbox/SANDBOX_GUIDE.md
- [ ] Developer Onboarding: README mit Quick Start

**Related Files:**
- index.tsx (Main App - als Basis klonen)
- src/core/services/* (alle Services importieren)
- src/core/ui/WindowEditorPanel.tsx (MUSS funktionieren!)
- src/core/services/WindowDefinitionService.ts (MUSS funktionieren!)
- src/core/services/WidgetExportService.ts (MUSS funktionieren!)
- docs/import/EXTERNAL_DEVELOPER_GUIDE.md (Sandbox Usage)

---

## 🔍 TIER A: VALIDATION & PIPELINE

### Task I-2: Asset Validation System
**Status:** 🟡 open  
**Priorität:** 🔥🔥 HIGH  
**Aufwand:** 2-3 Tage  
**Blocked by:** I-1 (Guidelines müssen existieren)

**GameForge Studio = No-Code Mod-Creation Plattform**

```
SUPERADMIN → Assets erstellen & verkaufen
  ↓
TEMPLATE ADMIN → Assets kaufen & konfigurieren → Mods publizieren
  ↓
END-USER → Mods installieren & nutzen
```

**Aktuelle Phase:** Phase 1 - Basis-Komponenten (Game Systems Foundation)  
**Fortschritt:** [███████████████████████████░░░] 85%

**Dokumente:**
- 🎯 Master: `docs/MASTERPLAN.md`
- 📋 TODO: `docs/MASTERPLAN-TODO.md`
- 🧭 Kontext: `GEMINI.md` (aktualisiert mit omnipräsentem Ziel)
- 📚 Asset Guide: `docs/ASSET_CREATION_GUIDE.md`
- 📦 Archiv: `ToDo-Archiv.md` (abgeschlossene Tasks)

---

## ✅ ABGESCHLOSSEN (siehe ToDo-Archiv.md)

- ✅ **Phase -1:** Foundation (Editor, Widgets, EventBus)
- ✅ **Phase 0:** Widget-Node-Integration (P0.1-P0.5 komplett)
  - ✅ Node Configuration UI
  - ✅ Event-Binding System  
  - ✅ Widget-Node Integration
  - ✅ Live-Preview System (Hot-Reload, Debugging, Monitoring)

**🎉 ERGEBNIS:** Template Admins können jetzt Widgets MIT Nodes verbinden und haben professionelle Development-Tools!

---

## 🔄 Phase 1: Basis-Komponenten (AKTUELL)

**Ziel:** Bausteine für Game Systems - Single Node, kein DB

### Priorität 1: Core Widget-System

- [ ] **Task W1.1:** StatDisplayWidget + CalculateStatNode ⏳ **IN PROGRESS - W1.1.0 COMPLETED**
  - **Details:** `Tasks/W1.1-stat-display-widget.md` / `prompts/widget-w1.1-stat-display.md`
  - **Zweck:** MINIMAL Value Display Widget - Zeigt NUR dynamische Werte von Nodes ("450", "85", "62")
  - **WICHTIG:** Dies ist KEIN komplexes Widget! NUR Wert-Anzeige, KEINE Labels, KEINE komplexe UI!
  - **Pattern:** Value Display Pattern (Node-based dynamic values)
  - **Komponenten:**
    - StatDisplayWidget (Minimal Value Display) - **✅ LAYOUT-WIDGET implementiert!**
    - CalculateStatNode (Logic Layer) - ✅ COMPLETED
    - Widget Inspector Integration - ✅ FUNCTIONAL
    - EventBus Communication Pattern - ✅ IMPLEMENTED
  - **Beispiel:** "450" (HP-Wert), "85" (Attack-Wert), "62" (Defense-Wert)
  - **Workflow:** Template Admin platziert Label Widget ("Stärke:") + StatDisplay Widget (Node-Wert) nebeneinander
  - **Status:** ⏳ **W1.1.2 COMPLETED - W1.1.3 NEXT**
  - **Subtasks:**
    - [x] **W1.1.0 KRITISCH:** StatDisplayWidget Architektur-Korrektur ✅ COMPLETED (2025-11-12)
      - **Problem:** Widget war als Funktions-Widget mit Inspector-Styles designt
      - **Lösung:** LAYOUT-Widget mit ALLEN Styles im Windows Editor
      - **Inspector:** NUR `nodeId` + `label` + `showModifier` Properties
      - **Windows Editor:** Sizing, Colors, Typography, Spacing, Borders
      - **Manifest-Kategorie:** `'widgets'` (nicht 'System')
      - **Dokumentation:** Anwendungsarchitektur.json + STAT_WIDGET_ARCHITECTURE_FIX_TEST.md
      - **Status:** ✅ COMPLETED - Manifest + Widget + Service + Docs synchron
    - [x] **W1.1.1:** CalculateStatNode Implementation ✅ COMPLETED (2025-11-12)
      - **Task:** Node TypeScript + Database + EventBus Integration
      - **Files:** `src/core/graph/nodes/CalculateStatNode.ts`, Database Seeding
      - **Output:** `node:value:${nodeId}` Event mit { value, baseValue, modifier, statName }
      - **Test:** Integration test passed (scripts/test-stat-widget-integration.ts)
      - **Status:** ✅ COMPLETED - Widget + Node Integration funktioniert
    - [x] **W1.1.2:** StatDisplayWidget Inspector Properties nicht angezeigt ✅ BEHOBEN
      - **Status:** ✅ BEHOBEN (async Database-Lookup in handleWidgetSelect)
      - **Problem:** widgetDefinition wurde nur aus statischem Manifest geladen
      - **Lösung:** UIEditorPanel lädt jetzt config aus Database wenn nötig
    - [x] **W1.1.3:** Layout Widget Integration ✅ COMPLETED (2025-11-13)
      - **Lösung:** Label Widget implementiert + Design-Workflow Template erstellt
      - **Komponenten:**
        1. Label Widget (Text-only, KEINE Node-Connection) - `src/core/ui/widgets/LabelWidget.tsx`
        2. Database Seeding - `scripts/seed-label-widget.ts` (✅ executed)
        3. Self-Manifest Registration - WidgetRegistry (✅ registered)
        4. UIEditorPanel Import - LabelWidget integration (✅ added)
      - **Design-Workflow:**
        - Windows Editor (DESIGNER): Labels individuell designen (Fonts, Colors, Spacing)
        - UI Editor (COMPOSER): Label + StatDisplay Pattern komponieren (Section/Column Layout)
      - **Demo:** Character Stats Screen
        - Links: Label Widgets ("Stärke:", "Leben:", "Verteidigung:")
        - Rechts: StatDisplay Widgets (Werte von Nodes: "450", "85", "62")
      - **Dokumentation:** `W1.1.3_LABEL_WIDGET_TEST_GUIDE.md` (vollständiger Template Admin Workflow)
      - **Status:** ✅ COMPLETED - Label Widget ready for Template Admins!

- [x] **Task W1.2:** ProgressBarWidget + 3-Mode Node-Integration ✅ COMPLETED (2025-11-11)
  - **Details:** `docs/widgets/PROGRESS_BAR_WIDGET.md` / `changelog.md` (Bug 1c section)
  - **Zweck:** Fortschrittsbalken (Level, XP, HP, Loading) als **LAYOUT-WIDGET** mit flexibler Node-Integration
  - **Pattern:** 3-Mode-Architektur für unterschiedliche Use Cases
  - **WICHTIG:** Dies ist ein **LAYOUT-WIDGET**, NICHT Funktions-Widget!
  - **3-Mode-Architektur:**
    - **MANUAL Mode:** Static values (keine Node-Verbindung) - Ideal für Design/Testing
    - **COMBINED Mode:** Ein CalculateStatNode liefert current + max + percentage
    - **SEPARATE Mode:** Zwei separate Nodes (GetCurrentHealthNode + GetMaxHealthNode) + Calculation Method selector
  - **Komponenten:**
    - ✅ ProgressBarWidget (11 Properties) - **100% im Windows Editor designbar**
    - ✅ CalculateStatNode (Database + TypeScript) - Combined Mode Node
    - ✅ GetCurrentHealthNode + GetMaxHealthNode (Database + TypeScript) - Separate Mode Nodes
    - ✅ Inspector Properties (11): nodeMode, combinedNodeId, currentValueNodeId, maxValueNodeId, calculationMethod, currentValue, minValue, maxValue, label, showPercentage, barHeight
    - ✅ EventBus Integration (node:output-changed subscription)
    - ✅ Auto-height Container (adapts to content)
  - **Beispiel:** HP: [████████░░] 80/100 (80%)
  - **Windows Editor:** Farben (Bar, Background, Text), Sizing (Width, Bar Height), Spacing (Padding, Margin), Borders (Radius, Border)
  - **Status:** ✅ COMPLETED - User verified all 11 properties visible in Inspector
  - **Bug Fixed:** WidgetManifestService.ts war nicht aktualisiert (Root Cause: Anwendungsarchitektur.json fehlte → 2h debugging)
  - **New Rules:** Rule 18 (Anwendungsarchitektur.json Pflicht) + Rule 19 (Widget 3-File-Sync)
  - **Documentation:** Complete architecture + test plan in docs/widgets/PROGRESS_BAR_WIDGET.md

- [ ] **Task W1.3:** IconButtonWidget + TriggerActionNode
  - **Details:** `Tasks/W1.3-icon-button-widget.md` / `prompts/widget-w1.3-icon-button.md`  
  - **Zweck:** Icon + Tooltip + Click Action als **LAYOUT-WIDGET**
  - **Pattern:** Action-Trigger Pattern für Game Actions
  - **WICHTIG:** Dies ist ein **LAYOUT-WIDGET**, NICHT Funktions-Widget!
  - **Komponenten:**
    - IconButtonWidget (Interactive UI) - **100% im Windows Editor designbar**
    - TriggerActionNode (Action Logic)
    - Icon Library Integration  
    - Tooltip System
  - **Beispiel:** ⚔️ Attack, 🛡️ Defend, 🔄 Reset, 💰 Shop
  - **Inspector Properties:** NUR `nodeId`, `iconUrl`, `tooltipText`, `actionType`
  - **Windows Editor:** Button-Größe, Icon-Größe, Farben, Hover-Effects, etc.
  - **Status:** ⏳ PLANNED

- [ ] **Task W1.3.5:** NodeIntegrationService (KRITISCH - DRY Refactoring) ⏳ HIGH PRIORITY
  - **Details:** `docs/PLANNING_NODE_INTEGRATION_SERVICE.md`
  - **Zweck:** Auslagern wiederkehrender Node-Integration Logic in wiederverwendbaren Service
  - **Problem:** 3-Mode System wird in jedem Widget dupliziert (StatDisplay, ProgressBar, PercentageDisplay)
  - **Lösung:** Service-Layer für Node-Connection Logic + Property Templates
  - **Komponenten:**
    - `NodeIntegrationService.ts` - Runtime node connection & EventBus subscription
    - `NodePropertyTemplateService.ts` - Manifest property templates
    - `NodeValidationService.ts` - Validation rules
  - **Benefits:**
    - ✅ DRY: Keine Code-Duplikation über Widgets hinweg
    - ✅ Consistency: Einheitliches Verhalten bei allen Widgets
    - ✅ Maintenance: Bugfixes an EINER Stelle
    - ✅ Testing: Zentrale Test-Suite statt Tests in jedem Widget
  - **Migration:** StatDisplayWidget, ProgressBarWidget, PercentageDisplayWidget
  - **Documentation:** Rule 20 in GEMINI.md + API Docs in docs/services/
  - **Status:** 📋 PLANNED
  - **Priorität:** 🔥 HIGH - Verhindert Technical Debt bei weiteren Widgets
  - **Aufwand:** ~8h (Implementation + Migration + Testing + Documentation)

 - [ ] **Task W1.3.6:** InspectorSchemaService (Zentrale Kategorie-/Property-Gruppierung)
   - **Hintergrund:** Aktuell gruppiert `WidgetInspector` Properties ad-hoc. Legacy-Manifest Fallback führte zu fehlender "Advanced" Gruppe. Ziel: Single Source of Truth für Inspector-Mapping.
   - **Komponenten:**
     - `InspectorSchemaService.ts` (Singleton) → `buildSchema(manifest: WidgetManifest): InspectorSchema`
     - `InspectorSchema.types.ts` → Interfaces (`InspectorGroup`, `InspectorProperty`)
     - Optional: `InspectorSchemaCache.ts` für Memoization (Key = widgetId + manifest.version)
   - **Akzeptanzkriterien:**
     - Service erzeugt deterministische Reihenfolge: (Properties ohne Kategorie) → Alphabetisch gruppierte Kategorien → "Advanced" immer zuletzt.
     - Unit-Tests: 100% Coverage für Gruppenbildung (ProgressBar mit 4 Kategorien, einfache Widgets ohne Kategorien, Advanced-only Fall)
     - WidgetInspector nutzt NUR Service-Output (kein direktes `widgetDefinition.properties.map` mehr)
     - Keine Regression bei Node-Selector Spezialfällen.
   - **Risiken:** Falsche Mapping-Reihenfolge → Verwirrung bei externen Devs. → Mit Snapshot-Tests absichern.
   - **Aufwand:** ~4h (Service + Tests + Integration)
   - **Prio:** HIGH (Stabilisierung Externe Entwicklungs-UX)

 - [ ] **Task W1.3.7 (Refactor-Meta):** Legacy-Manifest Deprecation & Fallback-Removal
   - **Schritte:**
     1. Deprecation-Warnung loggen wenn Legacy genutzt wird (`console.warn('[DEPRECATED] Legacy widgetManifest usage – will be removed Phase 8')`).
     2. Audit-Script `scripts/audit-legacy-widget-manifest.ts` → listet Widgets die nur im Legacy Manifest existieren.
     3. Migration Guide `docs/refactoring/LEGACY_WIDGET_MANIFEST_MIGRATION.md`.
     4. Phase 8 Removal Task vorbereiten (geplante Löschung + Changelog Eintrag).
   - **Akzeptanzkriterien:** Kein Widget mehr ohne Self-Manifest in Registry; Build ohne Legacy Zugriff möglich per Feature-Flag `DISABLE_LEGACY_WIDGET_MANIFEST=true`.
   - **Aufwand:** ~3h
   - **Prio:** MEDIUM (Bereinigt technische Schulden)

 - [ ] **Task W1.3.8:** Jest Validation – Collision Detection Property Enforcement
   - **Ziel:** Sicherstellen, dass alle Widgets der Kategorien `Layout` & `Functional` die Property `enableCollisionDetection` (category: 'Advanced', defaultValue: false) haben.
   - **Datei:** `tests/unit/manifest/CollisionPropertyPresence.test.ts`
   - **Logik:** Iteriere `WidgetRegistry.getAllManifests()` → filter by category in ['Layout','Functional'] → Erwartung: `properties.some(p => p.name==='enableCollisionDetection' && p.category==='Advanced')`.
   - **Fehlerausgabe:** Detaillierte Liste fehlender Widgets mit Vorschlag Code-Snippet.
   - **Akzeptanzkriterien:** Test schlägt fehl wenn ein zukünftiges Widget Property vergisst → Frühwarnsystem für Externe Contributor PRs.
   - **Aufwand:** ~1h
   - **Prio:** HIGH (Qualitätssicherung)

 - [ ] **Task W1.3.9:** Dokumentation – Inspector & Manifest Category Guidelines Update
   - **Dateien:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md`, `docs/services/COLLISION_DETECTION_SERVICE.md`, NEU: `docs/inspector/INSPECTOR_SCHEMA_GUIDE.md`.
   - **Inhalte:**
     - Kategorie-Konventionen: "Advanced" nur für funktionale/non-design Eigenschaften (z.B. enableCollisionDetection)
     - Keine Vermischung von Design-Styles und Funktion in einer Gruppe
     - Beispiel Vorher/Nachher ProgressBar Mapping
     - Externe Developer Checklist (Properties: description, defaultValue, category optional aber empfohlen)
   - **Akzeptanzkriterien:** Alle Beispiele konsistent; Link aus Guidelines zur Schema Guide; Referenz auf Validation-Test.
   - **Aufwand:** ~2h
   - **Prio:** MEDIUM

 - [ ] **Task W1.3.10:** Performance Review & Caching (InspectorSchema)
   - **Metrik:** Zeit für Rendering 10 Widgets nacheinander (Baseline vs. mit Cache) → Ziel < 5% Abweichung.
   - **Implementierung (optional, nur falls nötig):** In-Memory LRU Cache (max 50 Einträge) mit Eviction Log.
   - **Akzeptanzkriterien:** Kein sichtbarer Lag beim schnellen Selektieren von Widgets.
   - **Aufwand:** ~2h (Messung + ggf. Cache)
   - **Prio:** LOW (Nur falls Performance-Probleme auftreten)

 - [ ] **Task W1.3.11:** Externe Entwickler – Manifest Category Best Practices
   - **Datei:** Ergänzung in `EXTERNAL_DEVELOPER_GUIDE.md` Abschnitt "Widget Manifest".
   - **Bullet Points:**
     - Vermeide generische Kategorien ("Misc")
     - Nutze sprechende Kategorien ("Display", "Node Integration", "Advanced")
     - Max 7 Kategorien pro Widget (UX-Overload vermeiden)
     - Pflichtfelder: name, type, label, defaultValue, description
   - **Aufwand:** ~1h
   - **Prio:** LOW-MEDIUM


- [ ] **Task W1.3.7:** Windows Editor - Window/Popup Storage System ⏳ PLANNED
  - **Details:** `Tasks/W1.3.7-window-popup-storage.md`
  - **Zweck:** Speicher-Logik für EmptyWindow/EmptyPopup - Design im Windows Editor (DESIGNER), Laden im UI Editor (COMPOSER)
  - **WICHTIG:** Windows Editor = DESIGNER (Einzelelemente designen), UI Editor = COMPOSER (Layout zusammensetzen)
  - **Problem:** EmptyWindow/EmptyPopup sind Platzhalter ohne Persistenz-Layer
  - **Lösung:** Per-Projekt Window/Popup Definitions in Appwrite Collection
  - **Komponenten:**
    - WindowDefinitionService.ts - CRUD für Window/Popup Designs
    - Appwrite Collection: `window_definitions` (projectId, windowId, type, widgets[], layout, styles)
    - Windows Editor: Save/Load Buttons für Window Designs (DESIGN-Phase)
    - UI Editor: Load Window Definition → Render als Widget-Container (KOMPOSITIONS-Phase)
    - EmptyWindow/EmptyPopup: Lazy-Loading via windowId Property
  - **Workflow:**
    1. Template Admin öffnet **Windows Editor (DESIGNER)**
    2. Designed Window mit einzelnen Elementen (Widgets stylen: Farben, Fonts, Spacing)
    3. Speichert als "InventoryWindow" (per-Projekt)
    4. Im **UI Editor (COMPOSER)**: EmptyWindow mit windowId="InventoryWindow" → Lädt gespeichertes Design
    5. Template Admin komponiert Layout (Sections, Columns, Widget-Platzierung)
  - **Architektur:** Widget Definition Pattern (analog zu Widget Manifest, aber projektspezifisch)
  - **Status:** ⏳ PLANNED
  - **Priorität:** 🔥 MEDIUM - Komplettiert Windows Editor Workflow
  - **Aufwand:** ~6h (Service + Collection + Editor Integration + UI Editor Load Logic)

- [ ] **Task W1.4:** Presets-as-Service (Hardcoded Widget-Templates)
  - **Details:** `Tasks/W1.4-preset-service.md` / **Prompt:** `Tasks/Prompts/W1.4_preset-service.csv`
  - **Zweck:** Template Admin kann vordefinierte Widget-Konfigurationen (Presets) auf Widgets anwenden
  - **Pattern:** Service-Layer Pattern für wiederverwendbare Widget-Designs
  - **WICHTIG:** Phase 1 = Hardcoded Presets (kein Asset/DB), UI Integration nur im Inspector
  - **Komponenten:**
    - PresetService.ts (Singleton Service mit hardcoded Presets)
    - Preset.types.ts (Interface Definition)
    - default-presets.ts (7 Presets: 3x ProgressBar, 2x StatDisplay, 2x PercentageDisplay)
    - WidgetInspector.tsx (Dropdown für Preset-Auswahl)
  - **Beispiel-Presets:** "HP Bar (Classic)", "XP Bar (Modern)", "Health Display (RPG)", "Score Display (Arcade)"
  - **Architektur:** Apply = Deep Merge (properties + styles), keine Datenbank-Abhängigkeit
  - **Zielgruppe:** Template Admin (SuperAdmin erstellt später Custom Presets als Assets)
  - **Status:** ⏳ PLANNED
  - **Priorität:** 🔥 HIGH - Verbessert Template Admin UX drastisch

**Erfolgskriterien Phase 1:**
- [ ] Widget ↔ Node Kommunikation für alle 3 Widgets funktional
- [ ] **ALLE Widgets sind LAYOUT-Widgets (100% Windows Editor designbar)**
- [ ] **Inspector zeigt NUR funktionale Properties (nodeId, etc.)**
- [ ] Development Guidelines v1.0 dokumentiert mit klarer Widget-Typ-Definition
- [ ] EventBus Pattern etabliert und wiederverwendbar
- [ ] 3 Basis-Widgets produktiv für Template Admins einsetzbar

---

## 📋 Phase 2: Entity Management (GEPLANT)

**Ziel:** CRUD für einzelne Game Entities - Database Integration

### Priorität 2: Database-Connected Widgets

- [ ] **Task W2.1:** EntityListWidget + QueryEntitiesNode
- [ ] **Task W2.2:** EntityFormWidget + SaveEntityNode  
- [ ] **Task W2.3:** EntityDetailWidget + LoadEntityNode

---

## 📋 Phase 3: Multi-Entity Systems (GEPLANT)

**Ziel:** Complex Game Systems - Relationships, Batch Operations

### Priorität 3: Advanced Game Systems

- [ ] **Task W3.1:** InventoryWidget + ItemManagementNode
- [ ] **Task W3.2:** CharacterSheetWidget + StatCalculationNode
- [ ] **Task W3.3:** QuestLogWidget + QuestProgressNode

---

## 📋 Phase 0A: Advanced Editor Features (SPÄTER)

**HINWEIS:** Diese Phase kommt NACH den Basis-Widgets, da erst das Foundation-System etabliert sein muss.

### Editor-Verbesserungen für Template Admins

- [ ] **Task 236:** Task-List Widget (Erweitert)
  - Wiederverwendbares Task-Listen-Widget 
  - **Komponenten:** Functional + Visual Widget, Inspector Properties
  - Mod-spezifisches Design im Windows Editor

- [ ] **Task 237:** User-Profil Widget  
  - User-Daten Display: Level, XP, Achievements
  - **Komponenten:** User-Daten Context, Visual Customization
  - Avatar, Stats, Progress Bars (anpassbar)

- [ ] **Task 238:** Navigation Widget
  - Konfigurierbare Navigation für Mod-Bereiche  
  - **Komponenten:** Menu-Items, Routing-Logik, Icon System
  - Horizontal/Vertical Layout Options

- [ ] **Task 239:** Dashboard-Stats Widget
  - Generisches Widget für Zahlen/Statistiken
  - **Komponenten:** Daten-Quellen, Chart Types, Refresh Logic  
  - Cards, Charts, Icons (flexibel gestaltbar)

**Begründung für Reihenfolge:**
1. **Erst:** Basis Widget-Node Pattern etablieren (Phase 1)
2. **Dann:** Database Integration Pattern (Phase 2)  
3. **Dann:** Complex Systems Pattern (Phase 3)
4. **Zuletzt:** Advanced Editor Features (Phase 0A)

---

## 🚀 NÄCHSTE SCHRITTE

**JETZT STARTEN:**
1. **Task W1.1:** StatDisplayWidget + CalculateStatNode
   - Foundation für alle weiteren Widgets
   - Etabliert das Basis-Pattern für Widget-Node-Communication
   - Template Admins können erste Game Stats anzeigen

**DANACH:**
2. **Task W1.2:** ProgressBarWidget (Visual Feedback)
3. **Task W1.3:** IconButtonWidget (Action Triggers)
4. **Evaluation:** Pattern Review und Guidelines Update

---

**Letzte Aktualisierung:** November 11, 2025  
**Phase 0 Abschluss:** November 11, 2025 - Widget-Node-Integration + Live-Preview System KOMPLETT  
**Phase 1 Start:** November 11, 2025 - Basis-Komponenten für Game Systems

---

## 🎉 MILESTONE: NodeRegistry Self-Manifest System KOMPLETT (2025-11-13)

**Status:** ✅ **VOLLSTÄNDIG ABGESCHLOSSEN**

### Implementierte Komponenten:
- ✅ **NodeRegistry Service** (`src/core/services/NodeRegistry.ts`) - Analoges Pattern zu WidgetRegistry
- ✅ **Self-Manifest Integration** - Alle 13 Nodes haben NODE_MANIFEST + Auto-Registration
- ✅ **Kategorisierung:** Math (1), Data (3), Action (6), Logic (1), Event (2)
- ✅ **Automatisierte Scripts:**
  - `scripts/add-node-manifests.ts` - Batch-Integration der ersten 6 Nodes
  - `scripts/add-extended-node-manifests.ts` - ECS/Entity-Nodes (7 Nodes)
  - `scripts/check-node-registry.ts` - Einzelne Node-Verifizierung
  - `scripts/node-registry-full-report.ts` - Vollständiger Kategorie-Report

### Registrierte Nodes (13 Total):

**Math (1):**
- AddNode - Addition von zwei Zahlen

**Data (3):**
- CalculateStatNode - Stat-Berechnung mit Modifier
- CounterNode - Einfacher Zähler mit EventBus
- GetComponentValueNode - ECS Component-Wert abrufen

**Action (6):**
- CreateEntityActionNode - Entity aus Template erstellen
- CreateTaskNode - Task in Database erstellen
- DestroyEntityActionNode - Entity zerstören
- LogoutNode - User-Logout via EventBus
- ModifyHealthActionNode - Health-Wert ändern
- SetComponentValueNode - ECS Component-Wert setzen

**Logic (1):**
- IfElseNode - Bedingter Flow-Branch

**Event (2):**
- OnCollisionEventNode - Kollisions-Detektion
- OnKeyPressEventNode - Tastatur-Event


### Build Status:
- ✅ Production Build erfolgreich (6.62s)
- ✅ 839 Module transformiert
- ✅ Built in 6.62s, 0 errors
- ⚠️ Warnings: Dynamic imports (harmlos, kein Breaking Change)

### Dokumentation:
- ✅ `Anwendungsarchitektur.json` aktualisiert (NodeRegistry Eintrag)
- ✅ Self-Manifest Pattern dokumentiert (`src/core/types/SelfManifest.ts`)
- ✅ Alle Node-Files haben JSDoc + Port-Definitionen

### Nächste Schritte:
- [ ] nodeFactory.ts Migration auf NodeRegistry (REMOVE hardcoded node list)
- [ ] NodeLibraryPanel Integration (getAllManifests statt DB-Query)
- [ ] Inspector: Node-Properties aus Manifest-Definition
- [ ] Documentation: `docs/NODE_REGISTRY_ARCHITECTURE.md`

---

## 🔄 Phase 0: Widget-Node-Integration (IN PROGRESS)

**Ziel:** Template Admins können Widgets MIT Nodes verbinden (im Editor!)

---

### ✅ P0.1: Node-Config Panel (COMPLETED)

- [x] **Task 240:** WidgetInspector erweitern - Node Configuration Section
  - **Details:** `Tasks/240-node-config-panel.md`
  - **Prompt:** `Tasks/Prompts/240-node-config-panel.csv`
  - **Datei:** `src/core/ui/WidgetInspector.tsx`
  - **Änderungen:**
    - ⚡ Node Configuration Section hinzugefügt
    - nodeId Dropdown (Select which Node)
    - Warning Box wenn keine Node verbunden
    - Info-Text für Template Admins
  - **Test:** Button "Test Node-Config UI" in SystemTestPanel
  - **Dokumentation:** `docs/features/NODE_CONFIG_PANEL.md`

---

### ✅ P0.2: Event-Binding System UI (COMPLETED)

- [x] **Task 241:** WidgetInspector erweitern - Event Bindings Section
  - **Details:** `Tasks/241-event-binding-ui.md`
  - **Prompt:** `Tasks/Prompts/241-event-binding-ui.csv`
  - **Datei:** `src/core/ui/WidgetInspector.tsx`
  - **Änderungen:**
    - 🔗 Event Bindings Section (conditional render)
    - onClick Action Dropdown (increment, decrement, toggle, reset)
    - onChange Action Dropdown (update-value, validate, save)
    - Info-Box mit EventBus-Pattern-Anzeige
  - **Test:** Button "Test Event-Binding UI" in SystemTestPanel
  - **Dokumentation:** `docs/features/EVENT_BINDING_SYSTEM.md`

---

### ✅ P0.3: Feature-Toggle System UI (COMPLETED)

- [x] **Task 242:** WidgetInspector erweitern - Widget Features Section
  - **Details:** `Tasks/242-feature-toggle-ui.md`
  - **Prompt:** `Tasks/Prompts/242-feature-toggle-ui.csv`
  - **Datei:** `src/core/ui/WidgetInspector.tsx`
  - **Änderungen:**
    - ✨ Widget Features Section (conditional render)
    - Dynamische Checkboxen aus widgetDefinition.features
    - enable_* Properties für Widget-Features
    - Info-Box für Template Admins
  - **Test:** Button "Test Feature-Toggle UI" in SystemTestPanel
  - **Dokumentation:** `docs/features/FEATURE_TOGGLE_SYSTEM.md`

---

### 🔄 P0.4: Beispiel-Widget MIT Node (IN PROGRESS)

- [ ] **Task 243:** CounterNode implementieren
  - **Details:** `Tasks/243-counter-node.md`
  - **Prompt:** `Tasks/Prompts/243-counter-node.csv`
  - **Datei:** `src/core/library/CounterNode.ts` (NEU)
  - **Zweck:** Logic Layer für Click Counter
  - **Features:**
    - State Management (private count: number)
    - EventBus Listeners (node:increment, node:decrement, node:reset, node:get-value)
    - EventBus Publishers (node:value)
    - cleanup() Methode
  - **Test:** Button "Test CounterNode" in SystemTestPanel
  - **Dokumentation:** JSDoc im Code + `docs/nodes/COUNTER_NODE.md`

- [ ] **Task 244:** ClickCounterWidget implementieren
  - **Details:** `Tasks/244-click-counter-widget.md`
  - **Prompt:** `Tasks/Prompts/244-click-counter-widget.csv`
  - **Datei:** `src/core/ui/widgets/ClickCounterWidget.tsx` (NEU)
  - **Zweck:** UI Layer für Click Counter
  - **Features:**
    - Props Interface (nodeId, onClickAction, enable_*, styles)
    - useState für count
    - useEffect für EventBus Subscription
    - Style Flattening
    - Conditional Rendering (Features)
    - Warning wenn nodeId fehlt
  - **Test:** Button "Test ClickCounterWidget" in SystemTestPanel
  - **Dokumentation:** `docs/widgets/CLICK_COUNTER_WIDGET.md`

- [ ] **Task 245:** ClickCounter Widget-Manifest & Registry
  - **Details:** `Tasks/245-click-counter-manifest.md`
  - **Prompt:** `Tasks/Prompts/245-click-counter-manifest.csv`
  - **Änderungen:**
    - Widget Manifest in DB (WIDGETS Collection)
    - features Array definieren
    - configSchema definieren
    - componentRegistry erweitern (UIEditorPanel.tsx)
    - node-manifest.json erweitern
  - **Test:** Button "Test ClickCounter Integration" in SystemTestPanel
  - **Dokumentation:** `docs/examples/CLICK_COUNTER_EXAMPLE.md`

---

### 📋 P0.5: Live-Preview System (PLANNED)

- [ ] **Task 246:** EventBus Live-Logging System
  - **Details:** `Tasks/246-eventbus-logging.md`
  - **Prompt:** `Tasks/Prompts/246-eventbus-logging.csv`
  - **Zweck:** EventBus-Events in DevTools sichtbar machen
  
- [ ] **Task 247:** Widget Hot-Reload System
  - **Details:** `Tasks/247-widget-hot-reload.md`
  - **Prompt:** `Tasks/Prompts/247-widget-hot-reload.csv`
  - **Zweck:** Widget-Änderungen ohne Full Reload

- [ ] **Task 248:** Node-Execution Visualization
  - **Details:** `Tasks/248-node-execution-viz.md`
  - **Prompt:** `Tasks/Prompts/248-node-execution-viz.csv`
  - **Zweck:** Node-State Inspector & Breakpoints

---

### 📋 P0.6: Logic Graph Editor - Connection System (COMPLETED ✅)

**Ziel:** Template Admins können Nodes MANUELL verbinden (Drag & Drop Connections)

- [x] **Task 5:** ConnectionValidator Service + Smart Filtering
  - **Status:** ✅ COMPLETED (2025-11-18)
  - **Zweck:** Port-Type-Validation für Node-Connections
  - **Features:**
    - ConnectionValidator.getInstance().canConnect(sourceType, targetType)
    - COMPATIBILITY_MATRIX (flow, number, string, boolean, entity, any)
    - Smart Filtering in ConnectionMenu (PRIMARY TYPE Logic)
    - Conditional LeftSidebar Tabs (Logic Graph = Nodes, UI Editor = Widgets)
  - **Dateien:**
    - `src/core/services/ConnectionValidator.ts`
    - `src/core/ui/graph/ConnectionMenu.tsx` (Filter Logic)
    - `src/core/ui/LeftSidebar.tsx` (Conditional Tabs)
  - **Tests:** 
    - ✅ 66/66 Unit Tests passing (`tests/unit/ConnectionValidator.test.ts`)
    - ✅ Smart Filtering funktioniert (z.B. nur Add + GetComponent für number→number)
  - **Dokumentation:** Inline TSDoc + Code Comments

- [x] **Task 6:** Manual Connection Dragging + Disconnect Features
  - **Status:** ✅ COMPLETED (2025-11-18)
  - **Zweck:** User kann Connections per Drag & Drop erstellen/löschen
  - **Features:**
    - **Manual Connection Dragging:**
      - Port MouseDown → Drag → MouseUp auf anderem Port = Connection
      - Bezier-Kurven (grün = valid, rot = invalid)
      - Real-time Validation während Drag (graph.canConnect())
      - Exact Port Position Calculation (kein y+50 approximation)
    - **Connection Disconnect:**
      - Right-Click auf Connection → Context Menu → "🔌 Disconnect"
      - 20px Hit Area (invisible wide path für einfaches Klicken)
      - Browser Context Menu disabled (onContextMenu preventDefault)
    - **Drag-to-Disconnect:**
      - Von Input Port mit Connection weg ziehen → alte Connection disconnected
      - Neuer Connection-Drag startet automatisch
    - **Node Movement:**
      - Node Header Drag → Position Update → Connections re-render
      - Cursor: grab/grabbing
      - No text selection during drag
  - **Dateien:**
    - `src/core/ui/LogicGraphPanel.tsx` (DragState, handleMouseMove mit Hit-Detection)
    - `src/core/ui/graph/Node.tsx` (Port Click + Node Drag Handlers)
    - `src/core/ui/graph/ConnectionLine.tsx` (NEW - Bezier + RMB Menu + Hit Area)
  - **Bug Fixes:**
    - ✅ Port Targeting: Closest Distance Algorithm (nicht last port in loop)
    - ✅ Visual Snap: Exact port position calculation (port index * spacing)
    - ✅ Text Selection: preventDefault + userSelect: 'none'
    - ✅ Hit Area: 20px invisible path + 2-3px visible line
  - **Tests:**
    - ✅ All Input Ports funktionieren (nicht nur erster)
    - ✅ Right-Click Disconnect funktioniert
    - ✅ Drag-to-Disconnect von Input Ports funktioniert
    - ✅ Keine Browser Context Menu
  - **Pending Features:** Siehe Subtasks unten

---

### 📋 P0.6 Subtasks: Logic Graph Editor Extensions

- [x] **Subtask 6.1:** Connection Selection + Keyboard Delete ✅ 2025-11-19
  - **Zweck:** Click Connection → Highlight → Delete/Backspace Key → Remove
  - **Features:**
    - ✅ Click auf Connection Line → selectedConnectionId state
    - ✅ Visual Feedback (highlighted stroke #4da3ff, strokeWidth 4)
    - ✅ Keyboard Listener (Delete/Backspace) → graph.removeConnection()
    - ✅ Deselect on canvas click or ESC key
  - **Dateien:** 
    - `src/core/ui/LogicGraphPanel.tsx` (selectedConnection state + keyboard handler)
    - `src/core/ui/graph/ConnectionLine.tsx` (selected prop, highlight styles)

- [x] **Subtask 6.2:** Clean Canvas Button ✅ 2025-11-19
  - **Zweck:** Alle Nodes + Connections vom Canvas entfernen
  - **Features:**
    - ✅ Button in LogicGraphPanel Toolbar: "🧽 Clean Canvas"
    - ✅ Warning Popup: "Canvas wirklich leeren? Alle Nodes und Connections werden dauerhaft entfernt."
    - ✅ Confirm → graph.nodes.clear() + graph.connections.clear()
    - ✅ Cancel → nichts passiert
  - **Dateien:**
    - `src/core/ui/LogicGraphPanel.tsx` (Button + Confirm Dialog)

- [x] **Subtask 6.3:** Node Selection + Delete (Keyboard + RMB) ✅ 2025-11-19
  - **Zweck:** Click Node → Highlight → Delete via Keyboard/RMB → Remove Node + Connections
  - **Features:**
    - ✅ Click auf Node → selectedNodeId state
    - ✅ Visual Feedback (blue border #4da3ff, strokeWidth 3)
    - ✅ Keyboard Listener (Delete/Backspace) → graph.removeNode() (cascades connections)
    - ✅ Deselect on canvas click or ESC key
    - ✅ Right-Click Context Menu: "🗑️ Delete Node" Option
    - ✅ Priority: Delete Connection first, then Node (if both selected)
  - **Dateien:**
    - `src/core/ui/graph/Node.tsx` (selected prop, onClick, RMB Context Menu, onDelete)
    - `src/core/ui/LogicGraphPanel.tsx` (selectedNodeId state, keyboard handler, Node props)

- [ ] **Subtask 6.4:** Superadmin Setting - Connection Disconnect
  - **Zweck:** Superadmin kann RMB Disconnect Feature enable/disable
  - **Features:**
    - SettingsPanel → Logic Graph Section
    - Checkbox: "Enable Connection Right-Click Menu"
    - Default: true (enabled for all users)
    - State: localStorage 'settings:connection-rmb-enabled'
    - ConnectionLine component: Read setting → conditionally show context menu
  - **Dateien:**
    - `src/core/ui/panels/SettingsPanel.tsx` (New Section)
    - `src/core/ui/graph/ConnectionLine.tsx` (Read setting)

- [x] **Subtask 6.4:** Superadmin Setting - Connection Disconnect ✅ 2025-11-19
  - **Umsetzung:**
    - Toolbar-Checkbox "RMB Disconnect" (persistiert in localStorage `settings:connection-rmb-enabled`)
    - `ConnectionLine` zeigt Kontextmenü nur wenn aktiviert
  - **Dateien:**
    - `src/core/ui/LogicGraphPanel.tsx` (Toolbar Toggle + Prop weiterreichen)
    - `src/core/ui/graph/ConnectionLine.tsx` (gating via `rmbEnabled`)

---

### 📦 P0.6.1: Node-Gruppierung (Rahmen + Label)

- [x] **Subtask 6.3.1:** Gruppen-Rahmen ziehen ✅ 2025-11-19
  - **Zweck:** Rahmen ziehen → alle innenliegenden Nodes logisch gruppieren; weißer Hintergrund; Label unten rechts mit Name + ✏️ Edit
  - **Features:**
    - Toolbar-Button „🗂 Gruppe ziehen“ (Toggle)
    - Drag auf Canvas im Gruppenmodus → erstellt Gruppe (Rect + Label)
    - Label-Klick → Modal (Name, Notiz) → Speichern
  - **Dateien:**
    - `src/core/ui/LogicGraphPanel.tsx` (Groups State, Rendering, Modal, Lasso/Group-Handler)

#### 💾 Speichern – Gruppen vs. Gesamter Canvas (Superadmin/Dev)
- Es wird zwei Speicheroptionen geben:
  1. Gruppe (nur Gruppen-Region) – NUR Superadmin/Entwickler (Sandbox), freischaltbar über Adminpanel
  2. Gesamter Canvas
- Umsetzung folgt in separatem Task (Adminpanel Toggle, Export/Import-Pipeline)

---

## Phase 1: Basis-Komponenten (Level 1)

*Bausteine für Game Systems - Single Node, kein DB*

- [ ] **Task W1.1:** StatDisplayWidget + CalculateStatNode
  - **Details:** `Tasks/W1.1-stat-display-widget.md`
  - **Prompt:** `prompts/widget-w1.1-stat-display.md`
  - **Zweck:** Einzelner Stat-Wert anzeigen (HP, Attack, etc.)
  - **Lernen:** Stat-Berechnung, Display Pattern

- [ ] **Task W1.2:** ProgressBarWidget + UpdateProgressNode
  - **Details:** `Tasks/W1.2-progress-bar-widget.md`
  - **Prompt:** `prompts/widget-w1.2-progress-bar.md`
  - **Zweck:** Fortschrittsbalken (Level, XP, HP)
  - **Lernen:** Visuelle Feedback-Komponente

- [ ] **Task W1.3:** IconButtonWidget + TriggerActionNode
  - **Details:** `Tasks/W1.3-icon-button-widget.md`
  - **Prompt:** `prompts/widget-w1.3-icon-button.md`
  - **Zweck:** Icon + Tooltip + Click Action
  - **Lernen:** Action-Trigger Pattern

**Erfolgskriterien Phase 1:**
- [ ] Widget ↔ Node Kommunikation funktioniert
- [ ] Richtlinien v0.1 dokumentiert (EventBus Pattern)
- [ ] 3 Basis-Widgets produktiv einsetzbar

---

## Phase 2: Entity Management (Level 2)

*CRUD für einzelne Game Entities*

- [ ] **Task W2.1:** ItemCardWidget + Item CRUD Nodes
  - **Details:** `Tasks/W2.1-item-card-widget.md`
  - **Prompt:** `prompts/widget-w2.1-item-card.md`
  - **DB:** ITEMS (id, name, icon, stats, type, rarity)
  - **Zweck:** Item anzeigen und bearbeiten
  - **Lernen:** Entity CRUD Pattern

- [ ] **Task W2.2:** AttributeEditorWidget + Attribute Nodes
  - **Details:** `Tasks/W2.2-attribute-editor-widget.md`
  - **Prompt:** `prompts/widget-w2.2-attribute-editor.md`
  - **DB:** CHARACTER_ATTRIBUTES
  - **Zweck:** Stat-Punkt-Verteilung
  - **Lernen:** Point-Based System, Validation

- [ ] **Task W2.3:** SkillSlotWidget + Skill Assignment Nodes
  - **Details:** `Tasks/W2.3-skill-slot-widget.md`
  - **Prompt:** `prompts/widget-w2.3-skill-slot.md`
  - **DB:** SKILLS, CHARACTER_SKILLS
  - **Zweck:** Skill zuweisen/entfernen
  - **Lernen:** Slot-Based Assignment

**Erfolgskriterien Phase 2:**
- [ ] Datenbank-Integration funktioniert
- [ ] Error Handling Pattern etabliert
- [ ] Richtlinien v0.2 (CRUD Pattern dokumentiert)

---

## Phase 3: Game Systeme mit Beziehungen (Level 3)

*Deine 4 Haupt-Requirements*

- [ ] **Task W3.1:** 🎒 Simple Inventory Widget
  - **Details:** `Tasks/W3.1-simple-inventory-widget.md`
  - **Prompt:** `prompts/widget-w3.1-inventory.md`
  - **Nodes:** GetInventory, AddItem, RemoveItem, GetItemDetails
  - **DB:** INVENTORY (characterId, itemId, quantity, slot)
  - **UI:** Grid von ItemCards, Add/Remove
  - **Lernen:** 1:N Beziehung (Character has many Items)

- [ ] **Task W3.2:** 💎 Drop Table Editor Widget
  - **Details:** `Tasks/W3.2-drop-table-editor-widget.md`
  - **Prompt:** `prompts/widget-w3.2-drop-table.md`
  - **Nodes:** CreateDrop, GetDropTable, CalculateChance, GetItemsByRarity
  - **DB:** DROP_TABLES (enemyId, itemId, chance, minQty, maxQty)
  - **UI:** Enemy Dropdown, Item Dropdown, Chance Slider, Table
  - **Lernen:** Probability System, Filtered Dropdowns

- [ ] **Task W3.3:** 👤 Character Stats Widget
  - **Details:** `Tasks/W3.3-character-stats-widget.md`
  - **Prompt:** `prompts/widget-w3.3-character-stats.md`
  - **Nodes:** GetCharacter, UpdateAttributes, CalculateDerivedStats, ValidatePoints
  - **DB:** CHARACTERS (id, name, level, attributes{})
  - **UI:** Character Dropdown, Attributes, Derived Stats, Points
  - **Lernen:** Derived Calculations, Complex State

**Erfolgskriterien Phase 3:**
- [ ] Dropdown-Populierung aus DB funktioniert
- [ ] Relations (1:N) implementiert
- [ ] Richtlinien v0.3 (Relations Pattern)

---

## Phase 4: Multi-Entity Systeme (Level 4)

*Komplexe Integration aller Systeme*

- [ ] **Task W4.1:** 🐾 Pet Management Widget (HAUPTFEATURE)
  - **Details:** `Tasks/W4.1-pet-management-widget.md`
  - **Prompt:** `prompts/widget-w4.1-pet-management.md`
  - **Nodes:** GetPlayerPets, CreatePet, UpdatePet, AssignPetSkill, SetActivePets, CalculatePetStats
  - **DB:** PETS, PET_SKILLS, PLAYER_ACTIVE_PETS
  - **UI:** 
    - Pet Collection (alle)
    - Active Slots (3x Drag&Drop)
    - Pet Details (Level, XP, Attributes, Skills)
  - **Lernen:** 
    - Multi-Entity Management
    - Active/Inactive State (max 3)
    - Nested Relations (Pet → Skills)
    - Drag & Drop

- [ ] **Task W4.2:** 🎮 Full Character Sheet Widget
  - **Details:** `Tasks/W4.2-character-sheet-widget.md`
  - **Prompt:** `prompts/widget-w4.2-character-sheet.md`
  - **Integration:** Stats + Inventory + Skills + Pets
  - **UI:** Tabs (Stats, Inventory, Skills, Pets)
  - **Lernen:** System Integration, Tab Pattern

- [ ] **Task W4.3:** ⚔️ Combat System Widget
  - **Details:** `Tasks/W4.3-combat-system-widget.md`
  - **Prompt:** `prompts/widget-w4.3-combat-system.md`
  - **Nodes:** 12+ (Damage, Turns, Loot)
  - **UI:** Battle Interface
  - **Lernen:** State Machine, Complex Logic Flow

**Erfolgskriterien Phase 4:**
- [ ] Pet System vollständig funktionsfähig (max 3 aktiv)
- [ ] Alle 4 Game Systems integriert
- [ ] Richtlinien v1.0 finalisiert
- [ ] Externes Widget-Package Import funktioniert

---

## ✅ Definition of Done (Gesamtprojekt)

- [ ] Alle 12 Widgets implementiert (4 Level × 3 Widgets)
- [ ] 4 Game Systems vollständig:
  - [ ] Drop System (W3.2)
  - [ ] Character System (W3.3 + W4.2)
  - [ ] Inventory System (W3.1)
  - [ ] Pet System (W4.1 - max 3 aktiv, Level, Attribute, Skills)
- [ ] Richtlinien v1.0 für externe Entwickler
- [ ] Windows Editor: Node-Selection funktioniert
- [ ] Dokumentation & Tutorials vollständig

---

## 📊 Metriken

**Erfolg messen:**
- Zeit pro Widget-Entwicklung (sollte sinken)
- Bugs bei neuem Widget (sollte gegen 0 gehen)
- Externe Entwickler können ohne Support entwickeln

---

## 🔗 Related Documents

- `Tasks/WIDGET_NODE_INTEGRATION_ROADMAP.md` - Detaillierter Plan
- `WIDGET_DEVELOPMENT_GUIDELINES.md` - Richtlinien (wächst mit Tasks)
- `GEMINI.md` - Task Management Prinzipien

---

---

## Phase 0: Launcher System Implementation (Mod/Template Display)

*ABGESCHLOSSEN - Archiviert für Referenz*

*Dieser Block implementiert das Launcher-System zur Anzeige und Auswahl von Templates/Mods für End-User.*

- [x] **[FEATURE]** **Task 230:** Template Manager - "Set as Default" Button **[✅ ABGESCHLOSSEN - 7/7 SCHRITTE]**
  
    - **Beschreibung:** Implementierung des "Set as Default" Buttons im Template Manager zur Zuweisung eines Standard-Launchers für neue User.
    - **Details:** File Location `Tasks/230-template-manager-set-as-default-button.md`
    - **Prompts:** `Tasks/Prompts/230-template-manager-set-as-default-button_01_schema-extension.csv`
    - **Status:** ✅ VOLLSTÄNDIG IMPLEMENTIERT - Alle Features produktionsbereit
    - **Changelog:** Siehe `changelog.md` für detaillierte Implementierungs-Historie
    - **Dokumentation:** `docs/DEFAULT_LAUNCHER_API.md`
    
  ### ✅ Alle Schritte abgeschlossen:
  - [x] **Schritt 1:** Project Schema erweitert - `isDefaultLauncher?: boolean`, `assetId?: string` in `types.ts`
  - [x] **Schritt 2:** TemplateManager UI - "Set as Default" Button mit ⭐/☆ Icons implementiert
  - [x] **Schritt 3:** Client API (`projectApiClient.ts`) + Default Launcher Modal
  - [x] **Schritt 4:** Backend vollständig implementiert:
      - `src/server/projectService.ts` - Service Layer (CRUD + Default/Live Toggle)
      - `src/server/api.ts` - 7 REST Endpunkte (/api/projects/*)
      - SuperAdmin-Validierung (optional via Header `x-admin-roles`)
      - Graceful Fallback bei fehlendem Appwrite-Attribut
      - Smoke-Test erfolgreich (5 von 5 Subtests grün)
  - [x] **Schritt 5:** User Registration Hook implementiert:
      - Auto-Zuweisung Default Launcher bei `createUser()`
      - Fehlertoleranz: User-Erstellung schlägt nicht fehl bei Zuweisung-Fehler
      - Logging: `✓ User user_123 assigned default launcher: Template Name (project_456)`
  - [x] **Schritt 6:** Visual Feedback verbessert:
      - ⭐-Badge in separater Spalte (nur bei Default)
      - Goldener Drop-Shadow-Effekt
      - Button "⭐ Default" / "☆ Set as Default" (nur für Live Templates)
  - [x] **Schritt 7:** Dokumentation & Tests:
      - API-Dokumentation: `docs/DEFAULT_LAUNCHER_API.md`
      - Smoke-Test: `230-template-manager-default-launcher-api-smoke-test`
      - Schema Setup Scripts mit Polling-Mechanismus
  - [x] **CLEANUP:** ProjectDashboard komplett entfernt (war falsche Implementierung)
  - [x] **FEATURE:** Live-Status Validierung Asset-basiert (Modal + Auto-Deaktivierung)
  - [x] **BUGFIX:** Style-Warnings behoben (SystemTestPanel, NodeLibraryPanel)
    
  ### 📦 Schema Setup:
  - **Scripts:** 
      - `scripts/update-projects-default-launcher.ts` (Standard)
      - `scripts/update-projects-default-launcher-with-wait.ts` (mit Polling, empfohlen)
  - **NPM-Befehle:**
      - `npm run setup:projects-default:wait` (empfohlen)
      - `npm run setup:projects-default` (alternativ)
  - **Was wird angelegt:**
      - Boolean Attribut `isDefaultLauncher` (default: false)
      - Index `by_default` auf `isDefaultLauncher`
    
  ### 📋 Ausstehende Schritte:
  - _Keine - Task vollständig abgeschlossen_
    
  ### ✅ Behobene Bugs:
  - [x] **[BUG-230.1]** Appwrite Schema Fehler - Gelöst durch:
      - Graceful Fallback in `projectService.getDefaultLauncher()` (Scan statt Query bei fehlendem Index)
      - Endpoint gibt nie 500, sondern `{}` zurück wenn Attribut fehlt
      - Setup-Scripts mit Polling-Mechanismus
    
  - [x] **[BUG-230.2]** Live-Status Validierung Asset-abhängig - Vollständig behoben:
      - Asset-spezifische Prüfung (ownerId + assetId)
      - Modal-Popup statt window.confirm
      - Automatische Deaktivierung bei Konflikt
    
  ### 📝 Implementierungs-Details (Final):
  - **Neue Dateien:**
      - `src/server/projectService.ts` - Backend Service Layer
      - `src/server/api.ts` - REST Endpoints erweitert (Zeilen 182-290)
      - `src/core/services/projectApiClient.ts` - Frontend Client
      - `scripts/update-projects-default-launcher.ts` - Schema Setup
      - `scripts/update-projects-default-launcher-with-wait.ts` - Schema Setup mit Polling
      - `src/core/dev/tests.ts` - Smoke-Test `testDefaultLauncherAPI`
      - `docs/DEFAULT_LAUNCHER_API.md` - Vollständige API-Dokumentation
  - **Geänderte Dateien:**
      - `src/core/data/types.ts` - Project Interface (`isDefaultLauncher`, `assetId`)
      - `src/core/ui/admin/TemplateManager.tsx` - UI + Modals + Badge + Validierung
      - `src/server/userService.ts` - User Registration Hook (Zeilen 98-157)
      - `index.tsx` - handleRunTests Callback für SystemTestPanel
      - `vite.config.ts` - Proxy für /api und /health
      - `package.json` - NPM Scripts für Schema Setup
  - **Entfernte Dateien:**
      - `src/core/ui/ProjectDashboard.tsx` (600+ Zeilen)
      - `src/core/ui/styles/project-dashboard.css`
  - **Build Status:** ✅ Erfolgreich, keine Errors
  - **Test Status:** ✅ Smoke-Test grün (All 5 Subtests passed)
  - **Build Status:** ✅ Erfolgreich, keine Errors
  - **Test Status:** ✅ Smoke-Test grün (Health + Projects List + Default Endpoint)

- [x] **[WIDGET]** **Task 231:** Template Funktions Widget erstellen **⚠️ FEHLKONZEPTION**
  
    - **Beschreibung:** Erstellung eines funktionalen Template Display Widgets ohne DIV-Struktur für die Logik-Ebene.
    - **Details:** File Location `Tasks/231-template-funktions-widget-erstellen.md`
    - **Prompts:** `Tasks/Prompts/231-template-funktions-widget-erstellen_01_widget-component.csv`
    - **Abhängigkeit:** Task 230 sollte abgeschlossen sein
    - **Status:** ⚠️ **FEHLKONZEPTION IDENTIFIZIERT** (2025-11-08)
    - **Problem:** Task implementiert Template-Display als **Editor-Widget** zum Laden von Projekten. Laut Technischem Konzept (Kapitel II + IX) sollte Template Display Teil des **Launcher-Systems für End-User** sein, nicht des Editors.
    - **Implementiert (falsch):**
      - Functional Widget `TemplateDisplayWidget.tsx` (LOGIC_ONLY)
      - Context `TemplateDisplayContext` (templates, activeTemplate, randomMode, rotationInterval)
      - Props: `windowDesignId`, `selectedTemplateId`, `randomMode`, `rotationInterval`
      - Rotation mit Clamp (3–300s)
      - Editor-Wrapper: `TemplateDisplayFunctionalEditorWrapper.tsx`
      - Manifest-Eintrag: `template-display-functional`
    - **Korrekte Konzeption:** Template Display = Mod-Galerie im **Launcher** (End-User App), zeigt Live-Templates die der User **starten** kann (nicht im Editor laden)
    - **Next Steps:** Siehe neue Task-Serie 236+ für Launcher-System

- [x] **[WIDGET]** **Task 232:** Template Visuelles Widget mit Windows Editor Integration **⚠️ FEHLKONZEPTION**
  
    - **Beschreibung:** Umsetzung der Präsentations-/Darstellungsebene (StandardWidget) für das Template Display gemäß Guideline GFS-GUI-001.
    - **Details:** File Location `Tasks/232-template-visuelles-widget-windows-editor.md`
    - **Prompts:** `Tasks/Prompts/232-template-visuelles-widget-windows-editor_01_div-structure.csv`
    - **Abhängigkeit:** Task 231
    - **Status:** ⚠️ **FEHLKONZEPTION IDENTIFIZIERT** (2025-11-08)
    - **Problem:** Selbes Problem wie Task 231 - Widget für Editor statt Launcher
    - **Implementiert (falsch):**
      - Visual Widget: `TemplateDisplayVisualWidget.tsx` mit CSS Module
      - CSS Module: `TemplateDisplayVisualWidget.module.css` inkl. Variablen
      - Fallback-Konstante: `DEFAULT_LAUNCHER_IMAGE`
      - Responsive Width, Rotation Badge, Action Buttons
      - CSS Variable Mapping Hook: `useTemplateDisplayStyles`
      - Image Error Handling
    - **Korrekte Konzeption:** Diese Komponenten gehören zum **Launcher UI**, nicht zum Editor
    - **Code-Wiederverwendung:** Teile können für Launcher-Mod-Galerie umgenutzt werden
    - **Next Steps:** Siehe Task 236+ für Launcher-UI-Komponenten

- [x] **[INSPECTOR]** **Task 233:** Widget Inspector Properties für Template Display Widget **⚠️ FEHLKONZEPTION**
  
    - **Beschreibung:** Implementierung der Inspector-Properties: Template Selector, Random Mode, Auto-Rotation.
    - **Details:** File Location `Tasks/233-widget-inspector-properties-template-display.md`
    - **Prompts:** `Tasks/Prompts/233-widget-inspector-properties-template-display_01_interface.csv`
    - **Abhängigkeit:** Task 232
    - **Status:** ⚠️ **FEHLKONZEPTION IDENTIFIZIERT** (2025-11-08)
    - **Problem:** Inspector für falsches Konzept (Editor-Widget statt Launcher-Komponente)
    - **Implementiert (unnötig):**
      - Template Selector Component: `src/core/ui/inputs/TemplateSelector.tsx`
      - WidgetInspector Integration für 'template-selector' Type
      - Manifest Update, Conditional Logic
    - **Korrekte Konzeption:** Launcher-Mod-Galerie braucht KEINE Inspector-Properties (ist keine editierbare Komponente im Template Admin Editor)
    - **Next Steps:** Code kann gelöscht oder für anderen Zweck umgenutzt werden

---

## 🔄 Phase 0 KORREKTUR: Widget-System (Editor-Widgets für Template Admins)

**HINWEIS:** Tasks 231-233 waren RICHTIG als Widget-Implementierung, aber FALSCH benannt ("Template Display"). Diese Widgets sind für MOD-ENTWICKLUNG im Editor, NICHT für den Launcher.

**KORREKTES Verständnis:**
- **GameForge Studio = Editor** (für Template Admins zum Mod-Erstellen)
- **Launcher = End-User App** (separate Anwendung, später entwickelt)
- **Widgets = UI-Komponenten** die Template Admin in Mods einbaut (z.B. Task-Liste, Profil, Logout)

### Phase 0A: Core Widget-System (Editor-Komponenten)

- [ ] **[WIDGET]** **Task 236:** Task-List Widget (Funktional + Visuell)
  
    - **Beschreibung:** Wiederverwendbares Task-Listen-Widget für Mod-Entwicklung
    - **Komponenten:**
      - **Functional Widget:** Lädt Tasks, Filterung, Context Provider
      - **Visual Widget:** Darstellung, Design im Windows Editor anpassbar
      - **Inspector Properties:** Filter-Optionen, Sortierung, Ansichts-Modus
    - **Workflow:**
      1. Template Admin zieht Widget in UI Editor
      2. Template Admin designt im Windows Editor (Farben, Layout, Fonts)
      3. Design wird **pro Mod gespeichert** (nicht global)
    - **Technisches Konzept Referenz:** Kapitel VI (UI/UX-Abstraktion)
    - **Status:** ⏳ PENDING

- [ ] **[WIDGET]** **Task 237:** User-Profil Widget (Funktional + Visuell)
  
    - **Beschreibung:** Anzeige von User-Daten, Level, XP, Achievements
    - **Komponenten:**
      - **Functional Widget:** Lädt User-Daten aus Appwrite/Context
      - **Visual Widget:** Avatar, Stats, Progress Bars (anpassbar im Windows Editor)
      - **Inspector Properties:** Welche Stats anzeigen, Compact/Full Mode
    - **Mod-spezifisch:** Jeder Mod kann Widget anders stylen
    - **Beispiel:** 
      - Mod A: Blaues Theme, große Avatar-Darstellung
      - Mod B: Minimalistisch, nur Level + XP Bar
    - **Status:** ⏳ PENDING

- [ ] **[WIDGET]** **Task 238:** Navigation Widget (Menu/Sidebar)
  
    - **Beschreibung:** Konfigurierbare Navigation für Mod-Bereiche
    - **Komponenten:**
      - **Functional Widget:** Menu-Items, Routing-Logik
      - **Visual Widget:** Horizontal/Vertical Layout, Icons, Labels
      - **Inspector Properties:** Menu-Items definieren, Icons wählen, Position
    - **Windows Editor:** Template Admin designt Aussehen pro Mod individuell
    - **Status:** ⏳ PENDING

- [ ] **[WIDGET]** **Task 239:** Dashboard-Stats Widget (Metriken-Anzeige)
  
    - **Beschreibung:** Generisches Widget für Zahlen/Statistiken
    - **Komponenten:**
      - **Functional Widget:** Daten-Quelle (API/Context), Berechnungen
      - **Visual Widget:** Cards, Charts, Icons (flexibel gestaltbar)
      - **Inspector Properties:** Metrik-Typ, Daten-Quelle, Refresh-Interval
    - **Wiederverwendbarkeit:** Selbes Widget für Tasks, XP, Währung, etc.
    - **Design:** Komplett individuell pro Mod im Windows Editor
    - **Status:** ⏳ PENDING

### Phase 0B: Launcher-System (End-User Application - SPÄTER)

**WICHTIG:** Launcher ist SEPARATE Anwendung, NICHT Teil des Editors!

- [ ] **[LAUNCHER]** **Task 240:** Launcher-Architektur & Routing
  
    - **Beschreibung:** Grundstruktur der End-User Application
    - **Komponenten:**
      - Routing-System (Mod-Galerie → Mod-Execution)
      - Authentication-Integration
      - Mod-Isolation (Context pro Mod)
    - **NICHT im Editor:** Launcher ist eigene App (separater Entry Point)
    - **Technisches Konzept Referenz:** Kapitel II.3, IX
    - **Status:** ⏳ PENDING (nach Widget-System)

- [ ] **[LAUNCHER]** **Task 241:** Launcher Mod-Galerie UI
  
    - **Beschreibung:** End-User sieht verfügbare Mods
    - **Features:**
      - Grid/Card View aller Live-Mods
      - Launch Button pro Mod
      - Default-Launcher Markierung (Task 230 Integration)
      - Filter/Suche
    - **KEIN Editor-Widget:** Fest in Launcher-App integriert
    - **Status:** ⏳ PENDING

- [ ] **[LAUNCHER]** **Task 242:** Gamification Layer (Launcher-übergreifend)
  
    - **Beschreibung:** XP, Level, Achievements über alle Mods hinweg
    - **Komponenten:**
      - Shared Data Layer (`launcher_stats` Collection)
      - System-Nodes für Mod→Launcher Kommunikation
      - Globales Inventar
    - **Technisches Konzept Referenz:** Kapitel IX (Interaktion Protokoll)
    - **Status:** ⏳ PENDING

- [ ] **[LAUNCHER]** **Task 243:** Mod-Execution Runtime
  
    - **Beschreibung:** Lädt und führt Mods in isoliertem Context aus
    - **Features:**
      - Mod-Loading (JSON → React Components)
      - Context Isolation zwischen Mods
      - Shared Services (Auth, Data, Events)
      - Back-to-Launcher Navigation
    - **Status:** ⏳ PENDING

---

- [x] **[WIDGET]** **Task 234:** Logout Button Widget **[✅ ABGESCHLOSSEN - 7/7 SCHRITTE]**
  
    - **Beschreibung:** Implementierung eines Logout Button Widgets zur Integration in Templates (Launcher).
    - **Details:** File Location `Tasks/234-logout-button-widget.md`
    - **Prompts:** `Tasks/Prompts/234-logout-button-widget_01_component.csv`
    - **Status:** ✅ VOLLSTÄNDIG IMPLEMENTIERT
    
  ### ✅ Alle Schritte abgeschlossen:
  - [x] **Schritt 1:** Widget Component - LogoutButton.tsx mit Auth Integration ✅
  - [x] **Schritt 2:** Auth.logout() Integration - Logout-Logik mit Error Handling ✅
  - [x] **Schritt 3:** CSS Module - `LogoutButton.module.css` mit CSS Variablen ✅
  - [x] **Schritt 4:** Inspector Properties - ILogoutButtonProps Interface ✅
  - [x] **Schritt 5:** Inspector Integration - CSS Variable Mapping Hook ✅
  - [x] **Schritt 6:** Widget Manifest Update - Eintrag in WidgetManifestService.ts ✅
  - [x] **Schritt 7:** Optional: Confirmation Dialog - "Are you sure?" Modal ✅
    
  ### 📝 Implementierungs-Details:
  - **Neue Dateien:**
      - `src/core/ui/widgets/LogoutButton.tsx` - Widget Component mit Auth Integration
      - `src/core/ui/widgets/LogoutButton.module.css` - CSS Module mit Variablen
      - `src/core/ui/hooks/useLogoutButtonStyles.ts` - CSS Variable Mapping Hook
  - **Geänderte Dateien:**
      - `src/core/services/WidgetManifestService.ts` - Widget-Eintrag (logout-button)
      - `src/core/ui/UIEditorPanel.tsx` - Component Registry + Import
      - `src/core/ui/WidgetInspector.tsx` - Cleanup (TemplateSelector Import entfernt)
  - **Features:**
      - AuthContext Integration (`logout()` + Error Handling)
      - 3 Button Styles: Primary (Blau), Secondary (Grau), Danger (Rot)
      - 3 Größen: Small, Medium, Large
      - Optional: Confirmation Dialog vor Logout
      - Icon toggle (🚪)
      - Loading State während Logout
      - Error Display bei Fehlern
  - **Inspector Properties:**
      - `buttonText` (string) - Anpassbarer Text
      - `showIcon` (boolean) - Icon ein/aus
      - `buttonStyle` (select) - Primary/Secondary/Danger
      - `size` (select) - Small/Medium/Large
      - `showConfirmation` (boolean) - Bestätigungs-Dialog
  - **Style Groups:**
      - Appearance: backgroundColor, hoverColor, textColor, borderRadius, borderWidth
      - Typography: fontSize
  - **Build Status:** ✅ Keine Errors

- [x] **[WIDGET]** **Task 234b:** Login Button Widget **[✅ ABGESCHLOSSEN]**
  
    - **Beschreibung:** Designbares Login-Button-Widget, öffnet ein Anmelde-Modal (E-Mail + Passwort) und verwendet AuthContext.login(). Inspector reicht für das Design.
    - **Neue Dateien:**
        - `src/core/ui/widgets/LoginButton.tsx` – Widget mit Modal, E-Mail/Passwort, Fehleranzeige
        - `src/core/ui/widgets/LoginButton.module.css` – CSS Variablen + Varianten (primary/secondary/danger; sizes)
        - `src/core/ui/hooks/useLoginButtonStyles.ts` – Mapping Inspector → CSS Custom Properties
    - **Geänderte Dateien:**
        - `src/core/services/WidgetManifestService.ts` – Manifest-Eintrag `login-button`
        - `src/core/ui/UIEditorPanel.tsx` – Registry-Eintrag `login-button`
    - **Inspector Properties:**
        - `buttonText` (string), `showIcon` (boolean), `buttonStyle` (select), `size` (select)
    - **Style Groups:**
        - Appearance: backgroundColor, hoverColor, textColor, borderRadius, borderWidth
        - Typography: fontSize
    - **Build Status:** ✅ Keine Errors (nach Implementierung überprüft)

- [x] **[ARCHITECTURE]** **Task 234c:** LogoutNode + Generic ButtonWidget System **[✅ ABGESCHLOSSEN - 8/8 SCHRITTE]**
  
    - **Beschreibung:** Architektur-Korrektur basierend auf User-Feedback - Logout als Node (nicht Widget), generischer Button mit Targeting-System.
    - **Details:** File Location `Tasks/234c-logout-node-generic-button.md`
    - **Status:** ✅ VOLLSTÄNDIG IMPLEMENTIERT
    
  ### ✅ User-Korrekturen umgesetzt:
  - ✅ **"Logout ist eine Node!"** - LogoutNode mit SuperAdmin-Only Flag erstellt
  - ✅ **"Button ist ein Standart Widget"** - Generic ButtonWidget mit Bild/CSS-Anpassung
  - ✅ **"Ansteuern im Inspector"** - targetType Property (node/window/popup/none) + targetId
  - ✅ **"Fenster und Popups im Windows Editor"** - EmptyWindow/EmptyPopup Platzhalter erstellt
  - ✅ **"Per-Projekt gespeichert"** - Design-Konzept dokumentiert (Windows Editor Future Feature)
  
  ### ✅ Implementierte Komponenten:
  
  1. **LogoutNode (Node-System):**
     - Datei: `src/core/graph/nodes/LogoutNode.ts`
     - Type: NodeBase extension, superAdminOnly flag
     - EventBus: Subscribes `node:trigger:${nodeId}`, publishes `auth:logout`
     - Ports: exec_in (flow), exec_out (flow), success_out (boolean), error_out (string)
     - Registry: nodeFactory.ts updated
  
  2. **ButtonWidget (Generic Widget):**
     - Datei: `src/core/ui/widgets/ButtonWidget.tsx` + CSS Module
     - Properties: label, imageUrl, imagePosition, targetType, targetId, buttonStyle, size, disabled
     - Targeting: node/window/popup/none via EventBus
     - Styles: 5 Varianten (primary/secondary/success/danger/warning), 3 Größen
  
  3. **Window/Popup Templates:**
     - `src/core/ui/widgets/EmptyWindow.tsx` - Platzhalter für Windows Editor
     - `src/core/ui/widgets/EmptyPopup.tsx` - Platzhalter für Windows Editor
     - Konzept: Design im Windows Editor (per-Projekt), Future Implementation
  
  4. **Manifest & Registry:**
     - WidgetManifestService.ts: 'button', 'empty-window', 'empty-popup' entries
     - UIEditorPanel.tsx: componentRegistry aktualisiert
     - Alte Login/Logout-Button Einträge ENTFERNT (Cleanup abgeschlossen)
  
  5. **Cleanup:**
     - Gelöscht: LoginButton.tsx/module.css, LogoutButton.tsx/module.css (6 Dateien)
     - Manifest: Alte 'logout-button'/'login-button' Einträge entfernt
  
  ### 📝 EventBus Architektur:
  - `node:trigger:${nodeId}` - Button → Node communication
  - `auth:logout` - Node → AuthContext (Subscription ausstehend)
  - `window:open` - Button → Window system (Future)
  - `popup:open` - Button → Popup system (Future)
  
  ### 📋 Ausstehende Schritte:
  - [ ] AuthContext EventBus-Subscription für 'auth:logout' hinzufügen
  - [ ] Inspector "Ansteuern" UI-Enhancement (+ Button für Node/Window/Popup Picker)
  - [ ] Library-Kategorie "Windows/Fenster und Popups" hinzufügen
  - [ ] Windows Editor Implementation (separate Task)
  
  ### 🔧 Implementierungs-Details:
  - **Neue Dateien:**
      - `src/core/graph/nodes/LogoutNode.ts` - Node mit EventBus trigger
      - `src/core/ui/widgets/ButtonWidget.tsx` - Generic button with targeting
      - `src/core/ui/widgets/ButtonWidget.module.css` - Style variants & sizes
      - `src/core/ui/widgets/EmptyWindow.tsx` - Windows Editor placeholder
      - `src/core/ui/widgets/EmptyPopup.tsx` - Popup Editor placeholder
  - **Geänderte Dateien:**
      - `src/core/graph/nodeFactory.ts` - LogoutNode registration
      - `src/core/services/WidgetManifestService.ts` - New widgets + cleanup
      - `src/core/ui/UIEditorPanel.tsx` - Registry update + cleanup
  - **Gelöschte Dateien:**
      - LoginButton/LogoutButton widgets (6 files total)
  - **Build Status:** ✅ Erfolgreich (6.05s), keine Errors
  - **Architektur:** Button → EventBus → Node → Service Pattern etabliert

- [x] **[LIBRARY]** **Task 235:** Library Kategorie-Filter für Editoren **[✅ ABGESCHLOSSEN - 11/11 FUNKTIONEN]**
  
    - **Beschreibung:** SuperAdmins können pro Editor-Typ konfigurieren, welche Widget-Kategorien sichtbar sind. Zusätzlich: Rolle-basierte Editor-Sichtbarkeit.
    - **Details:** File Location `Tasks/235-library-kategorie-filter-fuer-editoren.md`
    - **Status:** ✅ VOLLSTÄNDIG IMPLEMENTIERT (2025-11-08)
    
  ### ✅ Implementierte Features:
  - [x] **EditorContext Types** - 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows'
  - [x] **IEditorLibraryConfig Interface** - categoryName + visibleInEditors[]
  - [x] **Appwrite Collections:**
      - `editor_library_config` - Kategorie-Sichtbarkeit pro Editor
      - `editor_visibility_config` - Editor-Sichtbarkeit pro Rolle
  - [x] **LibraryPanel Simplified Menu** - Nur Kategorien für aktuellen Editor
  - [x] **Admin Panel Integration:**
      - CategoryVisibilityManager - Alle Kategorien + alle Editoren (SuperAdmin)
      - EditorVisibilityManager - Rolle-basierte Editor-Sichtbarkeit (SuperAdmin/Admin)
  - [x] **MainViewTabs Filtering** - Lädt Configs aus DB, filtert sichtbare Tabs
  - [x] **Save Button mit Cooldown** - 30 Sekunden Wartezeit nach Speichern
  - [x] **Rollenhierarchie:**
      - SuperAdmin: Konfiguriert alle 3 Rollen (inkl. eigene)
      - Admin: Konfiguriert nur Moderator
      - Moderator: Nutzung (keine Admin-Rechte)
  - [x] **User-Rolle entfernt** - Keine Editor-Zugriffe für normale User
  - [x] **Auto-Switch bei verstecktem Tab** - Wechselt zu erstem verfügbaren Editor
  
  ### 📝 Implementierte Dateien:
  - **Neue Dateien:**
      - `src/core/ui/admin/CategoryVisibilityManager.tsx` - Grid mit Kategorie-Karten
      - `src/core/ui/admin/EditorVisibilityManager.tsx` - Rolle-basierte Config
      - `scripts/setup-editor-library-config.ts` - Appwrite Collection Setup
      - `scripts/setup-editor-visibility-config.ts` - Rolle-Visibility Setup
  - **Geänderte Dateien:**
      - `src/core/data/types.ts` - IEditorLibraryConfig Interface
      - `src/core/data/dataService.ts` - Collection Constants
      - `src/core/ui/LibraryPanel.tsx` - Simplified Menu (nur aktueller Editor)
      - `src/core/ui/admin/AdminDashboard.tsx` - "Categories" + "Editors" Tabs
      - `index.tsx` - MainViewTabs mit DB-Filter-Logik
      - `package.json` - Setup Scripts
      - `scripts/schema.ts` - Dokumentation
  
  ### 🔧 Setup Commands:
  ```bash
  npm run setup:editor-library-config
  npm run setup:editor-visibility-config
  ```
  
  ### ✅ Behobene Bugs während Implementierung:
  - [x] 404 Collection Not Found → Setup Scripts erstellt
  - [x] 401 Unauthorized → read("any") Permissions
  - [x] Invalid Permissions Syntax → Appwrite 1.7+ Format
  - [x] Duplicate React Keys → NodeLibraryPanel deduplication
  - [x] Duplicate Nodes in Logic Graph → Map-basierte Deduplication
  - [x] Dropdown Scrollbar Issue → Portal rendering
  - [x] Dropdown Positioning → Fixed left alignment
  - [x] Category Header Alignment → justifyContent: 'flex-start'
  - [x] Data Loss from Hidden Categories → Two-tier system (Admin + Library)
  - [x] Admin Permission Logic → Proper hierarchy enforcement
  - [x] SuperAdmin kann sich nicht selbst konfigurieren → Config aus DB laden
  
  ### 📋 Manuelle Tests:
  1. **Setup:** `npm run setup:editor-visibility-config`
  2. **SuperAdmin:** Alle 3 Rollen konfigurierbar (inkl. eigene Rolle)
  3. **Admin:** Nur Moderator-Rolle konfigurierbar
  4. **Save Button:** Cooldown 30s, Batch-Speicherung
  5. **Editor Filtering:** Tabs verschwinden basierend auf Rolle-Config
  6. **Auto-Switch:** Bei verstecktem Tab → erster verfügbarer
  
  ### 🎯 Aktuelle Funktionsweise (Final):
  - **CategoryVisibilityManager:** SuperAdmin konfiguriert welche Kategorien in welchen Editoren sichtbar
  - **EditorVisibilityManager:** 
      - SuperAdmin konfiguriert Editor-Zugriff für alle 3 Rollen (superadmin, admin, moderator)
      - Admin konfiguriert nur Moderator-Rolle
  - **LibraryPanel:** Zeigt nur Kategorien für aktuellen Editor (quick filter)
  - **MainViewTabs:** Filtert Tabs basierend auf Rolle + DB-Config
  - **Save-Flow:** Änderungen sammeln → Save Button → 30s Cooldown
  
  ### 📊 Status:
  - Build: ✅ Keine Errors
  - TypeScript: ✅ Alle Typen korrekt
  - Appwrite: ✅ 2 Collections mit korrekten Permissions
  - Tests: ✅ Manuell validiert (alle 6 Testszenarien)
  - **Abschluss:** 2025-11-08, 100% Feature-Komplett

---

## 🚨 Letzte Codeänderungen (2025-11-12)

- **Self-Manifest Migration abgeschlossen:**
  - Alle Widget-Renderings laufen jetzt über `WidgetRegistry` (Self-Manifest System).
  - `componentRegistry` und alle Legacy-Fallbacks entfernt.
  - Hot-Reload, Test-Panel und Drop-Logik nutzen ausschließlich die neue Registry.
  - Architektur-Dokumentation aktualisiert: WidgetManifestService und StatDisplayWidget als deprecated markiert, WidgetRegistry als zentrale Quelle dokumentiert.
  - Build und Diagnose-Skripte laufen fehlerfrei.

---

## 🐞 NEUER BUG: Widget kann nicht mehr zu Sektion hinzugefügt werden

- **Fehlerbeschreibung:**
  - Beim Versuch, ein Widget auf die Canvas/Sektion zu ziehen, passiert nichts.
  - Inspector und Library funktionieren, aber das Hinzufügen schlägt fehl.
  - Siehe Konsolen-Log in `ce.md` für Details (keine spezifische Fehlermeldung, aber keine Aktion beim Drop).

- **Status:**
  - Nicht jetzt fixen! Bug ist dokumentiert und muss als erstes nach Feierabend analysiert werden.

---

**Beschreibung:**  
Automated Validation System für External Asset Submissions. Prüft Schema, Security, Dependencies, Performance BEVOR Import in Registry.

**Komponenten:**
- `src/core/services/AssetValidationService.ts` - Main Validation Logic
- `src/core/services/SecurityScannerService.ts` - Code Security Checks
- `src/core/services/DependencyResolverService.ts` - Dependency Analysis
- `scripts/validate-asset-submission.ts` - CLI Tool für Testing

**Validation Checks:**
1. **Schema Validation:**
   - TypeScript Interface Compliance
   - Manifest completeness (name, version, author, description)
   - Required Fields present (properties, styles, methods)
   
2. **Security Checks:**
   - No eval() or Function() constructor
   - No direct DOM manipulation (only via React)
   - No localStorage/sessionStorage direct access
   - No fetch() to external domains (whitelist only)
   - No dynamic require() or import()
   
3. **Dependency Resolution:**
   - All imports resolve to allowed packages
   - No circular dependencies
   - Version compatibility checks
   
4. **Performance Checks:**
   - File size < 500KB (per file)
   - No infinite loops (static analysis)
   - Render performance benchmarks
   
5. **Testing Requirements:**
   - Unit tests present (minimum 80% coverage)
   - Integration tests for complex features
   - All tests passing

**Acceptance Criteria:**
- [ ] AssetValidationService implementiert mit allen 5 Check-Kategorien
- [ ] CLI Tool: `npx tsx scripts/validate-asset-submission.ts path/to/asset`
- [ ] Validation Report Format (JSON + Human-Readable)
- [ ] Integration in Import Pipeline (automatic trigger on upload)
- [ ] Dokumentation: docs/import/VALIDATION_SYSTEM.md

**Related Files:**
- src/core/services/AssetRegistryService.ts (Integration)
- docs/import/EXTERNAL_DEVELOPER_GUIDE.md (Reference)

---

### Task I-4: Import Pipeline (File Upload System)
**Status:** 🟡 open  
**Priorität:** 🔥🔥 HIGH  
**Aufwand:** 2-3 Tage  
**Blocked by:** I-2 (Validation System muss existieren)

**Beschreibung:**  
Technical Entry Point für External Asset Imports. File Upload → Validation → Registry → Feedback.

**Komponenten:**
- `src/core/ui/admin/AssetImportPanel.tsx` - UI for Asset Upload
- `src/core/services/AssetImportService.ts` - Import Pipeline Logic
- `scripts/import-asset-package.ts` - CLI Tool (für Batch Imports)

**Features:**
1. **File Upload Interface:**
   - Drag & Drop Zone
   - File Picker Dialog
   - Multiple File Support
   - Progress Indicator
   
2. **Validation Trigger:**
   - Automatic validation on upload
   - Real-time feedback (Validation Report)
   - Error highlighting (which file, which line)
   
3. **Registry Integration:**
   - Auto-register on validation success
   - Duplicate detection (via AssetRegistryService)
   - Version conflict resolution
   
4. **Success/Error Feedback:**
   - Success: "Widget 'HealthBar' imported successfully"
   - Error: "Validation failed: Missing property 'description' in manifest"
   - Partial Success: "3/5 files imported, 2 failed (see errors below)"

**Acceptance Criteria:**
- [ ] AssetImportPanel UI implementiert (Drag & Drop + File Picker)
- [ ] AssetImportService.importPackage() funktioniert
- [ ] Validation Trigger automatisch bei Upload
- [ ] Registry Integration (AssetRegistryService.syncToDatabase())
- [ ] Success/Error Feedback im UI (Toast Notifications + Details)
- [ ] CLI Tool funktioniert: `npx tsx scripts/import-asset-package.ts path/to/package.zip`
- [ ] Dokumentation: docs/import/IMPORT_PIPELINE.md

**Related Files:**
- src/core/services/AssetValidationService.ts (Dependency)
- src/core/services/AssetRegistryService.ts (Integration)
- src/core/ui/admin/TemplateManager.tsx (UI Integration)

---

## 🎯 TIER B: QUALITY OF LIFE & DRY REFACTORING

### Task W1.3.5: NodeIntegrationService (DRY Refactoring)
**Status:** 🟡 open  
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 1-2 Tage  
**Blocked by:** -

**Beschreibung:**  
Service-Layer für Node-Integration Logic. Eliminiert Code-Duplikation über Widgets hinweg (StatDisplay, ProgressBar, PercentageDisplay).

**Problem:**  
3-Mode System (manual/combined/separate) wird in jedem Widget dupliziert → Technical Debt.

**Lösung:**  
Zentrale Services für Runtime Logic + Property Templates + Validation.

**Komponenten:**
- `src/core/services/NodeIntegrationService.ts` - Runtime node connection & EventBus subscription
- `src/core/services/NodePropertyTemplateService.ts` - Manifest property templates (EXISTING - erweitern)
- `src/core/services/NodeValidationService.ts` - Validation rules (NEW)

**API Design:**
```typescript
// NodeIntegrationService
const nodeService = NodeIntegrationService.getInstance();

// Get active node ID based on widget properties
const nodeId = nodeService.getActiveNodeId(widgetProps);

// Subscribe to node updates
const unsubscribe = nodeService.subscribeToNode(nodeId, handleUpdate, eventBus);

// Validate node connection
const isValid = NodeValidationService.validateConnection(widgetType, nodeId);
```

**Migration:**
- StatDisplayWidget → use NodeIntegrationService
- ProgressBarWidget → use NodeIntegrationService
- PercentageDisplayWidget → use NodeIntegrationService

**Acceptance Criteria:**
- [ ] NodeIntegrationService implementiert (getActiveNodeId, subscribeToNode)
- [ ] NodeValidationService implementiert (validateConnection)
- [ ] 3 Widgets migriert (StatDisplay, ProgressBar, PercentageDisplay)
- [ ] Unit Tests für Services (coverage > 90%)
- [ ] Integration Tests für migrierte Widgets
- [ ] Dokumentation: docs/services/NODE_INTEGRATION_SERVICE.md

**Related Files:**
- src/core/services/NodePropertyTemplateService.ts (EXISTING)
- src/core/ui/widgets/StatDisplayWidget.tsx (MIGRATE)
- src/core/ui/widgets/ProgressBarWidget.tsx (MIGRATE)
- src/core/ui/widgets/PercentageDisplayWidget.tsx (MIGRATE)
- docs/PLANNING_NODE_INTEGRATION_SERVICE.md (Planning Doc)

---

### Task W1.4: TableWidget + TablePropertyTemplateServices
**Status:** 🟡 open  
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 3-4 Tage  
**Blocked by:** W1.3.7 (Windows Editor muss functional sein)

**Beschreibung:**  
Vollständiges Table Widget als Showcase für komplexe Property-Template-Services. Demonstriert Theme-System + Multi-Service-Integration.

**Komponenten:**
1. **TablePropertyTemplateServices (6 neue Services):**
   - `TableStructureService.ts` - rows, columns, headerRow, cellMerge
   - `TableLayoutService.ts` - width, height, autoSize, cellPadding
   - `TableBorderService.ts` - borderStyle, borderWidth, borderColor
   - `TableAlignmentService.ts` - textAlign, verticalAlign
   - `TableThemeService.ts` - 10 Theme Presets (Klassisch, Modern, Dunkelmodus, etc.)
   - `TableCellStyleService.ts` - cellBackground, alternatingRows (Zebra)
   
2. **TableWidget Component:**
   - `src/core/ui/widgets/TableWidget.tsx` - Dynamic Table Rendering
   - Theme Application (Preset Auto-Update wie Text Presets)
   - Cell Styling (individual + row + column)
   - Zebra Styling (alternating row colors)
   
3. **Inspector Integration:**
   - Tab 1: Structure (rows, columns, headerRow)
   - Tab 2: Layout (width, height, cellPadding)
   - Tab 3: Theme (Theme Preset Dropdown - 10 Optionen)
   - Tab 4: Borders (borderStyle, borderWidth, borderColor)
   - Tab 5: Cell Styles (individuelles Cell Styling)
   - Tab 6: Text (TextStyleService Integration)

**Theme Presets (10):**
1. Klassisch Blau-Weiß
2. Modern Minimal
3. Business Grau
4. Natur Grün
5. Technisch Blau-Grau
6. Warm Beige
7. Dunkelmodus
8. Datentabelle Akzent
9. Pastell Soft
10. Kontrast Stark

**Acceptance Criteria:**
- [ ] 6 TablePropertyTemplateServices implementiert
- [ ] TableWidget Component vollständig (Dynamic Rendering + Theme System)
- [ ] Inspector zeigt alle Tabs (Structure, Layout, Theme, Borders, Cell Styles, Text)
- [ ] Theme Presets funktionieren (Dropdown → Auto-Update aller Properties)
- [ ] Zebra-Stil funktioniert (alternating row colors)
- [ ] Database Seeding (TableWidget Entry + Services)
- [ ] Browser Tests passing (Table rendert korrekt, Theme-Wechsel funktioniert)
- [ ] Dokumentation: docs/widgets/TABLE_WIDGET.md

**Related Files:**
- src/core/services/Table*.ts (6 neue Services)
- src/core/ui/widgets/TableWidget.tsx (NEW)
- src/core/services/WidgetManifestService.ts (UPDATE - TableWidget Manifest)
- docs/widgets/TABLE_STANDARD_PROPERTIES.md (Requirements Reference)
- scripts/seed-table-widget.ts (Database Seeding)

---

### Task T10: Widget Migration zu Property-Template-Services
**Status:** 🟡 open  
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 2-3 Tage  
**Blocked by:** -

**Beschreibung:**  
Alle existierenden Widgets (5 Stück) auf Property-Template-Services migrieren. Eliminiert hardcoded Properties, etabliert DRY Principle vollständig.

**Widgets zu migrieren:**
1. LabelWidget
2. StatDisplayWidget
3. ProgressBarWidget
4. PercentageDisplayWidget
5. ClickCounterWidget

**Migration Pattern:**
```typescript
// VORHER (Hardcoded):
properties: [
    { name: 'fontSize', type: 'number', defaultValue: 16, ... },
    { name: 'fontFamily', type: 'select', options: ['Inter', 'Roboto'], ... }
]

// NACHHER (Service-Based):
properties: [
    ...FontPropertyService.getFontSizeProperty(),
    ...FontPropertyService.getFontFamilyProperty()
]
```

**Acceptance Criteria:**
- [ ] Alle 5 Widgets verwenden Property-Template-Services (keine hardcoded Properties)
- [ ] WidgetManifestService.ts auf Services umgestellt
- [ ] Inspector Tests: Alle Dropdowns zeigen korrekte Optionen
- [ ] Browser Tests: Widgets rendern korrekt, Property-Änderungen funktionieren
- [ ] Widget-Dokumentation aktualisiert (neue Property-Referenzen)
- [ ] Keine Regressions-Bugs (alle existierenden Features funktionieren)

**Related Files:**
- src/core/ui/widgets/*.tsx (5 Widgets)
- src/core/services/WidgetManifestService.ts (UPDATE)
- docs/widgets/*.md (5 Widget Docs - UPDATE)

---

### Task T11: Advanced Property-Services (Layout, Typography, Shadow, Gradient, Responsive)
**Status:** 🟡 open  
**Priorität:** 🔥 LOW  
**Aufwand:** 3-5 Tage  
**Blocked by:** -

**Beschreibung:**  
5 zusätzliche Property-Template-Services für fortgeschrittene Widget-Features. Nicht MVP-kritisch, aber wichtig für komplexe Widgets.

**Services:**
1. LayoutPropertyService - Flexbox, Grid, Alignment
2. TypographyPropertyService - Line-Height, Letter-Spacing, Text-Transform
3. ShadowPropertyService - Box-Shadow, Drop-Shadow, Text-Shadow
4. GradientPropertyService - Linear, Radial, Conic
5. ResponsivePropertyService - Breakpoints, Mobile-First, Visibility

**Priorität:** Layout > Typography > Shadow > Gradient > Responsive

**Acceptance Criteria:**
- [ ] 5 Services implementiert (jeweils mit Presets, Templates, Utilities)
- [ ] Dokumentation: docs/services/PROPERTY_TEMPLATE_SERVICES.md (UPDATE)
- [ ] Unit Tests passing
- [ ] Widget Development Guidelines aktualisiert

**Related Files:**
- src/core/services/Layout*.ts (5 neue Services)
- docs/services/PROPERTY_TEMPLATE_SERVICES.md (UPDATE)
- docs/WIDGET_DEVELOPMENT_GUIDELINES.md (UPDATE)

---

## ❌ TIER C: LOW - SPÄTER / SKIP

### SKIP: Demo-Screen "Character Stats" (T8)
**Grund:** Wird durch TableWidget ersetzt (besseres Showcase)

### WARTEN: ValueDisplayWidget (T9)
**Grund:** Nach NodeIntegrationService implementieren (sauberer Pattern)

### WARTEN: Phase 0A Tasks (236-239)
**Grund:** Advanced Editor Features - nicht kritisch für Import-System

---

## 📅 ROADMAP (Zeitplan)

### 🔥 Week 1-2: FOUNDATION (Import Enablers)
**Ziel:** Windows Editor functional + Export-Funktion

- [ ] **Day 1-3:** Task W1.3.7 - Windows Editor Functional (2-3 Tage)
  - Day 1: EmptyWindow/EmptyPopup Lazy-Loading
  - Day 2: "Save as Custom Widget" Button + Custom Widget Library
  - Day 3: Export-Funktion + Integration Tests

### 📚 Week 3-4: GUIDELINES (Mit Beispielen)
**Ziel:** Development Guidelines mit 2-3 Beispielen pro Typ

- [ ] **Day 4-6:** Task I-1 Part 1 - Widget Guidelines (3 Tage)
  - Day 4: HealthBarWidget (Example 1 - Simple)
  - Day 5: InventoryGridWidget (Example 2 - Medium)
  - Day 6: QuestLogWidget (Example 3 - Complex) + Guideline dokumentieren

- [ ] **Day 7-9:** Task I-1 Part 2 - Node Guidelines (3 Tage)
  - Day 7: ClampNode + GetItemCountNode (Examples 1-2)
  - Day 8: EquipItemNode (Example 3 - Complex)
  - Day 9: Guideline dokumentieren

- [ ] **Day 10-11:** Task I-1 Part 3 - Function + Asset Guidelines (2 Tage)
  - Day 10: 3 Function Examples + Guideline
  - Day 11: Asset Package Example + Master Guide

### 🌐 Week 5: SANDBOX (Mit Windows Editor!)
**Ziel:** Sandbox Environment mit Windows Editor Integration

- [ ] **Day 12-14:** Task I-3 - Sandbox Environment (3 Tage)
  - Day 12: Sandbox App Setup + Windows Editor Integration
  - Day 13: Self-Import + Export Capability
  - Day 14: Debugging Tools + Mock Data + Testing

### 🔍 Week 6: VALIDATION & PIPELINE
**Ziel:** Asset Validation + Import Pipeline

- [ ] **Day 15-17:** Task I-2 - Asset Validation System (3 Tage)
  - Day 15: AssetValidationService (Schema + Security)
  - Day 16: DependencyResolverService + Performance Checks
  - Day 17: CLI Tool + Dokumentation

- [ ] **Day 18-20:** Task I-4 - Import Pipeline (3 Tage)
  - Day 18: AssetImportPanel UI
  - Day 19: AssetImportService + Registry Integration
  - Day 20: Success/Error Feedback + Testing

### 🎯 Week 7+: QUALITY & POLISH
**Ziel:** DRY Refactoring + TableWidget Showcase

- [ ] **Day 21-22:** Task W1.3.5 - NodeIntegrationService (2 Tage)
- [ ] **Day 23-26:** Task W1.4 - TableWidget (4 Tage)
- [ ] **Day 27-29:** Task T10 - Widget Migration (3 Tage)

**Total Estimated Time:** 6-7 Wochen (Import-Ready!)

---

## ✅ ABGESCHLOSSEN (Archiviert)

**SUP-TODO Tasks (erledigt):**
- ✅ T1: Property-Template-Services Architecture (7 Services)
- ✅ T2: Documentation Reference Updates
- ✅ T3: Quick Verification Test Suite
- ✅ T4: Element Type Toggle Feature
- ✅ T5: Markdown-Aufräumtask (35 Files archived)
- ✅ T6: Asset Registry Database Sync (Appwrite Collection)
- ✅ T7: Automatisierte Regressionstests (28/28 passing)

**Phase 0 Completed:**
- ✅ Widget-Node-Integration (P0.1-P0.5)
- ✅ Live-Preview System
- ✅ NodeRegistry Self-Manifest System (13 Nodes, 4 Categories)

**Phase 1 Partial:**
- ✅ W1.1: StatDisplayWidget + CalculateStatNode (LAYOUT-Widget Architecture)
- ✅ W1.2: ProgressBarWidget + 3-Mode Node-Integration (11 Properties)

**Bugs Fixed:**
- ✅ Lock Icon Konsolenfehler (isLocked Attribut guidance)
- ✅ Multi-Delete funktioniert nicht (Promise.allSettled, error handling)
- ✅ Lock Toggle verhindert Löschung (verified korrekt implementiert)
- ✅ Widget kann nicht mehr zu Sektion hinzugefügt werden (Self-Manifest Migration)

---

**Letzte Aktualisierung:** 2025-11-14  
**Nächster Fokus:** Task I-1 (Development Guidelines Beispiele) & Sandbox Vorbereitung – Windows/Popup/Hover Kategorisierung Bugfix und Import-Preview Verbesserung warten auf Validierung.  
**Import-Ready Deadline:** 6-7 Wochen  
**Architekt:** Software Architect mit 20+ Jahren Pre-Release Entwicklung

---

## 🐞 Offene Bugfix / Enhancement Subtasks (VALIDIERUNG AUSSTEHEND)

### [BUGFIX] Restore Window/Popup/Hover Kategorisierung & Export-Labeling
**ID:** bug-window-popup-categorization  
**Status:** 🟡 Wartet auf Validierung (Implementierung abgeschlossen)  
**Problem:** Nach displayMode Architektur sollten Designs mit displayMode `window` und `popup` (neu auch `hover`) korrekt in LibraryPanel erscheinen. Ursprünglich wurden Kategorien zeitweise nicht angezeigt bzw. falsch gemappt.  
**Fix umgesetzt:**  
- `LibraryPanel.tsx`: Kategorie "Hover" ergänzt + Mapping für displayMode 'hover', vorhandene Mappings für 'window'/'popup' bestätigt.  
- `index.tsx`: Save-As Dialog um 'hover' erweitert; Export-Category Map auf deutsche Kategorien vereinheitlicht (`Funktionen (Visuale Komponenten)`, `Windows`, `Popups`, `Hover`).  
- Konsistenz: Export manifest.json enthält jetzt Category entsprechend Library-Kategorie + displayMode unverändert.  
**Validierungs-Schritte (manuell):**  
1. Drei Designs speichern: je einmal mit Display Mode `window`, `popup`, `hover`.  
2. Library öffnen (UI Editor): Designs erscheinen unter "Windows", "Popups" bzw. "Hover".  
3. Einzelnes Design exportieren: manifest.json prüfen → `category` Feld stimmt mit Library-Kategorie; `displayMode` korrekt.  
**Erfolgskriterium:** Alle drei Kategorien sichtbar; Export manifest korrekt; keine Console Errors beim Speichern/Export.  
**Nicht abschließen** bis Validierung bestätigt ist.

### [ENHANCEMENT] Preview Image optional im Import
**ID:** enh-import-preview-optional  
**Status:** 🟡 Wartet auf Validierung (Implementierung abgeschlossen)  
**Ziel:** Fehlendes `preview.png` soll Import nicht mehr blockieren – stattdessen Warnung.  
**Umgesetzte Änderungen:**  
- `AssetImportService.ts`: `preview.png` aus Pflichtliste entfernt; Warnung erzeugt (`warnings[]`).  
- `ImportResult`: Neues Feld `warnings?: string[]`.  
- `AssetImportPanel.tsx`: Anzeige eines gelben Hinweis-Blocks bei Warnungen.  
- `docs/IMPORT_SYSTEM.md`: Dokumentation aktualisiert (preview.png optional, warnings Feld dokumentiert, Paketstruktur angepasst).  
**Validierungs-Schritte (manuell):**  
1. ZIP ohne `preview.png` importieren → Erfolgsbox + Warnung sichtbar.  
2. ZIP mit `preview.png` importieren → Erfolgsbox ohne Warnung.  
3. Library prüfen: Importiertes Design erscheint (bei fehlendem Preview kein Bild, kein Fehler).  
**Erfolgskriterium:** Import funktioniert in beiden Fällen; Warnung nur bei fehlendem Preview; keine Fehler in Console.  
**Nicht abschließen** bis Validierung bestätigt ist.

### Geplante Anschluss-Validierung (nach Abnahme)
- Automatisierter Zusatz-Testskript für Import ohne preview (`scripts/import-asset-package-no-preview.ts`) – erst erstellen nach Freigabe.

---

## 🔄 Validierungs-Status Übersicht
| Subtask ID | Typ | Implementierung | Manuelle Validierung | Abschluss erlaubt? |
|------------|-----|-----------------|----------------------|--------------------|
| bug-window-popup-categorization | Bugfix | ✅ | Ausstehend | Nein |
| enh-import-preview-optional | Enhancement | ✅ | Ausstehend | Nein |

---

## ✅ Abschlussbedingungen für diese beiden Subtasks
Erst wenn beide manuell validiert sind (siehe Schritte oben) und im Chat mit "Erledigt! Weiter" bestätigt wurden, werden sie auf **done** gesetzt und ggf. in Archiv übertragen.

---

## 🧩 Admin Panels & Design/Widget Management (NEU 2025-11-16)

**Kontext:** Im Verlauf (2025-11-15 → 2025-11-16) wurden neue Admin-Funktionalitäten implementiert: `AdminWidgetsPanel`, `AdminDesignsPanel`, Refactor `PreviewInspector` (nur Readonly), Clone-Design Workflow über EventBus, Multi-Token-Suchfilter (kommagetrennt AND-Logik). Dieser Abschnitt dokumentiert detailliert die bisherigen Lösungsversuche und legt klar strukturierte Suptasks für noch offene Punkte und Verbesserungen fest. Keine der hier aufgeführten offenen Aufgaben ist implementiert – sie dienen als Planungs- und Kontextbasis für zukünftige Sessions.

### 🔍 Bisherige Lösungsversuche (Historie & Learnings)

1. **PreviewInspector Refactor (Entfernung SuperAdmin Edit-Controls)**
  - Erstes Entfernen einzelner Form-Elemente führte zu "dangling JSX" (unvollständige Container/Fragmente) → temporäre Render-Warnungen.
  - Finaler Ansatz: Komplettes Re-Write als reine Readonly-Komponente mit klaren Abschnitten für: Basis-Metadaten, displayMode, device/orientation, keine Mutations-APIs mehr.
  - Learning: Partielles Entfernen komplexer UI verursacht oft inkonsistente interne State-Pfade; vollständige Neuimplementierung war schneller und stabiler.

2. **AdminWidgetsPanel – Iterative Aufbau-Phasen**
  - Phase 1: Grundtabelle für Widgets (Manifest) + Designs (WindowDefinitionService listFull) mit Inline-Edit (lokaler State) & Delete-Modal (Name-Bestätigung).
  - Phase 2: Import-Funktion integriert (Einbettung `AssetImportPanel` statt eigenem Code → DRY, Wiederverwendung).
  - Phase 3: Multi-Token-Suchlogik via `useMemo` (kommagetrennte Tokens, AND-Verknüpfung). Entscheidung gegen OR/Treffergewichtung für Einfachheit.
  - Fehlervermeidung: Kein direkter DB-Schreibzugriff – nur lokaler State → Minimiert Risiko inkonsistenter Persistenz.
  - Learning: Einbettung bestehender Panels beschleunigt Entwicklung; Suchtoken-Parsing früh abstrahieren (Trim, Lowercase) reduziert Edge-Case-Bugs.

3. **AdminDesignsPanel – Implementierung & Fehlerbehebung**
  - Initialer Fehler: Zugriff auf `section.styles` nicht möglich (Typ `SectionData` enthält diese Property nicht) → TypeScript Compile Error.
  - Lösung: Hilfsfunktion `renderSectionStyleHint()` erstellt Heuristik (Zählung style-relevanter Keys) statt direkten Zugriff; dadurch typsicher und dennoch informative UI.
  - Erweiterungen: Gruppierungsmodus (displayMode buckets) vs. Flat; Expandable Layout-Details; Clone-Button → EventBus Veröffentlichung.
  - Learning: Bei unklarem Datenmodell besser heuristische Zusammenfassungen statt riskanter direkter Zugriffe; vollständige Typdurchsicht vor UI-Anreicherung.

4. **Clone-Design Workflow (EventBus Integration)**
  - Hinzugefügt: Subscription `window:clone-design` in `WindowEditorPanel` mit Deep Clone (JSON serialize/deserialize) zur ID-Neuerzeugung (timestamp-Suffix).
  - Entscheidungsgrundlage: Vermeidung von strukturellen Seiteneffekten → kein flaches Kopieren, um Referenzmutationen an verschachtelten Layout-Arrays zu verhindern.
  - Learning: JSON-basierter Deep Clone ist für frühe Entwicklungsphasen ausreichend; später evtl. strukturierter Clone-Service mit Versions-/Schema-Validierung.

5. **Multi-Token Suche (Kommagetrennt)**
  - Umsetzung: Tokens werden getrimmt, in lowercase umgewandelt; Eintrag wird angezeigt nur wenn alle Tokens in zusammengesetztem Text-Haystack vorkommen (AND).
  - Begründung gegen OR: AND bevorzugt präzise Filterung bei wachsenden Datenmengen; Nutzer kann Präzision über Tokenwahl steuern.
  - Learning: Early Einführung von deterministischer Logik für Filter reduziert spätere Regressionsfehler; Debouncing aktuell nicht notwendig bei kleiner Datengröße.

### 🐞 Neue / Offen dokumentierte Bugs

| Bug ID | Beschreibung | Reproduktion | Vermutete Ursache | Status |
|--------|--------------|-------------|-------------------|--------|
| BUG-AP-LOCALSTORAGE-NODE | `WindowDefinitionService.listFull()` schlägt im Node/TSX Skript fehl (Exit Code 1, Terminal-Ausgabe) | Befehl: `npx tsx -e "import WindowDefinitionService ... listFull('default-project')"` | Service nutzt `localStorage`, das in Node-Umgebung nicht definiert ist → ReferenceError oder Silent-Failure | 🟡 Offen (Kein Fix implementiert) |
| BUG-AP-FOCUS-AFTER-DELETE | Nach Löschung eines Eintrags im `AdminWidgetsPanel` kann Fokus/Tastaturnavigation verloren gehen (Tab stop reposition ungetestet) | Widget löschen → Versuchen mit Pfeiltasten/Tab zur nächsten Zeile zu springen | Kein explizites Focus-Management nach State-Update | 🟡 Vermutet (Validierung ausstehend) |
| BUG-AP-PERF-SEARCH-LARGE | Potenzielles Performance-Problem bei sehr vielen Tokens (100+) ohne Debounce | Eingabe: 100 kommagetrennte Tokens in Suchfeld | Jeder KeyStroke triggert komplettes Filter-Recompute (O(n·m)) | 🟡 Theoretisch (Noch keine Datenlast, präventiv dokumentiert) |

### 📋 Offene Suptasks (Planung – NICHT implementiert)

#### Task AP-1: Node-Einträge im AdminWidgetsPanel laden
**Problem:** Aktuell wird nur ein leerer Platzhalter für Nodes angezeigt. Externe Konsistenz mit Widget-Manifest fehlt.
**Ziel:** Anzeige registrierter Nodes (Name, Kategorie, Ports-Zusammenfassung, superAdminOnly Flag).
**Schritte:**
1. NodeRegistry Zugriff einbauen (`NodeRegistry.getAllManifests()` oder analoges API – Anpassung nötig falls nicht vorhanden).
2. Mapping Ports → Kurzformat (z.B. `in:2 | out:3`).
3. Inline-Edit auf beschreibungsähnliche Felder beschränken (keine strukturellen Ports änderbar).
4. Erweiterung Delete-Modal für Nodes (nur lokal, kein Persist-Fix).
5. Accessibility: ARIA Rollen für Zeilen + Fokus-Reihenfolge sicherstellen.
**Alternativansatz (falls Registry nicht verfügbar):** Temporäre Aggregation via statischem Manifest-Fallback → später migrieren.

#### Task AP-2: Erweiterte Filter-Logik (AND/OR Umschaltbar + Case-Sensitivity Toggle)
**Problem:** Aktuell nur AND + lowercase; Nutzer könnte flexible Kombination benötigen.
**Schritte:**
1. UI Toggle: Mode (AND / OR).
2. Checkbox: Case-Sensitive aktivieren (nur exakte Matches).
3. Performance Messung (Tokens > 50) → Zeit loggen und warnen falls >16ms Render Budget.
4. Optional: Highlighting der Treffer-Tokens pro Zeile.
**Vorheriger Versuch:** Nicht durchgeführt – bewusst Minimalversion gewählt.

#### Task AP-3: Debounce & Caching Layer für Suche
**Problem:** Potenzielle CPU-Spitzen bei großen Datenmengen.
**Schritte:**
1. Implement Debounce (250ms) nur wenn Eingabe > 3 Zeichen oder > 3 Tokens.
2. Cache letzte Filterergebnisse per Hash (Tokens sortiert → JSON.stringify).
3. Metrik-Logging: Trefferanzahl + Dauer in ms (für spätere Optimierung).
4. Fallback: Sofortige Ausführung bei Enter-Key.
**Priorität:** Mittel (vor Performance-Regression proaktiv).

#### Task AP-4: Sortierung & Pagination
**Problem:** Keine Sortierfunktionen bei vielen Einträgen; gesamte Liste wird gerendert.
**Schritte:**
1. Sort Dropdown (Name asc/desc, Kategorie, Typ, UpdatedAt sobald verfügbar).
2. Clientseitige Pagination (25 Einträge pro Seite) mit Navigations-Controls.
3. Persistierung Sort/Pagination in `sessionStorage` (nur Browser-scope).
4. Accessibility: ARIA für Pagination-Controls.
**Alternativ:** Virtuelles Scrolling (später, höherer Aufwand).

#### Task AP-5: Bulk Operations (Multi-Select)
**Problem:** Lösch-/Edit-Vorgänge nur Einzelzeilen.
**Schritte:**
1. Checkbox-Spalte hinzufügen (Shift-Range Auswahl unterstützen).
2. Sammel-Aktionen Toolbar (Delete Selected, Export Selected Designs → optional).
3. Confirm-Dialog: Anzeige Anzahl & Liste erster 5 Elemente.
4. Fehlerbericht pro Element (Erfolgreich/Fehler) – Zusammenfassung.
**Risiko:** Höhere Komplexität Fokus-Management → zuerst AP-FOCUS-AFTER-DELETE Bug validieren.

#### Task AP-6: Robust Clone Validation (Schema / Versions / Diff)
**Problem:** Clone übernimmt Layout roh; keine Schema-/Versionsprüfung → spätere Migrationsprobleme möglich.
**Schritte:**
1. Schema Snapshot speichern beim Clone (`originalSchemaVersion` Feld).
2. Vergleich bei Aktivierung im Editor: SchemaVersion vs. aktuelle Engine-Version.
3. Diff Utility: Anzahl Sections/Columns geändert markieren.
4. Report Panel: Änderungen/Abweichungen anzeigen.
**Vorheriger Versuch:** Nicht vorhanden – initialer simpler Clone für Geschwindigkeit.

#### Task AP-7: Design-Diff Tool (Seit-an-Seit Visualisierung)
**Problem:** Keine visuelle Vergleichsmöglichkeit zwischen zwei Designs.
**Schritte:**
1. Auswahl zweier Designs → Modal mit Split View.
2. Diff-Highlight: Widgets hinzugefügt/entfernt (Farbcode).
3. Export Diff Report (JSON + Markdown für PRs).
4. Performance: Lazy Render nur sichtbarer Bereich (Intersection Observer).

#### Task AP-8: Import-Paket erweiterte Validierung (Manifest / README Cross-Check)
**Problem:** Aktuell Warnung nur für fehlendes preview; semantische Inkonsistenzen (README vs manifest) unentdeckt.
**Schritte:**
1. Manifest lesen → Keys extrahieren (name, version, description, displayMode).
2. README Markdown parsen → Überschriften prüfen (Name/Version übereinstimmend?).
3. Warnung bei Abweichung (z.B. README Version ≠ manifest Version).
4. Validierungs-Report erweitern: `semanticWarnings[]`.
**Erweiterung:** Später automatisierter Testscript für typische Fehler.

#### Task AP-9: Fallback für WindowDefinitionService in Node/CLI Kontext
**Problem:** Node-Skripte (tsx) brechen wegen fehlendem `localStorage`.
**Schritte:**
1. Abstrakte Storage-Interface definieren (`IKeyValueStore`).
2. Browser-Implementation (wrap localStorage) + Node-InMemory Implementation.
3. Factory erkennt Umgebung (`typeof window === 'undefined'`).
4. CLI Skript Beispiel: `scripts/list-designs-cli.ts` nutzt Service mit Node-Storage.
**Alternative:** Nutzung einer kleinen JSON-Datei unter `./.tmp/designs.json` als Persistenz.
**Wichtig:** Noch nicht implementieren – hier nur Planung festhalten.

### 🧪 Validierungs-Strategie (zukünftig für obige Suptasks)
Für jede Implementierung: 1) Unit-Test (wenn Logik enthalten), 2) Panel-Interaktion Testskript (`scripts/test-admin-panels-[feature].ts`), 3) Browser Smoke-Test (Panel öffnen, Feature auslösen, Console 0 Errors). Failures → Changelog-Eintrag + Retry-Plan.

### ✅ Abschlusskriterien Admin Panel Gesamt (langfristig)
- Alle Suptasks AP-1 bis AP-9 abgeschlossen und dokumentiert
- Performance: Suche < 16ms bei 1.000 Einträgen (Messpunkt devtools, 5 Durchläufe)
- Keine bekannten Fokus-/Accessibility-Bugs (WCAG Rolle/Tabindex geprüft)
- Import-Validierung deckt 95% typischer Paketfehler (internes Fehler-Dataset)
- Clone & Diff Tool unterstützen Review-Prozess (Markdown-Export nutzbar in PR)

---

## 🎨 Logic Graph Editor - Refactoring & Features (2025-11-19)

### 🔧 Task 6.3.0.X: LogicGraphPanel Refactoring (CRITICAL - BLOCKING!)
**Status:** 🔴 PLANNED  
**Priorität:** 🔥🔥🔥 HIGHEST (MUSS vor 6.3.1 + 6.4 abgeschlossen sein!)  
**Aufwand:** 2-3 Tage  
**Beschreibung:** LogicGraphPanel.tsx (1722 lines) aufteilen in logische Services + Design Control  
**Details:** `Tasks/REFACTORING-LOGIC-GRAPH-PANEL.md`

**Subtasks (8 atomare Schritte):**
- [x] 6.3.0.1: LogicGraphSelectionService Integration ✅ ABGESCHLOSSEN (2025-11-20)
  - Service vollständig implementiert + integriert in LogicGraphPanel
  - React State (selectedNodeIds) entfernt - Service ist Single Source of Truth
  - EventBus subscription mit forceUpdate() Integration
  - Unit Tests: 33/33 passing (100% Coverage)
  - Browser Tests: Box Select, Multi-Drag, Layer Panel Sync ✅
  - TypeScript Errors: 0
  - Code-Reduktion: LogicGraphPanel 1674 → 1660 lines
- [x] 6.3.0.2: LogicGraphGroupService Integration ✅ ABGESCHLOSSEN (2025-11-20)
  - CRUD, Hierarchie, Lock, Node-Mitgliedschaft, Overlap, Persistenz geprüft
  - Tests: 56/56 passing (Unit) - Storage injection pattern implementiert
  - EventBus Sync: LayerPanel Events bidirektional validiert
  - TypeScript Errors: 0
- [x] 6.3.0.3: LogicGraphDragService + ConnectionService ✅ ABGESCHLOSSEN (2025-11-20)
  - DragService: Node/Group/Connection Drag Logic zentralisiert
  - ConnectionService: Connection Management integriert
  - Tests: 23/23 DragService + ConnectionService passing
  - Code-Reduktion: Drag-Logic aus Panel extrahiert
- [x] 6.3.0.4: LogicGraphZoomService Integration ✅ ABGESCHLOSSEN (2025-11-20)
  - ZoomService in LogicGraphPanel integriert
  - SVG viewBox attribute für Zoom/Pan Support
  - EventBus subscription für viewbox:changed
  - Tests: 32/32 passing
  - TypeScript Errors: 0
- [x] 6.3.0.5: LogicGraphConnectionValidator Integration ✅ ABGESCHLOSSEN (2025-11-20)
  - Graph.canConnect() nutzt jetzt LogicGraphConnectionValidator
  - Comprehensive Validation: Type, Cycle Detection, Duplicate Prevention
  - Tests: 23/23 ConnectionValidator + 23/23 DragService passing
  - TypeScript Errors: 0
- [x] 6.3.0.6: LogicGraphPersistenceService (Production-Ready) ✅ ABGESCHLOSSEN (2025-11-20)
  - Undo/Redo History Management implementiert
  - Auto-Save mit Debouncing
  - localStorage Persistence per Project
  - Tests: 38/38 passing
  - UI-Integration (Buttons + State Capture) aufgeschoben für Phase 2
- [ ] 6.3.0.7: LogicGraphPanelDesignControl.tsx erstellen (Settings UI)
- [ ] 6.3.0.8: LogicGraphPanel.tsx Final Cleanup (Hook Extraction, <600 lines)

**Acceptance Criteria:**
- [ ] LogicGraphPanel.tsx < 600 lines (vorher 1722)
- [ ] Alle Services haben 100% passing Unit Tests
- [ ] KEINE Regressions in existierenden Features
- [ ] TypeScript Errors: 0
- [ ] Anwendungsarchitektur.json updated

---

### 📋 Task 6.3.1: Group Resize Handle + Overlap Detection
**Status:** ⚠️ BLOCKED - BUG REPORTS (2025-11-20)  
**Priorität:** 🔥🔥🔥 CRITICAL  
**Aufwand:** 1-2 Tage + Debug-Sessions  
**Depends on:** 6.3.0.X (Refactoring MUSS abgeschlossen sein!)  
**Details:** `Tasks/6.3.1-GROUP-RESIZE-OVERLAP.md`  
**Bug Report:** `Tasks/6.3.1-BUG-REPORT-2025-11-20.md` ⚠️ **NEU!**

**Features:**
1. **Resize Handle (Bottom-Left):** Gruppen per Drag-Handle skalierbar (Min-Size 100x100px)
2. **Overlap Detection:** AABB Collision Detection mit 5px Tolerance
3. **Error Toast:** "Überschneidung nicht möglich" bei Overlap
4. **Validation:** Bei Group Creation + Resize

**Subtasks (8 atomare Schritte - inkl. Bugfixes):**
- [x] 6.3.1.1: Resize Handle Rendering (SVG Rect, Bottom-Left) ✅ BEREITS IMPLEMENTIERT
- [x] 6.3.1.2: Resize Drag Handlers (MouseDown/Move/Up) ✅ BEREITS IMPLEMENTIERT
- [x] 6.3.1.3: Overlap Detection in LogicGraphGroupService ✅ BEREITS IMPLEMENTIERT
- [x] 6.3.1.4a: Overlap Check bei Resize ✅ BEREITS IMPLEMENTIERT
- [x] 6.3.1.4b: Overlap Check bei Group Creation (Ctrl+G) ✅ 2025-11-20
- [-] 6.3.1.4c: Overlap Check bei Group Draw (Mouse Draw) - SKIP (Feature existiert nicht)
- [x] 6.3.1.5: BUG-007 Fix - Group Name als Drag-Area ✅ 2025-11-20 (Cursor korrigiert)
- [x] 6.3.1.6: BUG-008 Fix - Auto-Resize Padding 5px→20px ✅ 2025-11-20 (bereits 20px)
- [x] 6.3.1.7: Unit Tests (Overlap Detection + Edge Cases) ✅ 26/26 passing
- [x] 6.3.1.8: Integration Tests (Browser Tests) ✅ 4/4 Szenarien

**Acceptance Criteria:**
- [x] Resize Handle sichtbar und funktional ✅
- [x] Overlap Detection funktioniert (AABB) ✅
- [x] Toast erscheint bei Overlap (Resize) ✅
- [x] Overlap Check bei Group Creation (Ctrl+G) ✅
- [x] Group Name Drag funktioniert (BUG-007) ✅
- [x] Auto-Resize Padding 20px (BUG-008) ✅
- [x] Unit Tests: 26/26 passing (100%) ✅
- [x] Browser Tests: 4/4 Szenarien erfolgreich ✅

---

### 📋 Task 6.4: Canvas Pan & Zoom
**Status:** 🔴 PLANNED  
**Priorität:** 🔥🔥 HIGH  
**Aufwand:** 1-2 Tage  
**Depends on:** 6.3.0.6 (LogicGraphCoordinateService MUSS existieren!)  
**Details:** `Tasks/6.4-CANVAS-PAN-ZOOM.md`

**Features:**
1. **Pan:** Shift+RMB oder MMB Drag → Canvas verschieben
2. **Zoom:** Mouse Wheel oder CTRL+RMB Drag → Canvas skalieren (25%-400%)
3. **Zoom UI Controls:** Zoom In/Out/Fit/Reset Buttons + Zoom % Display
4. **Coordinate Conversion:** screenToCanvas / canvasToScreen Methods

**Subtasks (8 atomare Schritte):**
- [ ] 6.4.1: LogicGraphCoordinateService - Transform State
- [ ] 6.4.2: LogicGraphCoordinateService - Pan Logic
- [ ] 6.4.3: LogicGraphCoordinateService - Zoom Logic
- [ ] 6.4.4: LogicGraphCoordinateService - Coordinate Conversion
- [ ] 6.4.5: LogicGraphPanel - SVG Transform Integration
- [ ] 6.4.6: LogicGraphPanel - Pan Mouse Handlers
- [ ] 6.4.7: LogicGraphPanel - Zoom Mouse Handlers
- [ ] 6.4.8: LogicGraphPanelDesignControl - Zoom UI Controls

**Acceptance Criteria:**
- [ ] Pan funktioniert mit Shift+RMB und MMB
- [ ] Zoom funktioniert mit Wheel und CTRL+RMB
- [ ] Zoom towards mouse position (nicht Canvas Center)
- [ ] Zoom UI Controls funktionieren
- [ ] Unit Tests: 15/15 passing
- [ ] Browser Tests: 4/4 Szenarien erfolgreich

---

### FEATURE-LG-003: CTRL+G Hotkey for Grouping Selected Nodes
**Status:** 🔴 PLANNED  
**Beschreibung:** Selected Nodes per Hotkey automatisch gruppieren  
**Priorität:** High (UX Improvement)  
**Funktionen:**
- CTRL+G → Erstellt Gruppe um alle selected Nodes (Bounding Box + 20px Padding)
- Info-Icon (ℹ️) neben "Gruppe ziehen" Button zeigt Hotkeys-Liste (Modal oder Tooltip)
**UI-Location:** Logic Graph Canvas → Keyboard Shortcuts + Toolbar  
**Technical:** Keydown Handler, Bounds Calculation für Multi-Node Selection

### FEATURE-LG-005: Hotkey Service (Beta) - Context-Aware Hotkey Hints
**Status:** 🔴 PLANNED (Niedrigste Priorität)  
**Beschreibung:** Service zeigt verfügbare Hotkeys am unteren linken Rand an  
**Priorität:** Low (Beta Feature)  
**Funktionen:**
- Service-Architektur: HotkeyHintService (wiederverwendbar für UI Editor, Windows Editor)
- Context-Aware: Zeigt nur relevante Hotkeys basierend auf aktueller Selection
  * Keine Selection: Pan/Zoom Hotkeys
  * Node Selected: CTRL+G, Delete, Duplicate
  * Connection Selected: Delete
  * Group Draw Mode: ESC to Cancel
- Admin Panel Toggle: "Hotkey Hints (Beta)" ON/OFF Switch
- Persist Setting in localStorage (`settings:hotkey-hints-enabled`)
**UI-Location:** Bottom-left Corner (fixed position, semi-transparent overlay)  
**Technical:** Singleton Service, EventBus subscriptions für Selection-Changes

---
