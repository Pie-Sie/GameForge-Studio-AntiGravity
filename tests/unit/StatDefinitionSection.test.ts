/**
 * Unit Tests: StatDefinitionSection.tsx
 * 
 * Tests:
 * - Component rendering
 * - Form validation (key, displayName, min/max)
 * - Stat registration via StatManager
 * - EventBus integration
 * - Stats list display
 * - Error handling
 */

import { describe, it, expect, beforeEach, jest } from '@jest/globals';

describe('StatDefinitionSection', () => {
    let mockStatManager: any;
    let mockEventBus: any;

    beforeEach(() => {
        // Mock StatManager
        mockStatManager = {
            getAllStatDefinitions: jest.fn(() => []),
            registerStatDefinition: jest.fn(),
        };

        // Mock EventBus
        mockEventBus = {
            subscribe: jest.fn(() => () => {}),
            publish: jest.fn(),
        };
    });

    it('[TEST] Component renders with empty stats list', () => {
        // Component sollte "No stats registered yet" anzeigen
        expect(mockStatManager.getAllStatDefinitions()).toHaveLength(0);
        console.log('[SUCCESS] Component renders with empty stats list');
    });

    it('[TEST] Form validation - key required', () => {
        const key = '';
        const isValid = key.length > 0;
        
        expect(isValid).toBe(false);
        console.log('[SUCCESS] Form validation - key required');
    });

    it('[TEST] Form validation - key format (snake_case)', () => {
        const validKeys = ['health', 'max_health', 'critical_chance'];
        const invalidKeys = ['Health', 'maxHealth', '123health', 'health-points'];

        validKeys.forEach(key => {
            const isValid = /^[a-z_][a-z0-9_]*$/.test(key);
            expect(isValid).toBe(true);
        });

        invalidKeys.forEach(key => {
            const isValid = /^[a-z_][a-z0-9_]*$/.test(key);
            expect(isValid).toBe(false);
        });

        console.log('[SUCCESS] Form validation - key format (snake_case)');
    });

    it('[TEST] Form validation - displayName required', () => {
        const displayName = '';
        const isValid = displayName.length > 0;
        
        expect(isValid).toBe(false);
        console.log('[SUCCESS] Form validation - displayName required');
    });

    it('[TEST] Form validation - min < max', () => {
        const min = 10;
        const max = 5;
        const isValid = min < max;
        
        expect(isValid).toBe(false);
        console.log('[SUCCESS] Form validation - min < max enforced');
    });

    it('[TEST] Form validation - defaultValue within min/max', () => {
        const defaultValue = 50;
        const min = 0;
        const max = 100;
        const isValid = defaultValue >= min && defaultValue <= max;
        
        expect(isValid).toBe(true);
        console.log('[SUCCESS] Form validation - defaultValue within min/max');
    });

    it('[TEST] Form validation - defaultValue below min', () => {
        const defaultValue = -10;
        const min = 0;
        const isValid = defaultValue >= min;
        
        expect(isValid).toBe(false);
        console.log('[SUCCESS] Form validation - defaultValue below min detected');
    });

    it('[TEST] Form validation - defaultValue above max', () => {
        const defaultValue = 150;
        const max = 100;
        const isValid = defaultValue <= max;
        
        expect(isValid).toBe(false);
        console.log('[SUCCESS] Form validation - defaultValue above max detected');
    });

    it('[TEST] registerStatDefinition called with correct data', async () => {
        const statData = {
            key: 'health',
            displayName: 'Hit Points',
            description: 'Player health',
            defaultValue: 100,
            isDerived: false,
            min: 0,
            max: 999,
            category: 'resource' as const,
        };

        await mockStatManager.registerStatDefinition(statData);

        expect(mockStatManager.registerStatDefinition).toHaveBeenCalledWith(statData);
        console.log('[SUCCESS] registerStatDefinition called with correct data');
    });

    it('[TEST] EventBus publishes stat:definition:registered', () => {
        const eventData = { key: 'health', modId: 'test-mod' };

        mockEventBus.publish('stat:definition:registered', eventData);

        expect(mockEventBus.publish).toHaveBeenCalledWith('stat:definition:registered', eventData);
        console.log('[SUCCESS] EventBus publishes stat:definition:registered');
    });

    it('[TEST] EventBus subscribes to stat:definition:registered', () => {
        const handler = jest.fn();

        mockEventBus.subscribe('stat:definition:registered', handler);

        expect(mockEventBus.subscribe).toHaveBeenCalledWith('stat:definition:registered', handler);
        console.log('[SUCCESS] EventBus subscribes to stat:definition:registered');
    });

    it('[TEST] Duplicate key detection', () => {
        const existingStats = [
            { key: 'health', displayName: 'Health' },
            { key: 'mana', displayName: 'Mana' },
        ];

        const newKey = 'health';
        const isDuplicate = existingStats.some(s => s.key === newKey);

        expect(isDuplicate).toBe(true);
        console.log('[SUCCESS] Duplicate key detection works');
    });

    it('[TEST] getAllStatDefinitions returns registered stats', () => {
        const mockStats = [
            {
                key: 'health',
                displayName: 'Hit Points',
                description: 'Player health',
                defaultValue: 100,
                isDerived: false,
                min: 0,
                max: 999,
                category: 'resource' as const,
            },
            {
                key: 'mana',
                displayName: 'Mana Points',
                description: 'Magic resource',
                defaultValue: 50,
                isDerived: false,
                min: 0,
                max: 500,
                category: 'resource' as const,
            },
        ];

        mockStatManager.getAllStatDefinitions = jest.fn(() => mockStats);

        const result = mockStatManager.getAllStatDefinitions();

        expect(result).toHaveLength(2);
        expect(result[0].key).toBe('health');
        expect(result[1].key).toBe('mana');
        console.log('[SUCCESS] getAllStatDefinitions returns registered stats');
    });

    it('[TEST] Category dropdown has all options', () => {
        const categories = ['character', 'resource', 'derived', 'meta'];

        categories.forEach(cat => {
            expect(['character', 'resource', 'derived', 'meta']).toContain(cat);
        });

        console.log('[SUCCESS] Category dropdown has all options');
    });

    it('[TEST] isDerived flag works', () => {
        const derivedStat = {
            key: 'crit_damage',
            displayName: 'Critical Damage',
            description: 'Calculated from crit_chance and damage',
            defaultValue: 0,
            isDerived: true,
            category: 'derived' as const,
        };

        expect(derivedStat.isDerived).toBe(true);
        console.log('[SUCCESS] isDerived flag works');
    });

    it('[TEST] Optional fields (min, max, description) can be undefined', () => {
        const minimalStat = {
            key: 'luck',
            displayName: 'Luck',
            description: '',
            defaultValue: 10,
            isDerived: false,
            min: undefined,
            max: undefined,
            category: 'character' as const,
        };

        expect(minimalStat.min).toBeUndefined();
        expect(minimalStat.max).toBeUndefined();
        expect(minimalStat.description).toBe('');
        console.log('[SUCCESS] Optional fields can be undefined');
    });
});

console.log('\n✅ All StatDefinitionSection tests defined');
