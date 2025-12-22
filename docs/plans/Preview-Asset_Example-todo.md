# Preview Asset & Example Game Master Plan

## 🚨 HANDOVER STATUS REPORT (2025-12-20)
**Current Focus**: Phase 1 Complete (Moving to Phase 2: Snake Implementation) - **READY**
**Blocker**: None.
**Recent Actions**:
1.  **Phase 1 Complete**: Standard Widgets restored.
2.  **Step 1.1 (Seeding)**: Fixed schema mismatch via `config` packing. Seeded successfully.
3.  **Step 1.2 (Manifests)**: Updated `snake` and `tetris` manifests to whitelist standard widgets.
**Next Immediate Step**:
- **ACTION**: Begin Step 2.1: Custom Renderer Widget.
- **TASK**: Create `src/core/ui/widgets/custom/SnakeBoardWidget.tsx`.

---

> [!IMPORTANT]
> **Global Integrity Rules**
> 1. **Validation First**: Every step must be verified with `/run-validation` immediately after execution.
> 2. **Bug Protocol**: If a bug is found, PAUSE. The agent responsible for that component must fix it. Run `/run-debugging-loop` -> then `/run-validation`.
> 3. **Isolation**: Agents must work on their assigned files ONLY.

---

## Phase 1: Widget Visibility Restoration (CRITICAL)
**Goal**: Restore standard widgets (Label, Button, Layouts) in the UI Editor Palette.
**Priority**: HIGH (Blocker)

### Step 1.1: Verify SuperAdmin Visibility [x]
- **Agent**: UI-Compliance-Agent
- **Files**: `src/core/ui/LibraryPanel.tsx`, `src/core/services/VisibilityService.ts`
- **Goal**: Confirm that SuperAdmin can see ALL widgets regardless of manifest restrictions.
- **Prompt**:
  "Check `LibraryPanel.tsx` visibility logic. Ensure `isSuperAdmin` bypasses `visibilityService.isWidgetVisible`. If logically correct, debug why `user.labels` might be missing or incorrect."
- **Expected Result**: `/run-validation` confirms "widgets" category contains "Heading", "Label", "Button".

### Step 1.2: Whitelist Widgets in Examples [x]
- **Agent**: Asset-Manager-Agent
- **Files**: `public/assets/examples/snake/manifest.json`, `public/assets/examples/tetris/manifest.json`
- **Goal**: Ensure example projects explicitly allow necessary widgets so they appear for non-admin users too.
- **Prompt**:
  "Update `snake/manifest.json` and `tetris/manifest.json`. Add standard widgets (`layout-section`, `spacer`, `heading`, `label`, `button`) to `allowedWidgets`."
- **Expected Result**: Validation confirms widgets visible when "Snake" project is loaded.

---

## Phase 2: Snake Implementation
**Goal**: A fully playable Snake game with UI, Rendering, and Logic.

### Step 2.1: Custom Renderer Widget
- **Agent**: UI-Component-Agent
- **Files**: `src/core/ui/widgets/custom/SnakeBoardWidget.tsx`, `src/core/ui/ComponentFactory.tsx`
- **Goal**: Create a React component that renders the Snake grid based on global variables `snake` and `food`.
- **Prompt**:
  "Implement `SnakeBoardWidget`. It should use `useLogicGraph` context or `EventBus` to listen for updates. Render a grid (Canvas or Divs). Register it in `ComponentFactory`."
- **Expected Result**: Validation confirms `<SnakeBoardWidget />` renders specific pattern when mock data is injected.

### Step 2.2: Register Custom Widget
- **Agent**: Core-Services-Agent
- **Files**: `src/core/services/WidgetManifestService.ts`
- **Goal**: Make `snake-board` available in the Library.
- **Prompt**:
  "Add `snake-board` to `WidgetManifestService`. Category: 'Game Components'. Properties: `gridSize`."
- **Expected Result**: Validation confirms "Snake Board" appears in Library Panel.

### Step 2.3: Snake Logic Graph
- **Agent**: Logic-Architect-Agent
- **Files**: `public/assets/examples/snake/logic.json`
- **Goal**: Implement the Game Loop (Start -> Tick -> Move -> Collision -> Eat/Die).
- **Prompt**:
  "Construct `logic.json`. Use `OnStart` to init. Use `Timer` for tick. Use `ArrayUnshift`/`Pop` for movement. Use `IfElse` for collision. Write to `snake` variable."
- **Expected Result**: Validation (Preview Mode) shows Snake moving dynamically.

### Step 2.4: Snake UI Layout
- **Agent**: UI-Designer-Agent
- **Files**: `public/assets/examples/snake/ui.json`
- **Goal**: Connect the Widget to the Logic.
- **Prompt**:
  "Create `ui.json`. Root container -> Header (Score Label) -> SnakeBoardWidget -> Footer (Controls/Status). Bind `Score Label` to `score` variable."
- **Expected Result**: Validation shows Game Board and Score updating in real-time.

---

## Phase 3: Final Verification
**Goal**: End-to-End Test.
- **Test**: Start "Snake". Play for 10 seconds. Eat 1 food. Die.
- **Expected Result**:
  1. "Game Started" Toast.
  2. Snake grows length +1.
  3. Score updates to 10.
  4. "Game Over" Modal appears on death.
