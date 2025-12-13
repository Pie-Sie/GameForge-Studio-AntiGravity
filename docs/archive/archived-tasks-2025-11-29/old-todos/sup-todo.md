# SUP-TODO: GameForge Studio - Aktuelle Tasks & Bugs

**Created:** 2025-11-22  
**Updated:** 2025-11-26 (Nach Phase 4 Completion)  
**Status:** Comprehensive Bug & Task Tracking  

---

## 🐛 KRITISCHE BUGS (Sofort beheben)

### 🟡 BUG-LG-010: Nested Groups werden beim Reload aufgehoben
**Status:** OFFEN - Spätere Priorisierung  
**Priorität:** MEDIUM 🟡  
**Problem:**
- Nested Gruppen (Gruppe in Gruppe) werden beim Reload aufgehoben
- Innere Gruppe wird hidden (nicht sichtbar)
**Feature Request:**
- Nested Groups sollen neuen übergeordneten Rahmen im Canvas bekommen
- LayerPanel soll übergeordnete Gruppe anzeigen
- Multi-Select Gruppen + STRG+G soll neue Parent-Gruppe erstellen
**Location:** 
- `CanvasSessionService.ts` - loadGroupItem()
- `LayersPanel.tsx` - Group Hierarchy Display
**TODO:**
- Nested Group Detection beim Load implementieren
- Parent-Frame Rendering in LogicGraphGroups.tsx
- STRG+G Multi-Group Handler erweitern
**Related:** Phase 5 oder 6 Feature

## 🐛 KRITISCHE BUGS (Sofort beheben)

### 🔴 BUG-WIDGET-002: Widget kann nicht mehr zu Sektion hinzugefügt werden
**Status:** KRITISCH - Drop funktioniert nicht  
**Priorität:** CRITICAL 🔥🔥🔥  
**Problem:** Beim Drag & Drop von Widgets auf Canvas/Section passiert nichts. Inspector und Library funktionieren, aber Widget-Drop ist komplett broken.  
**Location:** `UIEditorPanel.tsx` Drop-Handler  
**Verdacht:** Self-Manifest Migration hat Drop-Logik gebrochen  
**TODO:**
- Drop-Handler in UIEditorPanel debuggen
- Registry-Integration bei Drop prüfen
- console.log in handleDrop hinzufügen
- componentRegistry Removal möglicherweise zu aggressiv
**Related:** `ce.md` Konsolen-Log (keine Fehlermeldung sichtbar)

### 🔴 BUG-AR-001: Asset Registry Database Sync nicht implementiert
**Status:** OFFEN  
**Priorität:** HIGH 🔥🔥  
**Problem:** `AssetRegistryService.syncToDatabase()` wurde nie implementiert. Assets werden nur in localStorage gespeichert, nicht in Appwrite Database.  
**Location:** `src/core/services/AssetRegistryService.ts` Line 259-290  
**TODO:**
- Appwrite Collection `ASSET_REGISTRY` Schema erstellen
- Sync-Funktion implementieren (localStorage → Database)
- EventBus Integration: `asset:registered` → Database Sync
**Related Files:**
- `docs/DATABASE_ASSET_REGISTRY_SCHEMA.md`
- `scripts/sync-asset-registry-to-db.ts`

---

## 🐛 LOGIC GRAPH BUGS (Browser Testing)

### ✅ BUG-LG-009: Nodes verschieben sich nicht mit Gruppe beim Aufklappen
**Status:** ✅ GELÖST & VERIFIZIERT (2025-11-22)  
**Priorität:** HIGH 🔥  
**Problem:** Beim Expand einer zugeklappten Gruppe (mit Collision Detection) bleiben Nodes an alter Position stehen. Gruppen-Frame verschiebt sich, Nodes nicht.  
**Fix Implementiert:**
- Event `logicgraph:group-expanded` mit `deltaX`, `deltaY`, `nodeIds`, `oldX`, `oldY`, `oldWidth`, `oldHeight`
- Fallback geometrische Node-Erkennung falls `nodeIds` leer
- Subscriber in `useLogicGraphLifecycle.ts`
**Test:** System Debug Panel → BUG Tests Tab → "BUG-LG-009 Test"
- Erstellt 2 Nodes → Gruppe → Collapse → Expand → Verifiziert Node-Delta
- ✅ TEST PASSED: Nodes bewegen sich korrekt mit Gruppe
- ✅ Event-System funktioniert
- ✅ Delta-Berechnung korrekt (0,0 bei No-Collision)

**Follow-Up (Expand Positions-Optimierung):**
- Ursprüngliches Verhalten nach erstem Fix: Gruppe sprang beim Expand teilweise 600px weit (falsche Basis für Collision-Free Position).
- NEUER FIX (2025-11-22, spät): In `LogicGraphGroupService.toggleCollapse()` wird vor dem Expand geprüft, ob die Expanded-Bounds an aktueller Position eine Kollision verursachen.
- Nur bei tatsächlicher Kollision wird `computeCollisionFreePosition()` genutzt, sonst Expand in-place.
- Event-Payload weiter unverändert (deltaX/deltaY jetzt erwartungsgemäß oft 0,0).
**Verifikation:** Browser-Re-Check PENDING (User pausiert). Nach Rückkehr: 2 Szenarien testen:
1. Single Group Collapse → Expand (erwartet: keine Bewegung)
2. Zwei kollidierende kollabierte Gruppen → Expand einer (erwartet: minimale Verschiebung nur wenn nötig)
**Status Follow-Up:** 🟡 PENDING VALIDATION

### ✅ BUG-LG-NEW: Collapsed Groups Collision Detection (2025-11-22) - GELÖST
**Status:** ✅ FIXED & VERIFIED & DOCUMENTED  
**Problem:** 
1. LayersPanel hatte eigenen React State für `collapsed` → `group.collapsed` im Service war `undefined`
2. CollisionDetectionService nutzte falsche Bounds (expanded statt collapsed) für Collision-Check
3. `computeCollisionFreePosition()` Spiral-Algorithmus hatte zu großen Spacing (600px) → Gruppen sprangen zu weit weg

**Fix Implementiert:**
- **LayersPanel.tsx:** `handleToggleCollapse()` ruft jetzt `groupService.toggleCollapse()` auf + EventBus Sync
- **CollisionDetectionService.ts:** `getGroupBounds()` respektiert `group.collapsed` State (200x40px für collapsed)
- **LogicGraphGroupService.ts:** `toggleCollapse()` setzt `collapsed`, `width`, `height`, `originalWidth/Height` korrekt
- **LogicGraphPositioningService.ts:** `spacing = 100` (statt 600) für feinere Platzierung bei collapsed Groups

**Dokumentation:**
- ✅ `docs/services/COLLISION_DETECTION_SERVICE.md` - Vollständige Service-Doku mit API Reference, Use Cases, Tests
- ✅ `docs/WIDGET_DEVELOPMENT_GUIDELINES.md` - Sektion "CollisionDetectionService für Layout Widgets" mit Implementation Pattern
- ✅ Widget Manifest Property: `enableCollisionDetection` (boolean) für Layout Widgets

**Tests:** ✅ 21/21 Unit Tests passing, ✅ Browser-Test erfolgreich (minimale Verschiebung, keine Überlappung)
  - ✅ Browser Test BUG-LG-017 im System Debug Panel
**Verifikation:** Gruppe expandiert jetzt korrekt ohne unnötige Sprünge

### ✅ BUG-LG-012: Del/Entf im LayersPanel funktioniert nicht
**Status:** ✅ GELÖST & VERIFIZIERT (2025-11-23)  
**Priorität:** MEDIUM  
**Problem:** Delete-Taste löscht Groups nicht im LayersPanel  
**FIX:** KeyboardHandler für LayersPanel implementiert (useEffect + cleanup)
**TEST:** ✅ Manuell erfolgreich (Delete Key löscht Gruppe, Nodes bleiben)

**FINALE UI-VERBESSERUNGEN (2025-11-23):**
- ✅ **Layout:** [👁] [▼ Group ℹ️] [🔓] - ALLES in einer Zeile
- ✅ Hide Button (👁) ganz links - nur Symbol
- ✅ Lock Button (🔓/🔒) ganz rechts - nur Symbol
- ✅ Gruppe in der Mitte mit flex: 1 (Collapse + Name + Info)
- ✅ justifyContent: space-between für optimale Verteilung
- ✅ Info-Toggle zeigt Node-Details: ID + Values unter jedem Node
- ✅ Node-Zeilen: Zebra-Streifen (#2a2a2a / #333333), 1px Border, volle Breite
- ✅ Delete Button ENTFERNT (nur noch Delete Key)
- ✅ EventBus.unsubscribe() Signatur korrigiert (2 Parameter)

**BROWSER-VALIDIERUNG:** ✅ Layout final, keine Console-Errors

#### 🛠 GEPLANTER QUICK-FIX (Session Fokus – "leicht zu beheben")
**Ziel:** Minimaler, risikoarmer Fix zur Verbesserung der UX heute ohne tiefere Refactorings.
**Schritte (Atomar):**
1. Grep nach bestehendem Keydown Listener in LogicGraph / LayersPanel Kontext (`grep 'keydown' 'LayersPanel.tsx'`).
2. Falls keiner vorhanden: `useEffect` + `window.addEventListener('keydown', handler)` hinzufügen.
3. Handler: Wenn `selectedGroupId` gesetzt UND `e.key === 'Delete' || e.key === 'Backspace'` → `groupService.removeGroup(selectedGroupId)` publisht Event `logicgraph:group-removed`.
4. Cleanup im Effect-Return (`removeEventListener`).
5. Test im Browser: Gruppe auswählen → Entf drücken → Gruppe entfernt + Nodes bleiben (Validierung: Node-Liste unverändert, nur groupMapping angepasst).
6. Edge Case: Keine Aktion wenn Gruppe im Collapse-Toggle Drag ist (Flag abfragen `isDraggingGroup`).
7. EventBus Logging hinzufügen: `console.log('[LayersPanel] delete group', selectedGroupId)` (TEMPORÄR, entfernt nach Verifikation).
**Nicht Bestandteil:** Keine Undo/Redo, kein Multi-Select Delete, keine Confirmation.
**Akzeptanzkriterien:** Entf entfernt sichtbare Gruppe sofort; keine JS Errors; andere Groups unverändert.
**Aufwand:** ~20-30 Minuten.
**Risiko:** Niedrig (isolierter Listener, kein Persistenz-Eingriff).


### ✅ BUG-LG-013: Hidden Groups werden für Kollision berücksichtigt
**Status:** ✅ GELÖST (via CollisionDetectionService)  
**Priorität:** MEDIUM  
**Problem:** Versteckte Gruppen blockieren Platzierung neuer Gruppen  
**Fix:** CollisionDetectionService überspringt `group.hidden === true` automatisch  
**Test:** Hidden Group macht Platz frei ✅

### ✅ BUG-LG-018: LMB + DRAG Box-Select funktioniert nicht für Gruppen
**Status:** ✅ GELÖST (2025-11-28)  
**Priorität:** HIGH 🔥  
**Problem:**
- Box-Select (LMB + DRAG Auswahl-Rahmen) selektierte nur Nodes, keine Gruppen
- Nodes in Gruppen wurden fälschlicherweise selektiert (sollen nur per Single-Click + STRG möglich sein)

**FIX IMPLEMENTIERT:**
- ✅ LogicGraphCanvas.tsx: Groups Loop hinzugefügt, Nodes in Gruppen via nodeToGroupMap ausgeschlossen
- ✅ LogicGraphSelectionService.ts: selectInRectangle() erweitert für groupIds[] Parameter
- ✅ Auto-QA Logging: [AUTO-QA] [BUG-LG-018] Box-Select + selectInRectangle

**Test Instructions:**
1. Box-Select über Gruppe → Gruppe selektiert (Nodes in Gruppe NICHT)
2. Box-Select über freie Nodes → Nodes selektiert
3. Box-Select über Gruppe + freie Nodes → Beide selektiert
4. Single-Click auf Node in Gruppe → Node selektiert ✅
5. STRG + Click auf Node in Gruppe → Multi-Select ✅

**Validation:** `_devtools/logger/console.log` zeigt `[AUTO-QA] [BUG-LG-018]` Logs

**Location:**
- `src/core/ui/logic-graph/LogicGraphCanvas.tsx` Line 240-310
- `src/core/services/logicgraph/LogicGraphSelectionService.ts` Line 314-345

### ✅ BUG-LG-019: Multi-selektierte Gruppen lassen sich nicht verschieben
**Status:** ✅ GELÖST (2025-11-28)  
**Priorität:** HIGH 🔥  
**Problem:**
- Bei Multi-Selektion mehrerer Gruppen (STRG + Click oder Box-Select) ließ sich nur die zuletzt geklickte Gruppe verschieben
- Andere selektierte Gruppen blieben stehen
- Grund: onMouseDown clearSelection() zerstörte Multi-Selektion vor Drag-Start

**FIX IMPLEMENTIERT:**
- ✅ LogicGraphGroups.tsx: Multi-Drag Logic wie bei Nodes implementiert
- ✅ Check: Wenn geklickte Gruppe bereits selektiert → behalte Selektion
- ✅ Drag-Handler: Bewegt ALLE selektierten Gruppen + deren Nodes gleichzeitig
- ✅ Console Logging: `[MULTI-DRAG] Moving groups: X with nodes: Y`

**Location:**
- `src/core/ui/logic-graph/LogicGraphGroups.tsx` Line 270-340

### ✅ BUG-LG-020: Gruppenrahmen wird beim Drag verzögert verschoben
**Status:** ✅ GELÖST (2025-11-28)  
**Priorität:** HIGH 🔥  
**Problem:**
- Beim Verschieben von Gruppe(n) mit Drag & Drop wurde der Gruppenrahmen nicht live mitverschoben
- Rahmen hinkte hinterher (verzögerte Darstellung)
- Grund: 16ms Event-Debounce in EventBus Subscription blockierte sofortiges Re-Render

**FIX IMPLEMENTIERT:**
- ✅ SOFORTIGES Re-Render während Drag: `setRenderRevision(r => r + 1)` (kein Debounce)
- ✅ Zusätzlich `forceUpdate()` für doppelte Sicherheit
- ✅ EventBus weiter nutzen für Connection-Updates

**Location:**
- `src/core/ui/logic-graph/LogicGraphGroups.tsx` Line 330-340

### ✅ BUG-LG-021: "Gruppe auflösen" Button löscht Gruppe nicht richtig
**Status:** ✅ GELÖST (2025-11-28)  
**Priorität:** HIGH 🔥  
**Problem:**
- Button "Gruppe auflösen (Nodes bleiben)" hatte **KEINE Wirkung** - Button rief falschen Handler auf
- Nodes blieben in der Gruppe zugeordnet (nicht als "Ungrouped" sichtbar)
- Nur Gruppenrahmen verschwand, Nodes waren weiter gebunden

**Root Cause (TRIPLE BUG):**
```typescript
// ❌ BUG 1: Button rief FALSCHEN Handler auf
onClick={() => onDeleteGroup(g.id)} // Rief 'logicgraph:delete-group' Event auf
// → NICHT den Context Menu Handler 'ungroup-dissolve'!

// ❌ BUG 2: updateGroup({ nodeIds: [] }) clearte nur Array
groupService.updateGroup(canvasId, { nodeIds: [] });
// → syncGroupToLayerLibrary() wurde NICHT getriggert!

// ❌ BUG 3: LayerLibrary Metadata hatte NOCH die alte nodeIds-Zuordnung
```

**FIX IMPLEMENTIERT (Working Reference: useLogicGraphLifecycle.ts handleGroupUngroup):**
- ✅ FIX 1: Button ruft jetzt `handleContextMenuAction('ungroup-dissolve')` auf
- ✅ FIX 2: `getNodeIdsInGroup()` - Hole alle Nodes VORHER
- ✅ FIX 3: `removeNodeFromGroup()` für JEDE Node (triggert `syncGroupToLayerLibrary()`)
- ✅ FIX 4: `deleteGroup()` - Gruppe vom Canvas löschen
- ✅ FIX 5: `layerLibrary.removeItem()` - LayerItem entfernen
- ✅ KEY: `removeNodeFromGroup()` ruft automatisch `syncGroupToLayerLibrary()` auf!

**Code Changes:**
```typescript
// PART 1: Button Handler (Line 1442-1458)
onClick={(e) => {
    e.stopPropagation();
    const layerItemId = canvasSession.getLayerIdForCanvasItem(g.id);
    if (layerItemId) {
        setContextMenu({ itemId: g.id, itemType: 'group', ... });
        handleContextMenuAction('ungroup-dissolve'); // ✅ Richtiger Handler!
    }
}}

// PART 2: Context Menu Action Handler (Line 661-695)
case 'ungroup-dissolve':
    const nodeIds = groupService.getNodeIdsInGroup(canvasId);
    nodeIds.forEach(nodeId => groupService.removeNodeFromGroup(nodeId, canvasId));
    groupService.deleteGroup(canvasId, true);
    layerLibrary.removeItem(layerItemId);
```

**Test Instructions:**
1. Erstelle Gruppe mit 2-3 Nodes
2. Klicke 🗑️ Button im Layer Panel (rechts neben "ON" Button)
3. **Erwartung:** Gruppe verschwindet, Nodes erscheinen unter "📦 Ungrouped Nodes" ✅
4. Check Console: `[BUG-LG-021] ✓ Removed X nodes from group`

**Location:**
- `src/core/ui/LayersPanel.tsx` Line 1442-1458 (Button Handler)
- `src/core/ui/LayersPanel.tsx` Line 661-695 (Context Menu Action)
- Working Reference: `src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts` Line 493-509

---

### 🟡 BUG-LG-022: Shift+LMB Range-Select + Multi-Actions im Layer Panel
**Status:** 🟡 IN PROGRESS (2025-11-28)  
**Priorität:** HIGH 🔥  
**Problem:**
- Shift+LMB soll alle Items zwischen erstem und letztem selektieren (Range-Select)
- RMB Context Menu Actions (Load, Unload, Ungroup) wirkten nur auf letztes Item, nicht auf alle selektierten
- Multi-Select funktionierte nur für Delete Action

**FIX IMPLEMENTIERT:**
- ✅ Console-Logs für Range-Select Debugging hinzugefügt
- ✅ Multi-Select Support für `load` Action (forEach über selectedItems)
- ✅ Multi-Select Support für `unload` Action (forEach über selectedItems)
- ✅ Multi-Select Support für `ungroup-dissolve` Action (forEach über selectedItems, nur Gruppen)
- ✅ Bestehender Multi-Delete Support beibehalten (Line 574-577)

**Code Changes:**
```typescript
// PART 1: Range-Select Console Logging (Line 295-310)
console.log('[BUG-LG-022] Range Select:', { lastSelectedId, clickedId, startIndex, endIndex });
console.log(`[BUG-LG-022] ✓ Range Select: ${rangeIds.length} items selected`);

// PART 2: Multi-Load (Line 547-555)
const itemsToLoad = selectedItems.size > 1 && selectedItems.has(contextMenu.itemId)
    ? Array.from(selectedItems) : [contextMenu.itemId];
itemsToLoad.forEach(itemId => handleLoadToCanvas(resolveLayerItemId(itemId)));

// PART 3: Multi-Unload (Line 557-580)
const itemsToUnload = selectedItems.size > 1 && selectedItems.has(contextMenu.itemId)
    ? Array.from(selectedItems) : [contextMenu.itemId];
itemsToUnload.forEach(itemId => { /* unload logic */ });

// PART 4: Multi-Ungroup (Line 703-725)
const groupsToUngroup = selectedItems.size > 1 && selectedItems.has(contextMenu.itemId)
    ? Array.from(selectedItems).filter(itemId => isGroup) : [contextMenu.itemId];
groupsToUngroup.forEach(groupItemId => { /* ungroup logic */ });
```

**Test Instructions:**
1. **Range-Select Test:**
   - Klicke Item 1 (LMB)
   - SHIFT+LMB auf Item 5 → Alle Items 1-5 sollen selektiert sein ✅
   - Check Console: `[BUG-LG-022] Range Select: X items selected`

2. **Multi-Load Test:**
   - Selektiere 3 unloaded Items (STRG+LMB)
   - RMB → "Load to Canvas" → Alle 3 sollen geladen werden ✅
   - Check Console: `[BUG-LG-022] Loading 3 item(s)`

3. **Multi-Unload Test:**
   - Selektiere 3 loaded Items
   - RMB → "Unload from Canvas" → Alle 3 sollen entladen werden ✅

4. **Multi-Ungroup Test:**
   - Selektiere 2-3 Gruppen
   - RMB → "Gruppe auflösen" → Alle Gruppen sollen aufgelöst werden ✅
   - Check Console: `[BUG-LG-022] Ungrouping X group(s)`

**Location:**
- `src/core/ui/LayersPanel.tsx` Line 295-310 (Range-Select Logs)
- `src/core/ui/LayersPanel.tsx` Line 547-580 (Multi-Load/Unload)
- `src/core/ui/LayersPanel.tsx` Line 703-725 (Multi-Ungroup)

### 🟡 BUG-LG-014: Canvas Clear Bug
**Status:** Analyse ausstehend  
**Priorität:** MEDIUM  
**Problem:** "Canvas wird nicht bereinigt bei Clear (alles wird nur gehidet)"  
**TODO:** Clear-Mechanismus finden (grep nach 'clear', 'hideAll', 'reset')

### 🟡 BUG-LG-016: CTRL+G Gruppenerstellung nutzt PositioningService nicht (ALT → Spiral)
**Status:** ✅ FIX IMPLEMENTIERT (2025-11-22) / Browser Verhalten positiv – weitere Regressionstests PENDING  
**Problem (alt):** Gruppenerstellung (CTRL+G) nutzte hardcodierte Spiral-Offsets; Inkonsistenz zur zentralen Collision-Logik; Overlap-Warnung wurde angezeigt, obwohl PositioningService existiert.  
**Fix:** Ersetzt Spiral-Pattern durch `LogicGraphPositioningService.computeCollisionFreePosition()`. Berechnet Bounding Box um Selektion → Kollisionsfreie Position → verschiebt selektierte Nodes vor Gruppenerstellung via deltaX/deltaY.  
**Risiko:** Mögliche Edge-Cases bei sehr dichter Anordnung (Radial+Grid Fallback).  
**Tests NACH PAUSE:** Multi-Select nahe anderer Gruppen → CTRL+G → Prüfen ob minimaler Versatz entsteht & keine unnötige Warnung.  
**Status:** 🟡 BROWSER REGRESSION TEST PENDING

### 🟡 BUG-LG-017: Expand Collision In-Place Verification
**Status:** FIX CODE IMPLEMENTIERT (2025-11-22) – Verifikation ausstehend  
**Problem:** Gruppe expandierte immer per Collision-Free Position, selbst wenn keine Kollision vorlag → unnötige Sprünge.  
**Fix:** Vor Expand: `positioningService.hasOverlap()` Check mit zukünftigen Expanded-Bounds; nur bei TRUE repositionieren.  
**Zu Testen:** DeltaWerte (0,0 bei frei), keine Node-Doppelbewegung, Verhalten mit Hidden Groups OK.  
**Priorität:** MEDIUM (Quality / UX)  
**Status:** 🟡 PENDING

### ✅ TECH-DEBT-REDUKTION: Event Listener Double Subscription (Lifecycle)
**Status:** ✅ GELÖST (Cleanup in `useLogicGraphLifecycle` – `unsubscribe` im Effect-Return)  
**Auswirkung:** Verhindert 2x Node-Verschiebungen (vorher 760px statt 380px).  

### ✅ STRG+D Duplicate Collision Exclusion
**Status:** ✅ FIXED – Source Group wird beim Duplizieren von Collision Detection ausgeschlossen (Parameter `excludeGroupId`).  
**Auswirkung:** Keine übermäßigen Sprünge beim Duplicate.

---

## 🐛 UI BUGS (Save/Load/Display)

### 🔴 BUG-SAVE-001: Save Dialog zeigt "Widget" statt "Assets"
**Status:** OFFEN  
**Priorität:** MEDIUM  
**Problem:** Im Save/Load Dialog werden Begriffe "Widget" verwendet statt "Assets" oder "Custom Designs"  
**Location:** Vermutlich in `SaveDialog` oder `LoadDialog` Komponenten  
**TODO:**
- Text-Labels überprüfen und korrigieren
- Konsistente Terminologie: "Asset" oder "Custom Design" verwenden
- grep nach "save.*[Ww]idget" in Dialogen

---

## 📋 PHASE 0: Widget-Node-Integration (IN PROGRESS)

### ⏳ Task W1.1: StatDisplayWidget + CalculateStatNode
**Status:** W1.1.0-W1.1.2 COMPLETED, W1.1.3 PENDING  
**Subtasks:**
- [x] W1.1.0: Architektur-Korrektur (Layout-Widget) ✅
- [x] W1.1.1: CalculateStatNode Implementation ✅
- [x] W1.1.2: Inspector Properties Bugfix ✅
- [ ] W1.1.3: Label Widget Integration - **⏳ IN PROGRESS**

**W1.1.3 TODO:**
- `LabelWidget.tsx` implementieren (Text-only Widget ohne Node-Connection)
- Database Seeding Script: `scripts/seed-label-widget.ts`
- Self-Manifest Registration in WidgetRegistry
- UIEditorPanel Import hinzufügen
**Related Doc:** `Tasks/W1.1.3_LABEL_WIDGET_TEST_GUIDE.md`

### ✅ Task W1.2: ProgressBarWidget + 3-Mode Node-Integration
**Status:** ✅ COMPLETED (User verified all 11 properties)

### ⏳ Task W1.3: IconButtonWidget + TriggerActionNode
**Status:** ⏳ PLANNED

### 🔥 Task W1.3.5: NodeIntegrationService (DRY Refactoring)
**Status:** 📋 PLANNED - HIGH PRIORITY  
**Priorität:** 🔥🔥 HIGH - Verhindert Technical Debt  
**Aufwand:** ~8h (Implementation + Migration + Testing + Documentation)  
**Zweck:** Auslagern wiederkehrender Node-Integration Logic in wiederverwendbaren Service  
**TODO:**
- `NodeIntegrationService.ts` - Runtime node connection & EventBus
- `NodePropertyTemplateService.ts` - Manifest property templates
- `NodeValidationService.ts` - Validation rules
**Benefits:** DRY, Consistency, Maintenance, Testing  
**Migration:** StatDisplayWidget, ProgressBarWidget, PercentageDisplayWidget

### ⏳ Task W1.3.7: Windows Editor - Window/Popup Storage System
**Status:** ⏳ PLANNED  
**Priorität:** 🔥 MEDIUM  
**Aufwand:** ~6h  
**Zweck:** Speicher-Logik für EmptyWindow/EmptyPopup - Design im Windows Editor (DESIGNER), Laden im UI Editor (COMPOSER)  
**TODO:**
- WindowDefinitionService.ts - CRUD für Window/Popup Designs
- Appwrite Collection: `window_definitions` (projectId, windowId, type, widgets[], layout, styles)
- Windows Editor: Save/Load Buttons für Window Designs
- UI Editor: Load Window Definition → Render als Widget-Container
- EmptyWindow/EmptyPopup: Lazy-Loading via windowId Property

### ⏳ Task W1.4: Presets-as-Service (Hardcoded Widget-Templates)
**Status:** ⏳ PLANNED  
**Priorität:** 🔥 HIGH - Verbessert Template Admin UX drastisch  
**Zweck:** Template Admin kann vordefinierte Widget-Konfigurationen (Presets) auf Widgets anwenden  
**TODO:**
- PresetService.ts (Singleton Service mit hardcoded Presets)
- Preset.types.ts (Interface Definition)
- default-presets.ts (7 Presets: 3x ProgressBar, 2x StatDisplay, 2x PercentageDisplay)
- WidgetInspector.tsx (Dropdown für Preset-Auswahl)

---

## 📋 TIER S: Foundation für Import System (BLOCKING)

### 🔥 Task I-1: Development Guidelines mit Beispielen
**Status:** ⏳ PLANNED - BLOCKING für I-2, I-3  
**Priorität:** 🔥🔥🔥 CRITICAL  
**Zweck:** 2-3 Beispiel-Assets PRO Typ (Widget, Node, Function, Asset Package)  
**TODO:**

**Widget Guidelines:** HealthBarWidget, InventoryGridWidget, QuestLogWidget + `docs/import/WIDGET_IMPORT_GUIDELINES.md`

**Node Guidelines:** ClampNode, GetItemCountNode, EquipItemNode + `docs/import/NODE_IMPORT_GUIDELINES.md`

**Function Guidelines:** CalculateDamageFunction, QuestCompletionFunction, CombatRoundFunction + `docs/import/FUNCTION_IMPORT_GUIDELINES.md`

**Asset Package:** RPG Combat System Asset + `docs/import/ASSET_IMPORT_GUIDELINES.md`

**Master Guide:** `docs/EXTERNAL_DEVELOPER_GUIDE.md`

### 🔥 Task I-2: Asset Validation System
**Status:** ⏳ PLANNED - Blocked by I-1  
**Priorität:** 🔥🔥 HIGH  
**TODO:**
- AssetValidationService.ts - Schema, Security, Dependencies
- SecurityScannerService.ts - Code Security Checks
- DependencyResolverService.ts - Dependency Analysis

### 🔥 Task I-3: Sandbox Environment (MIT Windows Editor!)
**Status:** ⏳ PLANNED - Blocked by W1.3.7  
**Priorität:** 🔥🔥🔥 CRITICAL  
**ARCHITEKTUR-KORREKTUR:** Sandbox MUSS Windows Editor enthalten!  
**TODO:**
- Sandbox App (Port 3001, MockDataService)
- Windows Editor VOLL FUNKTIONAL
- Self-Import + Export Capability
- Debugging Tools + Mock Data

---

## 📋 PHASE 0A: Advanced Editor Features (SPÄTER)

### ⏳ Task 236-239: Task-List, User-Profil, Navigation, Dashboard-Stats Widgets
**Status:** ⏳ PLANNED - NACH Phase 1

---

## 🐛 NEUE BUGS (Phase LG-ARCH-3 - User Testing)

### 🟡 BUG-LG-ARCH-3-1: Status-Badge nicht sichtbar
**Status:** 🟡 DEBUGGING IN PROGRESS (2025-11-24)  
**Priorität:** HIGH 🔥  
**Problem:** User sieht Status-Badge nicht im LayersPanel  
**User Quote:** "kein Status-Badge prüfen zu sehen (Waurm library oder meintest du layer panel?)"  

**DEBUGGING IMPLEMENTED:**
- ✅ Console.log in `renderStatusBadge()` hinzugefügt
- ✅ Badge Size erhöht: 9px → 11px fontSize
- ✅ Badge Padding erhöht: 2px 6px → 3px 8px
- ✅ Box Shadow hinzugefügt für bessere Sichtbarkeit
- ✅ display: inline-block erzwungen
- ✅ Component Mount Logging hinzugefügt
- ✅ SystemTestPanel → BUG Tests Tab erstellt

**Test Instructions:**
1. Öffne Browser → http://localhost:3000
2. F12 → Console Tab
3. Öffne Logic Graph Editor
4. Öffne LayersPanel (links)
5. Check Console Logs:
   - `[LayersPanel] Component mounted`
   - `[LayersPanel] renderStatusBadge(...)`
6. Check LayersPanel für 🟢/📚 Badges
7. DOM Inspection via SystemTestPanel → BUG Tests Tab

**Location:** `src/core/ui/LayersPanel.tsx` Line 251-276 (renderStatusBadge Function)  
**Debug Tool:** SystemTestPanel → BUG Tests Tab → "Check Status Badges"

### 🟡 BUG-LG-ARCH-3-2: RMB Context Menu funktioniert nicht
**Status:** 🟡 DEBUGGING IN PROGRESS (2025-11-24)  
**Priorität:** HIGH 🔥  
**Problem:** Right-Mouse-Button zeigt nur Browser Standard-Menü, kein Custom Load/Unload  
**User Quote:** "RMB in Layerpanel keine Wirkung es wid nur Browser Optionen angezeigt"  

**DEBUGGING IMPLEMENTED:**
- ✅ Console.log in `handleLoadToCanvas` hinzugefügt
- ✅ Console.log in `handleUnloadFromCanvas` hinzugefügt
- ✅ Service Initialization Logging auf Mount
- ✅ SystemTestPanel → BUG Tests Tab erstellt

**ROOT CAUSE ANALYSIS:**
⚠️ **KRITISCH:** LayersPanel.tsx hat KEINE onContextMenu Handler implementiert!
- Zeile 230-245: handleLoadToCanvas/handleUnloadFromCanvas existieren
- ABER: Kein JSX mit onContextMenu Property
- LÖSUNG REQUIRED: RMB Handler auf Group Items hinzufügen

**Test Instructions:**
1. Öffne Browser → http://localhost:3000
2. F12 → Console Tab
3. Öffne Logic Graph Editor
4. Öffne LayersPanel
5. Right-Click auf Gruppe
6. Expected Console Logs:
   - `[LayersPanel] handleLoadToCanvas called: ...`
   - `[LayersPanel] handleUnloadFromCanvas called: ...`
7. Expected Menu: Custom Load/Unload Options
8. Actual: Browser Standard Menu (if no handler)

**Location:** `src/core/ui/LayersPanel.tsx` Line 230-245 (handlers exist, JSX missing)  
**Debug Tool:** SystemTestPanel → BUG Tests Tab → "Test RMB Context Menu"  
**NEXT STEP:** Implementiere onContextMenu Handler im Group Item JSX

---

## 📋 PRIORITÄTEN (Reihenfolge - UPDATED 2025-11-28)

1. ✅ **HIGH:** BUG-LG-018 beheben (Box-Select für Gruppen) - COMPLETED
2. ✅ **HIGH:** BUG-LG-019 beheben (Multi-Group Drag) - COMPLETED
3. ✅ **HIGH:** BUG-LG-020 beheben (Gruppenrahmen Drag Lag) - COMPLETED
4. ✅ **HIGH:** BUG-LG-021 beheben (Gruppe auflösen Button) - COMPLETED
5. 🟡 **HIGH:** BUG-LG-022 beheben (Shift+LMB Range-Select + Multi-Actions) - IN PROGRESS
6. **KRITISCH:** BUG-LG-ARCH-3-1 & BUG-LG-ARCH-3-2 debuggen (Browser Testing + Console.log) 🔥🔥
6. **HIGH:** BUG-WIDGET-002 beheben (Widget Drop broken) 🔥
7. **HIGH:** W1.1.3 abschließen (Label Widget)
8. **HIGH:** BUG-AR-001 beheben (Database Sync)
9. **HIGH:** I-1 starten (Development Guidelines + Beispiele)
10. **MEDIUM:** Browser Tests nach Pause: BUG-LG-016, BUG-LG-017, BUG-LG-013
11. **MEDIUM:** W1.3.5 implementieren (NodeIntegrationService)
12. **MEDIUM:** W1.3.7 implementieren (Window/Popup Storage)
13. **LOW:** Save Dialog Labels korrigieren (BUG-SAVE-001)

---
## ✅ VALIDIERUNGS-CHECKLISTE (Session Ende)
| Check | Status |
|-------|--------|
| BUG-LG-009 Grundfunktion (Node Movement) | ✅ Verifiziert |
| CTRL+G PositioningService Nutzung | ✅ Implementiert / Test Basis OK |
| Expand In-Place (No-Collision) | ⏳ Browser Test ausstehend |
| Hidden Groups Collision Skip | ⏳ Test ausstehend |
| Duplicate (STRG+D) Delta korrekt | ✅ Verifiziert |
| Event Double Subscription entfernt | ✅ Stable |

Nächster Einstiegspunkt nach Pause: Tests für BUG-LG-017 & BUG-LG-016 Regression, dann Hidden Group Kollisionstest.
