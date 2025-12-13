/**
 * StatManager.test.ts
 * Unit tests for StatManager (Task 270)
 * 
 * Test Coverage:
 * - Singleton pattern
 * - Stat definitions (register, get, list)
 * - Stat CRUD (set, get, getBase, getAll, delete, clear)
 * - Batch operations (setStats, getStats)
 * - EventBus integration (stat:changed, stat:recalculated, etc.)
 * - Validation (key format, value type, min/max constraints)
 * - Cache (LRU cache, invalidation)
 * - Modifiers (add, remove, remove by source, calculation)
 * 
 * Total: 24 tests
 */

import { StatManager } from '../../src/core/ecs/StatManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { StatDefinition, StatModifier } from '../../src/core/ecs/types/Stat.types';

describe('StatManager', () => {
    let statManager: StatManager;
    let mockEntityManager: any;
    let eventBus: EventBus;
    let testEntityId: string;

    beforeEach(() => {
        // Get instances
        statManager = StatManager.getInstance();
        eventBus = EventBus.getInstance();

        // Reset state
        statManager.reset();

        // Create mock EntityManager - accepts any entity ID
        testEntityId = 'test-entity-123';
        mockEntityManager = {
            // Mock getEntity to accept any entity ID and return valid entity
            getEntity: jest.fn().mockImplementation((entityId: string) => ({ 
                $id: entityId, 
                name: 'Test Character' 
            })),
            createEntity: jest.fn().mockResolvedValue({ $id: testEntityId }),
            updateEntity: jest.fn().mockResolvedValue({}),
            deleteEntity: jest.fn().mockResolvedValue({})
        };

        // Inject mock
        statManager.setEntityManager(mockEntityManager);
    });

    describe('Singleton Pattern', () => {
        test('getInstance() returns same instance', () => {
            const instance1 = StatManager.getInstance();
            const instance2 = StatManager.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe('Stat Definitions', () => {
        test('should register stat definition', () => {
            const definition: StatDefinition = {
                key: 'health',
                displayName: 'Health Points',
                description: 'Amount of damage you can take',
                defaultValue: 100,
                min: 0,
                max: 999,
                isDerived: false,
                category: 'resource',
                icon: '❤️'
            };

            statManager.registerStatDefinition(definition);
            const retrieved = statManager.getStatDefinition('health');

            expect(retrieved).toEqual(definition);
        });

        test('should retrieve stat definition', () => {
            const definition: StatDefinition = {
                key: 'mana',
                displayName: 'Mana Points',
                description: 'Magic energy',
                defaultValue: 50,
                isDerived: false,
                category: 'resource'
            };

            statManager.registerStatDefinition(definition);
            const retrieved = statManager.getStatDefinition('mana');

            expect(retrieved).toBeDefined();
            expect(retrieved?.key).toBe('mana');
        });

        test('should list all definitions', () => {
            statManager.registerStatDefinition({
                key: 'strength',
                displayName: 'Strength',
                description: 'Physical power',
                defaultValue: 10,
                isDerived: false,
                category: 'attribute'
            });

            statManager.registerStatDefinition({
                key: 'agility',
                displayName: 'Agility',
                description: 'Speed and dexterity',
                defaultValue: 10,
                isDerived: false,
                category: 'attribute'
            });

            const definitions = statManager.getAllStatDefinitions();
            expect(definitions.length).toBeGreaterThanOrEqual(2);
            expect(definitions.some(d => d.key === 'strength')).toBe(true);
            expect(definitions.some(d => d.key === 'agility')).toBe(true);
        });
    });

    describe('Stat CRUD', () => {
        test('should set stat value', () => {
            statManager.setStat(testEntityId, 'health', 100);
            const value = statManager.getStat(testEntityId, 'health');
            expect(value).toBe(100);
        });

        test('should get stat value', () => {
            statManager.setStat(testEntityId, 'mana', 50);
            const value = statManager.getStat(testEntityId, 'mana');
            expect(value).toBe(50);
        });

        test('should get base stat value', () => {
            statManager.setStat(testEntityId, 'strength', 20);
            const baseValue = statManager.getBaseStat(testEntityId, 'strength');
            expect(baseValue).toBe(20);
        });

        test('should return default value if stat not set', () => {
            statManager.registerStatDefinition({
                key: 'wisdom',
                displayName: 'Wisdom',
                description: 'Mental power',
                defaultValue: 15,
                isDerived: false,
                category: 'attribute'
            });

            const value = statManager.getStat(testEntityId, 'wisdom');
            expect(value).toBe(15);
        });

        test('should get all stats', () => {
            statManager.setStat(testEntityId, 'health', 100);
            statManager.setStat(testEntityId, 'mana', 50);
            statManager.setStat(testEntityId, 'stamina', 80);

            const allStats = statManager.getAllStats(testEntityId);
            expect(allStats.size).toBe(3);
            expect(allStats.has('health')).toBe(true);
            expect(allStats.has('mana')).toBe(true);
            expect(allStats.has('stamina')).toBe(true);
        });

        test('should delete stat', () => {
            statManager.setStat(testEntityId, 'health', 100);
            expect(statManager.getStat(testEntityId, 'health')).toBe(100);

            statManager.deleteStat(testEntityId, 'health');
            const allStats = statManager.getAllStats(testEntityId);
            expect(allStats.has('health')).toBe(false);
        });

        test('should clear all stats', () => {
            statManager.setStat(testEntityId, 'health', 100);
            statManager.setStat(testEntityId, 'mana', 50);

            statManager.clearStats(testEntityId);
            const allStats = statManager.getAllStats(testEntityId);
            expect(allStats.size).toBe(0);
        });

        test('should throw error for invalid entity', () => {
            // Temporarily mock getEntity to return null for this test
            mockEntityManager.getEntity.mockReturnValueOnce(null);
            
            expect(() => {
                statManager.setStat('invalid-entity-id', 'health', 100);
            }).toThrow('Entity not found');
        });
    });

    describe('Batch Operations', () => {
        test('should set multiple stats', () => {
            statManager.setStats(testEntityId, {
                health: 100,
                mana: 50,
                stamina: 80
            });

            expect(statManager.getStat(testEntityId, 'health')).toBe(100);
            expect(statManager.getStat(testEntityId, 'mana')).toBe(50);
            expect(statManager.getStat(testEntityId, 'stamina')).toBe(80);
        });

        test('should get multiple stats', () => {
            statManager.setStat(testEntityId, 'health', 100);
            statManager.setStat(testEntityId, 'mana', 50);
            statManager.setStat(testEntityId, 'stamina', 80);

            const stats = statManager.getStats(testEntityId, ['health', 'mana', 'stamina']);
            expect(stats).toEqual({
                health: 100,
                mana: 50,
                stamina: 80
            });
        });

        test('should validate all stats before batch set', () => {
            expect(() => {
                statManager.setStats(testEntityId, {
                    health: 100,
                    'invalid-key!': 50
                });
            }).toThrow('Invalid stat key');
        });
    });

    describe('EventBus Integration', () => {
        test('should emit stat:changed event', (done) => {
            eventBus.subscribe('stat:changed', (data: any) => {
                expect(data.entityId).toBe(testEntityId);
                expect(data.statKey).toBe('health');
                expect(data.newValue).toBe(100);
                expect(data.source).toBe('test');
                done();
            });

            statManager.setStat(testEntityId, 'health', 100, 'test');
        });

        test('should emit stat:recalculated event', (done) => {
            statManager.setStat(testEntityId, 'strength', 10);

            eventBus.subscribe('stat:recalculated', (data: any) => {
                expect(data.entityId).toBe(testEntityId);
                expect(data.statKey).toBe('strength');
                expect(data.baseValue).toBe(10);
                expect(data.finalValue).toBeGreaterThan(10); // Has modifier
                done();
            });

            statManager.addModifier(testEntityId, 'strength', {
                id: 'test-mod',
                source: 'test',
                type: 'flat',
                value: 5,
                priority: 10
            });
        });

        test('should emit stats:cleared event', (done) => {
            statManager.setStat(testEntityId, 'health', 100);

            eventBus.subscribe('stats:cleared', (data: any) => {
                expect(data.entityId).toBe(testEntityId);
                done();
            });

            statManager.clearStats(testEntityId);
        });
    });

    describe('Validation', () => {
        test('should validate stat key format', () => {
            expect(() => {
                statManager.setStat(testEntityId, 'invalid-key!', 100);
            }).toThrow('Invalid stat key');
        });

        test('should validate stat value type', () => {
            expect(() => {
                statManager.setStat(testEntityId, 'health', 'not-a-number' as any);
            }).toThrow('Invalid stat value');
        });

        test('should apply min constraint', () => {
            statManager.registerStatDefinition({
                key: 'health',
                displayName: 'Health',
                description: 'HP',
                defaultValue: 100,
                min: 0,
                max: 999,
                isDerived: false,
                category: 'resource'
            });

            statManager.setStat(testEntityId, 'health', 50);
            statManager.addModifier(testEntityId, 'health', {
                id: 'damage',
                source: 'test',
                type: 'flat',
                value: -100, // Would go below min
                priority: 10
            });

            const value = statManager.getStat(testEntityId, 'health');
            expect(value).toBe(0); // Clamped to min
        });

        test('should apply max constraint', () => {
            statManager.registerStatDefinition({
                key: 'mana',
                displayName: 'Mana',
                description: 'MP',
                defaultValue: 50,
                min: 0,
                max: 100,
                isDerived: false,
                category: 'resource'
            });

            statManager.setStat(testEntityId, 'mana', 80);
            statManager.addModifier(testEntityId, 'mana', {
                id: 'boost',
                source: 'test',
                type: 'flat',
                value: 50, // Would exceed max
                priority: 10
            });

            const value = statManager.getStat(testEntityId, 'mana');
            expect(value).toBe(100); // Clamped to max
        });
    });

    describe('Modifiers', () => {
        test('should add flat modifier', () => {
            statManager.setStat(testEntityId, 'strength', 10);
            statManager.addModifier(testEntityId, 'strength', {
                id: 'sword',
                source: 'equipment:sword',
                type: 'flat',
                value: 5,
                priority: 10
            });

            const value = statManager.getStat(testEntityId, 'strength');
            expect(value).toBe(15); // 10 + 5
        });

        test('should add percentage modifier', () => {
            statManager.setStat(testEntityId, 'health', 100);
            statManager.addModifier(testEntityId, 'health', {
                id: 'buff',
                source: 'buff:strength',
                type: 'percentage',
                value: 20, // +20% of base
                priority: 50
            });

            const value = statManager.getStat(testEntityId, 'health');
            expect(value).toBe(120); // 100 + (100 * 0.2)
        });

        test('should add multiplicative modifier', () => {
            statManager.setStat(testEntityId, 'damage', 10);
            statManager.addModifier(testEntityId, 'damage', {
                id: 'crit',
                source: 'skill:critical',
                type: 'multiplicative',
                value: 2,
                priority: 90
            });

            const value = statManager.getStat(testEntityId, 'damage');
            expect(value).toBe(20); // 10 * 2
        });

        test('should remove modifier by ID', () => {
            statManager.setStat(testEntityId, 'strength', 10);
            statManager.addModifier(testEntityId, 'strength', {
                id: 'temp-buff',
                source: 'buff',
                type: 'flat',
                value: 5,
                priority: 10
            });

            expect(statManager.getStat(testEntityId, 'strength')).toBe(15);

            statManager.removeModifier(testEntityId, 'strength', 'temp-buff');
            expect(statManager.getStat(testEntityId, 'strength')).toBe(10);
        });

        test('should remove modifiers by source', () => {
            statManager.setStat(testEntityId, 'strength', 10);
            statManager.setStat(testEntityId, 'agility', 10);

            statManager.addModifier(testEntityId, 'strength', {
                id: 'sword-str',
                source: 'equipment:sword',
                type: 'flat',
                value: 5,
                priority: 10
            });

            statManager.addModifier(testEntityId, 'agility', {
                id: 'sword-agi',
                source: 'equipment:sword',
                type: 'flat',
                value: 3,
                priority: 10
            });

            expect(statManager.getStat(testEntityId, 'strength')).toBe(15);
            expect(statManager.getStat(testEntityId, 'agility')).toBe(13);

            statManager.removeModifiersBySource(testEntityId, 'equipment:sword');

            expect(statManager.getStat(testEntityId, 'strength')).toBe(10);
            expect(statManager.getStat(testEntityId, 'agility')).toBe(10);
        });

        test('should apply modifiers in priority order', () => {
            statManager.setStat(testEntityId, 'attack', 10);

            // Low priority: flat
            statManager.addModifier(testEntityId, 'attack', {
                id: 'mod1',
                source: 'test',
                type: 'flat',
                value: 5,
                priority: 10
            });

            // Mid priority: percentage
            statManager.addModifier(testEntityId, 'attack', {
                id: 'mod2',
                source: 'test',
                type: 'percentage',
                value: 50, // +50% of base (10)
                priority: 50
            });

            // High priority: multiplicative
            statManager.addModifier(testEntityId, 'attack', {
                id: 'mod3',
                source: 'test',
                type: 'multiplicative',
                value: 2,
                priority: 90
            });

            // Calculation: (10 base + 5 flat + 5 percentage) * 2 multiplicative = 40
            const value = statManager.getStat(testEntityId, 'attack');
            expect(value).toBe(40);
        });
    });

    describe('Cache', () => {
        test('should respect cache size limit', () => {
            // Cache limit is 500 - test that it doesn't grow indefinitely
            statManager.clearCache();
            const initialSize = statManager.getCacheSize();

            // Set many stats
            for (let i = 0; i < 600; i++) {
                statManager.setStat(testEntityId, `stat_${i}`, i);
            }

            const finalSize = statManager.getCacheSize();
            expect(finalSize).toBeLessThanOrEqual(500);
        });

        test('should invalidate cache on update', () => {
            statManager.setStat(testEntityId, 'health', 100);
            const value1 = statManager.getStat(testEntityId, 'health');

            statManager.setStat(testEntityId, 'health', 150);
            const value2 = statManager.getStat(testEntityId, 'health');

            expect(value1).toBe(100);
            expect(value2).toBe(150);
        });

        test('should clear cache', () => {
            statManager.setStat(testEntityId, 'health', 100);
            statManager.setStat(testEntityId, 'mana', 50);

            statManager.clearCache();
            expect(statManager.getCacheSize()).toBe(0);
        });
    });

    describe('Debugging', () => {
        test('should provide calculation details', () => {
            statManager.setStat(testEntityId, 'attack', 10);
            statManager.addModifier(testEntityId, 'attack', {
                id: 'sword',
                source: 'equipment',
                type: 'flat',
                value: 5,
                priority: 10
            });

            const details = statManager.getStatCalculationDetails(testEntityId, 'attack');
            expect(details).not.toBeNull();
            expect(details?.baseValue).toBe(10);
            expect(details?.finalValue).toBe(15);
            expect(details?.calculationSteps.length).toBeGreaterThan(0);
        });
    });
});
