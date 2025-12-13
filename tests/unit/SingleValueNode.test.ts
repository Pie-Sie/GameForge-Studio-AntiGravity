/**
 * SingleValueNode Tests (Phase 1.3)
 * 
 * Tests:
 * - Node creation and initialization
 * - Property configuration via EventBus
 * - Value fetching from StatManager
 * - Auto-update on stat:changed events
 * - Output port value publishing
 */

import { SingleValueNode } from '../../src/core/graph/nodes/value/SingleValueNode';
import { StatManager } from '../../src/core/ecs/StatManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import type { StatDefinition } from '../../src/core/ecs/types/Stat.types';

// Helper
const stat = (key: string, value: number = 0): StatDefinition => ({
    key,
    displayName: key.charAt(0).toUpperCase() + key.slice(1),
    description: `Test stat: ${key}`,
    defaultValue: value,
    isDerived: false,
    category: 'custom'
});

describe('SingleValueNode (Phase 1.3)', () => {
    let eventBus: EventBus;
    let entityManager: EntityManager;
    let rpgStats: StatManager;

    beforeAll(() => {
        eventBus = EventBus.getInstance();
        entityManager = EntityManager.getInstance();
        rpgStats = StatManager.forMod('test-rpg');
    });

    beforeEach(async () => {
        // Register test stat
        await rpgStats.registerStatDefinition(stat('strength', 10), 'test-template');
        await rpgStats.registerStatDefinition(stat('health', 100), 'test-template');
    });

    describe('Node Creation', () => {
        test('should create node with output port', () => {
            const node = new SingleValueNode(100, 200);

            expect(node).toBeDefined();
            expect(node.nodeId).toBeDefined();
            expect(node.x).toBe(100);
            expect(node.y).toBe(200);
            expect(node.outputs.size).toBe(1);
            expect(node.outputs.has('value')).toBe(true);
        });

        test('should have no input ports (value node)', () => {
            const node = new SingleValueNode();

            expect(node.inputs.size).toBe(0);
        });

        test('should initialize with default properties', () => {
            const node = new SingleValueNode();
            const props = node.getProperties();

            expect(props.modId).toBe('');
            expect(props.entityId).toBe('');
            expect(props.statKey).toBe('');
            expect(props.currentValue).toBe(0);
        });
    });

    describe('Property Configuration', () => {
        test('should configure properties via EventBus', (done) => {
            const node = new SingleValueNode();

            // Configure node
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            // Wait for async processing
            setTimeout(() => {
                const props = node.getProperties();
                expect(props.modId).toBe('test-rpg');
                expect(props.entityId).toBe('player-001');
                expect(props.statKey).toBe('strength');
                done();
            }, 100);
        });

        test('should update individual properties', (done) => {
            const node = new SingleValueNode();

            eventBus.publish(`node:configure:${node.nodeId}`, { modId: 'test-rpg' });
            setTimeout(() => {
                eventBus.publish(`node:configure:${node.nodeId}`, { entityId: 'player-001' });
                setTimeout(() => {
                    eventBus.publish(`node:configure:${node.nodeId}`, { statKey: 'strength' });
                    setTimeout(() => {
                        const props = node.getProperties();
                        expect(props.modId).toBe('test-rpg');
                        expect(props.entityId).toBe('player-001');
                        expect(props.statKey).toBe('strength');
                        done();
                    }, 50);
                }, 50);
            }, 50);
        });
    });

    describe('Value Fetching', () => {
        test('should fetch value from StatManager', (done) => {
            const node = new SingleValueNode();

            // Set stat value
            rpgStats.setStat('player-001', 'strength', 25);

            // Configure node
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(node.getValue()).toBe(25);
                done();
            }, 100);
        });

        test('should return 0 for missing stat', (done) => {
            const node = new SingleValueNode();

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-999',
                statKey: 'nonexistent'
            });

            setTimeout(() => {
                expect(node.getValue()).toBe(0);
                done();
            }, 100);
        });

        test('should handle missing properties gracefully', (done) => {
            const node = new SingleValueNode();

            // Try to fetch without setting properties
            eventBus.publish(`node:get-value:${node.nodeId}`);

            setTimeout(() => {
                expect(node.getValue()).toBe(0);
                done();
            }, 100);
        });
    });

    describe('Auto-Update on stat:changed', () => {
        test('should update when stat changes', (done) => {
            const node = new SingleValueNode();

            rpgStats.setStat('player-001', 'strength', 10);

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(node.getValue()).toBe(10);

                // Change stat value
                rpgStats.setStat('player-001', 'strength', 25);

                setTimeout(() => {
                    expect(node.getValue()).toBe(25);
                    done();
                }, 100);
            }, 100);
        });

        test('should ignore stat changes for different entities', (done) => {
            const node = new SingleValueNode();

            rpgStats.setStat('player-001', 'strength', 10);
            rpgStats.setStat('player-002', 'strength', 50);

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(node.getValue()).toBe(10);

                // Change different entity
                rpgStats.setStat('player-002', 'strength', 99);

                setTimeout(() => {
                    // Should still be 10 (not 99)
                    expect(node.getValue()).toBe(10);
                    done();
                }, 100);
            }, 100);
        });

        test('should ignore stat changes for different stat keys', (done) => {
            const node = new SingleValueNode();

            rpgStats.setStat('player-001', 'strength', 10);
            rpgStats.setStat('player-001', 'health', 100);

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(node.getValue()).toBe(10);

                // Change different stat
                rpgStats.setStat('player-001', 'health', 150);

                setTimeout(() => {
                    // Should still be 10 (strength unchanged)
                    expect(node.getValue()).toBe(10);
                    done();
                }, 100);
            }, 100);
        });
    });

    describe('EventBus Value Publishing', () => {
        test('should publish value to EventBus', (done) => {
            const node = new SingleValueNode();
            const publishedValues: number[] = [];

            // Subscribe to node output
            eventBus.subscribe(`node:value:${node.nodeId}`, (data: any) => {
                publishedValues.push(data.value);
            });

            rpgStats.setStat('player-001', 'strength', 25);

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(publishedValues.length).toBeGreaterThan(0);
                expect(publishedValues[publishedValues.length - 1]).toBe(25);
                done();
            }, 150);
        });

        test('should include metadata in published event', (done) => {
            const node = new SingleValueNode();
            let publishedEvent: any = null;

            eventBus.subscribe(`node:value:${node.nodeId}`, (data: any) => {
                publishedEvent = data;
            });

            rpgStats.setStat('player-001', 'strength', 25);

            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            setTimeout(() => {
                expect(publishedEvent).toBeDefined();
                expect(publishedEvent.value).toBe(25);
                expect(publishedEvent.entityId).toBe('player-001');
                expect(publishedEvent.statKey).toBe('strength');
                done();
            }, 150);
        });
    });

    describe('Multiple Nodes', () => {
        test('should handle multiple nodes independently', (done) => {
            const node1 = new SingleValueNode();
            const node2 = new SingleValueNode();

            rpgStats.setStat('player-001', 'strength', 10);
            rpgStats.setStat('player-001', 'health', 100);

            eventBus.publish(`node:configure:${node1.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'strength'
            });

            eventBus.publish(`node:configure:${node2.nodeId}`, {
                modId: 'test-rpg',
                entityId: 'player-001',
                statKey: 'health'
            });

            setTimeout(() => {
                expect(node1.getValue()).toBe(10);
                expect(node2.getValue()).toBe(100);
                done();
            }, 150);
        });
    });
});
