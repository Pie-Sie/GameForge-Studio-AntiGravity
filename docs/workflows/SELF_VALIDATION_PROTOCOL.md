✅ SELF VALIDATION PROTOCOL (QA STANDARD)

Version: 4.0 (Verification Only + DB Validation)
Zweck: Validierung implementierter Tasks mittels Admin-Tools, Logs und Datenbank-Queries.
Anwendung: Wird NACH DEVELOPMENT_PROTOCOL ausgeführt.

🖥️ CONTEXT: DAS ADMIN DEBUG PANEL

Wir validieren nicht durch "Code lesen", sondern durch "System bedienen".

Ort: Toolbar → [Admin Bereich] → [System Tests] → [🔍 Dataflow Debug]

🕵️ PHASE 1: LOG ANALYSE (PASSIVE)

Lies die Datei _devtools/logger/console.log aus. Suche nach dem [AUTO-QA] Eintrag, den das DEVELOPMENT_PROTOCOL erzeugt hat.

Such-Muster:

"[AUTO-QA] {"service":"...","status":"SUCCESS"}"


SUCCESS gefunden? → Gehe zu Phase 2.

FAIL gefunden? → Task fehlgeschlagen. Zurück zu Development.

Kein Eintrag? → Auto-QA Timer fehlt oder App ist abgestürzt.

🎯 PHASE 2: TRIGGER TESTING (ACTIVE)

Nutze die im Code implementierten __TRIGGER__ Flags.

Simulation: Simuliere einen Klick auf den "Trigger Button" im Admin Panel, indem du (mental oder via Console) den Trigger ausführst:
window.__TRIGGER_MY_SERVICE__ = true

Log Prüfung: Suche im Log nach:
[MyService] 🎯 TRIGGERED

Snapshot Analyse: Prüfe das JSON-Objekt hinter dem Trigger-Log. Sind die Daten (State, IDs) korrekt?

📊 PHASE 3: ARCHITECTURE INTEGRITY CHECK

Prüfe, ob der Entwickler (du im vorherigen Schritt) sauber gearbeitet hat.

Manifest Check: Steht der Service in ARCH_MANIFEST.json?

Flow Check: Ist der Flow in DATA_FLOW_MAP.md?

Registry Check: Existiert der Eintrag in DEBUG_TRIGGER_REGISTRY.json?

Regel: Wenn eine Datei fehlt, ist der Task NICHT validiert.

🗃️ PHASE 4: DATABASE VALIDATION (NEU - v4.0)

Bei Tasks die Datenbank-Änderungen beinhalten, MUSS eine DB-Query durchgeführt werden.

### 4.1 Appwrite Collection Query
Führe einen Terminal-Befehl aus um die relevante Collection zu prüfen:

```powershell
# Beispiel: Asset Registry prüfen
npx ts-node scripts/appwrite-client.ts query asset_registry

# Oder via dataService im Browser:
# Console → dataService.getAll('ASSET_REGISTRY').then(console.log)
```

### 4.2 Erwartete Validierung
- Prüfe ob die erwarteten Dokumente existieren
- Prüfe ob die Felder korrekt strukturiert sind
- Prüfe ob keine Duplikate entstanden sind

### 4.3 Fallback: LocalStorage Query
Falls DB nicht erreichbar, prüfe localStorage:

```javascript
// Console
JSON.parse(localStorage.getItem('gameforge-db-simulation'))
```

### 4.4 DB-Collections für häufige Tasks
| Task-Bereich | Collection | Key-Fields |
|--------------|------------|------------|
| Assets | ASSET_REGISTRY | id, name, category, author |
| Widgets | WIDGETS | id, componentType, category |
| Nodes | NODES | id, type, category |
| Projects | PROJECTS | id, name, isActive |
| User Settings | USER_SETTINGS | userId, settings |

✅ PHASE 5: FINAL SIGN-OFF

Wenn Phase 1-4 erfolgreich waren, generiere den Abschluss-Report:

# 🏁 VALIDATION REPORT: Task [ID]

## 1. Runtime Check
- ✅ [AUTO-QA] Log gefunden (Timestamp: ...)
- ✅ Trigger-Snapshot validiert (State OK)

## 2. Integrity Check
- ✅ Code entspricht Architecture Manifest
- ✅ Debug Registry ist aktuell

## 3. Database Check (NEU)
- ✅ Collection X enthält Y Dokumente
- ✅ Erwartete Felder vorhanden
- ✅ Keine Duplikate

## 4. Result
TASK COMPLETED. Ready for next Phase.
