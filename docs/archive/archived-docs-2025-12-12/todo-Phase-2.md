# 📋 Phase 2: Drop & Reward System - MULTI-DATABASE AWARE (14h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 FEATURE
**Abhängigkeiten:** ✅ Phase 1.5 (Asset Foundation + Multi-Database System)
**Masterplan-Referenz:** 📖 `docs/MASTERPLAN.md` (Phase 1.4-1.5: Drop & Reward System)
**Letztes Update:** 2025-12-06 (Multi-Database Kontext hinzugefügt)

> **⚠️ ARCHITEKTUR-HINWEIS:**
> Drop-Tables werden in der **Template-Admin-Datenbank** gespeichert, NICHT zentral!
> Jedes Template hat eigene Drop-Rules. Cross-Mod-Drops funktionieren über Launcher-Bridge.

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 2.1 | Database Schema (Template-DB) | ⏳ PENDING | 3h |
| 2.2 | DropManager Service | ⏳ PENDING | 4h |
| 2.3 | Drop Nodes | ⏳ PENDING | 4h |
| 2.4 | DropTableEditorWidget | ⏳ PENDING | 3h |

**Gesamt:** 14h

**Neue Anforderungen durch Multi-DB:**
- DROP_TABLES Collection wird in Template-Admin-DB gespeichert
- Cross-Mod-Drops erfordern Launcher-Bridge (siehe Phase 3.4)

---

## ⏳ Task 2.1: Database Schema

> ⚠️ **DEBUG-PFLICHT:** Migration-Scripts mit Debug-Logging versehen!

**Target:** `scripts/migrations/create-drop-tables.ts`

### Architektur-Kontext
Lies folgende Dateien VOR der Umsetzung:
- `docs/architecture/ARCH_MANIFEST.json`
- `docs/architecture/DATA_FLOW_MAP.md`
- `docs/architecture/INTERFACE_CONTRACTS.d.ts`
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`

### Perspectives
- **Critic:** Drop Tables ohne Gewichtung = unfaire Drops
- **Architect:** Normalisierte Tabellen für Drop Pools und Rules

### Atomare Schritte
- [ ] 2.1.1: DROP_TABLES Collection Schema definieren (Template-Admin-DB!)
- [ ] 2.1.2: LAUNCHER_DROP_RULES Collection Schema definieren (GameForge User-DB)
- [ ] 2.1.3: Migration Script erstellen (Multi-DB Support via DatabaseConfigService)
- [ ] 2.1.4: Seed Data für Tests (pro Template-DB isoliert)
- [ ] 2.1.5: Dokumentation: Wie Drop-Tables zwischen Templates NICHT geteilt werden

### DEBUG-PFLICHT nach Abschluss
- [ ] Migration-Log: `[Migration] DROP_TABLES created`
- [ ] Schema in `DATABASE_SCHEMA.md` dokumentieren
- [ ] Architektur-Update: `INTERFACE_CONTRACTS.d.ts` → DropTable Interface

---

## ⏳ Task 2.2: DropManager Service

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/drop/DropManager.ts`
**Debug Flag:** `window.__DEBUG_DROP_MANAGER__`
**Trigger Flag:** `window.__TRIGGER_DROP_MANAGER__`

### Perspectives
- **Critic:** Drops ohne Randomness-Audit = exploitbar
- **Architect:** Weighted Random mit Pity-System

### Atomare Schritte
- [ ] 2.2.1: DropManager.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 2.2.2: getDropTable(tableId) implementieren
- [ ] 2.2.3: rollDrop(tableId): DropResult implementieren
- [ ] 2.2.4: Weighted Random Algorithmus
- [ ] 2.2.5: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW im File-Header
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `INTERFACE_CONTRACTS.d.ts`

---

## ⏳ Task 2.3: Drop Nodes

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Node Manifests

**Target:** `src/core/graph/nodes/drop/`
**Debug Flag:** `window.__DEBUG_NODE_DROP__`

### Perspectives
- **Critic:** Nodes ohne Validation = Graph-Fehler
- **Architect:** Standard NodeBase Pattern

### Atomare Schritte
- [ ] 2.3.1: CreateDropTableNode.ts
- [ ] 2.3.2: RollDropNode.ts
- [ ] 2.3.3: SendRewardToLauncherNode.ts
- [ ] 2.3.4: Node Manifests registrieren
- [ ] 2.3.5: Integration Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW pro Node
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Node Manifests in Registry

---

## ⏳ Task 2.4: DropTableEditorWidget

> ⚠️ **DEBUG-PFLICHT:** Widget mit Debug State Tracking

**Target:** `src/components/widgets/DropTableEditorWidget.tsx`
**Debug Flag:** `window.__DEBUG_WIDGET_DROP_EDITOR__`

### Perspectives
- **Critic:** Editor ohne Preview = schlechte UX
- **Architect:** Drag-and-Drop für Drop-Items

### Atomare Schritte
- [ ] 2.4.1: Widget Grundstruktur
- [ ] 2.4.2: Drop Item List mit Weights
- [ ] 2.4.3: Add/Remove Items
- [ ] 2.4.4: Preview/Test Roll
- [ ] 2.4.5: Widget Manifest

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Widget Registry Entry
- [ ] Architektur-Update: `ARCH_MANIFEST.json`

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `src/core/drop/DropManager.ts` | ⏳ |
| Node | `CreateDropTableNode.ts` | ⏳ |
| Node | `RollDropNode.ts` | ⏳ |
| Node | `SendRewardToLauncherNode.ts` | ⏳ |
| Widget | `DropTableEditorWidget.tsx` | ⏳ |
| Collection | `DROP_TABLES` | ⏳ |
| Collection | `LAUNCHER_DROP_RULES` | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Drop-System Debug Flags
- **Main ToDo.md:** Line 2450+

---

*Extrahiert aus ToDo.md am 2025-12-03*
