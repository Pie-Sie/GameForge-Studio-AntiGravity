/**
 * Unit Tests for LogicGraphDragService
 * 
 * Test Coverage:
 * - Singleton Pattern
 * - Initialization & Configuration
 * - Connection Drag (port-to-port)
 * - Node Drag (single & multi-select)
 * - Group Drag (with descendants)
 * - Coordinate Transformation
 * - EventBus Integration
 * - Cleanup
 */

import { LogicGraphDragService, ConnectionDragState, GroupData } from '../../src/core/services/logicgraph/LogicGraphDragService';
import { EventBus } from '../../src/core/ecs/EventBus';
import { Graph } from '../../src/core/graph/Graph';
import { createNode } from '../../src/core/graph/nodeFactory';

describe('LogicGraphDragService', () => {
    let service: LogicGraphDragService;
    let eventBus: EventBus;
    let graph: Graph;
    let publishedEvents: Array<{ topic: string; payload: any }>;
    
    beforeEach(() => {
        // Reset singleton
        LogicGraphDragService.resetInstance();
        service = LogicGraphDragService.getInstance();
        eventBus = EventBus.getInstance();
        graph = new Graph();
        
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
        service.cleanup();
    });
    
    // ============================================================================
    // SINGLETON PATTERN
    // ============================================================================
    
    describe('Singleton Pattern', () => {
        test('should return the same instance on multiple calls', () => {
            const instance1 = LogicGraphDragService.getInstance();
            const instance2 = LogicGraphDragService.getInstance();
            expect(instance1).toBe(instance2);
        });
        
        test('should reset instance correctly', () => {
            const instance1 = LogicGraphDragService.getInstance();
            LogicGraphDragService.resetInstance();
            const instance2 = LogicGraphDragService.getInstance();
            expect(instance1).not.toBe(instance2);
        });
    });
    
    // ============================================================================
    // INITIALIZATION & CONFIGURATION
    // ============================================================================
    
    describe('Initialization & Configuration', () => {
        test('should set graph reference', () => {
            expect(() => service.setGraph(graph)).not.toThrow();
        });
        
        test('should set SVG element', () => {
            const mockSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            expect(() => service.setSvgElement(mockSvg)).not.toThrow();
        });
        
        test('should set selected nodes', () => {
            const selectedNodes = new Set(['node-1', 'node-2']);
            expect(() => service.setSelectedNodes(selectedNodes)).not.toThrow();
        });
        
        test('should set groups data', () => {
            const groups: GroupData[] = [
                { id: 'group-1', x: 0, y: 0, width: 200, height: 300 },
                { id: 'group-2', x: 100, y: 100, width: 150, height: 200, parentId: 'group-1' },
            ];
            expect(() => service.setGroups(groups)).not.toThrow();
        });
    });
    
    // ============================================================================
    // CONNECTION DRAG
    // ============================================================================
    
    describe('Connection Drag', () => {
        beforeEach(() => {
            service.setGraph(graph);
        });
        
        test('should start connection drag from output port', () => {
            service.startConnectionDrag('node-1', 'output-1', 'number', true, 100, 200);
            
            const state = service.getConnectionDragState();
            expect(state.isDragging).toBe(true);
            expect(state.sourceNodeId).toBe('node-1');
            expect(state.sourcePortName).toBe('output-1');
            expect(state.isOutputPort).toBe(true);
            expect(state.currentMouseX).toBe(100);
            expect(state.currentMouseY).toBe(200);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:connection-start',
                payload: { sourceNodeId: 'node-1', sourcePortName: 'output-1', isOutputPort: true }
            });
        });
        
        test('should start connection drag from input port', () => {
            service.startConnectionDrag('node-2', 'input-1', 'string', false, 50, 75);
            
            const state = service.getConnectionDragState();
            expect(state.isDragging).toBe(true);
            expect(state.isOutputPort).toBe(false);
        });
        
        test('should update connection drag position', () => {
            service.startConnectionDrag('node-1', 'output-1', 'number', true, 100, 200);
            
            // Mock nodes for hit detection
            const mockNodes = [
                {
                    id: 'node-2',
                    x: 300,
                    y: 100,
                    inputs: new Map([['input-1', { id: 'input-1', name: 'Input', dataType: 'number' }]]),
                    outputs: new Map(),
                }
            ];
            
            service.updateConnectionDrag(320, 150, mockNodes);
            
            const state = service.getConnectionDragState();
            expect(state.currentMouseX).toBe(320);
            expect(state.currentMouseY).toBe(150);
        });
        
        test('should end connection drag without creating connection (no target)', () => {
            service.startConnectionDrag('node-1', 'output-1', 'number', true, 100, 200);
            
            const result = service.endConnectionDrag();
            
            expect(result).toBe(false);
            expect(service.getConnectionDragState().isDragging).toBe(false);
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:connection-cancelled',
                payload: {}
            });
        });
        
        test('should reset connection drag state after end', () => {
            service.startConnectionDrag('node-1', 'output-1', 'number', true, 100, 200);
            service.endConnectionDrag();
            
            const state = service.getConnectionDragState();
            expect(state.isDragging).toBe(false);
            expect(state.sourceNodeId).toBe(null);
            expect(state.targetNodeId).toBe(null);
        });
    });
    
    // ============================================================================
    // NODE DRAG
    // ============================================================================
    
    describe('Node Drag', () => {
        beforeEach(() => {
            service.setGraph(graph);
        });
        
        test('should handle single node drag', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            graph.addNode(node1);
            
            service.setSelectedNodes(new Set());
            service.handleNodeDragged(node1.id, 50, 30);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:node-moved',
                payload: { nodeId: node1.id, deltaX: 50, deltaY: 30 }
            });
        });
        
        test('should handle multi-select node drag', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            const node3 = createNode('AddNode', 300, 300)!;
            graph.addNode(node1);
            graph.addNode(node2);
            graph.addNode(node3);
            
            const selectedNodes = new Set([node1.id, node2.id, node3.id]);
            service.setSelectedNodes(selectedNodes);
            
            // Initial positions
            const node2InitialX = node2.x;
            const node2InitialY = node2.y;
            const node3InitialX = node3.x;
            const node3InitialY = node3.y;
            
            // Drag node1 by (50, 30)
            service.handleNodeDragged(node1.id, 50, 30);
            
            // node2 and node3 should also move (node1 already moved in Node.tsx)
            expect(node2.x).toBe(node2InitialX + 50);
            expect(node2.y).toBe(node2InitialY + 30);
            expect(node3.x).toBe(node3InitialX + 50);
            expect(node3.y).toBe(node3InitialY + 30);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:multi-node-moved',
                payload: expect.objectContaining({
                    nodeIds: expect.arrayContaining([node1.id, node2.id, node3.id]),
                    deltaX: 50,
                    deltaY: 30
                })
            });
        });
        
        test('should not move other nodes if dragged node is not selected', () => {
            const node1 = createNode('AddNode', 100, 100)!;
            const node2 = createNode('AddNode', 200, 200)!;
            graph.addNode(node1);
            graph.addNode(node2);
            
            // Only node2 is selected, but we drag node1
            service.setSelectedNodes(new Set([node2.id]));
            
            const node2InitialX = node2.x;
            const node2InitialY = node2.y;
            
            service.handleNodeDragged(node1.id, 50, 30);
            
            // node2 should NOT move
            expect(node2.x).toBe(node2InitialX);
            expect(node2.y).toBe(node2InitialY);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:node-moved',
                payload: { nodeId: node1.id, deltaX: 50, deltaY: 30 }
            });
        });
    });
    
    // ============================================================================
    // GROUP DRAG
    // ============================================================================
    
    describe('Group Drag', () => {
        let groups: GroupData[];
        
        beforeEach(() => {
            groups = [
                { id: 'group-1', x: 100, y: 100, width: 200, height: 300 },
                { id: 'group-2', x: 150, y: 150, width: 150, height: 200, parentId: 'group-1' },
                { id: 'group-3', x: 170, y: 170, width: 100, height: 100, parentId: 'group-2' },
                { id: 'group-4', x: 400, y: 400, width: 200, height: 200 }, // Independent group
            ];
            service.setGroups(groups);
        });
        
        test('should start group drag', () => {
            service.startGroupDrag('group-1', 100, 100);
            
            const state = service.getGroupDragState();
            expect(state.active).toBe(true);
            expect(state.groupId).toBe('group-1');
            expect(state.startX).toBe(100);
            expect(state.startY).toBe(100);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:group-start',
                payload: { groupId: 'group-1' }
            });
        });
        
        test('should update group drag and move group with descendants', () => {
            service.startGroupDrag('group-1', 100, 100);
            
            const initialGroup1X = groups[0].x;
            const initialGroup2X = groups[1].x;
            const initialGroup3X = groups[2].x;
            const initialGroup4X = groups[3].x;
            
            // Drag group-1 by (50, 30)
            service.updateGroupDrag(150, 130);
            
            // group-1, group-2, group-3 should move (descendants)
            expect(groups[0].x).toBe(initialGroup1X + 50);
            expect(groups[0].y).toBe(100 + 30);
            expect(groups[1].x).toBe(initialGroup2X + 50);
            expect(groups[1].y).toBe(150 + 30);
            expect(groups[2].x).toBe(initialGroup3X + 50);
            expect(groups[2].y).toBe(170 + 30);
            
            // group-4 should NOT move (independent)
            expect(groups[3].x).toBe(initialGroup4X);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:group-moved',
                payload: expect.objectContaining({
                    groupId: 'group-1',
                    movedGroupIds: expect.arrayContaining(['group-1', 'group-2', 'group-3']),
                    deltaX: 50,
                    deltaY: 30
                })
            });
        });
        
        test('should end group drag', () => {
            service.startGroupDrag('group-1', 100, 100);
            service.endGroupDrag();
            
            const state = service.getGroupDragState();
            expect(state.active).toBe(false);
            expect(state.groupId).toBe(null);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:group-end',
                payload: { groupId: 'group-1' }
            });
        });
        
        test('should drag only selected group and its children (not siblings)', () => {
            service.startGroupDrag('group-2', 150, 150);
            
            const initialGroup1X = groups[0].x;
            const initialGroup2X = groups[1].x;
            const initialGroup3X = groups[2].x;
            
            // Drag group-2 by (40, 20)
            service.updateGroupDrag(190, 170);
            
            // group-2 and group-3 should move (group-3 is child of group-2)
            expect(groups[1].x).toBe(initialGroup2X + 40);
            expect(groups[2].x).toBe(initialGroup3X + 40);
            
            // group-1 should NOT move (parent, not selected)
            expect(groups[0].x).toBe(initialGroup1X);
        });
    });
    
    // ============================================================================
    // COORDINATE TRANSFORMATION
    // ============================================================================
    
    describe('Coordinate Transformation', () => {
        test('should return null if SVG element not set', () => {
            service.setSvgElement(null);
            const result = service.clientToSvg(100, 200);
            expect(result).toBe(null);
        });
        
        test('should convert client to SVG coordinates', () => {
            // Create mock SVG element with identity transform
            const mockSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            
            // Mock createSVGPoint
            const mockPoint = {
                x: 0,
                y: 0,
                matrixTransform: jest.fn((matrix: DOMMatrix) => {
                    // Simple identity transform for testing
                    return { x: mockPoint.x, y: mockPoint.y };
                })
            };
            mockSvg.createSVGPoint = jest.fn(() => mockPoint as any);
            
            // Mock getScreenCTM
            mockSvg.getScreenCTM = jest.fn(() => {
                return {
                    inverse: () => ({} as DOMMatrix)
                } as DOMMatrix;
            });
            
            service.setSvgElement(mockSvg as SVGSVGElement);
            
            const result = service.clientToSvg(100, 200);
            
            expect(result).not.toBe(null);
            expect(mockSvg.createSVGPoint).toHaveBeenCalled();
        });
    });
    
    // ============================================================================
    // EVENT LISTENERS & CLEANUP
    // ============================================================================
    
    describe('Event Listeners & Cleanup', () => {
        test('should handle window node dragged event', () => {
            service.setGraph(graph);
            const node = createNode('AddNode', 100, 100)!;
            graph.addNode(node);
            
            // Dispatch custom event
            const event = new CustomEvent('logicgraph:nodedragged', {
                detail: { nodeId: node.id, deltaX: 25, deltaY: 15 }
            });
            window.dispatchEvent(event);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:drag:node-moved',
                payload: { nodeId: node.id, deltaX: 25, deltaY: 15 }
            });
        });
        
        test('should cleanup event listeners', () => {
            const listenerSpy = jest.spyOn(window, 'removeEventListener');
            
            service.cleanup();
            
            expect(listenerSpy).toHaveBeenCalledWith('logicgraph:nodedragged', expect.any(Function));
        });
        
        test('should allow multiple cleanup calls without errors', () => {
            expect(() => {
                service.cleanup();
                service.cleanup();
            }).not.toThrow();
        });
    });
});
