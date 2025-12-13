# PLAN: Phase 6 Mod Store (Local MVP)

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `PLAN_V2.md` (Section Phase 6)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: None.
- **Goal**: UI to manage/browse Local Mods and (future) Remote Mods.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 6: Mod Store UI (Local-Only MVP) + Security.
- **Scope**:
    - **UI**: Store Grid, Details Page, Install/Uninstall.
    - **Security**: Basic signature check (Mock).
- **Success Criteria**:
    - Can see list of exported mods.
    - Can "Install" mod into current environment.

## 2. Implementation Plan (Protocol Phase 2)

### A. UI Implementation (Phase 6.1)
- [ ] **Task 6.1.1: Mod Store Panel** <!-- id: 0 -->
    - **Target**: `src/core/ui/panels/ModStorePanel.tsx`
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### B. Management Logic (Phase 6.2)
- [ ] **Task 6.2.1: Installed Mod Manager** <!-- id: 1 -->
    - **Target**: `src/core/services/InstalledModManager.ts`
    - **Logic**: Track enabled/disabled mods.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks
| Risk | Severity | Mitigation |
|------|----------|------------|
| Malicious Mods | High | **Sandbox** execution (Future). For MVP: Warning dialog. |

## 4. Debug & Validation
- **Manual**:
    - Export a Mod.
    - Open Store.
    - See Mod.
    - Click Install.

## 5. Review & Sign-off
- [ ] UI Functional
- [ ] Installation Flow Works
