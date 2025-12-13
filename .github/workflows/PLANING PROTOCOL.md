# 🧠 PLANING PROTOCOL: Chain-of-Thought Planungs- und Analyse-Workflow

**Version:** 2.1  
**Erstellt:** 2025-11-29  
**Letzte Änderung:** 2025-11-29  
**Zweck:** Strukturierter Workflow für Planung → Verfeinerung → 3-Perspektiven-Analyse  
**Anwendung:** Refactoring-Pläne, Feature-Spezifikationen, Architektur-Entscheidungen

---

## 🚨 AKTIVIERUNGSBEDINGUNG (ENTRY POINT)

**WANN wird dieses Protokoll aktiviert?**

```
AKTIVIERUNG ERFOLGT WENN:
├─► User sagt: "Plane", "Planung", "Plan erstellen für [THEMA]"
├─► User nutzt Trigger: START_PLANNING, FULL_WORKFLOW, LOAD_CONTEXT
└─► User fragt nach: "Erstelle einen Plan", "Analysiere [THEMA]"

AKTIVIERUNG ERFOLGT NICHT WENN:
├─► Einfache Code-Änderung ohne Planung
├─► Bug-Fix ohne strukturierte Analyse
└─► Direkte Implementierungsanfrage
```

**Bei Aktivierung → SOFORT mit Phase 0 beginnen!**

---

## 📤 OUTPUT-REGELN (VERBINDLICH)

**Welches Format wird WANN verwendet?**

| Situation            | Format                | Beispiel               |
| -------------------- | --------------------- | ---------------------- |
| User-Interaktion     | NUR Markdown          | Tabellen, Listen, Text |
| Datei-Erstellung     | NUR strukturiert      | PLAN.md, PROGRESS.json |
| Interne Verarbeitung | YAML (NICHT anzeigen) | Zwischen-States        |

**REGEL:** YAML-Blöcke sind für LLM-interne Verarbeitung. Sie werden NICHT an den User ausgegeben, außer bei expliziter Anfrage.

**Beispiel korrektes Output:**

```
✅ RICHTIG (an User):
> Plan erstellt mit 5 Phasen. Geschätzte Zeit: 3h.
> Soll ich mit der Verfeinerung beginnen?

❌ FALSCH (an User):
phase: "INITIAL_PLANNING"
timestamp: "2025-11-29T10:00:00Z"
```

---

## 📁 KONTEXT-DATEIEN (MÜSSEN VORLIEGEN)

Vor Beginn jeder Planung MÜSSEN diese Dateien gelesen/aktualisiert werden:

| Datei                         | Typ             | Zweck                                | Wann aktualisieren?            |
| ----------------------------- | --------------- | ------------------------------------ | ------------------------------ |
| `ARCH_MANIFEST.json`          | Maschinenlesbar | Service-Landkarte für LLM-Navigation | Bei neuen Services/Komponenten |
| `DATA_FLOW_MAP.md`            | Semantisch      | Kritische Pfade (Mermaid + Text)     | Bei Flow-Änderungen            |
| `INTERFACE_CONTRACTS.d.ts`    | TypeScript      | Datenstrukturen zwischen Services    | Bei API-Änderungen             |
| `DEBUG_TRIGGER_REGISTRY.json` | Maschinenlesbar | Sichere Test-Commands                | Bei neuen Debug-Endpunkten     |

### A. ARCH_MANIFEST.json (Service-Landkarte)

```json
{
  "version": "1.0",
  "last_updated": "2025-11-29",
  "services": [
    {
      "id": "layer-library",
      "name": "LayerLibraryService",
      "file": "src/core/services/LayerLibraryService.ts",
      "responsibilities": ["Node persistence", "Group storage", "Canvas sync"],
      "dependencies": ["EventBus", "IndexedDB"],
      "exposes": ["getItem()", "addItem()", "deleteItem()"],
      "port": null
    },
    {
      "id": "canvas-session",
      "name": "CanvasSessionService", 
      "file": "src/core/services/CanvasSessionService.ts",
      "responsibilities": ["Active canvas state", "Load/Unload nodes"],
      "dependencies": ["LayerLibraryService", "EventBus"],
      "exposes": ["loadItem()", "unloadItem()", "isLoaded()"],
      "port": null
    }
  ],
  "entry_points": {
    "ui": "src/core/ui/",
    "services": "src/core/services/",
    "types": "src/core/types/"
  }
}
```

### B. DATA_FLOW_MAP.md (Kritische Pfade)

```markdown
# Data Flow Map

## Node Creation Flow
~~~mermaid
sequenceDiagram
    User->>LogicGraphCanvas: Drop Node
    LogicGraphCanvas->>NodeFactory: createNode()
    NodeFactory->>LayerLibrary: addItem()
    LayerLibrary->>EventBus: emit('layer:item-added')
    EventBus->>LayersPanel: refresh()
```

## Function Save Flow

[...weitere Flows...]

```
### C. INTERFACE_CONTRACTS.d.ts (Datenstrukturen)

~~~typescript
// Zentrale Interface-Definitionen für Service-Kommunikation

interface LayerItem {
  id: string;
  type: 'node' | 'group';
  name: string;
  data: NodeData | GroupData;
  createdAt: number;
  updatedAt: number;
}

interface EventPayload {
  'layer:item-added': { item: LayerItem };
  'layer:item-removed': { itemId: string };
  'canvas:item-loaded': { layerItemId: string; canvasId: string };
  // ... weitere Events
}
```

### D. DEBUG_TRIGGER_REGISTRY.json (Test-Commands)

```json
{
  "version": "1.0",
  "triggers": [
    {
      "id": "create-test-node",
      "name": "Create Test Node",
      "command": "window.DebugTools.createTestNode('test-node-1')",
      "expected_log": "[DEBUG] Node created: test-node-1",
      "safe": true,
      "revertible": true
    },
    {
      "id": "trigger-layer-refresh",
      "name": "Force Layer Refresh",
      "command": "window.LayersPanelDebug.forceRefresh()",
      "expected_log": "[LAYERS] Refresh triggered",
      "safe": true,
      "revertible": false
    }
  ]
}
```

---

## 📄 PLANUNGS-DATEI-STRUKTUR
User fragen welche der folgenden Strukturen ob es in A/ B / C / D verwendet werden soll, wenn nicht angegeben.

A:
`todo.md` Implementiert werden soll
```
TASK: [] ,
Suptask (MÜSSEN VOLLSTÄNDIG ABGEARBEITET WERDEN!): [
  1.,
  2.,
  3.,
  ...
] ,
Phase: [] ,
Target: [] ,
Prompt: [] ,

```
B: 
`todo.md` grobe Task beschreibung mit verweis auf `Task/<TASK><SUPTASK>.md` in Suptask (siehe Schema)
Nach dem Schema:
```
TASK: [] ,
Suptask (MÜSSEN VOLLSTÄNDIG ABGEARBEITET WERDEN!): [] ,
Phase: [] ,
Target: [] ,
Prompt: [] ,
```
C: 
eigene planung Datei
```
docs/plans/
├── [PLAN-NAME]/
│   ├── PLAN.md              # Hauptplan (Phasen, Schritte, Zeitschätzung)
│   ├── BUG_TRACKER.md       # Bugs während Umsetzung + Auto-Bewertung
│   └── PROGRESS.json        # Maschinenlesbarer Fortschritt
```
D:
Systemübliche Vorgehensweise (nach deinen Eigenen Vorgaben)

### atomarer Task Template

```markdown
# [PLAN-NAME]

**Status:** PLANNING | IN_PROGRESS | REVIEW | COMPLETE
**Erstellt:** [DATE]
**Geschätzte Dauer:** [TIME]
**Aktuelle Phase:** [PHASE-X]

## Übersicht
[Kurzbeschreibung]

## Phasen
### Phase 1: [Name]
- [ ] Schritt 1.1
- [ ] Schritt 1.2

### Phase 2: [Name]
...

## Kontext-Dateien Status
- [ ] ARCH_MANIFEST.json aktualisiert
- [ ] DATA_FLOW_MAP.md aktualisiert
- [ ] INTERFACE_CONTRACTS.d.ts aktualisiert
- [ ] DEBUG_TRIGGER_REGISTRY.json aktualisiert

## Verknüpfter Bug-Tracker
→ Siehe `BUG_TRACKER.md`
```

### BUG_TRACKER.md Template (mit Auto-Bewertung)

```markdown
# Bug Tracker: [PLAN-NAME]

## Bewertungs-Matrix

| Kriterium | SOFORT (Blocker) | SPÄTER (In Phase) | ENDE (Backlog) |
|-----------|------------------|-------------------|----------------|
| Blockiert aktuelle Phase? | ✅ JA | ❌ NEIN | ❌ NEIN |
| Betrifft kritischen Pfad? | ✅ JA | ⚠️ TEILWEISE | ❌ NEIN |
| Aufwand > 30min? | ❌ NEIN | ⚠️ EGAL | ✅ JA |
| Kann Workaround? | ❌ NEIN | ✅ JA | ✅ JA |

## Aktive Bugs

### BUG-001: [Titel]
**Gefunden in:** Phase X, Schritt Y
**Symptom:** [Beschreibung]
**Betroffene Dateien:** [Liste]

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | JA/NEIN | +10/0 |
| Kritischer Pfad? | JA/TEIL/NEIN | +10/+5/0 |
| Aufwand > 30min? | JA/NEIN | 0/+5 |
| Workaround möglich? | JA/NEIN | 0/+10 |
| **TOTAL** | | **[X]/35** |

#### Empfehlung:
- **25-35 Punkte:** 🔴 SOFORT beheben
- **15-24 Punkte:** 🟡 In aktueller Phase beheben
- **0-14 Punkte:** 🟢 Am Ende der Planung beheben

**Entscheidung:** [SOFORT | SPÄTER | ENDE]
**Begründung:** [Warum]

---

### BUG-002: [Titel]
[...]
```

### PROGRESS.json Template

```json
{
  "plan_name": "[PLAN-NAME]",
  "status": "IN_PROGRESS",
  "current_phase": 2,
  "total_phases": 9,
  "phases": [
    {
      "id": 1,
      "name": "Styles Extraktion",
      "status": "COMPLETE",
      "started_at": "2025-11-29T10:00:00Z",
      "completed_at": "2025-11-29T10:20:00Z",
      "bugs_found": 0
    },
    {
      "id": 2,
      "name": "Context Menu Extraktion",
      "status": "IN_PROGRESS",
      "started_at": "2025-11-29T10:25:00Z",
      "completed_at": null,
      "bugs_found": 1,
      "blocking_bugs": []
    }
  ],
  "bugs": {
    "total": 1,
    "sofort": 0,
    "spaeter": 1,
    "ende": 0
  },
  "context_files_updated": {
    "ARCH_MANIFEST": false,
    "DATA_FLOW_MAP": false,
    "INTERFACE_CONTRACTS": false,
    "DEBUG_TRIGGER_REGISTRY": false
  }
}
```

---

## **TASK PLANUNG von INHALTE**
Jeder Task der geplannt wird muss in Atomaren schritten unterteilt werden und die folgenden inhalte immmer beinhalten:

 **Target:** `src/core/XXX/`
    - **Perspectives:**
        - *Critic:* 
        - *Architect:* .
    - **Prompt:**
    - **Documentation:** Update `docs/architecutue/architecture` with new service structure.


---

## 📋 PROTOKOLL-ÜBERSICHT

Dieses Protokoll definiert einen **Chain-of-Thought Workflow** der in 5 Phasen abläuft. Jede Phase baut auf der vorherigen auf und hat definierte Inputs/Outputs.

```
┌─────────────────────────────────────────────────────────────────┐
│                    WORKFLOW ÜBERSICHT                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PHASE 0: KONTEXT LADEN                                         │
│  └─► ARCH_MANIFEST, DATA_FLOW_MAP, CONTRACTS, DEBUG_TRIGGERS    │
│                          ↓                                      │
│  PHASE 1: THEMA FESTLEGEN                                       │
│  └─► User definiert Scope und Ziel                              │
│                          ↓                                      │
│  PHASE 2: ERSTE PLANUNG                                         │
│  └─► LLM erstellt PLAN.md + BUG_TRACKER.md + PROGRESS.json      │
│                          ↓                                      │
│  PHASE 3: VERFEINERUNG                                          │
│  └─► User gibt Feedback, Plan wird iterativ angepasst           │
│                          ↓                                      │
│  PHASE 4: 3-PERSPEKTIVEN-ANALYSE                                │
│  └─► KRITIKER → OPPORTUNIST → ARCHITEKT (sequentiell)           │
│                          ↓                                      │
│  PHASE 5: KONSOLIDIERUNG                                        │
│  └─► Alle Findings werden in PLAN.md eingepflegt                │
│                          ↓                                      │
│  PHASE 6: UMSETZUNG (mit Bug-Tracking)                          │
│  └─► Bei Bug → Auto-Bewertung → SOFORT/SPÄTER/ENDE              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔍 PHASE 0: KONTEXT LADEN (NEU)

### Ziel

LLM lädt alle relevanten Kontext-Dateien BEVOR die Planung beginnt.

### Anweisung an den LLM

```
VOR JEDER PLANUNG:
1. Lies ARCH_MANIFEST.json → Verstehe Service-Struktur
2. Lies DATA_FLOW_MAP.md → Verstehe kritische Pfade
3. Lies INTERFACE_CONTRACTS.d.ts → Verstehe Datenstrukturen
4. Lies DEBUG_TRIGGER_REGISTRY.json → Kenne Test-Möglichkeiten

OUTPUT: Kurze Zusammenfassung was geladen wurde
```

### Erwartete Ausgabe

```yaml
# CONTEXT_LOADED
phase: "CONTEXT_LOAD"
timestamp: "[ISO-DATE]"
files_loaded:
  arch_manifest:
    loaded: true
    services_count: [NUMBER]
    relevant_services: ["service1", "service2"]
  data_flow_map:
    loaded: true
    flows_count: [NUMBER]
    relevant_flows: ["flow1", "flow2"]
  interface_contracts:
    loaded: true
    interfaces_count: [NUMBER]
  debug_triggers:
    loaded: true
    triggers_count: [NUMBER]
context_summary: "[1-2 Sätze was relevant ist für diese Planung]"
status: "READY_FOR_PLANNING"
```

---

## 🎯 PHASE 1: THEMA FESTLEGEN

### Ziel

Der User definiert klar, was geplant/analysiert werden soll.

### User-Input Template

```
THEMA: [Was soll geplant werden?]
KONTEXT: [Welche Dateien/Systeme sind betroffen?]
ZIEL: [Was soll am Ende erreicht sein?]
CONSTRAINTS: [Gibt es Einschränkungen?]
```

### Erwartete Ausgabe (LLM)

**Klartext für User:**

> ✅ Verstanden: [Zusammenfassung des Themas]
> 
> **Scope:** [Was ist included/excluded]
> **Betroffene Dateien:** [Liste]
> **Erfolgskriterium:** [Wann ist es fertig?]
> 
> Soll ich mit der Planung beginnen?

### LLM-Optimierte Ausgabe

```yaml
# PHASE_1_TOPIC_DEFINITION
phase: "TOPIC_DEFINITION"
timestamp: "[ISO-DATE]"
topic:
  title: "[Kurztitel]"
  description: "[Beschreibung]"
  scope:
    included: ["Item 1", "Item 2"]
    excluded: ["Item A", "Item B"]
  affected_files: ["file1.tsx", "file2.ts"]
  success_criteria: "[Wann ist es fertig?]"
  constraints: ["Constraint 1", "Constraint 2"]
status: "AWAITING_CONFIRMATION"
next_phase: "INITIAL_PLANNING"
```

---

## 📝 PHASE 2: ERSTE PLANUNG

### Ziel

LLM erstellt einen strukturierten Plan basierend auf dem definierten Thema.

### Anweisung an den LLM

```
ROLLE: Du bist ein erfahrener Technical Lead.
AUFGABE: Erstelle einen strukturierten Plan für das definierte Thema.

PLAN-STRUKTUR:
1. Analyse des IST-Zustands
2. Definition des SOLL-Zustands
3. Schritte/Phasen zur Umsetzung
4. Zeitschätzung pro Schritt
5. Risiken und Abhängigkeiten
6. Dokumentations-Updates

FORMAT: Markdown mit klaren Überschriften, Tabellen für Übersichten
```

### Erwartete Ausgabe (Klartext für User)

Der Plan wird als strukturiertes Markdown-Dokument ausgegeben:

- Überschriften für jeden Abschnitt
- Tabellen für Metriken/Zeitschätzungen
- Code-Beispiele wo relevant
- Klare Nummerierung der Schritte

### LLM-Optimierte Ausgabe

```yaml
# PHASE_2_INITIAL_PLAN
phase: "INITIAL_PLANNING"
timestamp: "[ISO-DATE]"
plan_overview:
  total_phases: [NUMBER]
  estimated_time: "[Zeitschätzung]"
  risk_level: "LOW|MEDIUM|HIGH"
phases:
  - id: "Phase 1"
    title: "[Titel]"
    description: "[Beschreibung]"
    estimated_time: "[Zeit]"
    risk: "LOW|MEDIUM|HIGH"
    deliverables: ["Deliverable 1", "Deliverable 2"]
  - id: "Phase 2"
    # ... weitere Phasen
dependencies:
  - from: "Phase 1"
    to: "Phase 2"
    type: "BLOCKING|OPTIONAL"
documentation_updates:
  - file: "[Datei]"
    update_type: "CREATE|UPDATE"
status: "AWAITING_FEEDBACK"
next_phase: "REFINEMENT"
```

---

## 🔄 PHASE 3: VERFEINERUNG

### Ziel

Iterative Verbesserung des Plans basierend auf User-Feedback.

### User-Feedback Template

```
FEEDBACK ZU: [Phase/Abschnitt]
ART: [Ergänzung|Korrektur|Frage|Bedenken]
DETAILS: [Konkretes Feedback]
```

### Anweisung an den LLM

```
ROLLE: Du bist ein kollaborativer Planer.
AUFGABE: Integriere das User-Feedback in den Plan.

REGELN:
1. Feedback vollständig adressieren
2. Änderungen klar kennzeichnen
3. Bei Unklarheiten nachfragen
4. Plan-Konsistenz sicherstellen

Nach jeder Änderung:
- Zeige was geändert wurde
- Frage ob weitere Anpassungen nötig sind
```

### Verfeinerungs-Loop

```
┌──────────────────────────────────────────┐
│                                          │
│   User gibt Feedback                     │
│            ↓                             │
│   LLM integriert Feedback                │
│            ↓                             │
│   LLM zeigt Änderungen                   │
│            ↓                             │
│   Prüfung erforderlich?                  │
│   ├─► VISUELLE/FUNKTIONALE UI-Prüfung    │
│   │   → Frage: "fertig?", "passt?",      │
│   │     "weiter?", "Analyse starten?"    │
│   │                                      │
│   └─► KEINE Prüfung nötig               │
│       → Nach 5 Iterationen automatisch:  │
│         "Soll ich zur Analyse übergehen?"│
│            ↓                             │
│   ┌─── EXIT-KRITERIUM ───┐               │
│   │ User sagt:           │               │
│   │ • "fertig"           │               │
│   │ • "passt"            │               │
│   │ • "weiter"           │               │
│   │ • "Analyse starten"  │               │
│   │ • "ja" (nach Frage)  │               │
│   └──────────────────────┘               │
│            ↓                             │
│   Weiter zu Phase 4                      │
│                                          │
└──────────────────────────────────────────┘
```

### EXIT-KRITERIUM (VERBINDLICH)

**Loop wird beendet wenn:**

1. User sagt explizit: `fertig`, `passt`, `weiter`, `Analyse starten`
2. ODER: Nach 5 Iterationen → LLM fragt: "Soll ich zur Analyse übergehen?"
3. ODER: User bestätigt mit `ja` auf die Frage

**Loop wird NICHT beendet wenn:**

- User gibt neues Feedback
- User stellt Fragen zum Plan
- User sagt `nein` auf die Analyse-Frage

### Erwartete Ausgabe (Klartext für User)

> **Änderungen basierend auf Feedback:**
> 
> ✏️ [Abschnitt X]: [Was wurde geändert]
> ✏️ [Abschnitt Y]: [Was wurde geändert]
> 
> **Aktualisierter Plan-Abschnitt:**
> [Relevanter Teil des Plans]
> 
> Gibt es weitere Anpassungen?

### LLM-Optimierte Ausgabe

```yaml
# PHASE_3_REFINEMENT
phase: "REFINEMENT"
timestamp: "[ISO-DATE]"
iteration: [NUMBER]
feedback_received:
  - section: "[Abschnitt]"
    feedback_type: "ADDITION|CORRECTION|QUESTION|CONCERN"
    feedback: "[Feedback-Text]"
    resolution: "[Wie wurde es adressiert]"
changes_made:
  - section: "[Abschnitt]"
    change_type: "ADDED|MODIFIED|REMOVED"
    before: "[Vorher - kurz]"
    after: "[Nachher - kurz]"
open_questions: []
status: "AWAITING_CONFIRMATION|READY_FOR_ANALYSIS"
next_phase: "REFINEMENT|PERSPECTIVE_ANALYSIS"
```

---

## 🔍 PHASE 4: 3-PERSPEKTIVEN-ANALYSE

### Ziel

Systematische Analyse des verfeinerten Plans aus 3 Perspektiven.

**WICHTIG:** Die Perspektiven werden SEQUENTIELL durchgeführt. Jede Perspektive sieht die Ergebnisse der vorherigen.

```
┌─────────────────────────────────────────────────────────────────┐
│              3-PERSPEKTIVEN SEQUENZ                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 🔴 STEP 4.1: KRITIKER-PERSPEKTIVE                       │   │
│  │ "Was kann schiefgehen? Welche Risiken werden ignoriert?"│   │
│  │ OUTPUT: Risiko-Tabelle + Mitigations                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          ↓                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 🟢 STEP 4.2: OPPORTUNIST-PERSPEKTIVE                    │   │
│  │ INPUT: Kritiker-Findings (diese Risiken sind bekannt)   │   │
│  │ "Welche Quick-Wins ergeben sich? Was fehlt für ROI?"    │   │
│  │ OUTPUT: Quick-Win-Tabelle + Code-Snippets               │   │
│  └─────────────────────────────────────────────────────────┘   │
│                          ↓                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 🔵 STEP 4.3: ARCHITEKT-PERSPEKTIVE                      │   │
│  │ INPUT: Kritiker + Opportunist Findings                  │   │
│  │ ANNAHME: Alle vorherigen Punkte WERDEN implementiert    │   │
│  │ "Ist das debugbar? Kann ein LLM das verstehen/warten?"  │   │
│  │ OUTPUT: Debug-Infrastruktur + Konsistenz-Checklist      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### 🔴 STEP 4.1: KRITIKER-PERSPEKTIVE

#### Anweisung an den LLM

```
ROLLE: Du bist ein erfahrener Code-Reviewer mit 15+ Jahren Erfahrung.
MINDSET: Skeptisch, risikobewusst, worst-case orientiert.
ANNAHME: Der Plan wird NICHT perfekt ausgeführt - was geht dann schief?

ANALYSE-FRAGEN:
1. Welche Zeitschätzungen sind unrealistisch?
2. Wo fehlen Rollback-Strategien?
3. Welche versteckten Abhängigkeiten werden übersehen?
4. Wo entstehen potentielle Memory Leaks oder Performance-Probleme?
5. Welche Edge-Cases werden nicht behandelt?
6. Was passiert wenn Phase X fehlschlägt - kann Phase X+1 trotzdem starten?

OUTPUT-FORMAT: Tabelle mit Kritikpunkt | Risiko (HOCH/MITTEL/NIEDRIG) | Mitigation
```

#### Erwartete Ausgabe (Klartext für User)

### 🔴 KRITIKER-ANALYSE

| Kritikpunkt       | Risiko | Mitigation        |
| ----------------- | ------ | ----------------- |
| [Konkreter Punkt] | HOCH   | [Konkrete Lösung] |
| [Konkreter Punkt] | MITTEL | [Konkrete Lösung] |

**Rollback-Strategie:**

```bash
# VOR jeder Phase:
[Konkrete Befehle]
```

#### LLM-Optimierte Ausgabe

```yaml
# CRITIC_ANALYSIS_RESULT
perspective: "CRITIC"
timestamp: "[ISO-DATE]"
plan_reviewed: "[PLAN-NAME]"
risk_summary:
  high_risks: [COUNT]
  medium_risks: [COUNT]
  low_risks: [COUNT]
findings:
  - id: "CRIT-001"
    description: "[Kritikpunkt]"
    risk_level: "HIGH|MEDIUM|LOW"
    affected_phases: ["Phase X", "Phase Y"]
    mitigation:
      action: "[Was tun]"
      effort: "[Zeitaufwand]"
      implemented: false
rollback_strategy:
  defined: true
  method: "[Git-Tag / Branch / Backup]"
  command_template: "[Konkreter Befehl]"
status: "COMPLETE"
next_step: "OPPORTUNIST"
```

---

### 🟢 STEP 4.2: OPPORTUNIST-PERSPEKTIVE

#### Anweisung an den LLM

```
ROLLE: Du bist ein Product Manager der nach Quick-Wins sucht.
MINDSET: ROI-fokussiert, pragmatisch, nutzerorientiert.
KONTEXT: Du hast die KRITIKER-Analyse gelesen. Diese Risiken sind bekannt.
ANNAHME: Das Refactoring passiert sowieso - was können wir "gratis" mitnehmen?

ANALYSE-FRAGEN:
1. Welche Features ergeben sich "gratis" aus dem Refactoring?
2. Was fehlt für die Hauptnutzergruppe (Template Admin)?
3. Welche UX-Verbesserungen haben hohen ROI bei niedrigem Aufwand?
4. Gibt es Stellen wo +15min Aufwand 10x bessere UX bringt?
5. Was macht den MASTERPLAN/Roadmap schneller fertig?

OUTPUT-FORMAT: Tabelle mit Feature | Phase einbauen | Aufwand | ROI-Bewertung
```

#### Erwartete Ausgabe (Klartext für User)

### 🟢 OPPORTUNIST-ANALYSE

**Kontext:** Kritiker-Findings sind bekannt und werden adressiert.

| Feature   | Phase   | Aufwand | ROI    |
| --------- | ------- | ------- | ------ |
| [Feature] | Phase X | +Xmin   | HOCH   |
| [Feature] | Phase Y | +Xmin   | MITTEL |

**Quick-Win Code-Beispiel:**

```typescript
// [Konkreter Code für wichtigsten Quick-Win]
```

#### LLM-Optimierte Ausgabe

```yaml
# OPPORTUNIST_ANALYSIS_RESULT
perspective: "OPPORTUNIST"
timestamp: "[ISO-DATE]"
plan_reviewed: "[PLAN-NAME]"
critic_context: "Findings CRIT-001 bis CRIT-XXX sind bekannt"
quick_wins_summary:
  high_roi: [COUNT]
  medium_roi: [COUNT]
  low_roi: [COUNT]
findings:
  - id: "OPP-001"
    feature: "[Feature-Name]"
    description: "[Was es macht]"
    target_phase: "Phase X"
    effort_minutes: [NUMBER]
    roi_level: "HIGH|MEDIUM|LOW"
    user_group: "Template Admin|End-User|SuperAdmin"
    code_snippet: |
      // Optional: Konkreter Code
    implemented: false
status: "COMPLETE"
next_step: "ARCHITECT"
```

---

### 🔵 STEP 4.3: ARCHITEKT-PERSPEKTIVE

#### Anweisung an den LLM

```
ROLLE: Du bist ein Software-Architekt mit Fokus auf Wartbarkeit und LLM-Debugging.
MINDSET: Langfristig denkend, Debugging-First, Dokumentations-bewusst.

KRITISCHE ANNAHME: 
  ✅ Alle KRITIKER-Mitigations WERDEN implementiert
  ✅ Alle OPPORTUNIST-Quick-Wins WERDEN eingebaut
  → Deine Aufgabe: Sicherstellen dass das Ergebnis DEBUGBAR und LLM-LESBAR ist

ANALYSE-FRAGEN:
1. Kann ein LLM den Code nach dem Refactoring verstehen?
2. Sind Error-Boundaries und Fallbacks vorhanden?
3. Gibt es eine Debug-Registry oder State-Snapshot Funktion?
4. Sind die Komponenten isoliert testbar?
5. Können Fehler auf eine Datei/Funktion zurückverfolgt werden?
6. Ist die Architektur so dokumentiert dass ein neuer LLM-Agent sofort produktiv sein kann?

ARCHITEKT-REQUIREMENTS (bei JEDER Phase sicherstellen):
- Error Boundary für isolierte Komponenten
- Debug-Logging mit Format: [PHASE-X][MODULE] message
- State-Snapshot Capability
- data-testid Attribute für AUTO-QA
- Dokumentation in Anwendungsarchitektur.json

OUTPUT-FORMAT: 
1. Liste fehlender Debug-Infrastruktur
2. Konkrete Code-Snippets für jede Phase
3. Konsistenz-Checkliste
```

#### Erwartete Ausgabe (Klartext für User)

### 🔵 ARCHITEKT-ANALYSE

**Annahmen:**

- ✅ Kritiker-Mitigations werden implementiert
- ✅ Opportunist-Quick-Wins werden eingebaut

**Fehlende Debug-Infrastruktur:**

| Feature   | Priorität | Phase   |
| --------- | --------- | ------- |
| [Feature] | HOCH      | Phase X |

**Konsistenz-Anforderung für ALLE Phasen:**

Jede Phase MUSS enthalten:

1. `[PHASE-X][MODULE]` Debug-Logging
2. `data-testid` Attribute
3. Dokumentation in `Anwendungsarchitektur.json`

**Beispiel Debug-Logging:**

```typescript
const DEBUG = window.LayersPanelDebug?.isEnabled('MODULE');
if (DEBUG) console.log('[PHASE-X][MODULE] Action:', data);
```

#### LLM-Optimierte Ausgabe

```yaml
# ARCHITECT_ANALYSIS_RESULT
perspective: "ARCHITECT"
timestamp: "[ISO-DATE]"
plan_reviewed: "[PLAN-NAME]"
assumptions:
  critic_mitigations_implemented: true
  opportunist_quickwins_implemented: true
debug_infrastructure:
  debug_registry:
    exists: true|false
    file: "[Pfad]"
    global_access: "window.[Name]"
  error_boundaries:
    required_count: [NUMBER]
    phases_needing_boundary: ["Phase 2", "Phase 4", "Phase 9"]
  state_snapshot:
    exists: true|false
    export_method: "[Funktion]"
  logging_standard:
    format: "[PHASE-X][MODULE] message"
    activation: "window.DebugRegistry?.isEnabled('MODULE')"
consistency_requirements:
  - requirement: "Debug-Logging"
    applies_to: "ALL_PHASES"
    pattern: "console.log('[PHASE-X][MODULE]', data)"
  - requirement: "data-testid"
    applies_to: "ALL_COMPONENTS"
    pattern: "data-testid=\"[component]-[element]\""
  - requirement: "Architecture Doc"
    applies_to: "ALL_PHASES"
    file: "Anwendungsarchitektur.json"
phase_requirements:
  - phase: "Phase 1"
    error_boundary: false
    debug_logging: true
    data_testids: false
    arch_doc_update: true
  - phase: "Phase 2"
    error_boundary: true
    debug_logging: true
    data_testids: true
    arch_doc_update: true
  # ... alle Phasen
status: "COMPLETE"
next_step: "CONSOLIDATION"
```

---

## 📊 PHASE 5: KONSOLIDIERUNG

### Ziel

Alle Findings aus den 3 Perspektiven in den Plan einpflegen.

### Anweisung an den LLM

```
ROLLE: Du bist der Projekt-Lead der alle Analysen zusammenführt.

AUFGABE: 
1. Alle Findings aus KRITIKER + OPPORTUNIST + ARCHITEKT zusammenführen
2. In den Original-Plan einpflegen (nicht nur auflisten!)
3. Konsistenz-Prüfung: Sind alle Architekt-Requirements bei JEDER Phase?
4. Finales Validierungs-Template ausgeben

EINPFLEGE-REGELN:
- KRITIKER-Mitigations → In betroffene Phase als "Schritt 0" oder Warnung
- OPPORTUNIST-Quick-Wins → In passende Phase als neuer Schritt
- ARCHITEKT-Requirements → Als "Schritt X.0: ARCHITEKT-REQUIREMENTS" bei JEDER Phase
```

### Konsolidierungs-Checkliste

| Phase   | Kritiker-Mitigation | Opportunist-QuickWin | Architekt-Requirement |
| ------- | ------------------- | -------------------- | --------------------- |
| Phase 0 | [Was?]              | [Was?]               | [Was?]                |
| Phase 1 | [Was?]              | [Was?]               | [Was?]                |
| ...     | ...                 | ...                  | ...                   |

### Erwartete Ausgabe (Klartext für User)

> ## ✅ KONSOLIDIERUNG ABGESCHLOSSEN
> 
> **Eingepflegte Änderungen:**
> 
> | Typ                    | Anzahl | Betroffene Phasen |
> | ---------------------- | ------ | ----------------- |
> | Kritiker-Mitigations   | X      | Phase 1, 5, 7     |
> | Opportunist-Quick-Wins | X      | Phase 2, 7        |
> | Architekt-Requirements | X      | ALLE Phasen       |
> 
> **Plan aktualisiert:** `[Dateiname]`
> 
> **Konsistenz-Matrix:** Siehe Section 12.5 im Plan

### LLM-Optimierte Ausgabe

```yaml
# CONSOLIDATION_RESULT
phase: "CONSOLIDATION"
timestamp: "[ISO-DATE]"
plan_name: "[PLAN-NAME]"
perspectives_integrated:
  critic:
    findings_count: [NUMBER]
    integrated_count: [NUMBER]
    phases_affected: ["Phase 1", "Phase 5"]
  opportunist:
    findings_count: [NUMBER]
    integrated_count: [NUMBER]
    phases_affected: ["Phase 2", "Phase 7"]
  architect:
    requirements_count: [NUMBER]
    phases_with_requirements: "ALL"
consistency_matrix:
  - phase: "Phase 1"
    critic: "[Mitigation oder N/A]"
    opportunist: "[QuickWin oder N/A]"
    architect: "Schritt 1.0"
  - phase: "Phase 2"
    critic: "[Mitigation oder N/A]"
    opportunist: "[QuickWin oder N/A]"
    architect: "Schritt 2.0"
  # ... alle Phasen
plan_file_updated: "[Pfad]"
new_sections_added:
  - "Section 0.4: Kritische Erkenntnisse"
  - "Section 12: 3-Perspektiven-Abgleich"
  - "Section 12.5: Konsistenz-Matrix"
status: "COMPLETE"
```

---

## 🔄 WORKFLOW-ZUSAMMENFASSUNG

```
PHASE 0: Kontext laden
    │     ARCH_MANIFEST, DATA_FLOW_MAP, CONTRACTS, DEBUG_TRIGGERS
    ▼
PHASE 1: Thema festlegen
    │
    ▼
PHASE 2: Erste Planung ◄──────────┐
    │     → Erstellt PLAN.md       │
    │     → Erstellt BUG_TRACKER.md│
    │     → Erstellt PROGRESS.json │
    ▼                              │
PHASE 3: Verfeinerung ─────────────┘ (Loop bis User zufrieden)
    │
    ▼
PHASE 4: 3-Perspektiven-Analyse
    │
    ├─► 4.1 KRITIKER
    │       │
    │       ▼
    ├─► 4.2 OPPORTUNIST (kennt Kritiker-Output)
    │       │
    │       ▼
    └─► 4.3 ARCHITEKT (kennt beide, nimmt Implementierung an)
            │
            ▼
PHASE 5: Konsolidierung
    │     → PLAN.md aktualisiert
    ▼
PHASE 6: Umsetzung
    │
    ├─► Bug gefunden? → Auto-Bewertung
    │       │
    │       ├─► 🔴 SOFORT (25-35 Punkte) → Unterbrechen, fixen
    │       ├─► 🟡 SPÄTER (15-24 Punkte) → In Phase einplanen
    │       └─► 🟢 ENDE (0-14 Punkte) → Backlog
    │
    └─► Phase abgeschlossen → PROGRESS.json aktualisieren
            │
            ▼
PHASE 7: Abschluss
    │     → Kontext-Dateien aktualisieren
    │     → ARCH_MANIFEST.json
    │     → DATA_FLOW_MAP.md
    │     → INTERFACE_CONTRACTS.d.ts
    │     → DEBUG_TRIGGER_REGISTRY.json
    ▼
FERTIG
```

---

## 🐛 PHASE 6: UMSETZUNG MIT BUG-TRACKING

### Bug-Entdeckungs-Workflow

Wenn während der Umsetzung ein Bug entdeckt wird:

```
┌─────────────────────────────────────────────────────────────────┐
│                    BUG ENTDECKT                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  SCHRITT 1: Bug dokumentieren                                   │
│  └─► In BUG_TRACKER.md eintragen mit ID, Symptom, Dateien       │
│                          ↓                                      │
│  SCHRITT 2: Auto-Bewertung durchführen                          │
│  └─► 4 Kriterien bewerten, Score berechnen                      │
│                          ↓                                      │
│  SCHRITT 3: Entscheidung                                        │
│  ├─► 🔴 25-35 Punkte: SOFORT beheben                            │
│  │       └─► Aktuelle Arbeit unterbrechen                       │
│  │       └─► Bug fixen                                          │
│  │       └─► Danach fortsetzen                                  │
│  ├─► 🟡 15-24 Punkte: SPÄTER (in Phase)                         │
│  │       └─► Am Ende der aktuellen Phase beheben                │
│  │       └─► Mit Workaround weiterarbeiten                      │
│  └─► 🟢 0-14 Punkte: ENDE (Backlog)                             │
│          └─► Nach Abschluss aller Phasen beheben                │
│          └─► Optional: Gar nicht beheben (bewusste Entscheidung)│
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Auto-Bewertungs-Algorithmus (EINDEUTIG)

**WICHTIG:** Keine subjektiven Einschätzungen! Folge den exakten Prüfschritten.

```
┌─────────────────────────────────────────────────────────────────┐
│ KRITERIUM 1: Blockiert aktuelle Phase?                         │
├─────────────────────────────────────────────────────────────────┤
│ PRÜFUNG: Kann der nächste Schritt der Phase ausgeführt werden? │
│                                                                 │
│ ├─► NEIN, nächster Schritt ist unmöglich  → +10 Punkte (JA)    │
│ └─► JA, nächster Schritt kann starten     → +0 Punkte (NEIN)   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ KRITERIUM 2: Betrifft kritischen Pfad?                         │
├─────────────────────────────────────────────────────────────────┤
│ PRÜFUNG: Öffne DATA_FLOW_MAP.md und suche die betroffene Datei │
│                                                                 │
│ ├─► Datei ist in einem Mermaid-Diagramm   → +10 Punkte (JA)    │
│ │   (als Participant oder in sequenceDiagram)                  │
│ │                                                               │
│ ├─► Datei wird von Diagramm-Datei importiert → +5 Punkte (TEIL)│
│ │   (Check: grep nach import in Flow-Dateien)                  │
│ │                                                               │
│ └─► Datei ist NICHT in DATA_FLOW_MAP      → +0 Punkte (NEIN)   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ KRITERIUM 3: Aufwand > 30 Minuten?                             │
├─────────────────────────────────────────────────────────────────┤
│ PRÜFUNG: Zähle betroffene Dateien + Änderungstyp               │
│                                                                 │
│ FORMEL: (Anzahl Dateien × 10) + Komplexitätsfaktor             │
│                                                                 │
│ Komplexitätsfaktor:                                            │
│ • Nur Werte ändern (z.B. String/Number)    = +0                │
│ • Logik ändern (if/else, Funktionen)       = +10               │
│ • Neue Datei erstellen                     = +15               │
│ • Interface/Type ändern                    = +20               │
│                                                                 │
│ Ergebnis ≤ 30  → +5 Punkte (NEIN, schnell fixbar)              │
│ Ergebnis > 30  → +0 Punkte (JA, dauert länger)                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ KRITERIUM 4: Workaround möglich?                               │
├─────────────────────────────────────────────────────────────────┤
│ PRÜFUNG: Gibt es eine der folgenden Optionen?                  │
│                                                                 │
│ • Feature kann übersprungen werden         → JA                │
│ • Alternativer Code-Pfad existiert         → JA                │
│ • Manueller Schritt statt Automation       → JA                │
│ • Keine der Optionen möglich               → NEIN              │
│                                                                 │
│ ├─► Workaround existiert  → +0 Punkte (kann warten)            │
│ └─► Kein Workaround       → +10 Punkte (muss jetzt)            │
└─────────────────────────────────────────────────────────────────┘

SUMME: 0-35 Punkte
├─► 25-35: 🔴 SOFORT
├─► 15-24: 🟡 SPÄTER  
└─► 0-14:  🟢 ENDE
```

### Bug-Eintrag Beispiel

```markdown
### BUG-003: LayerStatusBadge zeigt falschen Status

**Gefunden in:** Phase 3, Schritt 3.1
**Symptom:** Badge zeigt "ON" obwohl Node nicht geladen ist
**Betroffene Dateien:** 
- `src/core/ui/layers-panel/components/LayerStatusBadge.tsx`
- `src/core/services/CanvasSessionService.ts`

**Reproduktion:**
1. Node in LayerLibrary erstellen
2. NICHT auf Canvas laden
3. Badge zeigt trotzdem "ON"

#### Auto-Bewertung:
| Kriterium | Wert | Score |
|-----------|------|-------|
| Blockiert Phase? | NEIN (Badge ist optional) | 0 |
| Kritischer Pfad? | NEIN (UI only) | 0 |
| Aufwand > 30min? | NEIN (~15min) | +5 |
| Workaround möglich? | JA (Badge ignorieren) | 0 |
| **TOTAL** | | **5/35** |

**Empfehlung:** 🟢 ENDE (Backlog)
**Entscheidung:** ENDE
**Begründung:** Rein visueller Bug, blockiert nichts, Workaround existiert
```

### PROGRESS.json Update bei Bug

```json
{
  "phases": [
    {
      "id": 3,
      "name": "Badge Components",
      "status": "IN_PROGRESS",
      "bugs_found": 1,
      "blocking_bugs": [],
      "deferred_bugs": ["BUG-003"]
    }
  ],
  "bugs": {
    "total": 1,
    "sofort": 0,
    "spaeter": 0,
    "ende": 1
  }
}
```

---

## ✅ PHASE 7: ABSCHLUSS

### Kontext-Dateien aktualisieren

Nach Abschluss MÜSSEN folgende Dateien geprüft/aktualisiert werden:

| Datei                         | Prüffragen                                                |
| ----------------------------- | --------------------------------------------------------- |
| `ARCH_MANIFEST.json`          | Neue Services hinzugefügt? Verantwortlichkeiten geändert? |
| `DATA_FLOW_MAP.md`            | Neue Flows? Bestehende geändert?                          |
| `INTERFACE_CONTRACTS.d.ts`    | Neue Interfaces? Geänderte Strukturen?                    |
| `DEBUG_TRIGGER_REGISTRY.json` | Neue Debug-Commands? Alte entfernt?                       |

### Abschluss-Checkliste

```yaml
# COMPLETION_CHECKLIST
plan_name: "[PLAN-NAME]"
completion_date: "[ISO-DATE]"
phases_completed: [X]/[TOTAL]
final_status: "COMPLETE|PARTIAL|ABORTED"

bugs_summary:
  total_found: [NUMBER]
  fixed_immediately: [NUMBER]
  fixed_in_phase: [NUMBER]
  deferred_to_backlog: [NUMBER]
  not_fixed: [NUMBER]

context_files_updated:
  arch_manifest:
    updated: true|false
    changes: "[Beschreibung]"
  data_flow_map:
    updated: true|false
    changes: "[Beschreibung]"
  interface_contracts:
    updated: true|false
    changes: "[Beschreibung]"
  debug_triggers:
    updated: true|false
    changes: "[Beschreibung]"

deliverables:
  - file: "[Pfad]"
    status: "CREATED|MODIFIED|DELETED"
  - file: "[Pfad]"
    status: "CREATED|MODIFIED|DELETED"

lessons_learned:
  - "[Was hat gut funktioniert]"
  - "[Was sollte verbessert werden]"
```

---

### IMPLEMENTATION_APPROACH.md (Pflicht vor Umsetzung)

**Zweck:** Dokumentiert WIE umgesetzt wird, damit bei Fehlschlag der nächste Versuch anders ablaufen kann.

```markdown
# Implementation Approach: [PLAN-NAME]

## Phase [X]: [Name]

### Gewählter Ansatz
[Beschreibung wie implementiert wird]

### Alternative Ansätze (nicht gewählt)
1. [Alternative 1] - Warum nicht: [Grund]
2. [Alternative 2] - Warum nicht: [Grund]

### Risiken dieses Ansatzes
- [Risiko 1]
- [Risiko 2]

### Fallback bei Fehlschlag
Wenn dieser Ansatz fehlschlägt → [Alternativer Ansatz aus Liste]
```
---

## 🎮 TRIGGER-COMMANDS

| Command                    | Aktion                                           | Präkondition                                       |
| -------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| `LOAD_CONTEXT`             | Lade alle 4 Kontext-Dateien (Phase 0)            | Keine                                              |
| `START_PLANNING`           | Beginne bei Phase 1 (Thema festlegen)            | LOAD_CONTEXT muss gelaufen sein                    |
| `CREATE_PLAN_FILES`        | Erstelle PLAN.md, BUG_TRACKER.md, PROGRESS.json  | Phase 2 aktiv                                      |
| `REFINE_PLAN`              | Gehe in Phase 3 (Verfeinerung)                   | PLAN.md existiert                                  |
| `ANALYZE_CRITIC`           | Führe nur Kritiker-Perspektive aus               | Phase 3 abgeschlossen                              |
| `ANALYZE_OPPORTUNIST`      | Führe nur Opportunist-Perspektive aus            | **CRITIC muss abgeschlossen sein**                 |
| `ANALYZE_ARCHITECT`        | Führe nur Architekt-Perspektive aus              | **CRITIC + OPPORTUNIST müssen abgeschlossen sein** |
| `ANALYZE_ALL_PERSPECTIVES` | Führe alle 3 Perspektiven sequentiell aus        | Phase 3 abgeschlossen                              |
| `CONSOLIDATE`              | Führe Konsolidierung aus                         | **Alle 3 Perspektiven abgeschlossen**              |
| `LOG_BUG`                  | Bug in BUG_TRACKER.md eintragen + Auto-Bewertung | BUG_TRACKER.md existiert                           |
| `UPDATE_PROGRESS`          | PROGRESS.json aktualisieren                      | PROGRESS.json existiert                            |
| `CREATE_BACKUP`            | Backup der aktuellen Phase erstellen             | Phase validiert                                    |
| `LOAD_BACKUP`              | Letzte validierte Phase wiederherstellen         | Backup existiert                                   |
| `COMPLETE_PLAN`            | Abschluss-Checkliste durchführen                 | Alle Phasen abgeschlossen                          |
| `FULL_WORKFLOW`            | Kompletter Durchlauf Phase 0-7                   | Keine                                              |

### 🔒 PERSPEKTIVEN-REIHENFOLGE (ERZWUNGEN)

**Diese Reihenfolge ist NICHT optional:**

```
┌─────────────────────────────────────────────────────────────────┐
│              PERSPEKTIVEN-ABHÄNGIGKEITEN                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ANALYZE_CRITIC                                                 │
│  └─► Präkondition: Phase 3 (Verfeinerung) abgeschlossen        │
│  └─► Output: CRITIC_ANALYSIS_RESULT                            │
│                          ↓                                      │
│  ANALYZE_OPPORTUNIST                                            │
│  └─► Präkondition: CRITIC_ANALYSIS_RESULT existiert            │
│  └─► WENN NICHT: ⚠️ "Kritiker-Analyse muss zuerst ausgeführt   │
│                     werden. Nutze ANALYZE_CRITIC."             │
│  └─► Output: OPPORTUNIST_ANALYSIS_RESULT                       │
│                          ↓                                      │
│  ANALYZE_ARCHITECT                                              │
│  └─► Präkondition: CRITIC + OPPORTUNIST Results existieren     │
│  └─► WENN NICHT: ⚠️ "Kritiker- und Opportunist-Analyse müssen  │
│                     zuerst ausgeführt werden."                 │
│  └─► Output: ARCHITECT_ANALYSIS_RESULT                         │
│                          ↓                                      │
│  CONSOLIDATE                                                    │
│  └─► Präkondition: Alle 3 Results existieren                   │
│  └─► WENN NICHT: ⚠️ "Alle 3 Perspektiven müssen abgeschlossen  │
│                     sein. Nutze ANALYZE_ALL_PERSPECTIVES."     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Bei Verstoß gegen Reihenfolge:**

```
⚠️ FEHLER: [COMMAND] kann nicht ausgeführt werden.
   Präkondition nicht erfüllt: [Was fehlt]
   → Führe zuerst [ERFORDERLICHER_COMMAND] aus.
```

---

## ⚠️ WICHTIGE REGELN

### 1. Kontext-Dateien ZUERST

Vor JEDER Planung müssen die 4 Kontext-Dateien geladen werden:

- ARCH_MANIFEST.json
- DATA_FLOW_MAP.md
- INTERFACE_CONTRACTS.d.ts
- DEBUG_TRIGGER_REGISTRY.json

### 2. Planungs-Dateien erstellen

Jede Planung hat 3 zugehörige Dateien:

- PLAN.md (Hauptplan)
- BUG_TRACKER.md (mit Auto-Bewertung)
- PROGRESS.json (maschinenlesbar)

### 3. Sequentielle Perspektiven

Die 3 Perspektiven MÜSSEN in Reihenfolge ausgeführt werden:

- KRITIKER → OPPORTUNIST → ARCHITEKT
- Jede Perspektive baut auf der vorherigen auf

### 4. Architekt-Annahme

Der ARCHITEKT nimmt IMMER an:

- Kritiker-Mitigations werden implementiert ✅
- Opportunist-Quick-Wins werden eingebaut ✅
- Er schließt diese aus seiner Bewertung aus

### 5. Bug-Handling während Umsetzung

Bei JEDEM Bug:

1. In BUG_TRACKER.md dokumentieren
2. Auto-Bewertung durchführen (4 Kriterien)
3. Entscheidung treffen (SOFORT/SPÄTER/ENDE)
4. PROGRESS.json aktualisieren

### 6. Kontext-Dateien am Ende aktualisieren

Nach Abschluss MUSS geprüft werden:

- Welche Kontext-Dateien müssen aktualisiert werden?
- Neue Services/Flows/Interfaces/Debug-Commands?

### 7. Output-Format

**NUR Markdown für User-Interaktion!**

- YAML-Blöcke sind für LLM-interne Verarbeitung
- NICHT an User ausgeben (außer bei expliziter Anfrage)
- Siehe Sektion "OUTPUT-REGELN" am Anfang des Dokuments


### 8. Lessons Learned pflegen

**NACH jeder Phase:**

1. Was hat funktioniert? → LESSONS_LEARNED.md
2. Was hat nicht funktioniert? → LESSONS_LEARNED.md
3. Erkenntnisse für zukünftige Planungen dokumentieren

---

## 📚 REFERENZEN
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)
- `docs/workflows/PLANING PROTOCOL.md` (Planungs-Standards) 
- `docs/workflows/Debugging_PROTOCOL.md` (Debugging-Standards)

