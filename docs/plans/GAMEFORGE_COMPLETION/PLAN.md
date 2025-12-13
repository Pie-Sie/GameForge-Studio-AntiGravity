# GAMEFORGE_COMPLETION - Vollständige Fertigstellung

**Status:** PLANNING  
**Erstellt:** 2025-11-29  
**Geschätzte Dauer:** 40-50 Stunden (8-10 Arbeitstage)  
**Aktuelle Phase:** Phase 0 (Infrastruktur)

---

## Übersicht

Dieser Plan umfasst die vollständige Fertigstellung von GameForge Studio von 85% auf 100%.

**Ausgangslage (2025-11-29):**
- ✅ 327 TypeScript/TSX Dateien implementiert
- ✅ Core-Systems: 95% (Entity, Stat, Inventory, Equipment, Relation, Template, Task, Collision)
- 🔴 2 kritische Bugs blockieren Weiterentwicklung
- 🟡 5 mittlere Bugs im Backlog
- ❌ Drop & Reward System: 0%
- ❌ Progression & Achievement System: 20%
- ❌ Mod Publishing: 0%
- ❌ Planungs-Infrastruktur: Nicht vorhanden

**Ziel (nach Abschluss):**
- ✅ Alle Core-Systems 100%
- ✅ Alle kritischen Bugs behoben
- ✅ Mod Publishing System funktional
- ✅ Planungs-Infrastruktur etabliert

---

## Phasen-Übersicht (Nach 3-Perspektiven-Analyse)

| Phase | Name | Status | Geschätzte Zeit | Abhängigkeiten |
|-------|------|--------|-----------------|----------------|
| 0 | Infrastruktur & Kontext-Dateien | 📋 PLANNED | 2h | Keine |
| 1 | Kritische Bugs beheben | 📋 PLANNED | 5h | Phase 0 |
| 2 | Drop & Reward System | 📋 PLANNED | 8h | Phase 1 |
| 3 | Progression & Achievement System | 📋 PLANNED | 5h | Phase 2 |
| 4 | Mod-Export System (MVP) | 📋 PLANNED | 6h | Phase 2, 3 |
| 5 | Mod-Store UI (Local-Only MVP) | 📋 PLANNED | 5h | Phase 4 |
| 6 | Node-Reuse-Check-System | 📋 PLANNED | 4h | Phase 1 |
| 7 | Mittlere Bugs & Polish | 📋 PLANNED | 4h | Phase 1-6 |
| 8 | Dokumentation & Abschluss | 📋 PLANNED | 3h | Phase 1-7 |

**Änderungen durch 3-Perspektiven-Analyse:**
- ⚠️ Phase 4↔6 getauscht: Node-Reuse ist Nice-to-Have, Mod-Export ist Core (KRIT-008)
- ⚠️ Phase 5 (Mod-Export): MVP mit JSON statt .gfmod (OPP-006, -3h)
- ⚠️ Phase 6 (Mod-Store): Local-Only Mode als MVP (KRIT-005, -2h)
- ✅ Phase 3: XPBarWidget nutzt ProgressBarWidget (OPP-002, -2h)
- ✅ Gesamtzeit: 45h → 42h

---

## Phase 0: Infrastruktur & Kontext-Dateien

**Ziel:** Planungs-Infrastruktur gemäß PLANING PROTOCOL etablieren

**Schritte:**

### 0.0: ARCHITEKT-REQUIREMENTS (für alle Phasen)
- [ ] Debug-Logging Standard definieren: `[NAMESPACE] message`
- [ ] `window.GameForgeDebug` Global Registry Setup
- [ ] EVENT_CATALOG.md Template erstellen

### 0.1: ARCH_MANIFEST.json erstellen
- [ ] Service-Landkarte für alle 25+ Services
- [ ] Entry Points dokumentieren
- [ ] Dependencies zwischen Services mappen

### 0.2: DATA_FLOW_MAP.md erstellen
- [ ] Node Creation Flow dokumentieren
- [ ] Widget Rendering Flow dokumentieren
- [ ] EventBus Communication Flows dokumentieren
- [ ] Drop/Reward Flow skizzieren (für Phase 2)

### 0.3: INTERFACE_CONTRACTS.d.ts erstellen
- [ ] LayerItem Interface
- [ ] EventPayload Interface
- [ ] Drop-related Interfaces (für Phase 2)

### 0.4: DEBUG_TRIGGER_REGISTRY.json erstellen
- [ ] Bestehende Debug-Triggers sammeln
- [ ] Test-Commands dokumentieren

### 0.5: EVENT_CATALOG.md erstellen (NEU - ARCH-004)
- [ ] Alle bestehenden EventBus Events dokumentieren
- [ ] Placeholder für Phase 2/3 Events

**Zeitschätzung:** 2 Stunden  
**Deliverables:** 5 Kontext-Dateien erstellt

---

## Phase 1: Kritische Bugs beheben

**Ziel:** Alle CRITICAL Bugs aus TODO.md beheben

**Schritte:**

### 1.0: KRITIKER-MITIGATION (KRIT-004)
- [ ] 30min Debug-Session für BUG-001 VOR Fix
- [ ] Root Cause verifizieren (Self-Manifest oder anderes?)
- [ ] Findings dokumentieren

### 1.1: BUG-WIDGET-002 - Widget Drop broken
- [ ] Drop-Handler in UIEditorPanel.tsx analysieren
- [ ] console.log in handleDrop hinzufügen
- [ ] Registry-Integration bei Drop prüfen
- [ ] Self-Manifest Migration Konflikt identifizieren
- [ ] Fix implementieren
- [ ] Test: Widget auf Canvas droppen

### 1.2: BUG-AR-001 - Asset Registry Database Sync
- [ ] Appwrite Collection `ASSET_REGISTRY` Schema erstellen
- [ ] `syncToDatabase()` Funktion implementieren
- [ ] EventBus Integration: `asset:registered` → Database Sync
- [ ] Test: Asset erstellen → Datenbank prüfen

### 1.3: OPPORTUNIST-QUICK-WIN (OPP-007)
- [ ] BUG-007 RMB Context Menu fixen (~15min)
- [ ] onContextMenu Handler in LayersPanel.tsx hinzufügen

### 1.4: Rollback-Checkpoint
- [ ] `git checkout -b phase-1-backup && git commit -m "Phase 1 complete"`

**Zeitschätzung:** 5 Stunden  
**Deliverables:** 3 Bugs gefixt, Tests bestanden

---

## Phase 2: Drop & Reward System

**Ziel:** Vollständiges Drop-System für Launcher ↔ Mod Communication

**Referenz:** MASTERPLAN-TODO.md Section 1.9

**Schritte:**

### 2.0: ARCHITEKT-REQUIREMENTS
- [ ] Error Boundary für DropTableEditorWidget
- [ ] Debug Registry: `window.DropDebug = { rollTest(), getTable(), listTables() }`
- [ ] data-testid für alle UI-Elemente
- [ ] Events in EVENT_CATALOG.md dokumentieren

### 2.1: KRITIKER-MITIGATION (KRIT-001) - Event-Catalog ZUERST
- [ ] Drop-Events definieren BEVOR Code geschrieben wird:
  - `drop:table-created` | `drop:rolled` | `drop:reward-sent`
- [ ] Cross-Mod Event Format spezifizieren

### 2.2: Database Schema
- [ ] DROP_TABLES Collection erstellen
  - dropTableId, drops[], weights[], conditions[]
- [ ] LAUNCHER_DROP_RULES Collection erstellen
  - ruleId, modId, triggerEvent, dropTableRef
- [ ] Migrations-Script mit Rollback (KRIT-003)

### 2.3: DropManager Core
- [ ] `src/core/drop/DropManager.ts` erstellen
  - rollDrop(tableId) → Item[]
  - registerDropTable(config)
  - EventBus Integration
- [ ] Debug-Logging: `[DROP] Rolling table: ${tableId}`

### 2.4: Drop Nodes
- [ ] `CreateDropTableNode.ts` - Drop Table konfigurieren
- [ ] `RollDropNode.ts` - Drop ausführen
- [ ] `SendRewardToLauncherNode.ts` - Cross-Mod Communication

### 2.5: Drop UI (OPP-001: InventoryManager wiederverwenden)
- [ ] `DropTableEditorWidget.tsx` - Visuelle Drop-Konfiguration
- [ ] Probability Preview (kann Inventory-Grid-Logik nutzen)

### 2.6: Task → Drop Integration
- [ ] `CompleteTaskNode.ts` triggert `RollDropNode`
- [ ] EventBus: `task:completed` → `drop:roll`

### 2.7: Test-Checkliste (KRIT-006)
- [ ] Drop Table erstellen → Speichern → Laden
- [ ] Drop rollen → Items korrekt
- [ ] EventBus Events feuern korrekt
- [ ] Debug Registry funktioniert

**Zeitschätzung:** 8 Stunden  
**Deliverables:** DropManager, 3 Nodes, 1 Widget, DB Schema, Debug Registry

---

## Phase 3: Progression & Achievement System

**Ziel:** XP, Level, Achievements für Gamification

**Referenz:** MASTERPLAN-TODO.md Section 1.10

**Schritte:**

### 3.0: ARCHITEKT-REQUIREMENTS
- [ ] Error Boundary für Progression Widgets
- [ ] Debug Registry: `window.ProgressionDebug = { addXP(), setLevel(), exportState() }`
- [ ] data-testid für alle UI-Elemente
- [ ] Events in EVENT_CATALOG.md dokumentieren

### 3.1: Database Schema
- [ ] ACHIEVEMENT_DEFINITIONS Collection
- [ ] USER_ACHIEVEMENTS Collection
- [ ] USER_PROGRESSION Collection (XP, Level)
- [ ] Migrations-Script mit Rollback

### 3.2: ProgressionManager Core
- [ ] `src/core/progression/ProgressionManager.ts`
  - addXP(userId, amount)
  - checkLevelUp() → LevelUpEvent
  - getLevel(userId) → number
- [ ] Debug-Logging: `[PROGRESSION] XP added: ${amount}, new total: ${total}`

### 3.3: Achievement System (KRIT-007: Klare Interface-Abgrenzung)
- [ ] `src/core/progression/AchievementManager.ts`
  - registerAchievement(config)
  - checkProgress(userId, achievementId)
  - unlock(userId, achievementId)
- [ ] Interface-Abgrenzung dokumentieren:
  - ProgressionManager: NUR XP/Level
  - AchievementManager: NUR Achievements (NUTZT ProgressionManager für Level-Checks)

### 3.4: Progression Nodes
- [ ] `AddXPNode.ts` - XP hinzufügen
- [ ] `CheckLevelNode.ts` - Level abfragen
- [ ] `UnlockAchievementNode.ts` - Achievement freischalten
- [ ] `OnLevelUpNode.ts` - Event Trigger

### 3.5: Progression Widgets (OPP-002: ProgressBarWidget wiederverwenden!)
- [ ] `XPBarWidget.tsx` - **WRAPS ProgressBarWidget** (kein neuer Code!)
- [ ] `LevelDisplayWidget.tsx` - Level Anzeige
- [ ] `AchievementBadgeWidget.tsx` - Achievement Icons

### 3.6: OPP-003: Toast-Notification bei Achievement
- [ ] Achievement Unlock → Toast anzeigen
- [ ] Prüfen ob ToastService existiert (sonst Skip)

### 3.7: Test-Checkliste
- [ ] XP hinzufügen → Level steigt
- [ ] Level-Up Event feuert
- [ ] Achievement Unlock funktioniert
- [ ] Widgets zeigen korrekte Daten

**Zeitschätzung:** 5 Stunden (dank OPP-002: -2h)  
**Deliverables:** 2 Manager, 4 Nodes, 3 Widgets, DB Schema

---

## Phase 4: Mod-Export System (MVP)

**Ziel:** Mods als Package exportieren (MVP: JSON Format)

**Referenz:** MASTERPLAN-TODO.md Section 3.1

**Änderung durch KRIT-002 + OPP-006:** MVP mit JSON statt komplexem .gfmod

**Schritte:**

### 4.0: ARCHITEKT-REQUIREMENTS
- [ ] Error Boundary für Export Wizard
- [ ] Debug Registry: `window.ModDebug = { validatePackage(), listDependencies() }`
- [ ] data-testid für alle UI-Elemente

### 4.1: Export Format Definition (OPP-006: JSON MVP)
- [ ] `gameforge-mod.json` Schema definieren (statt .gfmod ZIP)
- [ ] manifest.json Schema
- [ ] Dependency Declaration Format
- [ ] **SPÄTER (v2):** .gfmod ZIP-Package

### 4.2: ModPackager Service (Vereinfacht)
- [ ] `src/core/mod/ModPackagerService.ts`
  - collectAssets(modId) → AssetList
  - generateManifest() → manifest.json
  - exportToJSON() → gameforge-mod.json
- [ ] **SPÄTER (v2):** resolveDependencies(), package()

### 4.3: Export UI (Vereinfacht)
- [ ] Export Button in Asset Editor
- [ ] Download als JSON
- [ ] **SPÄTER (v2):** Export Wizard mit Dependency Review

### 4.4: Test-Checkliste
- [ ] Asset exportieren → JSON valide
- [ ] JSON re-importieren → Asset funktioniert
- [ ] Manifest enthält alle Metadaten

**Zeitschätzung:** 6 Stunden  
**Deliverables:** ModPackagerService, Export UI, JSON Format

---

## Phase 5: Mod-Store UI (Local-Only MVP)

**Ziel:** End-User Mod-Installation (Local-Only als MVP)

**Referenz:** MASTERPLAN-TODO.md Section 3.2

**Änderung durch KRIT-005:** Local-Only Mode, kein Backend erforderlich

**Schritte:**

### 5.0: ARCHITEKT-REQUIREMENTS
- [ ] Error Boundary für Mod Store
- [ ] data-testid für alle UI-Elemente

### 5.1: Store Browse UI (OPP-004: "Coming Soon" für Remote)
- [ ] `ModStorePage.tsx` - Hauptseite
- [ ] "Local Mods" Tab (funktional)
- [ ] "Online Store" Tab → "Coming Soon" Placeholder

### 5.2: Local Import
- [ ] JSON-Datei auswählen (File Picker)
- [ ] Mod validieren
- [ ] In LocalStorage/IndexedDB speichern

### 5.3: ModInstaller Service (Local-Only)
- [ ] `src/core/mod/ModInstallerService.ts`
  - importFromJSON(file) → Mod
  - listInstalledMods() → Mod[]
  - uninstall(modId)
- [ ] **SPÄTER (v2):** download(), update()

### 5.4: Installed Mods Management
- [ ] Installed Mods List
- [ ] Enable/Disable Toggle
- [ ] Uninstall Option

### 5.5: Test-Checkliste
- [ ] JSON importieren → Mod installiert
- [ ] Mod aktivieren/deaktivieren
- [ ] Mod deinstallieren

**Zeitschätzung:** 5 Stunden  
**Deliverables:** Store UI (Local), ModInstallerService, Management UI

---

## Phase 6: Node-Reuse-Check-System

**Ziel:** Verhindern dass redundante Nodes erstellt werden

**Referenz:** MASTERPLAN-TODO.md Section 2.3

**Hinweis:** Diese Phase ist Nice-to-Have und wurde nach hinten verschoben (KRIT-008)

**Schritte:**

### 6.0: ARCHITEKT-REQUIREMENTS
- [ ] Debug Registry: `window.SimilarityDebug = { checkSimilarity(), getMatches() }`

### 6.1: API-Spezifikation (OPP-005: Node-Registry nutzen)
- [ ] `NodeSimilarityService.ts` Interface definieren
- [ ] Similarity-Score Algorithmus (0-100%)
- [ ] Threshold für "identisch" festlegen (>90%)
- [ ] **Basis:** Bestehende NodeRegistry für Node-Metadaten

### 6.2: Similarity-Algorithmus
- [ ] Node Input/Output Matching
- [ ] Logic Pattern Recognition (vereinfacht)
- [ ] Name/Description Fuzzy Match

### 6.3: Studio Integration
- [ ] Bei Node-Erstellung: Similarity Check
- [ ] Warnung wenn ähnliche Node existiert
- [ ] "Existing Node verwenden" Option

### 6.4: Test-Checkliste
- [ ] Identische Node erstellen → Warnung
- [ ] Ähnliche Node erstellen → Suggestion
- [ ] Unterschiedliche Node erstellen → Keine Warnung

**Zeitschätzung:** 4 Stunden  
**Deliverables:** NodeSimilarityService, UI Integration

---

## Phase 7: Mittlere Bugs & Polish

**Ziel:** Alle mittleren Bugs aus TODO.md beheben

**Schritte:**

### 7.1: Logic Graph Bugs
- [ ] BUG-LG-010: Nested Groups Reload
- [ ] BUG-LG-014: Canvas Clear Bug
- [ ] BUG-LG-022: Shift+LMB Range-Select
- [ ] BUG-LG-ARCH-3-1: Status-Badge nicht sichtbar
- [ ] BUG-LG-ARCH-3-2: RMB Context Menu

### 7.2: UI Bugs
- [ ] BUG-SAVE-001: Save Dialog Wording

### 7.3: Performance Polish
- [ ] Lazy Loading für Mod-Store
- [ ] Caching für häufige Queries

**Zeitschätzung:** 4-6 Stunden  
**Deliverables:** 6 Bugs gefixt

---

## Phase 8: Dokumentation & Abschluss

**Ziel:** Projekt vollständig dokumentieren

**Schritte:**

### 8.1: System-Dokumentation
- [ ] DROP_SYSTEM.md
- [ ] PROGRESSION_SYSTEM.md
- [ ] MOD_PUBLISHING.md

### 8.2: Kontext-Dateien Finalisieren
- [ ] ARCH_MANIFEST.json mit neuen Services
- [ ] DATA_FLOW_MAP.md mit neuen Flows
- [ ] INTERFACE_CONTRACTS.d.ts mit neuen Interfaces
- [ ] DEBUG_TRIGGER_REGISTRY.json mit neuen Triggers

### 8.3: MASTERPLAN-TODO.md Finalisieren
- [ ] Alle Phasen auf ✅ DONE setzen
- [ ] Progress auf 100% aktualisieren

### 8.4: TODO.md Cleanup
- [ ] Erledigte Tasks entfernen
- [ ] Archiv aktualisieren

**Zeitschätzung:** 2-4 Stunden  
**Deliverables:** Vollständige Dokumentation

---

## Kontext-Dateien Status

- [ ] ARCH_MANIFEST.json erstellt (Phase 0)
- [ ] DATA_FLOW_MAP.md erstellt (Phase 0)
- [ ] INTERFACE_CONTRACTS.d.ts erstellt (Phase 0)
- [ ] DEBUG_TRIGGER_REGISTRY.json erstellt (Phase 0)

---

## Verknüpfter Bug-Tracker

→ Siehe `BUG_TRACKER.md`

---

## Risiken & Mitigations

| Risiko | Wahrscheinlichkeit | Impact | Mitigation |
|--------|-------------------|--------|------------|
| Drop System komplexer als erwartet | MITTEL | HOCH | Einfache Version first, Erweiterung später |
| Cross-Mod Communication scheitert | NIEDRIG | KRITISCH | Fallback: Nur Single-Mod Support |
| Mod-Store Backend nicht bereit | MITTEL | MITTEL | Local-Only Mode als Fallback |
| Bug-Fixes dauern länger | HOCH | MITTEL | Buffer-Zeit eingeplant |

---

## Abhängigkeitsdiagramm (Aktualisiert nach Analyse)

```
Phase 0 (Infrastruktur)
    ↓
Phase 1 (Kritische Bugs + OPP-007) ←─────────────────┐
    ↓                                                 │
    ├──→ Phase 6 (Node-Reuse) [Nice-to-Have]         │
    ↓                                                 │
Phase 2 (Drop System) ←───────────────────────────────┤
    ↓                                                 │
Phase 3 (Progression) [OPP-002: -2h]                 │
    ↓                                                 │
Phase 4 (Mod-Export MVP) [OPP-006: JSON statt ZIP]   │
    ↓                                                 │
Phase 5 (Mod-Store Local) [KRIT-005: Local-Only]     │
    ↓                                                 │
Phase 7 (Mittlere Bugs) ─────────────────────────────┘
    ↓
Phase 8 (Dokumentation)
```

---

## 🔍 3-PERSPEKTIVEN-ANALYSE ERGEBNISSE

### Kritiker-Findings (KRIT-001 bis KRIT-008)

| ID | Finding | Mitigation | Eingebaut in |
|----|---------|------------|--------------|
| KRIT-001 | Keine API-Spec für Cross-Mod | Event-Catalog ZUERST | Phase 2.1 |
| KRIT-002 | Mod-Export Zeitschätzung unrealistisch | MVP mit JSON | Phase 4 |
| KRIT-003 | Keine Rollback bei DB Changes | Migrations-Scripts | Phase 2.2, 3.1 |
| KRIT-004 | BUG-001 Root Cause unklar | Debug-Session VOR Fix | Phase 1.0 |
| KRIT-005 | Mod-Store setzt Backend voraus | Local-Only MVP | Phase 5 |
| KRIT-006 | Keine Tests definiert | Test-Checkliste pro Phase | Alle Phasen |
| KRIT-007 | Manager-Overlap | Interface-Abgrenzung | Phase 3.3 |
| KRIT-008 | Node-Reuse vor Mod-Export falsch | Phasen getauscht | Phase 4↔6 |

### Opportunist-Quick-Wins (OPP-001 bis OPP-007)

| ID | Quick-Win | Ersparnis | Eingebaut in |
|----|-----------|-----------|--------------|
| OPP-001 | Drop-Preview nutzt InventoryManager | +0min ROI | Phase 2.5 |
| OPP-002 | XPBar wraps ProgressBar | -2h | Phase 3.5 |
| OPP-003 | Achievement → Toast | +15min | Phase 3.6 |
| OPP-004 | Mod-Store "Coming Soon" | -4h | Phase 5.1 |
| OPP-005 | Similarity nutzt NodeRegistry | +0min ROI | Phase 6.1 |
| OPP-006 | JSON statt .gfmod MVP | -3h | Phase 4 |
| OPP-007 | RMB Context Menu schnell fixen | +15min | Phase 1.3 |

### Architekt-Requirements (ARCH-001 bis ARCH-004)

| ID | Requirement | Scope | Eingebaut in |
|----|-------------|-------|--------------|
| ARCH-001 | Drop Debug Registry | Phase 2 | Phase 2.0 |
| ARCH-002 | Progression State Snapshot | Phase 3 | Phase 3.0 |
| ARCH-003 | Mod Package Validator | Phase 4 | Phase 4.0 |
| ARCH-004 | EventBus Event-Log | Global | Phase 0.5 |

---

## Konsistenz-Matrix (ARCHITEKT)

| Phase | Kritiker-Mitigation | Opportunist-QuickWin | Architekt-Requirement |
|-------|---------------------|----------------------|-----------------------|
| 0 | - | - | Debug Registry Setup, EVENT_CATALOG |
| 1 | KRIT-004 Debug-Session | OPP-007 RMB Menu | Rollback Checkpoint |
| 2 | KRIT-001 Event-Catalog, KRIT-003 Migrations | OPP-001 InventoryManager | Error Boundary, DropDebug |
| 3 | KRIT-007 Interface-Abgrenzung | OPP-002 ProgressBar, OPP-003 Toast | Error Boundary, ProgressionDebug |
| 4 | KRIT-002 JSON MVP | OPP-006 JSON statt ZIP | Error Boundary, ModDebug |
| 5 | KRIT-005 Local-Only | OPP-004 Coming Soon | Error Boundary |
| 6 | - | OPP-005 NodeRegistry | SimilarityDebug |
| 7 | - | - | data-testid nachträglich |
| 8 | - | - | Arch-Doc Finalize |

---

**Letztes Update:** 2025-11-29  
**Nächster Schritt:** Phase 0.1 - ARCH_MANIFEST.json erstellen
