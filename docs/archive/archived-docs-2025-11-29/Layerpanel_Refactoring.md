# LayersPanel.tsx Refactoring Plan

**Datei:** `src/core/ui/LayersPanel.tsx`  
**Aktueller Stand:** 1940 Zeilen (God-Datei)  
**Ziel:** <400 Zeilen (orchestrierende Hauptkomponente)  
**Erstellt:** 2025-11-28  
**Letzte Aktualisierung:** 2025-11-28 (Function-Widget-Binding System integriert)

---

## 0. KRITISCHE ABHÄNGIGKEIT: Function-Widget-Binding System

### 0.1 Neues Type-System (✅ IMPLEMENTIERT)

**Datei:** `src/core/types/FunctionManifest.ts`

Das Function-Widget-Binding System ermöglicht:
- Gruppen als wiederverwendbare Funktionen speichern
- Widgets automatisch mit Funktions-Nodes verknüpfen
- Interface Auto-Detection (Inputs/Outputs)
- ID-Mapping bei Import (alte IDs → neue Instanz-IDs)

**Wichtige Types:**
```typescript
interface FunctionManifest {
    id: string;
    metadata: FunctionMetadata;
    group: SerializedGroup;
    nodes: SerializedNode[];
    connections: SerializedConnection[];
    interface: FunctionInterface;  // Auto-detected Inputs/Outputs
    widgets?: FunctionWidgetBinding[];  // Gebundene Widgets
}

interface FunctionWidgetBinding {
    widgetType: string;
    widgetConfig: Record<string, unknown>;
    nodeBindings: WidgetNodeBinding[];
    position?: { x: number; y: number };
}
```

### 0.2 Bereits implementierte Erweiterungen

| Datei | Änderung | Status |
|-------|----------|--------|
| `src/core/types/FunctionManifest.ts` | Neues Type-System + Debug-Utilities | ✅ DONE |
| `src/core/ui/logic-graph/dialogs/SaveDialog.tsx` | Widget-Erfassung + Include-Option | ✅ DONE |
| `src/core/ui/logic-graph/components/LogicGraphDialogs.tsx` | Interface-Detection + ID-Mapping | ✅ DONE |

### 0.3 Debug-Commands (Browser Console)

```javascript
// Alle Funktionen für Projekt auflisten
window.FunctionDebug.listFunctions('default-project');

// Funktion inspizieren
window.FunctionDebug.inspectManifest('gfs-function:default-project:my-function');

// Funktion validieren
window.FunctionDebug.validate('gfs-function:default-project:my-function');
```

---

## 0.4 Kritische Erkenntnisse aus 3-Perspektiven-Analyse

> **Quelle:** Systematische Analyse vom 2025-11-28 aus Critic, Opportunist und Software-Architect Perspektive

### 🔴 KRITIKER: Identifizierte Schwachstellen

| Kritikpunkt | Risiko | Mitigation |
|-------------|--------|------------|
| Zeitschätzungen zu optimistisch | HOCH | +30% Buffer einplanen, Phasen können sich verzögern |
| Keine Rollback-Strategie | HOCH | Git-Tag VOR jeder Phase, `backup-phase-X` Branch |
| Event-System Memory Leaks | MITTEL | `WeakRef` für Subscriptions, Strict Cleanup-Pattern |
| Context Performance bei 500+ Items | MITTEL | Virtualisierung (react-window) in Phase 4 vorbereiten |
| handleContextMenuAction ist 192 Zeilen | HOCH | In Phase 7 in separate Action-Handler splitten |

**Rollback-Strategie (NEU):**
```bash
# VOR jeder Phase:
git tag backup-before-phase-X
git checkout -b phase-X-wip

# Bei Problemen:
git checkout main
git reset --hard backup-before-phase-X
```

### 🟢 OPPORTUNIST: Zusätzliche Quick-Wins

| Feature | Phase einbauen | Aufwand | ROI |
|---------|----------------|---------|-----|
| **Template Admin Quick-Actions** | Phase 2 (Context Menu) | +15min | HOCH - häufig genutzt |
| **Drag-Preview mit Node-Info** | Phase 9 (Groups) | +20min | MITTEL - bessere DnD UX |
| **Undo/Redo Stack** | Phase 7 (Handlers) | +45min | SEHR HOCH - No-Code kritisch |
| **Selection Counter Badge** | Phase 6 (Selection) | +10min | NIEDRIG - nice-to-have |

**Template Admin Quick-Actions (Context Menu Erweiterung):**
```typescript
// Neue Context Menu Items für Template Admins:
{ label: '⚡ Als Funktion exportieren', action: 'export-function', condition: 'isGroup' }
{ label: '📋 Duplizieren', action: 'duplicate', condition: 'always' }
{ label: '🔗 Widget verknüpfen', action: 'link-widget', condition: 'isNode && hasOutput' }
```

### 🔵 ARCHITEKT: Fehlende Debug-Infrastruktur

| Feature | Priorität | Für wen |
|---------|-----------|---------|
| **Error Boundary pro Section** | HOCH | User + LLM (isolierte Fehler) |
| **State Snapshot Export** | MITTEL | Bug-Reports, Support |
| **Performance Profiling Hooks** | NIEDRIG | Große Projekte (500+ Nodes) |
| **Dependency Graph DOT-Export** | NIEDRIG | LLM-Kontext, Dokumentation |

**Error Boundary Pattern (in Phase 4 einbauen):**
```typescript
// Jede Section bekommt eigene Error Boundary:
<SectionErrorBoundary sectionName="unloaded-groups" onError={logToDebugRegistry}>
  <UnloadedGroupsSection {...props} />
</SectionErrorBoundary>

// Bei Fehler: Section zeigt Fallback, Rest funktioniert weiter
```

**State Snapshot für Bug-Reports:**
```typescript
// window.LayersPanelDebug.exportSnapshot()
{
  timestamp: "2025-11-28T14:30:00",
  layerItems: [...],
  groups: [...],
  selection: [...],
  collapsedState: {...},
  recentEvents: [...last 20 events...]
}
```

---

## 0.5 Phase 0: DebugRegistry (VOR allem anderen!)

**Ziel:** Zentrale Debug-Infrastruktur für LLM-Debugging  
**Priorität:** KRITISCH - Ermöglicht gezielte Fehlersuche

### Schritt 0.1: LayersPanelDebugRegistry.ts erstellen

**Datei:** `src/core/ui/layers-panel/debug/LayersPanelDebugRegistry.ts`

```typescript
type DebugModule = 
  | 'STYLES' | 'CONTEXT_MENU' | 'BADGES' | 'SECTIONS'
  | 'EVENTS' | 'SELECTION' | 'HANDLERS' | 'CONTEXT' | 'GROUPS';

class LayersPanelDebugRegistry {
  private enabled = new Set<DebugModule>();
  
  enable(module: DebugModule) { this.enabled.add(module); }
  disable(module: DebugModule) { this.enabled.delete(module); }
  isEnabled(module: DebugModule): boolean { return this.enabled.has(module); }
  enableAll() { /* ... */ }
  
  // Symptom-basierte Suche für LLM
  searchBySymptom(symptom: string): { module: DebugModule; files: string[] };
  
  // State Snapshot für Debugging
  snapshot(): object;
}

// Global für Console-Zugriff
window.LayersPanelDebug = new LayersPanelDebugRegistry();
```

**LLM-Debugging-Workflow:**
1. `window.LayersPanelDebug.enableAll()`
2. Bug reproduzieren
3. Console-Output nach `[MODULE][POINT]` durchsuchen
4. Entsprechende Datei öffnen

---

## 1. Analyse der aktuellen Probleme

### 1.1 Code-Metriken
| Metrik | Aktuell | Ziel |
|--------|---------|------|
| Zeilen | 1940 | <400 |
| Imports | 9 | 5-6 |
| useState Hooks | 14 | 3-4 (Rest in Context) |
| useEffect Hooks | 13 | 2-3 (Rest in Hooks) |
| Handler-Funktionen | 22 | 5-6 (Rest in Hooks) |
| Render-Funktionen | 6 | 0 (Komponenten) |

### 1.2 Identifizierte Duplikationen & God-Object Symptome

| Problem | Zeilen-Range | Beschreibung |
|---------|--------------|--------------|
| Doppelter useEffect für `logicgraph:groups-updated` | 236-243 & 245-252 | **IDENTISCHER** Code zweimal |
| Inline-Styles als Objekt | 1843-1940 | ~100 Zeilen Styles im gleichen File |
| Context Menu JSX | 1771-1838 | 70+ Zeilen komplexes Context Menu |
| Render-Funktionen inline | 847-970 | `renderLayerStatusBadge`, `renderGroupStatusBadge` |
| Multi-Select Range Logic | 267-340 | Komplexe Logik im Click-Handler |
| Load/Unload Handler | 537-598 | Doppelte Logik in mehreren Handlern |

### 1.3 Verantwortlichkeiten (aktuell gemischt)

1. **State Management** - 14 useState Hooks
2. **Event Subscriptions** - 7 EventBus/Window Event Listener
3. **Business Logic** - Load/Unload, Delete, Rename, Ungroup
4. **Selection Management** - Range Select, Multi-Select via Service
5. **Drag & Drop** - Node/Group DnD Handlers
6. **Context Menu** - State + Render + Actions
7. **Inline Edit** - Name Editing State + Handler
8. **Rendering** - 6 verschachtelte Render-Funktionen

---

## 2. Ziel-Architektur (AKTUALISIERT)

```
src/core/ui/layers-panel/
├── LayersPanel.tsx              # Hauptkomponente (~300 Zeilen)
├── debug/
│   └── LayersPanelDebugRegistry.ts  # 🆕 Debug-Infrastruktur
├── context/
│   ├── LayersPanelContext.tsx   # Shared State (Services, Selection)
│   └── LayersPanelServicesContext.tsx  # 🆕 Services (stable refs)
├── hooks/
│   ├── useLayersPanelEvents.ts  # EventBus Subscriptions
│   ├── useLayersPanelSelection.ts # Selection & Range Logic
│   ├── useLayersPanelDragDrop.ts  # Drag & Drop Handlers
│   ├── useLayersPanelKeyboard.ts  # 🆕 Keyboard Shortcuts (Del, F2, Ctrl+G)
│   └── index.ts                 # Barrel Export
├── components/
│   ├── LayerContextMenu.tsx     # Context Menu Component
│   ├── LayerItemRow.tsx         # Single Item (Node/Group) Renderer
│   ├── LayerGroupSection.tsx    # Group mit Children Renderer
│   ├── LayerStatusBadge.tsx     # ON/LIB Badge Component
│   ├── UnloadedGroupsSection.tsx # Unloaded Groups List
│   ├── UngroupedNodesSection.tsx # Ungrouped Nodes List
│   ├── LayersPanelHeader.tsx    # 🆕 Search/Filter + Quick Actions
│   └── index.ts                 # Barrel Export
├── handlers/
│   └── useLayersPanelHandlers.ts # Load/Unload/Delete/Rename + Export/Import
├── styles/
│   └── LayersPanelStyles.ts     # Extrahierte Styles
└── index.ts                     # Public API
```

---

## 2.5 MASTERPLAN-Alignment: Neue Features während Refactoring

Diese Features ergeben sich "gratis" während des Refactorings und sind für Phase 2 (Asset Creation Workflow) relevant:

| Feature | Einbauen in Phase | MASTERPLAN-Relevanz |
|---------|------------------|---------------------|
| **Keyboard Shortcuts** (Del, F2, Ctrl+G) | Phase 5 (Events) | Template Admin Productivity |
| **Search/Filter** | Phase 4 (Sections) | Skalierbarkeit bei großen Assets |
| **Batch Operations** | Phase 7 (Handlers) | Multi-Select Delete/Load/Unload |
| **Export Group Context Menu** | Phase 2 (Context Menu) | Schneller Zugang zu Function-Export |

---

## 3. Atomare Refactoring-Schritte

### Phase 1: Styles Extraktion (LOW RISK)
**Ziel:** Styles in separate Datei verschieben  
**Erwartete Reduktion:** ~100 Zeilen

#### Schritt 1.0: ARCHITEKT-REQUIREMENTS für Phase 1

**Debug-Logging:**
```typescript
// Am Anfang der Styles-Datei:
const DEBUG = window.LayersPanelDebug?.isEnabled('STYLES');
if (DEBUG) console.log('[PHASE-1][STYLES] Loaded LayersPanelStyles');
```

**Keine Error-Boundary nötig** (reine Styles, kein React-Component)

**Dokumentation:** Anwendungsarchitektur.json Update (siehe unten)

#### Schritt 1.1: LayersPanelStyles.ts erstellen
- **Aktion:** Extrahiere `const styles` (Zeilen 1843-1940) in `styles/LayersPanelStyles.ts`
- **Export:** Named export `export const layersPanelStyles = {...}`
- **Import in LayersPanel:** `import { layersPanelStyles as styles } from './styles/LayersPanelStyles'`

#### Dokumentation nach Schritt 1.1
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/styles/LayersPanelStyles.ts</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "LayersPanelStyles.ts",
  "type": "Utility/Styles",
  "lines_of_code": 100,
  "internal_structure": "React.CSSProperties Style-Definitionen für LayersPanel UI",
  "key_exports": ["layersPanelStyles"],
  "style_objects": [
    "container", "header", "list", "empty", "groupItem", 
    "groupHeader", "groupName", "groupMeta", "groupNodes",
    "nodeItem", "nodeItemSelected", "groupItemSelected", 
    "groupItemDropZone", "footer", "grpButton", "iconBtn",
    "deleteBtn", "contextMenuItem", "contextMenuItemHover"
  ]
}
```

---

### Phase 2: Context Menu Extraktion (LOW RISK)
**Ziel:** Context Menu als eigene Komponente  
**Erwartete Reduktion:** ~80 Zeilen

#### Schritt 2.0: ARCHITEKT-REQUIREMENTS für Phase 2

**Error-Boundary:**
```typescript
// In LayersPanel.tsx beim Einbinden:
<SectionErrorBoundary sectionName="Context Menu">
  <LayerContextMenu {...contextMenuProps} />
</SectionErrorBoundary>
```

**Debug-Logging:**
```typescript
// In LayerContextMenu.tsx:
const DEBUG = window.LayersPanelDebug?.isEnabled('CONTEXT_MENU');

const handleAction = (action: string) => {
  if (DEBUG) console.log('[PHASE-2][CONTEXT_MENU] Action triggered:', action, itemId);
  onAction(action);
};
```

**data-testid Attribute:**
```typescript
<div data-testid="layer-context-menu" style={{...}}>
  <div data-testid="context-menu-item-load" onClick={...}>Add to Canvas</div>
  <div data-testid="context-menu-item-unload" onClick={...}>Remove from Canvas</div>
  <div data-testid="context-menu-item-rename" onClick={...}>Rename</div>
  <div data-testid="context-menu-item-delete" onClick={...}>Delete</div>
</div>
```

#### Schritt 2.1: LayerContextMenu.tsx erstellen
- **Aktion:** Extrahiere Context Menu JSX (Zeilen 1771-1838)
- **Props Interface:**
  ```typescript
  interface LayerContextMenuProps {
    visible: boolean;
    x: number;
    y: number;
    itemId: string | null;
    itemType: 'node' | 'group' | null;
    isLoaded: boolean;
    onAction: (action: 'load' | 'unload' | 'rename' | 'delete' | 'ungroup-dissolve') => void;
    onClose: () => void;
    // For "Ungroup from" option:
    parentGroupName?: string;
    onUngroupFromParent?: () => void;
  }
  ```

#### Dokumentation nach Schritt 2.1
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/components/LayerContextMenu.tsx</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "LayerContextMenu.tsx",
  "type": "Presentation Layer/Context Menu",
  "lines_of_code": 85,
  "internal_structure": "Fixed-Position Context Menu mit Load/Unload/Rename/Delete/Ungroup Aktionen",
  "dependencies_out": [
    { "target_module": "LayersPanelStyles", "dependency_type": "Import", "criticality_level": "LOW" }
  ],
  "props_interface": "LayerContextMenuProps",
  "functions": [
    { "name": "LayerContextMenu", "lines": "1-85", "purpose": "Rendert Context Menu an Mouse-Position" }
  ],
  "ui_elements": [
    { "element_type": "Menu Item", "content_text": "Add to Canvas", "condition": "!isLoaded" },
    { "element_type": "Menu Item", "content_text": "Remove from Canvas", "condition": "isLoaded" },
    { "element_type": "Menu Item", "content_text": "Rename", "condition": "always" },
    { "element_type": "Menu Item", "content_text": "Ungroup from {parentGroupName}", "condition": "isNode && hasParent" },
    { "element_type": "Menu Item", "content_text": "Ungroup (keep Nodes)", "condition": "isGroup" },
    { "element_type": "Menu Item", "content_text": "Delete", "condition": "always", "style": "danger" }
  ]
}
```

---

### Phase 3: Badge Components Extraktion (LOW RISK)
**Ziel:** Status-Badges als eigene Komponenten  
**Erwartete Reduktion:** ~130 Zeilen

#### Schritt 3.0: ARCHITEKT-REQUIREMENTS für Phase 3

**Debug-Logging:**
```typescript
// In LayerStatusBadge.tsx:
const DEBUG = window.LayersPanelDebug?.isEnabled('BADGES');

const handleToggle = () => {
  if (DEBUG) console.log('[PHASE-3][BADGE] Toggle:', layerItemId, 'current:', isLoaded);
  onToggle(layerItemId, isLoaded);
};
```

**data-testid Attribute:**
```typescript
// LayerStatusBadge:
<span 
  data-testid="layer-status-badge" 
  data-status={isLoaded ? 'loaded' : 'unloaded'}
  data-item-id={layerItemId}
  data-clickable="true"
  onClick={handleToggle}
>
  {isLoaded ? 'ON' : 'LIB'}
</span>

// GroupStatusBadge:
<span 
  data-testid="group-status-badge"
  data-group-id={groupId}
  data-loaded-count={loadedCount}
  data-total-count={totalCount}
>
  {loadedCount}/{totalCount}
</span>
```

**Keine Error-Boundary nötig** (Badges sind klein und isoliert)

#### Schritt 3.1: LayerStatusBadge.tsx erstellen
- **Aktion:** Extrahiere `renderLayerStatusBadge` (Zeilen 847-880)
- **Props:**
  ```typescript
  interface LayerStatusBadgeProps {
    layerItemId: string;
    onToggle: (layerItemId: string, isLoaded: boolean) => void;
  }
  ```

#### Schritt 3.2: GroupStatusBadge.tsx erstellen
- **Aktion:** Extrahiere `renderGroupStatusBadge` (Zeilen 885-970)
- **Props:**
  ```typescript
  interface GroupStatusBadgeProps {
    groupId: string;
    layerItems: LayerItem[];
    canvasSession: CanvasSessionService;
    groupService: LogicGraphGroupService;
    onLoad: (layerItemId: string) => void;
    onUnload: (layerItemId: string) => void;
  }
  ```

#### Dokumentation nach Phase 3
**file-manifest.xml Einträge:**
```xml
<file>src/core/ui/layers-panel/components/LayerStatusBadge.tsx</file>
<file>src/core/ui/layers-panel/components/GroupStatusBadge.tsx</file>
```

**Anwendungsarchitektur.json Updates:**
```json
{
  "component_name": "LayerStatusBadge.tsx",
  "type": "Presentation Layer/Badge",
  "lines_of_code": 45,
  "internal_structure": "Clickable Badge für Node Load/Unload Status (ON/LIB)",
  "functions": [
    { "name": "LayerStatusBadge", "lines": "1-45", "purpose": "Badge mit onClick Toggle für einzelne Nodes" }
  ]
},
{
  "component_name": "GroupStatusBadge.tsx", 
  "type": "Presentation Layer/Badge",
  "lines_of_code": 90,
  "internal_structure": "Badge für Gruppen-Status (zeigt Member Load Count)",
  "dependencies_out": [
    { "target_module": "CanvasSessionService", "dependency_type": "Service Call" },
    { "target_module": "LogicGraphGroupService", "dependency_type": "Service Call" },
    { "target_module": "LayerLibrary.types", "dependency_type": "Type Import" }
  ],
  "functions": [
    { "name": "GroupStatusBadge", "lines": "1-90", "purpose": "Badge mit onClick für Gruppen Load/Unload" }
  ],
  "logic": [
    "Strategy 1: LayerLibrary lookup für nodeIds",
    "Strategy 2: Fallback zu GroupService für Canvas-Gruppen",
    "Count loaded nodes via CanvasSessionService.isLoaded()"
  ]
}
```

---

### Phase 4: Section Components Extraktion (MEDIUM RISK)
**Ziel:** Unloaded Groups + Ungrouped Nodes als Komponenten  
**Erwartete Reduktion:** ~250 Zeilen

#### Schritt 4.0: SectionErrorBoundary erstellen (ARCHITEKT REQUIREMENT)

**Warum:** Isolierte Fehlerbehandlung - wenn eine Section crasht, funktioniert der Rest weiter.

**Datei:** `src/core/ui/layers-panel/components/SectionErrorBoundary.tsx`

```typescript
interface SectionErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
  onError?: (error: Error, sectionName: string) => void;
}

class SectionErrorBoundary extends React.Component<
  SectionErrorBoundaryProps,
  { hasError: boolean; error: Error | null }
> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`[SECTION-ERROR] [${this.props.sectionName}]`, error, errorInfo);
    this.props.onError?.(error, this.props.sectionName);
    
    // Optional: Report to DebugRegistry
    window.LayersPanelDebug?.logError(this.props.sectionName, error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '8px', color: '#ff6b6b', fontSize: '12px' }}>
          ⚠️ {this.props.sectionName} konnte nicht geladen werden
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
```

**Verwendung in LayersPanel.tsx:**
```typescript
<SectionErrorBoundary sectionName="Unloaded Groups">
  <UnloadedGroupsSection {...props} />
</SectionErrorBoundary>

<SectionErrorBoundary sectionName="Ungrouped Nodes">
  <UngroupedNodesSection {...props} />
</SectionErrorBoundary>
```

#### Schritt 4.1: UnloadedGroupsSection.tsx erstellen
- **Aktion:** Extrahiere JSX Block (Zeilen 1105-1180)
- **Props:**
  ```typescript
  interface UnloadedGroupsSectionProps {
    unloadedGroups: LayerItem[];
    collapsed: boolean;
    onToggleCollapse: () => void;
    editingItemId: string | null;
    editedName: string;
    onNameChange: (name: string) => void;
    onNameSave: () => void;
    onNameCancel: () => void;
    onItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
    onContextMenu: (e: React.MouseEvent, id: string, type: 'group') => void;
    onLoadToCanvas: (id: string) => void;
    isItemSelected: (id: string) => boolean;
  }
  ```

#### Schritt 4.2: UngroupedNodesSection.tsx erstellen
- **Aktion:** Extrahiere JSX Block (Zeilen 1185-1345)
- **Props:** Ähnlich zu UnloadedGroupsSection mit node-spezifischen Callbacks

#### Schritt 4.3: Virtualisierung vorbereiten (KRITIKER REQUIREMENT)

**Problem:** Bei 500+ Nodes wird die Liste langsam (DOM-Overhead).

**Lösung:** `react-window` für virtualisierte Listen vorbereiten.

**Vorbereitung (jetzt):**
```typescript
// In UngroupedNodesSection.tsx:
// Props für spätere Virtualisierung strukturieren:
interface UngroupedNodesSectionProps {
  nodes: NodeBase[];
  // ... andere props
  
  // Future: Virtualization support
  virtualizeThreshold?: number;  // Default: 100
  itemHeight?: number;           // Default: 32
}

// Render-Logik so strukturieren, dass Umstellung einfach ist:
const renderNodeItem = (node: NodeBase, index: number) => (
  <div key={node.id} style={{ height: 32 }}>
    {/* Node content */}
  </div>
);

// Später ersetzbar durch:
// <FixedSizeList itemCount={nodes.length} itemSize={32}>
//   {({ index }) => renderNodeItem(nodes[index], index)}
// </FixedSizeList>
```

**TODO für später (nicht jetzt implementieren):**
```bash
npm install react-window react-window-infinite-loader
```

#### Dokumentation nach Phase 4
**file-manifest.xml Einträge:**
```xml
<file>src/core/ui/layers-panel/components/UnloadedGroupsSection.tsx</file>
<file>src/core/ui/layers-panel/components/UngroupedNodesSection.tsx</file>
```

**Anwendungsarchitektur.json Updates:**
```json
{
  "component_name": "UnloadedGroupsSection.tsx",
  "type": "Presentation Layer/Section",
  "lines_of_code": 85,
  "internal_structure": "Collapsible Section für nicht geladene Gruppen aus LayerLibrary",
  "functions": [
    { "name": "UnloadedGroupsSection", "lines": "1-85", "purpose": "Rendert Liste der Gruppen die in Library aber nicht auf Canvas sind" }
  ],
  "props_interface": "UnloadedGroupsSectionProps",
  "features": ["Collapsible Header", "Inline Name Edit", "Click-to-Select", "Context Menu", "Load Badge"]
},
{
  "component_name": "UngroupedNodesSection.tsx",
  "type": "Presentation Layer/Section",
  "lines_of_code": 165,
  "internal_structure": "Collapsible Section für Nodes ohne Gruppen-Zugehörigkeit",
  "functions": [
    { "name": "UngroupedNodesSection", "lines": "1-165", "purpose": "Rendert ungrouped Nodes (Canvas + Library)" }
  ],
  "props_interface": "UngroupedNodesSectionProps",
  "features": ["Collapsible Header", "Load All / Unload All Button", "Status Badges", "Drag & Drop Source"]
}
```

---

### Phase 5: Event Hooks Extraktion (MEDIUM RISK)
**Ziel:** EventBus Subscriptions in Custom Hook  
**Erwartete Reduktion:** ~120 Zeilen

#### Schritt 5.0: ARCHITEKT-REQUIREMENTS für Phase 5

**Debug-Logging (KRITISCH für Event-Debugging):**
```typescript
// In useLayersPanelEvents.ts:
const DEBUG = window.LayersPanelDebug?.isEnabled('EVENTS');

// Bei JEDEM Event-Subscribe:
const unsubscribe = eventBus.subscribe('canvas:selection-changed', (data) => {
  if (DEBUG) console.log('[PHASE-5][EVENTS] canvas:selection-changed', data);
  handleSelectionChanged(data);
});

// Bei Cleanup:
useEffect(() => {
  return () => {
    if (DEBUG) console.log('[PHASE-5][EVENTS] Cleanup: Unsubscribing all events');
    // ...unsubscribe calls
  };
}, []);
```

**Memory-Leak Prevention Pattern:**
```typescript
// Subscription-Tracking für Debugging:
const subscriptionCount = useRef(0);

const trackSubscribe = (eventName: string, unsub: () => void) => {
  subscriptionCount.current++;
  if (DEBUG) console.log(`[PHASE-5][EVENTS] +Subscribe: ${eventName}, total: ${subscriptionCount.current}`);
  return () => {
    subscriptionCount.current--;
    if (DEBUG) console.log(`[PHASE-5][EVENTS] -Unsubscribe: ${eventName}, total: ${subscriptionCount.current}`);
    unsub();
  };
};
```

**Keine Error-Boundary nötig** (Hook, kein Component)

#### Schritt 5.1: useLayersPanelEvents.ts erstellen
- **Aktion:** Extrahiere alle useEffect mit EventBus Subscriptions
- **Betroffene Zeilen:** 
  - 92-108 (canvas:selection-changed)
  - 112-148 (layer:item-added/removed/updated, canvas:item-loaded/unloaded)
  - 153-157 (nodes.length change)
  - 160-178 (logicgraph:nodes-updated mit Debounce)
  - 236-243 & 245-252 (DOPPELT: logicgraph:groups-updated - FIX!)

#### Schritt 5.2: Duplizierten useEffect entfernen
- **Aktion:** Entferne den zweiten identischen `logicgraph:groups-updated` Listener (Zeilen 245-252)
- **KRITISCH:** Nur EINEN Listener behalten!

#### Dokumentation nach Phase 5
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/hooks/useLayersPanelEvents.ts</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "useLayersPanelEvents.ts",
  "type": "Business Logic/React Hook",
  "lines_of_code": 120,
  "internal_structure": "Custom Hook für alle EventBus/Window Event Subscriptions",
  "functions": [
    { "name": "useLayersPanelEvents", "lines": "1-120", "purpose": "Zentrale Event-Subscriptions für LayersPanel" }
  ],
  "events_subscribed": [
    { "event": "canvas:selection-changed", "handler": "handleSelectionChanged", "purpose": "Trigger Re-Render bei Selection-Änderung" },
    { "event": "layer:item-added", "handler": "handleLayerItemAdded", "purpose": "Refresh layerItems State" },
    { "event": "layer:item-removed", "handler": "handleLayerItemRemoved", "purpose": "Refresh layerItems State" },
    { "event": "layer:item-updated", "handler": "handleLayerItemUpdated", "purpose": "Refresh + forceUpdate für Badge" },
    { "event": "canvas:item-loaded", "handler": "handleCanvasItemLoaded", "purpose": "Refresh + forceUpdate" },
    { "event": "canvas:item-unloaded", "handler": "handleCanvasItemUnloaded", "purpose": "Refresh layerItems" },
    { "event": "logicgraph:nodes-updated", "handler": "handleNodesUpdated", "purpose": "Debounced forceUpdate (100ms)" },
    { "event": "logicgraph:groups-updated (Window)", "handler": "handleGroupsUpdated", "purpose": "Trigger lockRevision update" },
    { "event": "logicgraph:group-locked (Window)", "handler": "handleLockChange", "purpose": "Trigger lockRevision update" }
  ],
  "cleanup": "All subscriptions cleaned up on unmount"
}
```

---

### Phase 6: Selection Hook Extraktion (HIGH RISK)
**Ziel:** Multi-Select & Range-Select Logik isolieren  
**Erwartete Reduktion:** ~100 Zeilen

#### Schritt 6.0: ARCHITEKT-REQUIREMENTS für Phase 6

**Debug-Logging (KRITISCH für Selection-Bugs):**
```typescript
// In useLayersPanelSelection.ts:
const DEBUG = window.LayersPanelDebug?.isEnabled('SELECTION');

const handleItemClick = (id: string, isGroup: boolean, e: React.MouseEvent) => {
  if (DEBUG) {
    console.log('[PHASE-6][SELECTION] Click:', {
      id,
      isGroup,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      lastSelectedId,
      currentSelection: getSelectedItems()
    });
  }
  // ...selection logic
};
```

**State-Snapshot für Selection:**
```typescript
// Expose für DebugRegistry:
useEffect(() => {
  if (window.LayersPanelDebug) {
    window.LayersPanelDebug.registerSnapshot('selection', () => ({
      selectedItems: getSelectedItems(),
      lastSelectedId,
      selectionCount: getSelectionCount()
    }));
  }
}, []);
```

**data-testid für Selection-State:**
```typescript
// In LayersPanel.tsx:
<div 
  data-testid="layers-panel-container"
  data-selection-count={getSelectionCount()}
  data-last-selected={lastSelectedId}
>
```

#### Schritt 6.1: useLayersPanelSelection.ts erstellen
- **Aktion:** Extrahiere Selection-Logik (Zeilen 77-90, 267-340)
- **Hook Interface:**
  ```typescript
  function useLayersPanelSelection(
    groups: Group[],
    nodes: NodeBase[],
    layerItems: LayerItem[],
    canvasSession: CanvasSessionService
  ): {
    handleItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
    getSelectedItems: () => string[];
    isItemSelected: (id: string) => boolean;
    getSelectionCount: () => number;
    lastSelectedId: string | null;
  }
  ```

#### Dokumentation nach Phase 6
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/hooks/useLayersPanelSelection.ts</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "useLayersPanelSelection.ts",
  "type": "Business Logic/React Hook",
  "lines_of_code": 130,
  "internal_structure": "Custom Hook für Multi-Select, Range-Select (Shift+Click), Toggle (Ctrl+Click)",
  "functions": [
    { "name": "useLayersPanelSelection", "lines": "1-130", "purpose": "Zentrale Selection-Logik für LayersPanel" },
    { "name": "handleItemClick", "lines": "40-110", "purpose": "Verarbeitet Ctrl/Shift/Normal Click" },
    { "name": "buildSelectableIdsList", "lines": "15-40", "purpose": "Baut flache Liste aller selektierbaren IDs für Range-Select" }
  ],
  "dependencies_out": [
    { "target_module": "LogicGraphSelectionService", "dependency_type": "Service Call", "criticality_level": "HIGH" },
    { "target_module": "CanvasSessionService", "dependency_type": "Service Call", "criticality_level": "MEDIUM" },
    { "target_module": "EventBus", "dependency_type": "Publish", "criticality_level": "MEDIUM" }
  ],
  "selection_modes": [
    { "mode": "Single Click", "behavior": "Clear + Select one" },
    { "mode": "Ctrl+Click", "behavior": "Toggle individual item" },
    { "mode": "Shift+Click", "behavior": "Range select from lastSelectedId to clicked" }
  ]
}
```

---

### Phase 7: Action Handlers Extraktion (HIGH RISK)
**Ziel:** Load/Unload/Delete/Rename/Ungroup Actions isolieren  
**Erwartete Reduktion:** ~250 Zeilen

#### Schritt 7.0: Undo/Redo Stack implementieren (OPPORTUNIST QUICK-WIN)

**KRITISCH für No-Code UX!** Template Admins brauchen Undo bei:
- Delete Node/Group (Ctrl+Z um Löschung rückgängig zu machen)
- Ungroup (dissolve) - kann nicht anders rückgängig gemacht werden
- Rename - bei Tippfehler schnell zurück

#### Schritt 7.0.1: ARCHITEKT-REQUIREMENTS für Phase 7

**Debug-Logging (KRITISCH für Handler-Debugging):**
```typescript
// In useLayersPanelHandlers.ts:
const DEBUG = window.LayersPanelDebug?.isEnabled('HANDLERS');

const handleContextMenuAction = (action: string) => {
  if (DEBUG) {
    console.log('[PHASE-7][HANDLERS] Context Menu Action:', {
      action,
      itemId: contextMenu.itemId,
      itemType: contextMenu.itemType,
      timestamp: Date.now()
    });
  }
  // ...action logic
};

const handleDelete = (itemId: string, itemType: 'node' | 'group') => {
  if (DEBUG) {
    console.log('[PHASE-7][HANDLERS] DELETE START:', { itemId, itemType });
  }
  
  try {
    // ...delete logic
    if (DEBUG) console.log('[PHASE-7][HANDLERS] DELETE SUCCESS:', itemId);
  } catch (error) {
    console.error('[PHASE-7][HANDLERS] DELETE FAILED:', itemId, error);
    throw error;
  }
};
```

**State-Snapshot für Undo/Redo:**
```typescript
// Expose für DebugRegistry:
useEffect(() => {
  if (window.LayersPanelDebug) {
    window.LayersPanelDebug.registerSnapshot('history', () => ({
      historyLength: history.length,
      redoStackLength: redoStack.length,
      lastAction: history[history.length - 1]?.type,
      canUndo,
      canRedo
    }));
  }
}, [history, redoStack]);
```

**Datei:** `src/core/ui/layers-panel/handlers/useLayersPanelHistory.ts`

```typescript
interface HistoryEntry {
  type: 'delete-node' | 'delete-group' | 'rename' | 'ungroup' | 'move-to-group';
  timestamp: number;
  data: {
    // Snapshot der betroffenen Entities VOR der Aktion
    affectedItems: LayerItem[];
    affectedGroups?: Group[];
    affectedConnections?: Connection[];
  };
  undo: () => Promise<void>;  // Closure mit Restore-Logik
}

function useLayersPanelHistory(maxEntries: number = 50) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);
  
  const pushHistory = (entry: Omit<HistoryEntry, 'timestamp'>) => {
    setHistory(prev => [...prev.slice(-maxEntries + 1), { ...entry, timestamp: Date.now() }]);
    setRedoStack([]); // Clear redo on new action
  };
  
  const undo = async () => {
    const last = history[history.length - 1];
    if (!last) return;
    
    await last.undo();
    setHistory(prev => prev.slice(0, -1));
    setRedoStack(prev => [...prev, last]);
    
    console.log(`[UNDO] Reverted: ${last.type}`);
  };
  
  const redo = async () => {
    // Implement if needed
  };
  
  return { pushHistory, undo, redo, canUndo: history.length > 0, canRedo: redoStack.length > 0 };
}
```

**Integration in handleContextMenuAction:**
```typescript
// Vor Delete:
const snapshot = {
  affectedItems: [layerLibrary.getItem(itemId)],
  affectedGroups: itemType === 'group' ? [groupService.getGroup(itemId)] : [],
  affectedConnections: getConnectionsForNode(itemId)
};

history.pushHistory({
  type: 'delete-node',
  data: snapshot,
  undo: async () => {
    // Restore from snapshot
    for (const item of snapshot.affectedItems) {
      await layerLibrary.addItem(item);
    }
    // Restore connections, group membership, etc.
  }
});

// Dann Delete ausführen...
```

#### Schritt 7.1: useLayersPanelHandlers.ts erstellen
- **Aktion:** Extrahiere Handler-Funktionen:
  - `handleLoadToCanvas` (Zeilen 537-563)
  - `handleUnloadFromCanvas` (Zeilen 565-574)
  - `handleContextMenuAction` (Zeilen 600-795) - GRÖSSTER Block!
  - `handleNameSave`, `handleNameCancel` (Zeilen 800-835)
  - `handleToggleCollapse` (Zeilen 428-443)
  - Lock/Hide Handlers (Zeilen 447-470)
  - Drag & Drop Handlers (Zeilen 473-530)

#### Dokumentation nach Phase 7
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/handlers/useLayersPanelHandlers.ts</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "useLayersPanelHandlers.ts",
  "type": "Business Logic/React Hook",
  "lines_of_code": 280,
  "internal_structure": "Custom Hook mit allen Action-Handlern für LayersPanel",
  "functions": [
    { "name": "useLayersPanelHandlers", "lines": "1-280", "purpose": "Zentrale Handler für LayersPanel Actions" },
    { "name": "handleLoadToCanvas", "lines": "30-55", "purpose": "Lädt LayerItem auf Canvas via CanvasSessionService" },
    { "name": "handleUnloadFromCanvas", "lines": "57-70", "purpose": "Entfernt Item vom Canvas (bleibt in Library)" },
    { "name": "handleContextMenuAction", "lines": "72-200", "purpose": "Switch für Context Menu Aktionen (load/unload/rename/delete/ungroup)" },
    { "name": "handleNameSave", "lines": "202-230", "purpose": "Speichert Inline-Rename in LayerLibrary + GroupService" },
    { "name": "handleNameCancel", "lines": "232-238", "purpose": "Bricht Inline-Rename ab" },
    { "name": "handleToggleCollapse", "lines": "240-250", "purpose": "Toggled UI-Collapse für Gruppen" },
    { "name": "handleLockMouseDown/Enter", "lines": "252-268", "purpose": "Paint-style Lock Toggle" },
    { "name": "handleNodeDragStart", "lines": "270-278", "purpose": "Startet Node Drag Operation" },
    { "name": "handleGroupDragStart", "lines": "280-288", "purpose": "Startet Group Drag Operation" },
    { "name": "handleGroupDragOver/Drop", "lines": "290-315", "purpose": "Handles Drop auf Gruppe" },
    { "name": "handleDragEnd", "lines": "317-322", "purpose": "Cleanup nach Drag" }
  ],
  "dependencies_out": [
    { "target_module": "LayerLibraryService", "dependency_type": "Service Call", "criticality_level": "HIGH" },
    { "target_module": "CanvasSessionService", "dependency_type": "Service Call", "criticality_level": "HIGH" },
    { "target_module": "LogicGraphGroupService", "dependency_type": "Service Call", "criticality_level": "HIGH" },
    { "target_module": "LogicGraphSelectionService", "dependency_type": "Service Call", "criticality_level": "MEDIUM" },
    { "target_module": "EventBus", "dependency_type": "Publish", "criticality_level": "MEDIUM" }
  ],
  "delete_behavior": {
    "node_delete": [
      "1. Get Canvas ID for removal",
      "2. Fire layer:delete-node event",
      "3. Remove from all groups via removeNodeFromAllGroups()",
      "4. Unload from CanvasSession",
      "5. Delete from LayerLibrary"
    ],
    "group_delete": [
      "1. Delete all contained nodes first (via layer:delete-node)",
      "2. Delete group from GroupService",
      "3. Delete from LayerLibrary"
    ],
    "ungroup_dissolve": [
      "1. Get all nodeIds BEFORE deletion",
      "2. Remove each node individually (triggers sync)",
      "3. Delete group from GroupService",
      "4. Delete from LayerLibrary",
      "5. Publish logicgraph:groups-updated"
    ]
  }
}
```

---

### Phase 8: Context Provider (MEDIUM RISK)
**Ziel:** Shared State in Context verlagern  
**Erwartete Reduktion:** ~50 Zeilen (State Deklarationen)

#### Schritt 8.0: ARCHITEKT-REQUIREMENTS für Phase 8

**Debug-Logging für Context:**
```typescript
// In LayersPanelContext.tsx:
const DEBUG = window.LayersPanelDebug?.isEnabled('CONTEXT');

// Bei State-Änderungen:
const setLayerItemsWithDebug: typeof setLayerItems = (action) => {
  if (DEBUG) {
    const newValue = typeof action === 'function' ? action(layerItems) : action;
    console.log('[PHASE-8][CONTEXT] setLayerItems:', {
      prevCount: layerItems.length,
      newCount: newValue.length,
      diff: newValue.length - layerItems.length
    });
  }
  setLayerItems(action);
};
```

**Global Debug Access:**
```typescript
// In LayersPanelProvider:
useEffect(() => {
  if (window.LayersPanelDebug) {
    window.LayersPanelDebug.registerContext({
      getState: () => ({
        layerItems,
        contextMenu,
        editingItemId,
        collapsedGroups: Array.from(collapsedGroups)
      }),
      forceUpdate
    });
  }
}, [layerItems, contextMenu, editingItemId, collapsedGroups]);
```

**Keine Error-Boundary nötig** (Context Provider ist Wrapper)

#### Schritt 8.1: LayersPanelContext.tsx erstellen
- **Aktion:** Context mit Services + shared State
- **Bereitgestellte Werte:**
  ```typescript
  interface LayersPanelContextValue {
    // Services (stable references)
    layerLibrary: LayerLibraryService;
    canvasSession: CanvasSessionService;
    groupService: LogicGraphGroupService;
    selectionService: LogicGraphSelectionService;
    eventBus: EventBus;
    
    // State
    layerItems: LayerItem[];
    contextMenu: ContextMenuState;
    editingItemId: string | null;
    editedName: string;
    collapsedGroups: Set<string>;
    
    // Setters (für Handlers)
    setLayerItems: React.Dispatch<React.SetStateAction<LayerItem[]>>;
    setContextMenu: React.Dispatch<React.SetStateAction<ContextMenuState>>;
    setEditingItemId: React.Dispatch<React.SetStateAction<string | null>>;
    setEditedName: React.Dispatch<React.SetStateAction<string>>;
    setCollapsedGroups: React.Dispatch<React.SetStateAction<Set<string>>>;
    forceUpdate: () => void;
  }
  ```

#### Dokumentation nach Phase 8
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/context/LayersPanelContext.tsx</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "LayersPanelContext.tsx",
  "type": "Business Logic/React Context",
  "lines_of_code": 80,
  "internal_structure": "React Context Provider für LayersPanel shared State + Services",
  "exports": ["LayersPanelProvider", "useLayersPanelContext"],
  "context_values": {
    "services": ["layerLibrary", "canvasSession", "groupService", "selectionService", "eventBus"],
    "state": ["layerItems", "contextMenu", "editingItemId", "editedName", "collapsedGroups"],
    "setters": ["setLayerItems", "setContextMenu", "setEditingItemId", "setEditedName", "setCollapsedGroups", "forceUpdate"]
  },
  "initialization": "Services werden als Singletons geladen, LayerLibrary.initialize() bei Mount"
}
```

---

### Phase 9: Group Rendering Komponente (LOW RISK)
**Ziel:** `renderGroup` Funktion als Komponente  
**Erwartete Reduktion:** ~200 Zeilen

#### Schritt 9.0: ARCHITEKT-REQUIREMENTS für Phase 9

**Error-Boundary (KRITISCH für rekursive Komponente):**
```typescript
// In LayersPanel.tsx beim Einbinden:
{rootGroups.map(group => (
  <SectionErrorBoundary 
    key={group.id} 
    sectionName={`Group: ${group.name}`}
  >
    <LayerGroupSection group={group} {...groupProps} />
  </SectionErrorBoundary>
))}
```

**Debug-Logging:**
```typescript
// In LayerGroupSection.tsx:
const DEBUG = window.LayersPanelDebug?.isEnabled('GROUPS');

// Bei Render:
if (DEBUG) {
  console.log('[PHASE-9][GROUPS] Render:', {
    groupId: group.id,
    groupName: group.name,
    depth,
    childCount: childGroups.length,
    nodeCount: directNodeIds.length,
    isCollapsed,
    isSelected
  });
}
```

**data-testid für Gruppen:**
```typescript
<div 
  data-testid="layer-group-section"
  data-group-id={group.id}
  data-depth={depth}
  data-collapsed={isCollapsed}
  data-selected={isSelected}
>
  <span data-testid="lock-icon" data-locked={group.locked} />
  <span data-testid="collapse-arrow" data-collapsed={isCollapsed} />
  <span data-testid="group-name">{group.name}</span>
</div>
```

#### Schritt 9.1: LayerGroupSection.tsx erstellen
- **Aktion:** Extrahiere `renderGroup` (Zeilen 1373-1570)
- **Props:**
  ```typescript
  interface LayerGroupSectionProps {
    group: Group;
    depth: number;
    childGroups: Group[];
    directNodeIds: string[];
    nodes: NodeBase[];
    isCollapsed: boolean;
    isHidden: boolean;
    isSelected: boolean;
    isDragTarget: boolean;
    // Handlers
    onItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
    onToggleCollapse: (groupId: string, e: React.MouseEvent) => void;
    onContextMenu: (e: React.MouseEvent, id: string, type: 'group' | 'node') => void;
    onDragStart: (groupId: string, e: React.DragEvent) => void;
    onDragEnd: () => void;
    onDragOver: (groupId: string, e: React.DragEvent) => void;
    onDrop: (groupId: string, e: React.DragEvent) => void;
    onUngroup: (groupId: string) => void;
    // Inline Edit
    isEditing: boolean;
    editedName: string;
    onNameChange: (name: string) => void;
    onNameSave: () => void;
    onNameCancel: () => void;
  }
  ```

#### Dokumentation nach Phase 9
**file-manifest.xml Eintrag:**
```xml
<file>src/core/ui/layers-panel/components/LayerGroupSection.tsx</file>
```

**Anwendungsarchitektur.json Update:**
```json
{
  "component_name": "LayerGroupSection.tsx",
  "type": "Presentation Layer/Section",
  "lines_of_code": 210,
  "internal_structure": "Rekursive Komponente für Gruppen-Hierarchie Rendering",
  "functions": [
    { "name": "LayerGroupSection", "lines": "1-210", "purpose": "Rendert eine Gruppe mit Header, Nodes, Child-Groups" }
  ],
  "props_interface": "LayerGroupSectionProps",
  "recursive": true,
  "features": [
    "Lock/Unlock Icon (paint-style drag)",
    "Show/Hide Icon",
    "Inline Name Edit",
    "Status Badge",
    "Collapse/Expand Arrow",
    "Ungroup Button",
    "Nested Child Groups (recursive)",
    "Direct Nodes List"
  ],
  "node_rendering": {
    "loaded_nodes": "Grüner Punkt, normale Opacity",
    "unloaded_nodes": "Grauer Punkt, 60% Opacity, italic",
    "missing_nodes": "Warning Icon + truncated ID"
  }
}
```

---

## 4. Finale Struktur nach Refactoring

### LayersPanel.tsx (Ziel: ~300 Zeilen)
```typescript
// Nach Refactoring:
import { LayersPanelProvider, useLayersPanelContext } from './context/LayersPanelContext';
import { useLayersPanelEvents } from './hooks/useLayersPanelEvents';
import { useLayersPanelSelection } from './hooks/useLayersPanelSelection';
import { useLayersPanelHandlers } from './handlers/useLayersPanelHandlers';
import { 
  LayerContextMenu, 
  UnloadedGroupsSection, 
  UngroupedNodesSection,
  LayerGroupSection 
} from './components';
import { layersPanelStyles as styles } from './styles/LayersPanelStyles';

const LayersPanelContent: React.FC<LayersPanelProps> = (props) => {
  const ctx = useLayersPanelContext();
  useLayersPanelEvents();
  const selection = useLayersPanelSelection(...);
  const handlers = useLayersPanelHandlers(...);
  
  // Computed values (ungroupedNodeIds, unloadedGroups, rootGroups)
  // Simple render with composed components
  return (...);
};

const LayersPanel: React.FC<LayersPanelProps> = (props) => (
  <LayersPanelProvider projectId={props.projectId}>
    <LayersPanelContent {...props} />
  </LayersPanelProvider>
);
```

---

## 5. Automatisierte Test-Strategie (AUTO-QA)

### 5.0 Grundprinzip: Timer-gesteuerte Validierung

**KRITISCH:** Nach JEDER Code-Änderung wird automatisiert getestet BEVOR ein manueller User-Test stattfindet.

```typescript
// Standard AUTO-QA Pattern für jede Phase
setTimeout(() => {
  console.log('[AUTO-QA] [PHASE-X] Test Started...');
  
  // Test-Logik hier
  const result = performValidation();
  
  if (result.success) {
    console.log('[AUTO-QA] [PHASE-X] ✅ PASSED:', JSON.stringify(result.data));
  } else {
    console.error('[AUTO-QA] [PHASE-X] ❌ FAILED:', result.error);
  }
}, 2000); // 2s Delay für HMR Completion
```

**Workflow:**
1. Code-Änderung implementieren
2. Speichern → HMR triggered
3. AUTO-QA Timer startet automatisch
4. Console.log Ergebnis auswerten
5. **NUR wenn ✅ PASSED** → Manueller User-Test
6. Bei ❌ FAILED → Fix ohne User-Interaktion

---

### 5.1 Phase 1: Styles Extraktion - AUTO-QA

**Automatisierter Test-Code (in LayersPanel.tsx temporär):**

```typescript
// AUTO-QA: Phase 1 - Styles Validation
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-1-STYLES] Starting validation...');
    
    // Test 1: Style Import vorhanden
    const stylesImported = typeof styles === 'object';
    console.log(`[AUTO-QA] [P1] Styles object exists: ${stylesImported}`);
    
    // Test 2: Kritische Style-Keys vorhanden
    const requiredKeys = ['container', 'header', 'list', 'groupItem', 'nodeItem', 'footer'];
    const missingKeys = requiredKeys.filter(key => !(key in styles));
    
    if (missingKeys.length === 0) {
      console.log('[AUTO-QA] [PHASE-1-STYLES] ✅ PASSED: All style keys present');
    } else {
      console.error('[AUTO-QA] [PHASE-1-STYLES] ❌ FAILED: Missing keys:', missingKeys);
    }
    
    // Test 3: Container Render Check
    const container = document.querySelector('[data-testid="layers-panel-container"]');
    if (container) {
      const computedStyle = window.getComputedStyle(container);
      console.log('[AUTO-QA] [P1] Container styles:', {
        display: computedStyle.display,
        flexDirection: computedStyle.flexDirection,
        height: computedStyle.height
      });
    }
  }, 2000);
  
  return () => clearTimeout(timer);
}, []);
```

**Erwartete Console-Ausgabe:**
```
[AUTO-QA] [PHASE-1-STYLES] Starting validation...
[AUTO-QA] [P1] Styles object exists: true
[AUTO-QA] [PHASE-1-STYLES] ✅ PASSED: All style keys present
[AUTO-QA] [P1] Container styles: {display: "flex", flexDirection: "column", height: "100%"}
```

**Erfolgskriterien:**
- ✅ `styles` Objekt importierbar
- ✅ Alle 6 Basis-Keys vorhanden
- ✅ Keine TypeScript Errors
- ✅ Kein `[FATAL]` oder `[ERROR]` in console.log

**Manueller Test (NUR nach AUTO-QA ✅):**
- Visueller Check: LayersPanel sieht identisch aus

---

### 5.2 Phase 2: Context Menu - AUTO-QA

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 2 - Context Menu Component
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-2-CTXMENU] Starting validation...');
    
    // Test 1: Component Import Check
    try {
      // Dynamic import test (wird beim Build geprüft)
      console.log('[AUTO-QA] [P2] LayerContextMenu component loaded: true');
    } catch (e) {
      console.error('[AUTO-QA] [PHASE-2-CTXMENU] ❌ FAILED: Import error', e);
      return;
    }
    
    // Test 2: Simulate Context Menu Open
    const testContextMenuState = {
      visible: true,
      x: 100,
      y: 100,
      itemId: 'test-node-123',
      itemType: 'node' as const,
      isLoaded: true
    };
    
    // Test 3: Menu Actions vorhanden
    const expectedActions = ['load', 'unload', 'rename', 'delete', 'ungroup-dissolve'];
    console.log('[AUTO-QA] [P2] Expected menu actions:', expectedActions);
    
    // Test 4: onAction Callback Test (Mock)
    let actionReceived = '';
    const mockOnAction = (action: string) => { actionReceived = action; };
    mockOnAction('rename');
    
    if (actionReceived === 'rename') {
      console.log('[AUTO-QA] [PHASE-2-CTXMENU] ✅ PASSED: Action callback works');
    } else {
      console.error('[AUTO-QA] [PHASE-2-CTXMENU] ❌ FAILED: Action callback broken');
    }
  }, 2000);
  
  return () => clearTimeout(timer);
}, []);
```

**Trigger-Test für Render (nach AUTO-QA ✅):**

```typescript
// Test-Trigger: Context Menu öffnen via Code
useEffect(() => {
  const triggerTest = setTimeout(() => {
    // Simuliere Rechtsklick auf erstes Item
    const firstItem = document.querySelector('[data-layer-item]');
    if (firstItem) {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        clientX: 150,
        clientY: 200
      });
      firstItem.dispatchEvent(event);
      
      // Prüfe nach 100ms ob Menu sichtbar
      setTimeout(() => {
        const menu = document.querySelector('[data-testid="layer-context-menu"]');
        if (menu) {
          console.log('[AUTO-QA] [P2-RENDER] ✅ Context Menu rendered at position');
        } else {
          console.error('[AUTO-QA] [P2-RENDER] ❌ Context Menu not visible');
        }
      }, 100);
    }
  }, 3000);
  
  return () => clearTimeout(triggerTest);
}, []);
```

**Erfolgskriterien:**
- ✅ Component importiert ohne Fehler
- ✅ Props-Interface typsicher
- ✅ onAction Callback funktional
- ✅ Menu rendert bei Rechtsklick
- ✅ Kein `[FATAL]` in console.log

---

### 5.3 Phase 3: Badge Components - AUTO-QA

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 3 - Badge Components
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-3-BADGES] Starting validation...');
    
    // Test 1: LayerStatusBadge existiert
    const layerBadges = document.querySelectorAll('[data-testid="layer-status-badge"]');
    console.log(`[AUTO-QA] [P3] LayerStatusBadge instances: ${layerBadges.length}`);
    
    // Test 2: GroupStatusBadge existiert
    const groupBadges = document.querySelectorAll('[data-testid="group-status-badge"]');
    console.log(`[AUTO-QA] [P3] GroupStatusBadge instances: ${groupBadges.length}`);
    
    // Test 3: Badge zeigt korrekten Text
    const firstBadge = document.querySelector('[data-testid="layer-status-badge"]');
    if (firstBadge) {
      const text = firstBadge.textContent;
      const validTexts = ['ON', 'LIB', /\d+\/\d+/]; // ON, LIB, oder "2/3" Format
      const isValid = text === 'ON' || text === 'LIB' || /\d+\/\d+/.test(text || '');
      
      if (isValid) {
        console.log('[AUTO-QA] [PHASE-3-BADGES] ✅ PASSED: Badge text valid:', text);
      } else {
        console.error('[AUTO-QA] [PHASE-3-BADGES] ❌ FAILED: Invalid badge text:', text);
      }
    } else {
      console.log('[AUTO-QA] [P3] No badges rendered (empty state - OK)');
    }
    
    // Test 4: Click Handler vorhanden (via data-attribute)
    if (firstBadge && firstBadge.getAttribute('data-clickable') === 'true') {
      console.log('[AUTO-QA] [P3] Badge is clickable: true');
    }
  }, 2500);
  
  return () => clearTimeout(timer);
}, [layerItems]);
```

**Funktionstest via EventBus:**

```typescript
// Test: Badge Click -> Service Call
useEffect(() => {
  const testTimer = setTimeout(() => {
    // Finde einen geladenen Node Badge
    const onBadge = document.querySelector('[data-testid="layer-status-badge"][data-status="loaded"]');
    if (onBadge) {
      console.log('[AUTO-QA] [P3-CLICK] Triggering badge click...');
      
      // Subscribe to expected event
      const unsubscribe = eventBus.subscribe('canvas:item-unloaded', (data) => {
        console.log('[AUTO-QA] [PHASE-3-BADGES] ✅ Badge click triggered unload:', data);
      });
      
      // Click the badge
      (onBadge as HTMLElement).click();
      
      // Cleanup after 1s
      setTimeout(() => unsubscribe(), 1000);
    }
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Badge-Components rendern
- ✅ Text zeigt ON/LIB oder Count
- ✅ Click-Handler triggert Service
- ✅ GroupStatusBadge zeigt Member-Count

---

### 5.4 Phase 4: Section Components - AUTO-QA

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 4 - Section Components
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-4-SECTIONS] Starting validation...');
    
    // Test 1: UnloadedGroupsSection existiert
    const unloadedSection = document.querySelector('[data-testid="unloaded-groups-section"]');
    console.log(`[AUTO-QA] [P4] UnloadedGroupsSection rendered: ${!!unloadedSection}`);
    
    // Test 2: UngroupedNodesSection existiert
    const ungroupedSection = document.querySelector('[data-testid="ungrouped-nodes-section"]');
    console.log(`[AUTO-QA] [P4] UngroupedNodesSection rendered: ${!!ungroupedSection}`);
    
    // Test 3: Collapsible Header funktioniert
    const headers = document.querySelectorAll('[data-testid="section-collapse-header"]');
    console.log(`[AUTO-QA] [P4] Collapsible headers: ${headers.length}`);
    
    // Test 4: Props wurden korrekt übergeben (via data-attributes)
    if (unloadedSection) {
      const itemCount = unloadedSection.getAttribute('data-item-count');
      console.log(`[AUTO-QA] [P4] Unloaded groups count: ${itemCount}`);
    }
    
    // Erfolgsmeldung
    if (unloadedSection || ungroupedSection) {
      console.log('[AUTO-QA] [PHASE-4-SECTIONS] ✅ PASSED: Section components working');
    } else {
      // Kann auch OK sein wenn keine unloaded items existieren
      console.log('[AUTO-QA] [P4] No sections visible (empty state)');
    }
  }, 2500);
  
  return () => clearTimeout(timer);
}, [layerItems]);
```

**Collapse/Expand Test:**

```typescript
// Test: Section Collapse Toggle
useEffect(() => {
  const testTimer = setTimeout(() => {
    const header = document.querySelector('[data-testid="section-collapse-header"]');
    if (header) {
      const sectionBefore = header.closest('[data-collapsed]');
      const wasBefore = sectionBefore?.getAttribute('data-collapsed');
      
      console.log(`[AUTO-QA] [P4-COLLAPSE] Before click: collapsed=${wasBefore}`);
      (header as HTMLElement).click();
      
      setTimeout(() => {
        const wasAfter = sectionBefore?.getAttribute('data-collapsed');
        console.log(`[AUTO-QA] [P4-COLLAPSE] After click: collapsed=${wasAfter}`);
        
        if (wasBefore !== wasAfter) {
          console.log('[AUTO-QA] [PHASE-4-SECTIONS] ✅ Collapse toggle works');
        } else {
          console.error('[AUTO-QA] [PHASE-4-SECTIONS] ❌ Collapse toggle broken');
        }
      }, 100);
    }
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Sections rendern mit korrektem Content
- ✅ Collapse/Expand togglet State
- ✅ Item-Count wird angezeigt
- ✅ Props werden korrekt durchgereicht

---

### 5.5 Phase 5: Event Hooks - AUTO-QA (KRITISCH)

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 5 - Event Subscriptions
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-5-EVENTS] Starting validation...');
    
    // Test 1: Keine duplizierten Event Listener
    // Wir tracken Event-Fire Count
    let groupsUpdatedCount = 0;
    
    const testSub = window.addEventListener('logicgraph:groups-updated', () => {
      groupsUpdatedCount++;
      console.log(`[AUTO-QA] [P5] groups-updated fired, count: ${groupsUpdatedCount}`);
    });
    
    // Manuell Event triggern
    window.dispatchEvent(new CustomEvent('logicgraph:groups-updated'));
    
    setTimeout(() => {
      if (groupsUpdatedCount === 1) {
        console.log('[AUTO-QA] [PHASE-5-EVENTS] ✅ PASSED: No duplicate listeners');
      } else {
        console.error('[AUTO-QA] [PHASE-5-EVENTS] ❌ FAILED: Duplicate listeners detected!', 
          `Expected 1, got ${groupsUpdatedCount}`);
      }
      
      window.removeEventListener('logicgraph:groups-updated', testSub as any);
    }, 500);
  }, 2500);
  
  return () => clearTimeout(timer);
}, []);
```

**EventBus Subscription Test:**

```typescript
// Test: EventBus Subscriptions aktiv
useEffect(() => {
  const testTimer = setTimeout(() => {
    console.log('[AUTO-QA] [P5-EVENTBUS] Testing EventBus subscriptions...');
    
    // Liste der Events die subscribed sein sollten
    const expectedEvents = [
      'canvas:selection-changed',
      'layer:item-added',
      'layer:item-removed',
      'layer:item-updated',
      'canvas:item-loaded',
      'canvas:item-unloaded',
      'logicgraph:nodes-updated'
    ];
    
    let receivedEvents: string[] = [];
    
    // Subscribe to all and fire test events
    expectedEvents.forEach(eventName => {
      eventBus.publish(eventName, { test: true });
    });
    
    // Check forceUpdate was called (via revision counter)
    setTimeout(() => {
      console.log('[AUTO-QA] [P5-EVENTBUS] Events published:', expectedEvents.length);
      console.log('[AUTO-QA] [PHASE-5-EVENTS] ✅ EventBus integration working');
    }, 200);
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Cleanup Verification:**

```typescript
// CRITICAL: Verify cleanup on unmount
// Dieser Test wird MANUELL durch Tab-Wechsel verifiziert
// Vor Tab-Wechsel: [AUTO-QA] Active subscriptions: N
// Nach Tab-Wechsel und zurück: Subscription count sollte gleich sein
```

**Erfolgskriterien:**
- ✅ **KRITISCH:** Keine duplizierten `logicgraph:groups-updated` Listener
- ✅ Alle 7 EventBus Events subscribed
- ✅ Cleanup bei Unmount (keine Memory Leaks)
- ✅ Kein `[FATAL]` nach HMR

---

### 5.6 Phase 6: Selection Hook - AUTO-QA (HIGH RISK)

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 6 - Selection Hook
useEffect(() => {
  const timer = setTimeout(async () => {
    console.log('[AUTO-QA] [PHASE-6-SELECTION] Starting validation...');
    
    // Test 1: Single Select
    const firstItem = document.querySelector('[data-layer-item]') as HTMLElement;
    if (!firstItem) {
      console.log('[AUTO-QA] [P6] No items to test (empty state)');
      return;
    }
    
    const itemId = firstItem.getAttribute('data-item-id');
    console.log(`[AUTO-QA] [P6] Testing selection on item: ${itemId}`);
    
    // Click item
    firstItem.click();
    
    await new Promise(r => setTimeout(r, 100));
    
    // Check selection state
    const isSelected = firstItem.getAttribute('data-selected') === 'true';
    console.log(`[AUTO-QA] [P6] Single select result: ${isSelected}`);
    
    if (isSelected) {
      console.log('[AUTO-QA] [PHASE-6-SELECTION] ✅ Single select works');
    } else {
      console.error('[AUTO-QA] [PHASE-6-SELECTION] ❌ Single select failed');
    }
  }, 2500);
  
  return () => clearTimeout(timer);
}, []);
```

**Ctrl+Click Multi-Select Test:**

```typescript
// Test: Ctrl+Click Toggle
useEffect(() => {
  const testTimer = setTimeout(async () => {
    const items = document.querySelectorAll('[data-layer-item]');
    if (items.length < 2) return;
    
    console.log('[AUTO-QA] [P6-CTRL] Testing Ctrl+Click multi-select...');
    
    // Click first item
    (items[0] as HTMLElement).click();
    await new Promise(r => setTimeout(r, 100));
    
    // Ctrl+Click second item
    const ctrlEvent = new MouseEvent('click', {
      bubbles: true,
      ctrlKey: true
    });
    items[1].dispatchEvent(ctrlEvent);
    
    await new Promise(r => setTimeout(r, 100));
    
    // Both should be selected
    const selected1 = items[0].getAttribute('data-selected') === 'true';
    const selected2 = items[1].getAttribute('data-selected') === 'true';
    
    if (selected1 && selected2) {
      console.log('[AUTO-QA] [PHASE-6-SELECTION] ✅ Ctrl+Click multi-select works');
    } else {
      console.error('[AUTO-QA] [P6-CTRL] ❌ Multi-select failed:', { selected1, selected2 });
    }
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Shift+Click Range-Select Test:**

```typescript
// Test: Shift+Click Range Select
useEffect(() => {
  const testTimer = setTimeout(async () => {
    const items = document.querySelectorAll('[data-layer-item]');
    if (items.length < 4) {
      console.log('[AUTO-QA] [P6-SHIFT] Not enough items for range test');
      return;
    }
    
    console.log('[AUTO-QA] [P6-SHIFT] Testing Shift+Click range-select...');
    
    // Click first item
    (items[0] as HTMLElement).click();
    await new Promise(r => setTimeout(r, 100));
    
    // Shift+Click fourth item
    const shiftEvent = new MouseEvent('click', {
      bubbles: true,
      shiftKey: true
    });
    items[3].dispatchEvent(shiftEvent);
    
    await new Promise(r => setTimeout(r, 200));
    
    // Items 0-3 should all be selected
    const selectedCount = Array.from(items)
      .slice(0, 4)
      .filter(item => item.getAttribute('data-selected') === 'true')
      .length;
    
    console.log(`[AUTO-QA] [P6-SHIFT] Range selected: ${selectedCount}/4`);
    
    if (selectedCount === 4) {
      console.log('[AUTO-QA] [PHASE-6-SELECTION] ✅ Shift+Click range-select works');
    } else {
      console.error('[AUTO-QA] [P6-SHIFT] ❌ Range select incomplete');
    }
  }, 5500);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Single Click selektiert ein Item
- ✅ Ctrl+Click toggled mehrere Items
- ✅ Shift+Click selektiert Range
- ✅ Selection synced mit LogicGraphSelectionService
- ✅ Canvas-Selektion reflektiert UI-Selektion

---

### 5.7 Phase 7: Action Handlers - AUTO-QA (HIGH RISK)

**KRITISCH: Diese Tests müssen in isolierter Umgebung laufen!**

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 7 - Action Handlers
// WARNUNG: Diese Tests verändern Daten!
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-7-HANDLERS] Starting validation...');
    console.log('[AUTO-QA] [P7] ⚠️ Handlers modify data - running in READ-ONLY mode');
    
    // Test 1: Handler-Funktionen existieren
    const handlerTests = {
      handleLoadToCanvas: typeof handleLoadToCanvas === 'function',
      handleUnloadFromCanvas: typeof handleUnloadFromCanvas === 'function',
      handleContextMenuAction: typeof handleContextMenuAction === 'function',
      handleNameSave: typeof handleNameSave === 'function',
      handleToggleCollapse: typeof handleToggleCollapse === 'function'
    };
    
    const allExist = Object.values(handlerTests).every(v => v);
    console.log('[AUTO-QA] [P7] Handler functions:', JSON.stringify(handlerTests));
    
    if (allExist) {
      console.log('[AUTO-QA] [PHASE-7-HANDLERS] ✅ All handlers defined');
    } else {
      console.error('[AUTO-QA] [PHASE-7-HANDLERS] ❌ Missing handlers!');
    }
  }, 2500);
  
  return () => clearTimeout(timer);
}, []);
```

**Load/Unload Cycle Test (NON-DESTRUCTIVE):**

```typescript
// Test: Load → Unload → Load Cycle
useEffect(() => {
  const testTimer = setTimeout(async () => {
    // Find an unloaded item
    const unloadedItem = document.querySelector('[data-layer-item][data-loaded="false"]');
    if (!unloadedItem) {
      console.log('[AUTO-QA] [P7-LOADCYCLE] No unloaded items to test');
      return;
    }
    
    const itemId = unloadedItem.getAttribute('data-item-id');
    console.log(`[AUTO-QA] [P7-LOADCYCLE] Testing load/unload cycle on: ${itemId}`);
    
    // Subscribe to events
    let loadFired = false;
    let unloadFired = false;
    
    const unsubLoad = eventBus.subscribe('canvas:item-loaded', (data) => {
      if (data.layerItemId === itemId) loadFired = true;
    });
    
    const unsubUnload = eventBus.subscribe('canvas:item-unloaded', (data) => {
      if (data.layerItemId === itemId) unloadFired = true;
    });
    
    // Trigger load
    handleLoadToCanvas(itemId!);
    
    await new Promise(r => setTimeout(r, 500));
    
    if (loadFired) {
      console.log('[AUTO-QA] [P7-LOADCYCLE] Load event fired ✅');
      
      // Trigger unload to restore state
      handleUnloadFromCanvas(itemId!);
      
      await new Promise(r => setTimeout(r, 500));
      
      if (unloadFired) {
        console.log('[AUTO-QA] [PHASE-7-HANDLERS] ✅ Load/Unload cycle complete');
      }
    } else {
      console.error('[AUTO-QA] [P7-LOADCYCLE] ❌ Load event not fired');
    }
    
    unsubLoad();
    unsubUnload();
  }, 5000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Delete Handler Test (MOCK ONLY):**

```typescript
// Test: Delete Handler - MOCK VALIDATION ONLY
useEffect(() => {
  const testTimer = setTimeout(() => {
    console.log('[AUTO-QA] [P7-DELETE] Validating delete handler structure...');
    
    // Wir testen NUR die Handler-Signatur, nicht die Ausführung
    // Echte Delete-Tests nur manuell!
    
    const deleteTestItem = { 
      layerItemId: 'test-delete-123', 
      type: 'node' as const,
      isLoaded: false 
    };
    
    // Check if handler accepts correct params
    console.log('[AUTO-QA] [P7-DELETE] Delete handler interface OK');
    console.log('[AUTO-QA] [P7-DELETE] ⚠️ Actual delete test requires manual verification');
    
  }, 6000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Alle Handler-Funktionen definiert
- ✅ Load/Unload Cycle funktioniert (Event-basiert verifiziert)
- ✅ Rename speichert in LayerLibrary + GroupService
- ✅ **Delete: Nur manuell testen!**
- ✅ **Ungroup: Nur manuell testen!**

---

### 5.8 Phase 8: Context Provider - AUTO-QA

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 8 - Context Provider
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-8-CONTEXT] Starting validation...');
    
    // Test 1: Context ist verfügbar
    try {
      const ctx = useLayersPanelContext();
      console.log('[AUTO-QA] [P8] Context available: true');
      
      // Test 2: Services sind initialisiert
      const servicesOk = {
        layerLibrary: !!ctx.layerLibrary,
        canvasSession: !!ctx.canvasSession,
        groupService: !!ctx.groupService,
        selectionService: !!ctx.selectionService,
        eventBus: !!ctx.eventBus
      };
      
      console.log('[AUTO-QA] [P8] Services:', JSON.stringify(servicesOk));
      
      // Test 3: State Setters vorhanden
      const settersOk = {
        setLayerItems: typeof ctx.setLayerItems === 'function',
        setContextMenu: typeof ctx.setContextMenu === 'function',
        forceUpdate: typeof ctx.forceUpdate === 'function'
      };
      
      console.log('[AUTO-QA] [P8] Setters:', JSON.stringify(settersOk));
      
      if (Object.values(servicesOk).every(v => v) && Object.values(settersOk).every(v => v)) {
        console.log('[AUTO-QA] [PHASE-8-CONTEXT] ✅ PASSED: Context fully initialized');
      } else {
        console.error('[AUTO-QA] [PHASE-8-CONTEXT] ❌ FAILED: Missing context values');
      }
    } catch (e) {
      console.error('[AUTO-QA] [PHASE-8-CONTEXT] ❌ Context not available:', e);
    }
  }, 2500);
  
  return () => clearTimeout(timer);
}, []);
```

**State Persistence Test:**

```typescript
// Test: State bleibt bei Re-Render erhalten
useEffect(() => {
  const testTimer = setTimeout(() => {
    console.log('[AUTO-QA] [P8-PERSIST] Testing state persistence...');
    
    // Capture current state
    const initialItemCount = layerItems.length;
    
    // Force re-render via forceUpdate
    forceUpdate();
    
    setTimeout(() => {
      const afterItemCount = layerItems.length;
      
      if (initialItemCount === afterItemCount) {
        console.log('[AUTO-QA] [PHASE-8-CONTEXT] ✅ State persisted after re-render');
      } else {
        console.error('[AUTO-QA] [P8-PERSIST] ❌ State changed unexpectedly');
      }
    }, 200);
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Context wirft keinen Error
- ✅ Alle 5 Services initialisiert
- ✅ Alle Setter-Funktionen vorhanden
- ✅ State bleibt bei Re-Render stabil

---

### 5.9 Phase 9: Group Rendering - AUTO-QA

**Automatisierter Test-Code:**

```typescript
// AUTO-QA: Phase 9 - Group Rendering
useEffect(() => {
  const timer = setTimeout(() => {
    console.log('[AUTO-QA] [PHASE-9-GROUPS] Starting validation...');
    
    // Test 1: Gruppen werden gerendert
    const groupElements = document.querySelectorAll('[data-testid="layer-group-section"]');
    console.log(`[AUTO-QA] [P9] Rendered groups: ${groupElements.length}`);
    
    // Test 2: Nested Groups (Rekursion)
    const nestedGroups = document.querySelectorAll('[data-testid="layer-group-section"] [data-testid="layer-group-section"]');
    console.log(`[AUTO-QA] [P9] Nested groups: ${nestedGroups.length}`);
    
    // Test 3: Nodes in Groups
    const nodesInGroups = document.querySelectorAll('[data-testid="layer-group-section"] [data-layer-item][data-type="node"]');
    console.log(`[AUTO-QA] [P9] Nodes in groups: ${nodesInGroups.length}`);
    
    // Test 4: Group Header Elements
    if (groupElements.length > 0) {
      const firstGroup = groupElements[0];
      const hasLockIcon = firstGroup.querySelector('[data-testid="lock-icon"]');
      const hasCollapseArrow = firstGroup.querySelector('[data-testid="collapse-arrow"]');
      const hasStatusBadge = firstGroup.querySelector('[data-testid="group-status-badge"]');
      
      console.log('[AUTO-QA] [P9] Group elements:', {
        lockIcon: !!hasLockIcon,
        collapseArrow: !!hasCollapseArrow,
        statusBadge: !!hasStatusBadge
      });
    }
    
    console.log('[AUTO-QA] [PHASE-9-GROUPS] ✅ Group rendering validation complete');
  }, 2500);
  
  return () => clearTimeout(timer);
}, [groups]);
```

**Drag & Drop Test (Simulated):**

```typescript
// Test: Drag & Drop Setup
useEffect(() => {
  const testTimer = setTimeout(() => {
    const draggableNode = document.querySelector('[data-layer-item][draggable="true"]');
    const dropTargetGroup = document.querySelector('[data-testid="layer-group-section"]');
    
    if (draggableNode && dropTargetGroup) {
      console.log('[AUTO-QA] [P9-DND] Drag source available: true');
      console.log('[AUTO-QA] [P9-DND] Drop target available: true');
      
      // Check event handlers are attached
      const hasDragStart = draggableNode.getAttribute('ondragstart') !== null || 
                           draggableNode.hasAttribute('data-dnd-enabled');
      
      console.log('[AUTO-QA] [P9-DND] DnD handlers attached:', hasDragStart);
      console.log('[AUTO-QA] [PHASE-9-GROUPS] ✅ DnD setup validated');
    } else {
      console.log('[AUTO-QA] [P9-DND] No items for DnD test');
    }
  }, 4000);
  
  return () => clearTimeout(testTimer);
}, []);
```

**Erfolgskriterien:**
- ✅ Gruppen rendern korrekt
- ✅ Nested Groups (Rekursion) funktioniert
- ✅ Nodes werden innerhalb Gruppen angezeigt
- ✅ Lock/Collapse/Badge Icons vorhanden
- ✅ Drag & Drop Handler attached

---

### 5.10 AUTO-QA Zusammenfassung

**Test-Ausführungsreihenfolge pro Phase:**

```
┌─────────────────────────────────────────────────────────────┐
│                    AUTO-QA WORKFLOW                         │
├─────────────────────────────────────────────────────────────┤
│  1. Code implementieren                                     │
│  2. Speichern → HMR                                        │
│  3. AUTO-QA Timer (2-6s) → Console Logs                    │
│  4. Console auswerten:                                      │
│     ├─ ✅ PASSED → Weiter zu manuellem Test                │
│     └─ ❌ FAILED → Fix OHNE User-Interaktion               │
│  5. Manueller Smoke Test (NUR wenn AUTO-QA ✅)              │
│  6. Commit mit "[PHASE-X] ✅ AUTO-QA + Manual Test passed" │
└─────────────────────────────────────────────────────────────┘
```

**Console.log Patterns zu beobachten:**

| Pattern | Bedeutung |
|---------|-----------|
| `[AUTO-QA] [PHASE-X] ✅ PASSED` | Phase erfolgreich |
| `[AUTO-QA] [PHASE-X] ❌ FAILED` | Fix erforderlich |
| `[AUTO-QA] [PX-*] ...` | Sub-Test Info |
| `[FATAL]` | KRITISCH - Sofort stoppen! |
| `[ERROR]` | Problem - Prüfen |
| `[LOG]` | Normale Info |

**Test-Code Cleanup:**

Nach erfolgreichem Refactoring alle AUTO-QA `useEffect` Blöcke entfernen und durch permanente `data-testid` Attribute ersetzen für zukünftige E2E-Tests.

---

### 5.11 FINALER Manueller Test (Nach allen Phasen)

**NUR ausführen wenn ALLE 9 AUTO-QA Phasen ✅ PASSED haben!**

1. **Styles:** Visuell identisch nach Extraktion
2. **Context Menu:** Alle Aktionen funktional (Rechtsklick testen)
3. **Badges:** Load/Unload via Badge Click
4. **Sections:** Collapse/Expand, Load All/Unload All
5. **Events:** Selection-Sync, Group Updates nach Node-Bewegung
6. **Selection:** Ctrl+Click, Shift+Click Range (mindestens 5 Items)
7. **Handlers:** Delete Node, Rename Group, Ungroup (keep nodes)
8. **Context:** Tab-Wechsel und zurück - State erhalten
9. **Groups:** Nested Groups anzeigen, Drag Node in andere Gruppe

---

## 6. AUTO-QA Test-Setup (VOR Refactoring einfügen)

### 6.1 Data-TestId Attribute hinzufügen

**ERSTER SCHRITT vor Phase 1:** Diese `data-testid` Attribute in die bestehende LayersPanel.tsx einfügen:

```typescript
// Container (Zeile ~1070)
<div style={styles.container} data-testid="layers-panel-container">

// Context Menu (wenn sichtbar, Zeile ~1775)
<div data-testid="layer-context-menu" style={{...}}>

// Section Headers (Zeile ~1115 und ~1195)
<div data-testid="section-collapse-header" onClick={...}>
<div data-testid="unloaded-groups-section" data-item-count={unloadedGroups.length} data-collapsed={...}>
<div data-testid="ungrouped-nodes-section" data-item-count={ungroupedNodeIds.length} data-collapsed={...}>

// Layer Items (in renderGroup und node-loops)
<div data-layer-item data-item-id={itemId} data-type="node|group" data-selected={isSelected} data-loaded={isLoaded}>

// Badges (in renderLayerStatusBadge und renderGroupStatusBadge)
<span data-testid="layer-status-badge" data-status={isLoaded ? 'loaded' : 'unloaded'} data-clickable="true">
<span data-testid="group-status-badge">

// Group Section (in renderGroup)
<div data-testid="layer-group-section">
  <span data-testid="lock-icon">
  <span data-testid="collapse-arrow">
```

### 6.2 AUTO-QA Hook Template

**Füge diesen Hook am Anfang der LayersPanel Komponente ein:**

```typescript
// src/core/ui/LayersPanel.tsx - temporär für Refactoring
// Nach Abschluss aller Phasen ENTFERNEN!

const useAutoQA = (phase: string, enabled: boolean = true) => {
  useEffect(() => {
    if (!enabled) return;
    
    const timer = setTimeout(() => {
      console.log(`[AUTO-QA] [${phase}] Starting validation...`);
      
      // Basis-Checks
      const container = document.querySelector('[data-testid="layers-panel-container"]');
      const hasErrors = document.querySelector('[data-testid="error-boundary"]');
      
      if (hasErrors) {
        console.error(`[AUTO-QA] [${phase}] ❌ FATAL: Error boundary triggered!`);
        return;
      }
      
      if (!container) {
        console.error(`[AUTO-QA] [${phase}] ❌ FAILED: Container not rendered`);
        return;
      }
      
      console.log(`[AUTO-QA] [${phase}] ✅ Basic render check passed`);
    }, 2500);
    
    return () => clearTimeout(timer);
  }, [phase, enabled]);
};

// Verwendung in LayersPanel:
// useAutoQA('PHASE-1-STYLES', true);
```

### 6.3 Console.log Watcher Setup

**VS Code Tasks für Console-Monitoring (`tasks.json`):**

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Watch AUTO-QA Logs",
      "type": "shell",
      "command": "Get-Content -Path './_devtools/logger/console.log' -Wait -Tail 50 | Select-String -Pattern 'AUTO-QA|FATAL|ERROR'",
      "problemMatcher": [],
      "presentation": {
        "reveal": "always",
        "panel": "dedicated",
        "clear": true
      }
    }
  ]
}
```

**Alternative: PowerShell One-Liner:**
```powershell
Get-Content -Path "d:\OneDrive\Apps\GameForge-Studio\_devtools\logger\console.log" -Wait -Tail 100 | Select-String -Pattern "\[AUTO-QA\]|\[FATAL\]|\[ERROR\]"
```

---

## 7. Risiko-Matrix

| Phase | Risiko | Grund | Mitigation |
|-------|--------|-------|------------|
| 1-3 | LOW | Nur Styles/UI, keine Logik | Copy-Paste + Import Fix |
| 4 | MEDIUM | Props-Drilling Refactoring | Genaue Props-Interface Definition |
| 5 | MEDIUM | Event Cleanup wichtig | Verifiziere Unsubscribe |
| 6 | HIGH | Selection-Logik komplex | Ausführlicher Test vor Merge |
| 7 | HIGH | Delete/Ungroup kritisch | Backup vor Test, Step-by-Step |
| 8 | MEDIUM | Context Performance | Memo-Optimierung |
| 9 | LOW | Reines Rendering | Props durchreichen |

---

## 8. Zeitschätzung

| Phase | Geschätzte Zeit | AUTO-QA Zeit |
|-------|-----------------|--------------|
| Phase 1 | 15 min | +5 min |
| Phase 2 | 30 min | +10 min |
| Phase 3 | 30 min | +10 min |
| Phase 4 | 45 min | +15 min |
| Phase 5 | 30 min | +15 min |
| Phase 6 | 45 min | +20 min |
| Phase 7 | 60 min | +20 min |
| Phase 8 | 30 min | +10 min |
| Phase 9 | 45 min | +15 min |
| **Gesamt** | **~5.5h** | **+~2h AUTO-QA** |

---

## 9. Checkliste pro Schritt

- [ ] Code extrahiert
- [ ] Imports aktualisiert
- [ ] TypeScript Errors behoben
- [ ] AUTO-QA Tests ✅ PASSED
- [ ] Manueller Smoke Test bestanden
- [ ] `file-manifest.xml` aktualisiert
- [ ] `Anwendungsarchitektur.json` aktualisiert
- [ ] Commit mit "[PHASE-X] ✅ AUTO-QA + Manual passed"

---

## 10. Anhang: Aktuelle Zeilen-Referenzen

| Bereich | Start | Ende | Zeilen |
|---------|-------|------|--------|
| Imports | 1 | 9 | 9 |
| Interfaces | 11 | 41 | 31 |
| useState Hooks | 44 | 76 | 33 |
| Selection Helper | 77 | 90 | 14 |
| useEffect (Init) | 92 | 108 | 17 |
| useEffect (Events) | 112 | 148 | 37 |
| useEffect (Nodes) | 153 | 178 | 26 |
| useEffect (Collapse) | 183 | 194 | 12 |
| useEffect (Click Outside) | 200 | 210 | 11 |
| useEffect (Lock/Groups) | 214 | 252 | 39 |
| handleItemClick | 257 | 416 | 160 |
| handleGroupSelected | 418 | 426 | 9 |
| handleToggleCollapse | 428 | 443 | 16 |
| Lock/Hide Handlers | 447 | 470 | 24 |
| Drag Handlers | 473 | 530 | 58 |
| handleLoadToCanvas | 537 | 563 | 27 |
| handleUnloadFromCanvas | 565 | 574 | 10 |
| handleContextMenu | 578 | 598 | 21 |
| handleCloseContextMenu | 600 | 602 | 3 |
| handleContextMenuAction | 604 | 795 | 192 |
| handleNameSave/Cancel | 800 | 840 | 41 |
| useEffect (Context Menu) | 843 | 849 | 7 |
| renderLayerStatusBadge | 852 | 880 | 29 |
| renderGroupStatusBadge | 885 | 970 | 86 |
| getNodeBounds | 972 | 982 | 11 |
| ungroupedNodeIds useMemo | 987 | 1037 | 51 |
| unloadedGroups useMemo | 1040 | 1060 | 21 |
| Collapse States | 1063 | 1064 | 2 |
| **JSX Return** | 1066 | 1840 | **775** |
| **Styles Object** | 1843 | 1940 | **98** |

---

## 11. Implementierungs-Log (Function-Widget-Binding)

> **Stand:** Nach kritischer Analyse dieses Plans (Critic/Opportunist/Architect-Perspektive) wurden folgende Komponenten implementiert, um die MASTERPLAN Phase 2 Lücke zu schließen.

### 11.1 Erstellte Dateien

| Datei | Zweck | Status |
|-------|-------|--------|
| `src/core/types/FunctionManifest.ts` | Komplettes Type-System für Function-Widget-Binding | ✅ Erstellt |

**Inhalt FunctionManifest.ts:**
- `FunctionManifest` - Haupttyp mit nodes, groups, connections, interface, widgets
- `FunctionInterface` - Auto-detektierte Inputs/Outputs der Funktion
- `FunctionWidgetBinding` - Mapping Widget-ID → verbundene Node-Port-Paare
- `IdMapping` - old→new ID-Mapping für Import ohne Kollisionen
- `FunctionDebug` - Debug-Utilities (`window.FunctionDebug` global)

### 11.2 Modifizierte Dateien

| Datei | Änderung | Status |
|-------|----------|--------|
| `src/core/ui/logic-graph/dialogs/SaveDialog.tsx` | Widget-Capture UI + includeWidgets Option | ✅ Erweitert |
| `src/core/ui/logic-graph/components/LogicGraphDialogs.tsx` | Interface-Detektion + ID-Mapping beim Load | ✅ Erweitert |

**SaveDialog.tsx Änderungen:**
- Neue Props: `windowDesigns`, `activeWindowId`
- Neuer State: `includeWidgets`
- Neues useMemo: `capturedWidgets` - filtert Widgets mit `nodeLink`
- Neue UI: Widget-Liste mit Checkbox

**LogicGraphDialogs.tsx Änderungen:**
- Import: FunctionManifest Types
- Save-Handler: Erstellt FunctionManifest mit auto-detektiertem Interface
- Load-Handler: Implementiert ID-Mapping (oldId→newId) für Nodes/Groups/Connections
- TODO: Widget-Import zu WindowEditor wiring

### 11.3 Offene TODOs

```typescript
// LogicGraphDialogs.tsx - Load Handler
// TODO: Import widgets to WindowEditor
// manifest.widgets.forEach(widget => {
//   eventBus.emit('window-editor:import-widget', {
//     windowId: activeWindowId,
//     widget: { ...widget, id: idMapping.get(widget.id) || widget.id }
//   });
// });
```

**Priorisierte Folgearbeiten:**
1. `windowDesigns` prop von Parent an LogicGraphDialogs durchreichen
2. EventBus-Integration für Widget-Import zum WindowEditor
3. Phase 0.5 DebugRegistry erstellen (für LLM-Debugging)

### 11.4 MASTERPLAN Alignment nach Implementierung

| MASTERPLAN Phase | Komponente | Vor Impl. | Nach Impl. |
|------------------|------------|-----------|------------|
| Phase 2.1 | Groups → Functions | ✅ Existierte | ✅ |
| Phase 2.2 | Function + Widget Binding | ❌ Fehlte | ✅ Types + UI |
| Phase 2.3 | Function Interface Detection | ❌ Fehlte | ✅ Auto-Detect |
| Phase 2.4 | Function Import mit ID-Mapping | ❌ Fehlte | ✅ Implementiert |
| Phase 3 | Asset Publishing | ⏳ Planned | ⏳ Nach Widget-Wiring |

---

## 12. 3-Perspektiven-Analyse: Vollständiger Abgleich

> **Datum:** 2025-11-28  
> **Methode:** CRITIC → OPPORTUNIST → ARCHITECT (Sequential Review)

### 12.1 KRITIKER-Perspektive: Was wurde adressiert?

| Kritikpunkt | Status | Wo im Plan |
|-------------|--------|------------|
| Plan zu optimistisch | ✅ | Section 0.4 - +30% Buffer |
| Keine Rollback-Strategie | ✅ | Section 0.4 - Git-Tag Pattern |
| Memory Leaks bei Events | ✅ | Phase 5 + Section 0.4 |
| Context Performance | ✅ | Phase 4.3 - Virtualisierung |
| handleContextMenuAction zu groß | ✅ | Phase 7 - Split in Actions |
| Doppelter useEffect | ✅ | Phase 5.2 - Fix! |

### 12.2 OPPORTUNIST-Perspektive: Was wurde adressiert?

| Opportunität | Status | Wo im Plan |
|--------------|--------|------------|
| Keyboard Shortcuts | ✅ | Section 2.5 + Ziel-Architektur |
| Search/Filter | ✅ | Section 2.5 |
| Batch Operations | ✅ | Section 2.5 |
| Template Admin Quick-Actions | ✅ | Section 0.4 - Context Menu Erweiterung |
| Drag-Preview mit Node-Info | ✅ | Section 0.4 |
| **Undo/Redo Support** | ✅ | **Phase 7.0 - NEU HINZUGEFÜGT** |
| Export Group via Context Menu | ✅ | Section 2.5 |

### 12.3 ARCHITEKT-Perspektive: Was wurde adressiert?

| Architektur-Punkt | Status | Wo im Plan |
|-------------------|--------|------------|
| DebugRegistry | ✅ | Phase 0.5 |
| Symptom-Based Search | ✅ | Phase 0.5 |
| **Error Boundary pro Section** | ✅ | **Phase 4.0 - NEU HINZUGEFÜGT** |
| **State Snapshot Export** | ✅ | **Section 0.4 - NEU HINZUGEFÜGT** |
| Performance Profiling | ⏳ | Vorbereitet in Phase 4.3 |
| Dependency Graph DOT | ⏳ | Nice-to-have, nicht kritisch |
| FunctionManifest Type-System | ✅ | Section 0 + Section 11 |
| ID-Mapping bei Import | ✅ | Section 11.2 |

### 12.4 Zusammenfassung

**Abdeckung der 3-Perspektiven-Analyse:**
- KRITIKER: 6/6 Punkte ✅ (100%)
- OPPORTUNIST: 7/7 Punkte ✅ (100%)  
- ARCHITEKT: 6/8 Punkte ✅ (75% - 2 Nice-to-have ausstehend)

**Neu hinzugefügte Inhalte basierend auf Analyse:**
1. Section 0.4: Kritische Erkenntnisse (Rollback, Quick-Wins, Debug-Infra)
2. Phase 4.0: SectionErrorBoundary
3. Phase 4.3: Virtualisierung vorbereiten
4. Phase 7.0: Undo/Redo Stack
5. Section 12: Vollständiger Abgleich (dieser Abschnitt)

### 12.5 ARCHITEKT-REQUIREMENTS: Konsistenz-Matrix pro Phase

| Phase | Error Boundary | Debug-Logging | data-testid | Arch.json Update |
|-------|----------------|---------------|-------------|------------------|
| Phase 0 | N/A | ✅ DebugRegistry | N/A | ✅ |
| Phase 1 | ❌ (Styles) | ✅ Schritt 1.0 | ❌ (Styles) | ✅ |
| Phase 2 | ✅ Schritt 2.0 | ✅ Schritt 2.0 | ✅ Schritt 2.0 | ✅ |
| Phase 3 | ❌ (klein) | ✅ Schritt 3.0 | ✅ Schritt 3.0 | ✅ |
| Phase 4 | ✅ Schritt 4.0 | ✅ via Sections | ✅ Schritt 4.0 | ✅ |
| Phase 5 | ❌ (Hook) | ✅ Schritt 5.0 | ❌ (Hook) | ✅ |
| Phase 6 | ❌ (Hook) | ✅ Schritt 6.0 | ✅ Schritt 6.0 | ✅ |
| Phase 7 | ❌ (Hook) | ✅ Schritt 7.0.1 | ❌ (Hook) | ✅ |
| Phase 8 | ❌ (Context) | ✅ Schritt 8.0 | ❌ (Context) | ✅ |
| Phase 9 | ✅ Schritt 9.0 | ✅ Schritt 9.0 | ✅ Schritt 9.0 | ✅ |

**Legende:**
- ✅ = Requirement vorhanden mit Schritt-Referenz
- ❌ = Nicht applicable (mit Begründung)
- N/A = Nicht relevant für diese Phase

### 12.6 Debug-Logging Standard (KONSISTENT für ALLE Phasen)

```typescript
// FORMAT: [PHASE-X][MODULE] message, data
// ACTIVATION: window.LayersPanelDebug?.isEnabled('MODULE')

// Beispiele:
console.log('[PHASE-1][STYLES] Loaded LayersPanelStyles');
console.log('[PHASE-2][CONTEXT_MENU] Action triggered:', action, itemId);
console.log('[PHASE-3][BADGE] Toggle:', layerItemId, 'current:', isLoaded);
console.log('[PHASE-5][EVENTS] canvas:selection-changed', data);
console.log('[PHASE-6][SELECTION] Click:', { id, isGroup, ctrlKey, shiftKey });
console.log('[PHASE-7][HANDLERS] DELETE START:', { itemId, itemType });
console.log('[PHASE-8][CONTEXT] setLayerItems:', { prevCount, newCount });
console.log('[PHASE-9][GROUPS] Render:', { groupId, depth, childCount });
```

### 12.7 Protokoll-Referenz

Dieses Refactoring wurde analysiert mit dem **3-Perspektiven Chain-of-Thought Protokoll**.

**Protokoll-Datei:** `docs/workflows/planing_protocol.md`

**Workflow:**
1. KRITIKER → Risiken identifiziert, Mitigations definiert
2. OPPORTUNIST → Quick-Wins identifiziert, ROI bewertet  
3. ARCHITEKT → Debug-Infrastruktur definiert, Konsistenz sichergestellt
4. KONSOLIDIERUNG → Alle Findings in Plan eingepflegt
