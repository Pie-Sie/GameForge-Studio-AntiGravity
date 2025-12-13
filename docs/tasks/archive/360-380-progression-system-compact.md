# Tasks 360-380: Progression System (Kompakt-Format)

## Task 360: XP & Leveling System Core
**Zeit:** 14-16h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** 250, 270

### Features:
- XP Tracking (current XP, next level XP)
- Level Calculation (XP curve)
- Level Up Events
- XP Sources (tasks, kills, achievements)
- XP Multipliers (2x XP events)
- EventBus: `xp:gained`, `level:up`

### Types:
```typescript
interface ProgressionProfile {
  entityId: string;
  level: number;
  currentXP: number;
  nextLevelXP: number;
  totalXP: number;
  xpMultiplier: number; // Default 1.0
  levelUpRewards: LevelReward[];
}

interface LevelReward {
  level: number;
  rewards: TaskReward[]; // Reuse from Task System
}

interface XPSource {
  type: 'task' | 'kill' | 'achievement' | 'manual';
  amount: number;
  reason?: string;
}
```

### XP Curve:
- Linear: `nextLevelXP = baseXP * level`
- Exponential: `nextLevelXP = baseXP * (level ^ 1.5)`
- Custom Formula Support

### Methods:
- `createProfile(entityId, config)` → ProgressionProfile
- `grantXP(entityId, amount, source)` → void (auto level-up)
- `getLevel(entityId)` → number
- `getXP(entityId)` → { current, next, total }
- `setLevel(entityId, level)` → void (manual)
- `getLevelRewards(level)` → TaskReward[]

### Tests: 20 Tests

---

## Task 361: XP & Leveling Tests
**Zeit:** 7-8h | **Abhängigkeiten:** 360
- 20 Unit Tests (XP Grant, Level Up, Curves, Rewards)

---

## Task 362: XP & Leveling Documentation
**Zeit:** 4-5h | **Abhängigkeiten:** 360, 361
- Tutorial: XP & Leveling Basics
- API Reference
- Examples: Character Leveling
- Troubleshooting
- SystemTestPanel Buttons

---

## Task 363: Unlock System
**Zeit:** 10-12h | **Abhängigkeiten:** 360
- Unlockables (features, items, areas)
- Unlock Conditions (level, achievement, quest)
- Unlock Notifications
- Unlock UI Component

### Features:
- `registerUnlockable(id, condition)` → void
- `checkUnlocked(entityId, unlockableId)` → boolean
- `unlockFeature(entityId, unlockableId)` → void
- Condition Types: `level >= X`, `achievement:Y`, `quest:Z`

### Examples:
- Level 5 → Unlock "Advanced Crafting"
- Level 10 → Unlock "Epic Gear"
- Achievement "Master Hunter" → Unlock "Hunter's Lodge"

### Tests: 12 Tests

---

## Task 364: Unlock System Tests
**Zeit:** 5-6h | **Abhängigkeiten:** 363
- 12 Unit Tests (Conditions, Unlock, Notifications)

---

## Task 365: Achievement System
**Zeit:** 12-14h | **Abhängigkeiten:** 360
- Achievement Definitions
- Achievement Progress Tracking
- Achievement Unlock (auto-check)
- Achievement Rewards
- Achievement UI Component

### Types:
```typescript
interface Achievement {
  id: string;
  title: string;
  description: string;
  icon?: string;
  type: 'one-time' | 'repeatable';
  condition: AchievementCondition;
  rewards: TaskReward[];
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  isSecret: boolean; // Hidden until unlocked
}

interface AchievementCondition {
  type: 'stat' | 'task' | 'kill' | 'collect' | 'custom';
  target: string;
  value: number;
}

interface AchievementProgress {
  entityId: string;
  achievementId: string;
  current: number;
  max: number;
  unlocked: boolean;
  unlockedAt?: Date;
}
```

### Examples:
- "First Steps" → Complete 1 task
- "Collector" → Collect 100 items
- "Level Master" → Reach Level 50
- "Secret: Hidden Treasure" → Find secret area

### Tests: 16 Tests

---

## Task 366: Achievement System Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 365
- 16 Unit Tests (Progress, Unlock, Rewards, Secret)

---

## Task 367: Progression UI Components
**Zeit:** 12-14h | **Abhängigkeiten:** 360, 363, 365
- XPBar Component (level progress)
- LevelUpModal Component (rewards)
- AchievementToast Component (popup)
- AchievementList Component (all achievements)
- UnlockNotification Component

### Components:
```typescript
<XPBar entityId={entityId} showLevel showXP />
<LevelUpModal level={newLevel} rewards={rewards} onClose={close} />
<AchievementToast achievement={achievement} />
<AchievementList entityId={entityId} filter={{ unlocked: true }} />
<UnlockNotification unlockable={unlockable} />
```

### Tests: 18 Tests

---

## Task 368: XPBar Component
**Zeit:** 4-5h | **Abhängigkeiten:** 367
- Horizontal Bar (XP Progress)
- Level Display
- XP Display (current / next)
- Animated Fill
- Tooltip (XP needed)

### Tests: 8 Tests

---

## Task 369: LevelUpModal Component
**Zeit:** 5-6h | **Abhängigkeiten:** 367
- Modal Display (level up celebration)
- New Level Display
- Rewards List (XP, Items, Stats)
- "Claim Rewards" Button
- Animation (confetti)

### Tests: 8 Tests

---

## Task 370: AchievementToast Component
**Zeit:** 4-5h | **Abhängigkeiten:** 367
- Popup Notification (top-right)
- Achievement Icon + Title
- Auto-Dismiss (5 seconds)
- Click → Open AchievementList

### Tests: 6 Tests

---

## Task 371: AchievementList Component
**Zeit:** 6-7h | **Abhängigkeiten:** 367
- List All Achievements
- Filter (unlocked, locked, secret)
- Sort (rarity, date)
- Progress Bars (for in-progress)
- Achievement Cards

### Tests: 10 Tests

---

## Task 372: Progression UI Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 367-371
- Integration Tests (all components)
- Visual Regression Tests
- Accessibility Tests
- 20 Tests Total

---

## Task 373: Stat Growth System
**Zeit:** 8-9h | **Abhängigkeiten:** 360, 270 (StatManager)
- Auto-Increase Stats on Level Up
- Stat Points (manual allocation)
- Stat Growth Curves (per level)
- Stat Respec (reset & reallocate)

### Features:
- `allocateStatPoint(entityId, statKey)` → void
- `getAvailableStatPoints(entityId)` → number
- `respecStats(entityId)` → void
- Config: `statsPerLevel = 5` (5 points per level)

### Tests: 12 Tests

---

## Task 374: Stat Growth Tests
**Zeit:** 5-6h | **Abhängigkeiten:** 373
- 12 Unit Tests (Allocation, Respec, Growth Curves)

---

## Task 375: Progression Persistence (Appwrite)
**Zeit:** 8-9h | **Abhängigkeiten:** 360, 365
- Save XP/Level to Appwrite
- Save Achievement Progress
- Save Unlock State
- Auto-Save on Changes

### Tests: 12 Tests

---

## Task 376: Progression Analytics
**Zeit:** 6-7h | **Abhängigkeiten:** 360, 365
- XP Sources Tracking (where XP came from)
- Level Distribution (analytics)
- Achievement Unlock Rate
- Analytics Dashboard (SuperAdmin)

### Tests: 10 Tests

---

## Task 377: Leaderboards System
**Zeit:** 10-12h | **Abhängigkeiten:** 360
- Global Leaderboard (highest level)
- XP Leaderboard (most XP)
- Achievement Leaderboard (most unlocked)
- Leaderboard UI Component

### Features:
- `getLeaderboard(type, limit)` → Ranking[]
- Update on Level Up
- Real-time Updates (EventBus)

### Tests: 14 Tests

---

## Task 378: Leaderboards Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 377
- 14 Unit Tests (Ranking, Updates, Multiple Boards)

---

## Task 379: Progression System Integration Tests
**Zeit:** 7-8h | **Abhängigkeiten:** 360-378
- Full System Integration
- XP → Level → Rewards → Achievements → Unlocks
- StatManager Integration (Stat Growth)
- TaskManager Integration (XP from Tasks)
- DropManager Integration (XP Drops)
- 20 Tests

---

## Task 380: Progression System Documentation
**Zeit:** 10-12h | **Abhängigkeiten:** 360-379
- System Overview + Architecture
- 8 Tutorials (XP, Leveling, Achievements, Unlocks, Stat Growth, Leaderboards, UI, Integration)
- API Reference (JSDoc all methods)
- 15 Examples (RPG Progression, Skill Trees, Battle Pass, etc.)
- 15 Troubleshooting Entries
- 10 SystemTestPanel Buttons
- Diagramme (Architecture, XP Flow, Achievement Tree, Unlock Graph)
- Complete Documentation Suite

---

## ✅ Phase 1.6 Progression System Summary
**Total:** 21 Tasks (360-380)
**Estimated Time:** ~150-175 Stunden
**Components:** XP/Leveling, Unlocks, Achievements, Stat Growth, Leaderboards, Full UI, Analytics, Integration
