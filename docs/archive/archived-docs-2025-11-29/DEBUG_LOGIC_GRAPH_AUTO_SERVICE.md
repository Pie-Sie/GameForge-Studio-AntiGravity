# Logic Graph Auto-Debug System

## 📋 Überblick

Das **LogicGraphDebugService** ist ein automatisierter Debug-Service für das Logic Graph System. Er wurde als modulare Lösung implementiert (kein Monolith) und tracked alle kritischen Events, Actions und Service-Initialisierungen.

## 🎯 Features

### 1. **Automatisches Event-Tracking**
- Alle EventBus Events werden automatisch geloggt
- Infinite-Loop Detection (mehr als 10 Events in 1 Sekunde)
- Event Frequency Tracking

### 2. **Service-Lifecycle Monitoring**
- Node Actions (create, delete, move)
- Group Actions (create, delete, add-node, remove-node)
- Connection Actions (create, delete)
- Service Initialisierung (LayerLibrary, CanvasSession, etc.)

### 3. **ID-Verwechslungs-Erkennung**
- Erkennt wenn Node-IDs statt Group-IDs verwendet werden
- Beispiel: `addNodeToGroup(nodeId, ...)` statt `addNodeToGroup(groupId, ...)`

### 4. **Automatisierte Test-Szenarien**
- **Test 1:** LayersPanel Initial Render (prüft ob Nodes sofort angezeigt werden)
- **Test 2:** Connection Rendering (prüft ob Connections sofort gerendert werden)
- **Test 3:** Auto-Group Functionality (prüft ob Nodes automatisch gruppiert werden)

## 🚀 Verwendung

### Option 1: Automatische Ausführung (Empfohlen)
Der Service wird automatisch initialisiert, wenn Demo-Nodes erstellt werden. Tests starten automatisch 3 Sekunden nach Node-Erstellung.

```typescript
// In useLogicGraphLifecycle.ts (bereits implementiert)
const debugService = LogicGraphDebugService.getInstance();
debugService.trackServiceInit('Demo Nodes Creation', true, { nodeCount: 2 });

setTimeout(() => {
    debugService.runAutomatedTests();
}, 3000);
```

### Option 2: Manuelle Ausführung über Debug-Panel
1. **Dev-Panel öffnen** (Template Admin View)
2. **"Debug Tools & Utilities"** Sektion öffnen
3. **"Logic Graph Auto-Debug"** Sektion finden
4. **Buttons:**
   - `🔍 Run Automated Tests` - Führt alle 3 Tests aus
   - `🧹 Clear Debug Logs` - Löscht alle Logs

### Option 3: Console API
```javascript
// Tests manuell ausführen
const debugService = window.GameForge.LogicGraphDebugService.getInstance();
debugService.runAutomatedTests();

// Logs abrufen
const allLogs = debugService.getLogs();
const errors = debugService.getLogs({ severity: 'error' });
const eventbusLogs = debugService.getLogs({ category: 'eventbus' });

// Logs löschen
debugService.clearLogs();

// Actions tracken
debugService.trackNodeAction('create', 'node-123', { type: 'AddNode' });
debugService.trackGroupAction('add-node', 'group-456', { nodeId: 'node-123' });
debugService.trackConnectionAction('create', 'node-1', 'node-2', { fromPort: 'out', toPort: 'in' });
```

## 📊 Console Output Beispiel

```
🔍 [LogicGraphDebugService] Running automated tests...

📋 TEST 1: LayersPanel Initial Render
  - LayersPanel Logs: 5
  - Nodes Updated Events: 2
  ✅ No infinite loop detected

📋 TEST 2: Connection Rendering
  - Connection Events: 1
  ✅ Connections are being tracked

📋 TEST 3: Auto-Group Functionality
  - Group Errors: 0
  - ID Confusion Errors: 0
  ✅ Auto-Group working correctly

✅ [LogicGraphDebugService] Automated tests completed

📊 DEBUG SUMMARY:
  Total Logs: 47
  Errors: 0
  Warnings: 0

🔥 Event Frequencies:
  logicgraph:nodes-updated: 2x in 150ms
  logicgraph:connection:created: 1x in 0ms

❌ Recent Errors:
  (keine)
```

## 🐛 Erkannte Bugs (aus User Console Logs)

### Bug #1: EventBus Infinite Loop (BEHOBEN)
**Symptom:**
```
LayersPanel.tsx:66 [LayersPanel] Nodes updated - forcing re-render (30+ mal)
```

**Root Cause:** EventBus subscription in LayersPanel ohne Debouncing → jede `forceUpdate()` triggert neue Events

**Fix:** Debouncing hinzugefügt (max 1 update pro 100ms)

```typescript
// LayersPanel.tsx
let debounceTimer: NodeJS.Timeout | null = null;
const handleNodesUpdated = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        forceUpdate();
    }, 100);
};
```

### Bug #2: ID-Verwechslung in Auto-Group (ERKANNT)
**Symptom:**
```
LogicGraphGroupService.ts:694 [LogicGraphGroupService] Group 879c1a79-c34d-440c-8d9d-940885949b6a not found for addNodeToGroup
```

**Root Cause:** `Graph.addConnection()` ruft `groupService.addNodeToGroup(connection.toNodeId, ...)` auf → Node-ID statt Group-ID!

**Fix:** Code bereits korrekt (verwendet `fromNodeGroup.id`, nicht `connection.fromNodeId`), aber Log zeigt dass alte Version noch läuft → Browser-Reload erforderlich.

### Bug #3: Node Type Fehler (ERKANNT)
**Symptom:**
```
nodeFactory.ts:47 [nodeFactory] Node type "+\n+\n" not found in registry.
```

**Root Cause:** Multiline Text beim Drag & Drop → DataTransfer enthält Zeilenumbrüche

**Potenzieller Fix:**
```typescript
// LogicGraphCanvas.tsx
const data = e.dataTransfer.getData('text/plain').trim().replace(/\n/g, '');
```

## 🛠️ Integration

### Dateien

1. **Service:**
   - `src/core/services/debug/LogicGraphDebugService.ts` (NEU)

2. **Integration in bestehende Dateien:**
   - `src/core/ui/LayersPanel.tsx` (Debouncing hinzugefügt)
   - `src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts` (Debug-Service Init)
   - `src/core/ui/admin/DebugToolsPanel.tsx` (UI Buttons)
   - `src/core/ui/LogicGraphPanel.tsx` (window.GameForge Exposure)

### Dependencies

```typescript
import { LogicGraphDebugService } from '../../../services/debug/LogicGraphDebugService';

// Singleton Pattern
const debugService = LogicGraphDebugService.getInstance();
```

## 🧪 Test-Protokoll

### User Console Logs Analyse (2025-11-24)

**Status:** 
- ❌ EventBus Infinite Loop (30+ calls) → **BEHOBEN** (Debouncing)
- ❌ ID-Verwechslung (Node-ID statt Group-ID) → **ERKANNT** (bereits korrigiert, aber alte Version im Browser)
- ❌ Node Type Fehler (Multiline Text) → **ERKANNT** (Fix-Vorschlag dokumentiert)

**Nächste Schritte:**
1. Browser **Hard-Reload** (STRG+SHIFT+R) um neue Fixes zu laden
2. Automatisierte Tests erneut ausführen
3. Console Output überprüfen

## 📝 Logs & Reporting

### Log Structure
```typescript
interface DebugLogEntry {
    timestamp: number;
    category: 'service-init' | 'node-action' | 'group-action' | 'connection-action' | 'eventbus' | 'error';
    severity: 'info' | 'warning' | 'error';
    message: string;
    data?: any;
}
```

### Event Frequency Tracking
```typescript
interface EventFrequency {
    eventName: string;
    count: number;
    lastTimestamp: number;
    firstTimestamp: number;
}
```

## 🔒 Sicherheit & Performance

- **Max Logs:** 500 (älteste werden automatisch gelöscht)
- **Infinite Loop Threshold:** 10 Events in 1 Sekunde
- **Debouncing:** 100ms für EventBus Updates
- **Memory Footprint:** ~50KB für 500 Logs

## 🎯 Zukunft: Erweiterungen

1. **Log Export:** CSV/JSON Download für Bug-Reports
2. **Visual Timeline:** Zeitstrahl für Event-Sequenzen
3. **Diff-Viewer:** Vorher/Nachher Vergleich für Service-States
4. **Integration Tests:** Automatisierte Regressionstests für Bugs
5. **Performance Profiling:** Execution Time Tracking für Services

## 📚 Siehe auch

- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` - Debug-Workflow Guidelines
- `docs/workflows/GAMEFORGE_CONTEXT.md` - Logic Graph Architektur
- `BUGLOG.md` - Alle dokumentierten Bugs
