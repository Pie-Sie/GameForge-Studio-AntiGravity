# COLLISION SYSTEM ARCHITECTURE

> **Letzte Aktualisierung:** 2025-11-28  
> **Status:** AKTIVE DOKUMENTATION FÜR BUG-FIXING

---

## 1. SERVICE-ÜBERSICHT

### 1.1 Beteiligte Services

| Service | Datei | Zeilen | Zweck |
|---------|-------|--------|-------|
| **CollisionDetectionService** | `src/core/services/logicgraph/CollisionDetectionService.ts` | ~200 | AABB-Kollisionserkennung (Kern-Algorithmus) |
| **LogicGraphPositioningService** | `src/core/services/logicgraph/LogicGraphPositioningService.ts` | 84 | Kollisionsfreie Positionierung (Radial + Grid Search) |
| **GroupBoundsService** | `src/core/services/logicgraph/GroupBoundsService.ts` | ~180 | Bounds-Berechnung aus Node-Positionen |
| **LogicGraphGroupService** | `src/core/services/logicgraph/LogicGraphGroupService.ts` | 1436 | Gruppen-CRUD, Collapse/Expand, Duplizieren |

---

## 2. COLLISION DETECTION SERVICE

**Datei:** `src/core/services/logicgraph/CollisionDetectionService.ts`

### 2.1 Singleton Pattern
```typescript
CollisionDetectionService.getInstance()
```

### 2.2 Kernmethoden

| Methode | Zeile | Parameter | Rückgabe | Beschreibung |
|---------|-------|-----------|----------|--------------|
| `getGroupBounds(group)` | 43-62 | Group | `{x,y,width,height}` | **KRITISCH:** Gibt AKTUELLE Bounds (nicht original!) |
| `checkOverlap(boundsA, boundsB)` | 71-86 | 2x Bounds | boolean | AABB Collision Check |
| `findCollidingGroups(bounds, groups, excludeId?, includeHidden?)` | 97-122 | Bounds + Groups | Group[] | Alle kollidierenden Gruppen |
| `hasOverlapWithGroups(bounds, groups, excludeId?, includeHidden?)` | 133-152 | Bounds + Groups | boolean | **EARLY-EXIT:** Stoppt bei erster Kollision |
| `calculateOverlapArea(boundsA, boundsB)` | 161-182 | 2x Bounds | number | Überlappungsfläche in px² |
| `getDistance(boundsA, boundsB)` | 192-220 | 2x Bounds | number | Euklidische Distanz zwischen Boxen |

### 2.3 Kritischer Hinweis: Collapsed State

```typescript
// RICHTIG: Aktuelle Bounds (width/height)
public getGroupBounds(group: Group): { x, y, width, height } {
    return {
        x: group.x,
        y: group.y,
        width: group.width,   // IMMER aktuell (collapsed=200px, expanded=real)
        height: group.height  // IMMER aktuell (collapsed=40px, expanded=real)
    };
}
```

**Problem vor Fix:** `originalWidth/originalHeight` wurde verwendet → Collapsed Gruppen hatten falsche (große) Bounds.

---

## 3. POSITIONING SERVICE

**Datei:** `src/core/services/logicgraph/LogicGraphPositioningService.ts`

### 3.1 Kernmethode

```typescript
computeCollisionFreePosition(
    groups: Iterable<Group>,
    baseX: number,
    baseY: number,
    width: number,
    height: number,
    excludeGroupId?: string
): { x: number; y: number }
```

### 3.2 Algorithmus

**Phase 1: Radial Search**
- **Spacing:** 100px
- **Max Rings:** 15
- **Winkel-Schritt:** 45° (Ring 1-5), 30° (Ring 6+)
- **Priorität:** Zuerst rechts-unten (diagonal)

**Phase 2: Grid Fallback**
- Wenn Radial fehlschlägt
- Systematische Grid-Suche

### 3.3 Delegation

```typescript
// Delegiert an CollisionDetectionService:
CollisionDetectionService.getInstance().hasOverlapWithGroups(
    testBounds, groups, excludeGroupId, false
);
```

---

## 4. GROUP BOUNDS SERVICE

**Datei:** `src/core/services/logicgraph/GroupBoundsService.ts`

### 4.1 Konstanten

| Konstante | Wert | Verwendung |
|-----------|------|------------|
| `TOP_PADDING` | 10px | Abstand oben über Nodes |
| `BOTTOM_PADDING` | 80px | Abstand unten (Platz für Buttons) |
| `TITLEBAR_HEIGHT` | 22px | Höhe der Titelleiste |

### 4.2 Methoden

| Methode | Zeile | Beschreibung |
|---------|-------|--------------|
| `calculateBoundsFromNodes(nodeIds, graph)` | ~20 | Bounds aus aktuellen Node-Positionen |
| `calculateBoundsFromDescriptors(descriptors)` | ~80 | Bounds aus localStorage-Daten |
| `getNodeDimensions(node)` | ~140 | Exakte Node-Höhe (per Typ) |

---

## 5. GROUP SERVICE - COLLISION-RELEVANTE METHODEN

**Datei:** `src/core/services/logicgraph/LogicGraphGroupService.ts`

### 5.1 Delegation zu PositioningService (Zeile 1132-1141)

```typescript
public computeCollisionFreePosition(baseX, baseY, width, height, excludeGroupId?): { x, y } {
    return LogicGraphPositioningService.getInstance().computeCollisionFreePosition(
        this.groups.values(),
        baseX, baseY, width, height, excludeGroupId
    );
}
```

### 5.2 Collision-Aufrufe

| Operation | Methode | Zeile | `excludeGroupId` | Beschreibung |
|-----------|---------|-------|------------------|--------------|
| **Duplizieren (CTRL+D)** | `duplicateGroupWithNodes()` | 857-1005 | `sourceGroup.id` | Source ausschließen |
| **Gruppe erstellen** | `createGroup()` | ~300 | - | Keine Collision-Prüfung! |
| **Expand (collapsed→expanded)** | `toggleCollapse()` | ~600 | `group.id` | Self ausschließen |
| **Collapse (expanded→collapsed)** | `toggleCollapse()` | ~600 | - | Keine Prüfung nötig |

---

## 6. ZUSTANDSMATRIX: COLLISION-VERHALTEN

| Zustand | Source-Bounds für Offset | Neue Bounds für Collision | excludeGroupId |
|---------|--------------------------|---------------------------|----------------|
| **Collapsed → Duplizieren** | `200x40` (visuell) | `originalWidth x originalHeight` | Source |
| **Expanded → Duplizieren** | `width x height` (real) | `width x height` | Source |
| **Collapsed → Expand** | - | `originalWidth x originalHeight` | Self |
| **Expanded → Collapse** | - | - | - |
| **Neu erstellen** | - | User-definiert | - |

---

## 7. BUG: COLLISION BEI EXPAND-DUPLIKAT (AKTUELL)

### 7.1 Problem-Beschreibung

**Symptom:** CTRL+D auf expanded Gruppe stapelt Gruppen (keine Collision-Detection).

**Zeile 934 in LogicGraphGroupService.ts:**
```typescript
const freePos = this.computeCollisionFreePosition(baseX, baseY, actualWidth, actualHeight, sourceGroup.id);
```

### 7.2 Analyse der Offset-Berechnung (Zeile 918-921)

```typescript
const visualWidth = sourceGroup.width;   // BEI EXPANDED: Korrekt (real width)
const visualHeight = sourceGroup.height; // BEI EXPANDED: Korrekt (real height)
const dynamicOffset = Math.max(visualWidth, visualHeight) / 4 + 50;
const baseX = sourceGroup.x + dynamicOffset;
const baseY = sourceGroup.y + dynamicOffset;
```

**Beispiel:**
- Expanded Gruppe: 400x300px
- `dynamicOffset` = max(400, 300) / 4 + 50 = 100 + 50 = **150px**
- `baseX` = sourceGroup.x + 150
- `baseY` = sourceGroup.y + 150

### 7.3 Vermutete Ursache

Die `actualWidth`/`actualHeight` für die neue Gruppe könnten korrekt sein, aber:

1. **Radial Search startet zu nah:** Der `baseX/baseY` Offset (150px) ist kleiner als die Gruppengröße
2. **Collision Detection prüft mit falschen Bounds:** Evtl. wird die Source-Gruppe nicht korrekt ausgeschlossen
3. **`hasOverlapWithGroups()` gibt false zurück obwohl Overlap existiert**

### 7.4 Debug-Log Analyse nötig

Prüfe in `_devtools/logger/console.log`:
```
[AUTO-QA] duplicateGroupWithNodes NEW_GROUP_POSITION
[AUTO-QA] LogicGraphPositioningService computeCollisionFreePosition
```

---

## 8. CALL-FLOW DIAGRAMM

```
User: CTRL+D auf expanded Gruppe
        │
        ▼
LogicGraphGroupService.duplicateGroupWithNodes() [Zeile 857]
        │
        ├── 1. sourceGroup = this.groups.get(groupId)
        │
        ├── 2. Berechne visualWidth/visualHeight (Zeile 918)
        │      → Bei EXPANDED: sourceGroup.width/height
        │
        ├── 3. dynamicOffset = max(w,h)/4 + 50 (Zeile 919)
        │
        ├── 4. baseX/baseY = sourceGroup.x/y + dynamicOffset (Zeile 920-921)
        │
        ├── 5. actualWidth/Height = sourceGroup.width/height (Zeile 908-912)
        │
        ▼
LogicGraphGroupService.computeCollisionFreePosition() [Zeile 1132]
        │
        ▼
LogicGraphPositioningService.computeCollisionFreePosition() [Zeile 23]
        │
        ├── Radial Search (100px spacing, 15 rings)
        │      │
        │      ▼
        │   CollisionDetectionService.hasOverlapWithGroups() [Zeile 133]
        │      │
        │      ├── Loop über alle groups
        │      ├── Skip excludeGroupId (sourceGroup.id)
        │      ├── getGroupBounds(group) → {x, y, width, height}
        │      └── checkOverlap(testBounds, groupBounds)
        │
        └── Grid Fallback (falls Radial fehlschlägt)
```

---

## 9. FIXES IMPLEMENTIERT (2025-11-28)

### Fix 1: CTRL+D Collision Bug

**Problem:** `baseX/baseY` Offset war zu klein (150px), lag INNERHALB der Source-Gruppe.

**Lösung (LogicGraphGroupService.ts Zeile 915-923):**
```typescript
// ALT (FEHLERHAFT):
const dynamicOffset = Math.max(visualWidth, visualHeight) / 4 + 50; // = 150px für 400x300
const baseX = sourceGroup.x + dynamicOffset; // Lag INNERHALB der Source!

// NEU (FIX):
const SAFETY_MARGIN = 30;
const baseX = sourceGroup.x + sourceGroup.width + SAFETY_MARGIN; // Startet RECHTS von Source
const baseY = sourceGroup.y + 20; // Leicht versetzt
```

### Fix 49: Gruppen-Rahmen Reload Bug

**Problem:** Nach F5 wurden die gespeicherten Bounds ohne Neuberechnung verwendet → vertikal zu klein.

**Lösung (CanvasSessionService.ts nach createGroup):**
```typescript
// FIX 49: Recalculate bounds for EXPANDED groups after reload
if (!isCollapsed && canvasNodeIds.length > 0 && this.graph) {
    const boundsService = GroupBoundsService.getInstance();
    const recalculatedBounds = boundsService.calculateBoundsFromNodes(
        canvasNodeIds, allNodes, 30
    );
    if (recalculatedBounds) {
        this.groupService!.updateGroup(group.id, recalculatedBounds);
    }
}
```

---

## 10. TEST-SZENARIEN

### 9.1 CTRL+D auf Expanded Gruppe (400x300px)

1. Erstelle 2 Gruppen nebeneinander (keine Überlappung)
2. Selektiere Gruppe A (expanded)
3. Drücke CTRL+D
4. **Erwartung:** Neue Gruppe erscheint OHNE Überlappung mit A oder B
5. **Aktuell:** Gruppen werden gestapelt

### 9.2 CTRL+D auf Collapsed Gruppe

1. Erstelle Gruppe, collapse sie
2. Drücke CTRL+D
3. **Erwartung:** Neue Gruppe (expanded) erscheint neben collapsed Gruppe
4. **Status:** Funktioniert (Fix vom 2025-11-28)

---

## 10. NÄCHSTE SCHRITTE

1. [ ] Console-Logs analysieren nach CTRL+D auf expanded Gruppe
2. [ ] Prüfen ob `hasOverlapWithGroups()` korrekt aufgerufen wird
3. [ ] Bounds der neuen Gruppe vs. existierende Gruppen vergleichen
4. [ ] Fix implementieren

---

*Dokumentation erstellt: 2025-11-28*
