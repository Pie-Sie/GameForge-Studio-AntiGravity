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

---

## 🎮 PHASE 6: DEV TEST ASSET INTEGRATION (PRACTICAL TESTING)

**Zweck:** Jedes Feature/Widget MUSS eine vollständig funktionsfähige Test-Version im "Dev Test Asset" haben.

**Komponenten:**
1. **Vorkonfigurierte Datenbankeinträge** (Seed Data im Dev Test Asset)
2. **Test-Funktion** (Ausführbarer Code für manuelle Tests)
3. **Test-Modal** (UI zum Testen ohne Code-Änderungen)

---

### 6.1 Dev Test Asset Struktur

**Location:** `Dev Test Asset` (Virtual Asset, siehe AssetManagerService.ts Line 584)

```typescript
// Dev Test Asset Manifest (Virtual)
{
  id: 'dev-test-asset',
  name: 'Dev Test Asset',
  category: 'utility',
  dbSchema: {
    collections: [
      'drop_tables',      // ✅ Drop System
      'tasks',            // ✅ Progression System (Future)
      'achievements',     // ✅ Progression System (Future)
      'test_data'         // ✅ Generic Test Collection
    ]
  },
  testData: {
    // Seed Data für Tests (siehe 6.2)
  }
}
```

---

### 6.2 Test Data Seeding (Automatisch beim Asset-Load)

**Pattern:** Seed Data wird automatisch in Private DB geladen, wenn Dev Test Asset instanziiert wird.

**Implementation:** `src/core/services/AssetInstantiationService.ts` (seedTestData-Methode)

#### Beispiel: Drop System Test Data

```typescript
// AssetInstantiationService.ts (Line 230+)
private async seedTestData(adapter: IDatabaseAdapter, manifest: AssetManifest): Promise<void> {
  if (manifest.id === 'dev-test-asset') {
    // ============================================
    // DROP SYSTEM TEST DATA
    // ============================================
    
    // Test Drop Table 1: Basic Loot (50/50)
    try {
      await adapter.create('drop_tables', {
        tableId: 'test-basic-loot',
        modId: 'dev-test-asset',
        name: 'Basic Loot (Test)',
        triggerType: 'manual',
        entries: JSON.stringify([
          {
            itemId: 'health_potion',
            chance: 0.5,
            quantity: { min: 1, max: 3 }
          },
          {
            itemId: 'mana_potion',
            chance: 0.5,
            quantity: { min: 1, max: 2 }
          }
        ]),
        isActive: true,
        createdAt: new Date().toISOString()
      });
      console.log('[DevTestAsset] ✅ Seeded Drop Table: Basic Loot');
    } catch (e) {
      console.warn('[DevTestAsset] ⚠️ Drop Table already exists or failed:', e);
    }

    // Test Drop Table 2: Rare Loot (90/10)
    try {
      await adapter.create('drop_tables', {
        tableId: 'test-rare-loot',
        modId: 'dev-test-asset',
        name: 'Rare Loot (Test)',
        triggerType: 'achievement',
        entries: JSON.stringify([
          {
            itemId: 'common_sword',
            chance: 0.9,
            quantity: { min: 1, max: 1 }
          },
          {
            itemId: 'legendary_sword',
            chance: 0.1,
            quantity: { min: 1, max: 1 }
          }
        ]),
        isActive: true,
        createdAt: new Date().toISOString()
      });
      console.log('[DevTestAsset] ✅ Seeded Drop Table: Rare Loot');
    } catch (e) {
      console.warn('[DevTestAsset] ⚠️ Drop Table already exists or failed:', e);
    }

    // Test Drop Table 3: Complex Multi-Item
    try {
      await adapter.create('drop_tables', {
        tableId: 'test-complex-loot',
        modId: 'dev-test-asset',
        name: 'Complex Loot (Test)',
        triggerType: 'task_complete',
        entries: JSON.stringify([
          { itemId: 'gold', chance: 0.5, quantity: { min: 10, max: 50 } },
          { itemId: 'silver', chance: 0.3, quantity: { min: 5, max: 20 } },
          { itemId: 'gem', chance: 0.15, quantity: { min: 1, max: 3 } },
          { itemId: 'artifact', chance: 0.05, quantity: { min: 1, max: 1 } }
        ]),
        isActive: true,
        createdAt: new Date().toISOString()
      });
      console.log('[DevTestAsset] ✅ Seeded Drop Table: Complex Loot');
    } catch (e) {
      console.warn('[DevTestAsset] ⚠️ Drop Table already exists or failed:', e);
    }
  }
}
```

---

### 6.3 Test Functions (Browser Console API)

**Pattern:** Expose Test-Funktionen global für schnelle manuelle Tests.

**Implementation:** `src/core/drop/DropManager.ts` (Constructor)

```typescript
// DropManager.ts (Constructor Ende)
constructor() {
  // ... existing code ...

  // 🧪 DEV TEST FUNCTIONS (Browser Console API)
  if (typeof window !== 'undefined') {
    window.GameForgeDropManager = {
      // Test Function 1: Roll Test Drop Table
      testRollBasicLoot: async () => {
        console.log('🎲 Rolling "Basic Loot (Test)" table...');
        const result = await this.roll('test-basic-loot');
        console.log('✅ Roll Result:', result);
        return result;
      },

      // Test Function 2: Roll Rare Loot (10% Legendary)
      testRollRareLoot: async () => {
        console.log('🎲 Rolling "Rare Loot (Test)" table (90% Common, 10% Legendary)...');
        const result = await this.roll('test-rare-loot');
        console.log('✅ Roll Result:', result);
        return result;
      },

      // Test Function 3: Roll Complex Loot
      testRollComplexLoot: async () => {
        console.log('🎲 Rolling "Complex Loot (Test)" table (Multi-Item)...');
        const result = await this.roll('test-complex-loot');
        console.log('✅ Roll Result:', result);
        return result;
      },

      // Test Function 4: List All Drop Tables
      testListTables: async () => {
        console.log('📋 Listing all Drop Tables...');
        const tables = await this.listDropTables();
        console.log('✅ Drop Tables:', tables);
        return tables;
      },

      // Test Function 5: Stress Test (100 Rolls)
      testStress: async () => {
        console.log('🔥 Stress Test: Rolling "Basic Loot" 100x...');
        const results: Record<string, number> = {};
        
        for (let i = 0; i < 100; i++) {
          const result = await this.roll('test-basic-loot');
          if (result.items.length > 0) {
            const itemId = result.items[0].itemId;
            results[itemId] = (results[itemId] || 0) + 1;
          }
        }
        
        console.log('✅ Stress Test Results (100 rolls):', results);
        console.log('📊 Distribution:', {
          health_potion: `${((results['health_potion'] || 0) / 100 * 100).toFixed(1)}%`,
          mana_potion: `${((results['mana_potion'] || 0) / 100 * 100).toFixed(1)}%`
        });
        return results;
      }
    };

    console.log('🧪 Dev Test Functions loaded:');
    console.log('  • window.GameForgeDropManager.testRollBasicLoot()');
    console.log('  • window.GameForgeDropManager.testRollRareLoot()');
    console.log('  • window.GameForgeDropManager.testRollComplexLoot()');
    console.log('  • window.GameForgeDropManager.testListTables()');
    console.log('  • window.GameForgeDropManager.testStress()');
  }
}
```

---

### 6.4 Test Modal (UI-Based Testing)

**Pattern:** Erstelle ein Test-Modal, das ALLE Test-Funktionen ohne Console-Zugriff ausführbar macht.

**Implementation:** `src/core/ui/modals/DevTestModal.tsx`

```tsx
/**
 * DevTestModal.tsx
 * 
 * Universal Test Modal für Dev Test Asset Features
 * Ermöglicht Feature-Testing ohne Browser Console
 */

import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import './DevTestModal.css';

interface TestResult {
  feature: string;
  status: 'success' | 'error';
  data: any;
  timestamp: string;
}

export const DevTestModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ 
  isOpen, 
  onClose 
}) => {
  const [results, setResults] = useState<TestResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const runTest = async (feature: string, testFn: () => Promise<any>) => {
    setIsLoading(true);
    try {
      const data = await testFn();
      setResults(prev => [{
        feature,
        status: 'success',
        data,
        timestamp: new Date().toISOString()
      }, ...prev]);
    } catch (error: any) {
      setResults(prev => [{
        feature,
        status: 'error',
        data: error.message,
        timestamp: new Date().toISOString()
      }, ...prev]);
    }
    setIsLoading(false);
  };

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div className="dev-test-modal-overlay">
      <div className="dev-test-modal">
        <div className="dev-test-modal-header">
          <h2>🧪 Dev Test Asset - Feature Testing</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="dev-test-modal-body">
          {/* DROP SYSTEM TESTS */}
          <div className="test-category">
            <h3>🎲 Drop System Tests</h3>
            <div className="test-buttons">
              <button 
                onClick={() => runTest('Drop: Basic Loot', 
                  () => window.GameForgeDropManager.testRollBasicLoot()
                )}
                disabled={isLoading}
              >
                Roll Basic Loot (50/50)
              </button>

              <button 
                onClick={() => runTest('Drop: Rare Loot', 
                  () => window.GameForgeDropManager.testRollRareLoot()
                )}
                disabled={isLoading}
              >
                Roll Rare Loot (10% Legendary)
              </button>

              <button 
                onClick={() => runTest('Drop: Complex Loot', 
                  () => window.GameForgeDropManager.testRollComplexLoot()
                )}
                disabled={isLoading}
              >
                Roll Complex Multi-Item
              </button>

              <button 
                onClick={() => runTest('Drop: List All Tables', 
                  () => window.GameForgeDropManager.testListTables()
                )}
                disabled={isLoading}
              >
                List Drop Tables
              </button>

              <button 
                onClick={() => runTest('Drop: Stress Test (100x)', 
                  () => window.GameForgeDropManager.testStress()
                )}
                disabled={isLoading}
                className="stress-test-btn"
              >
                🔥 Stress Test (100 Rolls)
              </button>
            </div>
          </div>

          {/* FUTURE: PROGRESSION SYSTEM TESTS */}
          <div className="test-category disabled">
            <h3>📊 Progression System Tests (Coming Soon)</h3>
            <div className="test-buttons">
              <button disabled>Add 100 XP</button>
              <button disabled>Unlock Achievement</button>
              <button disabled>Level Up Test</button>
            </div>
          </div>

          {/* TEST RESULTS */}
          <div className="test-results">
            <h3>📋 Test Results</h3>
            {results.length === 0 && (
              <p className="no-results">No tests run yet. Click a button above to start.</p>
            )}
            {results.map((result, idx) => (
              <div key={idx} className={`result-item ${result.status}`}>
                <div className="result-header">
                  <span className="result-icon">
                    {result.status === 'success' ? '✅' : '❌'}
                  </span>
                  <span className="result-feature">{result.feature}</span>
                  <span className="result-time">
                    {new Date(result.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <pre className="result-data">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
```

---

### 6.5 Integration in Toolbar

**Pattern:** Test Modal wird über Toolbar → Admin → Dev Test zugänglich gemacht.

**Implementation:** `src/core/ui/Toolbar.tsx` (Add Button)

```tsx
// Toolbar.tsx (Admin Dropdown)
<button onClick={() => setIsDevTestModalOpen(true)}>
  🧪 Dev Test Asset
</button>

{/* Modal Rendering */}
<DevTestModal 
  isOpen={isDevTestModalOpen} 
  onClose={() => setIsDevTestModalOpen(false)} 
/>
```

---

### 6.6 Checklist für Widget-Entwicklung

**PFLICHT für JEDES neue Feature/Widget:**

- [ ] **Test Data Seeding:** Eintrag in `AssetInstantiationService.seedTestData()`
- [ ] **Test Functions:** Browser Console API in Service Constructor
- [ ] **Test Modal Section:** Buttons im `DevTestModal.tsx`
- [ ] **Documentation:** Eintrag in diesem DEVELOPMENT_PROTOCOL.md
- [ ] **User Guide:** Test-Anleitung in `docs/testing/DEV_TEST_ASSET_GUIDE.md`

---

### 6.7 Beispiel-Workflow (Drop System)

**Entwickler-Perspektive:**

1. **Feature implementieren:** `DropManager.ts` mit `roll()` Methode
2. **Test Data:** 3 Drop Tables in `seedTestData()` hinzufügen
3. **Test Functions:** `window.GameForgeDropManager` API erstellen
4. **Test Modal:** 5 Buttons in `DevTestModal.tsx` hinzufügen
5. **Validation:** 
   - Öffne http://localhost:3000/
   - Toolbar → Admin → Dev Test Asset
   - Klicke "Roll Basic Loot (50/50)"
   - **ERWARTETES ERGEBNIS:** Modal zeigt Drop Result

**User-Perspektive:**

1. Öffne App
2. Toolbar → Admin → 🧪 Dev Test Asset
3. Klicke gewünschten Test-Button
4. Sieh Ergebnis direkt im Modal
5. Keine Console nötig, keine Datenbank-Manipulation

---

## 🎯 SUMMARY: TDD + Dev Test Asset Pattern

```
┌──────────────────────────────────────────────────────┐
│ PHASE 0-5: Service Development (Dataflow Registry)  │
└──────────────┬───────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────┐
│ PHASE 6: Dev Test Asset Integration                 │
├──────────────────────────────────────────────────────┤
│ 1. Seed Test Data (AssetInstantiationService)       │
│ 2. Browser Console API (window.GameForgeXXX)        │
│ 3. Test Modal UI (DevTestModal.tsx)                 │
│ 4. Toolbar Integration (Admin → Dev Test)           │
└──────────────┬───────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────┐
│ ✅ RESULT: Vollständig testbares Feature            │
│   • Datenbank vorinstalliert                        │
│   • Funktionen ausführbar (Console + UI)            │
│   • Keine Setup-Zeit für User                       │
└──────────────────────────────────────────────────────┘
```

**Vorteile:**
- ✅ **Zero-Setup Testing:** User kann sofort testen
- ✅ **Non-Technical Users:** Kein Console-Wissen erforderlich
- ✅ **Reproducible:** Gleiche Test-Daten für alle
- ✅ **Fast Iteration:** Entwickler kann schnell validieren
- ✅ **Documentation:** Test Modal = Live-Dokumentation

---

👉 **Next Steps für neue Features:**

1. Implementiere Feature (PHASE 0-5)
2. Füge Test Data zu `seedTestData()` hinzu
3. Erstelle Test Functions in Service
4. Erweitere `DevTestModal.tsx` mit Buttons
5. Teste über Toolbar → Admin → 🧪 Dev Test Asset