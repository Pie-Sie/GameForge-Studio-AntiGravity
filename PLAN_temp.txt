# GAMEFORGE_COMPLETION V2 - Vollständige 3-Perspektiven-Analyse

**Status:** ✅ PLANNING COMPLETE (inkl. GraphExecutor Mini-Analyse)  
**Erstellt:** 2025-11-29  
**Version:** 2.5 (Final - Bereit für Implementierung)  
**Geschätzte Dauer:** ~123 Stunden (~15.5 Arbeitstage à 8h)  
**Aktuelle Phase:** Bereit für Phase -0.1 (GraphExecutor)

---

## 📊 EXECUTIVE SUMMARY

```
┌─────────────────────────────────────────────────────────────────────┐
│                    ANALYSE-ÜBERSICHT                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  📋 KRITIKER (10 Runden)                                           │
│     └─ 30 Findings: 5 Critical, 10 High, 15 Medium                 │
│     └─ Haupterkenntnis: Plan zu optimistisch, +78h nötig           │
│                                                                     │
│  🏗️ ARCHITEKT (10 Runden)                                          │
│     └─ 42 Findings: 6 Critical, 18 High, 18 Medium                 │
│     └─ Haupterkenntnis: Testabdeckung 7%, Debug-Chaos              │
│                                                                     │
│  💡 OPPORTUNIST (25 Runden)                                         │
│     └─ 50 Findings: 6 Quick-Wins, 6 Synergien                      │
│     └─ Haupterkenntnis: -21h durch existierende Assets             │
│                                                                     │
│  📈 GESAMT                                                          │
│     └─ 122 + 15 GraphExecutor = 137 Findings integriert            │
│     └─ Original: 42h → V2: 130h → Nach QuickWins: 109h → +14h GE  │
│     └─ 16 Phasen (-0.1 → 0 → 0.5 → 0.6 → 0.7 → 0.8 → 0.9 → 1-8)  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## ⚠️ KRITISCHE ERKENNTNISSE DER KRITIKER-ANALYSE

**30 Findings in 10 Runden identifiziert - Plan muss GRUNDLEGEND überarbeitet werden:**

### 🔴 KRITISCHE BLOCKER (5)
| ID | Finding | Impact |
|----|---------|--------|
| KRIT-004 | **Kein Microservice-Konzept!** 327 Dateien als Monolith | Skalierbarkeit, Wartbarkeit |
| KRIT-007 | **5 neue DB-Collections ohne Migration-Strategie** | Datenverlust-Risiko |
| KRIT-010 | **"Launcher" existiert nicht!** Cross-Mod-Plan basiert auf Phantom | Feature unmöglich |
| KRIT-016 | **Keine automatisierten Tests** | Regression-Risiko |
| KRIT-028 | **Strikt sequentieller Plan** | Kein Fallback bei Fehlschlag |

### 🟠 SCHWERE PROBLEME (15)
- Zeitschätzungen um Faktor 2-3 zu niedrig
- EventBus wird zum Bottleneck
- Keine API-Versioning-Strategie
- Cross-Mod Security fehlt
- Bug-Root-Causes nur Vermutungen
- Keine E2E-Tests
- Performance-Risiken bei Scale
- UX-Spezifikationen fehlen
- Template-Admin-Onboarding fehlt
- Keine Parallelisierbarkeit

---

## NEUE PHASEN-STRUKTUR (Nach Kritiker-Analyse + GraphExecutor)

| Phase | Name | Zeit | Änderung |
|-------|------|------|----------|
| **-0.1** | **🔴 GraphExecutor (Runtime Engine)** | **14h** | **NEU: FUNDAMENTALES FEHLEN! +Mini-Analyse** |
| 0 | **Architektur-Foundation** | 8h | NEU: Microservices, DB-Schema, Testing |
| 0.5 | **Database Schema & Migrations** | 4h | NEU (KRIT-007) |
| 0.6 | **CI/CD & Testing Setup** | 5h | NEU (KRIT-016, KRIT-017) |
| 0.7 | **Launcher-Architektur-Klärung** | 4h | NEU (KRIT-010) |
| 0.8 | **Architektur-Cleanup** | 6h | NEU (ARCH) |
| 0.9 | **Service-Hygiene** | 4h | NEU (USER) |
| 1 | Kritische Bugs (mit Root-Cause-Analyse) | 8h | Erweitert (KRIT-013-015) |
| 2 | Drop & Reward System | 14h | -4h (OPP: Manager-Reuse) |
| 3 | Progression & Achievement System | 11h | -4h (OPP: StatManager) |
| 4 | EventBus Refactoring | 8h | NEU (KRIT-005) |
| 5 | Mod-Export System (MVP) | 12h | Erweitert (KRIT-006) |
| 6 | Mod-Store UI (Local-Only MVP) | 8h | +Security (KRIT-011, KRIT-012) |
| 7 | Node-Reuse-Check-System | 4h | Unverändert (Nice-to-Have) |
| 8 | Mittlere Bugs & Polish | 6h | +Bug-Cluster-Analyse (KRIT-015) |
| 9 | Dokumentation & Onboarding | 7h | Erweitert (KRIT-025-027) |

**NEUE GESAMTZEIT: ~121h (vs. ursprünglich 42h)**

---

## 🔴 Phase -0.1: GraphExecutor - Runtime Engine (NEU - KRITISCH!)

**Problem erkannt:** Nodes existieren, aber es gibt KEINEN Mechanismus der:
1. Connections traversiert (Datenfluss von Output zu Input)
2. Nodes in korrekter Reihenfolge ausführt (Topologische Sortierung)
3. Werte automatisch propagiert

**OHNE GraphExecutor sind alle Node-Features nur "visuelle Deko"!**

### Architektur-Entwurf:

```
┌─────────────────────────────────────────────────────────────────┐
│                    GRAPH EXECUTOR                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │  AddNode     │────►│  AddNode     │────►│  Display     │    │
│  │  A=5, B=3    │     │  A=?, B=2    │     │  Widget      │    │
│  └──────────────┘     └──────────────┘     └──────────────┘    │
│        │                    │                    │               │
│        │ Output=8           │ Output=10          │ Shows: 10    │
│        │                    │                    │               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   EXECUTION FLOW                         │   │
│  │  1. Topological Sort (detect dependencies)               │   │
│  │  2. Execute nodes in order                               │   │
│  │  3. Propagate values through connections                 │   │
│  │  4. Publish final values via EventBus                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Implementierungs-Schritte:

| Schritt | Beschreibung | Zeit |
|---------|--------------|------|
| -0.1.1 | `GraphExecutor.ts` Grundstruktur | 2h |
| -0.1.2 | Topologische Sortierung (Kahn's Algorithm) | 2h |
| -0.1.3 | Value Propagation durch Connections | 3h |
| -0.1.4 | Node.execute() Standardisierung | 2h |
| -0.1.5 | EventBus Integration (node:value:*) | 1h |
| -0.1.6 | Unit Tests für Executor | 2h |

### Kern-Interface:

```typescript
// src/core/graph/GraphExecutor.ts
interface GraphExecutor {
  /**
   * Führt den gesamten Graph aus
   * @returns Map von NodeId → Output-Werte
   */
  execute(graph: Graph): Map<string, Record<string, unknown>>;
  
  /**
   * Führt nur Nodes aus, die von einem bestimmten Node abhängen
   * (für inkrementelle Updates)
   */
  executeFrom(graph: Graph, changedNodeId: string): void;
  
  /**
   * Topologische Sortierung für Execution-Order
   */
  getExecutionOrder(graph: Graph): NodeBase[];
}
```

### Abhängigkeiten:

```
GraphExecutor benötigt:
├─► Graph.ts (nodes, connections) ✅ Existiert
├─► NodeBase.ts (execute method) ⚠️ Muss standardisiert werden
├─► Connection.ts (from/to ports) ✅ Existiert
└─► EventBus (value publishing) ✅ Existiert
```

---

## 🔍 Mini-Analyse Ergebnisse: GraphExecutor (15 Findings)

### 🔴 KRITIKER-Findings (10)

| ID | Finding | Risiko | Mitigation |
|----|---------|--------|------------|
| GE-KRIT-001 | **Zwei Node-Architekturen!** NodeBase vs logic/nodes | 🔴 KRITISCH | IExecutable Interface für beide |
| GE-KRIT-002 | `NodeBase.execute()` fehlt | 🔴 KRITISCH | Abstract method hinzufügen |
| GE-KRIT-005 | Zyklen-Erkennung fehlt | 🔴 KRITISCH | In topologische Sortierung integrieren |
| GE-KRIT-010 | Graph.ts hat keine execute() | 🔴 KRITISCH | GraphExecutor.execute(graph) |
| GE-KRIT-003 | Kein Auto-Trigger bei Input-Änderung | 🟠 HOCH | Dirty-Flag + Lazy Execution |
| GE-KRIT-004 | Abhängige Nodes nicht aktualisiert | 🟠 HOCH | Propagation-Chain |
| GE-KRIT-007 | O(n) bei 100+ Nodes | 🟠 HOCH | Inkrementelle Execution |
| GE-KRIT-009 | Sync vs Async execute() | 🟠 HOCH | Alles async machen |
| GE-KRIT-006 | Keine Input-Validation | 🟡 MITTEL | Type-Guards |
| GE-KRIT-008 | Kein Value-Caching | 🟡 MITTEL | Memoization |

### 🟢 OPPORTUNIST-Quick-Wins (5)

| ID | Quick-Win | Ersparnis |
|----|-----------|-----------|
| GE-OPP-001 | Connection hat bereits from/to Ports | Architektur steht |
| GE-OPP-003 | Lazy Execution (nur bei Widget-Sub) | -30% Computation |
| GE-OPP-005 | DisplayNodeValueWidget ready | Sofort testbar |
| GE-OPP-007 | Debug: `window.GameForge.executeGraph()` | +DX |
| GE-OPP-009 | MVP nur Pure-Data-Nodes | -4h Scope |

### 🔵 ARCHITEKT-Requirements (5 P0)

| ID | Requirement | Begründung |
|----|-------------|------------|
| GE-ARCH-001 | IExecutable Interface | Einheitlichkeit |
| GE-ARCH-002 | Async Return Type | Zukunftssicher |
| GE-ARCH-003 | Debug-Registry | LLM-Debugging |
| GE-ARCH-005 | Unit-Tests P0 | Keine Regression |
| GE-ARCH-007 | Graceful Degradation | Ein Node crasht nicht alles |

---

### AKTUALISIERTE Implementierungs-Schritte:

| Schritt | Beschreibung | Zeit | Findings integriert |
|---------|--------------|------|---------------------|
| -0.1.0 | **IExecutable Interface** erstellen | 1h | GE-KRIT-001, GE-ARCH-001 |
| -0.1.1 | `GraphExecutor.ts` Grundstruktur + Debug | 2h | GE-ARCH-003 |
| -0.1.2 | Topologische Sortierung + **Zyklen-Erkennung** | 2.5h | GE-KRIT-005, GE-OPP-010 |
| -0.1.3 | Value Propagation (async) | 3h | GE-KRIT-009, GE-ARCH-002 |
| -0.1.4 | NodeBase.execute() + Adapter für logic/nodes | 2h | GE-KRIT-002, GE-KRIT-010 |
| -0.1.5 | **Error-Handling** (Graceful Degradation) | 1h | GE-ARCH-007 |
| -0.1.6 | EventBus Integration | 0.5h | GE-OPP-002, GE-OPP-005 |
| -0.1.7 | Unit Tests (Topo-Sort, Cycles, Propagation) | 2h | GE-ARCH-005 |

**NEUE ZEIT Phase -0.1: 14h** (vs. vorher 12h)

---

## Phase 0: Architektur-Foundation (NEU)

**Ziel:** Solide Basis BEVOR Implementierung beginnt

### 0.1: Microservice-Architektur definieren (KRIT-004)

**Problem:** 327 Dateien als Monolith - nicht skalierbar

**Schritte:**
- [ ] Service-Boundaries definieren:
  ```
  ┌─────────────────────────────────────────────────────────┐
  │                    GAMEFORGE STUDIO                      │
  ├─────────────────────────────────────────────────────────┤
  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │
  │  │DropService  │  │Progression  │  │ ModService  │     │
  │  │             │  │  Service    │  │             │     │
  │  │ - Manager   │  │ - XP/Level  │  │ - Export    │     │
  │  │ - Nodes     │  │ - Achieve   │  │ - Import    │     │
  │  │ - Widget    │  │ - Nodes     │  │ - Store     │     │
  │  └─────────────┘  └─────────────┘  └─────────────┘     │
  │         │                │                │             │
  │         └────────────────┼────────────────┘             │
  │                          ▼                              │
  │              ┌─────────────────────┐                   │
  │              │   EventBus (Core)    │                   │
  │              │   + Event Priority   │                   │
  │              │   + Throttling       │                   │
  │              └─────────────────────┘                   │
  │                          │                              │
  │         ┌────────────────┼────────────────┐            │
  │         ▼                ▼                ▼            │
  │  ┌───────────┐    ┌───────────┐    ┌───────────┐      │
  │  │  Entity   │    │   Stat    │    │ Inventory │      │
  │  │  Manager  │    │  Manager  │    │  Manager  │      │
  │  └───────────┘    └───────────┘    └───────────┘      │
  │              EXISTING CORE (95% done)                  │
  └─────────────────────────────────────────────────────────┘
  ```

- [ ] Interface-Contracts zwischen Services definieren
- [ ] Event-Namespacing einführen: `drop:*`, `progression:*`, `mod:*`
- [ ] Service-Lifecycle-Management planen

### 0.2: ARCH_MANIFEST.json erstellen
- [ ] Alle 25+ bestehenden Services dokumentieren
- [ ] NEUE Services (Drop, Progression, Mod) als Placeholder
- [ ] Dependencies-Graph

### 0.3: DATA_FLOW_MAP.md erstellen
- [ ] Kritische Flows dokumentieren (Mermaid)
- [ ] Cross-Service Communication visualisieren

### 0.4: INTERFACE_CONTRACTS.d.ts erstellen
- [ ] Service-zu-Service Interfaces
- [ ] Event-Payload Types
- [ ] API-Versioning Strategy (KRIT-006)

### 0.5: EVENT_CATALOG.md erstellen
- [ ] Alle bestehenden Events dokumentieren
- [ ] Event-Priority-System definieren (KRIT-005)
- [ ] Event-Throttling-Rules

### 0.6: DEBUG_TRIGGER_REGISTRY.json erstellen
- [ ] Bestehende Debug-Commands
- [ ] Neue Service-Debug-Hooks planen

**Zeitschätzung:** 8 Stunden  
**Deliverables:** 6 Kontext-Dateien, Microservice-Architektur-Dokument

---

## Phase 0.5: Database Schema & Migrations (NEU - KRIT-007)

**Ziel:** Alle DB-Schemas VOR Implementierung definieren, mit Rollback-Fähigkeit

### 0.5.1: Schema-Definitionen

**5 neue Collections:**

```typescript
// 1. DROP_TABLES
interface DropTable {
  $id: string;
  name: string;
  description: string;
  drops: DropEntry[];
  conditions: DropCondition[];
  createdAt: string;
  updatedAt: string;
  version: number; // API Versioning!
}

interface DropEntry {
  itemTemplateId: string;
  weight: number; // 1-1000
  minQuantity: number;
  maxQuantity: number;
}

// 2. LAUNCHER_DROP_RULES
interface LauncherDropRule {
  $id: string;
  modId: string;
  triggerEvent: string;
  dropTableId: string;
  priority: number;
  enabled: boolean;
}

// 3. ACHIEVEMENT_DEFINITIONS
interface AchievementDefinition {
  $id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  conditions: AchievementCondition[];
  rewards: AchievementReward[];
  hidden: boolean;
  version: number;
}

// 4. USER_ACHIEVEMENTS
interface UserAchievement {
  $id: string;
  oderId: string;
  achievementId: string;
  unlockedAt: string;
  progress: number; // 0-100
}

// 5. USER_PROGRESSION
interface UserProgression {
  $id: string;
  userId: string;
  currentXP: number;
  currentLevel: number;
  totalXPEarned: number;
  levelHistory: LevelUpEvent[];
}
```

### 0.5.2: Migration-Scripts (KRIT-007)
- [ ] `migrations/001_create_drop_tables.ts`
- [ ] `migrations/002_create_launcher_rules.ts`
- [ ] `migrations/003_create_achievements.ts`
- [ ] `migrations/004_create_user_achievements.ts`
- [ ] `migrations/005_create_user_progression.ts`
- [ ] **ROLLBACK für jede Migration!**

### 0.5.3: Daten-Konsistenz (KRIT-008)
- [ ] Foreign Key Constraints (Appwrite-Style: Document References)
- [ ] Orphan-Detection-Job
- [ ] Cascade-Delete-Rules

### 0.5.4: Appwrite Limits prüfen (KRIT-009)
- [ ] Free Tier Limits dokumentieren
- [ ] Quota-Monitoring planen
- [ ] Fallback bei Limit: LocalStorage Cache

**Zeitschätzung:** 6 Stunden  
**Deliverables:** 5 Schema-Definitionen, 5 Migrations mit Rollback, Limits-Dokumentation

---

## Phase 0.6: CI/CD & Testing Setup (NEU - KRIT-016, KRIT-017)

**Ziel:** Automatisierte Tests BEVOR neue Features gebaut werden

### 0.6.1: Jest Unit-Test Setup
- [ ] Jest konfigurieren (falls nicht vorhanden)
- [ ] Test-Utilities für Services erstellen
- [ ] Mock-Factories für EventBus, Appwrite

### 0.6.2: Playwright E2E Setup
- [ ] Playwright installieren
- [ ] Base-Test-Fixtures erstellen
- [ ] Critical-Path-Tests definieren:
  - Widget-Drop-Flow
  - Node-Creation-Flow
  - Save/Load-Flow

### 0.6.3: GitHub Actions CI (KRIT-018)
- [ ] `.github/workflows/ci.yml` erstellen
- [ ] Lint → Unit Tests → Build → E2E
- [ ] Branch-Protection aktivieren

### 0.6.4: Test-Coverage-Baseline
- [ ] Aktuelle Coverage messen
- [ ] Minimum-Threshold definieren (z.B. 60%)

**Zeitschätzung:** 4 Stunden  
**Deliverables:** Jest Setup, Playwright Setup, CI Pipeline, Coverage Report

---

## Phase 0.7: Launcher-Architektur-Klärung (NEU - KRIT-010)

**Ziel:** Klären WAS der "Launcher" ist - BEVOR Cross-Mod-Features geplant werden

### 0.7.1: Launcher-Definition
- [ ] **FRAGE AN USER:** Was ist der Launcher?
  - Option A: Separate Electron App
  - Option B: Web-App die Mods hostet
  - Option C: Browser Extension
  - Option D: Noch nicht definiert → Phase 2-6 anpassen!

### 0.7.2: Cross-Mod-Architektur (abhängig von 0.7.1)
- [ ] Wenn Launcher existiert: IPC/API definieren
- [ ] Wenn Launcher NICHT existiert: 
  - Cross-Mod als "v2" markieren
  - Single-Mod-Focus für MVP

### 0.7.3: Security-Modell (KRIT-011, KRIT-012)
- [ ] Mod-Permissions definieren
- [ ] Sandbox-Konzept (wenn Launcher = Electron)
- [ ] Event-Validation für Cross-Mod

**Zeitschätzung:** 4 Stunden  
**Deliverables:** Launcher-Architektur-Dokument, Security-Modell, Cross-Mod-Scope-Decision

---

## Phase 0.8: Architektur-Cleanup (NEU - ARCH-004, ARCH-007, ARCH-042)

**Ziel:** Architektur-Inkonsistenzen BEVOR neue Features gebaut werden beseitigen

### 0.8.1: Unified Debug Interface (ARCH-004, ARCH-042)

**Problem:** `window.__DEBUG__` und `window.LayersPanelDebug` sind separate Systeme

**Lösung:**
```typescript
// NEUES UNIFIED INTERFACE
window.GameForgeDebug = {
  // Core
  eventBus: EventBusLogger,
  entities: EntityDebug,
  stats: StatDebug,
  
  // UI
  layers: LayersPanelDebug,  // Migration von window.LayersPanelDebug
  canvas: CanvasDebug,
  
  // NEUE SERVICES (Placeholder)
  drop: null,          // Phase 2 füllt
  progression: null,   // Phase 3 füllt
  mod: null,           // Phase 5 füllt
  
  // Meta
  enableAll: () => {},
  disableAll: () => {},
  getStatus: () => {},
};
```

### 0.8.2: TemplateManager Konflikt lösen (ARCH-007)

**Problem:** `src/core/library/TemplateManager.ts` und `src/core/ecs/TemplateManager.ts` existieren beide!

**Lösung:**
- [ ] Library-TemplateManager → `WidgetTemplateManager` umbenennen
- [ ] ECS-TemplateManager → `EntityTemplateManager` umbenennen
- [ ] Alle Imports aktualisieren

### 0.8.3: Naming-Convention dokumentieren (ARCH-005)

**Dokument:** `docs/CODE_CONVENTIONS.md`

```markdown
## Naming Conventions

### Services
- `*Service` - Stateless helpers (z.B. `ValidationService`)
- `*Manager` - Stateful singletons (z.B. `EntityManager`)
- `*Registry` - Collections/Lookups (z.B. `WidgetRegistry`)

### Events
- `domain:action` - z.B. `entity:created`, `drop:rolled`

### Debug
- `window.GameForgeDebug.*` - Einziges Debug-Interface
```

### 0.8.4: ARCHITECTURE.md erstellen (ARCH-020)

- [ ] Service-Dependencies-Graph
- [ ] Data-Flow-Übersicht
- [ ] Event-Flow-Übersicht
- [ ] Debug-Architektur

**Zeitschätzung:** 6 Stunden  
**Deliverables:** GameForgeDebug Interface, TemplateManager-Rename, CODE_CONVENTIONS.md, ARCHITECTURE.md

---

## Phase 0.9: Service-Hygiene - AUFGABE ZERO (NEU - PROTOCOL REQUIREMENT)

**Ziel:** JEDER Service/Manager muss VOR Implementierung diese Struktur haben

### 0.9.1: Service-Header-Template (PFLICHT für ALLE neuen + überarbeiteten Services)

```typescript
/**
 * @module [ServiceName]
 * @description [Kurzbeschreibung - 1 Satz]
 * 
 * SERVICE FLOW:
 * ┌─────────────────────────────────────────────────────────────┐
 * │                     [SERVICE_NAME]                          │
 * ├─────────────────────────────────────────────────────────────┤
 * │  INPUTS:                                                    │
 * │  ──────────                                                 │
 * │  → Event: 'domain:action' (from: OtherService)              │
 * │  → Method: doSomething(param: Type)                         │
 * │                                                             │
 * │  PROCESSING:                                                │
 * │  ────────────                                               │
 * │  1. Validate input                                          │
 * │  2. Transform data                                          │
 * │  3. Persist to storage                                      │
 * │                                                             │
 * │  OUTPUTS:                                                   │
 * │  ─────────                                                  │
 * │  → Event: 'domain:completed' (payload: ResultType)          │
 * │  → Returns: ResultType                                      │
 * │                                                             │
 * │  DEPENDENCIES:                                              │
 * │  ─────────────                                              │
 * │  → EventBus (publish/subscribe)                             │
 * │  → OtherManager (for X)                                     │
 * └─────────────────────────────────────────────────────────────┘
 * 
 * DEBUG:
 * ──────
 * Enable: window.GameForgeDebug.[serviceName].enable()
 * Logs:   window.GameForgeDebug.[serviceName].getLogs()
 * State:  window.GameForgeDebug.[serviceName].getState()
 */

// ═══════════════════════════════════════════════════════════════
// DEBUG FLAGS (Toggle via window.GameForgeDebug.[serviceName])
// ═══════════════════════════════════════════════════════════════
const DEBUG = {
  ENABLED: false,           // Master switch
  LOG_EVENTS: false,        // Log all incoming/outgoing events
  LOG_STATE_CHANGES: false, // Log state mutations
  LOG_PERFORMANCE: false,   // Log timing information
  VERBOSE: false,           // Extra detailed logs
};

// Service implementation follows...
```

### 0.9.2: Alte Kommentare Cleanup-Checkliste

**Für JEDEN Service der bearbeitet wird:**
- [ ] Entferne alle `// FIX:` Comments (in Issue-Tracker migrieren wenn nötig)
- [ ] Entferne alle `// BUGFIX:` Comments
- [ ] Entferne alle `// TODO:` Comments (in TODO.md migrieren)
- [ ] Entferne alle `// HACK:` Comments
- [ ] Entferne alle `// XXX:` Comments
- [ ] Entferne auskommentierten Code (älter als 1 Monat)

### 0.9.3: Service-Debug-Integration

**Jeder Service MUSS:**
```typescript
// Am Ende der Datei:
if (typeof window !== 'undefined') {
  window.GameForgeDebug = window.GameForgeDebug || {};
  window.GameForgeDebug.[serviceName] = {
    enable: () => { DEBUG.ENABLED = true; },
    disable: () => { DEBUG.ENABLED = false; },
    enableAll: () => { Object.keys(DEBUG).forEach(k => DEBUG[k] = true); },
    disableAll: () => { Object.keys(DEBUG).forEach(k => DEBUG[k] = false); },
    getState: () => ({ /* current service state */ }),
    getLogs: () => ({ /* recent logs */ }),
  };
}
```

### 0.9.4: Bestehende Core-Services aufräumen (ZUERST)

**Diese Services MÜSSEN vor Phase 1 das neue Format haben:**
- [ ] `EntityManager.ts` - Service-Flow + Debug-Flags
- [ ] `StatManager.ts` - Service-Flow + Debug-Flags  
- [ ] `EventBus.ts` - Service-Flow + Debug-Flags
- [ ] `TemplateManager.ts` (beide!) - Service-Flow + Debug-Flags
- [ ] `AssetRegistryService.ts` - Service-Flow + Debug-Flags

**Zeitschätzung:** 4 Stunden  
**Deliverables:** 5 Core-Services mit neuem Header-Format, Cleanup-Dokumentation

---

## Phase 1: Kritische Bugs (Erweitert - KRIT-013, KRIT-014, KRIT-015)

**Ziel:** Bugs mit Root-Cause-Analyse beheben, nicht nur Symptome

### 1.0: Bug-Cluster-Analyse (KRIT-015)
- [ ] Alle 8 Bugs auf gemeinsame Ursachen prüfen
- [ ] Hypothese: Mehrere Bugs haben gleiche Root-Cause?
- [ ] Dependency-Graph der Bugs erstellen

### 1.1: BUG-001 Root-Cause-Analyse (KRIT-013)
**Mögliche Ursachen (nicht nur "Self-Manifest"):**
- [ ] Event-Handler-Reihenfolge prüfen
- [ ] State-Race-Condition prüfen
- [ ] Registry-Timing prüfen
- [ ] Component-Lifecycle prüfen
- [ ] **30min Debug-Session VOR Fix**
- [ ] Root-Cause dokumentieren
- [ ] Fix implementieren
- [ ] Regression-Test schreiben

### 1.2: BUG-002 Offline-First-Check (KRIT-014)
- [ ] **FRAGE:** War localStorage-only Absicht (Offline-First)?
- [ ] Wenn ja: Sync muss Offline-Mode erhalten
- [ ] Conflict-Resolution-Strategie definieren
- [ ] Fix implementieren
- [ ] Test: Offline → Online → Sync

### 1.3: Weitere Bugs mit Unit-Tests
- [ ] Für jeden Fix: Unit-Test schreiben
- [ ] Regression sicherstellen

### 1.4: Rollback-Checkpoint
- [ ] Git-Tag: `v2.4.1-bugs-fixed`

**Zeitschätzung:** 8 Stunden (war 5h)  
**Deliverables:** 3 Bugs gefixt, Root-Cause-Dokumentation, Unit-Tests

---

## Phase 2: Drop & Reward System (Erweitert - KRIT-001, KRIT-019)

**Ziel:** Drop-System als eigener Microservice mit Performance-Optimierung

### 2.0: Drop-Service-Architektur
- [ ] `src/services/drop/` Verzeichnis-Struktur
- [ ] Service-Interface definieren
- [ ] EventBus-Namespace: `drop:*`

### 2.1: Event-Catalog ZUERST (KRIT-001)
```typescript
// DEFINIEREN BEVOR CODE GESCHRIEBEN WIRD!
const DROP_EVENTS = {
  'drop:table-created': { tableId: string, name: string },
  'drop:table-updated': { tableId: string, changes: Partial<DropTable> },
  'drop:table-deleted': { tableId: string },
  'drop:roll-requested': { tableId: string, context: RollContext },
  'drop:roll-completed': { tableId: string, items: DroppedItem[] },
  'drop:reward-sent': { targetModId: string, items: DroppedItem[] },
} as const;
```

### 2.2: DropManager Core (~400-600 Zeilen erwartet)
- [ ] `src/services/drop/DropManager.ts`
- [ ] Singleton mit Lazy-Init
- [ ] LRU-Cache für Drop-Tables (KRIT-019)
- [ ] Batch-Rolling für Performance
- [ ] Debug-Logging: `[DROP] ...`

### 2.3: Drop-Table-Caching (KRIT-019)
- [ ] LRU-Cache wie StatManager
- [ ] Cache-Invalidation bei Update
- [ ] Preload häufiger Tables

### 2.4: Database Operations
- [ ] CRUD für DROP_TABLES
- [ ] CRUD für LAUNCHER_DROP_RULES
- [ ] Appwrite-Queries optimiert

### 2.5: Drop Nodes (3)
- [ ] `CreateDropTableNode.ts`
- [ ] `RollDropNode.ts`
- [ ] `SendRewardToLauncherNode.ts` (oder Placeholder wenn kein Launcher)

### 2.6: Drop UI
- [ ] `DropTableEditorWidget.tsx`
- [ ] UX-Mockup ZUERST (KRIT-022)
- [ ] Probability-Preview
- [ ] Drag&Drop für Entries

### 2.7: Task → Drop Integration
- [ ] EventBus: `task:completed` → `drop:roll-requested`
- [ ] Automatisches Rolling

### 2.8: Unit-Tests
- [ ] DropManager.test.ts
- [ ] Probability-Distribution-Tests
- [ ] Edge-Cases: Empty Table, Invalid Weight

### 2.9: E2E-Test
- [ ] Drop-Table erstellen → Speichern → Rollen → Items korrekt

**Zeitschätzung:** 18 Stunden (war 8h)  
**Deliverables:** DropService (Microservice), 3 Nodes, 1 Widget, Unit-Tests, E2E-Test

---

## Phase 3: Progression & Achievement System (Erweitert - KRIT-002, KRIT-020)

**Ziel:** Progression als eigener Microservice mit Performance-Optimierung

### 3.0: Progression-Service-Architektur
- [ ] `src/services/progression/` Verzeichnis-Struktur
- [ ] Service-Interface definieren
- [ ] EventBus-Namespace: `progression:*`, `achievement:*`

### 3.1: Event-Catalog ZUERST
```typescript
const PROGRESSION_EVENTS = {
  'progression:xp-added': { userId: string, amount: number, newTotal: number },
  'progression:level-up': { userId: string, oldLevel: number, newLevel: number },
  'progression:xp-reset': { userId: string },
  'achievement:progress-updated': { oderId: string, achievementId: string, progress: number },
  'achievement:unlocked': { userId: string, achievementId: string, rewards: Reward[] },
} as const;
```

### 3.2: ProgressionManager Core (~500-700 Zeilen erwartet)
- [ ] `src/services/progression/ProgressionManager.ts`
- [ ] XP-Formeln konfigurierbar
- [ ] Level-Up-Detection
- [ ] Caching für User-Progression

### 3.3: AchievementManager Core (~600-800 Zeilen erwartet)
- [ ] `src/services/progression/AchievementManager.ts`
- [ ] **Event-Subscription statt Poll** (KRIT-020)
- [ ] Condition-Evaluator
- [ ] Progress-Tracking
- [ ] Unlock-Logic

### 3.4: Achievement-Performance (KRIT-020)
```typescript
// FALSCH: Poll bei jeder Action
onAnyAction() {
  achievements.forEach(a => checkProgress(a)); // O(n) = SLOW!
}

// RICHTIG: Event-Subscription
achievementManager.subscribeToEvents([
  { event: 'task:completed', achievements: ['task-master', 'first-task'] },
  { event: 'drop:roll-completed', achievements: ['lucky-roller'] },
]);
```

### 3.5: Interface-Abgrenzung (KRIT-007 aus erster Analyse)
```typescript
// KLAR DEFINIERT:
// ProgressionManager: XP, Level - KEINE Achievements
// AchievementManager: Achievements - NUTZT ProgressionManager für Level-Checks
```

### 3.6: Database Operations
- [ ] CRUD für alle 3 Collections
- [ ] Batch-Updates für Performance

### 3.7: Progression Nodes (4)
- [ ] `AddXPNode.ts`
- [ ] `CheckLevelNode.ts`
- [ ] `UnlockAchievementNode.ts`
- [ ] `OnLevelUpNode.ts`

### 3.8: Progression Widgets (3)
- [ ] `XPBarWidget.tsx` (wraps ProgressBarWidget)
- [ ] `LevelDisplayWidget.tsx`
- [ ] `AchievementBadgeWidget.tsx`

### 3.9: Achievement-Editor UI (KRIT-023)
- [ ] `AchievementEditorWidget.tsx` - **WAR NICHT IM PLAN!**
- [ ] Condition-Builder
- [ ] Reward-Configuration

### 3.10: Toast-Integration
- [ ] Achievement-Unlock → Toast
- [ ] Level-Up → Toast

### 3.11: Unit-Tests
- [ ] ProgressionManager.test.ts
- [ ] AchievementManager.test.ts
- [ ] XP-Formel-Tests

### 3.12: E2E-Test
- [ ] XP sammeln → Level-Up → Achievement-Unlock

**Zeitschätzung:** 15 Stunden (war 5h)  
**Deliverables:** ProgressionService (Microservice), 4 Nodes, 4 Widgets, Unit-Tests, E2E-Test

---

## Phase 4: EventBus Refactoring (NEU - KRIT-005)

**Ziel:** EventBus skalierbar machen für Multi-Service-Architektur

### 4.1: Event-Priority-System
```typescript
enum EventPriority {
  CRITICAL = 0,  // Sofort ausführen
  HIGH = 1,      // Nächster Tick
  NORMAL = 2,    // Queue
  LOW = 3,       // Batch
}
```

### 4.2: Event-Throttling
- [ ] Rate-Limiting für High-Frequency Events
- [ ] Configurable per Event-Type

### 4.3: Event-Batching
- [ ] Sammeln ähnlicher Events
- [ ] Batch-Dispatch für Performance

### 4.4: Event-Namespacing
- [ ] `drop:*`, `progression:*`, `mod:*`
- [ ] Wildcard-Subscriptions

### 4.5: Event-Logging (Debug)
- [ ] Optional Event-History
- [ ] DevTools-Integration

### 4.6: Backward-Compatibility
- [ ] Alte Event-Namen weiterhin unterstützen
- [ ] Deprecation-Warnings

### 4.7: Unit-Tests
- [ ] Priority-Tests
- [ ] Throttling-Tests
- [ ] Batching-Tests

**Zeitschätzung:** 8 Stunden  
**Deliverables:** EventBus v2, Unit-Tests, Migration-Guide

---

## Phase 5: Mod-Export System (Erweitert - KRIT-003, KRIT-006, KRIT-024)

**Ziel:** Robuster Export mit Versioning und Progress-UI

### 5.1: API-Versioning-Strategie (KRIT-006)
```typescript
interface ModManifest {
  manifestVersion: '1.0.0';
  minStudioVersion: '2.4.0';
  maxStudioVersion?: string;
  // ...
}
```

### 5.2: Export-Format mit Versioning
- [ ] Manifest-Version
- [ ] Studio-Compatibility-Range
- [ ] Breaking-Change-Detection

### 5.3: ModPackager Service
- [ ] Asset-Collection
- [ ] Reference-Resolution
- [ ] Validation (KRIT-024)
- [ ] Progress-Callbacks

### 5.4: Export-Progress-UI (KRIT-024)
- [ ] Progress-Bar während Export
- [ ] Cancel-Option
- [ ] Error-Recovery

### 5.5: Import-Validation
- [ ] Version-Check
- [ ] Integrity-Check
- [ ] Dependency-Check

### 5.6: Unit-Tests
- [ ] Export-Tests
- [ ] Validation-Tests
- [ ] Version-Compatibility-Tests

**Zeitschätzung:** 12 Stunden (war 6h)  
**Deliverables:** ModPackagerService v2, Progress-UI, Validation, Unit-Tests

---

## Phase 6: Mod-Store UI (Erweitert - KRIT-011, KRIT-012)

**Ziel:** Local-Only Store mit Security-Foundation

### 6.1: Mod-Sandbox-Konzept (KRIT-012)
- [ ] Isolierte Mod-Execution
- [ ] Permission-System
- [ ] Crash-Isolation

### 6.2: Mod-Validation (KRIT-011)
- [ ] Malicious-Code-Detection (basic)
- [ ] Permission-Declaration
- [ ] Signature-Verification (für v2)

### 6.3: Store-UI (Local)
- [ ] ModStorePage.tsx
- [ ] Local-Import
- [ ] Installed-Mods-Management

### 6.4: Unit-Tests
- [ ] Validation-Tests
- [ ] Import-Tests

**Zeitschätzung:** 8 Stunden (war 5h)  
**Deliverables:** Store-UI, Security-Layer, Unit-Tests

---

## Phase 7: Node-Reuse-Check-System (Unverändert)

**Nice-to-Have - Bei Zeitdruck überspringen**

**Zeitschätzung:** 4 Stunden  

---

## Phase 8: Mittlere Bugs (Erweitert - KRIT-015)

**Ziel:** Bugs mit Cluster-Analyse beheben

### 8.1: Bug-Cluster-Analyse
- [ ] Gemeinsame Ursachen identifizieren
- [ ] Reihenfolge nach Root-Cause optimieren

### 8.2: Bug-Fixes mit Tests
- [ ] Jeder Fix = Unit-Test

**Zeitschätzung:** 6 Stunden (war 4h)  

---

## Phase 9: Dokumentation & Onboarding (Erweitert - KRIT-025, KRIT-026, KRIT-027)

**Ziel:** Template-Admins und Mod-Developers können selbstständig arbeiten

### 9.1: In-App-Onboarding (KRIT-025)
- [ ] First-Drop-Table-Wizard
- [ ] First-Achievement-Wizard
- [ ] Tooltips für komplexe Features

### 9.2: Developer-Documentation (KRIT-026)
- [ ] Mod-Development-Guide
- [ ] API-Reference
- [ ] Examples

### 9.3: Changelog & Versioning (KRIT-027)
- [ ] CHANGELOG.md
- [ ] Semantic Versioning
- [ ] Breaking-Change-Notifications

### 9.4: System-Dokumentation
- [ ] DROP_SYSTEM.md
- [ ] PROGRESSION_SYSTEM.md
- [ ] MOD_PUBLISHING.md
- [ ] EVENTBUS_V2.md

**Zeitschätzung:** 8 Stunden (war 3h)  

---

## KRITIKER-FINDINGS VOLLSTÄNDIG INTEGRIERT

| ID | Finding | Eingebaut in Phase |
|----|---------|-------------------|
| KRIT-001 | Zeitschätzung Drop unrealistisch | Phase 2 (18h statt 8h) |
| KRIT-002 | Zeitschätzung Progression unrealistisch | Phase 3 (15h statt 5h) |
| KRIT-003 | Zeitschätzung Mod-Export unrealistisch | Phase 5 (12h statt 6h) |
| KRIT-004 | **Kein Microservice-Konzept** | Phase 0.1 (NEU) |
| KRIT-005 | **EventBus Bottleneck** | Phase 4 (NEU) |
| KRIT-006 | Keine API-Versioning | Phase 5.1 |
| KRIT-007 | **Keine DB-Migration-Strategie** | Phase 0.5 (NEU) |
| KRIT-008 | Keine Daten-Konsistenz | Phase 0.5.3 |
| KRIT-009 | Appwrite Limits nicht geprüft | Phase 0.5.4 |
| KRIT-010 | **Launcher existiert nicht** | Phase 0.7 (NEU) |
| KRIT-011 | Cross-Mod Security fehlt | Phase 6.2 |
| KRIT-012 | Mod-Isolation fehlt | Phase 6.1 |
| KRIT-013 | BUG-001 Root-Cause unklar | Phase 1.1 |
| KRIT-014 | BUG-002 Offline-First? | Phase 1.2 |
| KRIT-015 | Bug-Cluster-Analyse fehlt | Phase 1.0, 8.1 |
| KRIT-016 | **Keine Unit-Tests** | Phase 0.6 (NEU) |
| KRIT-017 | Keine E2E-Tests | Phase 0.6 (NEU) |
| KRIT-018 | Keine CI/CD | Phase 0.6 (NEU) |
| KRIT-019 | Drop-Performance | Phase 2.3 |
| KRIT-020 | Achievement-Performance | Phase 3.4 |
| KRIT-021 | Mod-Store-Performance | Phase 6 |
| KRIT-022 | Drop-Editor UX fehlt | Phase 2.6 |
| KRIT-023 | **Achievement-Editor fehlt** | Phase 3.9 (NEU) |
| KRIT-024 | Export-Progress-UI fehlt | Phase 5.4 |
| KRIT-025 | Template-Admin-Onboarding fehlt | Phase 9.1 |
| KRIT-026 | Mod-Developer-Doku fehlt | Phase 9.2 |
| KRIT-027 | Changelog fehlt | Phase 9.3 |
| KRIT-028 | **Strikt sequentiell, kein Fallback** | Dependency-Graph aktualisiert |
| KRIT-029 | Keine Parallelisierbarkeit | Parallelisierbare Phasen markiert |
| KRIT-030 | Nice-to-Have unklar | Phase 7 = v1.1 Backlog |

---

## NEUES ABHÄNGIGKEITS-DIAGRAMM (Mit Parallelisierung)

```
Phase 0: Architektur-Foundation
    │
    ├─► Phase 0.5: DB Schema (parallel möglich)
    │
    ├─► Phase 0.6: CI/CD Setup (parallel möglich)
    │
    └─► Phase 0.7: Launcher-Klärung
            │
            ▼
    Phase 1: Kritische Bugs
            │
            ├─────────────────────────────────────┐
            │                                     │
            ▼                                     ▼
    Phase 2: Drop System              Phase 7: Node-Reuse (parallel, Nice-to-Have)
            │
            ▼
    Phase 3: Progression
            │
            ▼
    Phase 4: EventBus Refactoring
            │
            ├─────────────────────────────────────┐
            │                                     │
            ▼                                     ▼
    Phase 5: Mod-Export              Phase 8: Mittlere Bugs (parallel möglich)
            │
            ▼
    Phase 6: Mod-Store
            │
            ▼
    Phase 9: Dokumentation
```

---

## ZEIT-VERGLEICH

| Phase | V1 (ursprünglich) | V2 (nach Kritiker) | Delta |
|-------|-------------------|-------------------|-------|
| 0 | 2h | 8h | +6h |
| 0.5 | - | 6h | +6h (NEU) |
| 0.6 | - | 4h | +4h (NEU) |
| 0.7 | - | 4h | +4h (NEU) |
| 1 | 5h | 8h | +3h |
| 2 | 8h | 18h | +10h |
| 3 | 5h | 15h | +10h |
| 4 | - | 8h | +8h (NEU) |
| 5 | 6h | 12h | +6h |
| 6 | 5h | 8h | +3h |
| 7 | 4h | 4h | 0h |
| 8 | 4h | 6h | +2h |
| 9 | 3h | 8h | +5h |
| **TOTAL** | **42h** | **~120h** | **+78h** |

**Faktor: 2.86x mehr Zeit benötigt als ursprünglich geschätzt**

---

## NÄCHSTER SCHRITT

**Jetzt folgt: OPPORTUNIST-PERSPEKTIVE (25+ Runden)**
- Microservice-Erweiterungen
- Feature-Möglichkeiten
- Quick-Wins identifizieren
- Synergie-Potenziale

**Danach: ARCHITEKT-PERSPEKTIVE (10+ Runden)**
- Debug-Infrastruktur
- LLM-Lesbarkeit
- Konsistenz-Requirements

---

**Letztes Update:** 2025-11-29  
**Status:** Kritiker + Architekt + Opportunist abgeschlossen - PLANUNG KOMPLETT

---

## 🎯 OPPORTUNIST-ANALYSE (25 Runden, 50 Findings)

### QUICK-WINS - Bestehende Assets direkt nutzbar:

| ID | Finding | Ersparnis | Nutzung |
|----|---------|-----------|---------|
| OPP-017 | **ToastNotification.tsx existiert!** | -2h | Achievement-Unlock, Level-Up |
| OPP-032 | **InventoryManager (934 LoC)** | -8h | Drop-Items direkt ins Inventory |
| OPP-036 | **EquipmentManager (509 LoC)** | -4h | Equippable Drop-Rewards |
| OPP-028 | **StatManager mit LRU-Cache (1124 LoC)** | -4h | Drop-Buffs als Stat-Modifiers |
| OPP-001 | ProgressBarWidget (305 LoC) | -2h | XPBar wraps ProgressBar |
| OPP-012 | CounterNode existiert | -1h | Achievement-Progress-Counter |

**TOTAL ERSPARNIS: ~21 Stunden → Neue Gesamtzeit: ~109h**

### SYNERGIEN - Cross-Feature-Integration:

```
┌─────────────────────────────────────────────────────────────────┐
│                    CROSS-FEATURE SYNERGIEN                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  DROP-SYSTEM ──────────────────► INVENTORY-MANAGER             │
│       │                          (934 LoC, addItem())           │
│       │                                                         │
│       └──────────────────────► STAT-MANAGER                    │
│                                  (1124 LoC, addModifier())      │
│                                                                 │
│  PROGRESSION ──────────────────► STAT-MANAGER                   │
│       │                          (XP, Level als Stats)          │
│       │                                                         │
│       └──────────────────────► TOAST-NOTIFICATION              │
│                                  (Level-Up, Achievement)        │
│                                                                 │
│  ACHIEVEMENT ──────────────────► COUNTER-NODE                   │
│       │                          (Progress-Tracking)            │
│       │                                                         │
│       └──────────────────────► TASK-SYSTEM                     │
│                                  (Task-Completion triggert)     │
│                                                                 │
│  EQUIPMENT ────────────────────► DROP-SYSTEM                    │
│                                  (Equippable Items als Rewards) │
└─────────────────────────────────────────────────────────────────┘
```

### FEATURE-EXPANSIONEN (Future - v1.1):

| Feature | Aufwand | Priorität |
|---------|---------|-----------|
| Leaderboard für Mod-Store | ~8h | Mittel |
| KI-Node-Suggestions | ~12h | Niedrig |
| Collaborative Editing | ~40h | Future |

---

## 🏗️ ARCHITEKT-ANALYSE (10 Runden, 42 Findings)

### 🔴 KRITISCHE ARCHITEKTUR-PROBLEME (6)

| ID | Finding | Impact | Lösung |
|----|---------|--------|--------|
| ARCH-004 | Keine zentrale Debug-Registry | LLMs können nicht debuggen | `GameForgeDebug` global interface |
| ARCH-007 | **Zwei verschiedene `TemplateManager`!** | Verwirrung, Bugs | Umbenennen/Konsolidieren |
| ARCH-024 | Keine Dependency-Injection | Tight coupling, untestbar | DI-Container oder Factory |
| ARCH-034 | **~7% Test-Coverage** (25/327 Dateien) | Regression-Risiko | Coverage-Minimum 60% |
| ARCH-023 | Tests hacken Singletons | Flaky Tests | Testbare Architektur |
| ARCH-042 | Debug-Systeme inkonsistent | Chaos | Unified Debug Interface |

### 🟠 SCHWERE ARCHITEKTUR-PROBLEME (18)

| ID | Finding | Lösung |
|----|---------|--------|
| ARCH-001 | `LayersPanelDebug` isoliert | Pro-Service Debug-Registry |
| ARCH-002 | `data-testid` nur in LayersPanel | Überall hinzufügen |
| ARCH-005 | Naming-Chaos (*Manager/*Service/*Registry) | Naming-Convention |
| ARCH-009 | `ErrorBoundary` nur für LayersPanel | App-weite ErrorBoundary |
| ARCH-011 | Kein zentrales Error-Reporting | Error-Service |
| ARCH-013 | EventBus untyped (magic strings) | Typed Events |
| ARCH-015 | Keine Event-Dokumentation | EVENT_CATALOG.md |
| ARCH-020 | Keine ARCHITECTURE.md | Erstellen |
| ARCH-026 | Services verstreut | Reorganisieren |
| ARCH-027 | Keine Feature-Isolation | `src/features/` |
| ARCH-030 | `as any` für Styles | Type-Safe Styles |
| ARCH-032 | Types verstreut | `src/types/` zentralisieren |
| ARCH-035 | Keine E2E-Tests | Playwright hinzufügen |
| ARCH-036 | Keine Component-Tests | React Testing Library |
| ARCH-037 | UI ungetestet | Component-Tests |
| ARCH-039 | Debug-Kategorien unvollständig | Erweitern für neue Services |

### 📋 ARCHITEKT-REQUIREMENTS FÜR NEUE FEATURES

Jede neue Phase MUSS diese Requirements erfüllen:

1. **Debug-Interface:** `window.GameForgeDebug.[ServiceName]` registrieren
2. **Typed Events:** Event-Payloads in TypeScript definieren
3. **Error-Boundary:** Für alle UI-Komponenten
4. **data-testid:** Für alle interaktiven Elemente
5. **Unit-Tests:** Minimum 60% Coverage für neue Dateien
6. **JSDoc:** Alle public Methoden dokumentieren
7. **Naming:** Konsistent `*Service` für Services, `*Manager` für State-Manager
