# PLAN: Phase -0.1 GraphExecutor (Runtime Engine)

> **Protocol Status**: Phase 2 (Initial Planning)
> **Adherence**: Strictly following `docs/workflows/PLANING PROTOCOL.md`
> **Context Loaded**: `ARCH_MANIFEST.json` (v2.11.0), `DATA_FLOW_MAP.md` (v2.10.0), `INTERFACE_CONTRACTS.d.ts` (v3.4.0), `DEBUG_TRIGGER_REGISTRY.json` (v2.6.0)

## 0. Context & Analysis (Protocol Phase 0)
- **Current State**: The Logic Graph exists visually (`LogicGraphCanvas`), but there is no runtime engine to execute the nodes. "Play" button does nothing.
- **Gap**: Missing `GraphExecutorService` which orchestrates `node -> execution -> output -> next node`.
- **Dependencies**: 
    - `EventBus` (Crucial for flow control)
    - `LayerLibraryService` (Source of node data)
    - `ExecutionFlowTracker` (Debug visualization)
- **Architecture**: Microservice-like. `GraphExecutorService` should be distinct from `GraphLayoutService`.

## 1. Topic Definition (Protocol Phase 1)
- **Goal**: Implement a fully functional, event-driven Graph Execution Engine that can execute a flow of nodes, handle data passing between ports, and support async operations.
- **Scope**:
    - `src/core/services/execution/GraphExecutorService.ts` (New Service)
    - `src/core/services/execution/NodeExecutionStrategies.ts` (Strategy Pattern)
    - `src/core/execution/ExecutionContext.ts` (Runtime State)
    - Debug Integration (`window.__DEBUG_GRAPH_EXECUTOR__`)
- **Success Criteria**:
    - Clicking "Play" executes a simple `StartNode -> LogNode` chain.
    - Data flows correctly from `OutputPort` to `InputPort`.
    - Execution steps are logged to `ExecutionFlowTracker` and Console.

## 2. Implementation Plan (Protocol Phase 2)

### A. Core Architecture & Skeleton
- [ ] **Task -0.1.1: Define Execution Interfaces** <!-- id: 0 -->
    - **Target**: `src/core/types/Execution.types.ts`
    - **Content**: Define `IExecutor`, `INodeExecutor`, `IExecutionContext` interfaces following `INTERFACE_CONTRACTS.d.ts`.
    - **Debug**: N/A (Type definition)

- [ ] **Task -0.1.2: Create GraphExecutorService Skeleton** <!-- id: 1 -->
    - **Target**: `src/core/services/execution/GraphExecutorService.ts`
    - **Requirements**:
        - Singleton Pattern (`getInstance()`).
        - Dependency Injection: `EventBus`, `LayerLibrary`, `DataService`.
        - **MANDATORY**: Implement `DebugObligation` (Flags: `__DEBUG_GRAPH_EXECUTOR__`, `__TRIGGER_GRAPH_EXECUTOR__`).
    - **Debug Flow**: `window.__TRIGGER_GRAPH_EXECUTOR__` should log "GraphExecutor Ready".

### B. Execution Logic Implementation
- [ ] **Task -0.1.3: Implement Execution Context** <!-- id: 2 -->
    - **Target**: `src/core/execution/ExecutionContext.ts`
    - **Logic**: Store `variables`, `currentStep`, `executionId`.
    - **Methods**: `setVariable(key, value)`, `getVariable(key)`.

- [ ] **Task -0.1.4: Implement Traversal Logic (BFS/DFS)** <!-- id: 3 -->
    - **Target**: `src/core/services/execution/GraphExecutorService.ts`
    - **Logic**:
        - `execute(startNodeId)`
        - Find connected nodes via `SerializableConnection`.
        - Handle branching (Multiple outputs).
    - **Validation**: Ensure circular graph detection prevents infinite loops (Max steps limit).

- [ ] **Task -0.1.5: Node Data Flow (Port-to-Port)** <!-- id: 4 -->
    - **Target**: `src/core/services/execution/DataFlowManager.ts`
    - **Logic**:
        - Before executing Node B, resolve inputs from Node A's outputs.
        - Validate types (Runtime check `number` vs `string`).

### C. Debugging & Integration
- [ ] **Task -0.1.6: Execution Visualization Hook** <!-- id: 5 -->
    - **Target**: `src/core/services/execution/GraphExecutorService.ts`
    - **Logic**: Emit `graph:node:executed` event.
    - **Integration**: `ExecutionFlowTracker` listens and records step.
    - **Debug**: ASCII Flow Log in Console.

- [ ] **Task -0.1.7: Bind UI Play Button** <!-- id: 6 -->
    - **Target**: `src/core/ui/Toolbar.tsx`
    - **Action**: Connect `Play` button to `GraphExecutorService.execute()`.

### D. Architecture Hygiene
- [ ] **Task -0.1.8: Update Architecture Documentation** <!-- id: 7 -->
    - **Target**: `docs/architecture/ARCH_MANIFEST.json` (Add new service)
    - **Target**: `docs/architecture/DATA_FLOW_MAP.md` (Add Execution Flow Diagram)
    - **Target**: `docs/architecture/DEBUG_TRIGGER_REGISTRY.json` (Register new triggers)

## 3. Risks & Dependencies (Protocol Phase 4.1 - Critic)
| Risk | Severity | Mitigation |
|------|----------|------------|
| Infinite Loops in Graph | High | Implement `MAX_STEPS` (e.g. 1000) safety break. |
| Async Node locking | Medium | Use `await` properly in `executeNode`. Timeout fallback. |
| Memory Leaks (Context) | Low | Explicit `ExecutionContext.dispose()` after run. |

## 4. Debug & Validation Strategy
- **Auto-QA**:
    - Run `window.DataflowRegistry.triggerService('graph-executor')`.
    - Expect: `[GraphExecutor] 🎯 TRIGGERED`.
- **Manual**:
    1. Create `StartNode` -> `DebugLogNode`.
    2. Click Play.
    3. Check Console for "Hello World".

## 5. Review & Sign-off
- [ ] Architecture Updated
- [ ] Debug Triggers Verified
- [ ] Core Logic Tested
