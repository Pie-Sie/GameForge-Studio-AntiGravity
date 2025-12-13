# PLAN: Phase 3 Progression System

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `PLAN_V2.md` (Section Phase 3)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: No Progression System.
- **Gap**: Missing XP, Levels, Achievements.
- **Microservice**: `ProgressionService` (for XP/Levels) and `AchievementManager` (Conditions).

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 3: Progression & Achievements.
- **Scope**:
    - **Progression**: XP formulas, Level-up logic.
    - **Achievements**: Event-driven unlock conditions.
    - **UI**: XP Bar, Level Widget, Achievement Badges.
- **Success Criteria**:
    - System tracks User XP.
    - Level Up triggers event.
    - Achievements unlock based on real events (e.g. `drop:rolled`).

## 2. Implementation Plan (Protocol Phase 2)

### A. Progression Service (Phase 3.1)
- [ ] **Task 3.1.1: Progression Manager** <!-- id: 0 -->
    - **Target**: `src/core/services/progression/ProgressionManager.ts`
    - **Logic**: `addXp(userId, amount)`, `checkLevelUp()`.
    - **Formula**: `Level * 100` (Simple MVP) or configurable.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### B. Achievement System (Phase 3.2)
- [ ] **Task 3.2.1: Achievement Manager** <!-- id: 1 -->
    - **Target**: `src/core/services/progression/AchievementManager.ts`
    - **Pattern**: Event Subscription. Listen to `EventBus`.
    - **Logic**: When Event X happens, check Condition Y. If met -> Unlock.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### C. Logic Graph Nodes (Phase 3.3)
- [ ] **Task 3.3.1: Progression Nodes** <!-- id: 2 -->
    - **Targets**: `AddXPNode.ts`, `CheckLevelNode.ts`, `UnlockAchievementNode.ts`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### D. UI Components (Phase 3.4)
- [ ] **Task 3.4.1: XP Bar Widget** <!-- id: 3 -->
    - **Target**: `src/core/ui/widgets/XPBarWidget.tsx`
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.
    
- [ ] **Task 3.4.2: Achievement Notification** <!-- id: 4 -->
    - **Target**: `src/core/ui/notifications/AchievementToast.tsx`
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks (Protocol Phase 4.1 - Critic)
| Risk | Severity | Mitigation |
|------|----------|------------|
| Achievement Performance | High | **Avoid Polling**. Use strictly Event-Driven architecture. |
| Cheat/Security | Medium | Server-side validation (Phase 1.5.11 covers Auth, logic is client-side for now). |

## 4. Debug & Validation
- **Auto-QA**:
    - Trigger: `window.DataflowRegistry.triggerService('progression-manager')`
- **Manual**:
    - Graph: `Start -> AddXP(500)`.
    - UI: Verify XP Bar moves.
    - UI: Verify Level Up Toast if threshold reached.

## 5. Review & Sign-off
- [ ] XP Calculation Correct
- [ ] Achievements Unlock on Event
- [ ] UI Responsive
