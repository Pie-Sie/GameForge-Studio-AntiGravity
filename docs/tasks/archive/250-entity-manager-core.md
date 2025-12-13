# Task 250: Entity Manager Core

**Status:** ⏳ Pending  
**Priority:** CRITICAL  
**Phase:** P1.1 - Entity System Foundation  
**Assignee:** AI Assistant  
**Created:** 2025-11-09

---

## 🎯 Ziel

Implementiere den **EntityManager** - das Herzstück des Entity Systems. Verwaltet alle Entity Instances, Templates und deren Lebenszyklus.

---

## 📋 Requirements

### Funktional:
- ✅ Create Entity from Template
- ✅ Update Entity (properties, stats)
- ✅ Delete Entity (soft delete + hard delete)
- ✅ Query Entities (filter, sort, paginate)
- ✅ Entity Lifecycle (create → active → archived → deleted)
- ✅ Entity Relations (parent-child, references)
- ✅ Bulk Operations (create many, update many, delete many)

### Technisch:
- ✅ Singleton Pattern
- ✅ EventBus Integration (entity:created, entity:updated, entity:deleted)
- ✅ Appwrite Database Integration
- ✅ Caching Layer (in-memory cache für performance)
- ✅ Transaction Support (rollback bei errors)
- ✅ TypeScript strict mode
- ✅ JSDoc für alle Methoden

---

## 📁 Dateien

### Neu:
- `src/core/ecs/EntityManager.ts`
- `src/core/ecs/types/Entity.types.ts`
- `src/core/ecs/cache/EntityCache.ts`
- `docs/systems/ENTITY_MANAGER.md`
- `tests/unit/EntityManager.test.ts`

### Ändern:
- `src/core/ecs/index.ts` (Export EntityManager)

---

## 🔧 Implementierung

### Entity.types.ts:

```typescript
/**
 * Entity Base Interface
 */
export interface Entity {
    $id: string;
    $collectionId: string;
    $databaseId: string;
    $createdAt: string;
    $updatedAt: string;
    $permissions: string[];
    
    // Core Fields
    templateId: string;
    name: string;
    description?: string;
    icon?: string;
    
    // Lifecycle
    status: 'draft' | 'active' | 'archived' | 'deleted';
    
    // Ownership
    ownerId: string;
    ownerType: 'user' | 'project' | 'system';
    
    // Relations
    parentId?: string;
    children?: string[]; // Array of child entity IDs
    
    // Properties (dynamic from template)
    properties: Record<string, any>;
    
    // Stats (dynamic from template)
    stats: Record<string, number>;
    
    // Metadata
    tags?: string[];
    metadata?: Record<string, any>;
}

/**
 * Entity Creation Input
 */
export interface CreateEntityInput {
    templateId: string;
    name: string;
    description?: string;
    ownerId: string;
    ownerType: 'user' | 'project' | 'system';
    parentId?: string;
    properties?: Record<string, any>;
    stats?: Record<string, number>;
    tags?: string[];
}

/**
 * Entity Update Input
 */
export interface UpdateEntityInput {
    name?: string;
    description?: string;
    icon?: string;
    status?: 'draft' | 'active' | 'archived' | 'deleted';
    properties?: Record<string, any>;
    stats?: Record<string, number>;
    tags?: string[];
    metadata?: Record<string, any>;
}

/**
 * Entity Query Options
 */
export interface EntityQueryOptions {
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

---

### EntityManager.ts:

```typescript
import { Client, Databases, Query, ID } from 'appwrite';
import { EventBus } from './EventBus';
import { EntityCache } from './cache/EntityCache';
import type { Entity, CreateEntityInput, UpdateEntityInput, EntityQueryOptions } from './types/Entity.types';

/**
 * EntityManager - Manages all Entity instances
 * 
 * @example
 * const manager = EntityManager.getInstance();
 * const entity = await manager.createEntity({
 *   templateId: 'character-template',
 *   name: 'Hero',
 *   ownerId: 'user123',
 *   ownerType: 'user'
 * });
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

    private constructor() {
        this.client = new Client()
            .setEndpoint(process.env.APPWRITE_ENDPOINT!)
            .setProject(process.env.APPWRITE_PROJECT_ID!);
        
        this.database = new Databases(this.client);
        this.cache = new EntityCache();
    }

    /**
     * Get Singleton Instance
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
     */
    async createEntity(input: CreateEntityInput): Promise<Entity> {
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
            const entity = await this.database.createDocument<Entity>(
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

            console.log(`[EntityManager] Created entity: ${entity.$id}`);
            return entity;

        } catch (error) {
            console.error('[EntityManager] Create entity error:', error);
            throw error;
        }
    }

    /**
     * Get Entity by ID
     * @param entityId - Entity ID
     * @returns Entity or null
     */
    async getEntity(entityId: string): Promise<Entity | null> {
        try {
            // 1. Check Cache
            const cached = this.cache.get(entityId);
            if (cached) {
                return cached;
            }

            // 2. Fetch from Appwrite
            const entity = await this.database.getDocument<Entity>(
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
     */
    async updateEntity(entityId: string, updates: UpdateEntityInput): Promise<Entity> {
        try {
            // 1. Get existing entity
            const existing = await this.getEntity(entityId);
            if (!existing) {
                throw new Error(`Entity not found: ${entityId}`);
            }

            // 2. Merge updates
            const merged = {
                ...existing,
                ...updates,
                properties: {
                    ...existing.properties,
                    ...updates.properties
                },
                stats: {
                    ...existing.stats,
                    ...updates.stats
                }
            };

            // 3. Update in Appwrite
            const updated = await this.database.updateDocument<Entity>(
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

            console.log(`[EntityManager] Updated entity: ${entityId}`);
            return updated;

        } catch (error) {
            console.error(`[EntityManager] Update entity error (${entityId}):`, error);
            throw error;
        }
    }

    /**
     * Delete Entity (soft delete)
     * @param entityId - Entity ID
     * @param hard - If true, permanently delete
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

            console.log(`[EntityManager] Deleted entity: ${entityId} (hard: ${hard})`);

        } catch (error) {
            console.error(`[EntityManager] Delete entity error (${entityId}):`, error);
            throw error;
        }
    }

    /**
     * Query Entities
     * @param options - Query filters
     * @returns Array of Entities
     */
    async queryEntities(options: EntityQueryOptions = {}): Promise<Entity[]> {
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
            const response = await this.database.listDocuments<Entity>(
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
     * Get Template (placeholder - will be moved to TemplateManager)
     */
    private async getTemplate(templateId: string): Promise<any> {
        // TODO: Implement TemplateManager.getTemplate()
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
        console.log('[EntityManager] Cache cleared');
    }
}
```

---

### EntityCache.ts:

```typescript
import type { Entity } from '../types/Entity.types';

/**
 * EntityCache - In-memory cache for entities
 * 
 * @category ECS
 * @subcategory Caching
 */
export class EntityCache {
    private cache: Map<string, Entity>;
    private readonly maxSize: number = 1000;

    constructor() {
        this.cache = new Map();
    }

    /**
     * Get Entity from Cache
     */
    get(entityId: string): Entity | null {
        return this.cache.get(entityId) || null;
    }

    /**
     * Set Entity in Cache
     */
    set(entityId: string, entity: Entity): void {
        // LRU eviction if cache full
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }

        this.cache.set(entityId, entity);
    }

    /**
     * Delete from Cache
     */
    delete(entityId: string): void {
        this.cache.delete(entityId);
    }

    /**
     * Clear entire Cache
     */
    clear(): void {
        this.cache.clear();
    }

    /**
     * Get Cache Size
     */
    size(): number {
        return this.cache.size;
    }
}
```

---

## 🧪 Tests

*Tests werden in separate Datei geschrieben (siehe Task 251)*

---

## 🎨 UI Test Button (SystemTestPanel)

```typescript
const testEntityManager = async () => {
    console.log('[TEST] EntityManager');
    const manager = EntityManager.getInstance();

    // Test 1: Create Entity
    const entity = await manager.createEntity({
        templateId: 'character-template',
        name: 'Test Hero',
        ownerId: 'user123',
        ownerType: 'user',
        properties: { level: 1 },
        stats: { hp: 100, mp: 50 }
    });
    console.log('Test 1: Entity created', entity);

    // Test 2: Get Entity
    const fetched = await manager.getEntity(entity.$id);
    console.log('Test 2: Entity fetched', fetched);

    // Test 3: Update Entity
    const updated = await manager.updateEntity(entity.$id, {
        name: 'Updated Hero',
        stats: { hp: 150 }
    });
    console.log('Test 3: Entity updated', updated);

    // Test 4: Query Entities
    const results = await manager.queryEntities({
        ownerId: 'user123',
        status: 'draft'
    });
    console.log('Test 4: Query results', results);

    // Test 5: Delete Entity (soft)
    await manager.deleteEntity(entity.$id, false);
    console.log('Test 5: Entity soft deleted');
};

<button onClick={testEntityManager}>Test EntityManager</button>
```

---

## 📚 Dokumentation

*Dokumentation wird in Task 252 erstellt*

---

## ✅ Definition of Done

- [ ] EntityManager.ts implementiert
- [ ] Entity.types.ts erstellt
- [ ] EntityCache.ts implementiert
- [ ] Alle CRUD Operations funktionieren
- [ ] EventBus Integration funktioniert
- [ ] Cache funktioniert (LRU eviction)
- [ ] Query mit Filtern funktioniert
- [ ] Soft Delete & Hard Delete funktionieren
- [ ] SystemTestPanel Button funktioniert
- [ ] Keine TypeScript Errors
- [ ] Keine ESLint Warnings

---

## 🔗 Related Tasks

- **Next:** Task 251 (EntityManager Tests)
- **Next:** Task 252 (EntityManager Documentation)
- **Enables:** Task 253 (Entity Template System)

---

**Geschätzte Zeit:** 6-8 Stunden  
**Tatsächliche Zeit:** TBD
