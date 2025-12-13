/**
 * RelationManager - Manages Entity Relations
 * 
 * EXECUTION FLOW:
 * 
 *   [User Sets Parent-Child Relation]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ setParent(child, parent)│ → Validates entities exist
 *   └──────────┬──────────────┘        → Checks circular dependency (wouldCreateCycle)
 *          │                            → Removes old parent if exists
 *          ▼                            → Updates child.parentId, parent.children[]
 *   ┌─────────────────────────┐        → Publishes 'relation:parent-set'
 *   │ removeParent(childId)   │ → Sets child.parentId = undefined
 *   └──────────┬──────────────┘        → Removes childId from parent.children[]
 *          │                            → Publishes 'relation:parent-removed'
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getChildren(parentId)   │ → Returns entity.children[] as Entity[]
 *   └──────────┬──────────────┘        → If recursive=true, traverses entire subtree
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getParent(childId)      │ → Returns parent entity via child.parentId
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAncestors(entityId)  │ → Traverses parent chain to root
 *   └──────────┬──────────────┘        → Returns Entity[] (closest first)
 *          │
 *          ▼
 *   [Delete with Cascade Strategy]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ deleteEntityWithCascade │ → Strategy: 'cascade' = delete children
 *   └──────────┬──────────────┘                 'restrict' = prevent if has children
 *          │                                     'set-null' = orphan children
 *          ▼                            → Recursively deletes/updates children
 *   ┌─────────────────────────┐        → Publishes 'relation:cascade-delete'
 *   │ addReference(s, t)      │ → M:N relation via metadata.references[]
 *   └──────────┬──────────────┘        → Publishes 'relation:reference-added'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getReferences(entityId) │ → Returns entities from metadata.references[]
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Parent-child relations (1:N)
 * - M:N references via metadata.references
 * - Circular dependency prevention
 * - Cascade delete strategies (cascade, restrict, set-null)
 * - Ancestor/descendant traversal
 * - Depth calculation
 * 
 * Handles parent-child relations, references, and cascade delete strategies.
 * Prevents circular dependencies and orphaned entities.
 * 
 * DATAFLOW DEBUG: ecs-relation-manager
 * 
 * @example
 * ```typescript
 * const manager = RelationManager.getInstance();
 * 
 * // Set parent-child relation
 * await manager.setParent('child_123', 'parent_456');
 * 
 * // Get all children
 * const children = await manager.getChildren('parent_456');
 * 
 * // Delete with cascade
 * await manager.deleteEntityWithCascade('parent_456');
 * ```
 * 
 * @module RelationManager
 */

import { EntityManager } from './EntityManager';
import { EventBus } from './EventBus';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { Entity } from './types/Entity.types';
import type {
    EntityRelation,
    SetParentInput,
    AddReferenceInput,
    RemoveReferenceInput,
    CascadeDeleteRule,
    CascadeDeleteResult,
    RelationQueryOptions
} from './types/Relation.types';

// Debug Flags für Dataflow Debugging
declare global {
  interface Window {
    __DEBUG_RELATION_MANAGER__?: boolean;
    __TRIGGER_RELATION_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_RELATION_MANAGER__ ?? false;
const TRIGGER = () => window.__TRIGGER_RELATION_MANAGER__ ?? false;

/**
 * RelationManager - Centralized relation management
 * 
 * Singleton pattern for managing entity relationships
 */
export class RelationManager {
    private static instance: RelationManager;
    private entityManager: EntityManager;
    private eventBus: EventBus;

    private constructor() {
        this.entityManager = EntityManager.getInstance();
        this.eventBus = EventBus.getInstance();
        
        // Dataflow Debug: Trigger Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('ecs-relation-manager', () => {
            console.log('[RelationManager] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                instanceExists: !!RelationManager.instance,
                hasEntityManager: !!this.entityManager,
                hasEventBus: !!this.eventBus
            });
        });
    }

    /**
     * Get Singleton Instance
     * 
     * @returns RelationManager instance
     */
    public static getInstance(): RelationManager {
        if (!RelationManager.instance) {
            RelationManager.instance = new RelationManager();
        }
        return RelationManager.instance;
    }

    /**
     * Set Parent for Entity
     * 
     * Creates bidirectional parent-child relation:
     * - Sets child.parentId
     * - Adds childId to parent.children[]
     * 
     * @param childId Child entity ID
     * @param parentId Parent entity ID
     * @param cascadeDelete Cascade delete rule (default: 'restrict')
     * @throws Error if circular dependency detected
     * 
     * @example
     * ```typescript
     * await manager.setParent('sword_123', 'inventory_456', 'cascade');
     * ```
     */
    async setParent(
        childId: string,
        parentId: string,
        cascadeDelete: CascadeDeleteRule = 'restrict'
    ): Promise<void> {
        try {
            // 1. Validate entities exist
            const child = await this.entityManager.getEntity(childId);
            const parent = await this.entityManager.getEntity(parentId);

            if (!child || !parent) {
                throw new Error('Child or parent entity not found');
            }

            // 2. Check circular dependency
            if (await this.wouldCreateCycle(childId, parentId)) {
                throw new Error('Circular dependency detected: Cannot set parent');
            }

            // 3. Remove old parent if exists
            if (child.parentId) {
                await this.removeParent(childId);
            }

            // 4. Update child.parentId
            await this.entityManager.updateEntity(childId, {
                parentId: parentId
            });

            // 5. Update parent.children[]
            const currentChildren = parent.children || [];
            if (!currentChildren.includes(childId)) {
                await this.entityManager.updateEntity(parentId, {
                    children: [...currentChildren, childId]
                });
            }

            // 6. Publish event
            this.eventBus.publish('relation:parent-set', {
                childId,
                parentId,
                cascadeDelete
            });

        } catch (error) {
            console.error('[RelationManager] setParent failed:', error);
            throw error;
        }
    }

    /**
     * Remove Parent from Entity
     * 
     * Removes bidirectional relation:
     * - Sets child.parentId = undefined
     * - Removes childId from parent.children[]
     * 
     * @param childId Child entity ID
     * 
     * @example
     * ```typescript
     * await manager.removeParent('sword_123');
     * ```
     */
    async removeParent(childId: string): Promise<void> {
        try {
            const child = await this.entityManager.getEntity(childId);
            if (!child || !child.parentId) {
                return; // No parent to remove
            }

            const parentId = child.parentId;

            // 1. Update child.parentId
            await this.entityManager.updateEntity(childId, {
                parentId: undefined
            });

            // 2. Update parent.children[]
            const parent = await this.entityManager.getEntity(parentId);
            if (parent && parent.children) {
                await this.entityManager.updateEntity(parentId, {
                    children: parent.children.filter((id: string) => id !== childId)
                });
            }

            // 3. Publish event
            this.eventBus.publish('relation:parent-removed', {
                childId,
                parentId
            });

        } catch (error) {
            console.error('[RelationManager] removeParent failed:', error);
            throw error;
        }
    }

    /**
     * Get All Children of Entity
     * 
     * @param parentId Parent entity ID
     * @param recursive If true, get all descendants
     * @returns Array of child entities
     * 
     * @example
     * ```typescript
     * const children = await manager.getChildren('inventory_456');
     * const allDescendants = await manager.getChildren('inventory_456', true);
     * ```
     */
    async getChildren(parentId: string, recursive: boolean = false): Promise<Entity[]> {
        try {
            const parent = await this.entityManager.getEntity(parentId);
            if (!parent || !parent.children || parent.children.length === 0) {
                return [];
            }

            const children: Entity[] = [];

            for (const childId of parent.children) {
                const child = await this.entityManager.getEntity(childId);
                if (child) {
                    children.push(child);

                    // Recursively get grandchildren
                    if (recursive) {
                        const grandchildren = await this.getChildren(childId, true);
                        children.push(...grandchildren);
                    }
                }
            }

            return children;

        } catch (error) {
            console.error('[RelationManager] getChildren failed:', error);
            throw error;
        }
    }

    /**
     * Get Parent of Entity
     * 
     * @param childId Child entity ID
     * @returns Parent entity or null
     * 
     * @example
     * ```typescript
     * const parent = await manager.getParent('sword_123');
     * if (parent) {
     *   console.log(`Parent: ${parent.name}`);
     * }
     * ```
     */
    async getParent(childId: string): Promise<Entity | null> {
        try {
            const child = await this.entityManager.getEntity(childId);
            if (!child || !child.parentId) {
                return null;
            }

            return await this.entityManager.getEntity(child.parentId);

        } catch (error) {
            console.error('[RelationManager] getParent failed:', error);
            throw error;
        }
    }

    /**
     * Get Ancestor Chain
     * 
     * Returns all ancestors from child to root.
     * 
     * @param entityId Entity ID
     * @returns Array of ancestors (closest first)
     * 
     * @example
     * ```typescript
     * // sword → inventory → character → null
     * const ancestors = await manager.getAncestors('sword_123');
     * // Returns: [inventory, character]
     * ```
     */
    async getAncestors(entityId: string): Promise<Entity[]> {
        const ancestors: Entity[] = [];
        let current = await this.entityManager.getEntity(entityId);

        while (current && current.parentId) {
            const parent = await this.entityManager.getEntity(current.parentId);
            if (!parent) break;

            ancestors.push(parent);
            current = parent;

            // Prevent infinite loop in case of data corruption
            if (ancestors.length > 100) {
                throw new Error('Ancestor chain too deep (> 100 levels)');
            }
        }

        return ancestors;
    }

    /**
     * Check if setting parent would create circular dependency
     * 
     * Prevents: A → B → C → A
     * 
     * @param childId Proposed child ID
     * @param parentId Proposed parent ID
     * @returns True if circular dependency would occur
     */
    private async wouldCreateCycle(childId: string, parentId: string): Promise<boolean> {
        // Cannot be own parent
        if (childId === parentId) {
            return true;
        }

        // Check if parentId is descendant of childId
        const descendants = await this.getChildren(childId, true);
        return descendants.some(d => d.$id === parentId);
    }

    /**
     * Delete Entity with Cascade Strategy
     * 
     * Cascade strategies:
     * - **cascade**: Delete all children recursively
     * - **restrict**: Prevent deletion if children exist
     * - **set-null**: Remove parent reference from children
     * 
     * @param entityId Entity ID to delete
     * @param cascadeDelete Cascade delete rule (default: 'restrict')
     * @returns Cascade delete result with affected IDs
     * @throws Error if restrict rule violated
     * 
     * @example
     * ```typescript
     * // Delete character and all items
     * const result = await manager.deleteEntityWithCascade('char_123', 'cascade');
     * console.log(`Deleted ${result.totalAffected} entities`);
     * 
     * // Prevent deletion if has children
     * await manager.deleteEntityWithCascade('char_123', 'restrict');
     * // Throws: "Cannot delete: Entity has 5 children"
     * 
     * // Delete character, orphan items
     * await manager.deleteEntityWithCascade('char_123', 'set-null');
     * ```
     */
    async deleteEntityWithCascade(
        entityId: string,
        cascadeDelete: CascadeDeleteRule = 'restrict'
    ): Promise<CascadeDeleteResult> {
        const deletedIds: string[] = [];
        const updatedIds: string[] = [];

        try {
            const entity = await this.entityManager.getEntity(entityId);
            if (!entity) {
                throw new Error(`Entity not found: ${entityId}`);
            }

            const children = await this.getChildren(entityId);

            // Handle cascade strategy
            if (cascadeDelete === 'cascade') {
                // Recursively delete all children
                for (const child of children) {
                    const childResult = await this.deleteEntityWithCascade(child.$id, 'cascade');
                    deletedIds.push(...childResult.deletedIds);
                    updatedIds.push(...childResult.updatedIds);
                }

            } else if (cascadeDelete === 'restrict') {
                // Prevent deletion if children exist
                if (children.length > 0) {
                    throw new Error(
                        `Cannot delete entity ${entityId}: Has ${children.length} children. Use 'cascade' or 'set-null'.`
                    );
                }

            } else if (cascadeDelete === 'set-null') {
                // Remove parent reference from children
                for (const child of children) {
                    await this.entityManager.updateEntity(child.$id, {
                        parentId: undefined
                    });
                    updatedIds.push(child.$id);
                }
            }

            // Delete the entity
            await this.entityManager.deleteEntity(entityId);
            deletedIds.push(entityId);

            // Remove from parent's children array
            if (entity.parentId) {
                const parent = await this.entityManager.getEntity(entity.parentId);
                if (parent && parent.children) {
                    await this.entityManager.updateEntity(entity.parentId, {
                        children: parent.children.filter((id: string) => id !== entityId)
                    });
                }
            }

            // Publish event
            this.eventBus.publish('relation:cascade-delete', {
                entityId,
                cascadeDelete,
                deletedIds,
                updatedIds
            });

            return {
                deletedIds,
                updatedIds,
                totalAffected: deletedIds.length + updatedIds.length
            };

        } catch (error) {
            console.error('[RelationManager] deleteEntityWithCascade failed:', error);
            throw error;
        }
    }

    /**
     * Add Reference (M:N Relation)
     * 
     * Creates many-to-many reference between entities.
     * Does not enforce bidirectional updates (unlike parent-child).
     * 
     * @param sourceId Source entity ID
     * @param targetId Target entity ID
     * @param cascadeDelete Cascade delete rule (default: 'set-null')
     * 
     * @example
     * ```typescript
     * // Character references quest
     * await manager.addReference('char_123', 'quest_456');
     * ```
     */
    async addReference(
        sourceId: string,
        targetId: string,
        cascadeDelete: CascadeDeleteRule = 'set-null'
    ): Promise<void> {
        try {
            // Validate entities exist
            const source = await this.entityManager.getEntity(sourceId);
            const target = await this.entityManager.getEntity(targetId);

            if (!source || !target) {
                throw new Error('Source or target entity not found');
            }

            // Add to metadata.references
            const metadata = source.metadata || {};
            const references = metadata.references || [];

            if (!references.includes(targetId)) {
                await this.entityManager.updateEntity(sourceId, {
                    metadata: {
                        ...metadata,
                        references: [...references, targetId]
                    }
                });
            }

            // Publish event
            this.eventBus.publish('relation:reference-added', {
                sourceId,
                targetId,
                cascadeDelete
            });

        } catch (error) {
            console.error('[RelationManager] addReference failed:', error);
            throw error;
        }
    }

    /**
     * Remove Reference
     * 
     * @param sourceId Source entity ID
     * @param targetId Target entity ID
     * 
     * @example
     * ```typescript
     * await manager.removeReference('char_123', 'quest_456');
     * ```
     */
    async removeReference(sourceId: string, targetId: string): Promise<void> {
        try {
            const source = await this.entityManager.getEntity(sourceId);
            if (!source) return;

            const metadata = source.metadata || {};
            const references = metadata.references || [];

            await this.entityManager.updateEntity(sourceId, {
                metadata: {
                    ...metadata,
                    references: references.filter((id: string) => id !== targetId)
                }
            });

            // Publish event
            this.eventBus.publish('relation:reference-removed', {
                sourceId,
                targetId
            });

        } catch (error) {
            console.error('[RelationManager] removeReference failed:', error);
            throw error;
        }
    }

    /**
     * Get All References from Entity
     * 
     * @param entityId Entity ID
     * @returns Array of referenced entities
     * 
     * @example
     * ```typescript
     * const quests = await manager.getReferences('char_123');
     * ```
     */
    async getReferences(entityId: string): Promise<Entity[]> {
        try {
            const entity = await this.entityManager.getEntity(entityId);
            if (!entity || !entity.metadata || !entity.metadata.references) {
                return [];
            }

            const references: Entity[] = [];
            for (const refId of entity.metadata.references) {
                const ref = await this.entityManager.getEntity(refId);
                if (ref) {
                    references.push(ref);
                }
            }

            return references;

        } catch (error) {
            console.error('[RelationManager] getReferences failed:', error);
            throw error;
        }
    }

    /**
     * Get Relation Depth
     * 
     * Returns depth of entity in hierarchy tree.
     * Root entities have depth 0.
     * 
     * @param entityId Entity ID
     * @returns Depth (0 = root)
     * 
     * @example
     * ```typescript
     * const depth = await manager.getDepth('sword_123');
     * // sword → inventory → character → null
     * // Returns: 2
     * ```
     */
    async getDepth(entityId: string): Promise<number> {
        const ancestors = await this.getAncestors(entityId);
        return ancestors.length;
    }

    /**
     * Get Root Entity
     * 
     * Traverses ancestors to find root (entity with no parent).
     * 
     * @param entityId Entity ID
     * @returns Root entity
     * 
     * @example
     * ```typescript
     * const root = await manager.getRoot('sword_123');
     * // Returns: character entity
     * ```
     */
    async getRoot(entityId: string): Promise<Entity> {
        const ancestors = await this.getAncestors(entityId);
        if (ancestors.length === 0) {
            // Entity is already root
            const entity = await this.entityManager.getEntity(entityId);
            if (!entity) {
                throw new Error(`Entity not found: ${entityId}`);
            }
            return entity;
        }
        return ancestors[ancestors.length - 1];
    }
}
