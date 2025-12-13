/**
 * DerivedStats.test.ts
 * Tests for Derived Stats System (Task 275)
 * 
 * Tests:
 * - Formula evaluation (simple, complex, functions)
 * - Auto-update when dependencies change
 * - Circular dependency detection
 * - Dependency graph building
 * - Update order (topological sort)
 * - Error handling
 */

import { StatManager } from '../../src/core/ecs/StatManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import type { DerivedStatDefinition } from '../../src/core/ecs/types/Stat.types';

describe('Derived Stats System', () => {
    let statManager: StatManager;
    let mockEntityManager: any;
    let testEntityId: string;

    beforeEach(async () => {
        statManager = StatManager.getInstance();
        statManager.reset();

        // Create mock EntityManager (no Appwrite needed)
        testEntityId = 'test-entity-123';
        mockEntityManager = {
            getEntity: jest.fn().mockImplementation((entityId: string) => ({
                $id: entityId,
                name: 'Test Entity'
            })),
            createEntity: jest.fn().mockResolvedValue({ $id: testEntityId }),
            updateEntity: jest.fn().mockResolvedValue({}),
            deleteEntity: jest.fn().mockResolvedValue({})
        };

        // Inject mock
        statManager.setEntityManager(mockEntityManager);

        // Register base stats
        statManager.registerStatDefinition({
            key: 'stamina',
            displayName: '',
            description: 'Test stat',
            description: 'Base stamina',
            defaultValue: 10,
            min: 0,
            isDerived: false,
            category: 'attribute'
        });

        statManager.registerStatDefinition({
            key: 'strength',
            displayName: '',
            description: 'Test stat',
            description: 'Base strength',
            defaultValue: 15,
            min: 0,
            isDerived: false,
            category: 'attribute'
        });

        statManager.registerStatDefinition({
            key: 'dexterity',
            displayName: '',
            description: 'Test stat',
            description: 'Base dexterity',
            defaultValue: 12,
            min: 0,
            isDerived: false,
            category: 'attribute'
        });

        statManager.registerStatDefinition({
            key: 'intelligence',
            displayName: '',
            description: 'Test stat',
            description: 'Base intelligence',
            defaultValue: 20,
            min: 0,
            isDerived: false,
            category: 'attribute'
        });

        statManager.registerStatDefinition({
            key: 'wisdom',
            displayName: '',
            description: 'Test stat',
            description: 'Base wisdom',
            defaultValue: 18,
            min: 0,
            isDerived: false,
            category: 'attribute'
        });
    });

    afterEach(() => {
        statManager.reset();
    });

    // ==================== FORMULA EVALUATION ====================

    test('Simple formula: health = stamina * 10', () => {
        // Register derived stat
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            description: 'Calculated from stamina',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        // Set base stat
        statManager.setStat(testEntityId, 'stamina', 10);

        // Get derived stat
        const health = statManager.getStat(testEntityId, 'health');
        expect(health).toBe(100); // 10 * 10
    });

    test('Complex formula: maxMana = intelligence * 5 + wisdom * 2', () => {
        statManager.registerDerivedStat({
            key: 'maxMana',
            displayName: '',
            description: 'Test stat',
            description: 'Calculated from intelligence and wisdom',
            formula: '${intelligence} * 5 + ${wisdom} * 2',
            dependencies: ['intelligence', 'wisdom'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        statManager.setStat(testEntityId, 'intelligence', 20);
        statManager.setStat(testEntityId, 'wisdom', 18);

        const maxMana = statManager.getStat(testEntityId, 'maxMana');
        expect(maxMana).toBe(136); // 20*5 + 18*2 = 100 + 36
    });

    test('Function usage: critChance = min(dexterity / 100, 1)', () => {
        statManager.registerDerivedStat({
            key: 'critChance',
            displayName: '',
            description: 'Test stat',
            description: 'Capped at 100%',
            formula: 'min(${dexterity} / 100, 1)',
            dependencies: ['dexterity'],
            isDerived: true,
            defaultValue: 0,
            category: 'combat'
        });

        // Low dexterity (12% crit)
        statManager.setStat(testEntityId, 'dexterity', 12);
        expect(statManager.getStat(testEntityId, 'critChance')).toBe(0.12);

        // High dexterity (capped at 100%)
        statManager.setStat(testEntityId, 'dexterity', 150);
        expect(statManager.getStat(testEntityId, 'critChance')).toBe(1);
    });

    test('Multiple math functions: attack = floor(strength * 1.5) + round(dexterity / 2)', () => {
        statManager.registerDerivedStat({
            key: 'attack',
            displayName: '',
            description: 'Test stat',
            description: 'Calculated from strength and dexterity',
            formula: 'floor(${strength} * 1.5) + round(${dexterity} / 2)',
            dependencies: ['strength', 'dexterity'],
            isDerived: true,
            defaultValue: 0,
            category: 'combat'
        });

        statManager.setStat(testEntityId, 'strength', 15);
        statManager.setStat(testEntityId, 'dexterity', 12);

        const attack = statManager.getStat(testEntityId, 'attack');
        expect(attack).toBe(28); // floor(15*1.5) + round(12/2) = floor(22.5) + round(6) = 22 + 6
    });

    // ==================== AUTO-UPDATE ====================

    test('Auto-update when dependency changes', (done) => {
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        // Initial values
        statManager.setStat(testEntityId, 'stamina', 10);
        expect(statManager.getStat(testEntityId, 'health')).toBe(100);

        // Listen for derived stat update
        const eventBus = statManager['eventBus'];
        let updateReceived = false;
        
        eventBus.subscribe('stat:changed', (event: any) => {
            if (event.statKey === 'health' && event.source === 'derived') {
                expect(event.newValue).toBe(150);
                expect(event.oldValue).toBe(100);
                updateReceived = true;
            }
        });

        // Change dependency
        statManager.setStat(testEntityId, 'stamina', 15);

        // Check derived stat updated
        setTimeout(() => {
            expect(statManager.getStat(testEntityId, 'health')).toBe(150);
            expect(updateReceived).toBe(true);
            done();
        }, 50);
    });

    test('Multiple derived stats chain update', () => {
        // health = stamina * 10
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        // attack = strength + health / 10
        statManager.registerDerivedStat({
            key: 'attack',
            displayName: '',
            description: 'Test stat',
            formula: '${strength} + ${health} / 10',
            dependencies: ['strength', 'health'],
            isDerived: true,
            defaultValue: 0,
            category: 'combat'
        });

        // Set base stats
        statManager.setStat(testEntityId, 'stamina', 10);
        statManager.setStat(testEntityId, 'strength', 15);

        // Initial values
        expect(statManager.getStat(testEntityId, 'health')).toBe(100);
        expect(statManager.getStat(testEntityId, 'attack')).toBe(25); // 15 + 100/10

        // Change stamina → health updates → attack updates
        statManager.setStat(testEntityId, 'stamina', 20);
        
        expect(statManager.getStat(testEntityId, 'health')).toBe(200);
        expect(statManager.getStat(testEntityId, 'attack')).toBe(35); // 15 + 200/10
    });

    // ==================== CIRCULAR DEPENDENCY DETECTION ====================

    test('Circular dependency detection', () => {
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        // Try to register circular dependency: stamina = health / 10
        expect(() => {
            statManager.registerDerivedStat({
                key: 'stamina',
                displayName: '',
            description: 'Test stat',
                formula: '${health} / 10',
                dependencies: ['health'],
                isDerived: true,
                defaultValue: 10,
                category: 'attribute'
            });
        }).toThrow(/Circular dependencies detected/);
    });

    test('Complex circular dependency (A → B → C → A)', () => {
        statManager.registerDerivedStat({
            key: 'a',
            displayName: '',
            description: 'Test stat',
            formula: '${b} + 1',
            dependencies: ['b'],
            isDerived: true,
            defaultValue: 0,
            category: 'custom'
        });

        statManager.registerDerivedStat({
            key: 'b',
            displayName: '',
            description: 'Test stat',
            formula: '${c} + 1',
            dependencies: ['c'],
            isDerived: true,
            defaultValue: 0,
            category: 'custom'
        });

        // Try to close the loop: c = a + 1
        expect(() => {
            statManager.registerDerivedStat({
                key: 'c',
                displayName: '',
            description: 'Test stat',
                formula: '${a} + 1',
                dependencies: ['a'],
                isDerived: true,
                defaultValue: 0,
                category: 'custom'
            });
        }).toThrow(/Circular dependencies detected/);
    });

    // ==================== ERROR HANDLING ====================

    test('Invalid formula throws error', () => {
        statManager.registerDerivedStat({
            key: 'invalid',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} & 10', // Invalid operator &
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 0,
            category: 'custom'
        });

        statManager.setStat(testEntityId, 'stamina', 10);

        // Should return default value on error
        const result = statManager.getStat(testEntityId, 'invalid');
        expect(result).toBe(0);
    });

    test('Missing dependency returns default value', () => {
        statManager.registerDerivedStat({
            key: 'test',
            displayName: '',
            description: 'Test stat',
            formula: '${nonexistent} * 10',
            dependencies: ['nonexistent'],
            isDerived: true,
            defaultValue: 42,
            category: 'custom'
        });

        const result = statManager.getStat(testEntityId, 'test');
        expect(result).toBe(42); // Default value
    });

    test('Division by zero returns Infinity', () => {
        statManager.registerDerivedStat({
            key: 'divByZero',
            displayName: '',
            description: 'Test stat',
            formula: '${strength} / 0',
            dependencies: ['strength'],
            isDerived: true,
            defaultValue: 0,
            category: 'custom'
        });

        statManager.setStat(testEntityId, 'strength', 15);
        
        const result = statManager.getStat(testEntityId, 'divByZero');
        expect(result).toBe(Infinity);
    });

    // ==================== HELPER METHODS ====================

    test('isDerivedStat() checks correctly', () => {
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        expect(statManager.isDerivedStat('health')).toBe(true);
        expect(statManager.isDerivedStat('stamina')).toBe(false);
        expect(statManager.isDerivedStat('nonexistent')).toBe(false);
    });

    test('getDerivedStatDefinition() returns definition', () => {
        const def: DerivedStatDefinition = {
            key: 'health',
            displayName: '',
            description: 'Test stat',
            description: 'Test',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        };

        statManager.registerDerivedStat(def);

        const retrieved = statManager.getDerivedStatDefinition('health');
        expect(retrieved).toBeDefined();
        expect(retrieved?.formula).toBe('${stamina} * 10');
        expect(retrieved?.dependencies).toEqual(['stamina']);
    });

    test('listDerivedStats() returns all keys', () => {
        statManager.registerDerivedStat({
            key: 'health',
            displayName: '',
            description: 'Test stat',
            formula: '${stamina} * 10',
            dependencies: ['stamina'],
            isDerived: true,
            defaultValue: 100,
            category: 'resource'
        });

        statManager.registerDerivedStat({
            key: 'attack',
            displayName: '',
            description: 'Test stat',
            formula: '${strength} * 2',
            dependencies: ['strength'],
            isDerived: true,
            defaultValue: 0,
            category: 'combat'
        });

        const list = statManager.listDerivedStats();
        expect(list).toContain('health');
        expect(list).toContain('attack');
        expect(list.length).toBe(2);
    });
});
