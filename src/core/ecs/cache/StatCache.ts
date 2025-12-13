/**
 * StatCache.ts
 * LRU Cache implementation for stat values (Extracted from StatManager.ts)
 * 
 * EXECUTION FLOW:
 * 
 *   [StatManager needs stat]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ cache.get(key)          │ → Returns cached Stat or undefined
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ cache.set(key, stat)    │ → Stores stat, evicts oldest if over limit
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Performance optimization for frequently accessed stats
 * - LRU (Least Recently Used) eviction policy
 * - Configurable max size (default: 500)
 * 
 * Testability:
 * - Pure data structure, no external dependencies
 * - Deterministic behavior
 */

import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { Stat } from '../types/Stat.types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_STAT_CACHE__?: boolean;
    __TRIGGER_STAT_CACHE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_STAT_CACHE__ ?? false;

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// ==========================================
let _debugInstance: StatCache | null = null;

DataflowServiceRegistry.registerTriggerCallback('ecs-stat-cache', () => {
    console.log('[StatCache] 🎯 TRIGGERED - Module State:', {
        timestamp: new Date().toISOString(),
        moduleLoaded: true,
        debugInstanceExists: _debugInstance !== null,
        cacheSize: _debugInstance?.size() ?? 0,
        maxSize: _debugInstance?.getMaxSize() ?? 'N/A',
        accessOrderLength: _debugInstance?.getAccessOrderLength() ?? 0,
        sampleKeys: _debugInstance?.keys().slice(0, 5) ?? []
    });
});

DataflowServiceRegistry.registerExampleCallback('ecs-stat-cache', async () => {
    console.log('[StatCache] 🧪 EXAMPLE FLOW - LRU Cache Test');
    
    const testCache = new StatCache(3); // Small cache for testing
    
    // Step 1: Add 3 items
    const mockStat = (key: string): Stat => ({
        entityId: 'test-entity',
        key,
        baseValue: 100,
        finalValue: 100,
        isDerived: false,
        modifiers: [],
        lastCalculated: new Date()
    });
    
    testCache.set('stat-a', mockStat('stat-a'));
    testCache.set('stat-b', mockStat('stat-b'));
    testCache.set('stat-c', mockStat('stat-c'));
    console.log('[StatCache] 🧪 Step 1: Added 3 items:', testCache.keys());
    
    // Step 2: Access stat-a to make it recently used
    testCache.get('stat-a');
    console.log('[StatCache] 🧪 Step 2: Accessed stat-a (now most recent)');
    
    // Step 3: Add stat-d → should evict stat-b (oldest unused)
    testCache.set('stat-d', mockStat('stat-d'));
    console.log('[StatCache] 🧪 Step 3: Added stat-d, evicted oldest:', {
        remaining: testCache.keys(),
        hasStatB: testCache.get('stat-b') !== undefined
    });
    
    // Step 4: Verify LRU order
    console.log('[StatCache] 🧪 Step 4: Final state:', {
        size: testCache.size(),
        keys: testCache.keys()
    });
    
    console.log('[StatCache] ✅ EXAMPLE FLOW COMPLETE');
});

/**
 * StatCache - LRU Cache for stat values
 * 
 * @example
 * ```typescript
 * const cache = new StatCache(500);
 * cache.set('entity-123:health', statObject);
 * const stat = cache.get('entity-123:health'); // Returns stat, moves to front
 * cache.delete('entity-123:health'); // Remove specific entry
 * cache.clear(); // Remove all entries
 * ```
 */
export class StatCache {
    private cache: Map<string, Stat>;
    private accessOrder: string[];
    private maxSize: number;

    constructor(maxSize: number = 500) {
        this.cache = new Map();
        this.accessOrder = [];
        this.maxSize = maxSize;
        
        // Store reference for debug triggers
        _debugInstance = this;
        
        if (DEBUG()) console.log(`[StatCache] Initialized with maxSize: ${maxSize}`);
    }

    /**
     * Get a cached stat value
     * Moves the key to the end of the access order (most recently used)
     * 
     * @param key - Cache key (e.g., 'entity-123:health')
     * @returns Cached Stat or undefined if not found
     */
    get(key: string): Stat | undefined {
        const value = this.cache.get(key);
        if (value) {
            // Move to end (most recently used)
            this.accessOrder = this.accessOrder.filter(k => k !== key);
            this.accessOrder.push(key);
            
            if (DEBUG()) console.log(`[StatCache] Cache HIT: ${key}`);
        } else {
            if (DEBUG()) console.log(`[StatCache] Cache MISS: ${key}`);
        }
        return value;
    }

    /**
     * Set a cached stat value
     * Evicts the oldest entry if cache is at capacity
     * 
     * @param key - Cache key (e.g., 'entity-123:health')
     * @param value - Stat to cache
     */
    set(key: string, value: Stat): void {
        // Remove if exists (to update access order)
        this.delete(key);

        // Add to cache
        this.cache.set(key, value);
        this.accessOrder.push(key);

        // Evict oldest if over limit
        if (this.cache.size > this.maxSize) {
            const oldest = this.accessOrder.shift();
            if (oldest) {
                this.cache.delete(oldest);
                if (DEBUG()) console.log(`[StatCache] Evicted oldest: ${oldest}`);
            }
        }
        
        if (DEBUG()) console.log(`[StatCache] Set: ${key}, size: ${this.cache.size}`);
    }

    /**
     * Delete a cached entry
     * 
     * @param key - Cache key to remove
     */
    delete(key: string): void {
        const existed = this.cache.has(key);
        this.cache.delete(key);
        this.accessOrder = this.accessOrder.filter(k => k !== key);
        
        if (DEBUG() && existed) console.log(`[StatCache] Deleted: ${key}`);
    }

    /**
     * Get all cache keys
     * 
     * @returns Array of all cached keys
     */
    keys(): string[] {
        return Array.from(this.cache.keys());
    }

    /**
     * Clear all cached entries
     */
    clear(): void {
        const previousSize = this.cache.size;
        this.cache.clear();
        this.accessOrder = [];
        
        if (DEBUG()) console.log(`[StatCache] Cleared ${previousSize} entries`);
    }

    /**
     * Get current cache size
     * 
     * @returns Number of cached entries
     */
    size(): number {
        return this.cache.size;
    }
    
    /**
     * Get max cache size (for debug triggers)
     */
    getMaxSize(): number {
        return this.maxSize;
    }
    
    /**
     * Get access order length (for debug triggers)
     */
    getAccessOrderLength(): number {
        return this.accessOrder.length;
    }
}
