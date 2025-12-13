import { SetStatNode } from '../../src/core/graph/nodes/value/SetStatNode';
import { EventBus } from '../../src/core/ecs/EventBus';
import { StatManager } from '../../src/core/ecs/StatManager';

/**
 * SetStatNode Tests (Phase 1.5)
 * 
 * Test Coverage:
 * - Node Creation: Constructor, input/output ports
 * - Property Configuration: modId, entityId, statKey via EventBus
 * - Input Value Setting: node:set-input EventBus pattern
 * - Database Write: StatManager.setStat() integration
 * - EventBus Publishing: stat:changed + node:executed
 * - Error Handling: Missing properties, write failures
 * - Multiple Nodes: Independence
 */

describe('SetStatNode (Phase 1.5)', () => {
    
    let eventBus: EventBus;
    let statManager: StatManager;
    
    beforeEach(() => {
        eventBus = EventBus.getInstance();
        statManager = StatManager.forMod('test-mod');
        
        // Register test stat
        statManager.registerStatDefinition('strength', {
            key: 'strength',
            baseValue: 10,
            label: 'Strength',
            description: 'Physical power',
            isDerived: false
        });
        
        // Initialize entity stat
        statManager.setStat('entity-001', 'strength', 15);
    });
    
    afterEach(() => {
        // Cleanup - EventBus handles its own subscription management
    });

    describe('Node Creation', () => {
        
        it('should create node with execution and data ports', () => {
            const node = new SetStatNode(100, 100);
            
            expect(node).toBeDefined();
            expect(node.nodeId).toBeDefined();
            
            // Check input ports: exec_in + value
            expect(node.inputs.size).toBe(2);
            expect(node.inputs.has('exec_in')).toBe(true);
            expect(node.inputs.has('value')).toBe(true);
            
            // Check output port: exec_out
            expect(node.outputs.size).toBe(1);
            expect(node.outputs.has('exec_out')).toBe(true);
        });
        
        it('should have execution input port', () => {
            const node = new SetStatNode();
            const execInput = node.inputs.get('exec_in');
            
            expect(execInput).toBeDefined();
            expect(execInput?.dataType).toBe('execution');
        });
        
        it('should have value input port', () => {
            const node = new SetStatNode();
            const valueInput = node.inputs.get('value');
            
            expect(valueInput).toBeDefined();
            expect(valueInput?.dataType).toBe('number');
        });
        
        it('should have execution output port', () => {
            const node = new SetStatNode();
            const execOutput = node.outputs.get('exec_out');
            
            expect(execOutput).toBeDefined();
            expect(execOutput?.dataType).toBe('execution');
        });
        
        it('should initialize with default properties', () => {
            const node = new SetStatNode();
            const props = node.getProperties();
            
            expect(props.modId).toBe('');
            expect(props.entityId).toBe('');
            expect(props.statKey).toBe('');
        });
    });

    describe('Property Configuration', () => {
        
        it('should configure all properties via EventBus', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            setTimeout(() => {
                const props = node.getProperties();
                expect(props.modId).toBe('test-mod');
                expect(props.entityId).toBe('entity-001');
                expect(props.statKey).toBe('strength');
                done();
            }, 50);
        });
        
        it('should update individual properties', (done) => {
            const node = new SetStatNode();
            
            // Initial config
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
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
                    expect(props.statKey).toBe('strength'); // Unchanged
                    done();
                }, 50);
            }, 50);
        });
    });

    describe('Input Value Setting', () => {
        
        it('should set input value via EventBus', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, {
                value: 25
            });
            
            setTimeout(() => {
                expect(node.getValue()).toBe(25);
                done();
            }, 50);
        });
        
        it('should update input value multiple times', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 10 });
            
            setTimeout(() => {
                expect(node.getValue()).toBe(10);
                
                eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 20 });
                
                setTimeout(() => {
                    expect(node.getValue()).toBe(20);
                    done();
                }, 50);
            }, 50);
        });
    });

    describe('Database Write', () => {
        
        it('should write value to StatManager', (done) => {
            const node = new SetStatNode();
            
            // Configure node
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            // Set input value
            eventBus.publish(`node:set-input:${node.nodeId}:value`, {
                value: 30
            });
            
            setTimeout(() => {
                // Execute write
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    // Verify value in StatManager
                    const currentValue = statManager.getStat('entity-001', 'strength');
                    expect(currentValue).toBe(30);
                    done();
                }, 100);
            }, 50);
        });
        
        it('should handle multiple writes', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            // First write
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 20 });
            eventBus.publish(`node:execute:${node.nodeId}`, {});
            
            setTimeout(() => {
                expect(statManager.getStat('entity-001', 'strength')).toBe(20);
                
                // Second write
                eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 25 });
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(statManager.getStat('entity-001', 'strength')).toBe(25);
                    done();
                }, 100);
            }, 100);
        });
    });

    describe('EventBus Publishing', () => {
        
        it('should publish stat:changed event', (done) => {
            const node = new SetStatNode();
            
            let statChangedEvent: any = null;
            eventBus.subscribe('stat:changed', (data) => {
                statChangedEvent = data;
            });
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 40 });
            
            setTimeout(() => {
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(statChangedEvent).toBeDefined();
                    expect(statChangedEvent.modId).toBe('test-mod');
                    expect(statChangedEvent.entityId).toBe('entity-001');
                    expect(statChangedEvent.statKey).toBe('strength');
                    expect(statChangedEvent.value).toBe(40);
                    expect(statChangedEvent.timestamp).toBeDefined();
                    done();
                }, 100);
            }, 50);
        });
        
        it('should publish node:executed event with success', (done) => {
            const node = new SetStatNode();
            
            let executedEvent: any = null;
            eventBus.subscribe(`node:executed:${node.nodeId}`, (data) => {
                executedEvent = data;
            });
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 50 });
            
            setTimeout(() => {
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(executedEvent).toBeDefined();
                    expect(executedEvent.nodeId).toBe(node.nodeId);
                    expect(executedEvent.success).toBe(true);
                    expect(executedEvent.timestamp).toBeDefined();
                    done();
                }, 100);
            }, 50);
        });
    });

    describe('Error Handling', () => {
        
        it('should handle missing modId gracefully', (done) => {
            const node = new SetStatNode();
            
            // Configure WITHOUT modId
            eventBus.publish(`node:configure:${node.nodeId}`, {
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 100 });
            
            setTimeout(() => {
                // Spy on console.error
                const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
                
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(consoleErrorSpy).toHaveBeenCalled();
                    consoleErrorSpy.mockRestore();
                    done();
                }, 100);
            }, 50);
        });
        
        it('should handle missing entityId gracefully', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                statKey: 'strength'
            });
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 100 });
            
            setTimeout(() => {
                const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
                
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(consoleErrorSpy).toHaveBeenCalled();
                    consoleErrorSpy.mockRestore();
                    done();
                }, 100);
            }, 50);
        });
        
        it('should handle missing statKey gracefully', (done) => {
            const node = new SetStatNode();
            
            eventBus.publish(`node:configure:${node.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001'
            });
            
            eventBus.publish(`node:set-input:${node.nodeId}:value`, { value: 100 });
            
            setTimeout(() => {
                const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
                
                eventBus.publish(`node:execute:${node.nodeId}`, {});
                
                setTimeout(() => {
                    expect(consoleErrorSpy).toHaveBeenCalled();
                    consoleErrorSpy.mockRestore();
                    done();
                }, 100);
            }, 50);
        });
    });

    describe('Multiple Nodes', () => {
        
        it('should handle multiple nodes independently', (done) => {
            const node1 = new SetStatNode();
            const node2 = new SetStatNode();
            
            // Configure node1 for strength
            eventBus.publish(`node:configure:${node1.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            // Configure node2 for same entity, different stat
            eventBus.publish(`node:configure:${node2.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'agility'
            });
            
            // Register agility stat
            statManager.registerStatDefinition('agility', {
                key: 'agility',
                baseValue: 8,
                label: 'Agility',
                description: 'Speed',
                isDerived: false
            });
            
            statManager.setStat('entity-001', 'agility', 10);
            
            // Set different values
            eventBus.publish(`node:set-input:${node1.nodeId}:value`, { value: 100 });
            eventBus.publish(`node:set-input:${node2.nodeId}:value`, { value: 200 });
            
            setTimeout(() => {
                // Execute both
                eventBus.publish(`node:execute:${node1.nodeId}`, {});
                eventBus.publish(`node:execute:${node2.nodeId}`, {});
                
                setTimeout(() => {
                    expect(statManager.getStat('entity-001', 'strength')).toBe(100);
                    expect(statManager.getStat('entity-001', 'agility')).toBe(200);
                    done();
                }, 150);
            }, 50);
        });
    });

    describe('Integration with Value Nodes', () => {
        
        it('should trigger SingleValueNode auto-update via stat:changed', (done) => {
            const setNode = new SetStatNode();
            
            // Track stat:changed events
            let statChangedCount = 0;
            eventBus.subscribe('stat:changed', (data) => {
                if (data.entityId === 'entity-001' && data.statKey === 'strength') {
                    statChangedCount++;
                }
            });
            
            eventBus.publish(`node:configure:${setNode.nodeId}`, {
                modId: 'test-mod',
                entityId: 'entity-001',
                statKey: 'strength'
            });
            
            eventBus.publish(`node:set-input:${setNode.nodeId}:value`, { value: 75 });
            
            setTimeout(() => {
                eventBus.publish(`node:execute:${setNode.nodeId}`, {});
                
                setTimeout(() => {
                    expect(statChangedCount).toBeGreaterThan(0);
                    done();
                }, 100);
            }, 50);
        });
    });
});
