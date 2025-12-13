# PLAN: Phase 1.5 Asset Foundation System

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `docs/plans/todo-Phase-1.5-Asset-Foundation.md` (Source of Truth), `ToDo.md`

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: 
    - Basic Asset Foundation (Manager, Dialogs, Registry) is **DONE**.
    - Database Editor is **DONE**.
    - **Pending**: Multi-Database Support (Templates) and Launcher Enforcement.
- **Goal**: Enable "Template = Standalone App" architecture.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 1.5: Advanced Asset Architecture.
- **Scope**:
    - **Multi-DB**: Support Appwrite/Firebase/Mongo per Template.
    - **Security**: Launcher-Only Enforcement (Hybrid).
- **Success Criteria**:
    - Can configure external DB for a template.
    - Application blocked if opened outside Launcher Context (simulated).

## 2. Implementation Plan (Protocol Phase 2)

### A. Completed Tasks (Reference Only)
> **Status**: These tasks are marked DONE.
- [x] **1.5.1**: UI Editor Undo/Redo System
- [x] **1.5.2**: AssetManagerService
- [x] **1.5.3**: Asset Creation Dialog
- [x] **1.5.4**: Asset Loader Dialog
- [x] **1.5.5**: Dummy Asset
- [x] **1.5.6**: Architecture Sync
- [x] **1.5.7**: BUG-009 Fix
- [x] **1.5.8**: BUG-010 Fix
- [x] **1.5.10**: Database Editor (UI + Service)

### B. Multi-Database System (Phase 1.5.9 - IN PROGRESS)
- [x] **Task 1.5.9.1: Database Config Service** <!-- id: 0 -->
    - **Target**: `src/core/services/DatabaseConfigService.ts`
    - **Status**: ✅ DONE. Implemented with encryption support.

- [x] **Task 1.5.9.2: Database Wizard UI** <!-- id: 1 -->
    - **Target**: `src/core/ui/dialogs/DatabaseWizard.tsx`
    - **Status**: ✅ DONE. 4-Step Wizard implemented.

- [x] **Task 1.5.9.3: Database Adapters** <!-- id: 2 -->
    - **Target**: `src/core/data/adapters/`
    - **Status**: ✅ DONE. AppwriteAdapter and IDatabaseAdapter implemented.

- [x] **Task 1.5.9.4: Asset Creation Integration**
    - **Target**: CLI Script & AssetInstantiationService.
    - **Status**: ✅ DONE. "Dev Test Asset" created via CLI.

- [ ] **Task 1.5.9.5: Asset Permission Fix (BUG-011)** <!-- id: 5 -->
    - **Target**: `scripts/appwrite-client.ts`, `src/core/services/AssetManagerService.ts`
    - **Problem**: CLI-created Assets (Server API Key) require Public Read permission (`role:all` or `role:guest`) to be visible in Browser (Client SDK).
    - **Action**: Update CLI script to set permissions. Verify instantiation flow.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`.

- [ ] **Task 1.5.9.6: Missing 'assets' Collection (BUG-012)**
    - **Target**: `src/core/services/AssetInstantiationService.ts`
    - **Problem**: Private DBs created from templates are missing the `assets` collection, causing `saveAsAsset` to fail (404).
    - **Action**: Ensure `assets` is added to `ensureSchema` required collections list.

- [ ] **Task 1.5.9.7: Appwrite Adapter API Key Auth (BUG-013)**
    - **Target**: `src/core/data/adapters/AppwriteAdapter.ts`
    - **Problem**: The `AppwriteAdapter` currently uses the Client SDK which relies on browser sessions. When connecting to an external "Private DB" where the user is not logged in, operations fail with 401.
    - **Action**: Refactor `AppwriteAdapter` to use raw `fetch` with the provided API Key (Server-Side Auth via Client) instead of the Client SDK, essentially mimicking `DatabaseSchemaService`'s fetch logic. This enables the "Private DB" functionality to work with the provided API Key.


### C. Launcher Enforcement (Phase 1.5.11 - PENDING)
- [ ] **Task 1.5.11.1: Launcher Types & Auth Service** <!-- id: 3 -->
    - **Target**: `src/core/services/LauncherAuthService.ts`
    - **Logic**: `isLauncherContext()`, `validateLaunchToken()`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

- [ ] **Task 1.5.11.2: Launcher Guard & UI** <!-- id: 4 -->
    - **Target**: `src/core/auth/LauncherGuard.tsx`, `src/core/ui/screens/LauncherBlockedScreen.tsx`
    - **UI**: Fullscreen blocking overlay if not running in launcher.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks
| Risk | Severity | Mitigation |
|------|----------|------------|
| Admin Lockout | High | "Emergency Mode" flag for Developers. |
| DB Connection Loss | Medium | Offline cache & Retry logic. |

## 4. Debug & Validation
- **Manual**:
    - Configure Mock-DB.
    - Open App in normal browser -> Expect Block Screen.
    - Open with `?launchToken=debug` -> Expect Access.

## 5. Review & Sign-off
- [ ] Multi-DB Configurable
- [ ] Blocks Direct Access
