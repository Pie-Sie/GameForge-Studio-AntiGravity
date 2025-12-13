# ✅ Box Select Bug Fix - User Test Guide

**Date:** 2025-11-20  
**Bug ID:** LG-BOX-001  
**Status:** FIX IMPLEMENTED - USER TEST REQUIRED

---

## 🔧 IMPLEMENTIERTE ÄNDERUNGEN

### **File:** `src/core/ui/LogicGraphPanel.tsx`

**Changed Lines:** 449-456

**Old Code:**
```typescript
const selectionService = LogicGraphSelectionService.getInstance();
selectionService.clearSelection();
selectedIds.forEach(id => selectionService.selectNode(id)); // ❌ 3x dispatch
setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));
```

**New Code:**
```typescript
const selectionService = LogicGraphSelectionService.getInstance();
selectionService.selectInRectangle(Array.from(selectedIds), true); // ✅ 1x dispatch
setSelectedNodeIds(new Set(selectionService.getSelectedNodes()));
```

**Änderung:**
- `selectInRectangle()` API verwendet (single EventBus dispatch)
- `forEach` loop entfernt
- Debug Logs hinzugefügt (temporär für Validation)

---

## 🧪 MANUELLE TEST-ANLEITUNG

### **Test 1: Box Select - Basic Functionality**

**Schritte:**
1. Öffne GameForge Studio
2. Wechsel zu "Logic Graph" Tab
3. Ziehe ein Rechteck über 3 Nodes (Box Select)
4. Öffne Browser Console (F12)

**Erwartetes Ergebnis:**
- ✅ Blauer Rechteck-Rahmen während Drag
- ✅ Console Output:
  ```
  [DEBUG] Box Select selectedIds count: 3
  [DEBUG] SelectionService count after selectInRectangle: 3
  [DEBUG] React selectedNodeIds count: 3
  ```
- ✅ Nodes sind visuell BLAU (selected state)

**Fehlerfälle:**
- ❌ Console zeigt "count: 0" → Fix nicht funktioniert
- ❌ Nodes nicht blau → React re-render Problem
- ❌ Console Fehler → TypeScript compilation issue

---

### **Test 2: Ctrl+G nach Box Select**

**Schritte:**
1. Box Select über 3 Nodes (wie Test 1)
2. Drücke Ctrl+G

**Erwartetes Ergebnis:**
- ✅ Gruppe wird erstellt (grüner Rahmen um alle 3 Nodes)
- ✅ Gruppe erscheint in Layers Panel
- ✅ Gruppe hat Namen "Group 1" oder ähnlich

**Fehlerfälle:**
- ❌ Keine Gruppe erstellt → SelectionService state nicht korrekt
- ❌ Gruppe ohne Nodes → nodeIds array nicht populated

---

### **Test 3: Layer Panel Synchronisation**

**Schritte:**
1. Box Select über 3 Nodes
2. Wechsel zu "Layers" Tab
3. Prüfe Selected State in Layer Panel

**Erwartetes Ergebnis:**
- ✅ Alle 3 Nodes sind in Layers Panel highlighted
- ✅ Selection Count im Layer Panel Header zeigt "3 items"

**Fehlerfälle:**
- ❌ Nodes nicht highlighted → EventBus dispatch nicht empfangen
- ❌ Falsche Node Count → Selection state inconsistent

---

### **Test 4: Regression - Single Node Click**

**Schritte:**
1. Klicke auf einen einzelnen Node (NICHT Box Select)
2. Prüfe Console + Visual Selection

**Erwartetes Ergebnis:**
- ✅ Node wird blau
- ✅ Console zeigt Selection (wenn Debug Logs vorhanden)
- ✅ Layer Panel zeigt Node als selected

**Fehlerfälle:**
- ❌ Node nicht selected → selectNode() broken
- ❌ Andere Features broken → Regression

---

### **Test 5: Regression - Shift+Click Multi-Select**

**Schritte:**
1. Klicke Node 1
2. Halte Shift → Klicke Node 2
3. Halte Shift → Klicke Node 3

**Erwartetes Ergebnis:**
- ✅ Alle 3 Nodes sind blau
- ✅ Layer Panel zeigt alle 3 als selected

**Fehlerfälle:**
- ❌ Nur letzter Node selected → Shift-Logik broken

---

## 📊 VALIDIERUNGS-CHECKLISTE

- [ ] **Test 1:** Box Select zeigt 3 selected nodes (Console + Visual)
- [ ] **Test 2:** Ctrl+G erstellt Gruppe nach Box Select
- [ ] **Test 3:** Layer Panel zeigt korrekte Selection
- [ ] **Test 4:** Single Node Click funktioniert
- [ ] **Test 5:** Shift+Click Multi-Select funktioniert
- [ ] **TypeScript:** 0 Compilation Errors
- [ ] **Console:** Keine unerwarteten Errors oder Warnings

---

## 🎯 ERWARTETER CONSOLE OUTPUT

### **Erfolgreicher Box Select (3 Nodes):**
```
[DEBUG] Box Select selectedIds count: 3
[DEBUG] SelectionService count after selectInRectangle: 3
[DEBUG] React selectedNodeIds count: 3
```

### **Erfolgreicher Box Select (1 Node):**
```
[DEBUG] Box Select selectedIds count: 1
[DEBUG] SelectionService count after selectInRectangle: 1
[DEBUG] React selectedNodeIds count: 1
```

### **Box Select zu klein (< 5px threshold):**
```
(Keine Debug Logs - Box Select wird ignoriert)
```

---

## 🐛 DEBUGGING HINTS (Falls Test fehlschlägt)

### **Problem: Console zeigt count: 0**
**Analyse:**
- Box Select Rectangle Calculation ist falsch
- Node bounds check fehlerhaft

**Debug Steps:**
1. Prüfe `selectedIds` Set BEVOR `selectInRectangle()`
2. Prüfe Node Position + Size (console.log nodes array)

---

### **Problem: Nodes visuell nicht selected**
**Analyse:**
- React state nicht updated
- Node.tsx Component empfängt selected prop nicht

**Debug Steps:**
1. Prüfe `selectedNodeIds` state in LogicGraphPanel
2. Prüfe Node.tsx props (React DevTools)

---

### **Problem: Ctrl+G funktioniert nicht**
**Analyse:**
- SelectionService state nicht korrekt
- Group Creation Logic prüft falschen State

**Debug Steps:**
1. Prüfe `selectionService.getSelectedNodes()` nach Box Select
2. Prüfe Group Creation Code (suche nach selectedNodeIds)

---

## ✅ NÄCHSTE SCHRITTE (Nach erfolgreichem Test)

1. **Debug Logs entfernen:**
   - Remove 3 console.log statements
   - Lines: 449, 454, 458

2. **Commit erstellen:**
   ```bash
   git add src/core/ui/LogicGraphPanel.tsx
   git add Anwendungsarchitektur.json
   git add docs/debug/BOX_SELECT_BUG_ROOT_CAUSE_ANALYSIS.md
   git add docs/debug/BOX_SELECT_BUG_DEBUG_PLAN.md
   git commit -m "fix: Box Select - Use selectInRectangle() for single EventBus dispatch (LG-BOX-001)"
   ```

3. **Push to GitHub:**
   ```bash
   git push origin main
   ```

4. **Update Documentation:**
   - Mark LG-BOX-001 as FIXED in Anwendungsarchitektur.json
   - Update FEIERABEND_STATUS_2025-11-19.md → RESOLVED

5. **Continue with REFACTORING-LOGIC-GRAPH-PANEL.md** (Task 6.3.0.1-6.3.0.8)

---

**Status:** WAITING FOR USER TEST  
**Estimated Test Time:** 5-10 minutes  
**Confidence Level:** 95% (Fix should work based on Root Cause Analysis)
