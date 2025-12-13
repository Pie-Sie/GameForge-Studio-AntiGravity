# 📋 Phase 3: Progression System (11h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 FEATURE
**Referenz:** `docs/workflows/DEVELOPMENT_PROTOCOL.md`, `docs/workflows/SELF_VALIDATION_PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 3.1 | Database Schema | ⏳ PENDING | 2h |
| 3.2 | ProgressionManager Service | ⏳ PENDING | 3h |
| 3.3 | AchievementManager Service | ⏳ PENDING | 2h |
| 3.4 | Progression Nodes | ⏳ PENDING | 2h |
| 3.5 | Progression Widgets | ⏳ PENDING | 2h |

**Gesamt:** 11h

---

## ⏳ Task 3.1: Database Schema

> ⚠️ **DEBUG-PFLICHT:** Progression-Events mit Debug-Logging!

**Target:** `scripts/migrations/create-progression-tables.ts`

### Perspectives
- **Critic:** XP ohne Level-Cap = Overflow-Bugs
- **Architect:** Exponential Curve, Achievement Tracking

### Atomare Schritte
- [ ] 3.1.1: ACHIEVEMENT_DEFINITIONS Schema
- [ ] 3.1.2: USER_ACHIEVEMENTS Schema
- [ ] 3.1.3: USER_PROGRESSION Schema
- [ ] 3.1.4: Migration Script
- [ ] 3.1.5: Seed Data

### DEBUG-PFLICHT nach Abschluss
- [ ] Migration-Log: `[Migration] Progression tables created`
- [ ] Schema dokumentieren in `DATABASE_SCHEMA.md`
- [ ] Architektur-Update: `INTERFACE_CONTRACTS.d.ts` → Progression Interfaces

---

## ⏳ Task 3.2: ProgressionManager Service

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/progression/ProgressionManager.ts`
**Debug Flag:** `window.__DEBUG_PROGRESSION__`
**Trigger Flag:** `window.__TRIGGER_PROGRESSION__`

### Perspectives
- **Critic:** XP-Manipulation = Cheating
- **Architect:** Server-Side Validation, StatManager Integration

### Atomare Schritte
- [ ] 3.2.1: ProgressionManager.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 3.2.2: addXP(entityId, amount) implementieren
- [ ] 3.2.3: getLevel(entityId): number implementieren
- [ ] 3.2.4: XP Curve (exponential) implementieren
- [ ] 3.2.5: EventBus Integration (progression:level-up)
- [ ] 3.2.6: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Progression] addXP(entity, amount) → newLevel`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`

---

## ⏳ Task 3.3: AchievementManager Service

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/progression/AchievementManager.ts`
**Debug Flag:** `window.__DEBUG_ACHIEVEMENTS__`
**Trigger Flag:** `window.__TRIGGER_ACHIEVEMENTS__`

### Perspectives
- **Critic:** Achievements ohne Unlock-Condition = sinnlos
- **Architect:** Condition-based Unlocking, EventBus Triggers

### Atomare Schritte
- [ ] 3.3.1: AchievementManager.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 3.3.2: unlock(achievementId) implementieren
- [ ] 3.3.3: checkConditions() Event Listener
- [ ] 3.3.4: getUnlocked(entityId) implementieren
- [ ] 3.3.5: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Achievement] unlock(id) → success`
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`

---

## ⏳ Task 3.4: Progression Nodes

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + Node Manifests

**Target:** `src/core/graph/nodes/progression/`
**Debug Flag:** `window.__DEBUG_NODE_PROGRESSION__`

### Perspectives
- **Critic:** Nodes ohne Error Handling = stille Fehler
- **Architect:** Standard NodeBase Pattern mit Outputs

### Atomare Schritte
- [ ] 3.4.1: AddXPNode.ts
- [ ] 3.4.2: CheckLevelNode.ts
- [ ] 3.4.3: UnlockAchievementNode.ts
- [ ] 3.4.4: OnLevelUpNode.ts (Event Node)
- [ ] 3.4.5: Node Manifests registrieren

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW pro Node
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Node Manifests in Registry

---

## ⏳ Task 3.5: Progression Widgets

> ⚠️ **DEBUG-PFLICHT:** Widget mit Debug State Tracking

**Target:** `src/components/widgets/`
**Debug Flag:** `window.__DEBUG_WIDGET_PROGRESSION__`

### Perspectives
- **Critic:** Widgets ohne Animation = langweilig
- **Architect:** Animierte XP Bar, Level Display

### Atomare Schritte
- [ ] 3.5.1: XPBarWidget.tsx
- [ ] 3.5.2: LevelDisplayWidget.tsx
- [ ] 3.5.3: AchievementBadgeWidget.tsx
- [ ] 3.5.4: Widget Manifests
- [ ] 3.5.5: CSS Animationen

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Widget Registry Entries
- [ ] Architektur-Update: Widget Registry

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `ProgressionManager.ts` | ⏳ |
| Service | `AchievementManager.ts` | ⏳ |
| Node | `AddXPNode.ts` | ⏳ |
| Node | `CheckLevelNode.ts` | ⏳ |
| Node | `UnlockAchievementNode.ts` | ⏳ |
| Node | `OnLevelUpNode.ts` | ⏳ |
| Widget | `XPBarWidget.tsx` | ⏳ |
| Widget | `LevelDisplayWidget.tsx` | ⏳ |
| Widget | `AchievementBadgeWidget.tsx` | ⏳ |
| Collection | `ACHIEVEMENT_DEFINITIONS` | ⏳ |
| Collection | `USER_ACHIEVEMENTS` | ⏳ |
| Collection | `USER_PROGRESSION` | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Progression-System Debug Flags
- **Main ToDo.md:** Line 2600+

---

*Extrahiert aus ToDo.md am 2025-12-03*
