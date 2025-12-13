# Stat System

## Overview

Das **Stat System** verwaltet dynamische numerische Werte (Stats) für Entities in GameForge Studio. Stats repräsentieren Eigenschaften wie Health, Mana, Strength, etc. und unterstützen Base Values, Modifiers (flat/percentage/multiplicative) und dynamische Neuberechnung. Das System ist unabhängig von Appwrite und speichert alle Daten im Memory mit LRU-Cache-Unterstützung.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    StatManager                              │
│  (Singleton Pattern, In-Memory Storage)                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │  EntityMgr   │    │    Cache     │    │   EventBus   │ │
│  │ (Validation) │    │   (LRU 500)  │    │  (Events)    │ │
│  └──────────────┘    └──────────────┘    └──────────────┘ │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              Stat Definitions (Registry)            │  │
│  │  • health: { min: 0, max: 999, default: 100 }      │  │
│  │  • mana: { min: 0, max: 500, default: 50 }         │  │
│  │  • strength: { min: 1, max: 100, default: 10 }     │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │         Entity Stats Storage (In-Memory Map)        │  │
│  │  entityId → {                                       │  │
│  │    statKey → {                                      │  │
│  │      entityId, key, baseValue, finalValue,         │  │
│  │      modifiers: [                                   │  │
│  │        { id, source, type, value, priority }       │  │
│  │      ]                                              │  │
│  │    }                                                │  │
│  │  }                                                  │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              CRUD Operations                        │  │
│  │  • setStat()         • getStat()                    │  │
│  │  • getBaseStat()     • getAllStats()                │  │
│  │  • deleteStat()      • clearStats()                 │  │
│  │  • setStats()        • getStats()                   │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │           Modifier Operations                       │  │
│  │  • addModifier()                                    │  │
│  │  • removeModifier()                                 │  │
│  │  • removeModifiersBySource()                        │  │
│  │  • getModifiers()                                   │  │
│  │  • recalculateAllStats()                            │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │             Modifier Calculation Order              │  │
│  │  1. Sort by Priority (lower = first)               │  │
│  │  2. Apply Flat (+X)                                 │  │
│  │  3. Apply Percentage (+X%)                          │  │
│  │  4. Apply Multiplicative (*X)                       │  │
│  │  5. Clamp to [min, max]                             │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Core Concepts

### Stat Definition

Eine Stat Definition beschreibt einen Stat-Typ:

```typescript
interface StatDefinition {
    key: string;                  // Eindeutiger Key (z.B. "health")
    displayName: string;          // Anzeigename (z.B. "Health Points")
    description: string;          // Beschreibung
    defaultValue: number;         // Standardwert
    min?: number;                 // Minimalwert (optional)
    max?: number;                 // Maximalwert (optional)
    isDerived?: boolean;          // Abgeleiteter Stat? (z.B. "attack" berechnet aus "strength")
    category?: string;            // Kategorie (z.B. "resource", "attribute", "combat")
    icon?: string;                // Icon Emoji/URL
}
```

**Beispiel:**
```typescript
manager.registerStatDefinition({
    key: 'health',
    displayName: 'Health Points',
    description: 'Amount of damage you can take before dying',
    defaultValue: 100,
    min: 0,
    max: 999,
    isDerived: false,
    category: 'resource',
    icon: '❤️'
});
```

### Stat

Ein Stat ist eine konkrete Instanz eines Werts für eine Entity:

```typescript
interface Stat {
    entityId: string;             // Entity $id
    key: string;                  // Stat Key (z.B. "health")
    baseValue: number;            // Base Value (ohne Modifiers)
    finalValue: number;           // Final Value (mit Modifiers)
    modifiers: StatModifier[];    // Aktive Modifiers
}
```

### Stat Modifier

Ein Modifier ändert den Final Value eines Stats:

```typescript
interface StatModifier {
    id: string;                   // Eindeutige Modifier ID
    source: string;               // Quelle (z.B. "item-sword", "buff-strength")
    type: 'flat' | 'percentage' | 'multiplicative';
    value: number;                // Wert (+10, +20%, *1.5)
    priority: number;             // Priorität (niedrig = zuerst)
}
```

**Modifier Types:**
- **flat**: `finalValue = baseValue + modifier.value` (z.B. +10 Health)
- **percentage**: `finalValue = baseValue * (1 + modifier.value / 100)` (z.B. +20% Health)
- **multiplicative**: `finalValue = baseValue * modifier.value` (z.B. *1.5 Damage)

**Calculation Order:**
1. Sort modifiers by `priority` (ascending)
2. Apply all `flat` modifiers: `base + sum(flat)`
3. Apply all `percentage` modifiers: `value * (1 + sum(percentage))`
4. Apply all `multiplicative` modifiers: `value * product(multiplicative)`
5. Clamp result to `[min, max]` (if defined in StatDefinition)

### Cache System

StatManager nutzt LRU-Cache (max 500 entries) für Final Values:
- **Cache Key**: `${entityId}:${statKey}`
- **Cache Hit**: Gibt gecachten finalValue zurück
- **Cache Miss**: Berechnet finalValue und cached Result
- **Cache Invalidation**: Bei setStat(), addModifier(), removeModifier()

## API Reference

### StatManager.getInstance()

Gibt die Singleton-Instanz zurück.

```typescript
const manager = StatManager.getInstance();
```

---

### registerStatDefinition(definition: StatDefinition): void

Registriert eine Stat Definition.

**Parameter:**
```typescript
interface StatDefinition {
    key: string;
    displayName: string;
    description: string;
    defaultValue: number;
    min?: number;
    max?: number;
    isDerived?: boolean;
    category?: string;
    icon?: string;
}
```

**Events:** None

**Beispiel:**
```typescript
manager.registerStatDefinition({
    key: 'strength',
    displayName: 'Strength',
    description: 'Physical power',
    defaultValue: 10,
    min: 1,
    max: 100,
    category: 'attribute'
});
```

---

### getStatDefinition(key: string): StatDefinition | undefined

Holt eine registrierte Stat Definition.

**Returns:** `StatDefinition | undefined`

**Beispiel:**
```typescript
const def = manager.getStatDefinition('health');
console.log(def?.displayName); // "Health Points"
```

---

### getAllStatDefinitions(): StatDefinition[]

Gibt alle registrierten Stat Definitions zurück.

**Returns:** `StatDefinition[]`

**Beispiel:**
```typescript
const allDefs = manager.getAllStatDefinitions();
console.log(allDefs.length); // 10
```

---

### setStat(entityId: string, key: string, value: number, source?: string): void

Setzt den Base Value eines Stats.

**Parameter:**
- `entityId`: Entity $id (wird gegen EntityManager validiert)
- `key`: Stat Key
- `value`: Neuer Base Value
- `source`: Quelle (optional, für Events)

**Validation:**
- Entity muss existieren (EntityManager.getEntity())
- Key muss alphanumerisch + Underscore sein
- Value muss Nummer sein
- Respektiert min/max aus StatDefinition (falls vorhanden)

**Events:** `stat:changed`, `stat:recalculated`

**Beispiel:**
```typescript
manager.setStat('entity-123', 'health', 150);
manager.setStat('entity-123', 'mana', 80, 'item-potion');
```

---

### getStat(entityId: string, key: string, defaultValue?: number): number

Holt den Final Value eines Stats (mit Modifiers).

**Returns:** `number` (finalValue oder defaultValue)

**Beispiel:**
```typescript
const health = manager.getStat('entity-123', 'health');
console.log(health); // 165 (base 150 + modifier +15)

const unsetStat = manager.getStat('entity-123', 'luck', 5);
console.log(unsetStat); // 5 (defaultValue verwendet)
```

---

### getBaseStat(entityId: string, key: string, defaultValue?: number): number

Holt den Base Value eines Stats (ohne Modifiers).

**Returns:** `number` (baseValue oder defaultValue)

**Beispiel:**
```typescript
const baseHealth = manager.getBaseStat('entity-123', 'health');
console.log(baseHealth); // 150 (ohne Modifier)
```

---

### getAllStats(entityId: string): Map<string, Stat>

Gibt alle Stats einer Entity zurück.

**Returns:** `Map<string, Stat>`

**Beispiel:**
```typescript
const stats = manager.getAllStats('entity-123');
stats.forEach((stat, key) => {
    console.log(`${key}: ${stat.baseValue} → ${stat.finalValue}`);
});
// health: 150 → 165
// mana: 80 → 80
```

---

### deleteStat(entityId: string, key: string): void

Löscht einen Stat einer Entity.

**Events:** None

**Beispiel:**
```typescript
manager.deleteStat('entity-123', 'temporary-buff');
```

---

### clearStats(entityId: string): void

Löscht alle Stats einer Entity.

**Events:** `stats:cleared`

**Beispiel:**
```typescript
manager.clearStats('entity-123');
```

---

### setStats(entityId: string, stats: Record<string, number>): void

Setzt mehrere Stats gleichzeitig (Batch Operation).

**Parameter:**
```typescript
stats: Record<string, number> // { health: 100, mana: 50, strength: 10 }
```

**Validation:** Validiert alle Stats vor dem Setzen

**Events:** `stat:changed`, `stat:recalculated` (pro Stat)

**Beispiel:**
```typescript
manager.setStats('entity-123', {
    health: 100,
    mana: 50,
    strength: 10
});
```

---

### getStats(entityId: string, keys: string[]): Record<string, number>

Holt mehrere Stats gleichzeitig (Batch Operation).

**Returns:** `Record<string, number>`

**Beispiel:**
```typescript
const stats = manager.getStats('entity-123', ['health', 'mana']);
console.log(stats); // { health: 165, mana: 80 }
```

---

### addModifier(entityId: string, key: string, modifier: StatModifier): void

Fügt einen Modifier zu einem Stat hinzu.

**Parameter:**
```typescript
interface StatModifier {
    id: string;                   // Eindeutige ID
    source: string;               // Quelle (z.B. "item-sword")
    type: 'flat' | 'percentage' | 'multiplicative';
    value: number;
    priority: number;             // Niedrig = zuerst
}
```

**Events:** `stat:recalculated`

**Beispiel:**
```typescript
// Flat Modifier: +15 Health
manager.addModifier('entity-123', 'health', {
    id: 'buff-health-boost',
    source: 'spell-heal',
    type: 'flat',
    value: 15,
    priority: 10
});

// Percentage Modifier: +20% Damage
manager.addModifier('entity-123', 'damage', {
    id: 'buff-rage',
    source: 'skill-berserker',
    type: 'percentage',
    value: 20, // +20%
    priority: 20
});

// Multiplicative Modifier: *1.5 Speed
manager.addModifier('entity-123', 'speed', {
    id: 'buff-haste',
    source: 'potion-haste',
    type: 'multiplicative',
    value: 1.5,
    priority: 30
});
```

---

### removeModifier(entityId: string, key: string, modifierId: string): void

Entfernt einen Modifier anhand seiner ID.

**Events:** `stat:recalculated`

**Beispiel:**
```typescript
manager.removeModifier('entity-123', 'health', 'buff-health-boost');
```

---

### removeModifiersBySource(entityId: string, source: string): void

Entfernt alle Modifiers einer bestimmten Quelle.

**Events:** `stat:recalculated` (pro Stat)

**Beispiel:**
```typescript
// Entfernt alle Modifiers von "spell-heal"
manager.removeModifiersBySource('entity-123', 'spell-heal');

// Use Case: Item unequip
manager.removeModifiersBySource('entity-123', 'item-sword-123');
```

---

### getModifiers(entityId: string, key: string): StatModifier[]

Gibt alle Modifiers eines Stats zurück.

**Returns:** `StatModifier[]`

**Beispiel:**
```typescript
const modifiers = manager.getModifiers('entity-123', 'health');
console.log(modifiers.length); // 2
console.log(modifiers[0].source); // "spell-heal"
```

---

### recalculateAllStats(entityId: string): void

Berechnet alle Stats einer Entity neu (invalidiert Cache).

**Events:** `stat:recalculated` (pro Stat)

**Beispiel:**
```typescript
manager.recalculateAllStats('entity-123');
```

---

### getStatCalculationDetails(entityId: string, key: string): object

Gibt detaillierte Berechnungsdetails eines Stats zurück (Debug).

**Returns:**
```typescript
{
    entityId: string;
    key: string;
    baseValue: number;
    finalValue: number;
    modifiers: StatModifier[];
    calculation: string; // "100 + 15 (flat) * 1.2 (percentage) = 138"
}
```

**Beispiel:**
```typescript
const details = manager.getStatCalculationDetails('entity-123', 'health');
console.log(details.calculation);
// "150 + 15 (flat-buff-health-boost) = 165"
```

---

### getCacheSize(): number

Gibt die aktuelle Cache-Größe zurück.

**Returns:** `number`

**Beispiel:**
```typescript
const size = manager.getCacheSize();
console.log(size); // 42
```

---

### clearCache(): void

Leert den gesamten Cache.

**Beispiel:**
```typescript
manager.clearCache();
```

---

### reset(): void

Setzt StatManager komplett zurück (nur für Tests).

**Warning:** Löscht alle Daten! Nur für Unit Tests verwenden.

**Beispiel:**
```typescript
manager.reset(); // Alle Stats, Definitions, Cache gelöscht
```

## Events

StatManager published Events über EventBus:

### stat:changed

Fired wenn ein Stat gesetzt wird (setStat, setStats).

```typescript
interface StatChangedEvent {
    entityId: string;
    statKey: string;
    oldValue: number;
    newValue: number;
    source?: string;
}
```

**Beispiel:**
```typescript
EventBus.getInstance().subscribe('stat:changed', (event) => {
    console.log(`Stat ${event.statKey} changed: ${event.oldValue} → ${event.newValue}`);
});
```

---

### stat:recalculated

Fired wenn ein Stat neu berechnet wird (Modifier added/removed).

```typescript
interface StatRecalculatedEvent {
    entityId: string;
    statKey: string;
    baseValue: number;
    finalValue: number;
}
```

**Beispiel:**
```typescript
EventBus.getInstance().subscribe('stat:recalculated', (event) => {
    console.log(`Stat ${event.statKey} recalculated: ${event.baseValue} → ${event.finalValue}`);
});
```

---

### stats:cleared

Fired wenn alle Stats einer Entity gelöscht werden (clearStats).

```typescript
interface StatsClearedEvent {
    entityId: string;
}
```

**Beispiel:**
```typescript
EventBus.getInstance().subscribe('stats:cleared', (event) => {
    console.log(`All stats cleared for entity ${event.entityId}`);
});
```

## Use Cases

### RPG Health/Mana System

```typescript
const manager = StatManager.getInstance();

// Register stat definitions
manager.registerStatDefinition({
    key: 'health',
    displayName: 'Health Points',
    defaultValue: 100,
    min: 0,
    max: 999,
    category: 'resource',
    icon: '❤️'
});

manager.registerStatDefinition({
    key: 'mana',
    displayName: 'Mana Points',
    defaultValue: 50,
    min: 0,
    max: 500,
    category: 'resource',
    icon: '💙'
});

// Set base stats for player
const playerId = 'player-123';
manager.setStat(playerId, 'health', 150);
manager.setStat(playerId, 'mana', 80);

// Equip item: +20 Health, +10 Mana
manager.addModifier(playerId, 'health', {
    id: 'item-helmet-health',
    source: 'item-helmet-123',
    type: 'flat',
    value: 20,
    priority: 10
});

manager.addModifier(playerId, 'mana', {
    id: 'item-helmet-mana',
    source: 'item-helmet-123',
    type: 'flat',
    value: 10,
    priority: 10
});

// Check final values
console.log(manager.getStat(playerId, 'health')); // 170 (150 + 20)
console.log(manager.getStat(playerId, 'mana'));   // 90 (80 + 10)

// Unequip item
manager.removeModifiersBySource(playerId, 'item-helmet-123');

console.log(manager.getStat(playerId, 'health')); // 150 (base)
console.log(manager.getStat(playerId, 'mana'));   // 80 (base)
```

---

### Buff/Debuff System

```typescript
const manager = StatManager.getInstance();
const playerId = 'player-123';

// Register attack stat
manager.registerStatDefinition({
    key: 'attack',
    displayName: 'Attack Power',
    defaultValue: 50,
    min: 1,
    max: 999,
    category: 'combat'
});

manager.setStat(playerId, 'attack', 50);

// Apply buff: +20% Attack (Berserker Rage)
manager.addModifier(playerId, 'attack', {
    id: 'buff-berserker-rage',
    source: 'skill-berserker',
    type: 'percentage',
    value: 20, // +20%
    priority: 10
});

console.log(manager.getStat(playerId, 'attack')); // 60 (50 * 1.2)

// Apply debuff: -10 Attack (Poison)
manager.addModifier(playerId, 'attack', {
    id: 'debuff-poison',
    source: 'effect-poison',
    type: 'flat',
    value: -10,
    priority: 5 // Lower priority = applied first
});

console.log(manager.getStat(playerId, 'attack')); // 48 ((50 - 10) * 1.2)

// Remove all buffs from skill-berserker
manager.removeModifiersBySource(playerId, 'skill-berserker');

console.log(manager.getStat(playerId, 'attack')); // 40 (50 - 10)
```

---

### Leveling System

```typescript
const manager = StatManager.getInstance();
const playerId = 'player-123';

// Register primary stats
['strength', 'dexterity', 'intelligence'].forEach(key => {
    manager.registerStatDefinition({
        key,
        displayName: key.charAt(0).toUpperCase() + key.slice(1),
        defaultValue: 10,
        min: 1,
        max: 100,
        category: 'attribute'
    });
});

// Initial stats (Level 1)
manager.setStats(playerId, {
    strength: 10,
    dexterity: 8,
    intelligence: 12
});

// Level up: +2 Strength, +1 Dexterity, +3 Intelligence
function levelUp() {
    const currentStrength = manager.getStat(playerId, 'strength');
    const currentDexterity = manager.getStat(playerId, 'dexterity');
    const currentIntelligence = manager.getStat(playerId, 'intelligence');

    manager.setStats(playerId, {
        strength: currentStrength + 2,
        dexterity: currentDexterity + 1,
        intelligence: currentIntelligence + 3
    });
}

levelUp();

const stats = manager.getStats(playerId, ['strength', 'dexterity', 'intelligence']);
console.log(stats); // { strength: 12, dexterity: 9, intelligence: 15 }
```

---

### Conditional Modifiers (Priority System)

```typescript
const manager = StatManager.getInstance();
const playerId = 'player-123';

manager.registerStatDefinition({
    key: 'speed',
    displayName: 'Movement Speed',
    defaultValue: 100,
    min: 10,
    max: 500,
    category: 'movement'
});

manager.setStat(playerId, 'speed', 100);

// Priority 5: Flat modifier applied first
manager.addModifier(playerId, 'speed', {
    id: 'boots-speed',
    source: 'item-boots',
    type: 'flat',
    value: 20,
    priority: 5
});

// Priority 10: Percentage modifier applied after flat
manager.addModifier(playerId, 'speed', {
    id: 'buff-haste',
    source: 'spell-haste',
    type: 'percentage',
    value: 50, // +50%
    priority: 10
});

// Priority 15: Multiplicative modifier applied last
manager.addModifier(playerId, 'speed', {
    id: 'buff-sprint',
    source: 'ability-sprint',
    type: 'multiplicative',
    value: 1.2,
    priority: 15
});

// Calculation: (100 + 20) * 1.5 * 1.2 = 216
console.log(manager.getStat(playerId, 'speed')); // 216

// Debug calculation details
const details = manager.getStatCalculationDetails(playerId, 'speed');
console.log(details.calculation);
// "100 + 20 (flat-boots-speed) * 1.5 (percentage-buff-haste) * 1.2 (multiplicative-buff-sprint) = 216"
```

## Derived Stats

Derived stats are stats that are automatically calculated from other stats using formulas. They update automatically when their dependencies change, making them ideal for secondary attributes, resource pools, and calculated values.

### Core Concepts

**Derived Stat Definition**
```typescript
interface DerivedStatDefinition extends StatDefinition {
    isDerived: true;
    formula: string;        // Formula using ${statKey} syntax
    dependencies: string[]; // List of stat keys this stat depends on
}
```

**Formula Syntax**
- **Stat References**: `${statKey}` - Replaced with actual stat values
- **Operators**: `+`, `-`, `*`, `/`, `(`, `)`
- **Functions**: `min()`, `max()`, `floor()`, `ceil()`, `round()`, `abs()`, `sqrt()`

### Basic Usage

```typescript
const manager = StatManager.getInstance();
const playerId = 'player-1';

// Register base stats
manager.registerStat(playerId, 'stamina', { baseValue: 50 });
manager.registerStat(playerId, 'intelligence', { baseValue: 30 });
manager.registerStat(playerId, 'wisdom', { baseValue: 25 });

// Register derived stat: health = stamina * 10
manager.registerDerivedStat(playerId, 'health', {
    isDerived: true,
    formula: '${stamina} * 10',
    dependencies: ['stamina']
});

console.log(manager.getStat(playerId, 'health')); // 500

// Update base stat - derived stat auto-updates
manager.updateStat(playerId, 'stamina', 60);
console.log(manager.getStat(playerId, 'health')); // 600
```

### Complex Formulas

**Multiple Dependencies**
```typescript
// Mana = (Intelligence * 5) + (Wisdom * 2)
manager.registerDerivedStat(playerId, 'mana', {
    isDerived: true,
    formula: '(${intelligence} * 5) + (${wisdom} * 2)',
    dependencies: ['intelligence', 'wisdom']
});
// Result: (30 * 5) + (25 * 2) = 200
```

**Using Functions**
```typescript
// Crit Chance = min(Dexterity / 100, 1) - capped at 100%
manager.registerStat(playerId, 'dexterity', { baseValue: 150 });
manager.registerDerivedStat(playerId, 'crit_chance', {
    isDerived: true,
    formula: 'min(${dexterity} / 100, 1)',
    dependencies: ['dexterity']
});
// Result: min(150/100, 1) = 1.0 (100%)

// Attack Power = floor(Strength * 1.5) + Level
manager.registerStat(playerId, 'strength', { baseValue: 45 });
manager.registerStat(playerId, 'level', { baseValue: 10 });
manager.registerDerivedStat(playerId, 'attack_power', {
    isDerived: true,
    formula: 'floor(${strength} * 1.5) + ${level}',
    dependencies: ['strength', 'level']
});
// Result: floor(45 * 1.5) + 10 = 67 + 10 = 77
```

### Auto-Update System

Derived stats automatically recalculate when their dependencies change. The system uses topological sorting to ensure stats update in the correct order.

**Single Dependency**
```typescript
manager.registerStat(playerId, 'stamina', { baseValue: 50 });
manager.registerDerivedStat(playerId, 'health', {
    isDerived: true,
    formula: '${stamina} * 10',
    dependencies: ['stamina']
});

// Initial calculation
console.log(manager.getStat(playerId, 'health')); // 500

// Stamina changes → health auto-updates
manager.updateStat(playerId, 'stamina', 75);
console.log(manager.getStat(playerId, 'health')); // 750
```

**Chained Dependencies**
```typescript
// Chain: stamina → health → attack
manager.registerStat(playerId, 'stamina', { baseValue: 50 });
manager.registerDerivedStat(playerId, 'health', {
    isDerived: true,
    formula: '${stamina} * 10',
    dependencies: ['stamina']
});
manager.registerDerivedStat(playerId, 'attack', {
    isDerived: true,
    formula: '${health} / 5',
    dependencies: ['health']
});

console.log(manager.getStat(playerId, 'health'));  // 500
console.log(manager.getStat(playerId, 'attack'));  // 100

// Update stamina → triggers health → triggers attack
manager.updateStat(playerId, 'stamina', 100);
console.log(manager.getStat(playerId, 'health'));  // 1000
console.log(manager.getStat(playerId, 'attack'));  // 200
```

### Circular Dependency Prevention

The system detects circular dependencies at registration time and throws an error to prevent infinite loops.

```typescript
// Simple circular dependency: A → B → A
manager.registerStat(playerId, 'stat_a', { baseValue: 10 });
manager.registerDerivedStat(playerId, 'stat_b', {
    isDerived: true,
    formula: '${stat_a} * 2',
    dependencies: ['stat_a']
});

// This will throw an error
try {
    manager.registerDerivedStat(playerId, 'stat_a', {
        isDerived: true,
        formula: '${stat_b} + 5',
        dependencies: ['stat_b']
    });
} catch (error) {
    console.error(error.message); 
    // "Circular dependency detected: stat_a -> stat_b -> stat_a"
}
```

**Complex Circular Dependencies**
```typescript
// Chain: A → B → C → A
manager.registerStat(playerId, 'stat_a', { baseValue: 10 });
manager.registerDerivedStat(playerId, 'stat_b', {
    isDerived: true,
    formula: '${stat_a} * 2',
    dependencies: ['stat_a']
});
manager.registerDerivedStat(playerId, 'stat_c', {
    isDerived: true,
    formula: '${stat_b} + 5',
    dependencies: ['stat_b']
});

// This will throw an error
try {
    manager.registerDerivedStat(playerId, 'stat_a', {
        isDerived: true,
        formula: '${stat_c} / 2',
        dependencies: ['stat_c']
    });
} catch (error) {
    console.error(error.message);
    // "Circular dependency detected: stat_a -> stat_b -> stat_c -> stat_a"
}
```

### Error Handling

**Invalid Formula**
```typescript
try {
    manager.registerDerivedStat(playerId, 'bad_stat', {
        isDerived: true,
        formula: '${stamina} ** 2', // ** operator not allowed
        dependencies: ['stamina']
    });
} catch (error) {
    console.error(error.message); 
    // "Invalid characters in formula..."
}
```

**Missing Dependency**
```typescript
try {
    // Register derived stat without base stat
    manager.registerDerivedStat(playerId, 'health', {
        isDerived: true,
        formula: '${missing_stat} * 10',
        dependencies: ['missing_stat']
    });
    
    manager.getStat(playerId, 'health');
} catch (error) {
    console.error(error.message);
    // "Dependency 'missing_stat' not found..."
}
```

**Division by Zero**
```typescript
manager.registerStat(playerId, 'damage', { baseValue: 100 });
manager.registerStat(playerId, 'defense', { baseValue: 0 });
manager.registerDerivedStat(playerId, 'damage_ratio', {
    isDerived: true,
    formula: '${damage} / ${defense}',
    dependencies: ['damage', 'defense']
});

const ratio = manager.getStat(playerId, 'damage_ratio');
console.log(ratio); // Infinity (JavaScript behavior)

// Use max() to prevent division by zero
manager.registerDerivedStat(playerId, 'safe_ratio', {
    isDerived: true,
    formula: '${damage} / max(${defense}, 1)',
    dependencies: ['damage', 'defense']
});
console.log(manager.getStat(playerId, 'safe_ratio')); // 100
```

### Helper Methods

**Check if stat is derived**
```typescript
console.log(manager.isDerivedStat(playerId, 'health'));    // true
console.log(manager.isDerivedStat(playerId, 'stamina'));   // false
```

**Get derived stat definition**
```typescript
const def = manager.getDerivedStatDefinition(playerId, 'health');
console.log(def.formula);       // "${stamina} * 10"
console.log(def.dependencies);  // ["stamina"]
```

**List all derived stats**
```typescript
const derived = manager.listDerivedStats(playerId);
console.log(derived); 
// [
//   { key: 'health', definition: {...} },
//   { key: 'mana', definition: {...} },
//   { key: 'attack', definition: {...} }
// ]
```

### Performance Considerations

- **Lazy Evaluation**: Derived stats are only calculated when accessed via `getStat()`
- **Auto-Update**: Only dependent stats are recalculated when a base stat changes
- **Topological Sort**: Update order is calculated once and cached
- **Formula Validation**: Formulas are validated at registration time, not runtime

### Use Cases

**RPG Character Stats**
```typescript
// Base attributes
manager.registerStat(playerId, 'strength', { baseValue: 50 });
manager.registerStat(playerId, 'dexterity', { baseValue: 40 });
manager.registerStat(playerId, 'constitution', { baseValue: 60 });

// Derived combat stats
manager.registerDerivedStat(playerId, 'attack_power', {
    isDerived: true,
    formula: 'floor(${strength} * 2.5)',
    dependencies: ['strength']
});
manager.registerDerivedStat(playerId, 'armor', {
    isDerived: true,
    formula: 'floor(${dexterity} * 1.5)',
    dependencies: ['dexterity']
});
manager.registerDerivedStat(playerId, 'max_health', {
    isDerived: true,
    formula: '${constitution} * 10',
    dependencies: ['constitution']
});

// Level up: +5 to all attributes
manager.updateStat(playerId, 'strength', 55);
manager.updateStat(playerId, 'dexterity', 45);
manager.updateStat(playerId, 'constitution', 65);

// All derived stats auto-update
console.log(manager.getStat(playerId, 'attack_power')); // 137
console.log(manager.getStat(playerId, 'armor'));        // 67
console.log(manager.getStat(playerId, 'max_health'));   // 650
```

**Resource Regeneration**
```typescript
manager.registerStat(playerId, 'spirit', { baseValue: 30 });
manager.registerDerivedStat(playerId, 'health_regen', {
    isDerived: true,
    formula: 'floor(${spirit} * 0.5)',
    dependencies: ['spirit']
});
manager.registerDerivedStat(playerId, 'mana_regen', {
    isDerived: true,
    formula: 'floor(${spirit} * 0.8)',
    dependencies: ['spirit']
});

// Spirit buff: +20
manager.updateStat(playerId, 'spirit', 50);
console.log(manager.getStat(playerId, 'health_regen')); // 25
console.log(manager.getStat(playerId, 'mana_regen'));   // 40
```

## Validation Rules

### Stat Key Validation

- Must match regex: `/^[a-z0-9_]+$/` (lowercase alphanumeric + underscore)
- Examples:
  - ✅ `health`
  - ✅ `max_health`
  - ✅ `spell_power_123`
  - ❌ `Health` (uppercase)
  - ❌ `max-health` (hyphen)
  - ❌ `spell power` (space)

### Stat Value Validation

- Must be a number
- Respects `min`/`max` from StatDefinition (if defined)
- Examples:
  - ✅ `100` (valid number)
  - ✅ `0` (valid number)
  - ❌ `"100"` (string)
  - ❌ `null` (null)

### Entity Validation

- Entity must exist in EntityManager
- Throws error if entity not found

## Troubleshooting

### Stat not updating after modifier change?

**Problem:** Final value doesn't change after addModifier().

**Solution:** Check if cache was invalidated. StatManager automatically invalidates cache after addModifier(). If issue persists, manually recalculate:

```typescript
manager.recalculateAllStats(entityId);
```

---

### Modifier calculation wrong order?

**Problem:** Percentage modifier applied before flat modifier.

**Solution:** Use `priority` to control order. Lower priority = applied first:

```typescript
// Priority 5: Flat modifier first
manager.addModifier(entityId, 'attack', {
    id: 'buff-flat',
    source: 'item',
    type: 'flat',
    value: 10,
    priority: 5
});

// Priority 10: Percentage modifier after flat
manager.addModifier(entityId, 'attack', {
    id: 'buff-percentage',
    source: 'buff',
    type: 'percentage',
    value: 20,
    priority: 10
});

// Result: (base + 10) * 1.2
```

---

### Cache size growing too large?

**Problem:** Cache exceeds 500 entries.

**Solution:** StatManager uses LRU cache (max 500). Oldest entries automatically evicted. If needed, manually clear cache:

```typescript
manager.clearCache();
```

---

### Stats persist after entity deletion?

**Problem:** Stats still exist after entity deleted.

**Solution:** StatManager doesn't automatically delete stats when entity deleted. Manually clear:

```typescript
manager.clearStats(entityId);
```

Or subscribe to `entity:deleted` event and clear stats:

```typescript
EventBus.getInstance().subscribe('entity:deleted', (event) => {
    StatManager.getInstance().clearStats(event.entityId);
});
```

---

### Modifier not removed?

**Problem:** removeModifier() doesn't work.

**Solution:** Verify modifier ID is correct:

```typescript
const modifiers = manager.getModifiers(entityId, statKey);
console.log(modifiers.map(m => m.id)); // Check IDs

manager.removeModifier(entityId, statKey, 'correct-id');
```

Or remove by source:

```typescript
manager.removeModifiersBySource(entityId, 'item-sword-123');
```

## Performance

### Memory Usage

- **Stat Storage:** O(E * S) where E = entities, S = stats per entity
- **Cache:** Max 500 entries (LRU eviction)
- **Modifiers:** Stored per stat (no limit)

### CPU Performance

- **setStat():** O(1)
- **getStat():** O(1) (cached) or O(M) (recalculate) where M = modifiers
- **addModifier():** O(M) (recalculation)
- **removeModifier():** O(M) (recalculation)
- **recalculateAllStats():** O(S * M) where S = stats, M = modifiers per stat

### Optimization Tips

1. **Batch Operations:** Use `setStats()` instead of multiple `setStat()` calls
2. **Modifier Priority:** Keep priority range small (0-100) for faster sorting
3. **Cache Hits:** Avoid unnecessary recalculations (don't call recalculateAllStats() every frame)
4. **Source Cleanup:** Use `removeModifiersBySource()` instead of individual removeModifier() calls

## Testing

### Unit Tests

Location: `tests/unit/StatManager.test.ts`

Total: 32 tests

**Test Coverage:**
- Singleton Pattern (1)
- Stat Definitions (3)
- Stat CRUD (8)
- Batch Operations (3)
- EventBus Integration (3)
- Validation (4)
- Modifiers (6)
- Cache (3)
- Debugging (1)

**Run Tests:**
```bash
npm test -- StatManager.test.ts
```

### Browser Test

Location: `src/core/dev/tests.ts` → `testStatManagerCore`

**SystemTestPanel Button:**
- Button: "270: Stat Manager Core"
- Tests: Singleton, Definitions, Reset, Cache, Types, API Methods, Documentation

**Run Browser Test:**
1. Open http://localhost:3000
2. Click "SystemTestPanel" button
3. Click "270: Stat Manager Core" button
4. Check console for test results

## Future Enhancements

### Phase 1.3 (Task 285-299): Stat Dependencies
- **Derived Stats:** Auto-calculate stats based on other stats (e.g. `attack = strength * 2`)
- **Stat Relationships:** Define dependencies (e.g. `max_health` affects `health`)

### Phase 2.x: Advanced Features
- **Stat Persistence:** Save stats to Appwrite (opt-in)
- **Stat History:** Track stat changes over time
- **Stat Formulas:** Complex calculations with formula strings

## UI Components

GameForge Studio provides a complete set of React components for visualizing and interacting with stats. All components are located in `src/components/stats/` and follow a dark theme design with accessibility features.

### StatBar Component

A horizontal progress bar for visualizing resource stats (health, mana, stamina).

**Import:**
```typescript
import { StatBar } from '../components/stats';
```

**Props:**
```typescript
interface StatBarProps {
    entityId: string;       // Entity ID
    statKey: string;        // Stat key (e.g., "health")
    maxStatKey?: string;    // Max stat key (e.g., "max_health")
    showLabel?: boolean;    // Show stat name label
    showValue?: boolean;    // Show current/max values
    color?: string;         // Custom color (overrides auto color)
    height?: number;        // Bar height in pixels
    animate?: boolean;      // Enable pulse animation on change
}
```

**Features:**
- ✅ Color-coded by percentage: green (>66%), orange (33-66%), red (<33%)
- ✅ Animated transitions with pulse effect
- ✅ EventBus subscription for live updates
- ✅ ARIA progressbar role for accessibility
- ✅ Customizable height and colors

**Usage:**
```typescript
// Simple health bar
<StatBar 
    entityId="player-123" 
    statKey="health" 
/>

// Full-featured health bar
<StatBar 
    entityId="player-123"
    statKey="health"
    maxStatKey="max_health"
    showLabel={true}
    showValue={true}
    animate={true}
    height={20}
/>

// Custom color mana bar
<StatBar 
    entityId="player-123"
    statKey="mana"
    color="#2196f3"
    height={12}
/>
```

**CSS Classes:**
- `.stat-bar-container`: Outer wrapper
- `.stat-bar-label`: Stat name label
- `.stat-bar`: Progress bar wrapper
- `.stat-bar-fill`: Colored fill
- `.stat-bar-value`: Current/max value text

---

### StatLabel Component

A simple text display for stat name and value.

**Import:**
```typescript
import { StatLabel } from '../components/stats';
```

**Props:**
```typescript
interface StatLabelProps {
    entityId: string;                   // Entity ID
    statKey: string;                    // Stat key
    showIcon?: boolean;                 // Show stat icon (from definition)
    format?: (value: number) => string; // Custom format function
    onClick?: () => void;               // Click handler
}
```

**Features:**
- ✅ Display stat name + value
- ✅ Optional icon display
- ✅ Custom format function
- ✅ Click handler support
- ✅ Keyboard accessibility (Enter/Space)
- ✅ EventBus subscription for live updates

**Usage:**
```typescript
// Simple stat label
<StatLabel 
    entityId="player-123"
    statKey="strength"
/>

// With icon and custom format
<StatLabel 
    entityId="player-123"
    statKey="health"
    showIcon={true}
    format={(value) => `${value} HP`}
/>

// Clickable label
<StatLabel 
    entityId="player-123"
    statKey="damage"
    onClick={() => console.log('Clicked!')}
/>
```

**CSS Classes:**
- `.stat-label`: Wrapper
- `.stat-label-icon`: Icon emoji/image
- `.stat-label-name`: Stat display name
- `.stat-label-value`: Stat value

---

### StatTooltip Component

A hover tooltip showing detailed stat information (base value, modifiers, calculation steps).

**Import:**
```typescript
import { StatTooltip } from '../components/stats';
```

**Props:**
```typescript
interface StatTooltipProps {
    entityId: string;            // Entity ID
    statKey: string;             // Stat key
    children: React.ReactNode;   // Wrapped component
}
```

**Features:**
- ✅ Displays base value and final value
- ✅ Lists all active modifiers with type badges
- ✅ Shows calculation steps
- ✅ Auto-positioning with fade-in animation
- ✅ Dark theme with border
- ✅ ARIA tooltip role

**Usage:**
```typescript
// Wrap a StatLabel
<StatTooltip entityId="player-123" statKey="health">
    <StatLabel entityId="player-123" statKey="health" />
</StatTooltip>

// Wrap any element
<StatTooltip entityId="player-123" statKey="strength">
    <div>Hover me for details</div>
</StatTooltip>

// Composite component
<StatTooltip entityId="player-123" statKey="attack">
    <div style={{ display: 'flex', gap: '10px' }}>
        <StatLabel entityId="player-123" statKey="attack" />
        <StatBar 
            entityId="player-123" 
            statKey="attack" 
            showLabel={false}
        />
    </div>
</StatTooltip>
```

**Tooltip Content:**
```
Health
──────────────
Base: 100
Final: 165

Modifiers:
[FLAT] +15 (spell-heal)
[PERCENTAGE] +20% (buff-vitality)
[MULTIPLICATIVE] ×1.2 (potion-giant)

Calculation:
100 + 15 = 115
115 × 1.2 = 138
138 × 1.2 = 165.6 → 165
```

**CSS Classes:**
- `.stat-tooltip`: Tooltip container
- `.stat-tooltip-title`: Stat name
- `.stat-tooltip-values`: Base/Final values
- `.stat-tooltip-modifiers`: Modifiers list
- `.stat-tooltip-modifier`: Single modifier
- `.modifier-badge`: Type badge (flat/percentage/multiplicative)
- `.stat-tooltip-calculation`: Calculation steps

---

### StatInspector Component

A complete stat panel displaying all stats of an entity with optional edit mode.

**Import:**
```typescript
import { StatInspector } from '../components/stats';
```

**Props:**
```typescript
interface StatInspectorProps {
    entityId: string;                                // Entity ID
    editable?: boolean;                              // Enable edit mode
    filter?: (statKey: string, stat: Stat) => boolean; // Filter function
}
```

**Features:**
- ✅ Lists all stats for an entity
- ✅ Editable mode with input fields
- ✅ Read-only mode (display only)
- ✅ Filter function for category filtering
- ✅ Derived stat badges
- ✅ Sorted alphabetically
- ✅ Integrates StatBar + StatLabel + StatTooltip
- ✅ EventBus subscription for live updates

**Usage:**
```typescript
// Simple read-only inspector
<StatInspector entityId="player-123" />

// Editable inspector (admin mode)
<StatInspector 
    entityId="player-123"
    editable={true}
/>

// Filtered inspector (only resource stats)
<StatInspector 
    entityId="player-123"
    filter={(key, stat) => stat.category === 'resource'}
/>

// Custom filter (only stats > 50)
<StatInspector 
    entityId="player-123"
    filter={(key, stat) => stat.finalValue > 50}
/>
```

**Layout:**
```
┌─────────────────────────────────────┐
│ Health           ❤️          165    │
│ ██████████████████░░░░░░░░░░        │ (hover for tooltip)
│                                     │
│ Mana             💙          80     │
│ █████████████████████░░░░░░░        │
│                                     │
│ Strength         💪          15     │
│ ████████████████████████████████    │
│                                     │
│ Attack Power (Derived) ⚔️    37     │
│ ████████████████████████████████    │
└─────────────────────────────────────┘
```

**CSS Classes:**
- `.stat-inspector`: Container
- `.stat-inspector-title`: Panel title
- `.stat-items`: Stats list
- `.stat-item`: Single stat row
- `.stat-item-header`: Stat name + value
- `.stat-item-bar`: Stat bar
- `.stat-input`: Editable input field
- `.derived-badge`: Derived stat indicator

---

### Stats.css

Unified CSS file for all stat components (430 lines).

**Location:** `src/components/stats/Stats.css`

**Features:**
- ✅ Dark theme (#1e1e1e background, #e0e0e0 text)
- ✅ Animations (pulse, tooltipFadeIn)
- ✅ Responsive design (breakpoints at 600px)
- ✅ Accessibility (focus indicators, ARIA support)
- ✅ Color-coded modifiers:
  - **Flat:** Blue (#2196f3)
  - **Percentage:** Orange (#ff9800)
  - **Multiplicative:** Purple (#9c27b0)

**Import:**
```typescript
import '../components/stats/Stats.css';
```

**Color Coding:**
```css
/* Progress bar colors */
.stat-bar-fill {
    background: linear-gradient(90deg, #f44336, #ff9800, #4caf50);
}

/* Modifier type colors */
.modifier-badge.flat { background-color: #2196f3; }
.modifier-badge.percentage { background-color: #ff9800; }
.modifier-badge.multiplicative { background-color: #9c27b0; }
```

---

### Browser Testing

A comprehensive manual test page is available in `src/components/stats/StatComponentsTest.tsx`.

**Access:**
1. Open http://localhost:3000
2. Click "SystemTestPanel" button
3. Select "Stat Components" tab

**Test Scenarios:**
1. **StatBar with Damage/Heal buttons** - Test bar updates and color changes
2. **StatLabel with Boost button** - Test label updates
3. **StatTooltip hover** - Test tooltip visibility and content
4. **Derived stats auto-calculation** - Test formula recalculation
5. **StatInspector comparison** - Test read-only vs editable mode
6. **Filtered inspector** - Test category filtering

**Test Entity Setup:**
- **Base Stats:** health (80/100), mana (50/100), stamina (70/100), strength (15), intelligence (20), dexterity (18)
- **Modifiers:** armor-bonus (+20 flat health), warrior-buff (×1.5 percentage strength), wizard-talent (+10 flat intelligence)
- **Derived Stats:** attack_power (strength × 2.5), spell_power (intelligence × 3), crit_chance (min(dexterity/100, 0.5))

**Interactive Buttons:**
- **Damage (-20 HP)** - Test health bar red color
- **Heal (+30 HP)** - Test health bar green color
- **Boost (+5 STR)** - Test derived stat recalculation
- **Test Edit (Set Health to 50)** - Test editable inspector

---

### Integration Example

**Complete RPG Character Panel:**
```typescript
import React from 'react';
import { StatBar, StatLabel, StatTooltip, StatInspector } from '../components/stats';
import '../components/stats/Stats.css';

const CharacterPanel: React.FC<{ entityId: string }> = ({ entityId }) => {
    return (
        <div className="character-panel">
            {/* Resource Bars (Top) */}
            <div className="resource-bars">
                <StatTooltip entityId={entityId} statKey="health">
                    <StatBar 
                        entityId={entityId}
                        statKey="health"
                        maxStatKey="max_health"
                        showLabel={true}
                        showValue={true}
                        animate={true}
                    />
                </StatTooltip>

                <StatTooltip entityId={entityId} statKey="mana">
                    <StatBar 
                        entityId={entityId}
                        statKey="mana"
                        maxStatKey="max_mana"
                        showLabel={true}
                        showValue={true}
                        color="#2196f3"
                    />
                </StatTooltip>
            </div>

            {/* Primary Stats (Middle) */}
            <div className="primary-stats">
                <StatTooltip entityId={entityId} statKey="strength">
                    <StatLabel 
                        entityId={entityId}
                        statKey="strength"
                        showIcon={true}
                    />
                </StatTooltip>

                <StatTooltip entityId={entityId} statKey="dexterity">
                    <StatLabel 
                        entityId={entityId}
                        statKey="dexterity"
                        showIcon={true}
                    />
                </StatTooltip>

                <StatTooltip entityId={entityId} statKey="intelligence">
                    <StatLabel 
                        entityId={entityId}
                        statKey="intelligence"
                        showIcon={true}
                    />
                </StatTooltip>
            </div>

            {/* Full Stat Inspector (Bottom) */}
            <StatInspector 
                entityId={entityId}
                filter={(key, stat) => stat.category !== 'hidden'}
            />
        </div>
    );
};

export default CharacterPanel;
```

---

### Accessibility Features

All components follow WCAG 2.1 AA accessibility standards:

**Keyboard Navigation:**
- ✅ Tab navigation between interactive elements
- ✅ Enter/Space to activate clickable elements
- ✅ Focus indicators (2px solid #4caf50)

**Screen Readers:**
- ✅ ARIA progressbar role for StatBar
- ✅ ARIA tooltip role for StatTooltip
- ✅ aria-label for stat names
- ✅ aria-valuenow, aria-valuemin, aria-valuemax for progress bars

**Contrast Ratios:**
- ✅ Text: #e0e0e0 on #1e1e1e (11.6:1 - AAA)
- ✅ Focus indicators: #4caf50 (3.8:1 - AA)
- ✅ Modifier badges: Blue/Orange/Purple on dark background (> 4.5:1 - AA)

**Touch Targets:**
- ✅ Minimum 44×44px for interactive elements
- ✅ Adequate spacing between clickable items

---

### Testing

**Unit Tests:**
- **Integration Tests:** `tests/components/StatComponents.integration.test.tsx` (12 tests)
  - StatBar + StatLabel composition
  - StatTooltip wrapping behavior
  - StatInspector sub-component integration
  - Multiple StatBars rendering
  - EventBus cascading updates
  - Edit mode propagation
  - Filter function behavior
  - Performance (50 entities × 10 stats)
  - Memory leak prevention
  - Concurrent updates
  - Race condition handling
  - Component composition

- **Accessibility Tests:** `tests/components/StatComponents.accessibility.test.tsx` (10 tests)
  - Keyboard navigation (Tab, Enter, Space)
  - Screen reader labels (aria-label, aria-describedby)
  - Focus indicators
  - ARIA attributes (role, aria-valuenow, aria-valuemin, aria-valuemax)
  - Color contrast (WCAG AA compliance)
  - Touch targets (minimum 44×44px)
  - StatTooltip accessibility
  - StatInspector keyboard navigation
  - axe accessibility audit
  - Semantic HTML structure

**Run Tests:**
```bash
npm test -- StatComponents
```

**Manual Browser Tests:**
1. Open SystemTestPanel
2. Click "Stat Components" tab
3. Test all 6 scenarios
4. Verify animations, colors, hover states, editing

---

### Styling Customization

**Override CSS Variables:**
```css
.stat-bar-container {
    --stat-bar-bg: #2a2a2a;
    --stat-bar-fill: linear-gradient(90deg, #f44336, #4caf50);
    --stat-bar-height: 16px;
}

.stat-tooltip {
    --tooltip-bg: #1e1e1e;
    --tooltip-text: #e0e0e0;
    --tooltip-border: #555;
}
```

**Custom Theme:**
```typescript
<StatBar 
    entityId="player-123"
    statKey="health"
    color="linear-gradient(90deg, #ff6b6b, #4ecdc4)"
    height={24}
/>
```

## Related Systems

- **EntityManager** (Task 250): Validates entities for stat operations
- **TemplateManager** (Task 253): Templates define default stats via `statSchema`
- **EventBus**: Publishes stat change events (`stat:changed`, `stat:recalculated`)

## Changelog

### v1.0.0 (Task 270)
- Initial implementation
- Stat Definitions Registry
- In-memory storage (Map<entityId, Map<statKey, Stat>>)
- Modifier system (flat/percentage/multiplicative)
- LRU Cache (500 entries)
- EventBus integration
- 32 Jest unit tests
- Browser test in SystemTestPanel

---

**Last Updated:** 2025-01-09
**Author:** GameForge Studio Development Team
**Status:** Completed (Task 270)
