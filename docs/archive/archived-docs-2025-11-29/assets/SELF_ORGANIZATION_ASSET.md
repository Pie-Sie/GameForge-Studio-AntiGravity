# Self-Organization Asset - First Real Asset

**Status:** In Production Development  
**Type:** Launcher Master-Mod (Foundation Asset)  
**Created:** 2025-11-18  
**Purpose:** Establish production-ready patterns for all future assets

---

## Overview

The **Self-Organization Asset** is the **FIRST REAL ASSET** being built in GameForge Studio. This is NOT a simulation or prototype - it's the foundational system that demonstrates how Template Admins will use Nodes + Widgets to create production-ready mods.

### Key Distinction

- ❌ **NOT:** A mock test or proof-of-concept
- ✅ **IS:** The actual Master-Mod (Launcher) with Self-Organization features
- ✅ **IS:** The reference implementation for all future assets
- ✅ **IS:** Production-ready code that Template Admins will use

---

## Asset Components

### 1. Health System (Phase 1 - COMPLETED)

**Purpose:** Gamification foundation (Character health tied to task completion)

**Nodes:**
- `GetCurrentHealthNode` - Retrieves entity's current HP from ECS HealthComponent
- `GetMaxHealthNode` - Retrieves entity's max HP from ECS HealthComponent
- `CalculateStatNode` - Combines current + max values for percentage calculation

**Widgets:**
- `ProgressBarWidget` - Visual display with 3 integration modes:
  - **Separate Mode:** 2 nodes (currentValueNodeId + maxValueNodeId)
  - **Combined Mode:** 1 node (combinedNodeId with currentValue + maxValue)
  - **Static Mode:** No nodes (hardcoded values)

**Integration:**
- Nodes emit `node:state:<nodeId>` events via EventBus
- ProgressBar subscribes to events and updates UI in real-time
- ECS World + RuntimeContext for component data access

**Test Validation:**
- ✅ Real runtime integration test: `scripts/[TEST]_health-progressbar-runtime.ts`
- ✅ GetCurrentHealthNode returns correct HP (75)
- ✅ GetMaxHealthNode returns correct HP (100)
- ✅ CalculateStatNode calculates percentage (75%)
- ✅ ProgressBar receives events in both modes

**Bug Fixed:**
- GetCurrentHealthNode/GetMaxHealthNode had entityId=0 falsy value bug
- Changed `inputs.entityId || ''` to `inputs.entityId ?? ''`
- Affects ANY node using entity IDs (critical fix!)

---

### 2. Self-Organization Features (Planned)

**To-Do System:**
- Task entities with priority, deadline, tags
- Task completion triggers Drop System events
- Integration with Gamification (XP rewards)

**Habit Tracker:**
- Daily/Weekly habit entities
- Streak tracking
- Habit completion → XP/Health rewards

**Pomodoro Timer:**
- Focus session entities
- Break timer integration
- Session completion → Focus XP bonus

**Gantt Chart:**
- Project timeline visualization
- Dependency tracking
- Milestone completion → Achievement unlocks

---

### 3. Gamification System (Phase 1.4-1.6 - Planned)

**Character System:**
- User = Avatar Entity with Stats
- Base Stats: Health, XP, Level, Stamina, Focus
- Derived Stats: Damage modifiers from level

**XP & Leveling:**
- Same pattern as Health System (GetXPNode, GetLevelNode)
- XP gain from task completion
- Level-up triggers visual effects + title unlocks

**Achievements:**
- Milestone-based (complete 100 tasks)
- Streak-based (7-day habit streak)
- Hidden achievements (easter eggs)

**Titles & Equipment:**
- Unlockable titles ("Task Master", "Focus Champion")
- Equipment slots (visual customization + stat bonuses)

---

### 4. Drop System (Cross-Mod Communication)

**Pattern:**
```
User completes Task → DROP Event → Game Mod receives item/currency
Game Mod Achievement → REWARD Event → Launcher receives XP
```

**Implementation:**
- Event-Bridge Architecture
- Mod-Registry (which mods installed & active)
- Launcher = Master-Mod (only Launcher drops affect all mods)

**Example Flow:**
1. User marks task "Complete Tutorial" as done
2. Self-Org Asset fires: `drop:item` event with `{itemId: 'gold-coin', quantity: 10}`
3. Game Mod (e.g., RPG) subscribed to `drop:item` receives gold coins
4. Game Mod fires: `reward:xp` event with `{amount: 50}`
5. Self-Org Launcher receives XP, updates User's Character Level

---

## Template Admin Workflow (Production)

### Scenario: Building Health Bar UI

**Step 1: Windows Editor - Design Health Bar**
- Create new Function Design (displayMode: 'function')
- Add Section with 2 Columns
- Column 1: LabelWidget ("Health:")
- Column 2: ProgressBarWidget
- Customize colors, font, spacing via Inspector
- Save As "Character Health Bar" → Library

**Step 2: UI Editor - Integrate with Nodes**
- Drag "Character Health Bar" from Library
- Click ProgressBar → Inspector opens
- Set nodeMode: "separate"
- Set currentValueNodeId: `GetCurrentHealthNode` instance
- Set maxValueNodeId: `GetMaxHealthNode` instance
- Widget auto-subscribes to `node:state:*` events
- Real-time HP updates without code!

**Step 3: Logic Graph (Future) - Connect to Game Logic**
- Create Logic Flow: "On Task Complete"
- Node 1: OnEventNode (event: `task:completed`)
- Node 2: ModifyHealthActionNode (entityId: user, amount: +10)
- Node 3: GetCurrentHealthNode (entityId: user) → Triggers ProgressBar update
- Template Admin NEVER writes code - only connects nodes!

---

## Technical Foundation

### ECS Integration

**World Initialization:**
```typescript
const entityManager = EntityManager.getInstance();
const componentManager = new ComponentManager();
const systemManager = new SystemManager(entityManager, componentManager);
const world = new World(entityManager, componentManager, systemManager);

world.registerComponent(HealthComponent);
RuntimeContext.setWorld(world);
```

**Entity Creation:**
```typescript
const playerId = entityManager.createRuntimeEntity();
const healthComp = componentManager.addComponent(playerId, HealthComponent);
healthComp.currentHealth = 75;
healthComp.maxHealth = 100;
```

**Node Execution:**
```typescript
const currentHealthNode = new GetCurrentHealthNode('node-id', { x: 0, y: 0 });
await currentHealthNode.execute({ entityId: playerId });
// Emits: node:state:node-id with { value: 75 }
```

### EventBus Pattern

**Node-to-Widget Communication:**
```typescript
// Node emits state change
eventBus.publish(`node:state:${this.id}`, { value: currentHP });

// Widget subscribes (in ProgressBarWidget)
useEffect(() => {
  const unsubscribe = eventBus.subscribe(`node:state:${nodeId}`, (data) => {
    setCurrentValue(data.value);
  });
  return unsubscribe;
}, [nodeId]);
```

---

## Why This Matters

### For Template Admins

- **Example:** "I want a health bar" → Drag Widget + Connect Nodes → Done in 2 minutes!
- **No Code:** All logic in Nodes (created by Superadmin)
- **Full Control:** Customize appearance, choose node modes, configure values

### For Superadmins

- **Pattern Library:** Self-Org Asset = Reference for ALL future assets
- **Marketplace:** Sell Assets as Node + Widget packages
- **Quality Assurance:** Real integration tests validate production patterns

### For End-Users

- **Seamless Experience:** Cross-mod rewards (Task completion → Game loot)
- **Gamification:** Self-improvement = Character progression
- **Motivation:** Visual feedback (Health bars, XP bars, Achievement popups)

---

## Next Steps

### Immediate (Phase 1.2)

1. ✅ Health System runtime validation
2. 🔄 Extend to XP/Level system (same pattern)
3. 🔄 Create TaskCompletionNode (triggers Drop System)
4. 🔄 Document Template Admin workflows

### Short-Term (Phase 1.4-1.6)

1. Character System (Avatar Entity + Stats)
2. Equipment System (Slots + Stat Modifiers)
3. Achievement System (Milestones + Unlocks)
4. Title System (Progression rewards)

### Long-Term (Phase 2)

1. Drop System Cross-Mod Communication
2. Mod-Store Integration (Browse + Install)
3. Social Features (Leaderboards, Friends)
4. Mobile Optimization (Responsive Layouts)

---

## Critical Lessons Learned

### Bug: entityId=0 Falsy Value

**Problem:** 
```typescript
const entityId = inputs.entityId || ''; // ❌ Treats 0 as falsy
```

**Solution:**
```typescript
const entityId = inputs.entityId ?? ''; // ✅ Nullish coalescing handles 0
```

**Impact:** Affects ANY node using entity IDs (GetCurrentHealthNode, GetMaxHealthNode, ModifyHealthActionNode, etc.)

**Test Validation:** `scripts/[TEST]_health-progressbar-runtime.ts` catches this regression

### Pattern: Node + Widget Integration

**Core Principle:** Widgets NEVER contain game logic, only visual rendering + EventBus subscriptions.

**Benefits:**
- Template Admins can swap nodes without changing UI
- Superadmins can upgrade node logic without breaking widgets
- Testing: Nodes testable independently from UI

---

## References

- **Test Script:** `scripts/[TEST]_health-progressbar-runtime.ts`
- **Widget Docs:** `docs/widgets/PROGRESS_BAR_WIDGET.md`
- **Node Docs:** `docs/nodes/GET_CURRENT_HEALTH_NODE.md`, `docs/nodes/GET_MAX_HEALTH_NODE.md`
- **Integration Guide:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md`
- **Master Plan:** `docs/MASTERPLAN.md` (Phase 1 overview)

---

**REMEMBER:** Self-Organization Asset is NOT a prototype - it's the FIRST REAL ASSET that sets the standard for ALL future GameForge Studio assets!
