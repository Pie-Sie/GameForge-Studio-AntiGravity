# 🐞 AUTONOMOUS DEBUGGING PROTOCOL (ADP-v2.2)

**Version:** 2.2
**Erstellt:** 2025-11-29
**Aktualisiert:** 2025-12-02
**Zweck:** Autonomer Debugging-Loop mit Hypothesen-basierter Analyse
**Anwendung:** Bugfixing in unkommentierten Microservices

---

## 🎯 DEBUG TRIGGER SYSTEM (NEU in v2.2)

Das Dataflow Debugging System bietet drei Methoden zur Debug-Aktivierung und zeit das ergebnis live im der file `_devtools\logger\console.log` aus, welche du Validieren sollt ob das ergebnis stimmt mit dem Umsetztung Auftrag:

### 1. Dauerhaftes Aktivieren (Checkbox ✅)
- Aktiviert `window.__DEBUG_XXX__` permanent
- Alle Debug-Logs werden ausgegeben bis deaktiviert
- Persistiert in localStorage

### 2. Einmal-Trigger (🎯 Button)
- Setzt `window.__TRIGGER_XXX__` für 100ms auf `true`
- Service produziert **einmalig** Debug-Output
- Ideal für Snapshot des aktuellen Zustands

### 3. Auto-Trigger (⏱️ mit Sekunden-Eingabe)
- Triggert automatisch nach X Sekunden
- Nützlich für zeitverzögerte Analysen
- Countdown wird live angezeigt
### 4. Ablauf nach erstelen des Auto-Trigger nach 
### Code-Pattern für Services (PFLICHT bei neuen Services):

```typescript
// Am Anfang der Datei
declare global {
  interface Window {
    __DEBUG_SERVICE_NAME__?: boolean;
    __TRIGGER_SERVICE_NAME__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SERVICE_NAME__ ?? false;
const TRIGGER = () => window.__TRIGGER_SERVICE_NAME__ ?? false;

// In kritischen Funktionen
function criticalOperation() {
  // Dauerhafter Debug-Log (wenn aktiviert)
  if (DEBUG()) console.log('[ServiceName] criticalOperation called', { data });
  
  // Einmal-Trigger Support (reagiert auf Trigger-Button)
  if (TRIGGER()) {
    console.log('[ServiceName] 🎯 TRIGGERED - Current State:', {
      timestamp: Date.now(),
      state: this.getFullState(),
      // ... relevante Debug-Infos
    });
  }
}
```

### Zugriff im Admin-Bereich:
```
Toolbar → [Admin Bereich] → [System Tests] Tab → [🔍 Dataflow Debug] SubTab
```

---

## 🤖 AI DATAFLOW DEBUGGING WORKFLOW (STRIKT)

**ZWECK:** Schritt-für-Schritt Anleitung für AI-Agenten die Dataflow-Debugging durchführen.

### PHASE A: VORBEREITUNG (Kontext laden)

```
SCHRITT A.1: Lese DATA_FLOW_MAP.md
├── Finde den Datenfluss für den betroffenen Service
├── Identifiziere: Source → Transform → Sink
└── Merke dir die Service-ID (z.B. 'ecs-stat-manager')

SCHRITT A.2: Prüfe DEBUG_TRIGGER_REGISTRY.json
├── Hat der Service bereits Debug-Flags?
├── Welche expected_logs sind definiert?
└── Welche Trigger-Commands existieren?

SCHRITT A.3: Lese die Service-Datei
├── Prüfe ob DEBUG()/TRIGGER() Pattern vorhanden
├── Prüfe ob registerTriggerCallback() implementiert
└── Wenn NEIN → Implementiere Pattern (siehe unten)
```

### PHASE B: INSTRUMENTIERUNG (Code einfügen)

```typescript
// SCHRITT B.1: Am Dateianfang einfügen (wenn nicht vorhanden)
import { DataflowServiceRegistry } from '@/api/services/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_SERVICE_NAME__?: boolean;
    __TRIGGER_SERVICE_NAME__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SERVICE_NAME__ ?? false;
const TRIGGER = () => window.__TRIGGER_SERVICE_NAME__ ?? false;

// SCHRITT B.2: Im Constructor/Init einfügen
DataflowServiceRegistry.registerTriggerCallback('service-id', () => {
  console.log('[ServiceName] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    // ... relevante State-Daten
  });
});

// SCHRITT B.3: AUTO-VALIDATION Timer einfügen (temporär!)
setTimeout(() => {
  const count = DataflowServiceRegistry.getTriggerCallbackCount('service-id');
  console.log(`[ServiceName] [AUTO-VALIDATION] → Registered callbacks: ${count}`);
  if (count > 0) {
    DataflowServiceRegistry.triggerService('service-id');
    console.log('[ServiceName] [AUTO-VALIDATION] → TRIGGERED');
  }
}, 4000);
```

### PHASE C: BROWSER-VALIDIERUNG

```
SCHRITT C.1: Console-Log leeren
├── Öffne: _devtools/logger/console.log
├── Lösche den Inhalt (oder merke dir Zeilenzahl)
└── Speichere

SCHRITT C.2: Simple Browser öffnen
├── Tool: open_simple_browser('http://localhost:3000/')
├── Warte mindestens 6 Sekunden
└── Lasse Tab offen

SCHRITT C.3: Console-Log auslesen
├── Lese: _devtools/logger/console.log
├── Suche nach: "[ServiceName] [AUTO-VALIDATION]"
├── Suche nach: "[ServiceName] 🎯 TRIGGERED"
└── Validiere: "Registered callbacks: 1" (NICHT 0!)
```

### PHASE D: ERGEBNIS-BEWERTUNG

```
✅ ERFOLG wenn:
├── "[AUTO-VALIDATION] → Registered callbacks: 1" gefunden
├── "[AUTO-VALIDATION] → TRIGGERED" gefunden
└── "🎯 TRIGGERED - State:" mit Daten gefunden

❌ FEHLER wenn:
├── "Registered callbacks: 0" → Service nicht initialisiert!
│   └── FIX: useState(() => Service.getInstance()) in index.tsx
├── Kein AUTO-VALIDATION Log → Timer nicht eingefügt oder HMR-Problem
│   └── FIX: Browser Hard-Refresh (Ctrl+Shift+R)
└── TRIGGERED ohne State-Daten → Callback nicht korrekt
    └── FIX: Callback-Inhalt prüfen
```

### PHASE E: CLEANUP (NACH erfolgreicher Validierung!)

```
SCHRITT E.1: AUTO-VALIDATION Timer ENTFERNEN
├── Lösche den setTimeout()-Block aus dem Service
├── NUR den Timer löschen, NICHT die Callback-Registration!
└── Speichere die Datei

SCHRITT E.2: Dokumentation
├── Update DEBUG_TRIGGER_REGISTRY.json mit neuem Service
├── Update ToDo.md mit Fortschritt
└── Architektur-Dateien bei Bedarf aktualisieren
```

### KOMPLETT-BEISPIEL (Copy-Paste Ready)

```typescript
// ========================================
// DATAFLOW DEBUG INTEGRATION - [ServiceName]
// ========================================
import { DataflowServiceRegistry } from '@/api/services/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_SERVICE_NAME__?: boolean;
    __TRIGGER_SERVICE_NAME__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SERVICE_NAME__ ?? false;
const TRIGGER = () => window.__TRIGGER_SERVICE_NAME__ ?? false;

class ServiceName {
  private static instance: ServiceName | null = null;
  
  private constructor() {
    // Trigger Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('service-id', () => {
      console.log('[ServiceName] 🎯 TRIGGERED - Current State:', {
        timestamp: new Date().toISOString(),
        instanceExists: !!ServiceName.instance,
        // ... weitere State-Infos
      });
    });
    
    // ⚠️ AUTO-VALIDATION (nach Test ENTFERNEN!)
    setTimeout(() => {
      const count = DataflowServiceRegistry.getTriggerCallbackCount('service-id');
      console.log(`[ServiceName] [AUTO-VALIDATION] → Registered callbacks: ${count}`);
      if (count > 0) {
        DataflowServiceRegistry.triggerService('service-id');
        console.log('[ServiceName] [AUTO-VALIDATION] → TRIGGERED');
      }
    }, 4000);
  }
  
  public static getInstance(): ServiceName {
    if (!ServiceName.instance) {
      ServiceName.instance = new ServiceName();
    }
    return ServiceName.instance;
  }
}
```

---

## 🚨 AKTIVIERUNGSBEDINGUNG

**WANN wird dieses Protokoll aktiviert?**

AKTIVIERUNG ERFOLGT WENN:
├─► User meldet Fehler / Bug
├─► Log-Stream zeigt [FATAL] / [ERROR]
└─► Auto-QA meldet [FAIL]

---

## 📂 DEVTOOLS INFRASTRUKTUR (PFLICHT)
DU MUSST DIESE DOKUMENTE ZU BEGINN IMMER VOLLSÄTNDIG LESEN!
```
_devtools/
├── blueprints/ # (READ-ONLY)
│ ├── ARCH_MANIFEST.json
│ └── DATA_FLOW_MAP.md
├── control_center/ # (READ-WRITE)
│ ├── DEBUG_FEATURE_FLAGS.json
│ └── AUTOPILOT_TRIGGERS.json
└── knowledge_base/
 └── incident_reports/
```

---

## 📋 PROTOKOLL-ÜBERSICHT

```
┌─────────────────────────────────────────────────────────────────┐
│ DEBUGGING WORKFLOW │
├─────────────────────────────────────────────────────────────────┤
│ │
│ PHASE 0: KOGNITIVE ANALYSE & HYPOTHESEN │
│ └─► Scan -> 3 Hypothesen -> 3-Perspektiven-Check -> Strategie │
│ ↓ │
│ PHASE 1: INSTRUMENTIERUNG (Die Sonden) │
│ └─► Umsetzung der Strategie (JSON-Logs + Feature Flags) │
│ ↓ │
│ PHASE 2: STIMULATION (Der Trigger) │
│ └─► Ausführung via AUTOPILOT_TRIGGERS.json │
│ ↓ │
│ PHASE 3: VALIDIERUNG (Data Driven) │
│ └─► Logs prüfen -> [AUTO-QA] SUCCESS/FAIL │
│ ↓ │
│ PHASE 4: DEFINITION OF DONE │
│ └─► Sonden deaktivieren (Toggle Off) -> Report erstellen │
│ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🧠 PHASE 0: KOGNITIVE ANALYSE (PFLICHT)

Bevor eine Zeile Code geändert wird, muss der mentale Simulator laufen.

### Schritt 0.1: Reconnaissance & Hypothesen

Lade den betroffenen Code welchen du mit hilfe ein der folgenden dateien findest.

**wissens-quellen-zur Achritektur**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)
- `docs/workflows/PLANING PROTOCOL.md` (Planungs-Standards) 
- `docs/workflows/Debugging_PROTOCOL.md` (Debugging-Standards)
- `docs/workflows/DEVELOPMENT_PROTOCOL.md` (Develompent Code generierung-Standards)
Nach dem du stelle  geunden hast Analysiere erst den gesamten Flow.

**AKTION:** Erstelle exakt **3 Hypothesen** über die Fehlerursache.

1. **Hypothese A (Wahrscheinlich):** z.B. "Race Condition in DB Update"
2. **Hypothese B (Edge Case):** z.B. "Ungültiges JSON-Format vom Client"
3. **Hypothese C (Systemisch):** z.B. "Netzwerk-Timeout / Service Down"
   
   ### Schritt 0.2: 3-Perspektiven-Sequenz
   
   Jage die Hypothesen durch den Simulator.
   
   #### 🔴 KRITIKER (Safety First)
* Prüfe alle 3 Hypothesen:
  * "Wenn wir Hypothese A testen, riskieren wir Datenverlust?"
  * "Ist der Test für Hypothese C reversibel?"
* **Output:** Risiko-Bewertung pro Hypothese.
  
  #### 🟢 OPPORTUNIST (ROI)
* "Während wir Hypothese A fixen, können wir das Logging dort dauerhaft verbessern?"
* "Gibt es Quick-Wins im Code um die Fehlerstelle?"
  
  #### 🔵 ARCHITEKT (Sustainability)
* "Wie bauen wir den Test für Hypothese A so, dass er dauerhaft im System bleiben kann (via Debug Panel)?"
* **Output:** Konsistenz-Check (Naming, Pattern).
  
  ### Schritt 0.3: Synthese & Strategie
  
  Wähle die **beste Hypothese** (geringstes Risiko + höchste Wahrscheinlichkeit) und definiere die **Probe-Strategie**.
* **Ziel-Hypothese:** [Auswahl]
* **Geplante Sonden:** [Liste der Injection Points]
* **Trigger:** [Command aus Registry]

---

## 💉 PHASE 1: INSTRUMENTIERUNG (SONDEN)

Wir raten nicht. Wir implementieren die Strategie aus Phase 0.3.

### Anweisung an den LLM

1. Öffne `_devtools/control_center/DEBUG_FEATURE_FLAGS.json`.
2. Registriere neue Flags für die geplanten Sonden.
3. Injiziere den Code in den Service.

### WICHTIG: Nutze das Dataflow Debug Panel!

**Vor der Instrumentierung:**
1. Öffne Admin Bereich → System Tests → Dataflow Debug
2. Aktiviere den verdächtigen Service (Checkbox)
3. ODER: Nutze Einmal-Trigger (🎯) für Snapshot
4. ODER: Setze Auto-Trigger (⏱️ 3s) für zeitverzögerte Analyse

### Code-Pattern für neue Debug-Flags (Strict)

```typescript
// [OP-01] Strategischer Punkt: Validierungseingang
// Gesteuert durch Dataflow Debug Panel

// 1. Debug-Flag Header (am Dateianfang)
declare global {
  interface Window {
    __DEBUG_AUTH_SERVICE__?: boolean;
    __TRIGGER_AUTH_SERVICE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_AUTH_SERVICE__ ?? false;
const TRIGGER = () => window.__TRIGGER_AUTH_SERVICE__ ?? false;

// 2. In der Funktion
function validate(userObj: User, req: Request) {
  // Dauerhafter Debug-Log
  if (DEBUG()) {
    console.log('[AuthService] validate:', JSON.stringify({
      type: 'DEBUG_PROBE',
      id: 'PROBE_01',
      location: 'AuthService.validate:45',
      state: { user: userObj, headers: req.headers }
    }));
  }
  
  // Einmal-Trigger für Snapshot
  if (TRIGGER()) {
    console.log('[AuthService] 🎯 TRIGGERED:', JSON.stringify({
      type: 'TRIGGER_SNAPSHOT',
      timestamp: Date.now(),
      fullState: this.getState()
    }));
  }
}
```

---

## ⚡ PHASE 2: STIMULATION (TRIGGER)

Wir warten nicht manuell.

1. Lade `_devtools/control_center/AUTOPILOT_TRIGGERS.json`.
2. Wähle den Trigger, der **Hypothese A** provoziert.
3. Führe Command aus.

---

## 🕵️ PHASE 3: VALIDIERUNG (DATA DRIVEN)

Die Wahrheit liegt im Log-File (`_devtools/logs/console.log`).

### Analyse-Logik

1. Filtere Logs nach `DEBUG_PROBE` und `hypothesis: 'A'`.
2. Vergleiche `state` mit der Erwartung.
   **Entscheidungs-Matrix:**
* ✅ **Hypothese bestätigt:** Bug gefunden. -> Fix implementieren -> Phase 4.
* ❌ **Hypothese widerlegt:** Bug nicht reproduzierbar oder Daten unauffällig. -> **Rollback zu Phase 0.3**, wähle Hypothese B.
* ⚠️ **Fatal Error:** Rollback sofort. Kritiker-Review war fehlerhaft.

---

## 🏆 PHASE 4: DEFINITION OF DONE & REPORTING

### Schritt 4.1: Toggle Off (Nicht löschen!)

Setze in `DEBUG_FEATURE_FLAGS.json`:
`"AUTH_HYPOTHESIS_A_TRACE": false`

### Schritt 4.2: Visual Anchoring

Füge ASCII-Header in die Datei ein, falls noch nicht vorhanden.

```javascript
/*
 * SERVICE FLOW: Auth Logic
 * [START] -> [OP-01] Validate Input -> ...
 */
```

### Schritt 4.3: Incident Report

Erstelle `_devtools/knowledge_base/incident_reports/SOLVED_[ID].md`.
Inhalt:

* Gewählte Hypothese
* Erfolgreicher Trigger
* Der Fix
  ~~~
