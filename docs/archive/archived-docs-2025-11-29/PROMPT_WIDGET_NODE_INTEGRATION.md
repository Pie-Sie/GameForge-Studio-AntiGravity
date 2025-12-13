# PROMPT: Widget-Node Integration Development

Verwende diesen Prompt um strukturiert an der Widget-Node Integration zu arbeiten.

---

## 🎯 Kontext

Ich entwickle ein Widget-System für GameForge Studio, bei dem:
- **Widgets** (UI) mit **Nodes** (Logic) über **EventBus** kommunizieren
- System sowohl für Games als auch Self-Organization Tools funktioniert
- Externe Entwickler nach klaren Richtlinien Widgets entwickeln können

---

## 📋 Aktuelle Situation

**Dokumente:**
- `Tasks/WIDGET_NODE_INTEGRATION_ROADMAP.md` - Gesamtplan (4 Phasen, 12 Widgets)
- `WIDGET_DEVELOPMENT_GUIDELINES.md` - Richtlinien (wird entwickelt)
- `Tasks/PHASE1_01_CLICK_COUNTER_WIDGET.md` - Erste konkrete Task

**Status:**
- Phase 1, Task 1: ClickCounterWidget + IncrementCounterNode
- Subtasks 1.1-1.5: Implementation
- Ziel: Basis-Mechanismus etablieren

---

## 🚀 Aufgabe

Implementiere **ClickCounterWidget** + **IncrementCounterNode** nach den Spezifikationen in:
- `Tasks/PHASE1_01_CLICK_COUNTER_WIDGET.md`

**Fokus:**
1. Erstelle Node (`src/core/graph/nodes/IncrementCounterNode.ts`)
2. Erstelle Widget (`src/core/ui/widgets/ClickCounterWidget.tsx`)
3. Registriere beide (Manifests + componentRegistry)
4. Teste Kommunikation (Widget ↔ EventBus ↔ Node)

---

## ✅ Definition of Done

- [ ] Node implementiert (increment, reset, cleanup)
- [ ] Widget implementiert (display, buttons, EventBus)
- [ ] Node Manifest Eintrag (`node-manifest.json`)
- [ ] Widget Manifest Eintrag (DB: WIDGETS)
- [ ] Widget registriert in `componentRegistry`
- [ ] Funktioniert im Windows Editor
- [ ] Tests geschrieben
- [ ] Code reviewed

---

## 🔄 Nach Completion

**Dokumentiere Learnings in:**
- `WIDGET_DEVELOPMENT_GUIDELINES.md` (Section: Learnings)

**Erstelle nächste Task:**
- `Tasks/PHASE1_02_TOGGLE_SWITCH_WIDGET.md`

**Update Roadmap:**
- Phase 1, Task 1: Status → ✅ Complete

---

## 📝 Notizen

- EventBus Pattern: `node:<action>:<nodeId>`
- Cleanup immer implementieren (Memory Leaks vermeiden)
- Widget zeigt Warning wenn `nodeId` fehlt
- State liegt im Node, nicht im Widget
