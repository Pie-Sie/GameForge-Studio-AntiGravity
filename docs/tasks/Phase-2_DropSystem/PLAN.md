# PLAN: Phase 2 Drop & Reward System

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `PLAN_V2.md` (Section Phase 2), `ARCH_MANIFEST.json` (Service Placeholders)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: No Drop System exists. "Ghost" tables might exist in DB but no logic.
- **Gap**: Missing capability to define Loot Tables, Roll for drops, and distribute rewards.
- **Microservice**: Should be a distinct `DropService` as per Phase 0.1 Architecture.

## 1. Topic Definition (Protocol Phase 1)
- **Topic**: Phase 2: Drop Service & Reward Distribution.
- **Scope**:
    - `DropManager`: Core Logic (RNG, Weights).
    - `DropTable`: Database Schema & CRUD.
    - `Nodes`: `RollDropNode`, `CreateDropTableNode`.
    - `UI`: Drop Table Editor.
- **Success Criteria**:
    - Can create a Drop Table with weighted items.
    - Can execute a "Roll" in Logic Graph.
    - Resulting items are emitted via EventBus.

## 2. Implementation Plan (Protocol Phase 2)

### A. Core Service (Phase 2.1)
- [ ] **Task 2.1.1: Event Catalog** <!-- id: 0 -->
    - **Target**: `src/core/services/drop/DropEvents.ts`
    - **Content**: Define `drop:roll-requested`, `drop:roll-completed`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

- [ ] **Task 2.1.2: Drop Manager Implementation** <!-- id: 1 -->
    - **Target**: `src/core/services/drop/DropManager.ts`
    - **Logic**: 
        - `roll(tableId)`: Fetch table, calculate weights, select item.
        - Integration with `InventoryManager` (if exists) or just emit event.
    - **Debug**: `window.__DEBUG_DROP_MANAGER__`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### B. Database & Schema (Phase 2.2)
- [ ] **Task 2.2.1: Drop Table Schema** <!-- id: 2 -->
    - **Target**: `src/core/data/schema/DropTable.ts`
    - **Action**: Implement `DropTable` interface.
    - **Appwrite**: Ensure collection exists (from Phase 0.5).
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### C. Logic Graph Nodes (Phase 2.3)
- [ ] **Task 2.3.1: Create Drop Table Node** <!-- id: 3 -->
    - **Target**: `src/core/graph/nodes/drop/CreateDropTableNode.ts`
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.
    
- [ ] **Task 2.3.2: Roll Drop Node** <!-- id: 4 -->
    - **Target**: `src/core/graph/nodes/drop/RollDropNode.ts`
    - **Logic**: Input `tableId` -> Execute `DropManager.roll()` -> Output `item(s)`.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

### D. UI Tools (Phase 2.4)
- [ ] **Task 2.4.1: Drop Table Editor** <!-- id: 5 -->
    - **Target**: `src/core/ui/editors/DropTableEditor.tsx`
    - **Features**: Add items, set weights (slider/input), visualize probability %.
    > **EXECUTION STANDARDS**:
    > 1. **Context**: Read `docs/architecture/ARCH_MANIFEST.json`, `docs/architecture/DATA_FLOW_MAP.md`, `docs/architecture/INTERFACE_CONTRACTS.d.ts`, `docs/architecture/DEBUG_TRIGGER_REGISTRY.json`.
    > 2. **Protocols**: Strict adherence to `docs/workflows/SELF_VALIDATION_PROTOCOL_v5_MCP.md` & `docs/workflows/DEVELOPMENT_PROTOCOL.md`.
    > 3. **Validation**: Open `http://localhost:3000/`. Check `_devtools/logger/console.log`.
    > 4. **Debugging**: If error -> `docs/workflows/AUTONOMOUS_DEBUGGING_PROTOCOL.md`. If reported bug -> `docs/workflows/Debugging_PROTOCOL.md`.

## 3. Risks (Protocol Phase 4.1 - Critic)
| Risk | Severity | Mitigation |
|------|----------|------------|
| RNG Predictability | Low | Use standard `Math.random` is fine for MVP. |
| Performance (Large Tables) | Medium | Cache tables in `DropManager`. |

## 4. Debug & Validation
- **Auto-QA**:
    - Trigger: `window.DataflowRegistry.triggerService('drop-manager')`
- **Manual**:
    - Create Drop Table "Test Loot" (Item A: 50%, Item B: 50%).
    - Use `RollDropNode` in Graph.
    - Verify logs show roughly 50/50 distribution over 10 clicks.

## 5. Review & Sign-off
- [ ] DropManager Functional
- [ ] Roll Logic Correct
- [ ] Editor UI Usable
