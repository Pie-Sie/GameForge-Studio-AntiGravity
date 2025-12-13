# Tasks 320-335: Task System (Kompakt-Format)

## Task 320: TaskManager Core
**Zeit:** 14-16h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** 250 (EntityManager)

### Features:
- Task CRUD (create, get, update, delete, list)
- Task States: `pending`, `in-progress`, `completed`, `failed`, `cancelled`
- Task Priority: 1-5 (5 = highest)
- Task Types: `one-time`, `recurring`, `daily`, `weekly`
- Task Dependencies (Task A → Task B)
- Task Tags (filter/search)
- Task Rewards (XP, Items, Currency)
- EventBus: `task:created`, `task:updated`, `task:completed`, `task:failed`

### Types:
```typescript
interface Task {
  id: string;
  entityId: string;
  title: string;
  description: string;
  state: 'pending' | 'in-progress' | 'completed' | 'failed' | 'cancelled';
  priority: 1 | 2 | 3 | 4 | 5;
  type: 'one-time' | 'recurring' | 'daily' | 'weekly';
  dependencies: string[]; // Task IDs
  tags: string[];
  rewards?: TaskReward[];
  progress: { current: number; max: number };
  dueDate?: Date;
  recurrenceRule?: string; // Cron-like
  completedAt?: Date;
  failedAt?: Date;
  metadata?: Record<string, any>;
}

interface TaskReward {
  type: 'xp' | 'item' | 'currency' | 'stat';
  value: number | string;
  metadata?: Record<string, any>;
}
```

### Methods:
- `createTask(entityId, config)` → Task
- `getTask(taskId)` → Task | null
- `updateTask(taskId, updates)` → Task
- `deleteTask(taskId)` → boolean
- `listTasks(entityId, filter?)` → Task[]
- `completeTask(taskId)` → boolean (grants rewards)
- `failTask(taskId, reason?)` → boolean
- `startTask(taskId)` → boolean (pending → in-progress)
- `updateProgress(taskId, current)` → void
- `checkDependencies(taskId)` → boolean

### Tests: 24 Tests

---

## Task 321: TaskManager Tests
**Zeit:** 7-8h | **Abhängigkeiten:** 320
- 24 Unit Tests (CRUD, States, Dependencies, Rewards, Recurring)
- Coverage 95%+

---

## Task 322: TaskManager Documentation
**Zeit:** 4-5h | **Abhängigkeiten:** 320, 321
- Tutorial: Task System Basics
- API Reference (JSDoc)
- Examples: Daily Quests, Multi-Step Quests
- Troubleshooting
- SystemTestPanel Buttons

---

## Task 323: Recurring Tasks System
**Zeit:** 10-12h | **Abhängigkeiten:** 320
- Daily/Weekly/Monthly Tasks
- Cron-like Recurrence Rules
- Auto-Reset at Interval
- Streak Tracking (7 days in a row)
- Recurrence UI Component

### Features:
- `RecurrenceRule` Parsing (z.B. "daily at 00:00")
- Auto-Create next instance after completion
- Streak Bonuses (3x XP after 7 days)
- Missed Task Handling

### Tests: 14 Tests

---

## Task 324: Recurring Tasks Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 323
- 14 Unit Tests (Daily, Weekly, Cron, Streaks)

---

## Task 325: Task Dependencies System
**Zeit:** 8-10h | **Abhängigkeiten:** 320
- Task A must complete before Task B unlocks
- Circular Dependency Detection
- Dependency Graph Visualization
- Auto-Unlock next task on completion

### Features:
- `addDependency(taskId, dependsOn)`
- `removeDependency(taskId, dependsOn)`
- `checkDependenciesMet(taskId)` → boolean
- `getDependencyGraph(entityId)` → Graph
- `getBlockedTasks(entityId)` → Task[] (waiting for dependencies)

### Tests: 12 Tests

---

## Task 326: Task Dependencies Tests
**Zeit:** 5-6h | **Abhängigkeiten:** 325
- 12 Unit Tests (Add, Remove, Check, Circular Detection)

---

## Task 327: Task Rewards System
**Zeit:** 8-9h | **Abhängigkeiten:** 320, 270 (Stats), 290 (Inventory)
- Grant XP on Task Completion
- Grant Items (add to Inventory)
- Grant Currency (custom currency system)
- Grant Stat Buffs (temporary modifiers)
- Reward UI Component (visual feedback)

### Integration:
- `StatManager.addModifier()` for stat rewards
- `InventoryManager.addItem()` for item rewards
- `EventBus.emit('reward:granted')` for UI

### Tests: 14 Tests

---

## Task 328: Task Rewards Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 327
- 14 Integration Tests (XP, Items, Currency, Stats)

---

## Task 329: Task UI Components
**Zeit:** 12-14h | **Abhängigkeiten:** 320
- TaskList Component (list all tasks)
- TaskCard Component (single task display)
- TaskProgressBar Component
- TaskModal Component (details + actions)
- TaskFilters Component (filter by state, priority, tags)

### Components:
```typescript
<TaskList entityId={entityId} filter={{ state: 'pending' }} />
<TaskCard task={task} onComplete={handleComplete} />
<TaskProgressBar task={task} />
<TaskModal task={task} onClose={close} />
<TaskFilters onChange={handleFilterChange} />
```

### CSS: Task Cards, Progress Bars, Priority Colors, Due Date Indicators

### Tests: 16 Tests

---

## Task 330: TaskCard Component
**Zeit:** 4-5h | **Abhängigkeiten:** 329
- Display Title, Description, Progress
- Priority Indicator (color-coded)
- State Badge (pending/in-progress/completed)
- Action Buttons (Start, Complete, Cancel)
- Hover → Tooltip (Rewards, Dependencies)

### Tests: 8 Tests

---

## Task 331: TaskList Component
**Zeit:** 5-6h | **Abhängigkeiten:** 329, 330
- List Tasks (TaskCard items)
- Filter by State, Priority, Tags
- Sort by Priority, Due Date, Title
- Empty State
- Pagination (20 tasks/page)

### Tests: 10 Tests

---

## Task 332: TaskProgressBar Component
**Zeit:** 3-4h | **Abhängigkeiten:** 329
- Horizontal Bar (current / max)
- Percentage Display
- Animated Transitions
- Color-Coding (green when close to complete)

### Tests: 6 Tests

---

## Task 333: Task UI Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 329-332
- Integration Tests (all components)
- Visual Regression Tests
- Accessibility Tests
- Performance Tests (100 tasks)
- 20 Tests Total

---

## Task 334: Task System Integration Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 320-333
- Full System Integration
- EntityManager + TaskManager
- StatManager + InventoryManager (Rewards)
- EventBus Cascade Tests
- Recurring Tasks + Dependencies Combined
- 16 Tests

---

## Task 335: Task System Documentation
**Zeit:** 8-10h | **Abhängigkeiten:** 320-334
- System Overview + Architecture
- 6 Tutorials (Task Basics, Recurring, Dependencies, Rewards, UI, Integration)
- API Reference (JSDoc all methods)
- 10 Examples (Daily Quests, Epic Quest Chains, etc.)
- 12 Troubleshooting Entries
- 8 SystemTestPanel Buttons
- Diagramme (Architecture, Dependency Graph, State Machine)
- Complete Documentation Suite

---

## ✅ Phase 1.4 Task System Summary
**Total:** 16 Tasks (320-335)
**Estimated Time:** ~110-130 Stunden
**Components:** TaskManager, Recurring Tasks, Dependencies, Rewards, Full UI, Integration
