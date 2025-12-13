# Entity Relations System (Task 255)

## Overview

The **Entity Relations System** manages parent-child hierarchies and many-to-many (M:N) references between entities in GameForge Studio. It provides bidirectional relation tracking, cascade delete strategies, circular dependency prevention, and hierarchy traversal capabilities.

**Created:** 2025
**Version:** 1.0.0
**Status:** ✅ Complete (21/21 Jest tests passed)

---

## Architecture

### Singleton Pattern
- **RelationManager**: Centralized singleton managing all entity relations
- **EntityManager Integration**: Works with EntityManager for entity updates/deletions
- **EventBus Integration**: Publishes relation:* events for relation changes

### Parent-Child Relations (1:N)
- **Bidirectional Updates**: child.parentId ↔ parent.children[]
- **Circular Dependency Prevention**: Prevents cycles in hierarchy
- **Cascade Delete Strategies**: cascade, restrict, set-null

### References (M:N)
- **Metadata-Based**: Stored in entity.metadata.references
- **Bidirectional Tracking**: Both entities maintain reference lists
- **EventBus Notifications**: relation:reference-added/removed events

---

## API Reference

### Core Methods

#### `getInstance(): RelationManager`
Get singleton instance.

```typescript
const relationManager = RelationManager.getInstance();
```

#### `setParent(childId: string, parentId: string, cascadeDelete?: CascadeDeleteRule): Promise<void>`
Set parent-child relation (bidirectional).

**Parameters:**
- `childId`: Child entity ID
- `parentId`: Parent entity ID
- `cascadeDelete`: 'cascade' | 'restrict' | 'set-null' (default: 'set-null')

**Throws:**
- Error if child/parent not found
- Error if would create circular dependency

**Events:**
- `relation:parent-set`: { childId, parentId, cascadeDelete }

```typescript
// Character → Inventory (cascade delete)
await relationManager.setParent('inventory-1', 'character-1', 'cascade');

// Item → Container (restrict delete)
await relationManager.setParent('item-1', 'container-1', 'restrict');

// Entity → Parent (orphan on delete)
await relationManager.setParent('child-1', 'parent-1', 'set-null');
```

#### `removeParent(childId: string): Promise<void>`
Remove parent relation.

**Events:**
- `relation:parent-removed`: { childId }

```typescript
await relationManager.removeParent('child-1');
```

#### `getChildren(parentId: string, recursive?: boolean): Promise<Entity[]>`
Get direct children or all descendants.

**Parameters:**
- `parentId`: Parent entity ID
- `recursive`: If true, get all descendants recursively

```typescript
// Direct children
const directChildren = await relationManager.getChildren('parent-1');

// All descendants (recursive)
const allDescendants = await relationManager.getChildren('parent-1', true);
```

#### `getParent(childId: string): Promise<Entity | null>`
Get parent entity.

```typescript
const parent = await relationManager.getParent('child-1');
```

---

### Cascade Delete

#### `deleteEntityWithCascade(entityId: string, cascadeDelete?: CascadeDeleteRule): Promise<CascadeDeleteResult>`
Delete entity with cascade strategy.

**Cascade Strategies:**
1. **'cascade'**: Delete entity and all children recursively
2. **'restrict'**: Prevent deletion if entity has children (throws error)
3. **'set-null'**: Delete entity, orphan children (set parentId = null)

**Returns:** `CascadeDeleteResult`
- `deleted`: Array of deleted entity IDs
- `orphaned`: Array of orphaned entity IDs (only for 'set-null')

**Events:**
- `relation:cascade-delete`: { entityId, cascadeDelete, result }

```typescript
// Delete character and all inventory/items
const result = await relationManager.deleteEntityWithCascade('character-1', 'cascade');
console.log('Deleted:', result.deleted); // ['character-1', 'inventory-1', 'item-1', 'item-2']

// Prevent delete if has children
try {
  await relationManager.deleteEntityWithCascade('container-1', 'restrict');
} catch (error) {
  console.error('Cannot delete: has children');
}

// Delete parent, orphan children
const result = await relationManager.deleteEntityWithCascade('parent-1', 'set-null');
console.log('Orphaned:', result.orphaned); // ['child-1', 'child-2']
```

---

### References (M:N Relations)

#### `addReference(sourceId: string, targetId: string, referenceType?: string): Promise<void>`
Add M:N reference between entities (bidirectional).

**Parameters:**
- `sourceId`: Source entity ID
- `targetId`: Target entity ID
- `referenceType`: Optional reference type (default: 'reference')

**Events:**
- `relation:reference-added`: { sourceId, targetId, referenceType }

```typescript
// Quest references NPC (quest giver)
await relationManager.addReference('quest-1', 'npc-1', 'quest-giver');

// Item references Skill (required skill)
await relationManager.addReference('item-1', 'skill-1', 'required-skill');
```

#### `removeReference(sourceId: string, targetId: string): Promise<void>`
Remove M:N reference (bidirectional).

**Events:**
- `relation:reference-removed`: { sourceId, targetId }

```typescript
await relationManager.removeReference('quest-1', 'npc-1');
```

#### `getReferences(entityId: string, referenceType?: string): Promise<string[]>`
Get referenced entity IDs.

**Parameters:**
- `entityId`: Entity ID
- `referenceType`: Optional filter by reference type

```typescript
// Get all references
const allRefs = await relationManager.getReferences('quest-1');

// Get specific reference type
const questGivers = await relationManager.getReferences('quest-1', 'quest-giver');
```

---

### Hierarchy Traversal

#### `getAncestors(entityId: string): Promise<Entity[]>`
Get all ancestors (parent → grandparent → ...).

```typescript
const ancestors = await relationManager.getAncestors('item-1');
// ['container-1', 'inventory-1', 'character-1']
```

#### `getDepth(entityId: string): Promise<number>`
Get entity depth in hierarchy (0 = root).

```typescript
const depth = await relationManager.getDepth('item-1');
// 3 (character → inventory → container → item)
```

#### `getRoot(entityId: string): Promise<Entity | null>`
Get root entity of hierarchy.

```typescript
const root = await relationManager.getRoot('item-1');
// 'character-1'
```

---

## Usage Examples

### Example 1: Character Inventory Hierarchy

```typescript
import { RelationManager } from '@core/ecs/RelationManager';
import { EntityManager } from '@core/ecs/EntityManager';

const relationManager = RelationManager.getInstance();
const entityManager = EntityManager.getInstance();

// Create entities
const character = await entityManager.createEntity({
  name: 'Hero',
  type: 'character',
  tags: ['player']
});

const inventory = await entityManager.createEntity({
  name: 'Backpack',
  type: 'inventory',
  tags: ['container']
});

const item = await entityManager.createEntity({
  name: 'Health Potion',
  type: 'item',
  tags: ['consumable']
});

// Build hierarchy: Character → Inventory → Item
await relationManager.setParent(inventory.$id, character.$id, 'cascade');
await relationManager.setParent(item.$id, inventory.$id, 'cascade');

// Get all items in character's inventory (recursive)
const allItems = await relationManager.getChildren(character.$id, true);
console.log('Character inventory:', allItems);
// [{ $id: 'inventory-1', ... }, { $id: 'item-1', ... }]

// Delete character → cascade deletes inventory and items
const result = await relationManager.deleteEntityWithCascade(character.$id, 'cascade');
console.log('Deleted entities:', result.deleted);
// ['character-1', 'inventory-1', 'item-1']
```

### Example 2: Quest References

```typescript
// Create quest and NPCs
const quest = await entityManager.createEntity({
  name: 'Defeat the Dragon',
  type: 'quest',
  tags: ['main-quest']
});

const questGiver = await entityManager.createEntity({
  name: 'King Arthur',
  type: 'npc',
  tags: ['quest-giver']
});

const questTarget = await entityManager.createEntity({
  name: 'Dragon',
  type: 'enemy',
  tags: ['boss']
});

// Add M:N references
await relationManager.addReference(quest.$id, questGiver.$id, 'quest-giver');
await relationManager.addReference(quest.$id, questTarget.$id, 'target');

// Get quest giver
const givers = await relationManager.getReferences(quest.$id, 'quest-giver');
console.log('Quest giver:', givers); // ['npc-1']

// Get all quest references
const allRefs = await relationManager.getReferences(quest.$id);
console.log('All references:', allRefs); // ['npc-1', 'enemy-1']
```

### Example 3: Cascade Delete Strategies

```typescript
// Scenario: Building with rooms and furniture

const building = await entityManager.createEntity({
  name: 'Castle',
  type: 'building',
  tags: ['structure']
});

const room = await entityManager.createEntity({
  name: 'Throne Room',
  type: 'room',
  tags: ['interior']
});

const furniture = await entityManager.createEntity({
  name: 'Throne',
  type: 'furniture',
  tags: ['decoration']
});

// Room → Building (set-null: room can exist without building)
await relationManager.setParent(room.$id, building.$id, 'set-null');

// Furniture → Room (cascade: furniture destroyed with room)
await relationManager.setParent(furniture.$id, room.$id, 'cascade');

// Delete building → room becomes orphan (parentId = null)
const result1 = await relationManager.deleteEntityWithCascade(building.$id, 'set-null');
console.log('Orphaned:', result1.orphaned); // ['room-1']

// Verify room still exists
const orphanedRoom = await entityManager.getEntity(room.$id);
console.log('Room parent:', orphanedRoom.parentId); // null

// Delete room → furniture is cascade deleted
const result2 = await relationManager.deleteEntityWithCascade(room.$id, 'cascade');
console.log('Deleted:', result2.deleted); // ['room-1', 'furniture-1']
```

### Example 4: Circular Dependency Prevention

```typescript
const entityA = await entityManager.createEntity({ name: 'A', type: 'test' });
const entityB = await entityManager.createEntity({ name: 'B', type: 'test' });
const entityC = await entityManager.createEntity({ name: 'C', type: 'test' });

// Build chain: A → B → C
await relationManager.setParent(entityB.$id, entityA.$id);
await relationManager.setParent(entityC.$id, entityB.$id);

// Try to create cycle: C → A (would create A → B → C → A)
try {
  await relationManager.setParent(entityA.$id, entityC.$id);
} catch (error) {
  console.error('Prevented circular dependency:', error.message);
  // "Setting parent would create a circular dependency"
}
```

---

## Type Definitions

### Relation.types.ts

```typescript
export interface EntityRelation {
  childId: string;
  parentId: string;
  cascadeDelete: CascadeDeleteRule;
  createdAt: Date;
}

export type RelationType = 'parent-child' | 'reference';

export type CascadeDeleteRule = 'cascade' | 'restrict' | 'set-null';

export interface SetParentInput {
  childId: string;
  parentId: string;
  cascadeDelete?: CascadeDeleteRule;
}

export interface AddReferenceInput {
  sourceId: string;
  targetId: string;
  referenceType?: string;
}

export interface CascadeDeleteResult {
  deleted: string[];
  orphaned?: string[];
}
```

---

## EventBus Events

### relation:parent-set
Emitted when parent-child relation is set.

```typescript
eventBus.on('relation:parent-set', (data) => {
  console.log('Parent set:', data);
  // { childId: 'child-1', parentId: 'parent-1', cascadeDelete: 'cascade' }
});
```

### relation:parent-removed
Emitted when parent relation is removed.

```typescript
eventBus.on('relation:parent-removed', (data) => {
  console.log('Parent removed:', data);
  // { childId: 'child-1' }
});
```

### relation:cascade-delete
Emitted when entity is deleted with cascade strategy.

```typescript
eventBus.on('relation:cascade-delete', (data) => {
  console.log('Cascade delete:', data);
  // { entityId: 'parent-1', cascadeDelete: 'cascade', result: { deleted: ['parent-1', 'child-1'] } }
});
```

### relation:reference-added
Emitted when M:N reference is added.

```typescript
eventBus.on('relation:reference-added', (data) => {
  console.log('Reference added:', data);
  // { sourceId: 'quest-1', targetId: 'npc-1', referenceType: 'quest-giver' }
});
```

### relation:reference-removed
Emitted when M:N reference is removed.

```typescript
eventBus.on('relation:reference-removed', (data) => {
  console.log('Reference removed:', data);
  // { sourceId: 'quest-1', targetId: 'npc-1' }
});
```

---

## Testing

### Unit Tests (Jest)

**Location:** `tests/unit/RelationManager.test.ts`
**Status:** ✅ 21/21 tests passed (1.761s)

**Test Coverage:**
1. **Singleton Pattern (1 test)**
   - getInstance() returns same instance

2. **setParent Operations (4 tests)**
   - Bidirectional relation (child.parentId, parent.children)
   - Error handling (entity not found)
   - Circular dependency prevention
   - Remove old parent before setting new one

3. **removeParent Operations (2 tests)**
   - Remove parent relation
   - No-op if no parent

4. **getChildren Operations (3 tests)**
   - Get direct children
   - Get recursive descendants
   - Return empty array if no children

5. **getParent Operations (2 tests)**
   - Get parent entity
   - Return null if no parent

6. **Cascade Delete Strategies (3 tests)**
   - 'cascade': Delete all descendants
   - 'restrict': Prevent delete if has children
   - 'set-null': Orphan children

7. **M:N References (3 tests)**
   - Add reference (bidirectional)
   - Remove reference (bidirectional)
   - Get references (with type filter)

8. **Hierarchy Traversal (3 tests)**
   - getAncestors()
   - getDepth()
   - getRoot()

**Run Tests:**
```bash
npm test -- RelationManager.test.ts
```

### Browser Test

**Location:** `src/core/dev/tests.ts` → testRelationManagerCore
**Registry:** "255-entity-relations"

**Test Steps:**
1. Verify singleton pattern
2. Check parent-child methods (setParent, removeParent, getParent, getChildren)
3. Verify deleteEntityWithCascade method
4. Check reference methods (addReference, removeReference, getReferences)
5. Verify traversal methods (getAncestors, getDepth, getRoot)
6. Verify type definitions (Relation.types.ts)
7. Confirm Jest test results
8. Display implementation details

**Run Browser Test:**
1. Open http://localhost:3000
2. Open DevTools console
3. Click "System Test Panel" button
4. Select "255-entity-relations" from dropdown
5. Click "Run Test"

---

## Implementation Details

### File Structure
```
src/core/ecs/
├── RelationManager.ts (540 lines)
│   ├── getInstance()
│   ├── setParent()
│   ├── removeParent()
│   ├── getChildren()
│   ├── getParent()
│   ├── deleteEntityWithCascade()
│   ├── addReference()
│   ├── removeReference()
│   ├── getReferences()
│   ├── getAncestors()
│   ├── getDepth()
│   ├── getRoot()
│   └── wouldCreateCycle() (private)
└── types/
    ├── Relation.types.ts (112 lines)
    └── Entity.types.ts (updated with parentId, children)

tests/unit/
└── RelationManager.test.ts (550+ lines, 21 tests)

docs/systems/
└── ENTITY_RELATIONS_SYSTEM.md (this file)
```

### Key Features
- ✅ **Singleton Pattern**: Single instance via getInstance()
- ✅ **Parent-Child Relations**: Bidirectional updates
- ✅ **Circular Dependency Prevention**: wouldCreateCycle() checks
- ✅ **Cascade Delete Strategies**: cascade, restrict, set-null
- ✅ **M:N References**: Metadata-based bidirectional tracking
- ✅ **Hierarchy Traversal**: Ancestors, depth, root navigation
- ✅ **EventBus Integration**: relation:* events
- ✅ **EntityManager Integration**: Uses getEntity, updateEntity, deleteEntity
- ✅ **Comprehensive Testing**: 21 Jest tests + browser test

---

## Troubleshooting

### Error: "Entity with id 'xxx' not found"
**Cause:** Trying to set parent/reference with non-existent entity ID
**Solution:** Verify entity exists before setting relation

```typescript
const entity = await entityManager.getEntity(entityId);
if (!entity) {
  console.error('Entity not found');
}
```

### Error: "Setting parent would create a circular dependency"
**Cause:** Attempted parent-child relation would create cycle
**Solution:** Check hierarchy before setting parent

```typescript
// Check if would create cycle
const ancestors = await relationManager.getAncestors(childId);
if (ancestors.some(a => a.$id === parentId)) {
  console.error('Would create cycle');
}
```

### Error: "Cannot delete entity with children (cascade rule: restrict)"
**Cause:** Trying to delete entity with children using 'restrict' strategy
**Solution:** Delete children first or use different cascade strategy

```typescript
// Option 1: Delete children first
const children = await relationManager.getChildren(parentId);
for (const child of children) {
  await entityManager.deleteEntity(child.$id);
}
await entityManager.deleteEntity(parentId);

// Option 2: Use cascade delete
await relationManager.deleteEntityWithCascade(parentId, 'cascade');

// Option 3: Orphan children
await relationManager.deleteEntityWithCascade(parentId, 'set-null');
```

### Issue: References not bidirectional
**Cause:** Using EntityManager.updateEntity directly instead of RelationManager methods
**Solution:** Always use RelationManager methods for relations

```typescript
// ❌ Wrong: Manual metadata update
await entityManager.updateEntity(entityId, {
  metadata: { references: [...] }
});

// ✅ Correct: Use RelationManager
await relationManager.addReference(sourceId, targetId, 'reference-type');
```

---

## Performance Considerations

### Circular Dependency Check
- Uses BFS traversal to check for cycles
- Time complexity: O(n) where n = number of ancestors
- Cached during setParent() call

### Recursive getChildren()
- Uses BFS to traverse hierarchy
- Time complexity: O(n) where n = number of descendants
- Consider pagination for large hierarchies

### Cascade Delete
- Recursively deletes all descendants
- Time complexity: O(n) where n = number of descendants
- Consider batch delete for large hierarchies

---

## Migration Guide

### From Manual Parent-Child Relations

**Before:**
```typescript
// Manual bidirectional update
await entityManager.updateEntity(childId, { parentId });
const parent = await entityManager.getEntity(parentId);
await entityManager.updateEntity(parentId, {
  children: [...(parent.children || []), childId]
});
```

**After:**
```typescript
// Use RelationManager
await relationManager.setParent(childId, parentId, 'cascade');
```

### From Manual References

**Before:**
```typescript
// Manual metadata update
const entity = await entityManager.getEntity(entityId);
await entityManager.updateEntity(entityId, {
  metadata: {
    ...entity.metadata,
    references: [...(entity.metadata?.references || []), targetId]
  }
});
```

**After:**
```typescript
// Use RelationManager
await relationManager.addReference(entityId, targetId, 'reference-type');
```

---

## Next Steps

### Phase 1.1 Continuation
- **Task 256**: Entity Events & Observers
- **Task 257**: Entity Bulk Operations
- **Task 258**: Entity Query Optimization
- **Task 259**: Entity Serialization
- **Task 260**: Entity Validation

### Future Enhancements
- [ ] Relation constraints (cardinality, required references)
- [ ] Relation metadata (timestamps, user, reason)
- [ ] Relation history/audit log
- [ ] Soft delete with relation preservation
- [ ] Relation indexing for performance

---

## References

- [MASTERPLAN.md](../MASTERPLAN.md) - Phase 1.1: Entity System
- [ENTITY_MANAGER.md](./ENTITY_MANAGER.md) - Core entity management
- [ENTITY_TEMPLATE_SYSTEM.md](./ENTITY_TEMPLATE_SYSTEM.md) - Template system
- [Entity.types.ts](../../src/core/ecs/types/Entity.types.ts) - Entity type definitions
- [Relation.types.ts](../../src/core/ecs/types/Relation.types.ts) - Relation type definitions

---

**Document Version:** 1.0.0
**Last Updated:** 2025
**Maintainer:** GameForge Studio Development Team
