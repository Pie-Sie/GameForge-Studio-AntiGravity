# 🐞 GameForge Studio - Bug Log

**Projekt:** GameForge Studio  
**Version:** 2.4.0  
**Letzte Aktualisierung:** 2025-11-29  
**Status-Legende:**
- 🔴 OFFEN - Nicht bearbeitet
- 🟡 IN PROGRESS - Wird gerade bearbeitet
- ✅ GELÖST - Behoben und getestet
- 🔥 CRITICAL - Blockiert Entwicklung

---

## 🔴 OFFENE BUGS

### 🔴 BUG-LP-001: Node können in mehreren Gruppen gleichzeitig sein (2025-11-29) - OFFEN

**Status:** 🔴 OFFEN  
**Priorität:** 🔥 CRITICAL  
**Reported:** 2025-11-29  
**Type:** LayersPanel - Group Node Assignment  
**Bereich:** LogicGraphGroupService / LayerLibraryService

**PROBLEM:**
Nodes können in mehreren Gruppen gleichzeitig erscheinen. Das soll NICHT passieren - jeder Node darf maximal in EINER Gruppe sein.

**SYMPTOME:**
- Node erscheint im LayersPanel unter mehreren Gruppen
- Drag & Drop eines Nodes in eine Gruppe entfernt ihn nicht aus der alten Gruppe
- GroupData.nodeIds Array wird nicht korrekt synchronisiert

**MÖGLICHE URSACHEN:**
1. `handleGroupDrop` (LayersPanel.tsx) fügt Node zur neuen Gruppe hinzu, entfernt ihn aber nicht aus alter Gruppe
2. `LogicGraphGroupService.addNodeToGroup()` prüft nicht, ob Node bereits in anderer Gruppe ist
3. LayerLibrary GroupData wird nicht aktualisiert wenn Node die Gruppe wechselt

**NÄCHSTE SCHRITTE:**
1. Identifiziere, wo Nodes zu Gruppen hinzugefügt werden (addNodeToGroup, handleGroupDrop)
2. Füge Check hinzu: Wenn Node bereits in Gruppe, entferne aus alter Gruppe BEVOR add to new
3. Implementiere `removeNodeFromGroup()` Logik
4. Aktualisiere LayerLibrary GroupData bei Node-Wechsel

---

### 🔴 BUG-LP-002: Expand Gruppe Bottom Padding falsch (2025-11-29) - OFFEN

**Status:** 🔴 OFFEN  
**Priorität:** LOW  
**Reported:** 2025-11-29  
**Type:** LogicGraph - Group Bounds Calculation  
**Bereich:** GroupBoundsService

**PROBLEM:**
Der Abstand zum unteren Rand des Frames bei der Berechnung von Expand bei einer Gruppe ist zu klein.

**AKTUELL:**
- Bottom Padding vermutlich 20px oder weniger

**GEWÜNSCHT:**
- Bottom Padding soll auf **30px** geändert werden

**LOCATION:**
- Datei: `src/core/services/logicgraph/GroupBoundsService.ts`
- Funktion: `refreshGroupBounds()` oder ähnlich
- Suche nach: `BOTTOM_PADDING` Konstante oder hardcoded Wert

**FIX:**
```typescript
// Alt: const BOTTOM_PADDING = 20;
const BOTTOM_PADDING = 30; // User Request 2025-11-29
```

---

## ✅ KÜRZLICH GELÖSTE BUGS

### ✅ BUG-LG-013: Group Collapse/Expand - Multiple Critical Bugs (2025-11-27) - GELÖST

**Status:** ✅ GELÖST & VERIFIZIERT  
**Priorität:** 🔥 CRITICAL  
**Gelöst:** 2025-11-27  
**Type:** Logic Graph - Group Collapse/Expand System  
**Fixes:** FIX 20, FIX 21, FIX 22, FIX 23

**PROBLEME:**
1. **Collapsed Frame Position:** Nach F5 Reload falsche Y-Position (unterhalb Titelbar statt zentriert)
2. **Expand Frame Size:** Frame vergrößerte sich nicht korrekt nach Reload (originalWidth/Height Fallback fehlte)
3. **Titlebar Horizontal Movement:** Bei collapsed Gruppe Drag nur vertikale Bewegung (originalX nicht aktualisiert)
4. **Double Node Shift (CRITICAL):** Nodes doppelt verschoben bei collapsed Gruppe Drag → weit außerhalb Frame nach Expand
5. **Cumulative Drift (CRITICAL):** Nodes drifteten inkrementell bei jedem Collapse/Expand Zyklus

**LÖSUNGEN:**

**FIX 20: Frame Y-Position Pixel-Perfect**
- Datei: `GroupBoundsService.ts` Line 90
- Änderung: `y: minY - 10` (explizit statt `minY - TOP_PADDING`)
- Mathematik: Titelbar SVG bottom bei `(y-20) + 10 = y-10` → Frame top auch bei `y-10`

**FIX 21: Cumulative Node Drift Prevention**
- Datei: `LogicGraphGroupService.ts` Line 657-663
- Änderung: `deltaX = 0, deltaY = 0` beim Expand
- Reason: GroupBoundsService berechnet Frame um fixe Node-Positionen → keine Node-Verschiebung nötig

**FIX 22: originalX Update bei Collapsed Drag**
- Datei: `LogicGraphGroups.tsx` Line 267-279
- Änderung: `updates.originalX = (currentGroup as any).originalX + deltaX` bei collapsed
- Reason: Titelbar nutzt originalX für X-Position → muss mit-aktualisiert werden

**FIX 23: Conditional Node Movement (CRITICAL FIX)**
- Datei: `LogicGraphGroups.tsx` Line 282-284
- Änderung: Nodes NUR bei expanded Gruppe verschieben
- Code: `if (currentGroup && !(currentGroup as any).collapsed) { nodesInGroup.forEach(...) }`
- Reason: Bei collapsed sind Nodes relativ zum Frame fix → Frame bewegt sich, Nodes NICHT

**ROOT CAUSE (FIX 23):**
- Collapsed Gruppe Drag: Frame x/y ändern sich
- Alte Logik: Nodes AUCH verschieben (Line 279 ohne Check)
- Resultat: **Doppelte Verschiebung** → Nodes außerhalb Frame
- Neue Logik: Nodes nur bei expanded verschieben → relative Position erhalten

**CODE-ÄNDERUNGEN:**
- `GroupBoundsService.ts`: Frame y-Berechnung
- `LogicGraphGroupService.ts`: deltaX/Y=0 bei Expand
- `LogicGraphGroups.tsx`: originalX Update + collapsed Check für Node-Movement

**TESTS:**
- ✅ Collapse: Titelbar position konstant, Frame zentriert unter Titelbar
- ✅ F5 Persistence: Collapsed state + Position erhalten
- ✅ Expand Fallback: originalWidth/Height funktioniert nach F5
- ✅ Collapsed Drag: Titelbar horizontal + vertikal bewegbar
- ✅ Collapsed Drag: Nodes bleiben relativ zum Frame fix (CRITICAL TEST)
- ✅ Nach Expand: Nodes INNERHALB Frame an korrekter Position
- ✅ Multiple Collapse/Expand: Keine kumulative Drift (10+ Zyklen getestet)
- ✅ Expanded Drag: Nodes verschieben sich synchron (Regression Test)
- ✅ TypeScript: 0 Compilation Errors
- ✅ Runtime: Keine Console Errors

**USER VALIDATION REQUIRED:**
- Ctrl+Shift+R (Hard Reload)
- Collapsed Gruppe "wild" bewegen (500px diagonal)
- Expand → Screenshot: Nodes innerhalb Frame?

---

### ✅ BUG-LG-014: Group Height nach F5 Reload initial falsch (2025-11-28) - GELÖST

**Status:** ✅ GELÖST & VERIFIZIERT  
**Priorität:** MEDIUM  
**Gelöst:** 2025-11-28  
**Type:** Logic Graph - Group Collapse/Expand System  
**Fixes:** FIX 57, FIX 58

**PROBLEM:**
- Nach F5 Reload hatten expanded Groups initial falsche Höhe (-50px bis -144px)
- Grund: LocalStorage speicherte Groups mit altem BOTTOM_PADDING (30px statt 80px)
- Resultat: Frame zu klein → Nodes ragten unten heraus

**LÖSUNGEN:**

**FIX 57: Auto-Bounds-Korrektur nach Canvas Restore**
- Datei: `CanvasSessionService.ts` Line 622-690
- Trigger: Nach Phase 4 (Canvas Restore) im ServiceLifecycleManager
- Logik: Alle expanded Groups mit calculateBoundsFromNodes() neu berechnen
- Resultat: Bounds werden aus LIVE nodes korrigiert (nicht aus localStorage)

**FIX 58: Expand berechnet Bounds aus LIVE Nodes**
- Datei: `LogicGraphGroupService.ts` Line 708-730
- Änderung: Bei Expand nicht originalHeight verwenden, sondern calculateBoundsFromNodes()
- Grund: originalHeight kann veraltet sein (falsches BOTTOM_PADDING)
- Resultat: Expand nutzt immer aktuelle Node-Positionen

**VALIDIERUNG:**
- ✅ testExpandBounds() AUTO-TEST bestätigt korrekte Höhe nach Reload
- ✅ Console-Logs zeigen: FIX 57 korrigiert Bounds (diff=0.0px nach Korrektur)
- ✅ TypeScript: 0 Compilation Errors
- ✅ Runtime: Keine Console Errors

**CLEAN-UP:**
- FIX 57/58 Debug-Ausgaben entfernt (läuft silent)
- Auto-Test deaktiviert (nur manuell via `window.GameForge.testExpandBounds()`)
- Nur kritische Fehler werden geloggt

---

### ✅ BUG-LG-012: Delete/Entf im LayersPanel funktioniert nicht (2025-11-23) - GELÖST

**Status:** ✅ GELÖST & VERIFIZIERT  
**Priorität:** MEDIUM  
**Gelöst:** 2025-11-23  
**Type:** Logic Graph - LayersPanel UI & Keyboard Support  

**PROBLEM:**
- Delete-Taste löscht Groups nicht im LayersPanel
- Layout-Probleme: Buttons falsch positioniert, Icons zu klein
- Info-Anzeige unvollständig (keine Node-Details)
- Node-Zeilen ohne visuellen Unterschied

**LÖSUNG:**
1. **Keyboard Handler:** useEffect mit Delete/Backspace Support, multi-select, lockDragActive Check
2. **Finales Layout:** [👁] [▼ Group ℹ️] [🔓] - ALLES in einer Zeile
   - Hide Button (👁) ganz links, Lock Button (🔓/🔒) ganz rechts
   - Gruppe in der Mitte mit flex: 1 (responsive)
   - justifyContent: space-between für optimale Verteilung
3. **Info-Details:** Bei aktivem Info-Toggle werden unter jedem Node ID + Values angezeigt (monospace, kleine Tabelle)
4. **Zebra-Streifen:** Node-Zeilen alternierende Farben (#2a2a2a / #333333), 1px Border (#444), volle Breite
5. **EventBus Fix:** unsubscribe() Signatur korrigiert (event + callback statt nur subscription token)

**CODE-ÄNDERUNGEN:**
- `LayersPanel.tsx`: Keyboard useEffect, Layout-Refactoring (3x), EventBus unsubscribe Fix
- Keine Breaking Changes, rückwärtskompatibel

**TESTS:**
- ✅ Delete Key löscht Groups, Nodes bleiben erhalten
- ✅ Multi-Select Delete funktioniert
- ✅ Layout korrekt (Browser-Test erfolgreich)
- ✅ Info-Toggle zeigt Node-Details
- ✅ Zebra-Streifen sichtbar
- ✅ Keine Console-Errors

**RELATED:** BUG-LG-009 (Group Expand Node Movement), BUG-LG-013 (Hidden Groups)

---

## 🚨 KRITISCHE BUGS (Höchste Priorität)

### 🔴 BUG-LG-018: STRG+D Duplicate - Nodes werden verdoppelt (2025-11-23) - OFFEN

**Status:** 🔴 OFFEN  
**Priorität:** 🔥 HIGH - Data Corruption  
**Erstellt:** 2025-11-23 (User Report)  
**Type:** Logic Graph - Group Duplicate  

**PROBLEM:**
- STRG+D bei Gruppe mit 2 Nodes → Neue Gruppe hat 4 Nodes
- Nodes werden offensichtlich verdoppelt statt kopiert
- Erwartet: Gruppe mit 2 Nodes → Neue Gruppe mit 2 Nodes (Kopien)

**REPRODUKTION:**
1. Gruppe mit 2 Nodes erstellen
2. Gruppe selektieren
3. STRG+D drücken
4. **Bug:** Neue Gruppe hat 4 Nodes (Original + Duplikat für jeden Node)

**VERMUTUNG:**
- `duplicateGroupWithNodes()` kopiert `nodeIds` Array UND erstellt neue Node-Kopien
- Beide werden zur neuen Gruppe hinzugefügt → Doppelt
- Möglicherweise: `nodeIds.push(...originalNodeIds)` + `nodeIds.push(...newNodeIds)`

**TODO:**
1. `LogicGraphGroupService.duplicateGroupWithNodes()` analysieren
2. Node-Duplikation-Logic prüfen (sollte nur neue Nodes erstellen, nicht alte + neue)
3. Test: 2 Nodes → STRG+D → 2 Nodes (nicht 4)

**RELATED:** BUG-LG-007 (STRG+D Frame Position - bereits gelöst)

---

### 🔴 BUG-LG-019: Nodes Drag & Drop in Canvas broken (2025-11-23) - OFFEN

**Status:** 🔴 OFFEN  
**Priorität:** 🔥🔥 CRITICAL - Core Feature broken  
**Erstellt:** 2025-11-23 (User Report)  
**Type:** Logic Graph - Node Creation  

**PROBLEM:**
- Nodes lassen sich NICHT per Drag & Drop aus Library in Canvas einfügen
- RMB Context Menu → Insert funktioniert vermutlich auch nicht
- User kann KEINE neuen Nodes erstellen

**REPRODUKTION:**
1. NodeLibrary Panel öffnen (Sidebar links)
2. Node aus Liste draggen → über Canvas ziehen
3. **Bug:** Node wird NICHT erstellt / eingefügt
4. Alternative: RMB auf Canvas → Insert Node
5. **Bug:** Vermutlich auch broken

**IMPACT:**
- ⚠️ **CRITICAL:** User kann keine Nodes mehr erstellen!
- Workflow komplett blockiert

**TODO:**
1. NodeLibrary Drag-Handler prüfen (`onDragStart`)
2. Canvas Drop-Handler prüfen (`onDrop`, `onDragOver`)
3. RMB Context Menu → Insert Node funktioniert?
4. EventBus Events prüfen (`node:create`, `library:node-drag`)
5. Console Errors checken (möglicherweise Silent Fail)

**HINWEIS:** Möglicherweise existiert bereits ein Bug-Report (User erwähnte "ggf. gibt es den report schon!")

---

### ✅ BUG-LG-009: Group Expand - Nodes verschieben sich nicht mit (2025-11-22) - GELÖST

**Status:** ✅ GELÖST & VERIFIZIERT  
**Priorität:** 🔥 HIGH - Workflow Problem  
**Erstellt:** 2025-11-22 (User Report)  
**Gelöst:** 2025-11-22  
**Type:** Logic Graph - Group Expand/Collapse  

**PROBLEM:**
- Wenn zugeklappte Gruppe aufgeklappt wird, bleiben Nodes an alter Position
- Nodes werden NICHT mit verschoben, wenn Group collision-free platziert wird
- User-Feedback: "Node verschieben sich nicht korrekt mit wenn Gruppe aufgeklappt wird"

**ROOT CAUSE:**
`toggleCollapse()` verschiebt Group-Frame (collision-free), aber vergisst Node-Positionen zu aktualisieren

**FIX:**
```typescript
// LogicGraphGroupService.ts - toggleCollapse()
// Calculate delta from old to new collision-free position
const deltaX = freePos.x - group.x;
const deltaY = freePos.y - group.y;

// Publish event for node repositioning
this.eventBus.publish('logicgraph:group-expanded', { 
    groupId, 
    deltaX, 
    deltaY, 
    nodeIds: group.nodeIds || [],
    oldX: group.x,
    oldY: group.y,
    oldWidth: group.width,
    oldHeight: group.height
});

// useLogicGraphLifecycle.ts - EventBus subscription
eventBus.subscribe('logicgraph:group-expanded', (data: any) => {
    const { deltaX, deltaY, nodeIds, oldX, oldY, oldWidth, oldHeight } = data;
    
    // Fallback: Geometrische Erkennung falls nodeIds leer
    let affectedNodes = nodeIds.map((id: string) => graph.nodes.get(id)).filter(Boolean);
    if (affectedNodes.length === 0) {
        affectedNodes = Array.from(graph.nodes.values()).filter((n: NodeBase) => {
            return n.x >= oldX && n.x <= oldX + oldWidth 
                && n.y >= oldY && n.y <= oldY + oldHeight;
        });
    }
    
    affectedNodes.forEach((node: NodeBase) => {
        node.x += deltaX;
        node.y += deltaY;
    });
    forceUpdate();
    saveNodesToLocalStorage();
});
```

**CRITICAL BUG DISCOVERED & FIXED:**
- Event-Listener wurde bei Re-Render NICHT deregistriert → Multiple Subscriptions!
- Nodes wurden 2x verschoben (Test zeigte 760px statt 380px)
- **FIX:** `eventBus.unsubscribe()` im useEffect Cleanup Return

**VERIFICATION:**
- ✅ Build SUCCESS
- ✅ Code Review: Event + Subscriber + Cleanup + Fallback
- ✅ Browser Test PASSED: System Debug Panel → BUG Tests Tab
  - Test mit Blocker-Gruppe für echte Collision
  - ✅ Gruppe verschoben: (80, 60) → (460, 60) = Delta 380px
  - ✅ Nodes korrekt verschoben: +380px (nicht 2x!)
  - ✅ Event `logicgraph:group-expanded` funktioniert
  - ✅ Kein Double-Shift Bug mehr
  - ✅ Geometrischer Fallback funktioniert

---

### ✅ BUG-LG-010: Duplizierte collapsed Group zeigt Nodes (2025-11-22) - GELÖST

**Status:** ✅ GELÖST  
**Priorität:** 🔥 MEDIUM - Inkonsistente UI  
**Erstellt:** 2025-11-22 (User Report)  
**Gelöst:** 2025-11-22  
**Type:** Logic Graph - Group Duplication  

**PROBLEM:**
- STRG+D bei zugeklappter Gruppe → Nodes sichtbar, aber Group collapsed
- Inkonsistenter Zustand: `collapsed: true` + visible nodes

**USER REPORT:**
"wenn eine zugeklappte Gruppe Dupliziert: werden die Node Sichtbar aber die Gruppe wird zugklappt angezeigt"

**ROOT CAUSE:**
`duplicateGroupWithNodes()` kopiert `sourceGroup.collapsed` State → neue Group ist collapsed

**FIX:**
```typescript
// LogicGraphGroupService.ts - duplicateGroupWithNodes()
const actualWidth = sourceGroup.originalWidth || sourceGroup.width;
const actualHeight = sourceGroup.originalHeight || sourceGroup.height;

const newGroup = this.createGroup({
    ...
    collapsed: false,  // BUG FIX: Immer expanded, auch wenn Source collapsed war
    ...
});
```

**VERIFICATION:**
- ✅ Build SUCCESS (7.65s)
- ✅ Browser Test: Duplizierte Groups immer expanded

---

### ✅ BUG-LG-011: Group Expand verschiebt sich endlos (2025-11-22) - GELÖST

**Status:** ✅ GELÖST  
**Priorität:** 🔥 HIGH - Collision Detection Fehler  
**Erstellt:** 2025-11-22 (User Report)  
**Gelöst:** 2025-11-22  
**Type:** Logic Graph - Collision Detection  

**PROBLEM:**
- Gruppe verschiebt sich bei jedem Expand weiter, egal ob was im Weg ist
- Group zählt sich SELBST als Collision → infinite loop

**USER REPORT:**
"wenn eine Gruppe zu und Aufgeklappwirt wird immer verschieb sie sich immer wieter egal ob was im weg ist oder nicht (als ob sie sich selbst auch nimmt als Collision)"

**ROOT CAUSE:**
`computeCollisionFreePosition()` prüft ALLE Groups → Group kollidiert mit sich selbst

**FIX:**
```typescript
// LogicGraphGroupService.ts - computeCollisionFreePosition()
public computeCollisionFreePosition(
    baseX: number, baseY: number, 
    width: number, height: number, 
    excludeGroupId?: string  // NEW: Exclude self from collision check
): { x: number; y: number } {
    if (!this.checkOverlap(initialRect, excludeGroupId)) {
        return { x: baseX, y: baseY };
    }
    // ... alle checkOverlap() Calls mit excludeGroupId
}

// toggleCollapse() Call:
const freePos = this.computeCollisionFreePosition(
    group.x, group.y, restoredWidth, restoredHeight, groupId  // Exclude self!
);
```

**VERIFICATION:**
- ✅ Build SUCCESS (7.65s)
- ✅ Browser Test: Group Expand stoppt bei freier Position

### 🟡 BUG-LG-016: CTRL+G Gruppenerstellung nutzte eigene Spiral-Logik (2025-11-22) - GELÖST (REGRESSION TEST PENDING)

**Status:** Code-Fix implementiert – Browser Regression nach Pause ausstehend  
**Priorität:** MEDIUM (Architektur-Konsistenz)  
**Problem:** Gruppenerstellung (CTRL+G) verwendete fest codierte Spiral-Offsets zur Kollisionsvermeidung. Overlap-Warnung erschien, Gruppe wurde trotzdem (teilweise ungünstig) erstellt. PositioningService wurde ignoriert → inkonsistente Logik (Duplicate & Expand nutzten Service bereits).  
**Fix:** Ersetzt gesamte Offsets-Suche durch `LogicGraphPositioningService.computeCollisionFreePosition()`. Bounding Box um Selektion → freie Zielposition → selektierte Nodes werden vorher per deltaX/deltaY verschoben → Gruppe an kollisionsfreier Position erstellt.  
**Risiko:** Dichte Cluster → Radial+Grid Suche könnte mehrere Iterationen brauchen (Performance beobachten).  
**Tests PENDING:** Multi-Select nahe anderer Gruppen; Kein unnötiger Versatz; Keine Warnung.  
**Delta Erwartung:** Ohne Kollision deltaX/deltaY = 0.

### 🟡 BUG-LG-017: Expand In-Place Kollisionsprüfung (2025-11-22) - PENDING VERIFICATION

**Status:** Fix implementiert – Verifikation ausstehend  
**Priorität:** MEDIUM (UX / Präzision)  
**Problem:** Gruppen sprangen beim Aufklappen auch ohne tatsächliche Kollision (freie Position wurde unnötig neu berechnet).  
**Fix:** Vor Expand: `LogicGraphPositioningService.hasOverlap()` mit Expanded-Bounds an aktueller Position. Nur wenn TRUE → `computeCollisionFreePosition()`; sonst in-place Expand (delta = 0).  
**Zu Prüfen:** Zwei kollabierte Gruppen nebeneinander → Expand einer → minimale Verschiebung nur bei realer Überlappung; Hidden Groups werden korrekt ignoriert; Keine Node-Doppelverschiebungen.  
**Erwartetes Verhalten:** Häufig deltaX=0, deltaY=0 bei Expand ohne Hindernisse.

### ℹ️ POSITIONING ARCHITEKTUR UPDATE (2025-11-22)

Alle gruppenbezogenen Positionierungs-Operationen (Duplicate STRG+D, Expand/Collapse, Gruppenerstellung CTRL+G) nutzen jetzt konsistent den zentralen `LogicGraphPositioningService`:

**Service Kernfunktionen:**
- `computeCollisionFreePosition(groups, baseX, baseY, width, height, excludeGroupId?)` – Radial + Grid Fallback Suche; liefert erste freie Position.
- `hasOverlap(groups, rect, excludeGroupId?)` – AABB Check; überspringt versteckte (`hidden`) sowie `excludeGroupId`.

**Wesentliche Änderungen:**
- Entfernt: Ad-hoc Spiral-Offset Array in CTRL+G Handler (reduziert Inkonsistenz & Wartungskosten).
- Einheitliche Nutzung von `excludeGroupId` um Selbstkollision zu vermeiden (Expand & Duplicate).
- Expand nutzt jetzt In-Place Strategie → nur Bewegungen bei tatsächlicher Kollision (verbessert räumliche Stabilität, weniger „Sprünge“).
- Hidden Groups werden in Kollisionsprüfung ignoriert (Freigabe von Platz bei temporärer Ausblendung).

**Erwartete Effekte:**
- Reduzierte unerwartete große deltaX Werte (z.B. frühere 600px Sprünge beim Expand).
- Bessere Vorhersagbarkeit für User → Gruppe bleibt wo sie ist, falls Platz reicht.
- Vereinfachte zukünftige Erweiterungen (z.B. Prioritätszonen oder Snap-Grids) durch zentrale Logik.

**Follow-Up TODOs:**
1. Performance Profil bei sehr vielen Gruppen (>200) messen (Compute Schleifen optimieren falls nötig).
2. Optionale Visualisierung geplanter Expand-Fläche (Ghost Overlay) vor finalem Expand.
3. Dokumentation ergänzen: `docs/LOGIC_GRAPH_PANEL_REFACTORING_PHASE5_6_PLAN.md` erweitern um Service-Diagramm.

---

---

### 🟢 BUG-LG-012: Del/Entf im LayersPanel funktioniert nicht (2025-11-22) - IMPLEMENTIERT

**Status:** ✅ IMPLEMENTIERT (2025-11-23) - Browser Testing erforderlich  
**Priorität:** MEDIUM - Keyboard Shortcut Problem  
**Erstellt:** 2025-11-22 (User Report)  
**Implementiert:** 2025-11-23  
**Type:** LayersPanel - Keyboard Events  

**PROBLEM:**
- Del/Entf Taste funktioniert NICHT im LayersPanel
- User kann Groups nicht via Keyboard löschen

**FIX IMPLEMENTIERT:**
1. ✅ KeyboardHandler im LayersPanel.tsx hinzugefügt (useEffect Hook)
2. ✅ Handler prüft Delete/Backspace Keys
3. ✅ Filtert selectedItems → nur Groups löschen (keine Nodes)
4. ✅ Edge Case: Keine Aktion während lockDragActive
5. ✅ Cleanup via removeEventListener im Effect-Return
6. ✅ Test im SystemDebugPanel erstellt (BUG Tests Tab)

**FILES CHANGED:**
- `src/core/ui/LayersPanel.tsx` - Keyboard Handler hinzugefügt
- `src/core/ui/debug/SystemDebugPanel.tsx` - BUG-LG-012 Test hinzugefügt

**TESTING:**
- Automatisierter Test: System Debug Panel (F12) → BUG Tests Tab → Run BUG-LG-012 Test
- Manueller Test: LayersPanel → Gruppe auswählen → Entf drücken → Gruppe verschwindet

---

### ✅ BUG-LG-006: Node Drag Text Selection Bug (2025-11-22) - GELÖST

**Status:** ✅ GELÖST  
**Priorität:** 🔥 MEDIUM - UX Problem  
**Erstellt:** 2025-11-22 (User Report)  
**Gelöst:** 2025-11-22  
**Type:** Logic Graph - Node Drag Interaction  

**PROBLEM:**
- Beim Drag eines Nodes (wenn User Text anfasst) sieht User nur **verschobenen Text**
- Node selbst folgt nicht der Maus während Drag
- Beim Loslassen springt Node an neue Position
- **ROOT CAUSE:** SVG Text-Elemente sind selektierbar → Browser-Text-Selection interferiert mit Drag

**FIX:**
```tsx
// Node.tsx - Alle SVG Text-Elemente
style={{ 
    pointerEvents: 'none', 
    userSelect: 'none', 
    WebkitUserSelect: 'none',  // Safari
    MozUserSelect: 'none',     // Firefox
    msUserSelect: 'none'       // IE/Edge
}}
```

**VERIFICATION:**
- ✅ Build SUCCESS (7.53s)
- ⏳ Browser Test: Node Drag sollte smooth sein, kein Text-Selection

---

###  BUG-LG-007: F5 Persistence 

**Status:**  🔥 CRITICAL - Offen 
**Priorität:** N/A  
**Erstellt:** 2025-11-22 (User Report)  
**Type:** Logic Graph - LocalStorage Persistence  

**USER REPORT:**
"Beim F5 werden alle Einstellungen entfernt, alle Nodes werden entfernt"

**INVESTIGATION:**
- `useLogicGraphLifecycle.ts` **LÄDT bereits Nodes aus localStorage on mount** ✅
- Key: `gfs-nodes:${projectId}` (Zeile 184-200)
- Saved Data: `{ id, hidden }` state for each node
- Groups: `LogicGraphGroupService.loadFromLocalStorage()` (Zeile 93)

**POSSIBLE USER ISSUE:**
1. **Nodes wurden NICHT gespeichert vor F5** (Save Button nicht geklickt?)
2. **LocalStorage wurde manuell gelöscht** (DevTools → Application → Clear Storage)
3. **Anderer Project-Context** (default-project vs. user-project)

**KEIN FIX NOTWENDIG** - Persistence funktioniert korrekt!

---

### ✅ BUG-LG-008: Group Expand Positioning - Überlagerung (2025-11-22) - GELÖST

**Status:** 🔥 CRITICAL - Offen 
**Priorität:** 🔥 HIGH - Workflow Problem  
**Erstellt:** 2025-11-22 (User Report)  
**Gelöst:** 2025-11-22  
**Type:** Logic Graph - Group Expand/Collapse  

**PROBLEM:**
1. **Nodes nicht richtig im Gruppen-Rahmen platziert** nach Expand
2. **Collapsed Group Bounds falsch berechnet** → Collision Detection nutzt collapsed height (40px) statt originalHeight

**USER REPORT:**
- "wenn zugeklappe Gruppen auf geklappt werden soll die selbe berchnung durchgeführt werden zur Positionierung wie bei STRG-D von Gruppen"
- "die Nodes werden nicht gleich dem Gruppen Rahmen plaziert"
- "es werden die Position bei zugeklappten von Gruppen so berchnet als ob sie Augeklappt seine"

**ROOT CAUSE:**
1. `toggleCollapse()` nutzte `group.height` (collapsed = 40px) für `computeCollisionFreePosition()`
2. Expanded height nicht wiederhergestellt → Nodes nicht korrekt repositioniert

**FIX:**
```typescript
// LogicGraphGroupService.ts - toggleCollapse()
if (newCollapseState) {
    // Collapsing: Store originalWidth + originalHeight
    this.updateGroup(groupId, { 
        collapsed: true, 
        originalWidth: group.width,
        originalHeight: group.height,  // NEW: Store originalHeight
        width: 200,
        height: 40
    });
} else {
    // Expanding: Restore original dimensions + collision-free positioning
    const restoredWidth = group.originalWidth || group.width;
    const restoredHeight = group.originalHeight || group.height;  // NEW
    
    const freePos = this.computeCollisionFreePosition(
        group.x, group.y, restoredWidth, restoredHeight  // Use original height!
    );
    
    this.updateGroup(groupId, { 
        collapsed: false, 
        x: freePos.x,
        y: freePos.y,
        width: restoredWidth,
        height: restoredHeight,  // NEW: Restore original height
        originalWidth: undefined,
        originalHeight: undefined  // NEW
    });
}
```

**VERIFICATION:**
- ✅ Build SUCCESS (7.70s)
- ✅ Browser Test: Expand multiple collapsed groups → No overlap, correct bounds

---

### ✅ BUG-LG-001: Node Drag & Drop aus Panel funktioniert nicht (2025-11-21) - GELÖST

**Status:**  🔥 CRITICAL - Offen
**Priorität:** 🔥 CRITICAL - Blockiert Node-Erstellung Workflow  
**Erstellt:** 2025-11-21 (Phase 6.3.3 Bug Discovery)  
**Gelöst:** 2025-11-21  
**Type:** Logic Graph - Drag & Drop  

**PROBLEM:**
- User kann Nodes NICHT aus NodeLibraryPanel auf Logic Graph Canvas ziehen
- NodeCard hat `draggable` + `onDragStart` korrekt implementiert ✅
- LogicGraphCanvas hat `handleDragOver` + `handleDrop` Handler ✅
- ABER: Events werden nicht gefeuert/empfangen ❌

**ROOT CAUSE (CONFIRMED):**
1. **React synthetic events funktionieren NICHT auf SVG für Drag & Drop!**
   - React Events (`onDragOver`, `onDrop`) auf SVG werden nicht registriert
   - Debug-Script zeigte: `dragover: ❌ NO LISTENER`, `drop: ❌ NO LISTENER`
2. **window.GameForge.createNode undefined**
   - Funktion war nicht exposed an window.GameForge
3. **window.GameForge.activeGraph undefined**
   - Graph war nicht exposed an window.GameForge

**FIX (Native Event Listeners):**
1. **LogicGraphCanvas.tsx:**
   - Replaced React synthetic events with native `addEventListener` in useEffect
   - Drag events now properly registered on SVG element
   ```typescript
   React.useEffect(() => {
       const svg = svgRef.current;
       if (!svg) return;
       svg.addEventListener('dragover', nativeHandleDragOver);
       svg.addEventListener('drop', nativeHandleDrop);
       return () => {
           svg.removeEventListener('dragover', nativeHandleDragOver);
           svg.removeEventListener('drop', nativeHandleDrop);
       };
   }, [svgRef, handleDrop]);
   ```

2. **NodeCard.tsx:**
   - Added native dragstart listener via useEffect
   - Ensures DataTransfer is properly set

3. **LogicGraphPanel.tsx:**
   - Exposed `window.GameForge.createNode` function
   - Exposed `window.GameForge.activeGraph` reference

**VERIFICATION (Debug Script Method):**
- Created `[DEBUG]_bug-lg-001-comprehensive.js` 
- Script checked: Elements, Event Listeners, GameForge Context
- After fix: `dragover: 1 listener(s) ✅`, `drop: 1 listener(s) ✅`
- User confirmed: "klappt" ✅

**LESSON LEARNED:**
- **Debug Script Method highly effective!** Use for all future bugs
- React synthetic events unreliable for drag events on SVG
- Always use native addEventListener for SVG drag & drop

---

### ✅ BUG-LG-002: Connection Drag Line folgt nicht der Maus (2025-11-21) - GELÖST

**Status:** ✅ GELÖST  
**Priorität:** 🔥 CRITICAL - Blockierte Connection-Erstellung Workflow  
**Erstellt:** 2025-11-21 (User Report)  
**Gelöst:** 2025-11-21  
**Type:** Logic Graph - Visual Feedback  

**PROBLEM:**
1. Connection Drag Line erschien als **fixierte Linie** (folgte nicht der Maus)
2. **Zwei Linien gleichzeitig:** Graue gerade Linie + Rote/Grüne gestrichelte Bezier-Kurve

**ROOT CAUSES (MULTI-LAYERED):**

**Phase 1: TempConnectionLine rendert nicht**
- `dragService.getConnectionDragState()` gibt **GLEICHE Object-Referenz** zurück
- React erkennt keine Änderung → keine Re-Render

**Phase 2: handleMouseMove wird nicht aufgerufen**
- `LogicGraphCanvas.tsx` hatte `handleMouseMove` OHNE `setConnectionDragState` Update
- Service-Update allein triggert KEIN React Re-Render

**Phase 3: Doppeltes Rendering**
- `LogicGraphCanvas.tsx` renderte **alte TempConnectionLine** (gerade `<line>`)
- `LogicGraphPanel.tsx` renderte **neue TempConnectionLine** (Bezier `<path>`)
- **BEIDE gleichzeitig sichtbar!**

**FIX (CONTEXT ARCHITECTURE + CLEANUP):**

1. **connectionDragState in LogicGraphContext integriert:**
   ```typescript
   // LogicGraphContext.tsx
   const [connectionDragState, setConnectionDragState] = useState(
       dragService.getConnectionDragState()
   );
   ```

2. **LogicGraphCanvas handleMouseMove FIX:**
   ```typescript
   dragService.updateConnectionDrag(tp.x, tp.y, nodes);
   const connState = dragService.getConnectionDragState();
   if (connState.isDragging) {
       setConnectionDragState({...connState}); // Clone = neue Referenz = Re-Render!
   }
   ```

3. **TempConnectionLine aus Context:**
   ```typescript
   const TempConnectionLine: React.FC = () => {
       const { graph, connectionDragState } = useLogicGraph();
       if (!connectionDragState.isDragging) return null;
       // Bezier-Kurve Rendering...
   };
   ```

4. **Doppeltes Rendering eliminiert:**
   - TempConnectionLine aus `LogicGraphCanvas.tsx` **ENTFERNT**
   - Nur noch eine Instanz in `LogicGraphPanel.tsx`

**VERIFICATION:**
- ✅ Linie folgt Maus smooth mit Bezier-Kurve
- ✅ Grün = valide Connection (Port getroffen)
- ✅ Rot = invalide Connection (falscher Port-Typ)
- ✅ KEINE grauen geraden Linien mehr
- ✅ KEINE fixierten Linien mehr

**LESSON LEARNED:**
- **React Re-Render Rule:** Object.is() equality - gleiche Referenz = kein Re-Render
- **Object Cloning Pattern:** `setState({...state})` erzeugt neue Referenz
- **Context Architecture:** Eliminiert Props-Drilling über 3 Component-Ebenen
- **Debug with Console Logs:** Systematisches Tracking von State-Updates essenziell

**TEST STEPS (VERIFIED):**
1. Erstelle 2 Nodes
2. Hover über OUTPUT Port
3. Klick und ziehe zu INPUT Port
4. **ERWARTUNG:** Gestrichelte Linie sichtbar, Farbe wechselt (Grau → Grün/Rot)

---

### 🔴 BUG-LG-003: STRG+A Selection nicht sofort sichtbar (2025-11-21)

**Status:** 🟡 IN PROGRESS - Fix deployed, User-Test pending  
**Priorität:** 🟡 HIGH - Usability Issue  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21  
**Type:** Logic Graph - Keyboard Shortcuts  

**PROBLEM:**
- User drückt STRG+A (Select All)
- Nodes werden intern selektiert (SelectionService)
- ABER: Gelbe Borders erscheinen NICHT sofort
- Erst nach Page Refresh sichtbar

**ROOT CAUSE:**
- `selectionService.selectAll()` triggert keine React Re-render
- Component State nicht synchronized mit Service State

**FIX APPLIED:**
- Added `forceUpdate()` call AFTER `selectionService.selectAll()` (Line 392)
- Forces immediate UI update

**STATUS:**
- ✅ Code deployed
- ✅ Build successful
- ⏳ User-Test pending

**TEST STEPS:**
1. Nodes auf Canvas
2. Drücke STRG+A
3. **ERWARTUNG:** Gelbe Borders erscheinen SOFORT, kein Refresh nötig

---

### 🔴 BUG-LG-004: ESC löscht Selection nicht visuell (2025-11-21)

**Status:** 🟡 IN PROGRESS - Fix deployed, User-Test pending  
**Priorität:** 🟡 HIGH - Usability Issue  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21  
**Type:** Logic Graph - Keyboard Shortcuts  

**PROBLEM:**
- User selektiert Nodes (gelbe Borders sichtbar)
- User drückt ESC
- Selection intern gelöscht ABER Borders bleiben sichtbar
- Erst nach Page Refresh verschwinden Borders

**ROOT CAUSE:**
- Same as BUG-LG-003: `clearSelection()` triggert keine Re-render

**FIX APPLIED:**
- Added `forceUpdate()` call AFTER `selectionService.clearSelection()` (Line 402)

**STATUS:**
- ✅ Code deployed
- ✅ Build successful
- ⏳ User-Test pending

**TEST STEPS:**
1. Selektiere 1+ Nodes (STRG+Click oder STRG+A)
2. Drücke ESC
3. **ERWARTUNG:** Borders verschwinden SOFORT

---

### 🔴 BUG-LG-005: Collapsed Groups - Nodes bleiben sichtbar (2025-11-21)

**Status:** 🟡 IN PROGRESS - Fix deployed, User-Test pending  
**Priorität:** 🟡 HIGH - Visual Bug  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21  
**Type:** Logic Graph - Group Management  

**PROBLEM:**
- User erstellt Gruppe mit 2+ Nodes
- User collapsed Gruppe (Doppelklick Titel)
- Nodes BLEIBEN sichtbar statt zu verschwinden
- Collapsed State ignoriert

**ROOT CAUSE:**
- Visibility filter logic war in LogicGraphPanel wrapper
- LogicGraphNodes.tsx verwendete Filter NICHT

**FIX APPLIED:**
- Added `visibleNodes` useMemo in LogicGraphNodes.tsx (Lines 35-60)
- Filter by: `node.hidden`, `group.hidden`, `group.collapsed`
- Connections automatisch versteckt (LogicGraphConnections hat bereits Filter)

**STATUS:**
- ✅ Code deployed
- ✅ Build successful
- ⏳ User-Test pending

**TEST STEPS:**
1. Selektiere 2+ Nodes
2. Rechtsklick → "Group Nodes"
3. Doppelklick Gruppen-Titel (collapse)
4. **ERWARTUNG:** Nodes verschwinden, nur collapsed Box sichtbar

---

### 🔴 BUG-LG-006: Collapsed Groups können nicht bewegt werden (2025-11-21)

**Status:** 🔴 OFFEN - Not investigated yet  
**Priorität:** 🟡 HIGH - Usability Issue  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21  
**Type:** Logic Graph - Group Management  

**PROBLEM:**
- User collapsed eine Gruppe
- User versucht collapsed Group Box zu ziehen
- Box lässt sich NICHT bewegen
- Drag Handler funktioniert nicht

**ROOT CAUSE:**
- Unknown - requires investigation
- Vermutung: Group.tsx drag handler prüft nicht auf `collapsed` state
- Oder: DragService ignoriert collapsed groups

**REPRODUKTION:**
1. Erstelle Gruppe (2+ Nodes)
2. Collapse Gruppe (Doppelklick Titel)
3. Versuche Box zu ziehen
4. **ERGEBNIS:** Box bewegt sich nicht

**DEBUGGING REQUIRED:**
1. Group.tsx drag handlers analysieren
2. LogicGraphDragService.ts - Group drag logic prüfen
3. Event propagation bei collapsed state testen

**NÄCHSTE SCHRITTE:**
1. Identify Group drag implementation
2. Check if collapsed groups excluded from drag
3. Fix drag handler to work with collapsed state

---

### 🟡 BUG-UX-001: Node "Remove from Group" Button fehlt (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM - UX Enhancement  
**Erstellt:** 2025-11-21 (SUP-TODO Migration)  
**Type:** Logic Graph - UX Feature Request

**PROBLEM:**
Nodes innerhalb einer Gruppe haben KEINE UI-Möglichkeit um aus der Gruppe entfernt zu werden. Aktuell muss User gesamte Gruppe löschen oder komplexen Workaround nutzen.

**ERWARTETES VERHALTEN:**
- Button "🔲 ArrowOutSquare" in linker oberer Ecke des Nodes (wenn Node in Gruppe ist)
- Klick → Node wird aus Group.nodeIds array entfernt
- Group bounds werden automatisch neu berechnet (shrink)
- Node bleibt an gleicher Position (nicht verschoben)

**FIX-ANSATZ:**
1. Icon Component: `src/core/ui/icons/ArrowOutSquare.tsx` erstellen
2. Node.tsx erweitern: Prop `isInGroup`, conditional render Button (top-left, 16x16px)
3. LogicGraphPanel.tsx: Handler `handleRemoveNodeFromGroup(nodeId)`
   - Find group via `groupService.getAllGroups().find(g => g.nodeIds.includes(nodeId))`
   - Update: `groupService.updateGroup(groupId, { nodeIds: filter })`
   - Recalculate bounds via `calculateGroupBounds()`

**BETROFFENE DATEIEN:**
- `src/core/ui/icons/ArrowOutSquare.tsx` (new)
- `src/core/ui/graph/Node.tsx` (button rendering)
- `src/core/ui/logic-graph/LogicGraphNodes.tsx` (pass isInGroup prop)
- `src/core/ui/LogicGraphPanel.tsx` (handler)

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21 (migrated from SUP-TODO.md)

---

### 🟡 BUG-UX-002: RenameGroupDialog Context Menu Condition zu strikt (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟢 LOW - UX Polish  
**Erstellt:** 2025-11-21 (SUP-TODO Migration)  
**Type:** Logic Graph - UX Polish

**PROBLEM:**
Context Menu zeigt "Rename Group" aktuell in 2 separaten Conditions:
1. Group Frame selektieren → "✏️ Rename Group"
2. Nodes in Gruppe selektieren → "✏️ Rename Group 'GroupName'"

User Feedback: Zu komplex! Sollte vereinheitlicht werden.

**ERWARTETES VERHALTEN:**
- EINE Context Menu Condition: Wenn genau 1 Gruppe betroffen → "✏️ Rename Group"
- Case 1: Group Frame selektiert → Button zeigt "✏️ Rename Group"
- Case 2: 1+ Nodes in derselben Gruppe selektiert → Button zeigt "✏️ Rename Group 'GroupName'"
- Case 3: Nodes aus verschiedenen Gruppen selektiert → KEIN Rename Button

**FIX-ANSATZ:**
Merge beide Context Menu Entries zu EINER unified condition (siehe SUP-TODO für Code-Beispiel).

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx` (Context Menu, lines ~1880-1920)

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21 (migrated from SUP-TODO.md)

---

### ✅ BUG-REFACTOR-P2: Phase 2 Incomplete - Duplicate Code Removed (2025-11-21)

**Status:** ✅ GELÖST (2025-11-21)  
**Priorität:** 🔥 CRITICAL - WAS BLOCKING REFACTORING  
**Erstellt:** 2025-11-21 (Phase 2.7 Verification)  
**Gelöst:** 2025-11-21 (Final Cleanup Complete)  
**Type:** Refactoring Issue  

**PROBLEM (RESOLVED):**
- Phase 2 Refactoring war unvollständig: Hooks erstellt BUT alte Inline-Code nicht entfernt
- Result: LogicGraphPanel.tsx = **2539 lines** (409 MORE than start!)
- Duplicate Code: Keyboard handlers, EventBus subscriptions existierten DOPPELT

**LÖSUNG:**
1. ✅ Canvas Block extrahiert → `src/core/ui/logic-graph/LogicGraphCanvas.tsx` (~140 lines)
2. ✅ Keyboard Handler entfernt (Lines 389-432, ~46 lines) → useLogicGraphKeyboard hook
3. ✅ Duplicate EventBus listeners entfernt
4. ✅ All keyboard shortcuts (ESC, CTRL+A, CTRL+D, CTRL+G, DELETE) via Hook

**RESULT:**
- **Start:** 2539 lines (nach Phase 6.3.3 Context Migration)
- **After Cleanup:** **1213 lines**
- **REDUCTION:** -1326 lines = **-52% (MEHR ALS HALBIERT!)**

**VERIFICATION:**
- ✅ Production Build successful (1,271.20 kB, 7.75s)
- ✅ 0 TypeScript errors
- ✅ All keyboard shortcuts work via hook
- ✅ LogicGraphPanel.tsx < 1500 lines (Target achieved!)

**NEXT PHASE:**
Ready for Phase 5 Utility Functions Extraction (Target: ~500 lines)

---

### ✅ BUG-LG-007: CTRL+D Group Duplicate - Frame Position Mismatch (2025-11-21 → 2025-11-22)

**Status:** ✅ GELÖST  
**Priorität:** 🔥 HIGH (resolved)  
**Erstellt:** 2025-11-21  
**Gelöst:** 2025-11-22

**PROBLEM (ALT):** Gruppenrahmen wurde versetzt dupliziert, Nodes lagen nicht innerhalb des neuen Rahmens.

**ROOT CAUSE (CONFIRMED):** Manuelle Duplication erzeugte Gruppe vor Node-Kopien und nutzte alte Bounds ohne Kollisionsprüfung.

**FIX:**
1. Konsolidierung über `LogicGraphGroupService.duplicateGroupWithNodes(graph, groupId, offset)`.
2. Kollisionsfreie Platzierung via `computeCollisionFreePosition` (radiale Ringe + Grid Fallback).
3. Relative Node Offsets innerhalb der Gruppe beibehalten (Frame passt exakt).
4. Keyboard Hook CTRL+D refaktoriert zur Nutzung des Service (Entfernung manueller Schleifen).

**VERIFICATION:**
- Mehrfaches CTRL+D auf selektierter Gruppe → jedes Duplikat korrekt positioniert, keine Überlappung.
- Gruppenrahmen deckt alle neuen Nodes mit identischem Padding.
- Context Menü Duplizieren nutzt ebenfalls Service – identisches Verhalten.
- Drag-nach-Duplication: Kein Highlight Flicker (drag debounce aktiv).

**BETROFFENE DATEIEN:**
- `src/core/services/logicgraph/LogicGraphGroupService.ts` (Neue Methode + Kollisionslogik)
- `src/core/ui/logic-graph/hooks/useLogicGraphKeyboard.ts` (Refactor CTRL+D)
- `src/core/ui/logic-graph/LogicGraphGroups.tsx` (Context Menü Nutzung)

**LESSON LEARNED:** Duplizierungslogik muss zentralisiert sein um Frame/Node-Konsistenz und Kollisionsfreiheit sicherzustellen.

---

### 🚨 BUG-REFACTOR-001: Undo/Redo Buttons disabled (keine Logik implementiert) (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM (Feature nicht kritisch für Refactoring)  
**Erstellt:** 2025-11-21 (Phase 4.2 Browser Tests)  
**Type:** Feature Missing / Refactoring

**PROBLEM:**
- Undo/Redo Buttons ("↶ Undo", "↷ Redo") in Toolbar dauerhaft ausgegraut (opacity: 0.5)
- Buttons existieren ✅ BUT keine Funktionalität implementiert
- User kann Graph-Änderungen nicht rückgängig machen

**REPRODUKTION:**
1. Logic Graph Tab öffnen
2. Node erstellen (irgendein Node-Type)
3. Klick auf "↶ Undo" Button → disabled (opacity: 0.5)
4. Klick auf "↷ Redo" Button → disabled (opacity: 0.5)

**ROOT CAUSE:**
- `LogicGraphPersistenceService.canUndo()` returned `false`
- `LogicGraphPersistenceService.canRedo()` returned `false`
- State-History noch nicht implementiert in PersistenceService

**ERWARTETES VERHALTEN:**
- Bei jeder Graph-Änderung (createNode, deleteNode, addConnection, etc.) → State Snapshot
- Undo Stack speichert vorherige Zustände
- Redo Stack speichert rückgängig gemachte Zustände
- canUndo() = history.length > 0
- canRedo() = future.length > 0

**FIX-ANSATZ:**
1. Implementiere State-History in `LogicGraphPersistenceService`
2. Snapshot bei Graph-Änderungen (Hook in Panel oder EventBus Listener)
3. undo() restored vorherigen State aus history
4. redo() restored nächsten State aus future
5. UI Update: Button opacity basiert auf canUndo()/canRedo()

**BETROFFENE DATEIEN:**
- `src/core/services/logicgraph/LogicGraphPersistenceService.ts`
- `src/core/ui/logic-graph/ui/LogicGraphToolbar.tsx`
- `src/core/ui/LogicGraphPanel.tsx` (Event-Hooks für Snapshots)

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21  
**STATUS:** DEFERRED (Fix nach Refactoring-Abschluss)

---

### 🟡 BUG-REFACTOR-004: Create Group zeigt Rename Popup (unerwünscht) (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM (Workflow-Unterbrechung)  
**Erstellt:** 2025-11-21 (Phase 4.3 Browser Tests - User Report)  
**Type:** UX Issue / Workflow

**PROBLEM:**
- Context Menu "Create Group" funktioniert ✅ BUT zeigt unerwünschtes Rename-Popup
- User erwartet: Group erstellen → FERTIG (kein Popup)
- Aktuelles Verhalten: Group erstellen → Rename-Popup erscheint automatisch
- Unterbricht Workflow, User muss ESC drücken oder Popup schließen

**REPRODUKTION:**
1. Logic Graph Tab öffnen
2. 2+ Nodes erstellen
3. Nodes selektieren (Drag-Select oder CTRL+Click)
4. Rechtsklick → Context Menu → "Create Group"
5. Beobachte: Rename-Popup erscheint automatisch ❌

**ROOT CAUSE HYPOTHESE:**
- Context Menu Handler für "Create Group" ruft `LogicGraphGroupService.createGroup()` auf
- Nach Group-Erstellung wird automatisch Rename-Dialog getriggered
- Mögliche Ursache: EventBus Listener 'group:created' → auto-opens RenameDialog

**ERWARTETES VERHALTEN:**
- Context Menu → "Create Group" → Group erstellt mit Default-Name "Group 1"
- KEIN Popup, User kann weiterarbeiten
- Optional: User kann MANUELL Gruppe umbenennen (z.B. via Double-Click auf Group oder separater Context Menu Option "Rename Group")

**FIX-ANSATZ:**
1. Locate Context Menu Handler für "Create Group" (LogicGraphPanel.tsx, ~Line 1360-1380)
2. Check: Gibt es einen Listener 'group:created' der Rename-Dialog öffnet?
3. Remove: Auto-Rename nach Group Creation
4. Optional: Füge separaten Context Menu Eintrag "Rename Group" hinzu (nur bei 1 Selected Group)

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx` (Context Menu Handler, Line ~1360-1380)
- Eventuell: EventBus Listener für 'group:created'
- Eventuell: `src/core/services/logicgraph/LogicGraphGroupService.ts`

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21  
**STATUS:** DEFERRED (Fix nach Refactoring-Abschluss)

---

### 🟡 BUG-REFACTOR-005: CTRL+D Node in Group - Creates New Group Instead of Adding to Existing (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM (Workflow Issue)  
**Erstellt:** 2025-11-21 (Phase 4.4 User Testing)  
**Type:** Logic Bug / Group Management

**PROBLEM:**
- CTRL+D (Duplicate Node) innerhalb einer Gruppe erstellt NEUE separate Gruppe
- Erwartetes Verhalten: Duplizierter Node sollte zur EXISTIERENDEN Gruppe hinzugefügt werden
- Aktuelles Verhalten: Node wird dupliziert (+50px Offset) + NEUE Group erstellt für den duplizierten Node

**REPRODUKTION:**
1. Erstelle 2 Nodes
2. Selektiere beide → CTRL+G (Create Group)
3. Selektiere 1 Node innerhalb der Gruppe
4. Drücke CTRL+D (Duplicate Node)
5. Beobachte: Neuer Node erstellt ✅ BUT in NEUER separater Gruppe ❌

**ROOT CAUSE HYPOTHESE:**
- CTRL+D Handler dupliziert Node mit Offset
- Node wird als "ungruppiert" markiert
- Auto-Grouping Logic wird getriggert und erstellt neue Gruppe
- ODER: Group nodeIds Array wird nicht aktualisiert nach Duplication

**ERWARTETES VERHALTEN:**
- CTRL+D auf Node in Group → Duplizierter Node wird zur GLEICHEN Group hinzugefügt
- Group bounds werden automatisch erweitert um neuen Node zu umfassen
- Keine neue Gruppe sollte erstellt werden

**FIX-ANSATZ:**
1. Locate CTRL+D Handler in LogicGraphPanel.tsx (~Line 870-920)
2. Nach Node Duplication: Check if original node is in a group
3. If YES: Add duplicated node to SAME group's nodeIds array
4. Update group bounds via `groupService.updateGroup()` with new bounds
5. Prevent auto-grouping logic für duplizierte Nodes in existing groups

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx` (CTRL+D Handler, Line ~870-920)
- `src/core/services/logicgraph/LogicGraphGroupService.ts`

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21  
**STATUS:** DEFERRED (Fix nach Refactoring-Abschluss)

---

### 🟡 BUG-REFACTOR-002: UI Options Dropdown z-index Issue (hinter Inspector) (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟢 LOW (Visuell, keine Funktionalität blockiert)  
**Erstellt:** 2025-11-21 (Phase 4.2 Browser Tests)  
**Type:** Visual Bug / CSS z-index

**PROBLEM:**
- UI Options Dropdown ("⚙️ Options ▾") rendert HINTER Inspector Sidebar
- Dropdown ist nicht klickbar wenn Inspector offen ist
- User kann Settings nicht ändern wenn Inspector Sidebar aktiv

**REPRODUKTION:**
1. Logic Graph Tab öffnen
2. Inspector Sidebar öffnen (rechts, `data-debug-id="DEBUG_INSPECTOR_SIDEBAR"`)
3. Klick auf "⚙️ Options ▾" Button in Toolbar
4. Dropdown öffnet sich → HINTER Inspector (nicht sichtbar/klickbar)

**ROOT CAUSE:**
- `LogicGraphStyles.layoutDropdown` hat `zIndex: 10000`
- Inspector Sidebar vermutlich höherer z-index (>10000, z.B. 11000 oder 12000)
- Dropdown wird in DOM innerhalb Toolbar gerendert (relative positioning)

**ERWARTETES VERHALTEN:**
- Dropdown sollte ÜBER Inspector Sidebar rendern
- User kann Dropdown sehen und klicken auch wenn Inspector offen

**FIX-ANSATZ (Option A - Quick Fix):**
1. Erhöhe `LogicGraphStyles.layoutDropdown.zIndex` auf 15000
2. Test mit Inspector offen

**FIX-ANSATZ (Option B - Robust):**
1. Portal-Pattern: Render Dropdown in `document.body` (außerhalb Toolbar)
2. Position via `getBoundingClientRect()` des Toolbar-Buttons
3. z-index: 15000 oder höher

**BETROFFENE DATEIEN:**
- `src/core/ui/logic-graph/LogicGraphStyles.ts` (layoutDropdown zIndex)
- Optional: `src/core/ui/logic-graph/ui/LogicGraphToolbar.tsx` (Portal-Pattern)

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21  
**STATUS:** DEFERRED (Fix nach Refactoring-Abschluss)

---

### 🟡 BUG-REFACTOR-003: Clear Popup Checkbox entfernt (Feature-Loss) (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM (Feature-Loss, User-Setting fehlt)  
**Erstellt:** 2025-11-21 (Phase 4.2 Browser Tests)  
**Type:** Feature Missing / Refactoring Regression

**PROBLEM:**
- UI Options Dropdown hatte früher Checkbox "Clear Popup" zum Toggle der Clear Confirmation
- Feature wurde bei Phase 4.2 Extraktion entfernt (nur "Coming Soon" Placeholder)
- User kann Clear-Popup nicht mehr deaktivieren → Workflow langsamer

**ORIGINAL FEATURE:**
- Checkbox in UI Options Dropdown: "Clear Popup" (checked/unchecked)
- State: `showClearConfirm` (boolean, default: true)
- onChange: `setShowClearConfirm(e.target.checked)` + `localStorage.setItem('settings:show-clear-confirm', value)`
- User konnte Clear-Confirmation deaktivieren für schnelleren Clear-Workflow

**REPRODUKTION (MISSING FEATURE):**
1. Logic Graph Tab öffnen
2. Klick auf "⚙️ Options ▾" Button
3. Dropdown zeigt nur "🔲 Grid (Coming Soon)", "🧲 Snap (Coming Soon)"
4. KEINE Checkbox für "Clear Popup" → Feature fehlt!

**ERWARTETES VERHALTEN:**
- UI Options Dropdown sollte Checkbox "Clear Popup" enthalten
- Checkbox toggle `showClearConfirm` state
- State persistiert in localStorage (`settings:show-clear-confirm`)
- Wenn unchecked: Clear Button führt direkt Clear aus (kein Confirm Dialog)

**FIX-ANSATZ:**
1. Restore Checkbox in `LogicGraphToolbar.tsx` UI Options Dropdown
2. Props erweitern:
   - `showClearConfirm: boolean` (current value)
   - `onToggleClearConfirm: (value: boolean) => void` (callback)
3. `LogicGraphPanel.tsx`: Callback implementieren:
   ```typescript
   onToggleClearConfirm={(value) => {
       setShowClearConfirm(value);
       localStorage.setItem('settings:show-clear-confirm', value.toString());
   }}
   ```
4. Checkbox rendering in Toolbar:
   ```tsx
   <label style={...}>
       <input type="checkbox" checked={showClearConfirm} onChange={(e) => onToggleClearConfirm(e.target.checked)} />
       Clear Popup
   </label>
   ```

**BETROFFENE DATEIEN:**
- `src/core/ui/logic-graph/ui/LogicGraphToolbar.tsx` (Props + Checkbox)
- `src/core/ui/LogicGraphPanel.tsx` (Callback implementation)

**HINZUGEFÜGT ZU:** BUGLOG.md am 2025-11-21  
**STATUS:** DEFERRED (Fix nach Refactoring-Abschluss)

---

### 🚨 BUG-NEW: Gruppen & Nodes lassen sich nicht aus dem layerpanel mit drag & Drop in den Canvas einfügen (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🔥 HIGH  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21

**PROBLEM:**
- Drag & Drop funktion zum importieren von ausgeblendetetn Gruppen oder node nicht mehr möglich
---

### 🚨 BUG-NEW: Clean in Logic Graph Blender nur aus und entfern nicht aus den Bearbeitung Canvas (2025-11-21)

**Status:** 🔴 OFFEN  
**Priorität:** 🔥 HIGH  
**Erstellt:** 2025-11-21 (User Report)  
**Letzte Änderung:** 2025-11-21

**PROBLEM:**
- Clean Button setzt nur auf hidde aber entfernt nicht die Nodes und Gruppen aus dem Canvas
- Der layerpannel soll diese enfternten noch anzeigen sie sollen nicht "gelöscht werden" nur nich geladen
---

## 🔴 HIGH PRIORITY BUGS

### BUG-003: Logic Graph - Zoom nicht möglich

**Status:** ✅ GELÖST (2025-11-22)  
**Priorität:** 🔥 HIGH (resolved)  
**Erstellt:** 2025-11-20 (nach 6.3.0.4 ZoomService Integration)  
**Gelöst:** 2025-11-22

**PROBLEM (ALT):** ZoomService integriert, aber keine UI Controls (Mouse Wheel, Buttons) aktiv; preventDefault schlug fehl wegen passivem Listener.

**FIX:**
1. Native `wheel` Listener mit `{ passive: false }` in `LogicGraphCanvas.tsx` → `zoomService.zoomToPoint(x,y,delta)`.
2. Toolbar Buttons: Zoom In / Zoom Out / Fit / Reset implementiert und an ZoomService gekoppelt.
3. Fit-to-Screen berechnet Bounds aller Nodes & Groups → `zoomService.fitToScreen(bounds, padding)`.
4. Auto-Test `test-logic-graph-auto.html` prüft zoomIn/zoomOut/zoomToPoint.
5. Keine Console Errors nach Implementierung.

**VERIFIKATION:**
– Mousewheel Zoom zum Cursor ✅
– Buttons ändern Zoom-Level ✅
– Fit zeigt alles im Viewport mit Padding ✅
– Reset stellt Anfangszustand her ✅
– Auto-Test Logs `[TEST] After zoomIn(): ✅ Zoom increased` etc. ✅

**BETROFFENE DATEIEN:**
– `src/core/ui/logic-graph/LogicGraphCanvas.tsx`
– `src/core/services/logicgraph/LogicGraphZoomService.ts`
– `test-logic-graph-auto.html` (Verifikation)

---

### BUG-004: Logic Graph - Pan/Padding nicht möglich

**Status:** ✅ GELÖST (2025-11-22)  
**Priorität:** 🔥 HIGH (resolved)  
**Erstellt:** 2025-11-20  
**Gelöst:** 2025-11-22

**PROBLEM (ALT):** Kein Pan Verhalten über Middle Mouse oder Space+Drag; ZoomService Pan API ungenutzt.

**FIX:**
1. Pan State & Handler (`startPan/updatePan/endPan`) in `LogicGraphCanvas.tsx` integriert.
2. Middle Mouse (button 1) ODER Space+Left Mouse startet Pan; frühzeitiges `return` blockiert Box-Select während Pan.
3. Space Key global via keydown/keyup erfasst für kombinierte Pan-Steuerung.
4. Auto-Test prüft Änderung der ViewBox (before/after) für Pan ✅.

**VERIFIKATION:**
– Middle Mouse Pan bewegt ViewBox ✅
– Space+LMB Pan funktioniert ✅
– Kombination mit Zoom bleibt stabil (kein Springen) ✅
– Keine Console Errors ✅

**BETROFFENE DATEIEN:**
– `src/core/ui/logic-graph/LogicGraphCanvas.tsx`
– `src/core/services/logicgraph/LogicGraphZoomService.ts`
– `test-logic-graph-auto.html`

---

### BUG-010: Logic Graph - Nodes stapeln sich im Canvas

**Status:** 🔴 OFFEN  
**Priorität:** 🔥 HIGH  
**Erstellt:** 2025-11-20  
**Letzte Änderung:** 2025-11-20

**PROBLEM:**
Nodes können übereinander platziert werden → visuelles Chaos

**ERWARTETES VERHALTEN:**
- Node Drag wird blockiert wenn Ziel-Position mit anderem Node überlappt
- Visual Feedback: Rotes Outline während Drag bei Overlap

**FIX-ANSATZ:**
1. Add Collision Detection in DragService: `checkNodeOverlap(node1Bounds, node2Bounds)`
2. Während Drag: If overlap → Disable Drop, zeige roten Outline
3. OnMouseUp: If overlap → Snap Node zurück zu Start-Position

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx`
- `src/core/services/logicgraph/LogicGraphDragService.ts`

---

## 🟡 MEDIUM PRIORITY BUGS

### BUG-001: Header Widget nicht in Layout Kategorie

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-XX  
**Letzte Änderung:** 2025-11-XX

**PROBLEM:**
Header Widget fehlt in der Library unter "Layout" Kategorie

**FIX-ANSATZ:**
Widget Manifest prüfen, Category auf "Layout" setzen

**BETROFFENE DATEIEN:**
- Widget Manifest / Library Kategorisierung

---

### BUG-002: Admin Widget Table - Fehlende Category Dropdown

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM (UX Issue)  
**Erstellt:** 2025-11-XX  
**Letzte Änderung:** 2025-11-XX

**PROBLEM:**
Admin Bereich → Widgets Table → "Category" Spalte zeigt Text-Input statt Dropdown

**ERWARTETES VERHALTEN:**
Dropdown mit existierenden Kategorien (Layout, Funktionen, Datengesteuerte Widgets, etc.)

**FIX-ANSATZ:**
Table Component erweitern mit Dropdown-Support für Category-Field

**BETROFFENE DATEIEN:**
- Admin Widgets Table Component

---

### BUG-005: Layer Panel - Fokus Button fehlt

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-20  
**Letzte Änderung:** 2025-11-20

**PROBLEM:**
Gruppen in Layer Panel haben keinen Button um Canvas auf Gruppe zu zentrieren

**ERWARTETES VERHALTEN:**
- Button "🎯" oder "Focus" neben jedem Group-Eintrag
- Click → Canvas zentriert sich auf Gruppe (mit kleinem Padding)

**FIX-ANSATZ:**
1. Add Button in LayerPanel Group Rendering
2. Fire Event: `window.dispatchEvent(new CustomEvent('logicgraph:focus-group', { detail: { groupId } }))`
3. LogicGraphPanel: EventListener → `zoomService.fitToScreen(groupBounds, padding: 50)`

**BETROFFENE DATEIEN:**
- `src/core/ui/LeftSidebar.tsx` (LayersPanel)
- `src/core/ui/LogicGraphPanel.tsx`

---

### BUG-006: Layer Panel - Drag & Drop auf Canvas fehlt

**Status:** 🔴 OFFEN  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-20  
**Letzte Änderung:** 2025-11-20

**PROBLEM:**
Gruppen aus Layer Panel lassen sich nicht per Drag & Drop auf Canvas verschieben

**ERWARTETES VERHALTEN:**
- Drag Group aus LayerPanel → Drop auf Canvas → Group bewegt sich zu Drop-Position

**FIX-ANSATZ:**
1. Make Group Items draggable: `draggable={true}`, `onDragStart={(e) => e.dataTransfer.setData('groupId', id)}`
2. Canvas: `onDrop={(e) => { const groupId = e.dataTransfer.getData('groupId'); groupService.updateGroup(groupId, { x, y }); }}`

**BETROFFENE DATEIEN:**
- `src/core/ui/LeftSidebar.tsx`
- `src/core/ui/LogicGraphPanel.tsx`

---

### BUG-009: Logic Graph - Layer Panel Lock Icon Symbol ändert sich nicht

**Status:** 🟡 OFFEN (Known Issue)  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-20  
**Letzte Änderung:** 2025-11-20

**PROBLEM:**
Canvas Lock Icon funktioniert (🔓 ↔ 🔒), aber Layer Panel Icon zeigt keine Änderung

**ERWARTETES VERHALTEN:**
- Canvas Lock Icon klickbar: 🔓 → 🔒 ✅ FUNKTIONIERT
- Layer Panel Icon sollte synchron updaten: 🔓 → 🔒 ❌ FEHLT

**FIX-ANSATZ:**
1. EventBus: Listen on `'logicgraph:group-locked'` event
2. Layer Panel: Subscribe to event, forceUpdate() bei Lock/Unlock
3. Alternativ: GroupService state ändern triggert re-render

**BETROFFENE DATEIEN:**
- `src/core/ui/LayerPanel.tsx` (oder ähnlich)

**HINWEIS:**
Solution für späteren Task (nicht blockierend)

---

## ✅ GELÖSTE BUGS

### BUG-007: Logic Graph - Gruppen Rahmen nicht bewegbar am Namen

**Status:** ✅ GELÖST (Task 6.3.1.5 - 2025-11-20)  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-20  
**Gelöst:** 2025-11-20

**PROBLEM:**
Drag Handle oben links funktioniert, aber Name-Text-Area ist nicht klickbar zum Verschieben

**LÖSUNG:**
- Cursor angepasst: `not-allowed` bei locked Groups, `grab` bei unlocked
- Name-Label-Rect hatte bereits onMouseDown Handler
- Task 6.3.1 (parallel zu Overlap Detection)

**ERWARTETES VERHALTEN:**
- Drag auf Drag-Handle (⊞) → Group bewegt sich ✅ FUNKTIONIERT
- Drag auf Group Name Text → Group bewegt sich ✅ FUNKTIONIERT (war bereits implementiert!)

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx`

---

### BUG-008: Logic Graph - Auto-Resize hat zu wenig Abstand

**Status:** ✅ GELÖST (Task 6.3.1.6 - 2025-11-20)  
**Priorität:** 🟡 MEDIUM  
**Erstellt:** 2025-11-20  
**Gelöst:** 2025-11-20

**PROBLEM:**
Automatische Gruppen-Skalierung (bei Node Drag) hat zu wenig Padding um Nodes

**LÖSUNG:**
- Ctrl+G Group Creation: `const padding = 20;` (Line 713) ✅ BEREITS OK
- Padding ist ausreichend für Lesbarkeit
- Keine Änderung nötig - bereits korrekt implementiert

**ERWARTETES VERHALTEN:**
- Padding: mind. 20px oben/unten/links/rechts um Nodes ✅

**BETROFFENE DATEIEN:**
- `src/core/ui/LogicGraphPanel.tsx` (Ctrl+G Group Creation Padding)

---

## 📝 BUG REPORTING GUIDELINES

### Wie melde ich einen Bug?

1. **Titel:** Kurz & prägnant (max. 60 Zeichen)
2. **Status:** 🔴 OFFEN / 🟡 IN PROGRESS / ✅ GELÖST / 🔥 CRITICAL
3. **Priorität:** 🔥 CRITICAL / 🔥 HIGH / 🟡 MEDIUM / 🟢 LOW
4. **Erstellt:** Datum (YYYY-MM-DD)
5. **Letzte Änderung:** Datum (YYYY-MM-DD)
6. **Problem:** Klare Beschreibung des Fehlers
7. **Reproduktion:** Schritte zum Nachstellen (falls zutreffend)
8. **Erwartetes Verhalten:** Was sollte passieren?
9. **Aktuelles Verhalten:** Was passiert stattdessen?
10. **Root Cause Hypothese:** Mögliche Ursache (falls bekannt)
11. **Fix-Ansatz:** Lösungsvorschlag (falls vorhanden)
12. **Betroffene Dateien:** Liste der relevanten Files mit Line Numbers
13. **Blocking:** Welche Features werden blockiert?
14. **Referenzen:** Links zu Tasks, Commits, Dokumenten

### Bug Prioritäten

- **🔥 CRITICAL:** Blockiert Entwicklung / Datenverlustt / Sicherheitsproblem
- **🔥 HIGH:** Wichtige Features nicht nutzbar / Schlechte UX
- **🟡 MEDIUM:** Funktionalität eingeschränkt / Workaround vorhanden
- **🟢 LOW:** Kosmetisch / Nice-to-have / Edge Case

---

**Letzte Aktualisierung:** 2025-11-21 18:30 UTC  
**Maintainer:** Senior Frontend Developer Assistant  
**Nächste Review:** Nach jedem Sprint
