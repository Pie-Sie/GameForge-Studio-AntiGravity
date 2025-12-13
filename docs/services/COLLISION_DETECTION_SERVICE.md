# CollisionDetectionService

**Erstellt:** 2025-11-22  
**Typ:** Singleton Service  
**Zweck:** Zentrale Kollisionserkennung für Logic Graph Groups & Layout Widgets

---

## 📋 Overview

Der `CollisionDetectionService` bietet **AABB (Axis-Aligned Bounding Box) Collision Detection** für:
- **Logic Graph Groups** (collapsed vs expanded Bounds)
- **Layout Widgets** im UI Editor (Drag & Drop ohne Überlappung)
- **Nodes** (zukünftig)

### **Key Features:**
- ✅ **Singleton Pattern** - Eine Instanz für gesamte App
- ✅ **Respektiert Collapsed State** - Collapsed Groups nutzen 200x40px, nicht originalWidth/Height
- ✅ **Edge-to-Edge Handling** - Berühren gilt NICHT als Überlappung
- ✅ **Hidden Groups** - Standardmäßig ignoriert, über Parameter steuerbar
- ✅ **Performance** - Optimiert für viele Objekte (früher Exit bei hasOverlap)

---

## 🔧 API Reference

### **Singleton Instance**

```typescript
import { CollisionDetectionService } from '../core/services/logicgraph/CollisionDetectionService';

const service = CollisionDetectionService.getInstance();
```

---

### **1. getGroupBounds(group: Group)**

**Zweck:** Liefert Bounding Box für eine Gruppe (respektiert collapsed State)

**KRITISCH:** Bei collapsed Groups wird **NICHT** `originalWidth`/`originalHeight` verwendet, sondern `width`/`height` (200x40px)!

```typescript
const bounds = service.getGroupBounds(group);
// Returns: { x: number, y: number, width: number, height: number }

// Example:
// Collapsed Group: { x: 100, y: 200, width: 200, height: 40 }
// Expanded Group:  { x: 100, y: 200, width: 560, height: 312 }
```

**Use Cases:**
- Collision Detection vor Group Expand
- Position-Berechnung im Canvas
- Snap-to-Grid mit Bounds

---

### **2. checkOverlap(boundsA, boundsB)**

**Zweck:** AABB Collision Detection zwischen zwei Bounding Boxes

**Edge Case:** **Edge-to-Edge Touching gilt NICHT als Überlappung!**

```typescript
const overlaps = service.checkOverlap(
    { x: 100, y: 100, width: 200, height: 150 },
    { x: 300, y: 100, width: 200, height: 150 }
);
// Returns: false (keine Überlappung, nur berühren bei x=300)

const overlaps2 = service.checkOverlap(
    { x: 100, y: 100, width: 200, height: 150 },
    { x: 250, y: 180, width: 200, height: 150 }
);
// Returns: true (Überlappung!)
```

**Algorithm:** AABB mit `<=` Operatoren (edge-touching = no overlap)

```typescript
const noOverlap = (
    boundsA.x + boundsA.width <= boundsB.x ||   // A links von B
    boundsA.x >= boundsB.x + boundsB.width ||   // A rechts von B
    boundsA.y + boundsA.height <= boundsB.y ||  // A über B
    boundsA.y >= boundsB.y + boundsB.height     // A unter B
);
return !noOverlap;
```

---

### **3. findCollidingGroups(bounds, groups, excludeGroupId?, includeHidden?)**

**Zweck:** Findet ALLE Gruppen die mit `bounds` überlappen

```typescript
const collidingGroups = service.findCollidingGroups(
    { x: 200, y: 150, width: 400, height: 300 },
    allGroups.values(),
    'group-123', // Exclude self
    false        // Ignore hidden groups
);
// Returns: Group[] (Array of colliding groups)
```

**Parameters:**
- `bounds` - Bounding Box zum Testen
- `groups` - Iterable<Group> (z.B. `Map.values()`)
- `excludeGroupId` - Optional: Group ID ausschließen (z.B. eigene Gruppe beim Expand)
- `includeHidden` - Default: `false` (hidden Groups ignorieren)

---

### **4. hasOverlapWithGroups(bounds, groups, excludeGroupId?, includeHidden?)**

**Zweck:** Boolean Check ob `bounds` mit IRGENDWELCHEN Gruppen überlappt

**Performance:** Early Exit beim ersten Collision-Fund!

```typescript
const wouldCollide = service.hasOverlapWithGroups(
    { x: 200, y: 150, width: 560, height: 312 },
    allGroups.values(),
    'group-expanding', // Exclude self
    false              // Ignore hidden
);
// Returns: true/false
```

**Use Case:** Pre-Check vor Group Expand (siehe `LogicGraphGroupService.toggleCollapse()`)

---

### **5. calculateOverlapArea(boundsA, boundsB)**

**Zweck:** Berechnet Überlappungsfläche in px²

```typescript
const area = service.calculateOverlapArea(
    { x: 100, y: 100, width: 200, height: 150 },
    { x: 150, y: 120, width: 200, height: 180 }
);
// Returns: 10800 (px²) - Überlappungsrechteck ist 150x72px
```

**Returns:** `0` wenn keine Überlappung

**Use Case:** Collision-Schwere berechnen (größere Überlappung = stärkere Verschiebung nötig)

---

### **6. getDistance(boundsA, boundsB)**

**Zweck:** Minimale Distanz zwischen zwei Bounding Boxes (Euklidisch)

```typescript
const distance = service.getDistance(
    { x: 100, y: 100, width: 200, height: 150 },
    { x: 400, y: 300, width: 200, height: 150 }
);
// Returns: 223.6 (px) - Diagonaler Abstand
```

**Returns:** `0` wenn Überlappung vorhanden

**Algorithm:**
```typescript
if (overlap) return 0;
const horizontalDist = Math.max(0, xGap);
const verticalDist = Math.max(0, yGap);
return Math.sqrt(horizontalDist² + verticalDist²);
```

---

## 🎯 Use Cases

### **1. Logic Graph Group Expand mit Collision Detection**

```typescript
// In LogicGraphGroupService.toggleCollapse()
const collisionService = CollisionDetectionService.getInstance();

// Pre-Check mit EXPANDED Bounds
const wouldCollide = collisionService.hasOverlapWithGroups(
    { x: group.x, y: group.y, width: expandedWidth, height: expandedHeight },
    this.groups.values(),
    groupId, // Exclude self
    false    // Ignore hidden
);

if (wouldCollide) {
    // Find collision-free position
    const freePos = computeCollisionFreePosition(...);
    updateGroup(groupId, { x: freePos.x, y: freePos.y, ... });
} else {
    // Expand in-place
    updateGroup(groupId, { x: group.x, y: group.y, ... });
}
```

### **2. Layout Widget Drag & Drop mit Collision Detection**

```typescript
// In Widget Component (z.B. ButtonWidget.tsx)
const handleDragEnd = (newX: number, newY: number) => {
    if (props.enableCollisionDetection) {
        const collisionService = CollisionDetectionService.getInstance();
        const newBounds = { x: newX, y: newY, width: props.width, height: props.height };
        
        // Check gegen alle anderen Widgets
        const allWidgets = getCanvasWidgets();
        const collidingWidgets = allWidgets.filter(w => 
            w.id !== props.id && 
            collisionService.checkOverlap(newBounds, {
                x: w.x, y: w.y, width: w.width, height: w.height
            })
        );
        
        if (collidingWidgets.length > 0) {
            // Snap to nearest collision-free position
            const freePos = findCollisionFreePosition(newX, newY, props.width, props.height);
            updatePosition(freePos.x, freePos.y);
        } else {
            updatePosition(newX, newY);
        }
    } else {
        // No collision detection - allow overlap
        updatePosition(newX, newY);
    }
};
```

### **3. Snap-to-Grid mit Collision Avoidance**

```typescript
const snapToGridWithCollisionAvoidance = (x: number, y: number, width: number, height: number) => {
    const gridSize = 8;
    const snappedX = Math.round(x / gridSize) * gridSize;
    const snappedY = Math.round(y / gridSize) * gridSize;
    
    const collisionService = CollisionDetectionService.getInstance();
    const snappedBounds = { x: snappedX, y: snappedY, width, height };
    
    if (collisionService.hasOverlapWithGroups(snappedBounds, allGroups)) {
        // Try adjacent grid positions
        for (let offsetX = -gridSize; offsetX <= gridSize; offsetX += gridSize) {
            for (let offsetY = -gridSize; offsetY <= gridSize; offsetY += gridSize) {
                const testBounds = { 
                    x: snappedX + offsetX, 
                    y: snappedY + offsetY, 
                    width, height 
                };
                if (!collisionService.hasOverlapWithGroups(testBounds, allGroups)) {
                    return { x: testBounds.x, y: testBounds.y };
                }
            }
        }
    }
    
    return { x: snappedX, y: snappedY };
};
```

---

## ⚠️ Critical Implementation Details

### **1. Collapsed Groups MÜSSEN korrekte Bounds haben**

**Problem:** Wenn `group.collapsed = true` aber `group.width = 560px` (expanded width), dann ist Collision Detection falsch!

**Lösung:** `toggleCollapse()` MUSS `width`/`height` auf 200x40px setzen beim Collapse!

```typescript
// In LogicGraphGroupService.toggleCollapse()
if (newCollapseState) {
    this.updateGroup(groupId, { 
        collapsed: true, 
        originalWidth: group.width,   // Save expanded width
        originalHeight: group.height, // Save expanded height
        width: 200,                   // SET to collapsed width
        height: 40                    // SET to collapsed height
    });
}
```

### **2. Edge-to-Edge Touching ist KEINE Überlappung**

**Warum `<=` Operatoren?**
- `boundsA.x + boundsA.width === boundsB.x` → Boxes berühren sich, überlappen NICHT
- `boundsA.x + boundsA.width < boundsB.x` → Boxes sind separiert

**Test:**
```typescript
// Edge-to-edge touching (NO overlap)
expect(service.checkOverlap(
    { x: 0, y: 0, width: 100, height: 100 },
    { x: 100, y: 0, width: 100, height: 100 } // Berührt bei x=100
)).toBe(false);
```

### **3. Performance Optimization**

**Early Exit in `hasOverlapWithGroups()`:**
```typescript
for (const group of groups) {
    if (collisionService.checkOverlap(bounds, groupBounds)) {
        return true; // SOFORT zurück, keine weiteren Checks!
    }
}
return false;
```

**Nutze `hasOverlapWithGroups()` statt `findCollidingGroups()` wenn du nur wissen willst OB Collision, nicht WELCHE!**

---

## 🧪 Testing

**Unit Tests:** `tests/unit/services/CollisionDetectionService.test.ts`

**21 Tests:**
- ✅ `getGroupBounds()` - 2 Tests (expanded, collapsed)
- ✅ `checkOverlap()` - 5 Tests (intersect, separate, edge-touching, containment)
- ✅ `findCollidingGroups()` - 5 Tests (multiple, exclusion, hidden, collapsed)
- ✅ `hasOverlapWithGroups()` - 2 Tests (true/false)
- ✅ `calculateOverlapArea()` - 3 Tests (no overlap, partial, full)
- ✅ `getDistance()` - 4 Tests (overlap, horizontal, vertical, diagonal)

**Run Tests:**
```bash
npm test -- tests/unit/services/CollisionDetectionService.test.ts
```

---

## 📚 Related Documentation

- **Widget Development:** `docs/WIDGET_DEVELOPMENT_GUIDELINES.md` (Collision Detection für Layout Widgets)
- **Logic Graph Groups:** `src/core/services/logicgraph/LogicGraphGroupService.ts` (toggleCollapse Implementation)
- **Positioning Service:** `src/core/services/logicgraph/LogicGraphPositioningService.ts` (Spiral-Algorithmus für collision-free positions)

---

## 🔄 Version History

**v1.0.0 (2025-11-22):**
- Initial Release
- AABB Collision Detection
- Collapsed State Support
- Edge-to-Edge Handling
- 21 Unit Tests passing
- Integration in Logic Graph Groups
- Documentation für Layout Widgets
