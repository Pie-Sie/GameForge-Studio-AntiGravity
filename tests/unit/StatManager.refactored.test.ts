/**
 * StatManager Refactoring Tests (Phase 1.2)
 * 
 * Tests for:
 * - Factory Pattern: StatManager.forMod(modId)
 * - Mod Isolation: Different mods have separate stat definitions
 * - Database Integration: loadSchemaFromTemplate(), createEntityStats()
 * - Backward Compatibility: getInstance() still works
 */

import { StatManager } from '../../src/core/ecs/StatManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import { EntityManager } from '../../src/core/ecs/EntityManager';

// Helper to create StatDefinition with required fields
const createStatDef = (partial: Partial<StatDefinition> & { key: string; displayName: string; defaultValue: number }): StatDefinition => ({
    description: partial.description || `Description for ${partial.displayName}`,
    isDerived: partial.isDerived ?? false,
    category: partial.category || 'custom',
    ...partial
} as StatDefinition);

describe('StatManager Refactoring (Phase 1.2)', () => {
    let eventBus: EventBus;
    let entityManager: EntityManager;

    beforeAll(() => {
        // Get singletons once
        eventBus = EventBus.getInstance();
        entityManager = EntityManager.getInstance();
    });

    describe('Factory Pattern - StatManager.forMod()', () => {
        test('should create separate instances for different mods', () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const cityStats = StatManager.forMod('city-builder-mod');

            expect(rpgStats).not.toBe(cityStats);
            expect(rpgStats).toBeInstanceOf(StatManager);
            expect(cityStats).toBeInstanceOf(StatManager);
        });

        test('should return same instance for same modId', () => {
            const instance1 = StatManager.forMod('rpg-mod');
            const instance2 = StatManager.forMod('rpg-mod');

            expect(instance1).toBe(instance2);
        });

        test('should isolate stat definitions between mods', () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const cityStats = StatManager.forMod('city-builder-mod');

            // Register different stats in each mod
            rpgStats.registerStatDefinition({
                key: 'strength',
                displayName: 'Strength',
                defaultValue: 10,
                category: 'attribute'
            });

            cityStats.registerStatDefinition({
                key: 'population',
                displayName: 'Population',
                defaultValue: 1000,
                category: 'resource'
            });

            // Verify isolation
            expect(rpgStats.getStatDefinition('strength')).toBeDefined();
            expect(rpgStats.getStatDefinition('population')).toBeUndefined();

            expect(cityStats.getStatDefinition('population')).toBeDefined();
            expect(cityStats.getStatDefinition('strength')).toBeUndefined();
        });

        test('should isolate entity stats between mods', () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const cityStats = StatManager.forMod('city-builder-mod');

            rpgStats.registerStatDefinition({
                key: 'health',
                displayName: 'Health',
                defaultValue: 100,
                category: 'resource'
            });

            cityStats.registerStatDefinition({
                key: 'health',
                displayName: 'Building Health',
                defaultValue: 500,
                category: 'resource'
            });

            // Set stats
            rpgStats.setStat('test-entity-1', 'health', 100);
            cityStats.setStat('test-entity-1', 'health', 500);

            // Verify values are isolated
            expect(rpgStats.getStat('test-entity-1', 'health')).toBe(100);
            expect(cityStats.getStat('test-entity-1', 'health')).toBe(500);
        });
    });

    describe('Backward Compatibility - getInstance()', () => {
        test('should still work as singleton', () => {
            const instance1 = StatManager.getInstance();
            const instance2 = StatManager.getInstance();

            expect(instance1).toBe(instance2);
            expect(instance1).toBeInstanceOf(StatManager);
        });

        test('should be separate from mod instances', () => {
            const globalInstance = StatManager.getInstance();
            const modInstance = StatManager.forMod('test-mod');

            expect(globalInstance).not.toBe(modInstance);
        });

        test('should work with existing API', () => {
            const statManager = StatManager.getInstance();

            statManager.registerStatDefinition({
                key: 'legacy_stat',
                displayName: 'Legacy Stat',
                defaultValue: 42,
                category: 'test'
            });

            statManager.setStat('test-entity-1', 'legacy_stat', 100);
            expect(statManager.getStat('test-entity-1', 'legacy_stat')).toBe(100);
        });
    });

    describe('Database Integration - loadSchemaFromTemplate()', () => {
        test('should reject if called on global instance', async () => {
            const globalInstance = StatManager.getInstance();

            await expect(
                globalInstance.loadSchemaFromTemplate('character-template')
            ).rejects.toThrow('Cannot load template schema for global instance');
        });

        test('should return 0 when remote DB disabled', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            
            // With USE_REMOTE_DB = false, should skip and return 0
            const count = await rpgStats.loadSchemaFromTemplate('character-template');
            expect(count).toBe(0);
        });

        test('should load stat definitions into memory', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');

            // Manually register stats (simulating DB response)
            await rpgStats.registerStatDefinition({
                key: 'strength',
                displayName: 'Strength',
                defaultValue: 10,
                min: 1,
                max: 100,
                category: 'attribute'
            }, 'character-template');

            await rpgStats.registerStatDefinition({
                key: 'health',
                displayName: 'Health Points',
                defaultValue: 100,
                min: 0,
                max: 999,
                category: 'resource'
            }, 'character-template');

            // Verify loaded
            expect(rpgStats.getStatDefinition('strength')).toBeDefined();
            expect(rpgStats.getStatDefinition('health')).toBeDefined();
            expect(rpgStats.getStatDefinition('strength')?.min).toBe(1);
            expect(rpgStats.getStatDefinition('health')?.max).toBe(999);
        });
    });

    describe('Database Integration - createEntityStats()', () => {
        test('should reject if called on global instance', async () => {
            const globalInstance = StatManager.getInstance();

            await expect(
                globalInstance.createEntityStats('entity-1', 'character-template')
            ).rejects.toThrow('Cannot create entity stats for global instance');
        });

        test('should create stats with default values from template', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');

            // Register stat definitions
            await rpgStats.registerStatDefinition({
                key: 'strength',
                displayName: 'Strength',
                defaultValue: 10,
                category: 'attribute'
            }, 'character-template');

            await rpgStats.registerStatDefinition({
                key: 'health',
                displayName: 'Health',
                defaultValue: 100,
                category: 'resource'
            }, 'character-template');

            // Create entity stats
            const count = await rpgStats.createEntityStats('test-entity-1', 'character-template');
            expect(count).toBe(2);

            // Verify values
            expect(rpgStats.getStat('test-entity-1', 'strength')).toBe(10);
            expect(rpgStats.getStat('test-entity-1', 'health')).toBe(100);
        });

        test('should emit stat:changed events for each created stat', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const events: any[] = [];

            eventBus.subscribe('stat:changed', (event) => {
                events.push(event);
            });

            await rpgStats.registerStatDefinition({
                key: 'strength',
                displayName: 'Strength',
                defaultValue: 10,
                category: 'attribute'
            }, 'character-template');

            await rpgStats.createEntityStats('test-entity-1', 'character-template');

            expect(events.length).toBeGreaterThan(0);
            expect(events[0].entityId).toBe('test-entity-1');
            expect(events[0].source).toBe('template-init');
        });
    });

    describe('Stat Operations with Mod Isolation', () => {
        test('should handle modifiers independently per mod', () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const cityStats = StatManager.forMod('city-builder-mod');

            rpgStats.registerStatDefinition({
                key: 'attack',
                displayName: 'Attack Power',
                defaultValue: 50,
                category: 'combat'
            });

            cityStats.registerStatDefinition({
                key: 'attack',
                displayName: 'Military Strength',
                defaultValue: 1000,
                category: 'military'
            });

            // Set base values
            rpgStats.setStat('test-entity-1', 'attack', 50);
            cityStats.setStat('test-entity-1', 'attack', 1000);

            // Add modifiers
            rpgStats.addModifier('test-entity-1', 'attack', {
                id: 'sword-bonus',
                source: 'equipment:sword',
                type: 'flat',
                value: 25,
                priority: 10
            });

            cityStats.addModifier('test-entity-1', 'attack', {
                id: 'barracks-bonus',
                source: 'building:barracks',
                type: 'percentage',
                value: 50, // +50%
                priority: 10
            });

            // Verify independent calculations
            expect(rpgStats.getStat('test-entity-1', 'attack')).toBe(75); // 50 + 25
            expect(cityStats.getStat('test-entity-1', 'attack')).toBe(1500); // 1000 + 50%
        });

        test('should batch set stats with mod isolation', () => {
            const rpgStats = StatManager.forMod('rpg-mod');

            rpgStats.registerStatDefinition({ key: 'str', displayName: 'Str', defaultValue: 0, category: 'attr' });
            rpgStats.registerStatDefinition({ key: 'dex', displayName: 'Dex', defaultValue: 0, category: 'attr' });
            rpgStats.registerStatDefinition({ key: 'int', displayName: 'Int', defaultValue: 0, category: 'attr' });

            rpgStats.setStats('test-entity-1', {
                str: 15,
                dex: 12,
                int: 18
            }, 'character-creation');

            expect(rpgStats.getStat('test-entity-1', 'str')).toBe(15);
            expect(rpgStats.getStat('test-entity-1', 'dex')).toBe(12);
            expect(rpgStats.getStat('test-entity-1', 'int')).toBe(18);
        });
    });

    describe('Edge Cases', () => {
        test('should handle multiple templates per mod', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');

            // Load character template
            await rpgStats.registerStatDefinition({
                key: 'health',
                displayName: 'Health',
                defaultValue: 100,
                category: 'resource'
            }, 'character-template');

            // Load weapon template (different stats)
            await rpgStats.registerStatDefinition({
                key: 'durability',
                displayName: 'Durability',
                defaultValue: 50,
                category: 'equipment'
            }, 'weapon-template');

            // Both should be available
            expect(rpgStats.getStatDefinition('health')).toBeDefined();
            expect(rpgStats.getStatDefinition('durability')).toBeDefined();
        });

        test('should handle same stat key in different templates', async () => {
            const rpgStats = StatManager.forMod('rpg-mod');

            // Register 'damage' for character
            await rpgStats.registerStatDefinition({
                key: 'damage',
                displayName: 'Base Damage',
                defaultValue: 10,
                category: 'combat'
            }, 'character-template');

            // Register 'damage' for weapon (should overwrite)
            await rpgStats.registerStatDefinition({
                key: 'damage',
                displayName: 'Weapon Damage',
                defaultValue: 50,
                category: 'equipment'
            }, 'weapon-template');

            const definition = rpgStats.getStatDefinition('damage');
            expect(definition?.displayName).toBe('Weapon Damage');
            expect(definition?.defaultValue).toBe(50);
        });

        test('should clear stats independently per mod', () => {
            const rpgStats = StatManager.forMod('rpg-mod');
            const cityStats = StatManager.forMod('city-builder-mod');

            rpgStats.setStat('test-entity-1', 'health', 100);
            cityStats.setStat('test-entity-1', 'population', 5000);

            // Clear rpg stats
            rpgStats.clearStats('test-entity-1');

            // Verify rpg stats cleared, city stats intact
            expect(rpgStats.getStat('test-entity-1', 'health')).toBe(0); // default fallback
            expect(cityStats.getStat('test-entity-1', 'population')).toBe(5000);
        });
    });
});
