/**
 * StatManager Refactoring - Basic Tests (Phase 1.2)
 * 
 * Simplified tests focusing on core refactoring features:
 * - Factory Pattern (forMod)
 * - Mod Isolation
 * - Backward Compatibility (getInstance)
 */

import { StatManager } from '../../src/core/ecs/StatManager';
import type { StatDefinition } from '../../src/core/ecs/types/Stat.types';

// Helper to create minimal valid StatDefinition
const stat = (key: string, value: number = 0, category: 'attribute' | 'combat' | 'resource' | 'custom' = 'custom'): StatDefinition => ({
    key,
    displayName: key.charAt(0).toUpperCase() + key.slice(1),
    description: `Test stat: ${key}`,
    defaultValue: value,
    isDerived: false,
    category
});

describe('StatManager Phase 1.2 - Basic Tests', () => {
    describe('Factory Pattern', () => {
        test('forMod() creates separate instances per modId', () => {
            const rpg = StatManager.forMod('rpg');
            const city = StatManager.forMod('city');

            expect(rpg).not.toBe(city);
            expect(rpg).toBeInstanceOf(StatManager);
        });

        test('forMod() returns same instance for same modId', () => {
            const a = StatManager.forMod('mod-a');
            const b = StatManager.forMod('mod-a');

            expect(a).toBe(b);
        });
    });

    describe('Backward Compatibility', () => {
        test('getInstance() still works', () => {
            const instance = StatManager.getInstance();
            expect(instance).toBeInstanceOf(StatManager);
        });

        test('getInstance() is separate from mod instances', () => {
            const global = StatManager.getInstance();
            const mod = StatManager.forMod('test');

            expect(global).not.toBe(mod);
        });
    });

    describe('Template Loading', () => {
        test('loadSchemaFromTemplate() rejects for global instance', async () => {
            const global = StatManager.getInstance();

            await expect(
                global.loadSchemaFromTemplate('test-template')
            ).rejects.toThrow('Cannot load template schema for global instance');
        });

        test('loadSchemaFromTemplate() returns 0 when DB disabled', async () => {
            const rpg = StatManager.forMod('test-rpg');
            const count = await rpg.loadSchemaFromTemplate('char-template');

            // With USE_REMOTE_DB = false, should return 0
            expect(count).toBe(0);
        });

        test('createEntityStats() rejects for global instance', async () => {
            const global = StatManager.getInstance();

            await expect(
                global.createEntityStats('entity-1', 'test-template')
            ).rejects.toThrow('Cannot create entity stats for global instance');
        });
    });

    describe('Mod Isolation - Stat Definitions', () => {
        test('different mods have separate stat registries', async () => {
            const rpg = StatManager.forMod('rpg-isolated');
            const city = StatManager.forMod('city-isolated');

            await rpg.registerStatDefinition(stat('strength', 10, 'attribute'), 'rpg-template');
            await city.registerStatDefinition(stat('population', 1000, 'resource'), 'city-template');

            expect(rpg.getStatDefinition('strength')).toBeDefined();
            expect(rpg.getStatDefinition('population')).toBeUndefined();

            expect(city.getStatDefinition('population')).toBeDefined();
            expect(city.getStatDefinition('strength')).toBeUndefined();
        });

        test('same stat key in different mods is independent', async () => {
            const rpg = StatManager.forMod('rpg-health');
            const city = StatManager.forMod('city-health');

            await rpg.registerStatDefinition(stat('health', 100, 'resource'), 'rpg');
            await city.registerStatDefinition(stat('health', 500, 'resource'), 'city');

            const rpgDef = rpg.getStatDefinition('health');
            const cityDef = city.getStatDefinition('health');

            expect(rpgDef?.defaultValue).toBe(100);
            expect(cityDef?.defaultValue).toBe(500);
        });
    });
});
