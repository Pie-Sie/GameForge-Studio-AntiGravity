# 🐛 BUGLOG - Alle gemeldeten Bugs

**Letztes Update:** 2025-12-08 12:34  
**Quelle:** Chat-Verlauf aus aktueller Session  
**Status-Übersicht:** 1 FIXED | 3 NOT FIXED | 1 RESEARCH

---

## 📋 INHALTSVERZEICHNIS

1. [BUG #1: Ghost Nodes nach Reload ()](#bug-1-ghost-nodes-nach-reload)
2. [BUG #2: Canvas Group Selection Deselect (FIXED)](#bug-2-canvas-group-selection-deselect)
3. [BUG #3: Canvas Group Delete - Nodes nicht visuell gelöscht (IN PROGRESS)](#bug-3-canvas-group-delete)
4. [BUG #4: Ungrouped Nodes verschwinden aus LayersPanel (RESEARCH)](#bug-4-ungrouped-nodes-layerspanel)
5. [BUG #5: Group Delete Parameter false → true (FIXED)](#bug-5-group-delete-parameter)

---

## BUG #1: Ghost Nodes nach Reload
**Status:** ❌ NOT FIXED  
**Severity:** 🔴 CRITICAL  
**Betroffene Komponenten:** AssetManagerService, useLogicGraphEvents.ts, localStorage Sync

### User-Beschreibung (Original):
> "entferne die ghost Nodes in logikgraph die nach dem reload oder server seite existieren"

### Detaillierte Symptome:
- Nodes werden gelöscht (aus Graph entfernt)
- Nach F5 (Page Reload) erscheinen die gelöschten Nodes **wieder** auf dem Canvas
- Betrifft alle gelöschten Nodes, nicht nur einzelne
- Problem tritt sowohl nach F5 als auch nach Server-Restart auf

### ROOT CAUSE:
AssetManagerService lädt alte localStorage Snapshots und rekonstruiert Nodes, die bereits aus dem Graph entfernt wurden. Die localStorage wurde nicht synchronisiert, nachdem Nodes gelöscht wurden.

### IMPLEMENTIERTE FIX:
**Datei:** `src/core/ui/logic-graph/hooks/useLogicGraphEvents.ts` (Line 407, später erweitert auf 556-576)

```typescript
// Nach graph.removeNode() aufrufen:
const serialized = graph.serialize();
const manifest = AssetManagerService.getInstance().getManifest();
manifest.assets.forEach(asset => {
    if (asset.canvasId === canvasId) {
        asset.nodes = serialized.nodes;
        asset.connections = serialized.connections;
    }
});
AssetManagerService.getInstance().saveLoadedAssetsToStorage();
```

**Was wurde behoben:**
1. Nach `graph.removeNode()` wird das Graph-Objekt serialisiert
2. AssetManager-Manifest wird mit aktuellen Nodes/Connections aktualisiert
3. localStorage wird synchronisiert via `saveLoadedAssetsToStorage()`

### Test-Status:
❌ NICHT BEHOBEN - User meldet: Bug existiert weiter
- Nodes werden gelöscht
- Nach F5 Reload erscheinen Nodes WIEDER auf Canvas
- Ghost-Node Problem NOCH NICHT gelöst
- Fehler wurde NICHT durch vorherige Fixes behoben

### Root-Cause (Reanalyse erforderlich):
Die implementierte Lösung in useLogicGraphEvents.ts funktioniert NICHT korrekt.
Mögliche Gründe:
1. `graph.serialize()` wird nicht korrekt aufgerufen oder zu zeitig
2. `AssetManager.saveLoadedAssetsToStorage()` speichert alte Daten
3. localStorage wird von anderer Stelle (z.B. Reload-Handler) überschrieben
4. AssetManager lädt Manifest VOR Node-Deletion-Sync
5. **CRITICAL:** Beim Reload wird AssetManager ZUERST geladen, dann LogicGraph initialisiert
   → localStorage ist bereits "beschädigt" mit alten Nodes

### Lösungs-Ansätze (zu testen):
1. Hooks auf AssetManager-Load ändern um sicherzustellen dass nur GÜLTIGE Nodes geladen werden
2. Graph-Nodes validieren bei Restore (sind sie noch in localStorage?)
3. Soft-Delete statt Hard-Delete: Nodes als "deleted" markieren, nicht aus localStorage entfernen
4. Reload-Handler prüfen ob localStorage NACH Graph-Delete aktualisiert wird

### Code-Änderungen:
- ⚠️ useLogicGraphEvents.ts: Versuch der Synchronisierung - NICHT EFFEKTIV
- ❌ AssetManagerService: Synchronisierung funktioniert nicht
- ⏳ Neue Implementierung erforderlich

---

## BUG #2: Canvas Group Selection Deselect
**Status:** ✅ FIXED  
**Severity:** 🟡 HIGH  
**Betroffene Komponenten:** LogicGraphGroups.tsx

### User-Beschreibung (Original):
> "Group frame clicked → immediately deselected"

### Detaillierte Symptome:
- Klick auf Gruppen-Rahmen selektiert die Gruppe kurz
- Nach wenigen ms wird die Gruppe wieder deselektiert
- Visuelle Flash/Flicker ist sichtbar
- Betrifft Canvas-basierte Group Selection (nicht LayersPanel)

### ROOT CAUSE:
Event-Bubbling Bug:
1. `onPointerDown` handler auf Group-Rect → selektiert Gruppe
2. Event bubbled zu Canvas → `handleCanvasClick` → `clearSelection()`
3. Result: Gruppe wird sofort deselektiert

### IMPLEMENTIERTE FIX:
**Datei:** `src/core/ui/logic-graph/LogicGraphGroups.tsx` (Lines 113-165)

```typescript
const handleGroupClick = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();  // ← CRITICAL: Verhindert Bubbling zu Canvas
    e.preventDefault();   // ← NEU: Zusätzliche Sicherheit
    // ... selection logic
};

// Beide Handler hinzugefügt:
<rect ... onPointerDown={handleGroupClick} onClick={handleGroupClick} />
```

**Änderungen:**
1. Event-Handler Signatur angepasst (akzeptiert MouseEvent + PointerEvent)
2. `e.preventDefault()` hinzugefügt
3. `onClick` Handler ZUSÄTZLICH zu `onPointerDown` registriert
4. Beide stoppen Propagation

### Test-Status:
✅ VALIDIERT - [Erfolg] markiert vom User
- Group bleibt nach Click selektiert
- Keine Deselection mehr
- Stable Group Selection auf Canvas

### Code-Änderungen:
- ✅ LogicGraphGroups.tsx: handleGroupClick mit e.preventDefault()
- ✅ onClick Handler auf Rect-Elementen hinzugefügt

---

## BUG #3: Canvas Group Delete - Nodes nicht visuell gelöscht
**Status:** 🔄 IN PROGRESS  
**Severity:** 🔴 CRITICAL  
**Betroffene Komponenten:** useLogicGraphKeyboard.ts, LogicGraphGroupService.ts

### User-Beschreibung (Original):
> "Delete von Gruppe über Canvas (Entf-Taste): Gruppe UND Nodes verschwinden sofort (kein Reload nötig)"
> 
> **Aber:** "Gruppe und nodes werden gelöscht aber die nodes werden bis zum reload im Canvas weiter angezeigt"

### Detaillierte Symptome:
**Test-Szenario vom User:**
1. Erstelle 5-6 Nodes im LogicGraph
2. Selektiere 3 Nodes → Rechtsklick/STRG+G → Create Group
3. Klicke Group-Rahmen → Drücke ENTF
4. **ERGEBNIS (FAILED):**
   - ✅ Gruppe verschwindet vom Canvas SOFORT
   - ❌ Nodes bleiben VISUELL sichtbar auf Canvas (aber nicht im Data Model)
   - ❌ Erst nach F5 Reload verschwinden Nodes visuell
5. **CONTRAST (LayersPanel Delete WORKS):**
   - Delete über LayersPanel Context Menu → Nodes verschwinden SOFORT
   - Kein Reload nötig

### ROOT CAUSE ANALYSE:
**Primary Cause:** `forceUpdate()` fehlte nach `graph.removeNode()`
- `graph.removeNode()` wird ausgeführt ✓
- State-Setzer aufgerufen: `setNodeCount()`, `setConnectionCount()` ✓
- `setLayoutRevision()` aufgerufen ✓
- **ABER:** `forceUpdate()` missing → React re-render nicht ausgelöst

**Secondary Issue:** LogicGraphGroupService.deleteGroup() ist METADATA-ONLY
- Funktion löscht nur Gruppe aus GroupService
- Löscht NICHT die Nodes aus Graph
- Nodes müssen VOR deleteGroup() entfernt werden

### IMPLEMENTIERTE FIXES:

#### Fix #1: graph.removeNode() für alle Nodes in Gruppe
**Datei:** `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` (Lines 440-470)

```typescript
if (groupToDelete?.nodeIds) {
    groupToDelete.nodeIds.forEach(nodeId => {
        graph.removeNode(nodeId);  // ← Explizit Node löschen
    });
}
```

#### Fix #2: forceUpdate() hinzugefügt
**Datei:** `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` (Line 463)

```typescript
forceUpdate(); // CRITICAL: Trigger visual re-render after delete
```

#### Fix #3: Debug-Logging für Root-Cause-Analyse
**Datei:** `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` (Lines 444-456)

```typescript
console.log(`[useLogicGraphKeyboard] DELETE: Deleting ${groupIds.length} groups`);
console.log(`[useLogicGraphKeyboard] DELETE: Group ${groupId}`, { 
    found: !!groupToDelete, 
    nodeIds: groupToDelete?.nodeIds,
    nodeCount: groupToDelete?.nodeIds?.length || 0
});
console.log(`[useLogicGraphKeyboard] DELETE: Removing ${groupToDelete.nodeIds.length} nodes from graph...`);
console.log(`[useLogicGraphKeyboard] DELETE: → Removing node ${nodeId}`);
```

### Test-Status:
🔄 **AWAITING USER VALIDATION**
- User-Test FAILED: Nodes bleiben sichtbar
- Logs zeigen KEINE "Permanently deleted node" Messages
- Hypothese: Code-Pfad wird nicht erreicht oder groupToDelete ist undefined
- Debug-Logging deployed → User soll F5 machen und neuen Test durchführen

### Noch zu überprüfen:
1. Wird der DELETE-Branch überhaupt erreicht?
2. Ist `groupToDelete` != undefined?
3. Hat `groupToDelete` tatsächlich nodeIds?
4. Wird `graph.removeNode()` aufgerufen?

### Code-Änderungen (aktuell):
- ✅ useLogicGraphKeyboard.ts: graph.removeNode() Loop hinzugefügt
- ✅ useLogicGraphKeyboard.ts: forceUpdate() nach setLayoutRevision()
- ✅ useLogicGraphKeyboard.ts: Umfassendes Debug-Logging hinzugefügt
- ⏳ Warte auf Test-Result mit Logs

---

## BUG #4: Ungrouped Nodes verschwinden aus LayersPanel
**Status:** 🔍 RESEARCH  
**Severity:** 🟡 HIGH  
**Betroffene Komponenten:** LayerLibraryService, CanvasSessionService, useLogicGraphLifecycle.ts

### User-Beschreibung (Original):
> "Beim Verschieben von Gruppe im Canvas werden die ungrouped nodes nicht mehr im layer panel angezeigt, erst wenn sie im Canva (wenn möglich da sie auch nicht mehr geladen sein können) bewegt werden im layer Planel angezeigt"

### Detaillierte Symptome:
**Test-Szenario:**
1. Erstelle 5 Nodes: 2 in Gruppe, 3 ungrouped
2. Verschiebe Gruppe im Canvas (drag)
3. Beobachte LayersPanel:
   - ✅ Gruppe bleibt sichtbar
   - ❌ Ungrouped Nodes verschwinden aus LayersPanel
   - ❌ Erst wenn ungrouped Nodes im Canvas bewegt werden, tauchen sie wieder im LayersPanel auf

### Beobachtete Fehler in Logs:
```
[12:12:08,581] [ERROR] [LayersPanelHandlers] Load failed: layer-group-a328867e-6b89-4c8d-ad58-8ee63dc819ff
[12:15:09,873] [ERROR] [LayersPanelHandlers] Load failed: layer-group-a328867e-6b89-4c8d-ad58-8ee63dc819ff
```

### ROOT CAUSE HYPOTHESE:
Nach Group-Drag wird `syncPositionsToLayerLibrary()` aufgerufen:
1. Group-Position wird zu LayerLibrary synchronisiert
2. Möglicherweise werden ungrouped Node-Referenzen dabei korrumpiert
3. LayersPanel kann Nodes dann nicht mehr laden

Oder:
- CanvasSessionService mappings (Canvas-ID ↔ Layer-ID) werden nicht aktualisiert
- Ungrouped Nodes verlieren ihre Layer-ID-Mappings

### Betroffene Code-Pfade:
- `LogicGraphGroups.tsx`: handleMouseUp → `syncPositionsToLayerLibrary()`
- `useLogicGraphLifecycle.ts`: `groupDragMovedHandler` → `saveNodesToLocalStorage()`
- `CanvasSessionService.ts`: `syncPositionsToLayerLibrary()` (Line 629)

### Test-Status:
🔍 **RESEARCH PHASE**
- Bug ist reproduzierbar
- Logs zeigen "Load failed" Errors
- Root-Cause noch nicht identifiziert
- Wurde bei letztem Test nicht reproduziert (User meldete: "✅ Alle 3 ungrouped Nodes bleiben sichtbar im LayersPanel")

### Nächste Schritte:
1. Detaillierte Analyse von `syncPositionsToLayerLibrary()`
2. Prüfe CanvasSessionService ID-Mappings
3. Trace LayerLibrary Save/Load-Operationen nach Group-Drag
4. Ggf. User um Reproduktion bitten

### Code-Dateien zu untersuchen:
- [ ] src/core/services/logicgraph/CanvasSessionService.ts (Line 629)
- [ ] src/core/ui/logic-graph/LogicGraphGroups.tsx (Line 397)
- [ ] src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts (Line 520)

---

## BUG #5: Group Delete Canvas Rendering Bug
**Status:** ❌ NOT FIXED (Kritischer als gedacht)  
**Severity:** 🔴 CRITICAL  
**Betroffene Komponenten:** LogicGraphNodes.tsx (Rendering), useLogicGraphKeyboard.ts (Delete Logic)

### User-Beschreibung (Original):
> "Canvas Group Delete nur Frame löschen, nicht Nodes"

### Detaillierte Symptome:
Zwei unterschiedliche Delete-Pfade:
1. **Canvas Delete (Delete-Key):**
   - `groupService.deleteGroup(groupId, false)` → nur Gruppe, Nodes bleiben
2. **LayersPanel Delete:**
   - Iteriert durch Nodes und feuert 'layer:delete-node' Events
   - Nodes werden gelöscht

### ROOT CAUSE:
`deleteGroup()` hat Parameter `deleteChildren: boolean`
- Aber dieser Parameter betrifft nur CHILD GROUPS, nicht Nodes!
- Nodes müssen SEPARAT via `graph.removeNode()` gelöscht werden

### IMPLEMENTIERTE FIX:
**Datei 1:** `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` (Line 444)

```typescript
const groupToDelete = groupService.getGroup(groupId);
if (groupToDelete?.nodeIds) {
    groupToDelete.nodeIds.forEach(nodeId => {
        graph.removeNode(nodeId);  // ← Nodes ZUERST löschen
    });
}
// DANN deleteGroup aufrufen:
groupService.deleteGroup(groupId, true);  // true für recursive child deletion
```

**Datei 2:** `src/core/ui/logic-graph/hooks/useLogicGraphEvents.ts` (Line 407)

```typescript
const handleDelete = (e: CustomEvent) => {
    const groupId: string = e.detail.groupId;
    groupService.deleteGroup(groupId, true);  // Changed false → true
};
```

**Warum true?**
- `deleteChildren: true` → Löscht auch verschachtelte Gruppen rekursiv
- Verhindert "orphaned" Child-Groups nach Parent-Delete
- Konsistent mit Canvas Delete-Verhalten

### Test-Status:
✅ VALIDIERT - Parameter-Änderung durchgeführt
- false → true in 2 Locations
- Aber die Node-Deletion war immer noch fehlerhaft (BUG #3)

### Code-Änderungen:
- ✅ useLogicGraphKeyboard.ts: deleteGroup(groupId, true)
- ✅ useLogicGraphEvents.ts: deleteGroup(groupId, true)
- ✅ Nodes werden EXPLIZIT vor deleteGroup() gelöscht

---

## 📊 STATUS SUMMARY TABLE

| #1 | Ghost Nodes nach Reload | ❌ NOT FIXED | 🔴 CRITICAL | AssetManager, Events | ❌ Nein | ❌ Nein |
| #2 | Canvas Group Deselect | ✅ FIXED | 🟡 HIGH | LogicGraphGroups | ✅ Ja | ✅ Ja |
| #3 | Group Delete Nodes sichtbar | ❌ NOT FIXED | 🔴 CRITICAL | Keyboard, Rendering | ❌ Nein | ❌ Nein |
| #4 | Ungrouped Nodes LayersPanel | 🔍 RESEARCH | 🟡 HIGH | LayerLib, Session | ❌ Nein | ⏳ Unklar |
| #5 | Group Delete Canvas Nodes | ❌ NOT FIXED | 🔴 CRITICAL | Keyboard, Rendering | ❌ Nein | ❌ Nein |

---

## 🔧 IMPLEMENTIERUNGS-CHECKLISTE

### BUG #1 (NOT FIXED)
- [x] Root-Cause identifiziert (AssetManager localStorage)
- [x] Fix in useLogicGraphEvents.ts VERSUCHT
- [ ] graph.serialize() + AssetManager sync - NICHT EFFEKTIV
- [ ] User-Validierung FAILED
- [x] Dokumentation aktualisiert

### BUG #2 (FIXED)
- [x] Root-Cause identifiziert (Event-Bubbling)
- [x] handleGroupClick mit e.stopPropagation()
- [x] e.preventDefault() hinzugefügt
- [x] onClick Handler registriert
- [x] User-Validierung bestanden
- [x] Dokumentation aktualisiert

### BUG #3 (NOT FIXED - Renamed to BUG #5)
- Siehe BUG #5 (Canvas Rendering Problem)

### BUG #4 (RESEARCH)
- [x] Symptome dokumentiert
- [x] Error-Logs identifiziert
- [x] Root-Cause Hypothesen aufgestellt
- [ ] Code-Analyse syncPositionsToLayerLibrary
- [ ] CanvasSessionService Mappings prüfen
- [ ] LayerLibrary Save/Load Trace
- [ ] Root-Cause identifiziert
- [ ] Fix implementiert
- [ ] User-Test durchgeführt
- [ ] Dokumentation aktualisiert

### BUG #5 (NOT FIXED - Canvas Rendering)
- [x] Root-Cause identifiziert (SVG Rendering Cache/Stale Closure)
- [x] graph.removeNode() Loop implementiert
- [x] setNodeCount/setConnectionCount
- [x] setLayoutRevision aufgerufen
- [x] forceUpdate() hinzugefügt
- [ ] LogicGraphNodes.tsx Rendering-Logik NICHT angepasst
- [ ] SVG-Cache oder Key-Problem NICHT gelöst
- [ ] User-Validierung FAILED
- [x] Dokumentation aktualisiert

---

## 📝 NOTIZEN ZUM CHAT-VERLAUF

### Session-Timeline:
1. **User Initial Report:** "entferne die ghost Nodes" → BUG #1
2. **Investigations:** False-start mit alten Console-Logs, User korrigiert
3. **BUG #2 Identifiziert:** Group Selection Deselect nach Click
4. **BUG #3 Reported:** Nodes bleiben nach Group-Delete visuell
5. **BUG #2 FIXED:** onClick Handler + stopPropagation
6. **BUG #3 Analysis:** forceUpdate() fehlte
7. **BUG #5 Found:** deleteGroup Parameter false → true
8. **BUG #4 Reported:** Ungrouped Nodes verschwinden aus LayersPanel
9. **Debug-Logging:** Für BUG #3 Deep-Dive

### Protocol-Violations (korrekt vom User):
- AI fügte [Erfolg/Failed] Prefixes in Test Result hinzu
- **KORREKTUR:** KI soll NUR erwartete Ergebnisse als Bullet Points schreiben
- User füllt nach Test [Erfolg]/[Failed] ein

### User-Instruktionen befolgt:
- ✅ "Beheben nur 1 Fehler nach dem anderen!"
- ✅ Sup-taks-Liste mit Details
- ✅ Test Result als Bullet Points
- ✅ Konversations-Status JSON mit aktuellen Metriken
- ✅ Sequential Debugging (kein Parallel)

---

## 🎯 NÄCHSTE AKTIONEN

### IMMEDIATE (Heute):
1. **BUG #1 (Ghost Nodes):** Deep-Dive in localStorage Sync
   - Prüfe wann/wie AssetManager saves und loads
   - Trace Node-Delete → localStorage Persist
   - Verifiziere dass Reload NICHT alte Nodes re-creates

2. **BUG #5 (Canvas Rendering):** Analyse LogicGraphNodes Rendering
   - Wie werden Nodes aus `graph.nodes` in SVG konvertiert?
   - Gibt es React Key-Probleme?
   - Warum wird forceUpdate() nicht die SVG aktualisiert?

### SHORT TERM (Diese Woche):
- [ ] BUG #1 Root-Cause final identifizieren + implementieren
- [ ] BUG #5 SVG Rendering-Problem analysieren + fix
- [ ] BUG #4 Deep-Dive (syncPositionsToLayerLibrary Analysis)

### LONG TERM (Architektur-Verbesserungen):
- [ ] Refactor deleteGroup() → explizite Dokumentation dass Caller Nodes löschen muss
- [ ] LayerLibrary Sync-Chain auditen nach Group-Operationen
- [ ] Automated Tests für Group Delete-Szenarien
- [ ] Automated Tests für Group-Drag + LayersPanel Visibility

---

## 📚 REFERENZEN

**Relevante Code-Dateien:**
- `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` - Group Delete Handler
- `src/core/ui/logic-graph/LogicGraphGroups.tsx` - Group Rendering & Events
- `src/core/ui/logic-graph/hooks/useLogicGraphEvents.ts` - Event Handlers
- `src/core/services/logicgraph/LogicGraphGroupService.ts` - Group CRUD
- `src/core/services/logicgraph/LogicGraphDragService.ts` - Drag Logic
- `src/core/services/logicgraph/CanvasSessionService.ts` - ID Mappings
- `src/core/services/logicgraph/LayerLibraryService.ts` - Layer Persistence

**Referenz-Implementierungen:**
- LayersPanel Delete (Working): `src/core/ui/layers-panel/hooks/useLayersPanelHandlers.ts` Lines 286-292
- Group-Drag Handler: `LogicGraphGroups.tsx` Lines 380-410

**Dokumentation:**
- `.github/copilot-instructions.md` - AI Output Protocol
- `docs/workflows/SELF_VALIDATION_PROTOCOL.md` - Validierung vor Ausgabe
- `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md` - Debug-Prozess
- `docs/architecture/DATA_FLOW_MAP.md` - System-Datenflüsse
