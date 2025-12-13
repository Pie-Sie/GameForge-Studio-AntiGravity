# 🛠️ DEVELOPMENT PROTOCOL (TDD-FIRST) Version: 7.0

(Integrated Dataflow) Basis: GameForge-Architecture, DataflowServiceRegistry, CI/CD Zweck: Erstellung von Services, die "Simulation-First" entwickelt werden und nahtlos in das Admin-Debug-Panel integriert sind. Input: Ein valider Task oder Feature-Request.

## 🚦 PHASE 0: PRE-FLIGHT CHECK Bevor eine Zeile Code geschrieben wird.

0.1 Intent & TDD Definition
Aktion: Definiere das "Example Flow"-Szenario.
Frage: Was ist der minimale Ablauf, um zu beweisen, dass der Service lebt?
Beispiel: "Inventar leeren -> Item hinzufügen -> Prüfen ob Item existiert."

0.2 Registry Check
Aktion: Prüfe `src/core/ui/admin/dataflow-debugging/DataflowServiceRegistry.ts`.
Frage: Existiert bereits eine ID für diesen Service oder eine passende Kategorie?

0.3 File Sizing
Aktion: Falls bestehender Service, prüfe Komplexität (Zeilenzahl in `ARCH_MANIFEST.json`).
Regel: Bei >800 Zeilen ist besondere Vorsicht beim Refactoring geboten (isolierte Batches).

📐 PHASE 1: VISUAL FLOW DEFINITION
Wir definieren den Simulation-Flow, den die Registry ausführen wird.

/*

- EXECUTION FLOW (Example Scenario):
  

- [UI: "Run Example" Button]
  
- │
  
- ▼
  
- [Registry: triggerExample(id)]
  
- │
  
- ├──> 1. AWAIT Callback() (Im Service)
  
- │ │ • Reset State (Clean slate)
  
- │ │ • Mock Data Injection (z.B. createNode, addItem)
  
- │ │ • Async Operations (DB/API calls)
  
- │ └──> return void
  
- │
  
- ▼
  
- [Registry: triggerService(id)] (Automatisch)
  
- │
  
- └──> 2. Dump State to Console
  
- (Entwickler sieht sofort das Ergebnis der Simulation)
  */
  
---
## 🏗️ PHASE 2: INSTRUMENTED IMPLEMENTATION Integration in den Service-Code.

2.1 Import & Constants
Pfad muss exakt stimmen.

```typescript
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry'; // Pfad anpassen!

// DEBUG-PFLICHT-BLOCK
declare global {
 interface Window {
 __DEBUG_MY_SERVICE__?: boolean;
 __TRIGGER_MY_SERVICE__?: boolean;
 }
}
const DEBUG = () => window.__DEBUG_MY_SERVICE__ ?? false;

2.2 Constructor Integration (The Pattern)
WICHTIG: Cleanup-Function zurückgeben für Hot-Reload Support.

TypeScript

```
export class MyService {
    // ID muss mit Registry übereinstimmen!
    private readonly SERVICE_ID = 'my-service-category-name';

    constructor() {
        // 1. Passive Diagnose (Snapshot)
        DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
            console.log(`[${this.SERVICE_ID}] 📸 STATE:`, this.getState());
        });

        // 2. Active Simulation (TDD / Example Flow)
        DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
            console.log(`[${this.SERVICE_ID}] 🧪 Starting Simulation...`);

            // A. Reset
            this.reset();

            // B. Setup Data (Async support!)
            await this.mockInitialData();

            // C. Action
            this.performTestOperation();

            // D. Result (wird automatisch via triggerService angezeigt)
        });
    }
}
```
---
##  🔄 PHASE 3: CONTEXT SYNCHRONIZATION (THE REGISTRY) Damit der Service im Admin-Panel erscheint.

3.1 Eintrag in DataflowServiceRegistry.ts
Aktion: Öffne `src/core/ui/admin/dataflow-debugging/DataflowServiceRegistry.ts`.
Aktion: Füge Objekt in das Array `SERVICE_DEFINITIONS` ein.

TypeScript

```
{ 
  id: 'my-service-category-name', // MUSS matchen mit SERVICE_ID
  name: 'MyServiceName', 
  filePath: 'src/core/services/...', 
  category: 'services', // oder 'ecs', 'ui', etc.
  lineCount: 0, // Wird durch Skript gesetzt
  debugFlagName: '__DEBUG_MY_SERVICE__',
  triggerFlagName: '__TRIGGER_MY_SERVICE__',
  autoTriggerDelay: 0, 
  autoTriggerEnabled: false, 
  isEnabled: false, 
  logPrefixes: ['[MyService]'] 
},
```

3.2 Manifest Update
Aktion: Führe Skript aus, um Zeilenzahlen zu aktualisieren und JSON zu validieren.
Befehl: `powershell -ExecutionPolicy Bypass -File scripts/update-manifest-stats.ps1`

3.3 UI-Check (DataflowDebuggingPanel)
Info: Das Panel rendert automatisch den "Run Example" Button (🧪), sobald `registerExampleCallback` zur Laufzeit aufgerufen wurde. Kein manuelles UI-Update nötig, wenn Phase 2 korrekt war.
---
## 🛡️ PHASE 4: VALIDIERUNG Checkliste vor Abschluss.

- [ ] **ID Match:** Stimmt die ID im `SERVICE_DEFINITIONS` Array exakt mit der im `registerExampleCallback` überein?
  
- [ ] **Async Safety:** Werden Datenbank-Operationen im Example-Callback mit `await` ausgeführt?
  
- [ ] **No Self-Trigger:** Der Example-Callback ruft NICHT `triggerService` auf (das macht die Registry automatisch).
  
- [ ] **Persistence:** Der Service überlebt einen Page-Reload (Registry lädt Flags aus localStorage).
---

## 🏁 PHASE 5: ÜBERGABE Output an User:

✅ SERVICE INTEGRATED

1. **Registry:** Eintrag in `SERVICE_DEFINITIONS` erstellt.
  
2. **Logic:** `registerExampleCallback` implementiert.
  
3. **Manifest:** `ARCH_MANIFEST.json` via Skript aktualisiert.
  

👉 **Test:** Öffne Admin Panel -> Tab "Dataflow" -> Suche Service -> Klicke 🧪 Icon.