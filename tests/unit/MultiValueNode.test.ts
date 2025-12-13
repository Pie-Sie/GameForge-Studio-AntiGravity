import { MultiValueNode } from '../../src/core/graph/nodes/value/MultiValueNode';
import { EventBus } from '../../src/core/ecs/EventBus';
import { StatManager } from '../../src/core/ecs/StatManager';

/**
 * MultiValueNode Tests (Phase 1.4)
 * 
 * Test Coverage:
 * - Node Creation: Constructor, output ports (dynamic)
 * - Property Configuration: modId, entityId, statKeys via EventBus
 * - Value Fetching: Batch fetch via StatManager
 * - Auto-Update: stat:changed subscription (filtered)
 * - EventBus Publishing: node:values + node:value:<statKey>
 * - Multiple Nodes: Independence
 * - Dynamic Ports: statKeys change → ports update
 */

describe('MultiValueNode (Phase 1.4)', () => {
    
    let eventBus: EventBus;
    let statManager: StatManager;
    
    beforeEach(() => {
        eventBus = EventBus.getInstance();
        statManager = StatManager.forMod('test-mod');
        
        // Register test stats
        statManager.registerStatDefinition('strength', {
            key: 'strength',
            baseValue: 10,
            label: 'Strength',
            description: 'Physical power',
            isDerived: false
        });
        
        statManager.registerStatDefinition('agility', {
            key: 'agility',
            baseValue: 8,
            label: 'Agility',
            description: 'Speed and reflexes',
            isDerived: false
        });
        
        statManager.registerStatDefinition('intelligence', {
            key: 'intelligence',
            baseValue: 12,
            label: 'Intelligence',
            description: 'Mental acuity',
            isDerived: false
        });
        
        // Initialize entity stats
        statManager.setStat('entity-001', 'strength', 15);
        statManager.setStat('entity-001', 'agility', 10);
        statManager.setStat('entity-001', 'intelligence', 18);
    });
    
    afterEach(() => {
        // Cleanup - EventBus handles its own subscription management
    });

    describe('Node Creation', () => {
        
        it('should create node with no output ports initially', () => {
            const node = new MultiValueNode(100, 100);
            
            expect(node).toBeDefined();
            expect(node.nodeId).toBeDefined();
            expect(node.outputs.size).toBe(0); // No ports until statKeys configured
        });
        
        it('should have no input ports (value node)', () => {
            const node = new MultiValueNode();
            
            expect(node.inputs.size).toBe(0);
        });
        
        it('should initialize with default properties', () => {
            const node = new MultiValueNode();
            const props = node.getProperties();
            
            expect(props.modId).toBe('');
            expect(props.entityId).toBe('');
            expect(props.statKeys).toEqual([]);
        });
    });

    describe('Dynamic Output Ports', () => {
        
        it('should create output ports when statKeys configured', (done) => {
            const node = new MultiValueNode();
            
            // Configure statKeys
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(node.outputs.size).toBe(2);
                expect(node.outputs.has('strength')).toBe(true);
                expect(node.outputs.has('agility')).toBe(true);
                done();
            }, 50);
        });
        
        it('should update ports when statKeys change', (done) => {
            const node = new MultiValueNode();
            
            // Initial configuration
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(node.outputs.size).toBe(2);
                
                // Change statKeys
                eventBus.publish(`node:configure:${node.nodeId}`, {
                    statKeys: ['strength', 'agility', 'intelligence']
                });
                
                setTimeout(() => {
                    expect(node.outputs.size).toBe(3);
                    expect(node.outputs.has('intelligence')).toBe(true);
                    done();
                }, 50);
            }, 50);
        });
        
        it('should capitalize port names', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(node.outputs.get('strength')?.name).toBe('Strength');
                expect(node.outputs.get('agility')?.name).toBe('Agility');
                done();
            }, 50);
        });
    });

    describe('Property Configuration', () => {
        
        it('should configure all properties via EventBus', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                const props = node.getProperties();
                expect(props.modId).toBe('test-mod');
                expect(props.entityId).toBe('entity-001');
                expect(props.statKeys).toEqual(['strength', 'agility']);
                done();
            }, 50);
        });
        
        it('should update individual properties', (done) => {
            const node = new MultiValueNode();
            
            // Initial config
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength']
            });
            
            setTimeout(() => {
                // Update entityId only
                eventBus.publish(`node:configure:${node.nodeId}`, {
                    entityId: 'entity-002'
                });
                
                setTimeout(() => {
                    const props = node.getProperties();
                    expect(props.modId).toBe('test-mod'); // Unchanged
                    expect(props.entityId).toBe('entity-002'); // Changed
                    expect(props.statKeys).toEqual(['strength']); // Unchanged
                    done();
                }, 50);
            }, 50);
        });
    });

    describe('Batch Value Fetching', () => {
        
        it('should fetch multiple values from StatManager', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility', 'intelligence']
            });
            
            setTimeout(() => {
                expect(node.getValue('strength')).toBe(15);
                expect(node.getValue('agility')).toBe(10);
                expect(node.getValue('intelligence')).toBe(18);
                done();
            }, 100);
        });
        
        it('should return 0 for unconfigured stat', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength']
            });
            
            setTimeout(() => {
                expect(node.getValue('nonexistent')).toBe(0);
                done();
            }, 50);
        });
        
        it('should handle missing properties gracefully', (done) => {
            const node = new MultiValueNode();
            
            // Trigger fetch without configuration
            eventBus.publish(`node:get-values:${node.nodeId}`, {});
            
            setTimeout(() => {
                const values = node.getValues();
                expect(values.size).toBe(0);
                done();
            }, 50);
        });
    });

    describe('Auto-Update on stat:changed', () => {
        
        it('should update when stat changes', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(node.getValue('strength')).toBe(15);
                
                // Change stat
                statManager.setStat('entity-001', 'strength', 20);
                
                setTimeout(() => {
                    expect(node.getValue('strength')).toBe(20);
                    expect(node.getValue('agility')).toBe(10); // Unchanged
                    done();
                }, 100);
            }, 100);
        });
        
        it('should ignore stat changes for different entities', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength']
            });
            
            setTimeout(() => {
                expect(node.getValue('strength')).toBe(15);
                
                // Change stat for DIFFERENT entity
                statManager.setStat('entity-002', 'strength', 99);
                
                setTimeout(() => {
                    expect(node.getValue('strength')).toBe(15); // Unchanged
                    done();
                }, 100);
            }, 100);
        });
        
        it('should ignore stat changes for stats not in statKeys', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength'] // Only strength
            });
            
            setTimeout(() => {
                // Change agility (NOT in statKeys)
                statManager.setStat('entity-001', 'agility', 99);
                
                setTimeout(() => {
                    expect(node.getValue('agility')).toBe(0); // NOT fetched
                    done();
                }, 100);
            }, 100);
        });
    });

    describe('EventBus Value Publishing', () => {
        
        it('should publish all values to EventBus', (done) => {
            const node = new MultiValueNode();
            
            let publishedData: any = null;
            eventBus.subscribe(`node:values:${node.nodeId}`, (data) => {
                publishedData = data;
            });
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(publishedData).toBeDefined();
                expect(publishedData.nodeId).toBe(node.nodeId);
                expect(publishedData.values).toEqual({
                    strength: 15,
                    agility: 10
                });
                expect(publishedData.timestamp).toBeDefined();
                done();
            }, 100);
        });
        
        it('should publish individual values', (done) => {
            const node = new MultiValueNode();
            
            let strengthValue: any = null;
            let agilityValue: any = null;
            
            eventBus.subscribe(`node:value:${node.nodeId}:strength`, (data) => {
                strengthValue = data;
            });
            
            eventBus.subscribe(`node:value:${node.nodeId}:agility`, (data) => {
                agilityValue = data;
            });
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            setTimeout(() => {
                expect(strengthValue).toBeDefined();
                expect(strengthValue.value).toBe(15);
                expect(strengthValue.statKey).toBe('strength');
                
                expect(agilityValue).toBeDefined();
                expect(agilityValue.value).toBe(10);
                expect(agilityValue.statKey).toBe('agility');
                done();
            }, 100);
        });
    });

    describe('Multiple Nodes', () => {
        
        it('should handle multiple nodes independently', (done) => {
            const node1 = new MultiValueNode();
            const node2 = new MultiValueNode();
            
            // Configure node1 with strength + agility
            eventBus.publish(`node:configure:${node1.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility']
            });
            
            // Configure node2 with intelligence only
            eventBus.publish(`node:configure:${node2.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['intelligence']
            });
            
            setTimeout(() => {
                expect(node1.getValue('strength')).toBe(15);
                expect(node1.getValue('agility')).toBe(10);
                expect(node1.getValue('intelligence')).toBe(0); // Not in node1
                
                expect(node2.getValue('strength')).toBe(0); // Not in node2
                expect(node2.getValue('agility')).toBe(0); // Not in node2
                expect(node2.getValue('intelligence')).toBe(18);
                done();
            }, 100);
        });
    });

    describe('getValues API', () => {
        
        it('should return Map of all values', (done) => {
            const node = new MultiValueNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKeys: ['strength', 'agility', 'intelligence']
            });
            
            setTimeout(() => {
                const values = node.getValues();
                
                expect(values).toBeInstanceOf(Map);
                expect(values.size).toBe(3);
                expect(values.get('strength')).toBe(15);
                expect(values.get('agility')).toBe(10);
                expect(values.get('intelligence')).toBe(18);
                done();
            }, 100);
        });
    });
});
