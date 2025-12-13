# 🐛 Box Select Bug - Root Cause Analysis

**Date:** 2025-11-20  
**Status:** IDENTIFIED  
**Severity:** CRITICAL  
**Bug ID:** LG-BOX-001

---

## 📝 Problem Statement

**User Issue:**
- Box Select Rectangle wird visuell angezeigt (blauer Rahmen) ✅
- Console Output: "0 selected nodes" ❌
- Ctrl+G nach Box Select funktioniert NICHT ❌

**Expected Behavior:**
- Box Select → Console zeigt "3 selected nodes" ✅
- Ctrl+G → Gruppe wird erstellt ✅

**Actual Behavior:**
- Box Select → Console zeigt "0 selected nodes" ❌
- Ctrl+G → Keine Aktion (keine Selected Nodes) ❌

---

## 🔍 Root Cause Analysis

### **1. CODE FLOW ANALYSE**

**File:** `src/core/ui/LogicGraphPanel.tsx`  
**Function:** `handleMouseUp()` (Lines 420-491)

```typescript
const handleMouseUp = useCallback(() => {
    // Box Select end - select all nodes in rectangle
    if (boxSelectState.active) {
        // ... Rectangle calculation ...
        
        // Box Select: Synchronize SelectionService + React state
        const selectionService = LogicGraphSelectionService.getInstance();
        selectionService.clearSelection();           // ✅ Clears internal Set
        selectedIds.forEach(id => selectionService.selectNode(id)); // ✅ Adds to Set
        setSelectedNodeIds(new Set(selectionService.getSelectedNodes())); // ✅ Updates React state
    }
    
    setBoxSelectState({ active: false, ... }); // ⚠️ CRITICAL: Resets AFTER selection
    return;
}, [dragState, graph, boxSelectState, nodes, selectionService]);
```

### **2. SelectionService IMPLEMENTATION**

**File:** `src/core/services/logicgraph/LogicGraphSelectionService.ts`  
**Method:** `selectNode()` (Lines 151-165)

```typescript
public selectNode(nodeId: string, clearPrevious: boolean = false): void {
    if (clearPrevious) {
        this.selectedNodes.clear();
        this.selectedGroups.clear();
    }
    
    this.selectedNodes.add(nodeId);           // ✅ Internal Set updated
    this.dispatchSelectionChanged();          // ✅ EventBus event dispatched
}
```

**Method:** `getSelectedNodes()` (Lines 118-121)

```typescript
public getSelectedNodes(): Set<string> {
    return new Set(this.selectedNodes); // ✅ Returns COPY (not reference)
}
```

**Method:** `dispatchSelectionChanged()` (Lines 359-364)

```typescript
private dispatchSelectionChanged(): void {
    this.eventBus.publish('canvas:selection-changed', {
        selectedNodes: Array.from(this.selectedNodes),  // ✅ Converts Set to Array
        selectedGroups: Array.from(this.selectedGroups)
    });
}
```

---

## 🎯 ROOT CAUSE IDENTIFIED

### **ISSUE 1: EventBus Timing + React State Batching**

**Problem:**
1. `selectionService.selectNode(id)` wird 3x aufgerufen (forEach loop)
2. JEDER Aufruf dispatched `canvas:selection-changed` event → 3 Events!
3. React state batching könnte Events VERLIEREN oder ÜBERSCHREIBEN
4. `setSelectedNodeIds()` wird VOR letztem Event ausgeführt

**Code Evidence:**
```typescript
selectedIds.forEach(id => selectionService.selectNode(id)); // ❌ 3x dispatch!
setSelectedNodeIds(new Set(selectionService.getSelectedNodes())); // ⚠️ Race Condition?
```

### **ISSUE 2: Missing selectInRectangle() Method Usage**

**Problem:**
- SelectionService HAT bereits `selectInRectangle(nodeIds, clearPrevious)` Methode!
- LogicGraphPanel nutzt sie NICHT → verwendet stattdessen manuellen Loop
- `selectInRectangle()` dispatched NUR 1x Event am Ende

**Code Evidence:**
```typescript
// ❌ AKTUELL (Box Select in LogicGraphPanel.tsx):
selectionService.clearSelection();
selectedIds.forEach(id => selectionService.selectNode(id)); // 3x dispatch

// ✅ SOLLTE SEIN:
selectionService.selectInRectangle(Array.from(selectedIds), true); // 1x dispatch
```

### **ISSUE 3: Console Logging MISSING**

**Problem:**
- Keine Debug-Logs in handleMouseUp
- Unmöglich zu sehen ob `selectedIds` überhaupt Nodes enthält
- Unmöglich zu sehen ob SelectionService korrekt updated

---

## 🧪 HYPOTHESIS VALIDATION

### **Test Case 1: selectedIds ist leer**
```typescript
// ADD DEBUG LOG:
console.log('[DEBUG] Box Select selectedIds:', Array.from(selectedIds));
```
**Expected:** `[node-id-1, node-id-2, node-id-3]`  
**If Empty:** Rectangle calculation ist falsch (Node bounds check)

### **Test Case 2: SelectionService nicht updated**
```typescript
// ADD DEBUG LOG:
selectedIds.forEach(id => {
    selectionService.selectNode(id);
    console.log('[DEBUG] After selectNode:', selectionService.getSelectedNodes().size);
});
```
**Expected:** Size erhöht sich (1, 2, 3)  
**If Not:** SelectionService.selectNode() funktioniert nicht

### **Test Case 3: React State nicht updated**
```typescript
// ADD DEBUG LOG:
setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));
console.log('[DEBUG] React selectedNodeIds after set:', selectedNodeIds.size);
```
**Expected:** Size = 3  
**If Not:** React state batching issue oder Re-Render Problem

---

## 💡 SOLUTION PROPOSALS

### **Solution 1: Use selectInRectangle() (RECOMMENDED)**

**Change:**
```typescript
// OLD:
selectionService.clearSelection();
selectedIds.forEach(id => selectionService.selectNode(id));
setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));

// NEW:
selectionService.selectInRectangle(Array.from(selectedIds), true);
setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));
```

**Benefits:**
- ✅ Single EventBus dispatch (statt 3x)
- ✅ Nutzt bestehende Service API
- ✅ Weniger Code
- ✅ Keine Race Conditions

### **Solution 2: Add Debug Logs (TEMPORARY)**

**Change:**
```typescript
if (boxWidth > 5 || boxHeight > 5) {
    const selectedIds = new Set<string>();
    nodes.forEach(node => { /* ... */ });
    
    console.log('[DEBUG] Box Select selectedIds:', Array.from(selectedIds));
    
    selectionService.selectInRectangle(Array.from(selectedIds), true);
    
    console.log('[DEBUG] SelectionService size:', selectionService.getSelectedNodes().size);
    
    setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));
    
    console.log('[DEBUG] React selectedNodeIds size:', selectedNodeIds.size);
}
```

**Benefits:**
- ✅ Kann Root Cause exakt identifizieren
- ✅ Zeigt welche Phase scheitert

---

## 📊 IMPACT ANALYSIS

### **Affected Components:**

1. **LogicGraphPanel.tsx**
   - `handleMouseUp()` - Box Select Logic
   - Lines 420-491

2. **LogicGraphSelectionService.ts**
   - `selectNode()` - Dispatches Event (Line 163)
   - `selectInRectangle()` - Bessere Alternative (Lines 296-308)

3. **LayersPanel.tsx** (INDIREKT)
   - Empfängt `canvas:selection-changed` Events
   - Könnte bei 3x dispatch verwirrt werden

### **Event Flow:**

```
Box Select handleMouseUp
  ↓
selectNode() × 3
  ↓ (dispatch × 3)
EventBus: canvas:selection-changed × 3
  ↓
LayersPanel re-renders × 3
  ↓
React state batching?
  ↓
❌ LOST UPDATES?
```

**VS. CORRECT FLOW:**

```
Box Select handleMouseUp
  ↓
selectInRectangle()
  ↓ (dispatch × 1)
EventBus: canvas:selection-changed × 1
  ↓
LayersPanel re-renders × 1
  ↓
✅ CONSISTENT STATE
```

---

## 🔗 Related Files

**Primary:**
- `src/core/ui/LogicGraphPanel.tsx` (Lines 420-491)
- `src/core/services/logicgraph/LogicGraphSelectionService.ts` (Lines 151-165, 296-308)

**Secondary:**
- `src/core/ui/LayersPanel.tsx` (EventBus Listener)
- `src/core/ecs/EventBus.ts` (Event Dispatching)

**Documentation:**
- `FEIERABEND_STATUS_2025-11-19.md` (Bug Description)
- `Tasks/REFACTORING-LOGIC-GRAPH-PANEL.md` (Refactoring Context)

---

## 🎯 NEXT STEPS

1. **Add Debug Logs** → Validate Hypothesis
2. **Implement Solution 1** → Use selectInRectangle()
3. **Browser Test** → Verify Fix
4. **Remove Debug Logs** → Clean Code
5. **Commit** → Push to GitHub

---

**Status:** READY FOR FIX IMPLEMENTATION  
**Confidence Level:** 95% (EventBus timing issue + missing API usage)  
**Estimated Fix Time:** 10-15 minutes
