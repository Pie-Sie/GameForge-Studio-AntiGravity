# Phase 1.6: Progression System - Epic Overview

**Tasks:** 360-380 (21 Tasks)  
**Geschätzte Zeit:** 55-65 Stunden Implementierung

## 🎯 Ziel
Progression System - XP, Leveling, Unlocks, Achievements.

## 📋 Tasks

### XP & Leveling (360-365):
- **360:** ProgressionManager Core (CRUD XP/Levels)
- **361:** XP System (gain, calculate, level up)
- **362:** Level Curves (linear, exponential, custom)
- **363:** Level Up Rewards (stat points, unlocks)
- **364:** Prestige System (reset with bonuses)
- **365:** XP & Leveling Tests + Docs

### Unlocks (366-370):
- **366:** Unlock System (features, items, areas)
- **367:** Unlock Conditions (level, achievement, item)
- **368:** Unlock Gates (check if unlocked)
- **369:** Unlock Notifications
- **370:** Unlock Tests + Docs

### Achievements (371-375):
- **371:** Achievement System (define, track, complete)
- **372:** Achievement Types (progress, count, hidden)
- **373:** Achievement Rewards (titles, badges, items)
- **374:** Achievement Tracking (auto-track events)
- **375:** Achievement Tests + Docs

### Progression UI (376-380):
- **376:** XP Bar Widget (Display XP progress)
- **377:** Level Up Modal (Congrats! Level 5!)
- **378:** Achievement List Widget
- **379:** Unlock Tree Widget (Tech Tree style)
- **380:** Progression UI Tests + Docs

## 🔗 Dependencies
- Requires: Phase 1.1 Entity System
- Requires: Phase 1.4 Task System (XP from tasks)
- Requires: Phase 1.5 Drop System (Level Up Rewards)

## 📚 Key Concepts
- **XP:** Experience Points (gain from tasks)
- **Level:** Player Rank (1-100)
- **Unlock:** Feature/Item locked until condition met
- **Achievement:** Badge for completing goal
