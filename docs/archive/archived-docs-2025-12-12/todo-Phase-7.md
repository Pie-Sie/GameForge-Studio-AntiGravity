# 📋 Phase 7: Mittlere Bugs (6h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 ENDE
**Referenz:** `docs/workflows/DEVELOPMENT_PROTOCOL.md`, `docs/workflows/SELF_VALIDATION_PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 7.1 | BUG-005 Nested Groups Reload | ⏳ PENDING | 1h |
| 7.2 | BUG-006 Canvas Clear Bug | ⏳ PENDING | 1h |
| 7.3 | BUG-007 Shift+LMB Range-Select | ⏳ PENDING | 1.5h |
| 7.4 | BUG-008 Status-Badge nicht sichtbar | ⏳ PENDING | 0.5h |
| 7.5 | BUG-009 RMB Context Menu | ⏳ PENDING | 1h |
| 7.6 | BUG-010 Save Dialog Wording | ⏳ PENDING | 1h |

**Gesamt:** 6h

---

## ⏳ Task 7.1: BUG-005 Nested Groups Reload

> ⚠️ **DEBUG-PFLICHT:** Group-State mit Debug-Logging tracen!

**Target:** `src/core/services/logicgraph/LogicGraphGroupService.ts`
**Debug Flag:** `window.__DEBUG_GROUP_STATE__`

### Perspectives
- **Critic:** Nested Groups = komplexe State-Machine
- **Architect:** Rekursives Laden mit Parent-Child Tracking

### Atomare Schritte
- [ ] 7.1.1: Nested Group State analysieren
- [ ] 7.1.2: Parent-Child Relationships tracen
- [ ] 7.1.3: Rekursives Load implementieren
- [ ] 7.1.4: Test mit 3-Level Nesting

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Group] loadNested(parentId) → children[]`
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`

---

## ⏳ Task 7.2: BUG-006 Canvas Clear Bug

> ⚠️ **DEBUG-PFLICHT:** Clear-Flow mit Confirmation

**Target:** `src/core/services/logicgraph/CanvasSessionService.ts`
**Debug Flag:** `window.__DEBUG_CANVAS_CLEAR__`

### Perspectives
- **Critic:** Clear ohne Confirmation = Datenverlust
- **Architect:** Soft-Delete mit Undo-Option

### Atomare Schritte
- [ ] 7.2.1: Clear-Funktion analysieren
- [ ] 7.2.2: Confirmation Dialog hinzufügen
- [ ] 7.2.3: Undo-Stack für Clear
- [ ] 7.2.4: Test

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Canvas] clear() → backup → confirm → execute`
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`

---

## ⏳ Task 7.3: BUG-007 Shift+LMB Range-Select

> ⚠️ **DEBUG-PFLICHT:** Selection-Flow dokumentieren

**Target:** `src/core/services/logicgraph/LogicGraphSelectionService.ts`
**Debug Flag:** `window.__DEBUG_SELECTION__`

### Perspectives
- **Critic:** Ohne Range-Select = mühsame Selektion
- **Architect:** Rectangle Selection mit Collision Detection

### Atomare Schritte
- [ ] 7.3.1: Shift-Key Detection in Drag Handler
- [ ] 7.3.2: Selection Rectangle rendern
- [ ] 7.3.3: Collision Detection für Nodes in Rectangle
- [ ] 7.3.4: Multi-Select State aktualisieren
- [ ] 7.3.5: Test

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Selection] rangeSelect(rect) → nodes[]`
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`

---

## ⏳ Task 7.4: BUG-008 Status-Badge nicht sichtbar

> ⚠️ **DEBUG-PFLICHT:** CSS Inspector für Z-Index Debugging

**Target:** `src/components/ui/StatusBadge.tsx`

### Perspectives
- **Critic:** Unsichtbare UI = User-Verwirrung
- **Architect:** Z-Index, Contrast, Accessibility

### Atomare Schritte
- [ ] 7.4.1: Badge Position analysieren
- [ ] 7.4.2: Z-Index korrigieren
- [ ] 7.4.3: Contrast verbessern
- [ ] 7.4.4: Accessibility Check

### DEBUG-PFLICHT nach Abschluss
- [ ] CSS Inspector Debugging dokumentieren
- [ ] Accessibility-Check dokumentieren
- [ ] Architektur-Update: CSS Docs

---

## ⏳ Task 7.5: BUG-009 RMB Context Menu

> ⚠️ **DEBUG-PFLICHT:** Context-aware Menu Items

**Target:** `src/core/ui/logic-graph/ContextMenu.tsx`
**Debug Flag:** `window.__DEBUG_CONTEXT_MENU__`

### Perspectives
- **Critic:** Falsches Menu = User-Frustration
- **Architect:** Context-aware Menu Items

### Atomare Schritte
- [ ] 7.5.1: Context Detection (Node vs Canvas vs Group)
- [ ] 7.5.2: Menu Items pro Context
- [ ] 7.5.3: Position Calculation
- [ ] 7.5.4: Test alle Contexts

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Context-Detection Flow dokumentieren
- [ ] Architektur-Update: UI Docs

---

## ⏳ Task 7.6: BUG-010 Save Dialog Wording

> ⚠️ **DEBUG-PFLICHT:** Dialog-Flow dokumentieren

**Target:** `src/components/dialogs/SaveDialog.tsx`

### Perspectives
- **Critic:** Unklare Dialoge = User-Fehler
- **Architect:** Clear CTAs, Consistent Wording

### Atomare Schritte
- [ ] 7.6.1: Dialog Text analysieren
- [ ] 7.6.2: CTAs verbessern (Save/Discard/Cancel)
- [ ] 7.6.3: Unsaved Changes Warning
- [ ] 7.6.4: Test

### DEBUG-PFLICHT nach Abschluss
- [ ] Dialog-Flow dokumentieren
- [ ] UX-Test Checkliste
- [ ] Architektur-Update: UI Docs

---

## 📊 Deliverables

| Bug | Target File | Status |
|-----|-------------|--------|
| BUG-005 | LogicGraphGroupService.ts | ⏳ |
| BUG-006 | CanvasSessionService.ts | ⏳ |
| BUG-007 | LogicGraphSelectionService.ts | ⏳ |
| BUG-008 | StatusBadge.tsx | ⏳ |
| BUG-009 | ContextMenu.tsx | ⏳ |
| BUG-010 | SaveDialog.tsx | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Bug-Fix Debug Flags
- **Main ToDo.md:** Line 3180+

---

*Extrahiert aus ToDo.md am 2025-12-03*
