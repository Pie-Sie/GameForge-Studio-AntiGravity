/**
 * RelationManager Unit Tests
 * 
 * Tests all RelationManager functionality:
 * - Parent-child relations (bidirectional)
 * - Circular dependency detection
 * - Cascade delete strategies
 * - References (M:N)
 * - Ancestor/descendant traversal
 */

import { RelationManager } from '../../src/core/ecs/RelationManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { Entity } from '../../src/core/ecs/types/Entity.types';

// Mock EntityManager
jest.mock('../../src/core/ecs/EntityManager');
jest.mock('../../src/core/ecs/EventBus', () => ({
    EventBus: {
        getInstance: jest.fn(() => ({
            publish: jest.fn()
        }))
    }
}));

describe('RelationManager', () => {
    let manager: RelationManager;
    let mockEntityManager: any;
    let mockEventBus: any;

    // Mock entities
    const mockParent: Entity = {
        $id: 'parent_123',
        $collectionId: 'entities',
        $databaseId: 'gameforge-db',
        $createdAt: '2025-01-01',
        $updatedAt: '2025-01-01',
        $permissions: [],
        templateId: 'tpl_character',
        name: 'Parent Character',
        status: 'active',
        ownerId: 'user_123',
        ownerType: 'user',
        properties: {},
        stats: {},
        children: []
    };

    const mockChild: Entity = {
        $id: 'child_456',
        $collectionId: 'entities',
        $databaseId: 'gameforge-db',
        $createdAt: '2025-01-01',
        $updatedAt: '2025-01-01',
        $permissions: [],
        templateId: 'tpl_item',
        name: 'Child Item',
        status: 'active',
        ownerId: 'user_123',
        ownerType: 'user',
        properties: {},
        stats: {}
    };

    beforeEach(() => {
        // Clear singleton instances
        (RelationManager as any).instance = null;
        (EntityManager as any).instance = null;

        // Setup EventBus mock
        mockEventBus = {
            publish: jest.fn()
        };
        (EventBus.getInstance as jest.Mock).mockReturnValue(mockEventBus);

        // Setup EntityManager mock with methods
        mockEntityManager = {
            getEntity: jest.fn(),
            updateEntity: jest.fn(),
            deleteEntity: jest.fn()
        };
        (EntityManager.getInstance as jest.Mock).mockReturnValue(mockEntityManager);

        manager = RelationManager.getInstance();

        jest.clearAllMocks();
    });

    describe('Singleton Pattern', () => {
        test('should return same instance', () => {
            const instance1 = RelationManager.getInstance();
            const instance2 = RelationManager.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe('setParent', () => {
        test('should set parent-child relation bidirectionally', async () => {
            mockEntityManager.getEntity
                .mockResolvedValueOnce(mockChild)
                .mockResolvedValueOnce(mockParent);

            mockEntityManager.updateEntity.mockResolvedValue({} as any);

            await manager.setParent('child_456', 'parent_123');

            // Child updated with parentId
            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'child_456',
                { parentId: 'parent_123' }
            );

            // Parent updated with child in children[]
            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'parent_123',
                { children: ['child_456'] }
            );

            // Event published
            expect(mockEventBus.publish).toHaveBeenCalledWith(
                'relation:parent-set',
                expect.objectContaining({
                    childId: 'child_456',
                    parentId: 'parent_123'
                })
            );
        });

        test('should throw error if child not found', async () => {
            mockEntityManager.getEntity.mockResolvedValue(null);

            await expect(
                manager.setParent('nonexistent', 'parent_123')
            ).rejects.toThrow('Child or parent entity not found');
        });

        test('should throw error on circular dependency', async () => {
            const childWithDescendants = {
                ...mockChild,
                children: ['descendant_789']
            };

            const descendant: Entity = {
                ...mockChild,
                $id: 'descendant_789',
                name: 'Descendant'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(childWithDescendants)  // child
                .mockResolvedValueOnce(descendant)            // parent check
                .mockResolvedValueOnce(childWithDescendants)  // wouldCreateCycle check
                .mockResolvedValueOnce(descendant);           // descendant

            await expect(
                manager.setParent('child_456', 'descendant_789')
            ).rejects.toThrow('Circular dependency detected');
        });

        test('should remove old parent before setting new one', async () => {
            const childWithOldParent = {
                ...mockChild,
                parentId: 'old_parent_999'
            };

            const oldParent: Entity = {
                ...mockParent,
                $id: 'old_parent_999',
                children: ['child_456']
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(childWithOldParent)     // child (setParent)
                .mockResolvedValueOnce(mockParent)             // new parent (setParent)
                .mockResolvedValueOnce(childWithOldParent)     // child (removeParent)
                .mockResolvedValueOnce(oldParent)              // old parent (removeParent)
                .mockResolvedValueOnce(mockParent);            // new parent for children update

            mockEntityManager.updateEntity.mockResolvedValue({} as any);

            await manager.setParent('child_456', 'parent_123');

            // Should have called updateEntity at least 2 times (removeParent + setParent)
            expect(mockEntityManager.updateEntity.mock.calls.length).toBeGreaterThanOrEqual(2);
        });
    });

    describe('removeParent', () => {
        test('should remove parent-child relation', async () => {
            const childWithParent = {
                ...mockChild,
                parentId: 'parent_123'
            };

            const parentWithChild = {
                ...mockParent,
                children: ['child_456']
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(childWithParent)
                .mockResolvedValueOnce(parentWithChild);

            mockEntityManager.updateEntity.mockResolvedValue({} as any);

            await manager.removeParent('child_456');

            // Child parentId removed
            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'child_456',
                { parentId: undefined }
            );

            // Parent children updated
            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'parent_123',
                { children: [] }
            );

            expect(mockEventBus.publish).toHaveBeenCalledWith(
                'relation:parent-removed',
                expect.objectContaining({
                    childId: 'child_456',
                    parentId: 'parent_123'
                })
            );
        });

        test('should do nothing if no parent exists', async () => {
            mockEntityManager.getEntity.mockResolvedValue(mockChild);

            await manager.removeParent('child_456');

            expect(mockEntityManager.updateEntity).not.toHaveBeenCalled();
        });
    });

    describe('getChildren', () => {
        test('should get all direct children', async () => {
            const parentWithChildren = {
                ...mockParent,
                children: ['child_1', 'child_2']
            };

            const child1: Entity = { ...mockChild, $id: 'child_1', name: 'Child 1' };
            const child2: Entity = { ...mockChild, $id: 'child_2', name: 'Child 2' };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(parentWithChildren)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(child2);

            const children = await manager.getChildren('parent_123');

            expect(children).toHaveLength(2);
            expect(children[0].name).toBe('Child 1');
            expect(children[1].name).toBe('Child 2');
        });

        test('should get all descendants recursively', async () => {
            const parent: Entity = {
                ...mockParent,
                children: ['child_1']
            };

            const child1: Entity = {
                ...mockChild,
                $id: 'child_1',
                name: 'Child 1',
                children: ['grandchild_1']
            };

            const grandchild1: Entity = {
                ...mockChild,
                $id: 'grandchild_1',
                name: 'Grandchild 1'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(grandchild1);

            const descendants = await manager.getChildren('parent_123', true);

            expect(descendants).toHaveLength(2);
            expect(descendants[0].name).toBe('Child 1');
            expect(descendants[1].name).toBe('Grandchild 1');
        });

        test('should return empty array if no children', async () => {
            mockEntityManager.getEntity.mockResolvedValue(mockParent);

            const children = await manager.getChildren('parent_123');

            expect(children).toEqual([]);
        });
    });

    describe('getParent', () => {
        test('should get parent entity', async () => {
            const childWithParent = {
                ...mockChild,
                parentId: 'parent_123'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(childWithParent)
                .mockResolvedValueOnce(mockParent);

            const parent = await manager.getParent('child_456');

            expect(parent).toEqual(mockParent);
        });

        test('should return null if no parent', async () => {
            mockEntityManager.getEntity.mockResolvedValue(mockChild);

            const parent = await manager.getParent('child_456');

            expect(parent).toBeNull();
        });
    });

    describe('deleteEntityWithCascade', () => {
        test('should cascade delete all children', async () => {
            const parent: Entity = {
                ...mockParent,
                children: ['child_1', 'child_2']
            };

            const child1: Entity = { ...mockChild, $id: 'child_1', name: 'Child 1' };
            const child2: Entity = { ...mockChild, $id: 'child_2', name: 'Child 2' };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(child2)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(child1)
                .mockResolvedValueOnce(child2)
                .mockResolvedValueOnce(child2);

            mockEntityManager.deleteEntity.mockResolvedValue();

            const result = await manager.deleteEntityWithCascade('parent_123', 'cascade');

            expect(result.deletedIds).toEqual(['child_1', 'child_2', 'parent_123']);
            expect(result.totalAffected).toBe(3);
            expect(mockEntityManager.deleteEntity).toHaveBeenCalledTimes(3);
        });

        test('should restrict delete if children exist', async () => {
            const parentWithChildren = {
                ...mockParent,
                children: ['child_1']
            };

            const child1: Entity = { ...mockChild, $id: 'child_1' };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(parentWithChildren)
                .mockResolvedValueOnce(parentWithChildren)
                .mockResolvedValueOnce(child1);

            await expect(
                manager.deleteEntityWithCascade('parent_123', 'restrict')
            ).rejects.toThrow('Cannot delete entity parent_123: Has 1 children');
        });

        test('should set-null parent reference on delete', async () => {
            const parent: Entity = {
                ...mockParent,
                children: ['child_1']
            };

            const child1: Entity = {
                ...mockChild,
                $id: 'child_1',
                parentId: 'parent_123'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(child1);

            mockEntityManager.updateEntity.mockResolvedValue({} as any);
            mockEntityManager.deleteEntity.mockResolvedValue();

            const result = await manager.deleteEntityWithCascade('parent_123', 'set-null');

            expect(result.updatedIds).toEqual(['child_1']);
            expect(result.deletedIds).toEqual(['parent_123']);
            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'child_1',
                { parentId: undefined }
            );
        });
    });

    describe('References (M:N)', () => {
        test('should add reference', async () => {
            const source: Entity = {
                ...mockParent,
                metadata: { references: [] }
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(source)
                .mockResolvedValueOnce(mockChild);

            mockEntityManager.updateEntity.mockResolvedValue({} as any);

            await manager.addReference('parent_123', 'child_456');

            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'parent_123',
                expect.objectContaining({
                    metadata: {
                        references: ['child_456']
                    }
                })
            );
        });

        test('should remove reference', async () => {
            const sourceWithRef: Entity = {
                ...mockParent,
                metadata: { references: ['child_456', 'other_789'] }
            };

            mockEntityManager.getEntity.mockResolvedValue(sourceWithRef);
            mockEntityManager.updateEntity.mockResolvedValue({} as any);

            await manager.removeReference('parent_123', 'child_456');

            expect(mockEntityManager.updateEntity).toHaveBeenCalledWith(
                'parent_123',
                expect.objectContaining({
                    metadata: {
                        references: ['other_789']
                    }
                })
            );
        });

        test('should get all references', async () => {
            const sourceWithRefs: Entity = {
                ...mockParent,
                metadata: { references: ['ref_1', 'ref_2'] }
            };

            const ref1: Entity = { ...mockChild, $id: 'ref_1', name: 'Ref 1' };
            const ref2: Entity = { ...mockChild, $id: 'ref_2', name: 'Ref 2' };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(sourceWithRefs)
                .mockResolvedValueOnce(ref1)
                .mockResolvedValueOnce(ref2);

            const refs = await manager.getReferences('parent_123');

            expect(refs).toHaveLength(2);
            expect(refs[0].name).toBe('Ref 1');
            expect(refs[1].name).toBe('Ref 2');
        });
    });

    describe('Ancestor/Descendant Traversal', () => {
        test('should get all ancestors', async () => {
            const child: Entity = {
                ...mockChild,
                $id: 'child',
                parentId: 'parent'
            };

            const parent: Entity = {
                ...mockParent,
                $id: 'parent',
                name: 'Parent',
                parentId: 'grandparent'
            };

            const grandparent: Entity = {
                ...mockParent,
                $id: 'grandparent',
                name: 'Grandparent'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(child)
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(grandparent)
                .mockResolvedValueOnce(null);

            const ancestors = await manager.getAncestors('child');

            expect(ancestors).toHaveLength(2);
            expect(ancestors[0].name).toBe('Parent');
            expect(ancestors[1].name).toBe('Grandparent');
        });

        test('should get depth', async () => {
            const child: Entity = {
                ...mockChild,
                parentId: 'parent'
            };

            const parent: Entity = {
                ...mockParent,
                $id: 'parent',
                parentId: 'grandparent'
            };

            const grandparent: Entity = {
                ...mockParent,
                $id: 'grandparent'
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(child)
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(grandparent)
                .mockResolvedValueOnce(null);

            const depth = await manager.getDepth('child_456');

            expect(depth).toBe(2);
        });

        test('should get root entity', async () => {
            const child: Entity = {
                ...mockChild,
                parentId: 'parent'
            };

            const parent: Entity = {
                ...mockParent,
                $id: 'parent',
                name: 'Root',
                parentId: undefined
            };

            mockEntityManager.getEntity
                .mockResolvedValueOnce(child)
                .mockResolvedValueOnce(parent)
                .mockResolvedValueOnce(null);

            const root = await manager.getRoot('child_456');

            expect(root.name).toBe('Root');
        });
    });
});
