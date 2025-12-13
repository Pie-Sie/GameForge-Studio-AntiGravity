# Task Execution & Quality Assurance Protocol

---

## 0. 🎯 DATAFLOW DEBUG SYSTEM (PFLICHT BEI DEBUGGING)

**Bei jedem Debugging-Task MUSS das Dataflow Debug Panel genutzt werden!**

### Zugriff:
```
Toolbar → [Admin Bereich] → [System Tests] Tab → [🔍 Dataflow Debug] SubTab
```

### Drei Debug-Methoden:

| Methode | UI-Element | Wirkung | Anwendung |
|---------|------------|---------|-----------|
| **Dauerhaft** | ✅ Checkbox | `__DEBUG_XXX__` = true | Kontinuierliches Logging |
| **Einmal-Trigger** | 🎯 Button | `__TRIGGER_XXX__` für 100ms | Snapshot des aktuellen Zustands |
| **Auto-Trigger** | ⏱️ + Sekunden | Trigger nach X Sekunden | Zeitverzögerte Analyse |

### Code-Pattern für neue Services:

```typescript
// Am Dateianfang
declare global {
  interface Window {
    __DEBUG_SERVICE_NAME__?: boolean;
    __TRIGGER_SERVICE_NAME__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SERVICE_NAME__ ?? false;
const TRIGGER = () => window.__TRIGGER_SERVICE_NAME__ ?? false;

// In Funktionen
if (DEBUG()) console.log('[ServiceName] Operation:', data);
if (TRIGGER()) console.log('[ServiceName] 🎯 TRIGGERED:', fullState);
```

---

## 1. 👁️ USER-VALIDIERUNG VOR TASK-BEARBEITUNG (PFLICHT)

**Grundregel:** Du darfst NIEMALS mit der Implementation starten OHNE vorherige User-Validierung.
**Der 3-Schritte-Workflow:**

1. **Task Analyse:** Lese `ToDo.md` und bestimme den betroffenen Bereich (Context).
2. **Interpretation Präsentieren:** Gib IMMER folgenden Block aus und WARTE:

```markdown
## 📝 Task [ID] Interpretation
**Ziel:** [1 Satz]
**Lösungsansatz:** [Nummerierte Liste]
**Auto-QA Strategie:** [Was wird nach 2s automatisch geprüft & geloggt?]
**Komponenten:** [Dateiliste Neu/Geändert]
**Use Case:** [Wie nutzt der Template Admin das?]
**Ist diese Interpretation korrekt?**
```

3. **Warten:** Tue NICHTS, bis der User "Start" oder "Ja" sagt.

---

## 2. 📌 KONTEXT & UMGEBUNG (KRITISCH)

Die Applikation läuft **IMMER** auf `http://localhost:3000/`. Starte niemals einen neuen Server.
**Wähle vor jedem Debugging/Feature den korrekten Editor-Kontext:**

| Problem-Bereich | URL / Route | Aktion |
| :--- | :--- | :--- |
| **Visuelle UI / CSS / Widgets** | `/editor/ui` | Öffne UI Editor, untersuche Canvas/Properties. |
| **Business Logic / Nodes** | `/editor/logic` | Öffne Logic Graph, untersuche Node-Verbindungen. |
| **Fenster / OS-Verhalten** | `/editor/windows` | Öffne Windows Editor (Taskbar/Desktop). |
| **Allgemein / Startup** | `/` | Prüfe Dashboard & Login. |

*Regel:* Wenn du einen Bug im "Button Styling" fixen sollst, navigiere gedanklich und im Browser (`open_simple_browser`) immer zuerst zum **UI Editor**.

---

## 3. 🧪 TEST-PROTOKOLL & AUTO-QA (DEV-LOGGER)

Wir verlassen uns nicht auf visuelle Konsolen. Wir nutzen den **Dev-Logger**.

### A. Das "Auto-QA" Pattern (Pflicht)

Jede Änderung muss sich selbst in die Log-Datei schreiben.

1. **Implementierung:** Nutze `setTimeout` (2000ms), prüfe DOM/State.
2. **Logging:** Sende Ergebnis via `[AUTO-QA]` JSON an den Server.
   - *Gut:* `console.log('[AUTO-QA]', JSON.stringify({ status: 'SUCCESS' }))`
   - *Schlecht:* `console.log('Es geht')`

### B. Der Validierungs-Loop (KI-Autonomie)

1. **Code schreiben:** Implementiere Feature + Auto-QA Logik.
2. **Warten:** Gib dem Browser 3-5 Sekunden Zeit (Rendering + Timeout).
3. **Log Prüfen (Deine Wahrheit):**
   - Lies die Datei: `_devtools/logger/console.log`
   - Suche nach: `[AUTO-QA]` Einträgen seit dem letzten Timestamp.
   - Suche nach: `[FATAL]` oder `[ERROR]` Einträgen.
4. **Reaktion:**
   - **Log enthält SUCCESS:** Task erledigt. Melde Erfolg.
   - **Log enthält FAIL/ERROR:** Analysiere den Trace in der Datei. Repariere den Code. Wiederhole Loop.
   - **Log leer:** Der `client.js` Logger feuert nicht oder App ist gefroren. Prüfe Netzwerkanbindung.

---

## 4. ✅ VALIDIERUNGS-CHECKLISTE (OUTPUT)

Am Ende eines Tasks:

```markdown
🔍 Dev-Logger Analyse - Task [ID]

### 📄 Log-Datei Status (_devtools/logger/console.log)

- [ ] Auto-QA Status: **SUCCESS** (Timestamp: ...)
- [ ] Keine Exceptions / Fatal Errors gefunden.

### 🎯 Kontext Check

- Getestet in Umgebung: **[UI Editor / Logic Graph / Windows Editor]**

### ✅ User-Bestätigung erforderlich

Das System meldet "Grün". Bitte bestätige visuell.
```
