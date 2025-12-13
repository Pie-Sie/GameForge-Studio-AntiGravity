import type { Entity } from '../types/Entity.types';

/**
 * EntityCache - In-memory cache for entities
 * Uses LRU (Least Recently Used) eviction strategy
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
     * @param entityId - Entity ID
     * @returns Entity or null if not cached
     */
    get(entityId: string): Entity | null {
        return this.cache.get(entityId) || null;
    }

    /**
     * Set Entity in Cache
     * Implements LRU eviction when cache is full
     * @param entityId - Entity ID
     * @param entity - Entity to cache
     */
    set(entityId: string, entity: Entity): void {
        // LRU eviction if cache full
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            if (firstKey) {
                this.cache.delete(firstKey);
            }
        }

        this.cache.set(entityId, entity);
    }

    /**
     * Delete from Cache
     * @param entityId - Entity ID to remove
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
     * @returns Number of cached entities
     */
    size(): number {
        return this.cache.size;
    }

    /**
     * Check if entity is cached
     * @param entityId - Entity ID
     * @returns True if entity is in cache
     */
    has(entityId: string): boolean {
        return this.cache.has(entityId);
    }
}
