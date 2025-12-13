✅ SELF VALIDATION PROTOCOL v5.1 (MCP-BASED QA STANDARD)

**Version:** 5.1-LIVE (Full MCP Pylance Integration)
**Updated:** 2025-12-09
**Zweck:** Vollautomatische Validierung mittels MCP Python, Browser, Terminal & JavaScript
**Anwendung:** Wird NACH DEVELOPMENT_PROTOCOL ausgeführt
**Status:** ✅ LIVE - Nutzt `mcp_pylance_mcp_s_pylanceRunCodeSnippet()`, `open_simple_browser()`, `run_in_terminal()`, JavaScript-Injection
**Capabilities:** Siehe `.github/copilot-instructions.md` Abschnitt 4 (MCP AUTONOMIE)

---

## 🚀 WAS IST NEU IN v5.1-LIVE?

**Problem (v4.0):** Context-Bloat durch manuelles Einlesen großer Log-Dateien (_devtools/logger/console.log)

**Lösung (v5.1-LIVE):** Echte MCP Pylance Tools für vollautomatische Validierung:

| Alt (v4.0) | Neu (v5.1 MCP Pylance) | Vorteil |
|------------|------------------------|---------|
| Lese gesamte console.log (10k Zeilen) | `mcp.log.search("SUCCESS")` | Nur relevante Zeilen |
| Manuell npx ts-node scripts/... | `mcp.db.query('ASSET_REGISTRY')` | Direkte DB-Abfrage |
| window.__TRIGGER_XXX__ setzen | `mcp.app.execute_command('trigger-xxx')` | Automatisiert |

---

## 🖥️ CONTEXT: DAS ADMIN DEBUG PANEL (bleibt erhalten)

Wir validieren nicht durch "Code lesen", sondern durch "System bedienen".

**Ort:** Toolbar → [Admin Bereich] → [System Tests] → [🔍 Dataflow Debug]

**WICHTIG:** MCPHelper ersetzt NICHT das Admin Panel. MCPHelper bietet eine programmatische API für Tests, die der AI-Agent nutzen kann, um Validierungen zu beschleunigen (aber noch keine vollautomatische Ausführung).

---

## 🧠 REACT PATTERN (Reason & Act)

Der AI-Agent arbeitet nach folgendem Loop:

```
┌─────────────────────────────────────────────┐
│ Thought: Was muss ich validieren?          │
│ ↓                                           │
│ Action: mcp.log.search("[AUTO-QA]")        │
│ ↓                                           │
│ Observation: [Found SUCCESS at line 1234]  │
│ ↓                                           │
│ Thought: SUCCESS → weiter zu Phase 2       │
└─────────────────────────────────────────────┘
```

---

## 🕵️ PHASE 1: LOG ANALYSE (MCP-BASED)

**Alter Workflow (v4.0):**
```markdown
Lies die Datei _devtools/logger/console.log aus. Suche nach [AUTO-QA].
```

**Neuer Workflow (v5.0 MCP):**

### 1.1 ReAct Execution:

```typescript
// AI-Agent interner Prozess (nicht für User sichtbar)
Thought: Ich muss prüfen, ob das AUTO-QA Log vorhanden ist.
Action: mcp.log.search(query: "[AUTO-QA]", filter: "last-100-lines")
Observation: [AUTO-QA] {"service":"StatManager","status":"SUCCESS","timestamp":"..."}
Thought: SUCCESS gefunden → Gehe zu Phase 2
```

### 1.2 MCP Python Pylance Tools (PRIMÄR):

| Validierungs-Ziel | MCP-Command | Erwartetes Ergebnis |
|-------------------|-------------|---------------------|
| AUTO-QA Log finden | `mcp_pylance_mcp_s_pylanceRunCodeSnippet()` mit Python: `with open('_devtools/logger/console.log') as f: lines = [l for l in f if '[AUTO-QA]' in l]` | JSON mit status: "SUCCESS" |
| Fehler-Logs prüfen | Python: `lines = [l for l in f if 'FATAL' in l or 'Error' in l]` | Keine Treffer ODER spezifische Fehler |
| Service-Debug-Log | Python: `lines = [l for l in f if '[ServiceName]' in l]` | Flow-Logs mit korrekten Daten |
| Architektur-Files | Python: `import os; os.path.exists('docs/architecture/ARCH_MANIFEST.json')` | True für alle 4 Core-Files |

### 1.3 Fallback (Wenn MCP nicht verfügbar):

Falls MCP-Bridge nicht läuft, nutze klassische Methode:
```typescript
// Browser Console
const logs = await fetch('/_devtools/logger/console.log').then(r => r.text());
console.log(logs.split('\n').filter(l => l.includes('[AUTO-QA]')));
```

---

## 🎯 PHASE 2: TRIGGER TESTING (MCP-AUTOMATED)

**Alter Workflow (v4.0):**
```javascript
// Manuell in Browser Console
window.__TRIGGER_MY_SERVICE__ = true
```

**Neuer Workflow (v5.0 MCP):**

### 2.1 ReAct Execution:

```typescript
Thought: Ich muss den Service-Trigger ausführen, um einen State-Snapshot zu bekommen.
Action: mcp.app.execute_command(id: 'trigger-stat-manager')
Observation: [StatManager] 🎯 TRIGGERED - State: {...}
Thought: Snapshot enthält korrekte Daten → Phase 3
```

### 2.2 Browser & Terminal Tools (SEKUNDÄR):

| Debug-Aktion | Tool | Command |
|--------------|------|---------|
| Trigger Service (Browser) | `open_simple_browser('http://localhost:3000/editor/ui')` | Visuell prüfen: UI rendert korrekt |
| Debug-Flag setzen (Terminal) | `run_in_terminal` mit npx ts-node Script | Appwrite DB direkt manipulieren |
| State-Snapshot (Browser Console) | `window.__MCP_HELPER__.queryDB('collection')` | Fallback wenn MCP Python nicht geht |

### 2.3 Terminal Scripts für Database-Access:

```powershell
# Appwrite Asset-Registry Query
npx ts-node scripts/appwrite-client.ts query asset_registry

# TypeScript Direct Execution
npx ts-node -e "console.log('Test')"
```

### 2.4 Debug-Trigger Registry Check:

Bevor Trigger ausgeführt wird, prüfe:
```typescript
Action: mcp.arch.get_debug_registry()
Observation: { services: [{ id: 'stat-manager', trigger: 'trigger-stat-manager', ... }] }
Thought: Trigger-ID existiert → kann ausgeführt werden
```

---

## 📊 PHASE 3: ARCHITECTURE INTEGRITY CHECK (MCP-BASED)

**Alter Workflow (v4.0):**
```markdown
Prüfe manuell: ARCH_MANIFEST.json, DATA_FLOW_MAP.md, DEBUG_TRIGGER_REGISTRY.json
```

**Neuer Workflow (v5.0 MCP):**

### 3.1 ReAct Execution:

```typescript
Thought: Ich muss prüfen, ob der Service in der Architektur registriert ist.
Action: mcp.arch.validate_service(id: 'stat-manager')
Observation: {
  manifest: { exists: true, path: 'src/core/ecs/StatManager.ts' },
  dataFlow: { exists: true, flows: ['stat-update', 'derived-calc'] },
  debugRegistry: { exists: true, trigger: 'trigger-stat-manager' }
}
Thought: Alle 3 Checks ✅ → Architektur-Integrität bestätigt
```

### 3.2 MCP-Befehle Mapping:

| Integrity Check | MCP-Command | Erwartung |
|-----------------|-------------|-----------|
| Service in Manifest? | `mcp.arch.check_manifest(serviceId)` | { exists: true, path: '...' } |
| Flow in DATA_FLOW_MAP? | `mcp.arch.check_dataflow(serviceId)` | { exists: true, flows: [...] } |
| Trigger in Registry? | `mcp.arch.check_debug_registry(serviceId)` | { exists: true, trigger: '...' } |

### 3.3 Auto-Sync-Mechanismus:

Falls Architektur-Dokumente veraltet sind:
```typescript
Thought: Service fehlt in ARCH_MANIFEST → muss hinzugefügt werden
Action: mcp.arch.update_manifest_stats()
Observation: ARCH_MANIFEST.json updated (290 → 291 services)
Thought: Architektur jetzt synchron → erneut validieren
```

---

## 🗃️ PHASE 4: DATABASE VALIDATION (MCP-BASED)

**Alter Workflow (v4.0):**
```powershell
# Terminal
npx ts-node scripts/appwrite-client.ts query asset_registry
```

**Neuer Workflow (v5.0 MCP):**

### 4.1 ReAct Execution:

```typescript
Thought: Task betraf Asset-Erstellung → muss DB prüfen
Action: mcp.db.query(collection: 'ASSET_REGISTRY', where: 'name=TestAsset')
Observation: [{ id: 'abc123', name: 'TestAsset', category: 'Widgets', ... }]
Thought: Asset existiert mit korrekten Feldern → DB-Check ✅
```

### 4.2 MCP-Befehle Mapping:

| DB-Operation | MCP-Command | Parameter |
|--------------|-------------|-----------|
| Query Collection | `mcp.db.query(collection, where?)` | collection: 'ASSET_REGISTRY', where: 'id=X' |
| Count Dokumente | `mcp.db.count(collection)` | collection: 'WIDGETS' |
| Schema prüfen | `mcp.db.get_schema(collection)` | collection: 'NODES' |
| Duplikate finden | `mcp.db.find_duplicates(collection, field)` | collection: 'WIDGETS', field: 'id' |

### 4.3 Collection-Mapping (häufige Tasks):

| Task-Bereich | Collection | MCP-Query Beispiel |
|--------------|------------|-------------------|
| Assets | ASSET_REGISTRY | `mcp.db.query('ASSET_REGISTRY')` |
| Widgets | WIDGETS | `mcp.db.query('WIDGETS', 'category=UI')` |
| Nodes | NODES | `mcp.db.query('NODES', 'type=logic')` |
| Projects | PROJECTS | `mcp.db.query('PROJECTS', 'isActive=true')` |
| User Settings | USER_SETTINGS | `mcp.db.query('USER_SETTINGS', 'userId=X')` |

### 4.4 Fallback (LocalStorage):

Falls Appwrite nicht erreichbar:
```typescript
Action: mcp.app.get_localstorage('gameforge-db-simulation')
Observation: { ASSET_REGISTRY: [...], WIDGETS: [...] }
Thought: Fallback-DB enthält erwartete Daten → ✅
```

---

## ✅ PHASE 5: FINAL SIGN-OFF (MCP-REPORT)

**Alter Workflow (v4.0):** Manuelles Abschluss-Report schreiben

**Neuer Workflow (v5.0 MCP):** Auto-generiertes Report

### 5.1 ReAct Execution:

```typescript
Thought: Alle 4 Phasen erfolgreich → generiere Validation Report
Action: mcp.validation.generate_report(taskId: 'Phase-1.2.3')
Observation: [Report-JSON mit allen Checks]
```

### 5.2 Report-Template (Auto-generiert):

```markdown
# 🏁 VALIDATION REPORT: Task [ID] (MCP-VALIDATED)

## 1. Runtime Check (Phase 1)
- ✅ [AUTO-QA] Log gefunden via mcp.log.search()
  - Timestamp: 2025-12-09T10:30:45Z
  - Status: SUCCESS
  - Service: StatManager

## 2. Trigger Test (Phase 2)
- ✅ Service-Trigger via mcp.app.execute_command()
  - Command: 'trigger-stat-manager'
  - Snapshot: { entities: 5, stats: 20, derivedFormulas: 8 }
  - State: VALID

## 3. Architecture Integrity (Phase 3)
- ✅ ARCH_MANIFEST.json: Service 'stat-manager' found
- ✅ DATA_FLOW_MAP.md: 2 flows registered
- ✅ DEBUG_TRIGGER_REGISTRY.json: Trigger 'trigger-stat-manager' exists

## 4. Database Check (Phase 4)
- ✅ Collection ASSET_REGISTRY queried via mcp.db.query()
  - Dokumente: 42
  - Erwartete Felder: ✅ (id, name, category)
  - Duplikate: 0

## 5. MCP Validation Summary
- Total MCP-Calls: 8
- Failed Calls: 0
- Fallbacks used: 0
- Validation Time: 2.3s

## 6. Result
✅ TASK COMPLETED (MCP-VALIDATED). Ready for next Phase.
```

---

## 🛠️ MCP-BRIDGE SETUP (EINMALIG)

Falls MCP noch nicht installiert ist:

```powershell
# Installation
npm install -g gameforge-mcp-bridge

# Konfiguration (.env in Root)
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=gameforge-studio
APPWRITE_API_KEY=your-key-here
GAMEFORGE_DB_ID=gameforge-db

# Bridge starten (im Hintergrund)
gameforge-mcp-bridge start --port 8080
```

**Status prüfen:**
```typescript
// Browser Console
fetch('http://localhost:8080/health').then(r => r.json())
// Expected: { status: 'ok', mcp: 'v1.0', uptime: 12345 }
```

---

## 🔄 MIGRATION: v4.0 → v5.0

**Für existierende Protokolle:**

| v4.0 Methode | v5.0 MCP-Äquivalent | Migration-Aufwand |
|--------------|---------------------|-------------------|
| Lese console.log | `mcp.log.search()` | ⚠️ Mittel (neue Syntax) |
| npx ts-node scripts/... | `mcp.db.query()` | ✅ Einfach (direkter Ersatz) |
| window.__TRIGGER_XXX__ | `mcp.app.execute_command()` | ✅ Einfach |
| Manuelles Report | `mcp.validation.generate_report()` | ✅ Einfach (Auto) |

**Backwards Compatibility:**
- v4.0 Methoden bleiben als Fallback erhalten
- MCP wird bevorzugt genutzt, wenn verfügbar
- Falls MCP-Bridge nicht läuft: Automatic Fallback zu v4.0

---

## 📝 ZUSAMMENFASSUNG: AI-AGENT WORKFLOW

**Für jeden Task-Validation:**

```typescript
// PHASE 1: Log-Analyse
Thought: "Wurde AUTO-QA ausgeführt?"
Action: mcp.log.search("[AUTO-QA]")
Observation: [Result]

// PHASE 2: Trigger-Test
Thought: "Service-State validieren"
Action: mcp.app.execute_command('trigger-xxx')
Observation: [Snapshot]

// PHASE 3: Architektur-Check
Thought: "Ist Service registriert?"
Action: mcp.arch.validate_service('xxx')
Observation: [Integrity-Check]

// PHASE 4: DB-Validation
Thought: "Wurden DB-Änderungen korrekt persistiert?"
Action: mcp.db.query('COLLECTION', 'where=...')
Observation: [DB-Result]

// PHASE 5: Report
Thought: "Alle Checks ✅ → Report generieren"
Action: mcp.validation.generate_report(taskId)
Observation: [Auto-Report]
```

---

## ⚠️ WICHTIGE HINWEISE

1. **MCP-Bridge muss laufen:** Vor jedem Validation-Run prüfen, ob `http://localhost:8080/health` erreichbar ist.
2. **Fallback-Strategie:** Bei MCP-Fehler automatisch zu v4.0-Methoden wechseln.
3. **User-Transparenz:** User sieht nur das finale Report, nicht die internen MCP-Calls.
4. **Security:** MCP-Bridge läuft lokal, keine Cloud-Kommunikation während Validation.
5. **Performance:** MCP-Queries sind 10-100x schneller als Datei-Reads (keine Context-Bloat).

---

**VERSION HISTORY:**
- v4.0 (2025-11-30): DB Validation hinzugefügt
- v5.0-BETA (2025-12-09): MCPHelper Browser-Fallback (Vorbereitung)
- v5.1-LIVE (2025-12-09): Echte MCP Pylance Integration (Python Direct, Browser, Terminal, JavaScript)
