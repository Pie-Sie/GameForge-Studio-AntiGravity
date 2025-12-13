# Task 251: EntityManager Tests

**Status:** ⏳ Pending  
**Priority:** CRITICAL  
**Phase:** P1.1 - Entity System Foundation  
**Assignee:** AI Assistant  
**Created:** 2025-11-09

---

## 🎯 Ziel

Vollständige Test-Coverage für EntityManager (Unit + Integration Tests).

---

## 📋 Requirements

### Funktional:
- ✅ Test: createEntity() - erfolgreiche Erstellung
- ✅ Test: createEntity() - Fehler bei ungültigem Template
- ✅ Test: getEntity() - Cache Hit
- ✅ Test: getEntity() - Cache Miss → DB Fetch
- ✅ Test: updateEntity() - Properties & Stats Merge
- ✅ Test: deleteEntity() - Soft Delete
- ✅ Test: deleteEntity() - Hard Delete
- ✅ Test: queryEntities() - Filter nach templateId
- ✅ Test: queryEntities() - Filter nach ownerId + status
- ✅ Test: queryEntities() - Pagination
- ✅ Test: EventBus Integration (entity:created, entity:updated, entity:deleted)
- ✅ Test: Cache Eviction (LRU)

### Technisch:
- ✅ Jest Test Framework
- ✅ Mock Appwrite SDK
- ✅ Mock EventBus
- ✅ Test Coverage > 90%

---

## 📁 Dateien

### Neu:
- `tests/unit/EntityManager.test.ts`
- `tests/integration/EntityManager.integration.test.ts`
- `tests/mocks/AppwriteMock.ts`

---

## 🔧 Implementierung

### EntityManager.test.ts:

```typescript
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import { mockAppwrite } from '../mocks/AppwriteMock';

// Mock Appwrite
jest.mock('appwrite', () => mockAppwrite);

describe('EntityManager', () => {
    let manager: EntityManager;
    let eventBus: EventBus;

    beforeEach(() => {
        manager = EntityManager.getInstance();
        eventBus = EventBus.getInstance();
        manager.clearCache();
    });

    describe('createEntity()', () => {
        it('should create entity successfully', async () => {
            const input = {
                templateId: 'character-template',
                name: 'Test Hero',
                ownerId: 'user123',
                ownerType: 'user' as const,
                properties: { level: 1 },
                stats: { hp: 100 }
            };

            const entity = await manager.createEntity(input);

            expect(entity).toBeDefined();
            expect(entity.$id).toBeDefined();
            expect(entity.name).toBe('Test Hero');
            expect(entity.templateId).toBe('character-template');
            expect(entity.properties.level).toBe(1);
            expect(entity.stats.hp).toBe(100);
            expect(entity.status).toBe('draft');
        });

        it('should merge template defaults with input', async () => {
            // Mock template with defaults
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user',
                properties: { level: 5 }
                // hp should come from template default
            });

            expect(entity.properties.level).toBe(5);
            expect(entity.stats.hp).toBeDefined(); // from template
        });

        it('should publish entity:created event', async () => {
            const handler = jest.fn();
            eventBus.subscribe('entity:created', handler);

            await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    entityId: expect.any(String),
                    templateId: 'character-template'
                })
            );
        });

        it('should throw error for invalid template', async () => {
            await expect(
                manager.createEntity({
                    templateId: 'non-existent-template',
                    name: 'Hero',
                    ownerId: 'user123',
                    ownerType: 'user'
                })
            ).rejects.toThrow('Template not found');
        });
    });

    describe('getEntity()', () => {
        it('should return entity from cache (cache hit)', async () => {
            const created = await manager.createEntity({
                templateId: 'character-template',
                name: 'Cached Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            const fetched = await manager.getEntity(created.$id);

            expect(fetched).toBeDefined();
            expect(fetched?.$id).toBe(created.$id);
            expect(fetched?.name).toBe('Cached Hero');
        });

        it('should fetch from DB on cache miss', async () => {
            manager.clearCache();

            // Mock DB response
            const entity = await manager.getEntity('existing-entity-id');

            expect(entity).toBeDefined();
            // Verify DB was called (check mock calls)
        });

        it('should return null for non-existent entity', async () => {
            const entity = await manager.getEntity('non-existent-id');
            expect(entity).toBeNull();
        });
    });

    describe('updateEntity()', () => {
        it('should update entity properties', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user',
                properties: { level: 1 }
            });

            const updated = await manager.updateEntity(entity.$id, {
                name: 'Updated Hero',
                properties: { level: 2, exp: 100 }
            });

            expect(updated.name).toBe('Updated Hero');
            expect(updated.properties.level).toBe(2);
            expect(updated.properties.exp).toBe(100);
        });

        it('should merge properties without overwriting', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user',
                properties: { level: 1, class: 'warrior' }
            });

            const updated = await manager.updateEntity(entity.$id, {
                properties: { level: 2 }
            });

            expect(updated.properties.level).toBe(2);
            expect(updated.properties.class).toBe('warrior'); // preserved
        });

        it('should publish entity:updated event', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            const handler = jest.fn();
            eventBus.subscribe('entity:updated', handler);

            await manager.updateEntity(entity.$id, { name: 'Updated' });

            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    entityId: entity.$id,
                    changes: expect.any(Object)
                })
            );
        });

        it('should throw error for non-existent entity', async () => {
            await expect(
                manager.updateEntity('non-existent-id', { name: 'Test' })
            ).rejects.toThrow('Entity not found');
        });
    });

    describe('deleteEntity()', () => {
        it('should soft delete entity', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            await manager.deleteEntity(entity.$id, false);

            const fetched = await manager.getEntity(entity.$id);
            expect(fetched?.status).toBe('deleted');
        });

        it('should hard delete entity', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            await manager.deleteEntity(entity.$id, true);

            const fetched = await manager.getEntity(entity.$id);
            expect(fetched).toBeNull();
        });

        it('should remove entity from cache', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            await manager.deleteEntity(entity.$id, true);

            // Cache should be empty
            expect(manager['cache'].get(entity.$id)).toBeNull();
        });

        it('should publish entity:deleted event', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            const handler = jest.fn();
            eventBus.subscribe('entity:deleted', handler);

            await manager.deleteEntity(entity.$id, true);

            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    entityId: entity.$id,
                    hard: true
                })
            );
        });
    });

    describe('queryEntities()', () => {
        beforeEach(async () => {
            // Create test entities
            await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero 1',
                ownerId: 'user123',
                ownerType: 'user',
                status: 'active'
            });
            await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero 2',
                ownerId: 'user123',
                ownerType: 'user',
                status: 'draft'
            });
            await manager.createEntity({
                templateId: 'item-template',
                name: 'Sword',
                ownerId: 'user456',
                ownerType: 'user'
            });
        });

        it('should filter by templateId', async () => {
            const results = await manager.queryEntities({
                templateId: 'character-template'
            });

            expect(results).toHaveLength(2);
            expect(results.every(e => e.templateId === 'character-template')).toBe(true);
        });

        it('should filter by ownerId', async () => {
            const results = await manager.queryEntities({
                ownerId: 'user123'
            });

            expect(results).toHaveLength(2);
            expect(results.every(e => e.ownerId === 'user123')).toBe(true);
        });

        it('should filter by status', async () => {
            const results = await manager.queryEntities({
                status: 'active'
            });

            expect(results).toHaveLength(1);
            expect(results[0].status).toBe('active');
        });

        it('should combine multiple filters', async () => {
            const results = await manager.queryEntities({
                templateId: 'character-template',
                ownerId: 'user123',
                status: 'draft'
            });

            expect(results).toHaveLength(1);
            expect(results[0].name).toBe('Hero 2');
        });

        it('should paginate results', async () => {
            const page1 = await manager.queryEntities({
                limit: 2,
                offset: 0
            });

            expect(page1).toHaveLength(2);

            const page2 = await manager.queryEntities({
                limit: 2,
                offset: 2
            });

            expect(page2).toHaveLength(1);
        });

        it('should sort results', async () => {
            const results = await manager.queryEntities({
                sortBy: 'name',
                sortOrder: 'asc'
            });

            expect(results[0].name).toBe('Hero 1');
            expect(results[1].name).toBe('Hero 2');
        });
    });

    describe('Cache', () => {
        it('should cache entities after creation', async () => {
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Cached Hero',
                ownerId: 'user123',
                ownerType: 'user'
            });

            expect(manager['cache'].get(entity.$id)).toBeDefined();
        });

        it('should evict oldest entry when cache full (LRU)', async () => {
            // Fill cache to max
            for (let i = 0; i < 1001; i++) {
                await manager.createEntity({
                    templateId: 'character-template',
                    name: `Hero ${i}`,
                    ownerId: 'user123',
                    ownerType: 'user'
                });
            }

            expect(manager['cache'].size()).toBeLessThanOrEqual(1000);
        });

        it('should clear cache', () => {
            manager.clearCache();
            expect(manager['cache'].size()).toBe(0);
        });
    });
});
```

---

## ✅ Definition of Done

- [ ] EntityManager.test.ts implementiert (24 Tests)
- [ ] Alle Tests bestehen (100% pass rate)
- [ ] Test Coverage > 90%
- [ ] Integration Tests geschrieben
- [ ] Mock Appwrite SDK
- [ ] Mock EventBus
- [ ] Keine flaky Tests

---

## 🔗 Related Tasks

- **Prerequisite:** Task 250 (EntityManager Core)
- **Next:** Task 252 (EntityManager Documentation)

---

**Geschätzte Zeit:** 3-4 Stunden  
**Tatsächliche Zeit:** TBD
