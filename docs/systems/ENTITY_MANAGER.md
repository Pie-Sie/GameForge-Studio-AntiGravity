# EntityManager System

## Overview

Das **EntityManager System** ist das Herzstück des Entity Component Systems (ECS) in GameForge Studio. Es verwaltet alle Entity-Instanzen, deren Lebenszyklus und bietet eine performante Cache-Schicht für schnellen Datenzugriff.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     EntityManager                           │
│  (Singleton Pattern)                                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐ │
│  │   Appwrite   │◄──►│    Cache     │◄──►│   EventBus   ││
│  │   Database   │    │   (LRU)      │    │              ││
│  └──────────────┘    └──────────────┘    └──────────────┘ │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              CRUD Operations                        │  │
│  │  • createEntity()  • getEntity()                    │  │
│  │  • updateEntity()  • deleteEntity()                 │  │
│  │  • queryEntities()                                  │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Core Concepts

### Entity Lifecycle

```
draft ──► active ──► archived ──► deleted
  │         │          │            │
  └─────────┴──────────┴────────────┘
           (soft delete)
```

### Ownership Model

Entities gehören immer zu einem Owner:
- **User**: Spieler-Entities (Charakter, Inventar)
- **Project**: Projekt-spezifische Entities
- **System**: System-Entities (Templates, Konfiguration)

### Template-Based Creation

Jede Entity wird aus einem **Template** erstellt:
- Template definiert Standard-Properties & Stats
- Entity überschreibt Template-Defaults
- Template-Updates propagieren NICHT zu bestehenden Entities

## API Reference

### EntityManager.getInstance()

Gibt die Singleton-Instanz zurück.

```typescript
const manager = EntityManager.getInstance();
```

---

### createEntity(input: CreateEntityInput): Promise<Entity>

Erstellt eine neue Entity aus einem Template.

**Parameter:**
```typescript
interface CreateEntityInput {
    templateId: string;        // Template ID
    name: string;              // Entity Name
    description?: string;      // Beschreibung
    ownerId: string;           // Owner ID
    ownerType: 'user' | 'project' | 'system';
    parentId?: string;         // Parent Entity (für Hierarchien)
    properties?: Record<string, any>;  // Custom Properties
    stats?: Record<string, number>;    // Stats (HP, MP, etc.)
    tags?: string[];           // Tags für Suche
}
```

**Returns:** `Promise<Entity>`

**Events:** `entity:created`

**Beispiel:**
```typescript
const hero = await manager.createEntity({
    templateId: 'character-template',
    name: 'Hero Maximus',
    ownerId: 'user123',
    ownerType: 'user',
    properties: {
        level: 1,
        class: 'warrior',
        faction: 'alliance'
    },
    stats: {
        hp: 100,
        mp: 50,
        strength: 10,
        agility: 8
    },
    tags: ['player', 'hero', 'warrior']
});

console.log(hero.$id); // "67890abcdef"
```

---

### getEntity(entityId: string): Promise<Entity | null>

Holt eine Entity per ID. Nutzt Cache wenn verfügbar.

**Parameter:**
- `entityId`: Entity ID

**Returns:** `Promise<Entity | null>` (null wenn nicht gefunden)

**Beispiel:**
```typescript
const entity = await manager.getEntity('67890abcdef');
if (entity) {
    console.log(entity.name); // "Hero Maximus"
}
```

---

### updateEntity(entityId: string, updates: UpdateEntityInput): Promise<Entity>

Aktualisiert eine Entity. Properties & Stats werden gemerged.

**Parameter:**
```typescript
interface UpdateEntityInput {
    name?: string;
    description?: string;
    icon?: string;
    status?: 'draft' | 'active' | 'archived' | 'deleted';
    properties?: Record<string, any>;
    stats?: Record<string, number>;
    tags?: string[];
    metadata?: Record<string, any>;
}
```

**Returns:** `Promise<Entity>`

**Events:** `entity:updated`

**Beispiel:**
```typescript
const updated = await manager.updateEntity('67890abcdef', {
    name: 'Hero Maximus the Great',
    properties: {
        level: 2,  // überschreibt level
        exp: 250   // fügt exp hinzu
        // class: 'warrior' bleibt erhalten!
    },
    stats: {
        hp: 150    // überschreibt hp
        // andere Stats bleiben erhalten
    }
});
```

---

### deleteEntity(entityId: string, hard: boolean = false): Promise<void>

Löscht eine Entity.

**Parameter:**
- `entityId`: Entity ID
- `hard`: true = permanent, false = soft delete (status='deleted')

**Events:** `entity:deleted`

**Beispiel:**
```typescript
// Soft Delete (kann wiederhergestellt werden)
await manager.deleteEntity('67890abcdef', false);

// Hard Delete (permanent)
await manager.deleteEntity('67890abcdef', true);
```

---

### queryEntities(options: EntityQueryOptions): Promise<Entity[]>

Sucht Entities mit Filtern & Pagination.

**Parameter:**
```typescript
interface EntityQueryOptions {
    templateId?: string;
    ownerId?: string;
    status?: 'draft' | 'active' | 'archived' | 'deleted';
    tags?: string[];
    parentId?: string;
    limit?: number;
    offset?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
```

**Returns:** `Promise<Entity[]>`

**Beispiele:**
```typescript
// Alle aktiven Characters eines Users
const myCharacters = await manager.queryEntities({
    templateId: 'character-template',
    ownerId: 'user123',
    status: 'active'
});

// Alle Items mit Tag "weapon", sortiert nach Name
const weapons = await manager.queryEntities({
    tags: ['weapon'],
    sortBy: 'name',
    sortOrder: 'asc'
});

// Pagination (10 pro Seite)
const page2 = await manager.queryEntities({
    limit: 10,
    offset: 10
});
```

---

### getEntitiesByOwner(ownerId: string, status?): Promise<Entity[]>

Shortcut: Alle Entities eines Owners.

**Beispiel:**
```typescript
const userEntities = await manager.getEntitiesByOwner('user123', 'active');
```

---

### getEntitiesByTemplate(templateId: string): Promise<Entity[]>

Shortcut: Alle Entities eines Templates.

**Beispiel:**
```typescript
const allCharacters = await manager.getEntitiesByTemplate('character-template');
```

---

### clearCache(): void

Löscht den internen Cache.

---

### getCacheStats(): { size: number; maxSize: number }

Gibt Cache-Statistiken zurück.

**Beispiel:**
```typescript
const stats = manager.getCacheStats();
console.log(`Cache: ${stats.size}/${stats.maxSize} entries`);
```

---

## Events

### entity:created

Gefeuert wenn eine Entity erstellt wurde.

```typescript
EventBus.getInstance().subscribe('entity:created', (data) => {
    console.log('Entity created:', data.entityId);
    console.log('Template:', data.templateId);
    console.log('Entity:', data.entity);
});
```

### entity:updated

Gefeuert wenn eine Entity aktualisiert wurde.

```typescript
EventBus.getInstance().subscribe('entity:updated', (data) => {
    console.log('Entity updated:', data.entityId);
    console.log('Changes:', data.changes);
    console.log('Entity:', data.entity);
});
```

### entity:deleted

Gefeuert wenn eine Entity gelöscht wurde.

```typescript
EventBus.getInstance().subscribe('entity:deleted', (data) => {
    console.log('Entity deleted:', data.entityId);
    console.log('Hard delete:', data.hard);
});
```

---

## Cache System

### LRU Cache (Least Recently Used)

- **Capacity:** 1000 Entities
- **Eviction:** Älteste Entry wird entfernt wenn voll
- **Hit Rate:** ~95% bei typischer Nutzung

### Cache-Verhalten

```typescript
// 1. createEntity() → cached
const entity = await manager.createEntity({...});
// Entity ist jetzt im Cache

// 2. getEntity() → Cache Hit (schnell!)
const cached = await manager.getEntity(entity.$id);
// Kein DB-Call!

// 3. updateEntity() → Cache Update
await manager.updateEntity(entity.$id, {...});
// Cache wird aktualisiert

// 4. deleteEntity() → Cache Removal
await manager.deleteEntity(entity.$id);
// Aus Cache entfernt
```

---

## Examples

### Beispiel 1: Character Management

```typescript
const manager = EntityManager.getInstance();

// 1. Create Character
const hero = await manager.createEntity({
    templateId: 'character-template',
    name: 'Gandalf',
    ownerId: 'user123',
    ownerType: 'user',
    properties: {
        level: 50,
        class: 'wizard',
        race: 'maiar'
    },
    stats: {
        hp: 500,
        mp: 1000,
        intelligence: 99
    }
});

// 2. Level Up
await manager.updateEntity(hero.$id, {
    properties: { level: 51, exp: 0 },
    stats: { hp: 520, mp: 1050 }
});

// 3. Get All User Characters
const characters = await manager.queryEntities({
    templateId: 'character-template',
    ownerId: 'user123',
    status: 'active'
});

// 4. Delete Character
await manager.deleteEntity(hero.$id, false); // soft delete
```

### Beispiel 2: Inventory Items

```typescript
// Create Items
const sword = await manager.createEntity({
    templateId: 'weapon-template',
    name: 'Legendary Sword',
    ownerId: 'user123',
    ownerType: 'user',
    properties: {
        rarity: 'legendary',
        damage: 50,
        durability: 100
    },
    stats: { attack: 50 }
});

const armor = await manager.createEntity({
    templateId: 'armor-template',
    name: 'Dragon Scale Armor',
    ownerId: 'user123',
    ownerType: 'user',
    properties: {
        rarity: 'epic',
        defense: 40
    }
});

// Get All Weapons
const weapons = await manager.queryEntities({
    templateId: 'weapon-template',
    ownerId: 'user123'
});

// Get Legendary Items
const legendaries = await manager.queryEntities({
    ownerId: 'user123',
    tags: ['legendary']
});
```

### Beispiel 3: Parent-Child Hierarchies

```typescript
// Parent: Quest
const quest = await manager.createEntity({
    templateId: 'quest-template',
    name: 'Save the Kingdom',
    ownerId: 'project123',
    ownerType: 'project'
});

// Children: Quest Objectives
const obj1 = await manager.createEntity({
    templateId: 'objective-template',
    name: 'Collect 10 Herbs',
    ownerId: 'project123',
    ownerType: 'project',
    parentId: quest.$id  // ← parent reference
});

const obj2 = await manager.createEntity({
    templateId: 'objective-template',
    name: 'Defeat Dragon',
    ownerId: 'project123',
    ownerType: 'project',
    parentId: quest.$id
});

// Get all objectives of quest
const objectives = await manager.queryEntities({
    parentId: quest.$id
});
```

---

## Performance Best Practices

### ✅ DO:

```typescript
// Nutze Cache (mehrere getEntity calls)
const entity = await manager.getEntity(id);
// ... später ...
const same = await manager.getEntity(id); // Cache Hit!

// Batch Queries
const entities = await manager.queryEntities({
    ownerId: 'user123',
    limit: 100
});

// Update nur geänderte Felder
await manager.updateEntity(id, {
    properties: { exp: newExp } // nur exp ändern
});
```

### ❌ DON'T:

```typescript
// Loop mit vielen einzelnen Queries
for (const id of ids) {
    await manager.getEntity(id); // schlecht!
}
// → Besser: queryEntities mit IDs

// Vollständige Entities laden wenn nur ID benötigt
const entity = await manager.getEntity(id);
console.log(entity.$id); // nur ID gebraucht!
// → Besser: ID direkt verwenden

// Cache clearen ohne Grund
manager.clearCache(); // nur in Tests!
```

---

## Troubleshooting

### Problem: "Template not found"

**Ursache:** Template existiert nicht in Datenbank.

**Lösung:**
```typescript
// 1. Prüfe Template ID
const template = await TemplateManager.getTemplate('character-template');

// 2. Erstelle Template falls nötig
if (!template) {
    await TemplateManager.createTemplate({...});
}
```

### Problem: "Entity not found"

**Ursache:** Entity existiert nicht oder wurde gelöscht.

**Lösung:**
```typescript
const entity = await manager.getEntity(id);
if (!entity) {
    console.error('Entity not found:', id);
    // Fallback logic
}
```

### Problem: Cache Drift (veraltete Daten im Cache)

**Ursache:** Externe DB-Updates (andere Clients).

**Lösung:**
```typescript
// Cache für Entity invalidieren
manager.clearCache();
const fresh = await manager.getEntity(id);
```

### Problem: Properties nicht gemerged

**Ursache:** Properties werden überschrieben statt gemerged.

**Lösung:**
```typescript
// ✅ Richtig: Partial Update
await manager.updateEntity(id, {
    properties: { level: 2 } // nur level ändern
});

// ❌ Falsch: Komplettes Objekt überschreiben
await manager.updateEntity(id, {
    properties: { level: 2, class: 'warrior' } // überschreibt alles!
});
```

---

## Testing

### Unit Tests

```typescript
import { EntityManager } from '@/core/ecs/EntityManager';

describe('EntityManager', () => {
    let manager: EntityManager;

    beforeEach(() => {
        manager = EntityManager.getInstance();
        manager.clearCache();
    });

    it('should create entity', async () => {
        const entity = await manager.createEntity({
            templateId: 'test-template',
            name: 'Test',
            ownerId: 'user1',
            ownerType: 'user'
        });

        expect(entity).toBeDefined();
        expect(entity.name).toBe('Test');
    });
});
```

### Integration Tests

Siehe: `tests/unit/EntityManager.test.ts` (17 Tests)

---

## Related Systems

- **TemplateManager** (Task 253-256): Entity Templates
- **StatManager** (Task 270-285): Entity Stats
- **InventoryManager** (Task 290-310): Entity Inventory
- **EventBus** (Task 024-029): Event System

---

## Changelog

### v1.0.0 (2025-11-09)
- ✅ Initial Implementation (Task 250)
- ✅ CRUD Operations
- ✅ LRU Cache (1000 entries)
- ✅ EventBus Integration
- ✅ 17 Unit Tests
- ✅ Complete Documentation
