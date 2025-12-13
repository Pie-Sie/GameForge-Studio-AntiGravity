import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { CreateEntityInput } from '../../src/core/ecs/types/Entity.types';

// Mock Appwrite
jest.mock('appwrite', () => {
    const mockData = new Map<string, any>();
    let idCounter = 1;

    return {
        Client: jest.fn().mockImplementation(() => ({
            setEndpoint: jest.fn().mockReturnThis(),
            setProject: jest.fn().mockReturnThis()
        })),
        
        Databases: jest.fn().mockImplementation(() => ({
            createDocument: jest.fn(async (databaseId, collectionId, documentId, data) => {
                const id = `mock-id-${idCounter++}`;
                const doc = {
                    $id: id,
                    $collectionId: collectionId,
                    $databaseId: databaseId,
                    $createdAt: new Date().toISOString(),
                    $updatedAt: new Date().toISOString(),
                    $permissions: [],
                    ...data
                };
                mockData.set(id, doc);
                return doc;
            }),

            getDocument: jest.fn(async (databaseId, collectionId, documentId) => {
                const doc = mockData.get(documentId);
                if (!doc) {
                    throw new Error('Document not found');
                }
                return doc;
            }),

            updateDocument: jest.fn(async (databaseId, collectionId, documentId, data) => {
                const existing = mockData.get(documentId);
                if (!existing) {
                    throw new Error('Document not found');
                }
                const updated = {
                    ...existing,
                    ...data,
                    $updatedAt: new Date().toISOString()
                };
                mockData.set(documentId, updated);
                return updated;
            }),

            deleteDocument: jest.fn(async (databaseId, collectionId, documentId) => {
                mockData.delete(documentId);
                return { success: true };
            }),

            listDocuments: jest.fn(async (databaseId, collectionId, queries = []) => {
                const docs = Array.from(mockData.values());
                return {
                    total: docs.length,
                    documents: docs
                };
            })
        })),

        Query: {
            equal: jest.fn((field, value) => ({ method: 'equal', field, value })),
            search: jest.fn((field, value) => ({ method: 'search', field, value })),
            limit: jest.fn((value) => ({ method: 'limit', value })),
            offset: jest.fn((value) => ({ method: 'offset', value })),
            orderAsc: jest.fn((field) => ({ method: 'orderAsc', field })),
            orderDesc: jest.fn((field) => ({ method: 'orderDesc', field }))
        },

        ID: {
            unique: jest.fn(() => `unique-${Date.now()}`)
        }
    };
});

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
            const input: CreateEntityInput = {
                templateId: 'character-template',
                name: 'Test Hero',
                ownerId: 'user123',
                ownerType: 'user',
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
            const entity = await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero',
                ownerId: 'user123',
                ownerType: 'user',
                properties: { level: 5 }
            });

            expect(entity.properties.level).toBe(5);
            expect(entity.properties).toBeDefined();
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

            expect(handler).toHaveBeenCalled();
            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    entityId: expect.any(String),
                    templateId: 'character-template'
                })
            );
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
            expect(updated.properties.class).toBe('warrior');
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

            expect(handler).toHaveBeenCalled();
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

            expect(handler).toHaveBeenCalled();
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
            await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero 1',
                ownerId: 'user123',
                ownerType: 'user'
            });
            await manager.createEntity({
                templateId: 'character-template',
                name: 'Hero 2',
                ownerId: 'user123',
                ownerType: 'user'
            });
            await manager.createEntity({
                templateId: 'item-template',
                name: 'Sword',
                ownerId: 'user456',
                ownerType: 'user'
            });
        });

        it('should return all entities without filters', async () => {
            const results = await manager.queryEntities({});
            expect(results.length).toBeGreaterThanOrEqual(3);
        });

        it('should filter by templateId', async () => {
            const results = await manager.queryEntities({
                templateId: 'character-template'
            });
            expect(results.length).toBeGreaterThanOrEqual(2);
        });

        it('should filter by ownerId', async () => {
            const results = await manager.queryEntities({
                ownerId: 'user123'
            });
            expect(results.length).toBeGreaterThanOrEqual(2);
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

            const stats = manager.getCacheStats();
            expect(stats.size).toBeGreaterThan(0);
        });

        it('should clear cache', () => {
            manager.clearCache();
            const stats = manager.getCacheStats();
            expect(stats.size).toBe(0);
        });
    });
});
