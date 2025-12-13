# 🛠️ Refactoring Task: Database Tools (Phase 1.5.14)

> ⚠️ **DEBUG-PFLICHT:** Führe [DEBUG-PFLICHT-BLOCK](#️-debug-pflicht-block-bei-jedem-task-ausführen) für jede Datei aus!

**verstehe die App Architecktur in dem du die Files vollständig liest:**
- `docs/architecture/ARCH_MANIFEST.json` (Architektur-Übersicht)
- `docs/architecture/DATA_FLOW_MAP.md` (Datenfluss-Diagramme)
- `docs/architecture/INTERFACE_CONTRACTS.d.ts` (Interface Verträge)
- `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Debug Trigger Übersicht)

**Umsetzung relevante informationen:**
- `docs/workflows/TASK_EXECUTION_PROTOCOL.md` (Dein Gesetzbuch)
- `_devtools/logger/console.log` (Deine "Augen" im Browser)

**Target:** `src/core/ui/dialogs/DatabaseWizard.tsx`, `src/core/ui/editors/DatabaseEditor.tsx`, `src/core/services/DatabaseSchemaService.ts`
**Geschätzt:** 6h

### Ziel
Refactoring der Database Tools (Wizard & Editor) zur Verbesserung der Wartbarkeit und Implementierung der fehlenden CRUD-Logik via Service.

### Atomare Schritte

#### 1.5.14.1: DatabaseSchemaService (1.5h)
- [ ] Erstelle `src/core/services/DatabaseSchemaService.ts`
- [ ] Implementiere Methoden: `createCollection`, `deleteCollection`, `createField`, `deleteField`
- [ ] Integriere `IDatabaseAdapter` (bzw. AppwriteAdapter vorerst)
- [ ] Registriere in `DataflowServiceRegistry`

#### 1.5.14.2: DatabaseEditor Refactoring (2h)
- [ ] Splitte `DatabaseEditor.tsx` in Sub-Komponenten:
  - `src/core/ui/editors/database/CollectionPanel.tsx`
  - `src/core/ui/editors/database/SchemaPanel.tsx`
  - `src/core/ui/editors/database/ReferencePanel.tsx`
- [ ] Nutze `DatabaseSchemaService` für CRUD-Operationen (statt TODOs)
- [ ] Nutze `EventBus` für Navigation (bereits implementiert, aber prüfen)

#### 1.5.14.3: DatabaseWizard Refactoring (1.5h)
- [ ] Splitte `DatabaseWizard.tsx` in Sub-Komponenten:
  - `src/core/ui/dialogs/database/WizardStepType.tsx`
  - `src/core/ui/dialogs/database/WizardStepCredentials.tsx`
- [ ] Extrahiere Connection-Test Logik in `DatabaseConnectionTester` (oder Service)

#### 1.5.14.4: Integration & Cleanup (1h)
- [ ] Update `AssetLoaderDialog` (falls nötig)
- [ ] Update `ARCH_MANIFEST.json` (neuer Service)
- [ ] Tests & Debugging

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[DatabaseEditor] createCollection() → DatabaseSchemaService → Adapter → DB`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`
