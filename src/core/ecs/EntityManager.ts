/**
 * EntityManager.ts - Entity CRUD & Lifecycle Management
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_ENTITY_MANAGER__?: boolean;
    __TRIGGER_ENTITY_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_ENTITY_MANAGER__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Action / System Event]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createEntity(input)     │ → Validates input, generates ID, saves to Appwrite
 *   └──────┬──────────────────┘        → Caches entity, publishes 'entity:created'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getEntity(entityId)     │ → Checks cache first, fetches from Appwrite if needed
 *   └──────┬──────────────────┘        → Updates cache on fetch
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateEntity(id, data)  │ → Validates changes, merges with existing entity
 *   └──────┬──────────────────┘        → Saves to Appwrite, updates cache, publishes 'entity:updated'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ deleteEntity(entityId)  │ → Removes from Appwrite, invalidates cache
 *   └──────┬──────────────────┘        → Publishes 'entity:deleted'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ queryEntities(options)  │ → Builds Appwrite queries, fetches results
 *   └──────┬──────────────────┘        → Caches results (NOT cached for dynamic queries)
 *          │
 *          ▼
 *   [EventBus: entity:created, entity:updated, entity:deleted]
 * 
 * Key Features:
 * - Singleton pattern with getInstance()
 * - LRU Cache (EntityCache) for performance
 * - Validation via EntityValidator
 * - EventBus integration for reactivity
 * - Runtime entity support (createRuntimeEntity/destroyRuntimeEntity)
 * - Appwrite integration with offline-first approach
 */

import { Client, Databases, Query, ID } from 'appwrite';
import { EventBus } from './EventBus';
import { EntityCache } from './cache/EntityCache';
import { debugLog } from '../debug/DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
// Appwrite Entity types (remote persistence)
import type { Entity as RemoteEntity, CreateEntityInput, UpdateEntityInput, EntityQueryOptions } from './types/Entity.types';
// ECS runtime types (numeric entity IDs, in-memory)
import type { Entity as RuntimeEntity } from './types';

/**
 * EntityManager - Manages all Entity instances
 * 
 * Singleton pattern for centralized entity management.
 * Handles CRUD operations, caching, and event publishing.
 * 
 * @example
 * ```typescript
 * const manager = EntityManager.getInstance();
 * const entity = await manager.createEntity({
 *   templateId: 'character-template',
 *   name: 'Hero',
 *   ownerId: 'user123',
 *   ownerType: 'user'
 * });
 * ```
 * 
 * @category ECS
 * @subcategory Entity Management
 */
export class EntityManager {
    private static instance: EntityManager;
    private client: Client;
    private database: Databases;
    private cache: EntityCache;
    private readonly databaseId = 'gameforge-db';
    private readonly collectionId = 'entities';

    // ---- ECS (in-memory) runtime state ----
    private activeEntities: Set<RuntimeEntity> = new Set();
    private nextEntityId: number = 0;

    private constructor() {
        this.client = new Client()
            .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT || 'http://localhost/v1')
            .setProject(process.env.VITE_APPWRITE_PROJECT_ID || 'gameforge');
        
        this.database = new Databases(this.client);
        this.cache = new EntityCache();

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('ecs-entity-manager', () => {
            console.log('[EntityManager] 🎯 TRIGGERED - State:', {
                activeEntitiesCount: this.activeEntities.size,
                nextEntityId: this.nextEntityId,
                cacheStats: this.cache.getStats?.() || 'N/A'
            });
        });

        // Example Flow: Erzeugt Test-Entity für TDD im Browser
        DataflowServiceRegistry.registerExampleCallback('ecs-entity-manager', async () => {
            console.log('[EntityManager] 🧪 EXAMPLE FLOW - Creating test-entity-01...');
            
            // Track initial state
            const initialCount = this.activeEntities.size;
            
            // Erzeuge eine Runtime-Entity für Tests
            const testEntityId = this.createRuntimeEntity();
            
            console.log('[EntityManager] 🧪 EXAMPLE FLOW - Created runtime entity:', {
                entityId: testEntityId,
                activeEntitiesCount: this.activeEntities.size,
                allActiveIds: Array.from(this.activeEntities)
            });
            
            // Simuliere async Delay für realistische Tests
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // CLEANUP: Remove test entity
            this.destroyRuntimeEntity(testEntityId);
            console.log('[EntityManager] 🧪 CLEANUP - Destroyed test entity:', testEntityId);
            
            const finalCount = this.activeEntities.size;
            console.log('[EntityManager] ✅ EXAMPLE FLOW COMPLETE:', {
                initialCount,
                finalCount,
                cleanedUp: initialCount === finalCount
            });
            return { entityId: testEntityId, success: true, cleanedUp: true };
        });
    }

    /**
     * Get Singleton Instance
     * @returns EntityManager instance
     */
    public static getInstance(): EntityManager {
        if (!EntityManager.instance) {
            EntityManager.instance = new EntityManager();
        }
        return EntityManager.instance;
    }

    /**
     * Create Entity from Template
     * @param input - Entity creation data
     * @returns Created Entity
     * @throws Error if template not found or creation fails
     */
    async createEntity(input: CreateEntityInput): Promise<RemoteEntity> {
        try {
            // 1. Validate Template exists
            const template = await this.getTemplate(input.templateId);
            if (!template) {
                throw new Error(`Template not found: ${input.templateId}`);
            }

            // 2. Merge properties with template defaults
            const properties = {
                ...template.defaultProperties,
                ...input.properties
            };

            // 3. Merge stats with template defaults
            const stats = {
                ...template.defaultStats,
                ...input.stats
            };

            // 4. Create Entity in Appwrite
            const entity = await this.database.createDocument<RemoteEntity>(
                this.databaseId,
                this.collectionId,
                ID.unique(),
                {
                    templateId: input.templateId,
                    name: input.name,
                    description: input.description || '',
                    icon: template.icon,
                    status: 'draft',
                    ownerId: input.ownerId,
                    ownerType: input.ownerType,
                    parentId: input.parentId,
                    children: [],
                    properties,
                    stats,
                    tags: input.tags || [],
                    metadata: {}
                }
            );

            // 5. Cache Entity
            this.cache.set(entity.$id, entity);

            // 6. Publish Event
            EventBus.getInstance().publish('entity:created', {
                entityId: entity.$id,
                templateId: entity.templateId,
                entity
            });

            debugLog('entityManager', `[EntityManager] Created entity: ${entity.$id}`);
            return entity;

        } catch (error) {
            console.error('[EntityManager] Create entity error:', error);
            throw error;
        }
    }

    // ============================================================
    // ECS (In-Memory) API - Backward compatible for World.ts etc.
    // ============================================================
    /**
     * Create a new in-memory entity (numeric id) for the ECS runtime.
     * This API is used by World.ts and systems that operate purely in-memory.
     */
    public createRuntimeEntity(): RuntimeEntity {
        const id = this.nextEntityId++ as RuntimeEntity;
        this.activeEntities.add(id);
        EventBus.getInstance().publish('entity:created', { entityId: id });
        debugLog('entityManager', `[EntityManager] (runtime) Created entity: ${id}`);
        return id;
    }

    /**
     * Destroy an in-memory entity (numeric id) and publish lifecycle events.
     */
    public destroyRuntimeEntity(entityId: RuntimeEntity): boolean {
        const existed = this.activeEntities.delete(entityId);
        if (existed) {
            EventBus.getInstance().publish('entity:destroyed', { entityId });
            debugLog('entityManager', `[EntityManager] (runtime) Destroyed entity: ${entityId}`);
        } else {
            console.warn(`[EntityManager] (runtime) Tried to destroy non-existent entity ${entityId}`);
        }
        return existed;
    }

    /**
     * Get the set of currently active in-memory entities.
     */
    public getActiveEntities(): Set<RuntimeEntity> {
        return this.activeEntities;
    }

    /**
     * Get Entity by ID
     * @param entityId - Entity ID
     * @returns Entity or null if not found
     */
    async getEntity(entityId: string): Promise<RemoteEntity | null> {
        try {
            // 1. Check Cache
            const cached = this.cache.get(entityId);
            if (cached) {
                return cached;
            }

            // 2. Fetch from Appwrite
            const entity = await this.database.getDocument<RemoteEntity>(
                this.databaseId,
                this.collectionId,
                entityId
            );

            // 3. Cache Entity
            this.cache.set(entityId, entity);

            return entity;

        } catch (error) {
            console.error(`[EntityManager] Get entity error (${entityId}):`, error);
            return null;
        }
    }

    /**
     * Update Entity
     * @param entityId - Entity ID
     * @param updates - Fields to update
     * @returns Updated Entity
     * @throws Error if entity not found or update fails
     */
    async updateEntity(entityId: string, updates: UpdateEntityInput): Promise<RemoteEntity> {
        try {
            // 1. Get existing entity
            const existing = await this.getEntity(entityId);
            if (!existing) {
                throw new Error(`Entity not found: ${entityId}`);
            }

            // 2. Merge updates
            const merged = {
                name: updates.name !== undefined ? updates.name : existing.name,
                description: updates.description !== undefined ? updates.description : existing.description,
                icon: updates.icon !== undefined ? updates.icon : existing.icon,
                status: updates.status !== undefined ? updates.status : existing.status,
                properties: {
                    ...existing.properties,
                    ...updates.properties
                },
                stats: {
                    ...existing.stats,
                    ...updates.stats
                },
                tags: updates.tags !== undefined ? updates.tags : existing.tags,
                metadata: {
                    ...existing.metadata,
                    ...updates.metadata
                }
            };

            // 3. Update in Appwrite
            const updated = await this.database.updateDocument<RemoteEntity>(
                this.databaseId,
                this.collectionId,
                entityId,
                merged
            );

            // 4. Update Cache
            this.cache.set(entityId, updated);

            // 5. Publish Event
            EventBus.getInstance().publish('entity:updated', {
                entityId: updated.$id,
                changes: updates,
                entity: updated
            });

            debugLog('entityManager', `[EntityManager] Updated entity: ${entityId}`);
            return updated;

        } catch (error) {
            console.error(`[EntityManager] Update entity error (${entityId}):`, error);
            throw error;
        }
    }

    /**
     * Delete Entity
     * @param entityId - Entity ID
     * @param hard - If true, permanently delete. If false, soft delete (set status to 'deleted')
     * @throws Error if deletion fails
     */
    async deleteEntity(entityId: string, hard: boolean = false): Promise<void> {
        try {
            if (hard) {
                // Hard delete: Remove from DB
                await this.database.deleteDocument(
                    this.databaseId,
                    this.collectionId,
                    entityId
                );
            } else {
                // Soft delete: Set status to 'deleted'
                await this.updateEntity(entityId, { status: 'deleted' });
            }

            // Remove from cache
            this.cache.delete(entityId);

            // Publish Event
            EventBus.getInstance().publish('entity:deleted', {
                entityId,
                hard
            });

            debugLog('entityManager', `[EntityManager] Deleted entity: ${entityId} (hard: ${hard})`);

        } catch (error) {
            console.error(`[EntityManager] Delete entity error (${entityId}):`, error);
            throw error;
        }
    }

    /**
     * Query Entities
     * @param options - Query filters and pagination options
     * @returns Array of matching Entities
     */
    async queryEntities(options: EntityQueryOptions = {}): Promise<RemoteEntity[]> {
        try {
            const queries: string[] = [];

            // Build queries
            if (options.templateId) {
                queries.push(Query.equal('templateId', options.templateId));
            }
            if (options.ownerId) {
                queries.push(Query.equal('ownerId', options.ownerId));
            }
            if (options.status) {
                queries.push(Query.equal('status', options.status));
            }
            if (options.parentId) {
                queries.push(Query.equal('parentId', options.parentId));
            }
            if (options.tags && options.tags.length > 0) {
                queries.push(Query.search('tags', options.tags.join(' ')));
            }

            // Pagination
            if (options.limit) {
                queries.push(Query.limit(options.limit));
            }
            if (options.offset) {
                queries.push(Query.offset(options.offset));
            }

            // Sorting
            if (options.sortBy) {
                const order = options.sortOrder === 'desc' ? Query.orderDesc : Query.orderAsc;
                queries.push(order(options.sortBy));
            }

            // Execute query
            const response = await this.database.listDocuments<RemoteEntity>(
                this.databaseId,
                this.collectionId,
                queries
            );

            // Cache results
            response.documents.forEach(entity => {
                this.cache.set(entity.$id, entity);
            });

            return response.documents;

        } catch (error) {
            console.error('[EntityManager] Query entities error:', error);
            throw error;
        }
    }

    /**
     * Get all entities for an owner
     * @param ownerId - Owner ID
     * @param status - Optional status filter
     * @returns Array of Entities
     */
    async getEntitiesByOwner(ownerId: string, status?: 'draft' | 'active' | 'archived' | 'deleted'): Promise<RemoteEntity[]> {
        return this.queryEntities({ ownerId, status });
    }

    /**
     * Get all entities from a template
     * @param templateId - Template ID
     * @returns Array of Entities
     */
    async getEntitiesByTemplate(templateId: string): Promise<RemoteEntity[]> {
        return this.queryEntities({ templateId });
    }

    /**
     * Get Template (placeholder - will be moved to TemplateManager)
     * @private
     */
    private async getTemplate(templateId: string): Promise<any> {
        // TODO: Implement TemplateManager.getTemplate() in Task 253
        return {
            $id: templateId,
            name: 'Placeholder Template',
            icon: '📦',
            defaultProperties: {},
            defaultStats: {}
        };
    }

    /**
     * Clear Cache
     */
    clearCache(): void {
        this.cache.clear();
        debugLog('entityManager', '[EntityManager] Cache cleared');
    }

    /**
     * Get Cache Statistics
     * @returns Object with cache stats
     */
    getCacheStats(): { size: number; maxSize: number } {
        return {
            size: this.cache.size(),
            maxSize: 1000
        };
    }

    /**
     * Reset EntityManager (for backward compatibility with World.ts)
     * @deprecated Use clearCache() instead for new code
     */
    reset(): void {
        // Reset both runtime and remote caches for a clean world state
        this.clearCache();
        this.activeEntities.clear();
        this.nextEntityId = 0;
        debugLog('entityManager', '[EntityManager] Reset called (runtime + cache cleared)');
    }
}