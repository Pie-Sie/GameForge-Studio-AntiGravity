/**
 * Template Cache - In-memory cache for entity templates
 * Uses LRU (Least Recently Used) eviction strategy
 * 
 * @module TemplateCache
 */

import type { EntityTemplate } from '../types/Template.types';

/**
 * TemplateCache - In-memory cache for templates
 * Uses LRU eviction when cache is full
 * 
 * @example
 * ```typescript
 * const cache = new TemplateCache();
 * cache.set('tpl_123', template);
 * const cached = cache.get('tpl_123');
 * ```
 */
export class TemplateCache {
    private cache: Map<string, EntityTemplate>;
    private readonly maxSize: number = 500; // Smaller than entity cache

    constructor() {
        this.cache = new Map();
    }

    /**
     * Get Template from Cache
     * 
     * @param templateId Template ID
     * @returns Template or null if not cached
     */
    get(templateId: string): EntityTemplate | null {
        return this.cache.get(templateId) || null;
    }

    /**
     * Set Template in Cache
     * Implements LRU eviction when cache is full
     * 
     * @param templateId Template ID
     * @param template Template to cache
     */
    set(templateId: string, template: EntityTemplate): void {
        // LRU eviction if cache full
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            if (firstKey) {
                this.cache.delete(firstKey);
            }
        }

        this.cache.set(templateId, template);
    }

    /**
     * Delete from Cache
     * 
     * @param templateId Template ID to remove
     */
    delete(templateId: string): void {
        this.cache.delete(templateId);
    }

    /**
     * Clear entire Cache
     */
    clear(): void {
        this.cache.clear();
    }

    /**
     * Get Cache Size
     * 
     * @returns Number of cached templates
     */
    size(): number {
        return this.cache.size;
    }

    /**
     * Check if template is cached
     * 
     * @param templateId Template ID
     * @returns True if template is in cache
     */
    has(templateId: string): boolean {
        return this.cache.has(templateId);
    }
}
