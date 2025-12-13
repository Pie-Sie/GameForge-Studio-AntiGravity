/**
 * @file LogicGraphPersistenceService.test.ts
 * @description Unit tests for LogicGraphPersistenceService
 * 
 * Test Coverage:
 * - Singleton Pattern
 * - Initialization
 * - Save/Load State (Memory)
 * - Undo/Redo Functionality
 * - History Management (max depth)
 * - localStorage Persistence
 * - Auto-Save (debouncing)
 * - State Migration
 * - EventBus Integration
 * - Edge Cases & Error Handling
 */

import { LogicGraphPersistenceService, LogicGraphState } from '../../src/core/services/logicgraph/LogicGraphPersistenceService';
import { Graph, SerializedGraph } from '../../src/core/graph/Graph';
import { EventBus } from '../../src/core/ecs/EventBus';

describe('LogicGraphPersistenceService', () => {
    let service: LogicGraphPersistenceService;
    let graph: Graph;
    let eventBus: EventBus;
    const projectId = 'test-project-123';
    
    // Mock localStorage
    let localStorageMock: { [key: string]: string } = {};
    
    beforeEach(() => {
        // Reset singleton
        LogicGraphPersistenceService.resetInstance();
        service = LogicGraphPersistenceService.getInstance();
        
        // Create dependencies
        graph = new Graph();
        eventBus = EventBus.getInstance();
        
        // Mock localStorage
        localStorageMock = {};
        Object.defineProperty(window, 'localStorage', {
            value: {
                getItem: (key: string) => localStorageMock[key] || null,
                setItem: (key: string, value: string) => {
                    localStorageMock[key] = value;
                },
                removeItem: (key: string) => {
                    delete localStorageMock[key];
                },
                clear: () => {
                    localStorageMock = {};
                },
            },
            writable: true,
        });
    });
    
    afterEach(() => {
        service.cleanup();
    });
    
    // Helper to create mock state
    const createMockState = (nodeCount: number = 0): LogicGraphState => ({
        graph: {
            nodes: Array.from({ length: nodeCount }, (_, i) => ({
                id: `node-${i}`,
                type: 'test-node',
                x: i * 100,
                y: i * 100,
                inputs: {},
                outputs: {},
            })),
            connections: [],
        } as SerializedGraph,
        groups: [],
        selectedNodeIds: [],
        zoom: { x: 0, y: 0, width: 800, height: 600, scale: 1 },
    });
    
    describe('Singleton Pattern', () => {
        it('should return the same instance on multiple calls', () => {
            const instance1 = LogicGraphPersistenceService.getInstance();
            const instance2 = LogicGraphPersistenceService.getInstance();
            expect(instance1).toBe(instance2);
        });
        
        it('should reset instance correctly', () => {
            const instance1 = LogicGraphPersistenceService.getInstance();
            LogicGraphPersistenceService.resetInstance();
            const instance2 = LogicGraphPersistenceService.getInstance();
            expect(instance1).not.toBe(instance2);
        });
        
        it('should accept config on first instantiation', () => {
            LogicGraphPersistenceService.resetInstance();
            const customService = LogicGraphPersistenceService.getInstance({
                maxHistoryDepth: 10,
                autoSaveDelay: 1000,
            });
            const info = customService.getHistoryInfo();
            expect(info.maxDepth).toBe(10);
        });
    });
    
    describe('Initialization', () => {
        it('should initialize with dependencies', () => {
            expect(() => {
                service.initialize(graph, eventBus, projectId);
            }).not.toThrow();
        });
        
        it('should warn if saving without initialization', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            const state = createMockState();
            service.saveState(state);
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('not initialized'));
            consoleSpy.mockRestore();
        });
    });
    
    describe('Save/Load State (Memory)', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should save state to undo stack', () => {
            const state1 = createMockState(1);
            service.saveState(state1, { skipAutoSave: true });
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(1);
            expect(info.redoCount).toBe(0);
        });
        
        it('should not save duplicate state (no changes)', () => {
            const state1 = createMockState(1);
            service.saveState(state1, { skipAutoSave: true });
            service.saveState(state1, { skipAutoSave: true }); // Same state
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(1); // Only one entry
        });
        
        it('should save multiple different states', () => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            service.saveState(createMockState(3), { skipAutoSave: true });
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(3);
        });
        
        it('should add timestamp metadata to saved state', () => {
            const state1 = createMockState(1);
            const state2 = createMockState(2);
            
            service.saveState(state1, { skipAutoSave: true });
            service.saveState(state2, { skipAutoSave: true }); // Need 2 states for undo
            
            // Access private undoStack via undo() to inspect metadata
            const undoResult = service.undo();
            expect(undoResult).not.toBeNull();
            expect(undoResult?.metadata).toBeDefined();
            expect(undoResult?.metadata?.timestamp).toBeGreaterThan(0);
        });
    });
    
    describe('Undo/Redo Functionality', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should undo to previous state', () => {
            const state1 = createMockState(1);
            const state2 = createMockState(2);
            
            service.saveState(state1, { skipAutoSave: true });
            service.saveState(state2, { skipAutoSave: true });
            
            const undoResult = service.undo();
            expect(undoResult).not.toBeNull();
            expect(undoResult?.graph.nodes.length).toBe(1); // Back to state1
        });
        
        it('should redo to next state', () => {
            const state1 = createMockState(1);
            const state2 = createMockState(2);
            
            service.saveState(state1, { skipAutoSave: true });
            service.saveState(state2, { skipAutoSave: true });
            service.undo(); // Back to state1
            
            const redoResult = service.redo();
            expect(redoResult).not.toBeNull();
            expect(redoResult?.graph.nodes.length).toBe(2); // Forward to state2
        });
        
        it('should return null if no undo available', () => {
            const result = service.undo();
            expect(result).toBeNull();
        });
        
        it('should return null if no redo available', () => {
            const result = service.redo();
            expect(result).toBeNull();
        });
        
        it('should clear redo stack when new state saved', () => {
            const state1 = createMockState(1);
            const state2 = createMockState(2);
            const state3 = createMockState(3);
            
            service.saveState(state1, { skipAutoSave: true });
            service.saveState(state2, { skipAutoSave: true });
            service.undo(); // Redo stack now has state2
            
            expect(service.canRedo()).toBe(true);
            
            service.saveState(state3, { skipAutoSave: true }); // New action
            
            expect(service.canRedo()).toBe(false); // Redo stack cleared
        });
        
        it('should correctly track canUndo/canRedo', () => {
            expect(service.canUndo()).toBe(false);
            expect(service.canRedo()).toBe(false);
            
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            
            expect(service.canUndo()).toBe(true);
            expect(service.canRedo()).toBe(false);
            
            service.undo();
            
            expect(service.canUndo()).toBe(false); // Only 1 state left (need 2 for undo)
            expect(service.canRedo()).toBe(true);
        });
    });
    
    describe('History Management (Max Depth)', () => {
        beforeEach(() => {
            LogicGraphPersistenceService.resetInstance();
            service = LogicGraphPersistenceService.getInstance({ maxHistoryDepth: 3 });
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should respect max history depth', () => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            service.saveState(createMockState(3), { skipAutoSave: true });
            service.saveState(createMockState(4), { skipAutoSave: true }); // Exceeds max
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(3); // Max 3
            expect(info.maxDepth).toBe(3);
        });
        
        it('should remove oldest state when exceeding max depth', () => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            service.saveState(createMockState(3), { skipAutoSave: true });
            service.saveState(createMockState(4), { skipAutoSave: true }); // State1 removed
            
            // Undo twice to reach oldest state
            service.undo();
            const oldestState = service.undo();
            
            expect(oldestState?.graph.nodes.length).toBe(2); // State2 (State1 was removed)
        });
    });
    
    describe('localStorage Persistence', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should persist state to localStorage', () => {
            const state = createMockState(5);
            service.saveState(state, { skipAutoSave: true });
            service.persistToStorage();
            
            const key = `gfs-logic-graph-state:${projectId}`;
            expect(localStorageMock[key]).toBeDefined();
            
            const persisted = JSON.parse(localStorageMock[key]);
            expect(persisted.graph.nodes.length).toBe(5);
        });
        
        it('should load state from localStorage', () => {
            const state = createMockState(3);
            service.saveState(state, { skipAutoSave: true });
            service.persistToStorage();
            
            // Create new service instance (simulates app restart)
            LogicGraphPersistenceService.resetInstance();
            const newService = LogicGraphPersistenceService.getInstance();
            newService.initialize(graph, eventBus, projectId);
            
            const loaded = newService.loadFromStorage();
            expect(loaded).not.toBeNull();
            expect(loaded?.graph.nodes.length).toBe(3);
        });
        
        it('should return null if no saved state exists', () => {
            const loaded = service.loadFromStorage();
            expect(loaded).toBeNull();
        });
        
        it('should clear localStorage for project', () => {
            const state = createMockState(2);
            service.saveState(state, { skipAutoSave: true });
            service.persistToStorage();
            
            const key = `gfs-logic-graph-state:${projectId}`;
            expect(localStorageMock[key]).toBeDefined();
            
            service.clearStorage();
            expect(localStorageMock[key]).toBeUndefined();
        });
        
        it('should warn if persisting without project ID', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
            
            // Create service without initialization
            LogicGraphPersistenceService.resetInstance();
            const uninitializedService = LogicGraphPersistenceService.getInstance();
            
            uninitializedService.persistToStorage(createMockState(1));
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('no project ID'));
            consoleSpy.mockRestore();
        });
    });
    
    describe('Auto-Save', () => {
        beforeEach(() => {
            LogicGraphPersistenceService.resetInstance();
            service = LogicGraphPersistenceService.getInstance({
                enableAutoSave: true,
                autoSaveDelay: 100, // Fast for testing
            });
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should trigger auto-save after delay', (done) => {
            const state = createMockState(1);
            service.saveState(state); // skipAutoSave NOT set
            
            const key = `gfs-logic-graph-state:${projectId}`;
            
            // Should NOT be saved immediately
            expect(localStorageMock[key]).toBeUndefined();
            
            // Should be saved after delay
            setTimeout(() => {
                expect(localStorageMock[key]).toBeDefined();
                done();
            }, 150); // Wait for autoSaveDelay + buffer
        });
        
        it('should debounce multiple saves', (done) => {
            service.saveState(createMockState(1));
            service.saveState(createMockState(2));
            service.saveState(createMockState(3)); // Last save
            
            const key = `gfs-logic-graph-state:${projectId}`;
            
            setTimeout(() => {
                expect(localStorageMock[key]).toBeDefined();
                const persisted = JSON.parse(localStorageMock[key]);
                expect(persisted.graph.nodes.length).toBe(3); // Only last state persisted
                done();
            }, 150);
        });
        
        it('should not trigger auto-save if skipAutoSave option set', (done) => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            
            const key = `gfs-logic-graph-state:${projectId}`;
            
            setTimeout(() => {
                expect(localStorageMock[key]).toBeUndefined();
                done();
            }, 150);
        });
    });
    
    describe('State Migration', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should load state with matching version without migration', () => {
            const state = createMockState(1);
            service.saveState(state, { skipAutoSave: true });
            service.persistToStorage();
            
            const loaded = service.loadFromStorage();
            expect(loaded).not.toBeNull();
            expect(loaded?.graph.nodes.length).toBe(1);
        });
        
        it('should handle old version gracefully (no migration yet)', () => {
            // Manually create old version state in localStorage
            const key = `gfs-logic-graph-state:${projectId}`;
            const oldState = {
                ...createMockState(2),
                version: '0.9.0', // Old version
            };
            localStorageMock[key] = JSON.stringify(oldState);
            
            const loaded = service.loadFromStorage();
            expect(loaded).not.toBeNull();
            expect(loaded?.graph.nodes.length).toBe(2);
        });
    });
    
    describe('EventBus Integration', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should publish persistence:state_saved event on saveState', (done) => {
            eventBus.subscribe('persistence:state_saved', (data: any) => {
                expect(data.undoAvailable).toBe(false); // Only 1 state
                expect(data.redoAvailable).toBe(false);
                done();
            });
            
            service.saveState(createMockState(1), { skipAutoSave: true });
        });
        
        it('should publish persistence:undo event on undo', (done) => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            
            eventBus.subscribe('persistence:undo', (data: any) => {
                expect(data.state).toBeDefined();
                expect(data.undoAvailable).toBe(false);
                expect(data.redoAvailable).toBe(true);
                done();
            });
            
            service.undo();
        });
        
        it('should publish persistence:redo event on redo', (done) => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            service.undo();
            
            eventBus.subscribe('persistence:redo', (data: any) => {
                expect(data.state).toBeDefined();
                expect(data.undoAvailable).toBe(true);
                expect(data.redoAvailable).toBe(false);
                done();
            });
            
            service.redo();
        });
        
        it('should publish persistence:saved event on persistToStorage', (done) => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            
            eventBus.subscribe('persistence:saved', (data: any) => {
                expect(data.projectId).toBe(projectId);
                done();
            });
            
            service.persistToStorage();
        });
        
        it('should publish persistence:loaded event on loadFromStorage', (done) => {
            service.saveState(createMockState(3), { skipAutoSave: true });
            service.persistToStorage();
            
            eventBus.subscribe('persistence:loaded', (data: any) => {
                expect(data.projectId).toBe(projectId);
                expect(data.state).toBeDefined();
                expect(data.state.graph.nodes.length).toBe(3);
                done();
            });
            
            service.loadFromStorage();
        });
    });
    
    describe('Cleanup', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should cleanup without errors', () => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            expect(() => service.cleanup()).not.toThrow();
        });
        
        it('should clear auto-save timer on cleanup', (done) => {
            service.saveState(createMockState(1)); // Triggers auto-save timer
            service.cleanup();
            
            const key = `gfs-logic-graph-state:${projectId}`;
            
            // Timer should be cleared, no auto-save
            setTimeout(() => {
                expect(localStorageMock[key]).toBeUndefined();
                done();
            }, 150);
        });
        
        it('should allow multiple cleanup calls', () => {
            expect(() => {
                service.cleanup();
                service.cleanup();
                service.cleanup();
            }).not.toThrow();
        });
    });
    
    describe('Edge Cases', () => {
        beforeEach(() => {
            service.initialize(graph, eventBus, projectId);
        });
        
        it('should handle empty state', () => {
            const emptyState = createMockState(0);
            service.saveState(emptyState, { skipAutoSave: true });
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(1);
        });
        
        it('should handle large state (100 nodes)', () => {
            const largeState = createMockState(100);
            expect(() => {
                service.saveState(largeState, { skipAutoSave: true });
                service.persistToStorage();
            }).not.toThrow();
        });
        
        it('should handle clearHistory()', () => {
            service.saveState(createMockState(1), { skipAutoSave: true });
            service.saveState(createMockState(2), { skipAutoSave: true });
            service.undo();
            
            expect(service.canUndo()).toBe(false);
            expect(service.canRedo()).toBe(true);
            
            service.clearHistory();
            
            expect(service.canUndo()).toBe(false);
            expect(service.canRedo()).toBe(false);
            
            const info = service.getHistoryInfo();
            expect(info.undoCount).toBe(0);
            expect(info.redoCount).toBe(0);
        });
    });
});
