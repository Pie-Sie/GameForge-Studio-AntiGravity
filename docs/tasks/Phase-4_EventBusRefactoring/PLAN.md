# PLAN: Phase 4 EventBus Refactoring

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `PLAN_V2.md` (Section Phase 4), `DATA_FLOW_MAP.md`

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: `EventBus` works but logic is chaotic. No prioritization, no namespacing enforcement, potential memory leaks with listeners.
- **Gap**: As system scales (Drop, Progression), simple EventBus will become bottleneck/chaos.
- **Goal**: Enterprise-grade Event System.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 4: EventBus Architecture Refactoring.
- **Scope**:
    - **Priority Queue**: High vs Low priority events.
    - **Namespacing**: Strict `domain:action` enforcement.
    - **Throttling/Debouncing**: Built-in support.
    - **Debug**: Enhanced Logging & Flow Tracking.
- **Success Criteria**:
    - All core events migrated to new schema.
    - Debugger shows clear event flow.
    - No performance degradation under load.

## 2. Implementation Plan (Protocol Phase 2)

### A. Core Enhancements (Phase 4.1)
- [ ] **Task 4.1.1: Priority Event Bus** <!-- id: 0 -->
    - **Target**: `src/core/services/EventBus.ts`
    - **Logic**: Implement Priority Queue (Critical, Normal, Background).
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

- [ ] **Task 4.1.2: Typed Payload Enforcement** <!-- id: 1 -->
    - **Target**: `src/core/types/EventPayloads.ts`
    - **Action**: Extract all event types from `INTERFACE_CONTRACTS.d.ts` and enforce strict typing.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### B. Performance (Phase 4.2)
- [ ] **Task 4.2.1: Throttling & Debouncing** <!-- id: 2 -->
    - **Target**: `src/core/services/EventBus.ts`
    - **Logic**: `publishDebounced('ui:resize', 200, payload)`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### C. Debugging (Phase 4.3)
- [ ] **Task 4.3.1: Enhanced Event Logger** <!-- id: 3 -->
    - **Target**: `src/core/debug/EventBusLogger.ts`
    - **Feature**: Filter by namespace, record timestamps, visualize flow.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks (Protocol Phase 4.1 - Critic)
| Risk | Severity | Mitigation |
|------|----------|------------|
| Breaking Changes | High | Keep deprecated API alive for 1 phase (Adapter). |
| Race Conditions | Medium | Strict Priority handling. |

## 4. Debug & Validation
- **Auto-QA**:
    - Trigger: `window.DataflowRegistry.triggerService('event-bus-logger')`
- **Manual**:
    - Spam nodes in Canvas. Check EventLog for throttled events (if applicable) and correct ordering.

## 5. Review & Sign-off
- [ ] Strict Typing Active
- [ ] Priority Queue Tested
