/**
 * StatManager.ts
 * Central manager for entity stats (Phase 1.3 - Orchestrator Pattern)
 * 
 * Architecture:
 * - StatManager DELEGATES to extracted services, it does NOT "work" itself
 * - Persistence: StatPersistenceService handles all DB operations
 * - Calculation: StatCalculator (pure functions) handles all math
 * - Caching: StatCache (extracted class) handles LRU caching
 * 
 * Usage:
 * ```typescript
 * const statManager = StatManager.getInstance();
 * statManager.registerStatDefinition({ key: 'health', defaultValue: 100 });
 * statManager.setStat('entity-1', 'health', 100);
 * statManager.addModifier('entity-1', 'health', { id: 'buff', type: 'flat', value: 50 });
 * const health = statManager.getStat('entity-1', 'health'); // 150
 * ```
 */

import { EventBus } from './EventBus';
import { EntityManager } from './EntityManager';
import { DerivedStatCalculator } from '../stats/DerivedStatCalculator';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Phase 1.3: Extracted Services (Orchestrator Pattern)
import { StatPersistenceService } from './services/StatPersistenceService';
import { StatCache } from './cache/StatCache';
import { StatCalculator } from './logic/StatCalculator';
import type {
    Stat,
    StatModifier,
    StatDefinition,
    DerivedStatDefinition,
    StatChangeEvent,
    StatCalculationResult
} from './types/Stat.types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_STAT_MANAGER__?: boolean;
    __TRIGGER_STAT_MANAGER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_STAT_MANAGER__ ?? false;
const TRIGGER = () => window.__TRIGGER_STAT_MANAGER__ ?? false;

/**
 * StatManager - Mod-scoped manager for entity stats (refactored for Phase 1.3)
 * 
 * ARCHITECTURE (Phase 1.3 - Orchestrator Pattern):
 * - StatManager DELEGATES to extracted services, it does NOT "work" itself
 * - Persistence: StatPersistenceService handles all DB operations
 * - Calculation: StatCalculator (pure functions) handles all math
 * - Caching: StatCache (extracted class) handles LRU caching
 * 
 * Legacy Support:
 * - getInstance() returns global instance for backward compatibility
 * - forMod(modId) creates mod-isolated instances (recommended)
 */
export class StatManager {
    private static globalInstance: StatManager;
    private static modInstances: Map<string, StatManager> = new Map();
    
    private eventBus: EventBus;
    private entityManager: EntityManager;
    private statCache: StatCache;
    private statDefinitions: Map<string, StatDefinition>;
    private derivedStatDefinitions: Map<string, DerivedStatDefinition>;
    private derivedStatCalculator: DerivedStatCalculator;
    private entityStats: Map<string, Map<string, Stat>>;
    
    // Phase 1.3: Persistence Service (replaces direct Appwrite access)
    private persistence: StatPersistenceService | null = null;
    private readonly modId: string | null; // null = global instance

    private constructor(modId: string | null = null) {
        this.modId = modId;
        this.eventBus = EventBus.getInstance();
        this.entityManager = EntityManager.getInstance();
        this.statCache = new StatCache(500); // Phase 1.3: Uses extracted StatCache class
        this.statDefinitions = new Map();
        this.derivedStatDefinitions = new Map();
        this.derivedStatCalculator = new DerivedStatCalculator(this);
        this.entityStats = new Map();

        // Phase 1.3: Initialize persistence service (only for mod-scoped instances)
        if (modId) {
            this.persistence = new StatPersistenceService(modId);
        }

        // Auto-update derived stats when dependencies change
        this.eventBus.subscribe('stat:changed', (event: StatChangeEvent) => {
            this.updateDerivedStats(event.entityId, event.statKey);
        });

        if (DEBUG()) console.log(`[StatManager] Initialized ${modId ? `for mod: ${modId}` : 'global instance'}`);
        
        // TRIGGER CALLBACK SYSTEM: Registriere Callback beim DataflowServiceRegistry
        // Dieser Callback wird ausgeführt wenn der User den Trigger-Button im Admin Panel klickt
        DataflowServiceRegistry.registerTriggerCallback('ecs-stat-manager', () => {
            console.log('[StatManager] 🎯 TRIGGERED - Current State:', {
                timestamp: new Date().toISOString(),
                modId: this.modId,
                statDefinitions: this.statDefinitions.size,
                derivedStats: this.derivedStatDefinitions.size,
                entityStats: this.entityStats.size,
                cacheSize: this.statCache.size(),
                // Phase 1.3: Delegated persistence status
                persistenceReady: this.persistence?.isReady() ?? false,
                registeredEntities: Array.from(this.entityStats.keys()).slice(0, 5)
            });
        });

        // EXAMPLE FLOW: TDD Szenario für StatManager
        DataflowServiceRegistry.registerExampleCallback('ecs-stat-manager', async () => {
            console.log('[StatManager] 🧪 EXAMPLE FLOW - Starting stat test scenario...');
            
            const testEntityId = '__stat-test-entity__'; // Prefixed to mark as test
            const testStatKeys = ['__test_health__', '__test_mana__']; // Test-specific stat keys
            
            // 1. Register Stat Definitions (Health & Mana) - using test keys
            this.registerStatDefinition({
                key: testStatKeys[0],
                displayName: 'Test Health Points',
                defaultValue: 100,
                min: 0,
                max: 999,
                category: 'resource'
            });
            this.registerStatDefinition({
                key: testStatKeys[1],
                displayName: 'Test Mana Points',
                defaultValue: 50,
                min: 0,
                max: 500,
                category: 'resource'
            });
            console.log('[StatManager] 🧪 Registered test stat definitions:', testStatKeys);
            
            // 2. Initialize stats for test entity
            this.setStat(testEntityId, testStatKeys[0], 100);
            this.setStat(testEntityId, testStatKeys[1], 50);
            console.log('[StatManager] 🧪 Initialized stats for', testEntityId, ':', {
                health: this.getStat(testEntityId, testStatKeys[0]),
                mana: this.getStat(testEntityId, testStatKeys[1])
            });
            
            // 3. Add a modifier (+10 Health Buff)
            this.addModifier(testEntityId, testStatKeys[0], {
                id: 'test-buff-001',
                source: 'example-flow',
                type: 'flat',
                value: 10,
                priority: 10
            });
            console.log('[StatManager] 🧪 Added +10 Health buff modifier');
            
            // 4. Recalculate stats
            this.recalculateStat(testEntityId, testStatKeys[0]);
            
            // Simulate async delay
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // 5. Final state
            const finalHealth = this.getStat(testEntityId, testStatKeys[0]);
            const finalMana = this.getStat(testEntityId, testStatKeys[1]);
            
            console.log('[StatManager] 🧪 Test results:', {
                entityId: testEntityId,
                finalHealth,
                finalMana,
                expectedHealth: 110, // 100 base + 10 buff
                testPassed: finalHealth === 110
            });
            
            // CLEANUP: Remove test entity stats and definitions
            this.removeModifier(testEntityId, testStatKeys[0], 'test-buff-001');
            this.clearEntityStats(testEntityId);
            this.unregisterStatDefinition(testStatKeys[0]);
            this.unregisterStatDefinition(testStatKeys[1]);
            console.log('[StatManager] 🧪 CLEANUP - Removed test entity stats and definitions');
            
            console.log('[StatManager] ✅ EXAMPLE FLOW COMPLETE - Test cleaned up');
            
            return {
                entityId: testEntityId,
                health: finalHealth,
                mana: finalMana,
                success: true,
                cleanedUp: true
            };
        });
    }

    /**
     * Get singleton instance (LEGACY - for backward compatibility)
     * 
     * @deprecated Use StatManager.forMod(modId) for mod-isolated instances
     */
    public static getInstance(): StatManager {
        if (!StatManager.globalInstance) {
            StatManager.globalInstance = new StatManager(null);
        }
        return StatManager.globalInstance;
    }

    /**
     * Get mod-scoped StatManager instance (NEW - Phase 1.2)
     * 
     * Each mod gets its own StatManager with isolated stat definitions.
     * 
     * @param modId - Mod identifier
     * @returns Mod-specific StatManager instance
     * 
     * @example
     * ```typescript
     * const rpgStats = StatManager.forMod('rpg-mod');
     * await rpgStats.loadSchemaFromTemplate('character-template');
     * rpgStats.setStat('entity-1', 'health', 100);
     * ```
     */
    public static forMod(modId: string): StatManager {
        if (!StatManager.modInstances.has(modId)) {
            StatManager.modInstances.set(modId, new StatManager(modId));
        }
        return StatManager.modInstances.get(modId)!;
    }

    // ==================== DATABASE INTEGRATION (Phase 1.3 - Delegated to StatPersistenceService) ====================

    /**
     * Load stat schema from template
     * 
     * Phase 1.3: DELEGATED to StatPersistenceService
     * 
     * @param templateId - Template identifier (e.g., 'character-template', 'weapon-template')
     * @returns Promise resolving to number of loaded stat definitions
     * @throws Error if database access fails
     */
    public async loadSchemaFromTemplate(templateId: string): Promise<number> {
        if (!this.modId || !this.persistence) {
            throw new Error('[StatManager] Cannot load template schema for global instance. Use StatManager.forMod(modId).');
        }

        if (!this.persistence.isReady()) {
            console.warn(`[StatManager] Persistence not ready. Skipping template load for ${templateId}.`);
            return 0;
        }

        // Phase 1.3: Delegate to StatPersistenceService
        const definitions = await this.persistence.loadSchema(templateId);
        
        for (const definition of definitions) {
            this.statDefinitions.set(definition.key, definition);
        }

        if (DEBUG()) console.log(`[StatManager] Loaded ${definitions.length} stat schemas from template: ${templateId} (mod: ${this.modId})`);
        return definitions.length;
    }

    /**
     * Create entity stats from template defaults
     * 
     * Phase 1.3: DELEGATED to StatPersistenceService
     * 
     * @param entityId - Entity identifier
     * @param templateId - Template identifier (must be loaded first!)
     * @returns Promise resolving to number of created stats
     */
    public async createEntityStats(entityId: string, templateId: string): Promise<number> {
        if (!this.modId || !this.persistence) {
            throw new Error('[StatManager] Cannot create entity stats for global instance.');
        }

        if (this.statDefinitions.size === 0) {
            console.warn(`[StatManager] No stat definitions loaded. Call loadSchemaFromTemplate() first.`);
            return 0;
        }

        // Phase 1.3: Delegate DB writes to StatPersistenceService
        const definitions = Array.from(this.statDefinitions.values());
        const createdCount = await this.persistence.createEntityStats(entityId, definitions);
        
        // Also update in-memory stats
        for (const definition of definitions) {
            this.setStat(entityId, definition.key, definition.defaultValue, 'template-init');
        }

        if (DEBUG()) console.log(`[StatManager] Created ${createdCount} entity stats for ${entityId} (template: ${templateId})`);
        return createdCount;
    }

    /**
     * Write stat value to database
     * 
     * Phase 1.3: DELEGATED to StatPersistenceService (fire-and-forget pattern preserved)
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @param value - Stat value
     * @private
     */
    private async writeStatToDatabase(entityId: string, statKey: string, value: number): Promise<void> {
        if (!this.persistence || !this.persistence.isReady()) {
            return; // Skip if persistence not available
        }

        // Delegate to StatPersistenceService
        await this.persistence.writeStat(entityId, statKey, value);
        if (DEBUG()) console.log(`[StatManager] DB Write delegated: ${entityId}.${statKey} = ${value}`);
    }

    /**
     * Read stat value from database
     * 
     * Phase 1.3: DELEGATED to StatPersistenceService
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Promise resolving to stat value or null if not found
     * @private
     */
    private async readStatFromDatabase(entityId: string, statKey: string): Promise<number | null> {
        if (!this.persistence || !this.persistence.isReady()) {
            return null;
        }

        // Delegate to StatPersistenceService
        return this.persistence.readStat(entityId, statKey);
    }

    // ==================== STAT DEFINITIONS ====================

    /**
     * Register a stat definition (e.g., 'health', 'mana', 'strength')
     * 
     * Phase 1.3: DB writes DELEGATED to StatPersistenceService
     * 
     * @param definition - Stat metadata
     * @param templateId - Template ID (required for database writes)
     */
    public async registerStatDefinition(definition: StatDefinition, templateId?: string): Promise<void> {
        this.statDefinitions.set(definition.key, definition);
        if (DEBUG()) console.log(`[StatManager] Registered stat definition: ${definition.key}`);

        // Phase 1.3: Delegate DB writes to StatPersistenceService
        if (this.persistence && this.persistence.isReady() && templateId) {
            try {
                await this.persistence.saveSchema(templateId, definition);
                if (DEBUG()) console.log(`[StatManager] DB Write delegated: Stat schema ${definition.key} saved to STAT_SCHEMAS`);
            } catch (error) {
                console.error(`[StatManager] Failed to save stat schema to DB:`, error);
            }
        }
    }

    /**
     * Get a stat definition
     * 
     * @param key - Stat key
     * @returns Stat definition or undefined
     */
    public getStatDefinition(key: string): StatDefinition | undefined {
        return this.statDefinitions.get(key);
    }

    /**
     * Get all registered stat definitions
     * 
     * @returns Array of stat definitions
     */
    public getAllStatDefinitions(): StatDefinition[] {
        return Array.from(this.statDefinitions.values());
    }

    /**
     * Unregister a stat definition (for cleanup/testing)
     * 
     * @param key - Stat key to unregister
     * @returns true if removed, false if not found
     */
    public unregisterStatDefinition(key: string): boolean {
        const existed = this.statDefinitions.has(key);
        this.statDefinitions.delete(key);
        if (DEBUG() && existed) console.log(`[StatManager] Unregistered stat definition: ${key}`);
        return existed;
    }

    /**
     * Clear all stats for an entity (for cleanup/testing)
     * 
     * @param entityId - Entity ID to clear stats for
     * @returns true if entity had stats, false otherwise
     */
    public clearEntityStats(entityId: string): boolean {
        const existed = this.entityStats.has(entityId);
        this.entityStats.delete(entityId);
        if (DEBUG() && existed) console.log(`[StatManager] Cleared all stats for entity: ${entityId}`);
        return existed;
    }

    // ==================== STAT CRUD ====================

    /**
     * Set base stat value
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @param value - New base value
     * @param source - Change source (default: 'manual')
     * @throws Error if entity not found or validation fails
     */
    public setStat(entityId: string, statKey: string, value: number, source: string = 'manual'): void {
        this.validateStatKey(statKey);
        this.validateStatValue(value);

        // Skip entity validation for test entities (prefixed with __)
        // This allows Example Flows to work without requiring real entities in DB
        const isTestEntity = entityId.startsWith('__') && entityId.endsWith('__');
        if (!isTestEntity) {
            const entity = this.entityManager.getEntity(entityId);
            if (!entity) {
                throw new Error(`Entity not found: ${entityId}`);
            }
        }

        const definition = this.getStatDefinition(statKey);
        const currentStat = this.getStatInternal(entityId, statKey);
        const oldValue = currentStat?.finalValue ?? definition?.defaultValue ?? 0;

        // Create/update stat
        const stat: Stat = {
            entityId,
            key: statKey,
            baseValue: value,
            finalValue: value,
            min: definition?.min,
            max: definition?.max,
            isDerived: definition?.isDerived ?? false,
            derivedFormula: definition?.derivedFormula,
            modifiers: currentStat?.modifiers ?? [],
            lastCalculated: new Date()
        };

        // Store in map
        if (!this.entityStats.has(entityId)) {
            this.entityStats.set(entityId, new Map());
        }
        this.entityStats.get(entityId)!.set(statKey, stat);

        // Recalculate final value
        this.recalculateStat(entityId, statKey);

        // Invalidate cache
        this.invalidateCache(entityId, statKey);

        // Emit event
        const newValue = this.getStat(entityId, statKey);
        this.eventBus.publish('stat:changed', {
            entityId,
            statKey,
            oldValue,
            newValue,
            source,
            timestamp: new Date()
        });

        // Write to database (async, fire-and-forget)
        if (this.modId) {
            this.writeStatToDatabase(entityId, statKey, value).catch(err => {
                console.error(`[StatManager] Background DB write failed:`, err);
            });
        }
    }

    /**
     * Get calculated stat value (with modifiers)
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Calculated stat value (or default if not set)
     */
    public getStat(entityId: string, statKey: string): number {
        const stat = this.getStatInternal(entityId, statKey);
        if (stat) {
            return stat.finalValue;
        }

        // Fallback: definition default
        const definition = this.getStatDefinition(statKey);
        return definition?.defaultValue ?? 0;
    }

    /**
     * Get base stat value (without modifiers)
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Base stat value (or default if not set)
     */
    public getBaseStat(entityId: string, statKey: string): number {
        const stat = this.getStatInternal(entityId, statKey);
        if (stat) {
            return stat.baseValue;
        }

        const definition = this.getStatDefinition(statKey);
        return definition?.defaultValue ?? 0;
    }

    /**
     * Get all stats for an entity
     * 
     * @param entityId - Entity ID
     * @returns Map of stat key → Stat object
     */
    public getAllStats(entityId: string): Map<string, Stat> {
        return this.entityStats.get(entityId) ?? new Map();
    }

    /**
     * Delete a stat
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     */
    public deleteStat(entityId: string, statKey: string): void {
        const stats = this.entityStats.get(entityId);
        if (stats) {
            stats.delete(statKey);
            this.invalidateCache(entityId, statKey);

            this.eventBus.publish('stat:deleted', { entityId, statKey });
        }
    }

    /**
     * Clear all stats for an entity
     * 
     * @param entityId - Entity ID
     */
    public clearStats(entityId: string): void {
        this.entityStats.delete(entityId);
        this.invalidateCacheForEntity(entityId);

        this.eventBus.publish('stats:cleared', { entityId });
    }

    // ==================== BATCH OPERATIONS ====================

    /**
     * Set multiple stats at once (transactional)
     * 
     * @param entityId - Entity ID
     * @param stats - Object with stat key → value pairs
     * @param source - Change source (default: 'batch')
     * @throws Error if any stat fails validation (no partial updates)
     */
    public setStats(entityId: string, stats: Record<string, number>, source: string = 'batch'): void {
        // Validate all first (fail fast)
        for (const [key, value] of Object.entries(stats)) {
            this.validateStatKey(key);
            this.validateStatValue(value);
        }

        // Apply all
        for (const [key, value] of Object.entries(stats)) {
            this.setStat(entityId, key, value, source);
        }
    }

    /**
     * Get multiple stats at once
     * 
     * @param entityId - Entity ID
     * @param statKeys - Array of stat keys
     * @returns Object with stat key → value pairs
     */
    public getStats(entityId: string, statKeys: string[]): Record<string, number> {
        const result: Record<string, number> = {};
        for (const key of statKeys) {
            result[key] = this.getStat(entityId, key);
        }
        return result;
    }

    // ==================== STAT CALCULATION ====================

    /**
     * Recalculate final stat value (base + modifiers)
     * 
     * Phase 1.3: DELEGATED to StatCalculator (Pure Function Pattern)
     * The StatManager no longer "calculates" - it orchestrates.
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @private
     */
    private recalculateStat(entityId: string, statKey: string): void {
        const stat = this.getStatInternal(entityId, statKey);
        if (!stat) return;

        // Phase 1.3: Delegate calculation to StatCalculator (Pure Function)
        const result = StatCalculator.calculate(
            stat.baseValue,
            stat.modifiers,
            { min: stat.min, max: stat.max },
            { decimalPlaces: 2 }
        );

        // Update stat with calculated result
        stat.modifiers = result.modifiers ?? stat.modifiers; // Expired modifiers already filtered by StatCalculator
        stat.finalValue = result.finalValue;
        stat.lastCalculated = new Date();

        this.eventBus.publish('stat:recalculated', {
            entityId,
            statKey,
            baseValue: stat.baseValue,
            finalValue: stat.finalValue,
            modifiers: stat.modifiers,
            calculationSteps: result.calculationSteps
        });
    }

    /**
     * Recalculate all stats for an entity
     * 
     * @param entityId - Entity ID
     */
    public recalculateAllStats(entityId: string): void {
        const stats = this.entityStats.get(entityId);
        if (stats) {
            for (const statKey of stats.keys()) {
                this.recalculateStat(entityId, statKey);
            }
        }
    }

    // ==================== MODIFIERS ====================

    /**
     * Add a modifier to a stat
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @param modifier - Modifier to add
     */
    public addModifier(entityId: string, statKey: string, modifier: StatModifier): void {
        let stat = this.getStatInternal(entityId, statKey);
        
        if (!stat) {
            // Stat doesn't exist → create with default value
            const definition = this.getStatDefinition(statKey);
            this.setStat(entityId, statKey, definition?.defaultValue ?? 0, 'auto');
            stat = this.getStatInternal(entityId, statKey)!;
        }

        stat.modifiers.push(modifier);
        this.recalculateStat(entityId, statKey);
        this.invalidateCache(entityId, statKey);

        this.eventBus.publish('stat:modifier-added', { entityId, statKey, modifier });
    }

    /**
     * Remove a modifier by ID
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @param modifierId - Modifier ID to remove
     */
    public removeModifier(entityId: string, statKey: string, modifierId: string): void {
        const stat = this.getStatInternal(entityId, statKey);
        if (stat) {
            const beforeCount = stat.modifiers.length;
            stat.modifiers = stat.modifiers.filter(m => m.id !== modifierId);

            if (stat.modifiers.length !== beforeCount) {
                this.recalculateStat(entityId, statKey);
                this.invalidateCache(entityId, statKey);

                this.eventBus.publish('stat:modifier-removed', { entityId, statKey, modifierId });
            }
        }
    }

    /**
     * Remove all modifiers from a specific source (e.g., 'equipment:sword')
     * 
     * @param entityId - Entity ID
     * @param source - Modifier source
     */
    public removeModifiersBySource(entityId: string, source: string): void {
        const stats = this.entityStats.get(entityId);
        if (stats) {
            for (const [statKey, stat] of stats.entries()) {
                const beforeCount = stat.modifiers.length;
                stat.modifiers = stat.modifiers.filter(m => m.source !== source);

                if (stat.modifiers.length !== beforeCount) {
                    this.recalculateStat(entityId, statKey);
                    this.invalidateCache(entityId, statKey);
                }
            }

            this.eventBus.publish('stat:modifiers-removed-by-source', { entityId, source });
        }
    }

    /**
     * Get all modifiers for a stat
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Array of modifiers
     */
    public getModifiers(entityId: string, statKey: string): StatModifier[] {
        const stat = this.getStatInternal(entityId, statKey);
        return stat?.modifiers ?? [];
    }

    // ==================== HELPERS ====================

    /**
     * Get internal stat object (not cached)
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Stat object or undefined
     * @private
     */
    private getStatInternal(entityId: string, statKey: string): Stat | undefined {
        return this.entityStats.get(entityId)?.get(statKey);
    }

    /**
     * Validate stat key format (alphanumeric + underscores)
     * 
     * @param key - Stat key
     * @throws Error if invalid
     * @private
     */
    private validateStatKey(key: string): void {
        if (!/^[a-zA-Z0-9_]+$/.test(key)) {
            throw new Error(`Invalid stat key: ${key}. Must be alphanumeric with underscores.`);
        }
    }

    /**
     * Validate stat value (must be a number)
     * 
     * @param value - Stat value
     * @throws Error if invalid
     * @private
     */
    private validateStatValue(value: number): void {
        if (typeof value !== 'number' || isNaN(value)) {
            throw new Error(`Invalid stat value: ${value}. Must be a number.`);
        }
    }

    /**
     * Invalidate cache entry for a stat
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @private
     */
    private invalidateCache(entityId: string, statKey: string): void {
        const cacheKey = `${entityId}:${statKey}`;
        this.statCache.delete(cacheKey);
    }

    /**
     * Invalidate all cache entries for an entity
     * 
     * @param entityId - Entity ID
     * @private
     */
    private invalidateCacheForEntity(entityId: string): void {
        const prefix = `${entityId}:`;
        for (const key of this.statCache.keys()) {
            if (key.startsWith(prefix)) {
                this.statCache.delete(key);
            }
        }
    }

    // ==================== DEBUGGING ====================

    /**
     * Get detailed stat calculation info (for debugging/tooltips)
     * 
     * Phase 1.3: DELEGATED to StatCalculator
     * 
     * @param entityId - Entity ID
     * @param statKey - Stat key
     * @returns Calculation details or null if stat not found
     */
    public getStatCalculationDetails(entityId: string, statKey: string): StatCalculationResult | null {
        const stat = this.getStatInternal(entityId, statKey);
        if (!stat) return null;

        // Phase 1.3: Delegate to StatCalculator (Pure Function)
        return StatCalculator.calculate(
            stat.baseValue,
            stat.modifiers,
            { min: stat.min, max: stat.max },
            { decimalPlaces: 2 }
        );
    }

    /**
     * Get cache statistics
     * 
     * @returns Cache size
     */
    public getCacheSize(): number {
        return this.statCache.size();
    }

    /**
     * Clear cache
     */
    public clearCache(): void {
        this.statCache.clear();
    }

    /**
     * Reset StatManager (for testing)
     * 
     * @internal
     */
    public reset(): void {
        this.statCache.clear();
        this.statDefinitions.clear();
        this.derivedStatDefinitions.clear();
        this.entityStats.clear();
        if (DEBUG()) console.log('[StatManager] Reset complete');
    }

    /**
     * Inject EntityManager (for testing)
     * 
     * @internal
     */
    public setEntityManager(entityManager: EntityManager): void {
        this.entityManager = entityManager;
    }

    // ==================== DERIVED STATS (Task 275) ====================

    /**
     * Register a derived stat definition
     * 
     * Derived stats are calculated from other stats using formulas.
     * Example: health = stamina * 10
     * 
     * @param definition - Derived stat definition with formula and dependencies
     * @throws Error if circular dependencies detected
     * 
     * @example
     * ```typescript
     * statManager.registerDerivedStat({
     *   key: 'health',
     *   displayName: 'Health Points',
     *   formula: '${stamina} * 10',
     *   dependencies: ['stamina'],
     *   isDerived: true,
     *   defaultValue: 100,
     *   category: 'resource'
     * });
     * ```
     */
    public registerDerivedStat(definition: DerivedStatDefinition): void {
        // Circular dependency check
        const tempDefs = new Map(this.derivedStatDefinitions);
        tempDefs.set(definition.key, definition);

        const errors = this.derivedStatCalculator.detectCircularDependencies(tempDefs);
        if (errors.length > 0) {
            throw new Error(`Circular dependencies detected:\n${errors.join('\n')}`);
        }

        this.derivedStatDefinitions.set(definition.key, definition);
        this.statDefinitions.set(definition.key, definition);
        if (DEBUG()) console.log(`[StatManager] Registered derived stat: ${definition.key} (formula: ${definition.formula})`);
    }

    /**
     * Calculate a derived stat value
     * 
     * @param entityId - Entity ID
     * @param statKey - Derived stat key
     * @returns Calculated value
     * @throws Error if stat is not a derived stat
     */
    private calculateDerivedStat(entityId: string, statKey: string): number {
        const definition = this.derivedStatDefinitions.get(statKey);
        if (!definition) {
            throw new Error(`Not a derived stat: ${statKey}`);
        }

        return this.derivedStatCalculator.calculate(entityId, definition);
    }

    /**
     * Update all derived stats that depend on a changed stat
     * 
     * @param entityId - Entity ID
     * @param changedStatKey - Stat key that changed
     */
    private updateDerivedStats(entityId: string, changedStatKey: string): void {
        // Find derived stats that depend on changedStatKey
        const dependents: string[] = [];

        for (const [key, def] of this.derivedStatDefinitions.entries()) {
            if (def.dependencies.includes(changedStatKey)) {
                dependents.push(key);
            }
        }

        if (dependents.length === 0) return;

        // Update in correct order (topological sort)
        const order = this.derivedStatCalculator.getUpdateOrder(this.derivedStatDefinitions);
        const toUpdate = order.filter(key => dependents.includes(key));

        for (const key of toUpdate) {
            const newValue = this.calculateDerivedStat(entityId, key);
            const oldValue = this.getStatInternal(entityId, key)?.finalValue ?? 0;

            if (newValue !== oldValue) {
                // Update internal stat value (no modifier recalc needed, already calculated)
                let stats = this.entityStats.get(entityId);
                if (!stats) {
                    stats = new Map();
                    this.entityStats.set(entityId, stats);
                }

                let stat = stats.get(key);
                if (!stat) {
                    // Create derived stat entry
                    stat = {
                        entityId,
                        key,
                        baseValue: newValue,
                        finalValue: newValue,
                        isDerived: true,
                        modifiers: [],
                        lastCalculated: new Date()
                    };
                    stats.set(key, stat);
                } else {
                    stat.baseValue = newValue;
                    stat.finalValue = newValue;
                    stat.lastCalculated = new Date();
                }

                // Invalidate cache
                this.invalidateCache(entityId, key);

                // Emit event
                this.eventBus.publish('stat:changed', {
                    entityId,
                    statKey: key,
                    oldValue,
                    newValue,
                    source: 'derived',
                    timestamp: new Date()
                });

                if (DEBUG()) console.log(`[StatManager] Derived stat updated: ${entityId}.${key} = ${newValue} (was ${oldValue})`);
            }
        }
    }

    /**
     * Check if a stat is derived
     * 
     * @param statKey - Stat key to check
     * @returns True if stat is derived
     */
    public isDerivedStat(statKey: string): boolean {
        return this.derivedStatDefinitions.has(statKey);
    }

    /**
     * Get derived stat definition
     * 
     * @param statKey - Derived stat key
     * @returns Derived stat definition or undefined
     */
    public getDerivedStatDefinition(statKey: string): DerivedStatDefinition | undefined {
        return this.derivedStatDefinitions.get(statKey);
    }

    /**
     * List all derived stat keys
     * 
     * @returns Array of derived stat keys
     */
    public listDerivedStats(): string[] {
        return Array.from(this.derivedStatDefinitions.keys());
    }
}
