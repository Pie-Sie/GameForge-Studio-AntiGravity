# PLAN: Phase 5 Mod Export

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `PLAN_V2.md` (Section Phase 5)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: Internal Metadata exists. No standard export format.
- **Gap**: Cannot share Mods/Templates.
- **Goal**: `.gmf` (GameForge Mod File) or JSON export standard.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 5: Mod Export System (MVP).
- **Scope**:
    - **Format**: JSON-based Manifest.
    - **Packaging**: Zip assets (optional for MVP) or text-only export.
    - **Import**: Logic to restore Mod from file.
- **Success Criteria**:
    - Can Export "MyMod" -> `MyMod.json`.
    - Can Import `MyMod.json` -> Restores Nodes, Widgets, Assets.

## 2. Implementation Plan (Protocol Phase 2)

### A. Export Logic (Phase 5.1)
- [ ] **Task 5.1.1: Mod Bundler Service** <!-- id: 0 -->
    - **Target**: `src/core/services/ModBundlerService.ts`
    - **Logic**: Gather `ProjectData`, `Assets`, `Entities`, `DropTables`, `Progressions`. Serialize to JSON.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### B. Format Definition (Phase 5.2)
- [ ] **Task 5.2.1: Schema Definition** <!-- id: 1 -->
    - **Target**: `src/core/types/ModFormat.ts`
    - **Structure**: `metadata`, `dependencies`, `content`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### C. Import Logic (Phase 5.3)
- [ ] **Task 5.3.1: Mod Importer** <!-- id: 2 -->
    - **Target**: `src/core/services/ModImportService.ts`
    - **Logic**: Validation -> Conflict Resolution (IDs) -> Persistence.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks
| Risk | Severity | Mitigation |
|------|----------|------------|
| ID Conflicts | High | Re-map IDs on import (GUIDs). |
| Version Mismatch | Medium | Semantic Versioning in Mod Metadata. |

## 4. Debug & Validation
- **Manual**:
    - Export Project A.
    - Delete Project A.
    - Import Project A.
    - Verify identical.

## 5. Review & Sign-off
- [ ] Export Works
- [ ] Import Works
- [ ] Data Integrity Verified
