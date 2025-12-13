# 🐞 AUTONOMOUS DEBUGGING PROTOCOL (ADP-v2.1)

**Version:** 2.1
**Erstellt:** 2025-11-29
**Zweck:** Autonomer Debugging-Loop mit Hypothesen-basierter Analyse
**Anwendung:** Bugfixing in unkommentierten Microservices

---

## 🚨 AKTIVIERUNGSBEDINGUNG

**WANN wird dieses Protokoll aktiviert?**

AKTIVIERUNG ERFOLGT WENN:
├─► User meldet Fehler / Bug
├─► Log-Stream zeigt [FATAL] / [ERROR]
└─► Auto-QA meldet [FAIL]

---

## 📂 DEVTOOLS INFRASTRUKTUR (PFLICHT)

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

Lade den betroffenen Code (via `ARCH_MANIFEST.json`). Analysiere den Flow.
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
   
   ### Code-Pattern (Strict JSON)
   
   ```javascript
   // [OP-01] Strategischer Punkt: Validierungseingang
   // Gesteuert durch Debug Panel (Architekt-Requirement)
   if (DebugPanel.isEnabled('AUTH_HYPOTHESIS_A_TRACE')) {
   console.log(JSON.stringify({
   type: 'DEBUG_PROBE',
   id: 'PROBE_01',
   hypothesis: 'A',
   location: 'AuthService.validate:45',
   state: { user: userObj, headers: req.headers }
   }));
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
