# REFACTORING: LogicGraphPanel.tsx Aufteilung

**Task-ID:** 6.3.0.X (Refactoring Tasks)  
**Priorität:** 🔥🔥🔥 CRITICAL (MUSS vor 6.3.1 + 6.4 durchgeführt werden!)  
**Aufwand:** 2-3 Tage  
**Status:** 🟡 BLOCKED by Box Select Bug  
**Erstellt:** 2025-11-19  
**Blockiert bis:** Box Select Bug (0 selected nodes) ist gefixt

---

## 🚨 BLOCKIERUNG (2025-11-19 Feierabend)

**DIESER TASK IST BLOCKIERT BIS BOX SELECT BUG GEFIXT IST!**

### Box Select Bug Status:
- **Problem:** Box Select zeigt 0 selected nodes (Console)
- **Bisherige Versuche:** 2 Commits (e85e5b8, a443279) - BEIDE FAILED
- **Root Cause:** SelectionService sync funktioniert nicht
- **Debug Plan:** Siehe `ToDo.md` → BUG-CRITICAL Sektion

### Warum blockiert?
- Refactoring würde SelectionService Code ändern
- Box Select Bug muss ZUERST verstanden werden
- Sonst Risiko: Bug wird beim Refactoring verschlimmert

### Task-Reihenfolge (PFLICHT):
1. **ZUERST:** Box Select Bug fixen (siehe `ToDo.md`)
2. **DANN:** Dieser Task (REFACTORING-LOGIC-GRAPH-PANEL.md)
3. **DANN:** 6.3.1-GROUP-RESIZE-OVERLAP.md
4. **DANN:** 6.4-CANVAS-PAN-ZOOM.md
5. **ENDLICH:** Phase 4 Completion

---

---

## 🎯 Ziel

LogicGraphPanel.tsx ist aktuell 1722 Zeilen groß und enthält zu viele Verantwortlichkeiten:
- Group Management (Creation, Drag, Resize, Delete, Lock, Hierarchy)
- Node Management (Selection, Drag, Multi-Select)
- Connection Management (Drawing, Validation)
- Layer Panel Integration (Events, Sync)
- Canvas Rendering (SVG Elements)
- UI Controls (Buttons, Modals)

**Ziel:** Aufteilen in logische Services und ein separates Settings-Panel

---

## 📋 Refactoring-Strategie

### Prinzipien:
1. **Single Responsibility:** Jeder Service hat EIN klares Ziel
2. **EventBus Communication:** Services kommunizieren via EventBus (keine direkte Kopplung)
3. **Singleton Pattern:** Services sind global verfügbar
4. **Type Safety:** Strikte TypeScript Interfaces
5. **Test Coverage:** Jeder Service bekommt Unit Tests
6. **Backwards Compatibility:** Keine Breaking Changes für externe Components

---

## 🗂️ Neue Service-Struktur

```
src/core/services/logicgraph/
├── LogicGraphSelectionService.ts      (Node/Group Selection State)
├── LogicGraphGroupService.ts          (Group CRUD, Hierarchy, Lock)
├── LogicGraphDragService.ts           (Group/Node Drag Handlers)
├── LogicGraphConnectionService.ts     (Connection Drawing, Validation)
├── LogicGraphLayerSyncService.ts      (Layer Panel ↔ Canvas Sync)
└── LogicGraphCoordinateService.ts     (Pan, Zoom, Transform Calculation)

src/core/ui/logicgraph/
├── LogicGraphPanelDesignControl.tsx   (Settings UI - Group Visibility, Auto-Layout, etc.)
└── LogicGraphPanel.tsx                (Refactored - nur Rendering + Orchestration)
```

---

## 🔧 Atomare Subtasks (Reihenfolge kritisch!)

### ✅ Task 6.3.0.1: LogicGraphSelectionService erstellen
**Priorität:** 🔥🔥🔥 HIGHEST (Foundation für alle anderen Services!)  
**Aufwand:** 4-6 Stunden  
**Status:** 🔴 PLANNED

**Verantwortlichkeit:**
- Node/Group Selection State verwalten (Set<string>)
- Multi-Select Logic (Shift+Click, Rectangle Select)
- Selection Events dispatchen (canvas:selection-changed)
- Layer Panel Events empfangen (layer:node-selected, layer:group-selected)

**API (Public Methods):**
```typescript
class LogicGraphSelectionService {
    // Singleton
    static getInstance(): LogicGraphSelectionService;
    
    // Selection State
    getSelectedNodes(): Set<string>;
    getSelectedGroups(): Set<string>;
    isSelected(itemId: string): boolean;
    
    // Selection Actions
    selectNode(nodeId: string, clearPrevious?: boolean): void;
    selectGroup(groupId: string, clearPrevious?: boolean): void;
    toggleSelection(itemId: string): void;
    clearSelection(): void;
    
    // Multi-Select
    selectMultiple(itemIds: string[]): void;
    selectInRectangle(rect: {x: number; y: number; width: number; height: number}): void;
    
    // Event Handlers
    private handleLayerNodeSelected(event: CustomEvent): void;
    private handleLayerGroupSelected(event: CustomEvent): void;
}
```

**Events (Dispatched):**
- `canvas:selection-changed` → {selectedNodes: string[], selectedGroups: string[]}

**Events (Listened):**
- `layer:node-selected` → {nodeId: string, shiftKey: boolean}
- `layer:group-selected` → {groupId: string, shiftKey: boolean}
- `layer:clear-selection`

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphSelectionService.ts` (~150 lines)
- Neu: `tests/unit/LogicGraphSelectionService.test.ts` (15+ tests)
- Update: `Anwendungsarchitektur.json` (Service dokumentieren)

**Acceptance Criteria:**
- [ ] Service implementiert Singleton Pattern
- [ ] Alle Public Methods haben JSDoc
- [ ] Selection State ist private (getter methods)
- [ ] EventBus Integration funktioniert
- [ ] Unit Tests: 15/15 passing
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.2: LogicGraphGroupService erstellen
**Priorität:** 🔥🔥🔥 CRITICAL  
**Aufwand:** 6-8 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.1 (Selection Service)

**Verantwortlichkeit:**
- Group CRUD Operations (Create, Read, Update, Delete)
- Group Hierarchy (parentId, child groups)
- Group Lock Mechanism (locked groups)
- Persistent Node Membership (nodeIds array)
- Overlap Detection & Validation

**API (Public Methods):**
```typescript
interface Group {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
    note?: string;
    hidden?: boolean;
    locked?: boolean;
    parentId?: string;
    nodeIds?: string[]; // Persistent membership
}

class LogicGraphGroupService {
    static getInstance(): LogicGraphGroupService;
    
    // CRUD
    createGroup(params: Partial<Group>): Group;
    getGroup(groupId: string): Group | undefined;
    getAllGroups(): Group[];
    updateGroup(groupId: string, updates: Partial<Group>): void;
    deleteGroup(groupId: string, deleteChildren?: boolean): void;
    
    // Hierarchy
    getChildGroups(parentId: string): Group[];
    getParentGroup(groupId: string): Group | undefined;
    setParentGroup(groupId: string, parentId: string | undefined): void;
    
    // Lock
    toggleLock(groupId: string): void;
    isLocked(groupId: string): boolean;
    
    // Node Membership
    getNodesInGroup(groupId: string): string[];
    addNodeToGroup(nodeId: string, groupId: string): void;
    removeNodeFromGroup(nodeId: string, groupId: string): void;
    
    // Validation
    checkOverlap(rect: {x:number; y:number; width:number; height:number}): boolean;
    
    // Persistence
    saveToLocalStorage(projectId: string): void;
    loadFromLocalStorage(projectId: string): void;
}
```

**Events (Dispatched):**
- `logicgraph:groups-updated` → {groups: Group[]}
- `logicgraph:group-created` → {group: Group}
- `logicgraph:group-deleted` → {groupId: string}
- `logicgraph:group-locked` → {groupId: string, locked: boolean}

**Events (Listened):**
- `layer:group-items` → {nodeIds: string[], groupId: string}
- `layer:group-groups` → {groupIds: string[], parentGroupId: string}
- `layer:delete-group` → {groupId: string}
- `layer:toggle-lock` → {groupId: string}
- `layer:rename-group` → {groupId: string, newName: string}

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphGroupService.ts` (~300 lines)
- Neu: `tests/unit/LogicGraphGroupService.test.ts` (25+ tests)
- Update: `Anwendungsarchitektur.json`

**Acceptance Criteria:**
- [ ] Service implementiert Singleton Pattern
- [ ] Alle CRUD Methods mit JSDoc
- [ ] Persistent nodeIds bei Group Creation
- [ ] Hierarchy Logic (parent/child relationships)
- [ ] Lock Mechanism verhindert Edit/Delete (aber nicht Drag!)
- [ ] Overlap Detection funktioniert (AABB collision)
- [ ] Unit Tests: 25/25 passing
- [ ] TypeScript Errors: 0
- [ ] localStorage Persistence funktioniert

---

### ✅ Task 6.3.0.3: LogicGraphDragService erstellen
**Priorität:** 🔥🔥 HIGH  
**Aufwand:** 6-8 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.1, 6.3.0.2 (Selection + Group Service)

**Verantwortlichkeit:**
- Group Drag Logic (Frame + Nodes bewegen)
- Node Drag Logic (mit Group-Update wenn out-of-bounds)
- Multi-Select Drag (mehrere Nodes gleichzeitig)
- Drag Constraints (Locked Groups, Bounds Checking)

**API (Public Methods):**
```typescript
class LogicGraphDragService {
    static getInstance(): LogicGraphDragService;
    
    // Group Drag
    startGroupDrag(groupId: string, startX: number, startY: number): void;
    updateGroupDrag(deltaX: number, deltaY: number): void;
    endGroupDrag(): void;
    
    // Node Drag
    startNodeDrag(nodeId: string, startX: number, startY: number): void;
    updateNodeDrag(deltaX: number, deltaY: number): void;
    endNodeDrag(): void;
    
    // Multi-Select Drag
    startMultiSelectDrag(nodeIds: string[], startX: number, startY: number): void;
    updateMultiSelectDrag(deltaX: number, deltaY: number): void;
    endMultiSelectDrag(): void;
    
    // Drag State
    isDragging(): boolean;
    getDragType(): 'group' | 'node' | 'multi' | null;
}
```

**Events (Dispatched):**
- `logicgraph:nodedragged` → {nodeId: string, deltaX: number, deltaY: number}
- `logicgraph:groupdragged` → {groupId: string, deltaX: number, deltaY: number}
- `logicgraph:drag-started` → {type: 'group' | 'node' | 'multi', itemId: string}
- `logicgraph:drag-ended` → {type: 'group' | 'node' | 'multi'}

**Events (Listened):**
- `layer:node-dropped-to-group` → {nodeId: string, targetGroupId: string}
- `layer:group-dropped-to-group` → {groupId: string, parentGroupId: string}

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphDragService.ts` (~250 lines)
- Neu: `tests/unit/LogicGraphDragService.test.ts` (20+ tests)
- Update: `Anwendungsarchitektur.json`

**Acceptance Criteria:**
- [ ] Group Drag bewegt Frame + Nodes (via nodeIds) + Child Groups
- [ ] Node Drag funktioniert mit deltaX/deltaY
- [ ] Multi-Select Drag verschiebt alle selected Nodes
- [ ] Locked Groups: Nodes dürfen NICHT bewegt werden während Group Drag
- [ ] Drag State ist private (getter methods)
- [ ] Unit Tests: 20/20 passing
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.4: LogicGraphConnectionService erstellen
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 4-5 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.1 (Selection Service)

**Verantwortlichkeit:**
- Connection Drawing (Temporary Line während Drag)
- Connection Creation (Port → Port)
- Connection Validation (Type Compatibility)
- Connection Deletion

**API (Public Methods):**
```typescript
interface Connection {
    id: string;
    sourceNodeId: string;
    sourcePortId: string;
    targetNodeId: string;
    targetPortId: string;
}

class LogicGraphConnectionService {
    static getInstance(): LogicGraphConnectionService;
    
    // Connection Drawing
    startConnectionDrag(sourceNodeId: string, sourcePortId: string, startX: number, startY: number): void;
    updateConnectionDrag(x: number, y: number): void;
    endConnectionDrag(targetNodeId: string, targetPortId: string): void;
    cancelConnectionDrag(): void;
    
    // Connection CRUD
    createConnection(conn: Omit<Connection, 'id'>): Connection;
    getConnection(connectionId: string): Connection | undefined;
    getAllConnections(): Connection[];
    deleteConnection(connectionId: string): void;
    
    // Validation
    canConnect(sourcePortId: string, targetPortId: string): boolean;
    
    // Query
    getConnectionsForNode(nodeId: string): Connection[];
    getConnectionsForPort(nodeId: string, portId: string): Connection[];
}
```

**Events (Dispatched):**
- `logicgraph:connection-created` → {connection: Connection}
- `logicgraph:connection-deleted` → {connectionId: string}
- `logicgraph:connection-drag-start` → {sourceNodeId: string, sourcePortId: string}
- `logicgraph:connection-drag-end`

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphConnectionService.ts` (~200 lines)
- Neu: `tests/unit/LogicGraphConnectionService.test.ts` (15+ tests)
- Update: `Anwendungsarchitektur.json`

**Acceptance Criteria:**
- [ ] Connection Drawing visualisiert temporary Line
- [ ] Type Validation (Output → Input port types match)
- [ ] Connection Creation persistiert in Service
- [ ] Connection Deletion entfernt aus State
- [ ] Unit Tests: 15/15 passing
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.5: LogicGraphLayerSyncService erstellen
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 3-4 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.1, 6.3.0.2 (Selection + Group Service)

**Verantwortlichkeit:**
- Canvas ↔ Layer Panel Selection Synchronisation
- Layer Panel Drag & Drop Events verarbeiten
- Group Hierarchy Updates aus Layer Panel

**API (Public Methods):**
```typescript
class LogicGraphLayerSyncService {
    static getInstance(): LogicGraphLayerSyncService;
    
    // Sync Canvas → Layer Panel
    syncCanvasSelectionToLayer(selectedNodes: string[], selectedGroups: string[]): void;
    syncGroupsToLayer(groups: Group[]): void;
    
    // Sync Layer Panel → Canvas
    private handleLayerNodeSelected(event: CustomEvent): void;
    private handleLayerGroupSelected(event: CustomEvent): void;
    private handleLayerNodeDroppedToGroup(event: CustomEvent): void;
    private handleLayerGroupDroppedToGroup(event: CustomEvent): void;
    
    // Lifecycle
    initialize(): void;
    cleanup(): void;
}
```

**Events (Dispatched):**
- `canvas:selection-changed` → {selectedNodes: string[], selectedGroups: string[]}
- `logicgraph:groups-updated` → {groups: Group[]}

**Events (Listened):**
- `layer:node-selected`
- `layer:group-selected`
- `layer:group-items`
- `layer:group-groups`
- `layer:node-dropped-to-group`
- `layer:group-dropped-to-group`
- `layer:delete-group`
- `layer:toggle-lock`
- `layer:rename-group`

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphLayerSyncService.ts` (~150 lines)
- Neu: `tests/unit/LogicGraphLayerSyncService.test.ts` (12+ tests)
- Update: `Anwendungsarchitektur.json`

**Acceptance Criteria:**
- [ ] Canvas Selection → Layer Panel sync funktioniert
- [ ] Layer Panel Selection → Canvas sync funktioniert
- [ ] Drag & Drop aus Layer Panel funktioniert
- [ ] Event Cleanup bei Service Destruction
- [ ] Unit Tests: 12/12 passing
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.6: LogicGraphCoordinateService erstellen (Für Feature 6.4 - Pan & Zoom)
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 5-6 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** NONE (Independent Service)

**Verantwortlichkeit:**
- Canvas Pan (Shift+RMB, MMB Drag)
- Canvas Zoom (Mouse Wheel, CTRL+RMB Drag)
- Coordinate Transformation (Screen → Canvas)
- Viewport Bounds Calculation

**API (Public Methods):**
```typescript
class LogicGraphCoordinateService {
    static getInstance(): LogicGraphCoordinateService;
    
    // Transform State
    getTransform(): {x: number; y: number; scale: number};
    setTransform(x: number, y: number, scale: number): void;
    resetTransform(): void;
    
    // Pan
    pan(deltaX: number, deltaY: number): void;
    
    // Zoom
    zoom(deltaScale: number, centerX?: number, centerY?: number): void;
    zoomToFit(bounds: {x: number; y: number; width: number; height: number}): void;
    
    // Coordinate Conversion
    screenToCanvas(screenX: number, screenY: number): {x: number; y: number};
    canvasToScreen(canvasX: number, canvasY: number): {x: number; y: number};
    
    // Viewport
    getVisibleBounds(): {x: number; y: number; width: number; height: number};
}
```

**Events (Dispatched):**
- `logicgraph:transform-changed` → {x: number, y: number, scale: number}

**Dateien:**
- Neu: `src/core/services/logicgraph/LogicGraphCoordinateService.ts` (~200 lines)
- Neu: `tests/unit/LogicGraphCoordinateService.test.ts` (18+ tests)
- Update: `Anwendungsarchitektur.json`

**Acceptance Criteria:**
- [ ] Pan funktioniert mit Shift+RMB oder MMB
- [ ] Zoom funktioniert mit Mouse Wheel
- [ ] Transform State ist private (getter methods)
- [ ] screenToCanvas/canvasToScreen korrekt
- [ ] Unit Tests: 18/18 passing
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.7: LogicGraphPanelDesignControl.tsx erstellen
**Priorität:** 🔥 MEDIUM  
**Aufwand:** 3-4 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.2, 6.3.0.6 (Group + Coordinate Service)

**Verantwortlichkeit:**
- UI für Logic Graph Settings
- Group Visibility Toggles (Show/Hide Groups, Show/Hide Ungrouped Nodes)
- Auto-Layout Dropdown (Tree, Grid, Force-Directed)
- Zoom Controls (Zoom In, Zoom Out, Fit to View, Reset)

**Component Structure:**
```typescript
interface LogicGraphPanelDesignControlProps {
    // Group Settings
    showGroups: boolean;
    showUngroupedNodes: boolean;
    onToggleShowGroups: (show: boolean) => void;
    onToggleShowUngroupedNodes: (show: boolean) => void;
    
    // Layout Settings
    autoLayout: 'none' | 'tree' | 'grid' | 'force';
    onAutoLayoutChange: (layout: string) => void;
    
    // Zoom Settings
    currentZoom: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    onZoomFit: () => void;
    onZoomReset: () => void;
}

export const LogicGraphPanelDesignControl: React.FC<LogicGraphPanelDesignControlProps>;
```

**UI Layout:**
```
╔══════════════════════════════════════════╗
║ Logic Graph Settings                      ║
╠══════════════════════════════════════════╣
║ 👁️ Groups                      [Toggle] ║
║ 👁️ Ungrouped Nodes             [Toggle] ║
║                                           ║
║ 📐 Auto-Layout          [Dropdown: None] ║
║    Options: None | Tree | Grid | Force   ║
║                                           ║
║ 🔍 Zoom                                   ║
║    [➕] [➖] [⛶ Fit] [↺ Reset] [100%]   ║
╚══════════════════════════════════════════╝
```

**Dateien:**
- Neu: `src/core/ui/logicgraph/LogicGraphPanelDesignControl.tsx` (~150 lines)
- Update: `src/core/ui/LogicGraphPanel.tsx` (Integration des Controls)
- Neu: `src/core/ui/logicgraph/LogicGraphPanelDesignControl.module.css` (Styling)

**Acceptance Criteria:**
- [ ] Component rendert alle Controls korrekt
- [ ] Toggle Buttons funktionieren (Group Visibility)
- [ ] Dropdown für Auto-Layout funktioniert
- [ ] Zoom Buttons funktionieren
- [ ] Styling ist konsistent mit Rest der App
- [ ] TypeScript Errors: 0

---

### ✅ Task 6.3.0.8: LogicGraphPanel.tsx Refactoring
**Priorität:** 🔥🔥🔥 CRITICAL (LETZTER Schritt!)  
**Aufwand:** 6-8 Stunden  
**Status:** 🔴 PLANNED  
**Depends on:** 6.3.0.1 - 6.3.0.7 (ALLE Services müssen existieren!)

**Verantwortlichkeit:**
- NUR Rendering (SVG Canvas, Groups, Nodes, Connections)
- Service Orchestration (Services initialisieren + cleanup)
- Event Delegation (UI Events → Service Methods)

**Refactoring-Schritte:**
1. **Service Initialization:**
   - Alle Services im useEffect initialisieren
   - Cleanup bei Component Unmount

2. **State Removal:**
   - Selection State → LogicGraphSelectionService
   - Groups State → LogicGraphGroupService
   - Drag State → LogicGraphDragService
   - Connections State → LogicGraphConnectionService

3. **Event Handler Delegation:**
   - Mouse Handlers → Entsprechende Services aufrufen
   - Keyboard Handlers → Services aufrufen
   - EventBus Listeners → Services registrieren

4. **Render Logic Simplification:**
   - Rendering bleibt im Component (JSX/SVG)
   - Daten kommen von Services via Getter Methods
   - NO Business Logic im Render

**API (Simplified):**
```typescript
export const LogicGraphPanel: React.FC<{
    nodes: Node[];
    onNodeDrag: (nodeId: string, deltaX: number, deltaY: number) => void;
    onNodeDelete: (nodeId: string) => void;
    onConnectionCreate: (conn: Omit<Connection, 'id'>) => void;
    onConnectionDelete: (connectionId: string) => void;
}> = (props) => {
    // Service Instances (via Singleton)
    const selectionService = LogicGraphSelectionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();
    const dragService = LogicGraphDragService.getInstance();
    const connectionService = LogicGraphConnectionService.getInstance();
    const layerSyncService = LogicGraphLayerSyncService.getInstance();
    const coordinateService = LogicGraphCoordinateService.getInstance();
    
    // Service Initialization
    React.useEffect(() => {
        layerSyncService.initialize();
        return () => layerSyncService.cleanup();
    }, []);
    
    // Render (SVG Canvas + Delegate Events)
    return (
        <svg onMouseDown={handleCanvasMouseDown} ...>
            {/* Groups Rendering (from groupService.getAllGroups()) */}
            {/* Nodes Rendering (from props.nodes) */}
            {/* Connections Rendering (from connectionService.getAllConnections()) */}
        </svg>
    );
};
```

**Dateien:**
- Update: `src/core/ui/LogicGraphPanel.tsx` (~500 lines statt 1722)
- Update: `Anwendungsarchitektur.json` (Service Dependencies)

**Acceptance Criteria:**
- [ ] Component nutzt ALLE Services statt internem State
- [ ] Component ist < 600 lines (vorher 1722)
- [ ] NO Business Logic im Component (nur Rendering + Delegation)
- [ ] Alle existierenden Features funktionieren (NO Regressions!)
- [ ] TypeScript Errors: 0
- [ ] Browser Tests: Alle Features funktionieren

---

## 📊 Refactoring Impact Assessment

**Before Refactoring:**
- `LogicGraphPanel.tsx`: 1722 lines
- Responsibilities: 7 (Group, Node, Connection, Selection, Drag, Layer, Rendering)
- Test Coverage: Schwierig (monolithisch)
- Maintenance: Komplex (alles in einer Datei)

**After Refactoring:**
- `LogicGraphPanel.tsx`: ~500 lines (nur Rendering + Orchestration)
- Services: 6 (je ~150-300 lines)
- Total Lines: ~1850 lines (leicht mehr wegen Interfaces/JSDoc)
- Responsibilities: Klar getrennt (1 pro Service)
- Test Coverage: Einfach (jeder Service separat testbar)
- Maintenance: Modular (Änderungen isoliert)

**Benefits:**
- ✅ Einfacheres Testing (Unit Tests pro Service)
- ✅ Einfacheres Debugging (klare Verantwortlichkeiten)
- ✅ Einfachere Erweiterung (neue Features = neue Services oder bestehende erweitern)
- ✅ Wiederverwendbarkeit (Services können in anderen Panels genutzt werden)
- ✅ Bessere Code-Dokumentation (JSDoc pro Service)

**Risks:**
- ⚠️ EventBus Overhead (mehr Events zwischen Services)
- ⚠️ Potentielle Regressions (wenn Refactoring nicht sorgfältig durchgeführt)
- ⚠️ Längere Entwicklungszeit (2-3 Tage Refactoring)

**Mitigation:**
- Unit Tests MÜSSEN zu 100% passing sein VOR Commit
- Browser Tests MÜSSEN alle Features validieren
- Schrittweises Refactoring (ein Service nach dem anderen)
- NO Breaking Changes für externe Components (LayersPanel, Node.tsx)

---

## 🚨 Kritische Erfolgs-Kriterien

**BEVOR 6.3.1 + 6.4 implementiert werden können:**
- [ ] Task 6.3.0.1 - 6.3.0.8 ALLE abgeschlossen
- [ ] Alle Services haben 100% passing Unit Tests
- [ ] LogicGraphPanel.tsx < 600 lines
- [ ] KEINE Regressions in existierenden Features
- [ ] Browser Tests: Alle Features funktionieren (Selection, Drag, Groups, Connections)
- [ ] TypeScript Compilation: 0 Errors
- [ ] Dokumentation aktualisiert (Anwendungsarchitektur.json, JSDoc)

**Dann ERST:**
- ✅ Task 6.3.1 - Group Resize Handle implementieren (nutzt LogicGraphGroupService + LogicGraphDragService)
- ✅ Task 6.4 - Canvas Pan & Zoom implementieren (nutzt LogicGraphCoordinateService)

---

## 📝 Notes

**User Feedback (2025-11-19):**
> "du hast erwähnt 'Aber das ist großes Refactoring.' Plane es in Schritten um es druch zu führen."

**Implementation Strategy:**
1. Services bottom-up erstellen (Selection → Group → Drag → Connection → LayerSync → Coordinate)
2. Jeder Service MUSS Unit Tests haben BEVOR nächster Service
3. LogicGraphPanel.tsx refactoring ist LETZTER Schritt (wenn alle Services fertig)
4. Jeder Commit MUSS kompilieren + alle Tests passing
5. Browser Tests nach JEDEM Service zur Validierung

**Timeline:**
- Tag 1: Task 6.3.0.1 + 6.3.0.2 (Selection + Group Service)
- Tag 2: Task 6.3.0.3 + 6.3.0.4 (Drag + Connection Service)
- Tag 3: Task 6.3.0.5 + 6.3.0.6 (LayerSync + Coordinate Service)
- Tag 4: Task 6.3.0.7 + 6.3.0.8 (DesignControl UI + Panel Refactoring)

---

**WICHTIG:** Dieses Refactoring ist FOUNDATION für ALLE zukünftigen Logic Graph Features!
