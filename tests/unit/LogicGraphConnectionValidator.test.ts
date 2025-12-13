/**
 * Unit Tests for LogicGraphConnectionValidator
 * 
 * Test Coverage:
 * - Singleton Pattern
 * - Comprehensive Validation (all 7 checks)
 * - Duplicate Connection Detection
 * - Cycle Detection (DFS algorithm)
 * - Batch Validation
 * - Valid Targets Discovery
 * - Error Types & Messages
 */

import { LogicGraphConnectionValidator, ValidationError, ConnectionDefinition } from '../../src/core/services/logicgraph/LogicGraphConnectionValidator';
import { EventBus } from '../../src/core/ecs/EventBus';
import { Graph } from '../../src/core/graph/Graph';
import { createNode } from '../../src/core/graph/nodeFactory';
import { Connection } from '../../src/core/graph/Connection';

describe('LogicGraphConnectionValidator', () => {
    let validator: LogicGraphConnectionValidator;
    let eventBus: EventBus;
    let graph: Graph;
    let publishedEvents: Array<{ topic: string; payload: any }>;
    
    beforeEach(() => {
        // Reset singleton
        LogicGraphConnectionValidator.resetInstance();
        validator = LogicGraphConnectionValidator.getInstance();
        eventBus = EventBus.getInstance();
        graph = new Graph();
        
        validator.setGraph(graph);
        
        // Track published events
        publishedEvents = [];
        const originalPublish = eventBus.publish.bind(eventBus);
        jest.spyOn(eventBus, 'publish').mockImplementation((topic, payload) => {
            publishedEvents.push({ topic, payload });
            return originalPublish(topic, payload);
        });
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
        validator.cleanup();
    });
    
    // ============================================================================
    // SINGLETON PATTERN
    // ============================================================================
    
    describe('Singleton Pattern', () => {
        test('should return the same instance on multiple calls', () => {
            const instance1 = LogicGraphConnectionValidator.getInstance();
            const instance2 = LogicGraphConnectionValidator.getInstance();
            expect(instance1).toBe(instance2);
        });
        
        test('should reset instance correctly', () => {
            const instance1 = LogicGraphConnectionValidator.getInstance();
            LogicGraphConnectionValidator.resetInstance();
            const instance2 = LogicGraphConnectionValidator.getInstance();
            expect(instance1).not.toBe(instance2);
        });
    });
    
    // ============================================================================
    // NODE EXISTENCE VALIDATION
    // ============================================================================
    
    describe('Node Existence Validation', () => {
        test('should fail if graph not initialized', () => {
            validator.setGraph(null as any);
            
            const result = validator.validateConnection({
                fromNodeId: 'node-1',
                fromPortId: 'out',
                toNodeId: 'node-2',
                toPortId: 'in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.error).toContain('Graph not initialized');
        });
        
        test('should fail if source node not found', () => {
            const result = validator.validateConnection({
                fromNodeId: 'nonexistent',
                fromPortId: 'out',
                toNodeId: 'node-2',
                toPortId: 'in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.NODE_NOT_FOUND);
            expect(result.error).toContain('Source node');
        });
        
        test('should fail if target node not found', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            graph.addNode(node1);
            
            const result = validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'result_out',
                toNodeId: 'nonexistent',
                toPortId: 'in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.NODE_NOT_FOUND);
            expect(result.error).toContain('Target node');
        });
    });
    
    // ============================================================================
    // SELF CONNECTION VALIDATION
    // ============================================================================
    
    describe('Self Connection Validation', () => {
        test('should fail if connecting node to itself', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            graph.addNode(node1);
            
            const result = validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'result_out',
                toNodeId: node1.id,
                toPortId: 'a_in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.SELF_CONNECTION);
            expect(result.error).toContain('Cannot connect node to itself');
        });
    });
    
    // ============================================================================
    // PORT EXISTENCE VALIDATION
    // ============================================================================
    
    describe('Port Existence Validation', () => {
        test('should fail if output port not found', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            const result = validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'nonexistent_port',
                toNodeId: node2.id,
                toPortId: 'a_in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.PORT_NOT_FOUND);
            expect(result.error).toContain('Output port');
        });
        
        test('should fail if input port not found', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            const result = validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'result_out',
                toNodeId: node2.id,
                toPortId: 'nonexistent_port',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.PORT_NOT_FOUND);
            expect(result.error).toContain('Input port');
        });
    });
    
    // ============================================================================
    // TYPE COMPATIBILITY VALIDATION
    // ============================================================================
    
    describe('Type Compatibility Validation', () => {
        test('should pass for compatible types (number → number)', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            const result = validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'result_out', // number output
                toNodeId: node2.id,
                toPortId: 'a_in', // number input
            });
            
            expect(result.valid).toBe(true);
        });
    });
    
    // ============================================================================
    // DUPLICATE CONNECTION DETECTION
    // ============================================================================
    
    describe('Duplicate Connection Detection', () => {
        test('should fail if input port already has connection', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            // Create existing connection: node1 → node3
            const existingConn = new Connection(
                node1.id,
                'result_out',
                node3.id,
                'a_in'
            );
            graph.addConnection(existingConn);
            
            // Try to create duplicate: node2 → node3 (same input port)
            const result = validator.validateConnection({
                fromNodeId: node2.id,
                fromPortId: 'result_out',
                toNodeId: node3.id,
                toPortId: 'a_in', // Already connected!
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.DUPLICATE_CONNECTION);
            expect(result.error).toContain('already has a connection');
        });
        
        test('should pass if connecting to different input port', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            // Existing: node1 → node3.a_in
            const existingConn = new Connection(node1.id, 'result_out', node3.id, 'a_in');
            graph.addConnection(existingConn);
            
            // New: node2 → node3.b_in (different port)
            const result = validator.validateConnection({
                fromNodeId: node2.id,
                fromPortId: 'result_out',
                toNodeId: node3.id,
                toPortId: 'b_in', // Different input port!
            });
            
            expect(result.valid).toBe(true);
        });
        
        test('should detect duplicate via hasDuplicateConnection()', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            // Create connection: node1 → node3.a_in
            const conn = new Connection(node1.id, 'result_out', node3.id, 'a_in');
            graph.addConnection(conn);
            
            // Check duplicate: node2 → node3.a_in (same input port!)
            const isDuplicate = validator.hasDuplicateConnection({
                fromNodeId: node2.id,
                fromPortId: 'result_out',
                toNodeId: node3.id,
                toPortId: 'a_in', // Same input port already connected
            });
            
            expect(isDuplicate).toBe(true);
        });
    });
    
    // ============================================================================
    // CYCLE DETECTION
    // ============================================================================
    
    describe('Cycle Detection', () => {
        test('should detect simple cycle (A → B → A)', () => {
            const nodeA = createNode('AddNode', 100, 100)!;
            const nodeB = createNode('AddNode', 200, 200)!;
            graph.addNode(nodeA);
            graph.addNode(nodeB);
            
            // Existing: A → B
            const connAB = new Connection(nodeA.id, 'result_out', nodeB.id, 'a_in');
            graph.addConnection(connAB);
            
            // Try to add: B → A (creates cycle!)
            const result = validator.validateConnection({
                fromNodeId: nodeB.id,
                fromPortId: 'result_out',
                toNodeId: nodeA.id,
                toPortId: 'a_in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.CYCLE_DETECTED);
            expect(result.error).toContain('cycle');
        });
        
        test('should detect complex cycle (A → B → C → A)', () => {
            const nodeA = createNode('AddNode', 100, 100)!;
            const nodeB = createNode('AddNode', 200, 200)!;
            const nodeC = createNode('AddNode', 300, 300)!;
            graph.addNode(nodeA);
            graph.addNode(nodeB);
            graph.addNode(nodeC);
            
            // Existing: A → B → C
            const connAB = new Connection(nodeA.id, 'result_out', nodeB.id, 'a_in');
            const connBC = new Connection(nodeB.id, 'result_out', nodeC.id, 'a_in');
            graph.addConnection(connAB);
            graph.addConnection(connBC);
            
            // Try to add: C → A (creates cycle!)
            const result = validator.validateConnection({
                fromNodeId: nodeC.id,
                fromPortId: 'result_out',
                toNodeId: nodeA.id,
                toPortId: 'a_in',
            });
            
            expect(result.valid).toBe(false);
            expect(result.errorType).toBe(ValidationError.CYCLE_DETECTED);
        });
        
        test('should allow non-cyclic connections (A → B, C → D)', () => {
            const nodeA = createNode('AddNode', 100, 100)!;
            const nodeB = createNode('AddNode', 200, 200)!;
            const nodeC = createNode('AddNode', 300, 300)!;
            const nodeD = createNode('AddNode', 400, 400)!;
            graph.addNode(nodeA);
            graph.addNode(nodeB);
            graph.addNode(nodeC);
            graph.addNode(nodeD);
            
            // Existing: A → B
            const connAB = new Connection(nodeA.id, 'result_out', nodeB.id, 'a_in');
            graph.addConnection(connAB);
            
            // New: C → D (no cycle)
            const result = validator.validateConnection({
                fromNodeId: nodeC.id,
                fromPortId: 'result_out',
                toNodeId: nodeD.id,
                toPortId: 'a_in',
            });
            
            expect(result.valid).toBe(true);
        });
        
        test('should detect cycle in entire graph via hasAnyCycle()', () => {
            const nodeA = createNode('AddNode', 100, 100)!;
            const nodeB = createNode('AddNode', 200, 200)!;
            const nodeC = createNode('AddNode', 300, 300)!;
            graph.addNode(nodeA);
            graph.addNode(nodeB);
            graph.addNode(nodeC);
            
            // Create cycle: A → B → C → A
            graph.addConnection(new Connection(nodeA.id, 'result_out', nodeB.id, 'a_in'));
            graph.addConnection(new Connection(nodeB.id, 'result_out', nodeC.id, 'a_in'));
            graph.addConnection(new Connection(nodeC.id, 'result_out', nodeA.id, 'a_in'));
            
            expect(validator.hasAnyCycle()).toBe(true);
        });
        
        test('should return false for acyclic graph via hasAnyCycle()', () => {
            const nodeA = createNode('AddNode', 100, 100)!;
            const nodeB = createNode('AddNode', 200, 200)!;
            const nodeC = createNode('AddNode', 300, 300)!;
            graph.addNode(nodeA);
            graph.addNode(nodeB);
            graph.addNode(nodeC);
            
            // Linear chain: A → B → C
            graph.addConnection(new Connection(nodeA.id, 'result_out', nodeB.id, 'a_in'));
            graph.addConnection(new Connection(nodeB.id, 'result_out', nodeC.id, 'a_in'));
            
            expect(validator.hasAnyCycle()).toBe(false);
        });
    });
    
    // ============================================================================
    // BATCH VALIDATION
    // ============================================================================
    
    describe('Batch Validation', () => {
        test('should validate multiple connections', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            const connections: ConnectionDefinition[] = [
                {
                    fromNodeId: node1.id,
                    fromPortId: 'result_out',
                    toNodeId: node2.id,
                    toPortId: 'a_in',
                },
                {
                    fromNodeId: node2.id,
                    fromPortId: 'result_out',
                    toNodeId: node3.id,
                    toPortId: 'a_in',
                },
            ];
            
            const results = validator.validateConnections(connections);
            
            expect(results).toHaveLength(2);
            expect(results[0].valid).toBe(true);
            expect(results[1].valid).toBe(true);
        });
    });
    
    // ============================================================================
    // VALID TARGETS DISCOVERY
    // ============================================================================
    
    describe('Valid Targets Discovery', () => {
        test('should find all valid connection targets', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            const validTargets = validator.getValidTargets(node1.id, 'result_out');
            
            expect(validTargets).toContain(node2.id);
            expect(validTargets).toContain(node3.id);
            expect(validTargets).not.toContain(node1.id); // No self-connection
        });
        
        test('should exclude targets that would create cycle', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            // Create connection: node1 → node2
            graph.addConnection(new Connection(node1.id, 'result_out', node2.id, 'a_in'));
            
            // Get valid targets for node2 (should exclude node1 due to cycle)
            const validTargets = validator.getValidTargets(node2.id, 'result_out');
            
            expect(validTargets).not.toContain(node1.id);
        });
    });
    
    // ============================================================================
    // EVENT BUS INTEGRATION
    // ============================================================================
    
    describe('EventBus Integration', () => {
        test('should emit validated event on successful validation', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            validator.validateConnection({
                fromNodeId: node1.id,
                fromPortId: 'result_out',
                toNodeId: node2.id,
                toPortId: 'a_in',
            });
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:connection:validated',
                payload: expect.objectContaining({
                    valid: true,
                })
            });
        });
    });
    
    // ============================================================================
    // CLEANUP
    // ============================================================================
    
    describe('Cleanup', () => {
        test('should cleanup without errors', () => {
            expect(() => validator.cleanup()).not.toThrow();
        });
        
        test('should allow multiple cleanup calls', () => {
            expect(() => {
                validator.cleanup();
                validator.cleanup();
            }).not.toThrow();
        });
    });
});

