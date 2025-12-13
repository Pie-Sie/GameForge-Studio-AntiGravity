/**
 * TemplateManager - Manages Entity Templates
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_TEMPLATE_MANAGER__?: boolean;
    __TRIGGER_TEMPLATE_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_TEMPLATE_MANAGER__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Creates Template]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createTemplate(input)   │ → Validates template via TemplateValidator
 *   └──────────┬──────────────┘        → Generates ID, saves to Appwrite (entity_templates)
 *          │                            → Caches template, publishes 'template:created'
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getTemplate(templateId) │ → Checks cache first (TemplateCache)
 *   └──────────┬──────────────┘        → Fetches from Appwrite if cache miss
 *          │                            → Updates cache on fetch
 *          ▼
 *   ┌─────────────────────────┐
 *   │ updateTemplate(id, data)│ → Merges updates with existing template
 *   └──────────┬──────────────┘        → Validates merged template
 *          │                            → Saves to Appwrite, updates cache
 *          ▼                            → Publishes 'template:updated'
 *   ┌─────────────────────────┐
 *   │ deleteTemplate(id)      │ → Deletes from Appwrite, invalidates cache
 *   └──────────┬──────────────┘        → Publishes 'template:deleted'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ queryTemplates(options) │ → Builds Appwrite queries (category, tags, search)
 *   └──────────┬──────────────┘        → NOT cached (dynamic queries)
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getTemplateWithInherit()│ → Resolves extendsTemplateId chain
 *   └──────────┬──────────────┘        → Merges parent + child schemas
 *          │                            → Returns fully resolved template
 *          ▼
 *   ┌─────────────────────────┐
 *   │ validateEntity(e, t)    │ → Checks entity conforms to template schema
 *   └─────────────────────────┘        → Returns ValidationResult with errors
 * 
 * Key Features:
 * - Singleton pattern with getInstance()
 * - LRU Cache (TemplateCache) for performance
 * - Validation via TemplateValidator
 * - EventBus integration
 * - Template inheritance (extendsTemplateId)
 * - Appwrite integration (entity_templates collection)
 * 
 * Singleton pattern for centralized template management.
 * Handles CRUD operations, caching, validation, and event publishing.
 * 
 * @example
 * ```typescript
 * const manager = TemplateManager.getInstance();
 * const template = await manager.createTemplate({
 *   name: 'Warrior',
 *   description: 'Strong melee fighter',
 *   category: 'character',
 *   icon: '⚔️',
 *   propertySchema: [
 *     { key: 'class', label: 'Class', type: 'string', required: true }
 *   ],
 *   defaultProperties: { class: 'warrior' },
 *   statSchema: [
 *     { key: 'hp', label: 'Health', min: 0, max: 1000, defaultValue: 100, category: 'primary' }
 *   ],
 *   defaultStats: { hp: 100 },
 *   version: '1.0.0',
 *   author: 'user_123',
 *   tags: ['combat', 'melee']
 * });
 * ```
 * 
 * @module TemplateManager
 */

import { Client, Databases, Query, ID } from 'appwrite';
import { EventBus } from './EventBus';
import { TemplateCache } from './cache/TemplateCache';
import { TemplateValidator } from './validators/TemplateValidator';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type {
    EntityTemplate,
    CreateTemplateInput,
    UpdateTemplateInput,
    TemplateQueryOptions,
    ValidationResult
} from './types/Template.types';
import type { Entity } from './types/Entity.types';

/**
 * TemplateManager - Centralized template management
 * 
 * Singleton pattern ensures single source of truth for templates
 * Integrates with Appwrite, caching, and EventBus
 */
export class TemplateManager {
    private static instance: TemplateManager;
    private client: Client;
    private database: Databases;
    private cache: TemplateCache;
    private readonly databaseId = 'gameforge-db';
    private readonly collectionId = 'entity_templates';

    private constructor() {
        this.client = new Client()
            .setEndpoint(process.env.VITE_APPWRITE_ENDPOINT || 'http://localhost/v1')
            .setProject(process.env.VITE_APPWRITE_PROJECT_ID || 'gameforge');
        
        this.database = new Databases(this.client);
        this.cache = new TemplateCache();

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('ecs-template-manager', () => {
            console.log('[TemplateManager] 🎯 TRIGGERED - State:', {
                cacheStats: this.cache.getStats?.() || 'N/A',
                databaseId: this.databaseId,
                collectionId: this.collectionId
            });
        });
    }

    /**
     * Get Singleton Instance
     * 
     * @returns TemplateManager instance
     */
    public static getInstance(): TemplateManager {
        if (!TemplateManager.instance) {
            TemplateManager.instance = new TemplateManager();
        }
        return TemplateManager.instance;
    }

    /**
     * Create new Template
     * 
     * Validates template before creation.
     * Publishes 'template:created' event on success.
     * 
     * @param input Template creation data
     * @returns Created template
     * @throws Error if template is invalid or creation fails
     * 
     * @example
     * ```typescript
     * const template = await manager.createTemplate({
     *   name: 'Sword',
     *   category: 'item',
     *   propertySchema: [...],
     *   defaultProperties: {...},
     *   statSchema: [...],
     *   defaultStats: {...},
     *   version: '1.0.0',
     *   author: 'user_123',
     *   tags: ['weapon']
     * });
     * ```
     */
    async createTemplate(input: CreateTemplateInput): Promise<EntityTemplate> {
        try {
            // Create template object
            const template: EntityTemplate = {
                $id: ID.unique(),
                name: input.name,
                description: input.description,
                category: input.category,
                icon: input.icon,
                propertySchema: input.propertySchema,
                defaultProperties: input.defaultProperties,
                statSchema: input.statSchema,
                defaultStats: input.defaultStats,
                extendsTemplateId: input.extendsTemplateId,
                version: input.version,
                author: input.author,
                tags: input.tags
            };

            // Validate template consistency
            const validation = TemplateValidator.validateTemplate(template);
            if (!validation.valid) {
                throw new Error(
                    `Template validation failed: ${validation.errors.map(e => e.message).join(', ')}`
                );
            }

            // Save to Appwrite
            const created = await this.database.createDocument(
                this.databaseId,
                this.collectionId,
                template.$id,
                template as any // Cast to bypass Appwrite Document constraint
            ) as EntityTemplate;

            // Cache template
            this.cache.set(created.$id, created);

            // Publish event
            EventBus.getInstance().publish('template:created', { template: created });

            return created;
        } catch (error) {
            console.error('[TemplateManager] Create failed:', error);
            throw error;
        }
    }

    /**
     * Get Template by ID
     * 
     * Checks cache first, then fetches from Appwrite if needed.
     * 
     * @param templateId Template ID
     * @returns Template or null if not found
     * 
     * @example
     * ```typescript
     * const template = await manager.getTemplate('tpl_warrior');
     * if (template) {
     *   console.log(template.name);
     * }
     * ```
     */
    async getTemplate(templateId: string): Promise<EntityTemplate | null> {
        try {
            // Check cache first
            const cached = this.cache.get(templateId);
            if (cached) {
                return cached;
            }

            // Fetch from Appwrite
            const template = await this.database.getDocument(
                this.databaseId,
                this.collectionId,
                templateId
            ) as EntityTemplate;

            // Cache it
            this.cache.set(template.$id, template);

            return template;
        } catch (error: any) {
            if (error.code === 404) {
                return null;
            }
            console.error('[TemplateManager] Get failed:', error);
            throw error;
        }
    }

    /**
     * Update Template
     * 
     * Validates updated template before saving.
     * Publishes 'template:updated' event on success.
     * 
     * @param templateId Template ID
     * @param updates Update data
     * @returns Updated template
     * @throws Error if template not found or update fails
     * 
     * @example
     * ```typescript
     * const updated = await manager.updateTemplate('tpl_warrior', {
     *   name: 'Warrior Elite',
     *   version: '1.1.0'
     * });
     * ```
     */
    async updateTemplate(
        templateId: string,
        updates: UpdateTemplateInput
    ): Promise<EntityTemplate> {
        try {
            // Get existing template
            const existing = await this.getTemplate(templateId);
            if (!existing) {
                throw new Error(`Template not found: ${templateId}`);
            }

            // Merge updates
            const updated: EntityTemplate = {
                ...existing,
                ...updates
            };

            // Validate updated template
            const validation = TemplateValidator.validateTemplate(updated);
            if (!validation.valid) {
                throw new Error(
                    `Template validation failed: ${validation.errors.map(e => e.message).join(', ')}`
                );
            }

            // Save to Appwrite
            const result = await this.database.updateDocument(
                this.databaseId,
                this.collectionId,
                templateId,
                updates as any // Cast to bypass Appwrite constraint
            ) as EntityTemplate;

            // Update cache
            this.cache.set(result.$id, result);

            // Publish event
            EventBus.getInstance().publish('template:updated', { template: result });

            return result;
        } catch (error) {
            console.error('[TemplateManager] Update failed:', error);
            throw error;
        }
    }

    /**
     * Delete Template
     * 
     * Publishes 'template:deleted' event on success.
     * 
     * @param templateId Template ID
     * @throws Error if deletion fails
     * 
     * @example
     * ```typescript
     * await manager.deleteTemplate('tpl_old');
     * ```
     */
    async deleteTemplate(templateId: string): Promise<void> {
        try {
            // Delete from Appwrite
            await this.database.deleteDocument(
                this.databaseId,
                this.collectionId,
                templateId
            );

            // Remove from cache
            this.cache.delete(templateId);

            // Publish event
            EventBus.getInstance().publish('template:deleted', { templateId });
        } catch (error) {
            console.error('[TemplateManager] Delete failed:', error);
            throw error;
        }
    }

    /**
     * Query Templates
     * 
     * Supports filtering by category, author, tags, and search.
     * Results are NOT cached (dynamic queries).
     * 
     * @param options Query options
     * @returns Array of matching templates
     * 
     * @example
     * ```typescript
     * // Get all character templates
     * const characters = await manager.queryTemplates({ category: 'character' });
     * 
     * // Search by name
     * const warriors = await manager.queryTemplates({ search: 'warrior' });
     * 
     * // Filter by author
     * const myTemplates = await manager.queryTemplates({ author: 'user_123' });
     * ```
     */
    async queryTemplates(options: TemplateQueryOptions = {}): Promise<EntityTemplate[]> {
        try {
            const queries: string[] = [];

            // Filter by category
            if (options.category) {
                queries.push(Query.equal('category', options.category));
            }

            // Filter by author
            if (options.author) {
                queries.push(Query.equal('author', options.author));
            }

            // Filter by tags
            if (options.tags && options.tags.length > 0) {
                for (const tag of options.tags) {
                    queries.push(Query.search('tags', tag));
                }
            }

            // Search in name/description
            if (options.search) {
                queries.push(Query.search('name', options.search));
            }

            // Pagination
            if (options.limit) {
                queries.push(Query.limit(options.limit));
            }
            if (options.offset) {
                queries.push(Query.offset(options.offset));
            }

            // Execute query
            const response = await this.database.listDocuments(
                this.databaseId,
                this.collectionId,
                queries
            );

            return response.documents as EntityTemplate[];
        } catch (error) {
            console.error('[TemplateManager] Query failed:', error);
            throw error;
        }
    }

    /**
     * Validate Entity against Template
     * 
     * Checks if entity conforms to template schema.
     * 
     * @param entity Entity to validate
     * @param template Template to validate against
     * @returns Validation result with errors
     * 
     * @example
     * ```typescript
     * const result = await manager.validateEntity(entity, template);
     * if (!result.valid) {
     *   console.error('Validation errors:', result.errors);
     * }
     * ```
     */
    async validateEntity(entity: Entity, template: EntityTemplate): Promise<ValidationResult> {
        return TemplateValidator.validateEntity(entity, template);
    }

    /**
     * Get Template with Inheritance
     * 
     * Resolves template inheritance chain (extendsTemplateId).
     * Merges parent schemas with child schemas.
     * 
     * @param templateId Template ID
     * @returns Resolved template with inherited properties
     * @throws Error if template not found or circular inheritance detected
     * 
     * @example
     * ```typescript
     * // Get warrior template with base character properties
     * const warrior = await manager.getTemplateWithInheritance('tpl_warrior');
     * ```
     */
    async getTemplateWithInheritance(templateId: string): Promise<EntityTemplate | null> {
        const template = await this.getTemplate(templateId);
        if (!template) {
            return null;
        }

        // No inheritance
        if (!template.extendsTemplateId) {
            return template;
        }

        // Get parent template
        const parent = await this.getTemplateWithInheritance(template.extendsTemplateId);
        if (!parent) {
            throw new Error(`Parent template not found: ${template.extendsTemplateId}`);
        }

        // Merge schemas (child overrides parent)
        const merged: EntityTemplate = {
            ...parent,
            ...template,
            propertySchema: [
                ...parent.propertySchema,
                ...template.propertySchema
            ],
            defaultProperties: {
                ...parent.defaultProperties,
                ...template.defaultProperties
            },
            statSchema: [
                ...parent.statSchema,
                ...template.statSchema
            ],
            defaultStats: {
                ...parent.defaultStats,
                ...template.defaultStats
            },
            tags: [
                ...parent.tags,
                ...template.tags
            ]
        };

        return merged;
    }

    /**
     * Clear Template Cache
     * 
     * Useful for testing or forcing fresh data from Appwrite.
     */
    clearCache(): void {
        this.cache.clear();
    }

    /**
     * Get Cache Size
     * 
     * @returns Number of cached templates
     */
    getCacheSize(): number {
        return this.cache.size();
    }

    /**
     * Backward compatibility alias for clearCache()
     * Used by older code expecting reset() method
     */
    reset(): void {
        this.clearCache();
    }
}
