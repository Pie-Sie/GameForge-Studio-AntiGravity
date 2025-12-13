# Refactor Plan: Database Tools (Dec 2025)

## Findings
- `DatabaseWizard.tsx` (~692 LOC) bundles step state, credential forms for 4 DBs, styling, and save/test logic in one component.
- `DatabaseEditor.tsx` (~613 LOC) contains collection CRUD UI, schema UI, reference panel, dialogs, and navigation hooks in a single file.

## Goals
- Reduce component size and improve testability.
- Isolate DB-type-specific logic from shared wizard shell.
- Centralize schema CRUD + adapter calls in a focused service to avoid UI-driven data access.

## Refactor Suggestions
1. Wizard Decomposition
   - Create `DatabaseWizardShell` (step control + orchestration) and per-type form components: `AppwriteForm`, `FirebaseForm`, `MongoForm`, `SupabaseForm`.
   - Move connection test logic into a `DatabaseConnectionTester` helper that wraps adapters and returns structured results.
2. Editor Decomposition
   - Split `DatabaseEditor.tsx` into `CollectionPanel`, `SchemaPanel`, `ReferencePanel`, and `CollectionModals` components; keep a thin container for state wiring.
   - Extract navigation hooks (`useLogicGraphNavigation`) to handle `logicgraph:navigate-to-node` EventBus publishing.
3. Service Layer Hardening
   - Introduce `DatabaseSchemaService` to wrap adapter CRUD (`createCollection`, `deleteCollection`, `addField`, `deleteField`) and consume it from both editor and wizard.
   - Move DB credentials/types into `INTERFACE_CONTRACTS.d.ts` and consume via imports to keep UI typed.
4. Styling
   - Consolidate shared styles into `dialogs/database-wizard.css` and `database-editor.css`; drop inline style blocks where redundant.

## Acceptance
- No single UI file >250 LOC after split.
- All DB operations flow through service/adapters (no direct UI storage writes).
- Unit tests for `DatabaseConnectionTester` and `DatabaseSchemaService` cover happy/error paths.
