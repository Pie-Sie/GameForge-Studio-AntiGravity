# Task 6.3.0.1: LogicGraphSelectionService Integration - Architecture Documentation

## Module Overview

### LogicGraphSelectionService
**File:** `src/core/services/logicgraph/LogicGraphSelectionService.ts`  
**Lines of Code:** 374  
**Pattern:** Singleton  
**Status:** ✅ FULLY IMPLEMENTED & INTEGRATED (2025-11-20)

**Purpose:**
Manages selection state for nodes and groups in the Logic Graph. Provides centralized state management, EventBus communication, and Layer Panel synchronization.

**Responsibilities:**
- Node/Group selection state (Set<string>)
- Multi-select logic (Shift+Click, Rectangle Select, CTRL+A)
- Selection events dispatching (canvas:selection-changed)
- Layer Panel events handling (layer:node-selected, layer:group-selected, layer:clear-selection)

## Dependencies (Network Input)

### FROM: LogicGraphPanel.tsx
**Functions Called:**
- `getInstance()` - Get singleton instance (Line 188)
- `selectNode(nodeId, clearPrevious?)` - Single node selection
- `selectMultiple(nodeIds, clearPrevious?)` - Multi-node selection
- `selectInRectangle(nodeIds, clearPrevious?)` - Box Select (Line 455)
- `toggleSelection(itemId)` - Toggle node/group selection
- `clearSelection()` - Clear all selections
- `deselectNode(nodeId)` - Remove node from selection
- `getSelectedNodes()` - Read current node selection (26 locations)
- `getSelectedGroups()` - Read current group selection
- `isSelected(itemId)` - Check if node/group is selected
- `getSelectionCount()` - Get total selection count

**Why:** LogicGraphPanel is the Canvas UI that visualizes selection state and handles user interactions (clicks, box select, keyboard shortcuts).

### FROM: LayerPanel (via EventBus)
**Events Published:**
- `layer:node-selected` - User clicked node in Layer Panel
- `layer:group-selected` - User clicked group in Layer Panel
- `layer:clear-selection` - User clicked "Clear Selection" button

**Why:** Layer Panel provides alternative view for node/group selection. Selection must sync bidirectionally.

## Dependencies (Network Output)

### TO: EventBus
**Events Published:**
- `canvas:selection-changed` - Payload: `{selectedNodes: string[], selectedGroups: string[]}`
  - Dispatched on: selectNode, selectGroup, toggleSelection, clearSelection, selectMultiple, selectInRectangle

**Why:** EventBus decouples service from UI. Multiple subscribers can react to selection changes (LogicGraphPanel forceUpdate, LayerPanel highlighting, Inspector updates).

### TO: LogicGraphPanel (via EventBus Subscription)
**React Re-Rendering:**
- LogicGraphPanel subscribes to `canvas:selection-changed` (Line 899-909)
- Subscription calls `forceUpdate()` to trigger React re-render
- Node components read `selectionService.getSelectedNodes().has(node.id)` (Line 1320)

**Why:** Service holds state, React renders UI. EventBus subscription triggers re-render when state changes.

## API Surface

### Public Methods

#### Selection Actions
```typescript
selectNode(nodeId: string, clearPrevious: boolean = false): void
selectGroup(groupId: string, clearPrevious: boolean = false): void
toggleSelection(itemId: string): void
deselectNode(nodeId: string): void
deselectGroup(groupId: string): void
clearSelection(): void
```

#### Multi-Select
```typescript
selectMultiple(itemIds: string[], clearPrevious: boolean = true): void
selectInRectangle(nodeIds: string[], clearPrevious: boolean = true): void
```

#### Getters
```typescript
getSelectedNodes(): Set<string>  // Returns copy, not reference
getSelectedGroups(): Set<string>  // Returns copy
isSelected(itemId: string): boolean
getSelectionCount(): number
```

#### Lifecycle
```typescript
static getInstance(): LogicGraphSelectionService
static resetInstance(): void  // For testing
cleanup(): void  // Unsubscribe EventBus listeners
```

## Data Flow

### Selection Action Flow
```
User Interaction (Click/Box Select/Keyboard)
  ↓
LogicGraphPanel Handler
  ↓
selectionService.selectNode('node-123')
  ↓
Internal State Update (selectedNodes.add('node-123'))
  ↓
eventBus.publish('canvas:selection-changed', {selectedNodes: ['node-123'], ...})
  ↓
LogicGraphPanel EventBus Subscription
  ↓
forceUpdate()
  ↓
React Re-Render
  ↓
Node Component reads selectionService.getSelectedNodes().has('node-123')
  ↓
Node renders with 'selected' class (yellow border)
```

### Layer Panel Sync Flow
```
Layer Panel User Click
  ↓
eventBus.publish('layer:node-selected', {nodeId: 'node-123', shiftKey: false})
  ↓
LogicGraphSelectionService EventBus Subscription (internal)
  ↓
handleLayerNodeSelected() → selectNode('node-123', !shiftKey)
  ↓
eventBus.publish('canvas:selection-changed', ...)
  ↓
LogicGraphPanel + LayerPanel Re-Render
```

## Integration Changes (Task 6.3.0.1)

### Before Refactoring
```tsx
// PROBLEM: Duplicate State
const [selectedNodeIds, setSelectedNodeIds] = useState<Set<string>>(new Set());
const selectionService = LogicGraphSelectionService.getInstance();

// PROBLEM: Manual Sync
selectionService.selectNode(nodeId);
setSelectedNodeIds(new Set(selectionService.getSelectedNodes())); // REDUNDANT!

// PROBLEM: Inconsistent Reads
if (selectedNodeIds.has(nodeId)) { ... } // Read from React State
```

### After Refactoring
```tsx
// SOLUTION: Single Source of Truth
const selectionService = LogicGraphSelectionService.getInstance();

// SOLUTION: Auto-Sync via EventBus
selectionService.selectNode(nodeId); 
// EventBus subscription triggers forceUpdate() automatically

// SOLUTION: Consistent Reads
if (selectionService.getSelectedNodes().has(nodeId)) { ... } // Always from Service
```

### Files Modified
1. **LogicGraphPanel.tsx** (26 locations)
   - Lines DELETED: ~50 (State declaration, setSelectedNodeIds calls)
   - Lines REPLACED: 26 (Reads from state → service calls)
   - useEffect dependencies updated (Line 893, 614)
   - EventBus subscription with forceUpdate (Line 899-909)

2. **LogicGraphSelectionService.test.ts** (NEW)
   - 33 Unit Tests (100% passing)
   - Coverage: Singleton, Selection, Multi-Select, Toggle, Clearing, Groups, EventBus, Edge Cases

## Test Coverage

### Unit Tests (33 Tests)
**File:** `tests/unit/services/LogicGraphSelectionService.test.ts`

**Categories:**
- Singleton Pattern (2 tests)
- Node Selection (6 tests)
- Multi-Select (5 tests)
- Toggle Selection (3 tests)
- Selection Clearing (3 tests)
- Group Selection (3 tests)
- EventBus Integration (4 tests)
- Layer Panel Events (3 tests)
- Getters & State (3 tests)
- Edge Cases (4 tests)

**Execution:**
```bash
npm test -- tests/unit/services/LogicGraphSelectionService.test.ts
# Result: 33 passed, 0 failed (2.068s)
```

### Browser Tests (Manual Validation)
1. ✅ Single Node Selection (Click → Visual highlight)
2. ✅ Multi-Select (Shift+Click → Multiple nodes highlighted)
3. ✅ Box Select (Drag rectangle → All nodes in area selected)
4. ✅ Multi-Drag (Select 3 nodes → Drag 1 → All 3 move together)
5. ✅ Layer Panel Sync (Click in Layer Panel → Canvas selects, vice versa)

## Performance Considerations

### State Updates
- **Before:** React State update + Service update = 2 state mutations
- **After:** Service update only = 1 state mutation
- **Result:** ~50% reduction in state changes

### EventBus Overhead
- **Concern:** EventBus publish/subscribe adds latency?
- **Reality:** ~0.1ms overhead (negligible for user interaction)
- **Benefit:** Decoupling worth minimal cost

### Memory
- **Before:** `Set<string>` in React State + Service = 2 copies
- **After:** Service only = 1 copy
- **Result:** ~50% reduction in selection state memory

## Known Limitations

### Box Select
- Currently accepts pre-filtered nodeIds array
- Future: Pass rectangle bounds, service calculates intersection

### Group Selection
- Auto-detects item type via heuristic (prefix 'group-')
- Better: Pass explicit type parameter (node|group)

### Layer Panel Event Handling
- Events handled asynchronously (setTimeout delay in tests)
- Production: No delay, but tests need async handling

## Migration Guide (for Future Services)

### Pattern: Service Integration in React Component

**Step 1: Remove React State**
```tsx
// DELETE
const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
```

**Step 2: Get Service Instance**
```tsx
// ADD (as const, not state!)
const service = MyService.getInstance();
```

**Step 3: Replace Writes**
```tsx
// BEFORE
setSelectedItems(new Set(['item-1', 'item-2']));

// AFTER
service.selectMultiple(['item-1', 'item-2']);
// EventBus subscription handles re-render
```

**Step 4: Replace Reads**
```tsx
// BEFORE
if (selectedItems.has(itemId)) { ... }

// AFTER
if (service.getSelectedItems().has(itemId)) { ... }
```

**Step 5: Subscribe to EventBus**
```tsx
useEffect(() => {
    const eventBus = EventBus.getInstance();
    const handleChange = () => forceUpdate();
    eventBus.subscribe('my-service:state-changed', handleChange);
    return () => eventBus.unsubscribe('my-service:state-changed', handleChange);
}, []);
```

## Future Enhancements

### Phase 1.1 (Planned)
- [ ] Add `selectAll()` method (currently uses selectMultiple)
- [ ] Add `invertSelection()` method
- [ ] Add `getSelectionBounds()` for calculating bounding box

### Phase 1.2 (Planned)
- [ ] Performance: Batch EventBus dispatches (debounce 16ms)
- [ ] Persistence: Save/Restore selection state on project load

### Phase 2.0 (Future)
- [ ] Undo/Redo Integration (Selection History Stack)
- [ ] Selection Presets (Save selection as named group)

## Related Modules

### Upstream Dependencies
- **EventBus** (`src/core/ecs/EventBus.ts`) - Pub/Sub for selection events
- **LogicGraphPanel** (`src/core/ui/LogicGraphPanel.tsx`) - Main UI consumer

### Downstream Consumers
- **LogicGraphPanel** - Canvas rendering + user interactions
- **LayerPanel** - Alternative tree view for selection
- **Inspector** (planned) - Properties panel for selected items
- **LogicGraphGroupService** - Group operations use selection state

### Sibling Services
- **LogicGraphGroupService** (Task 6.3.0.2 - NEXT!)
- **LogicGraphDragService** - Uses selection for multi-drag
- **LogicGraphConnectionService** - Future connection editing

## Acceptance Criteria (COMPLETED ✅)

- [x] Service fully implemented (374 lines)
- [x] Integrated in LogicGraphPanel (26 locations)
- [x] React State removed (selectedNodeIds deleted)
- [x] EventBus subscription with forceUpdate
- [x] Unit Tests: 33/33 passing (100%)
- [x] Browser Tests: 5/5 scenarios passing
- [x] TypeScript Errors: 0
- [x] No Regressions (Box Select, Multi-Drag, Group Creation)
- [x] Documentation: Changelog.md + THIS file
- [x] Code Reduction: LogicGraphPanel 1674 → 1660 lines

## Conclusion

**Task 6.3.0.1 SUCCESSFULLY COMPLETED** ✅

LogicGraphSelectionService is now fully integrated as **Single Source of Truth** for selection state. React State duplication eliminated, EventBus provides clean decoupling, 33 Unit Tests ensure robustness.

**Next Step:** Task 6.3.0.2 - LogicGraphGroupService Integration
