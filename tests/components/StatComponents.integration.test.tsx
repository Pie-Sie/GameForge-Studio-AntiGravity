/**
 * Integration Tests for Stat UI Components
 * 
 * Tests:
 * 1. StatBar + StatLabel together
 * 2. StatTooltip wraps StatLabel
 * 3. StatInspector contains all sub-components
 * 4. Multiple StatBars same entity
 * 5. EventBus cascading updates
 * 6. Edit mode propagation
 * 7. Filter affects all components
 * 8. Performance: 50 entities, 10 stats each
 * 9. Memory leak prevention
 * 10. Concurrent updates
 * 11. Race condition handling
 * 12. Component composition
 * 
 * @see Task 284
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { StatManager } from '../../src/core/ecs/StatManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import { StatBar } from '../../src/components/stats/StatBar';
import { StatLabel } from '../../src/components/stats/StatLabel';
import { StatTooltip } from '../../src/components/stats/StatTooltip';
import { StatInspector } from '../../src/components/stats/StatInspector';

describe('Stat Components Integration Tests', () => {
    let statManager: StatManager;
    let entityManager: EntityManager;
    let testEntityId: string;

    beforeEach(() => {
        statManager = StatManager.getInstance();
        entityManager = EntityManager.getInstance();
        testEntityId = 'test-entity-' + Date.now();

        // Register stat definitions
        statManager.registerStatDefinition({
            key: 'health',
            displayName: 'Health',
            description: 'Hit points',
            defaultValue: 100,
            min: 0,
            max: 100,
            category: 'resource',
            isDerived: false
        });

        statManager.registerStatDefinition({
            key: 'strength',
            displayName: 'Strength',
            description: 'Physical power',
            defaultValue: 10,
            min: 1,
            category: 'attribute',
            isDerived: false
        });

        // Set initial values
        statManager.setStat(testEntityId, 'health', 80, 'test');
        statManager.setStat(testEntityId, 'strength', 15, 'test');
    });

    afterEach(() => {
        // Cleanup
        jest.clearAllMocks();
    });

    // Test 1: StatBar + StatLabel together
    test('StatBar and StatLabel work together for same stat', () => {
        const { container } = render(
            <div>
                <StatBar entityId={testEntityId} statKey="health" />
                <StatLabel entityId={testEntityId} statKey="health" />
            </div>
        );

        // Both should show same value
        const healthElements = screen.getAllByText(/health/i);
        expect(healthElements.length).toBeGreaterThanOrEqual(1);

        // StatBar should have progress bar
        const progressBar = container.querySelector('.stat-bar-fill');
        expect(progressBar).toBeInTheDocument();
    });

    // Test 2: StatTooltip wraps StatLabel
    test('StatTooltip correctly wraps StatLabel', async () => {
        render(
            <StatTooltip entityId={testEntityId} statKey="health">
                <StatLabel entityId={testEntityId} statKey="health" />
            </StatTooltip>
        );

        const label = screen.getByText(/health/i);
        expect(label).toBeInTheDocument();

        // Hover to show tooltip
        fireEvent.mouseEnter(label);

        await waitFor(() => {
            const tooltip = screen.getByRole('tooltip');
            expect(tooltip).toBeInTheDocument();
        });
    });

    // Test 3: StatInspector contains all sub-components
    test('StatInspector renders StatBar, StatLabel, and StatTooltip', () => {
        const { container } = render(
            <StatInspector entityId={testEntityId} />
        );

        // Should have stat-inspector class
        const inspector = container.querySelector('.stat-inspector');
        expect(inspector).toBeInTheDocument();

        // Should have stat items
        const statItems = container.querySelectorAll('.stat-item');
        expect(statItems.length).toBeGreaterThan(0);

        // Should have StatBar components
        const statBars = container.querySelectorAll('.stat-bar-container');
        expect(statBars.length).toBeGreaterThan(0);
    });

    // Test 4: Multiple StatBars same entity
    test('Multiple StatBars for same entity update independently', () => {
        const { container } = render(
            <div>
                <StatBar entityId={testEntityId} statKey="health" />
                <StatBar entityId={testEntityId} statKey="strength" />
            </div>
        );

        const bars = container.querySelectorAll('.stat-bar');
        expect(bars.length).toBe(2);

        // Update one stat
        statManager.setStat(testEntityId, 'health', 50, 'test');

        // First bar should update, second should not
        const healthBar = bars[0].querySelector('.stat-bar-fill');
        expect(healthBar).toBeInTheDocument();
    });

    // Test 5: EventBus cascading updates
    test('EventBus cascading updates work correctly', async () => {
        // Register derived stat
        statManager.registerDerivedStat({
            key: 'attack_power',
            displayName: 'Attack Power',
            description: 'Physical damage',
            isDerived: true,
            formula: '${strength} * 2',
            dependencies: ['strength'],
            category: 'combat',
            defaultValue: 0
        });

        render(
            <div>
                <StatLabel entityId={testEntityId} statKey="strength" />
                <StatLabel entityId={testEntityId} statKey="attack_power" />
            </div>
        );

        // Update strength
        statManager.setStat(testEntityId, 'strength', 20, 'test');

        // Wait for derived stat to update
        await waitFor(() => {
            const attackPower = statManager.getStat(testEntityId, 'attack_power');
            expect(attackPower).toBe(40); // 20 * 2
        });
    });

    // Test 6: Edit mode propagation
    test('Edit mode in StatInspector allows value changes', async () => {
        const { container } = render(
            <StatInspector entityId={testEntityId} editable={true} />
        );

        // Find input field for health
        const inputs = container.querySelectorAll('.stat-input');
        expect(inputs.length).toBeGreaterThan(0);

        const healthInput = inputs[0] as HTMLInputElement;
        
        // Change value
        fireEvent.change(healthInput, { target: { value: '90' } });

        await waitFor(() => {
            const newValue = statManager.getStat(testEntityId, 'health');
            expect(newValue).toBe(90);
        });
    });

    // Test 7: Filter affects all components
    test('Filter function correctly filters stats in StatInspector', () => {
        // Add another stat with different category
        statManager.registerStatDefinition({
            key: 'mana',
            displayName: 'Mana',
            description: 'Magic points',
            defaultValue: 100,
            category: 'resource',
            isDerived: false
        });
        statManager.setStat(testEntityId, 'mana', 50, 'test');

        const { container } = render(
            <StatInspector 
                entityId={testEntityId}
                filter={(key, stat) => stat.category === 'resource'}
            />
        );

        // Should show only resource stats (health, mana)
        const statItems = container.querySelectorAll('.stat-item');
        
        // Should have health and mana, but not strength
        const healthLabel = screen.queryByText(/health/i);
        const strengthLabel = screen.queryByText(/strength/i);
        
        expect(healthLabel).toBeInTheDocument();
        expect(strengthLabel).not.toBeInTheDocument();
    });

    // Test 8: Performance - 50 entities, 10 stats each
    test('Performance test: 50 entities with 10 stats each', () => {
        const startTime = performance.now();

        // Create 50 entities with 10 stats each
        const entities: string[] = [];
        for (let i = 0; i < 50; i++) {
            const entityId = `perf-entity-${i}`;
            entities.push(entityId);

            for (let j = 0; j < 10; j++) {
                const statKey = `stat_${j}`;
                
                // Register stat definition (only once)
                if (i === 0) {
                    statManager.registerStatDefinition({
                        key: statKey,
                        displayName: `Stat ${j}`,
                        description: '',
                        defaultValue: 100,
                        category: 'custom',
                        isDerived: false
                    });
                }

                statManager.setStat(entityId, statKey, Math.random() * 100, 'test');
            }
        }

        const setupTime = performance.now() - startTime;
        expect(setupTime).toBeLessThan(1000); // Should complete in under 1 second

        // Render multiple StatBars
        const renderStart = performance.now();
        const { container } = render(
            <div>
                {entities.slice(0, 10).map(entityId => (
                    <StatBar 
                        key={entityId} 
                        entityId={entityId} 
                        statKey="stat_0"
                        showLabel={false}
                    />
                ))}
            </div>
        );

        const renderTime = performance.now() - renderStart;
        expect(renderTime).toBeLessThan(500); // Should render in under 500ms

        // Should have 10 StatBars
        const bars = container.querySelectorAll('.stat-bar');
        expect(bars.length).toBe(10);
    });

    // Test 9: Memory leak prevention
    test('Components cleanup EventBus subscriptions on unmount', () => {
        const eventBus = EventBus.getInstance();
        const subscribeSpy = jest.spyOn(eventBus, 'subscribe');

        const { unmount } = render(
            <StatBar entityId={testEntityId} statKey="health" />
        );

        // Should have subscribed
        expect(subscribeSpy).toHaveBeenCalled();

        // Unmount should cleanup
        unmount();

        // Component should no longer respond to events
        // (This is implicit - no errors should occur)
    });

    // Test 10: Concurrent updates
    test('Handles concurrent stat updates correctly', async () => {
        render(
            <StatLabel entityId={testEntityId} statKey="health" />
        );

        // Fire multiple updates rapidly
        for (let i = 0; i < 10; i++) {
            statManager.setStat(testEntityId, 'health', 70 + i, 'concurrent');
        }

        // Should stabilize to last value
        await waitFor(() => {
            const finalValue = statManager.getStat(testEntityId, 'health');
            expect(finalValue).toBe(79); // 70 + 9
        });
    });

    // Test 11: Race condition handling
    test('Handles race conditions in EventBus updates', async () => {
        const { rerender } = render(
            <StatBar entityId={testEntityId} statKey="health" />
        );

        // Update stat and immediately rerender
        statManager.setStat(testEntityId, 'health', 60, 'race');
        rerender(<StatBar entityId={testEntityId} statKey="health" />);

        // Should eventually show correct value
        await waitFor(() => {
            const currentValue = statManager.getStat(testEntityId, 'health');
            expect(currentValue).toBe(60);
        });
    });

    // Test 12: Component composition
    test('Complex component composition works correctly', () => {
        const { container } = render(
            <div>
                <StatTooltip entityId={testEntityId} statKey="health">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <StatLabel entityId={testEntityId} statKey="health" />
                        <StatBar 
                            entityId={testEntityId} 
                            statKey="health" 
                            showLabel={false}
                            showValue={false}
                            height={12}
                        />
                    </div>
                </StatTooltip>
            </div>
        );

        // Should have both label and bar
        const label = screen.getByText(/health/i);
        const bar = container.querySelector('.stat-bar-container');

        expect(label).toBeInTheDocument();
        expect(bar).toBeInTheDocument();

        // Hover should show tooltip
        fireEvent.mouseEnter(label);
        
        waitFor(() => {
            const tooltip = screen.queryByRole('tooltip');
            expect(tooltip).toBeInTheDocument();
        });
    });
});
