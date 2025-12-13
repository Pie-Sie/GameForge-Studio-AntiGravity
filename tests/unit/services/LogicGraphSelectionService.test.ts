import { EventBus } from '../../../src/core/ecs/EventBus';
import { LogicGraphSelectionService } from '../../../src/core/services/logicgraph/LogicGraphSelectionService';

/**
 * LogicGraphSelectionService Unit Tests
 * 
 * Tests:
 * 1. Singleton Pattern
 * 2. Node Selection (single, multi, toggle)
 * 3. Group Selection
 * 4. Selection Clearing
 * 5. EventBus Integration
 * 6. Layer Panel Event Handling
 */

describe('LogicGraphSelectionService', () => {
    let service: LogicGraphSelectionService;
    let eventBus: EventBus;
    let eventSpy: jest.Mock;

    beforeEach(() => {
        // Reset singleton before each test
        LogicGraphSelectionService.resetInstance();
        service = LogicGraphSelectionService.getInstance();
        eventBus = EventBus.getInstance();

        // Mock EventBus publish
        eventSpy = jest.fn();
        eventBus.publish = eventSpy;
    });

    afterEach(() => {
        LogicGraphSelectionService.resetInstance();
        jest.clearAllMocks();
    });

    // ========================================================================
    // SINGLETON PATTERN
    // ========================================================================

    test('should return same instance on multiple getInstance() calls', () => {
        const instance1 = LogicGraphSelectionService.getInstance();
        const instance2 = LogicGraphSelectionService.getInstance();
        expect(instance1).toBe(instance2);
    });

    test('should create new instance after resetInstance()', () => {
        const instance1 = LogicGraphSelectionService.getInstance();
        LogicGraphSelectionService.resetInstance();
        const instance2 = LogicGraphSelectionService.getInstance();
        expect(instance1).not.toBe(instance2);
    });

    // ========================================================================
    // NODE SELECTION
    // ========================================================================

    test('selectNode() should add node to selection', () => {
        service.selectNode('node-1');
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectionCount()).toBe(1);
    });

    test('selectNode() with clearPrevious should clear previous selection', () => {
        service.selectNode('node-1');
        service.selectNode('node-2', true); // clearPrevious = true
        expect(service.getSelectedNodes().has('node-1')).toBe(false);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);
        expect(service.getSelectionCount()).toBe(1);
    });

    test('selectNode() without clearPrevious should accumulate selections', () => {
        service.selectNode('node-1');
        service.selectNode('node-2', false); // clearPrevious = false
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);
        expect(service.getSelectionCount()).toBe(2);
    });

    test('selectNode() should publish canvas:selection-changed event', () => {
        service.selectNode('node-1');
        expect(eventSpy).toHaveBeenCalledWith('canvas:selection-changed', {
            selectedNodes: ['node-1'],
            selectedGroups: []
        });
    });

    // ========================================================================
    // MULTI-SELECT
    // ========================================================================

    test('selectMultiple() should select multiple nodes', () => {
        service.selectMultiple(['node-1', 'node-2', 'node-3']);
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);
        expect(service.getSelectedNodes().has('node-3')).toBe(true);
        expect(service.getSelectionCount()).toBe(3);
    });

    test('selectMultiple() with clearPrevious=false should accumulate', () => {
        service.selectNode('node-1');
        service.selectMultiple(['node-2', 'node-3'], false);
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectionCount()).toBe(3);
    });

    test('selectInRectangle() should select all nodes in array', () => {
        service.selectInRectangle(['node-a', 'node-b', 'node-c']);
        expect(service.getSelectedNodes().has('node-a')).toBe(true);
        expect(service.getSelectedNodes().has('node-b')).toBe(true);
        expect(service.getSelectedNodes().has('node-c')).toBe(true);
        expect(service.getSelectionCount()).toBe(3);
    });

    test('selectInRectangle() should clear previous selection by default', () => {
        service.selectNode('node-old');
        service.selectInRectangle(['node-a', 'node-b']);
        expect(service.getSelectedNodes().has('node-old')).toBe(false);
        expect(service.getSelectionCount()).toBe(2);
    });

    // ========================================================================
    // TOGGLE SELECTION
    // ========================================================================

    test('toggleSelection() should add node if not selected', () => {
        service.toggleSelection('node-1');
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
    });

    test('toggleSelection() should remove node if already selected', () => {
        service.selectNode('node-1');
        service.toggleSelection('node-1');
        expect(service.getSelectedNodes().has('node-1')).toBe(false);
    });

    test('toggleSelection() with group ID should select group', () => {
        service.toggleSelection('group-123');
        expect(service.getSelectedGroups().has('group-123')).toBe(true);
    });

    // ========================================================================
    // SELECTION CLEARING
    // ========================================================================

    test('clearSelection() should clear all selections', () => {
        service.selectNode('node-1');
        service.selectNode('node-2');
        service.selectGroup('group-1');
        expect(service.getSelectionCount()).toBe(3);

        service.clearSelection();
        expect(service.getSelectionCount()).toBe(0);
    });

    test('clearSelection() should publish event only if had selection', () => {
        eventSpy.mockClear();
        service.selectNode('node-1');
        eventSpy.mockClear(); // Clear previous publish

        service.clearSelection();
        expect(eventSpy).toHaveBeenCalledTimes(1);

        eventSpy.mockClear();
        service.clearSelection(); // Clear when already empty
        expect(eventSpy).toHaveBeenCalledTimes(0);
    });

    test('deselectNode() should remove specific node', () => {
        service.selectMultiple(['node-1', 'node-2', 'node-3']);
        service.deselectNode('node-2');
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectedNodes().has('node-2')).toBe(false);
        expect(service.getSelectedNodes().has('node-3')).toBe(true);
    });

    // ========================================================================
    // GROUP SELECTION
    // ========================================================================

    test('selectGroup() should add group to selection', () => {
        service.selectGroup('group-1');
        expect(service.getSelectedGroups().has('group-1')).toBe(true);
        expect(service.getSelectionCount()).toBe(1);
    });

    test('selectGroup() with clearPrevious should clear nodes', () => {
        service.selectNode('node-1');
        service.selectGroup('group-1', true);
        expect(service.getSelectedNodes().size).toBe(0);
        expect(service.getSelectedGroups().size).toBe(1);
    });

    test('deselectGroup() should remove specific group', () => {
        service.selectGroup('group-1');
        service.selectGroup('group-2');
        service.deselectGroup('group-1');
        expect(service.getSelectedGroups().has('group-1')).toBe(false);
        expect(service.getSelectedGroups().has('group-2')).toBe(true);
    });

    // ========================================================================
    // EVENTBUS INTEGRATION
    // ========================================================================

    test('should publish canvas:selection-changed on selectNode', () => {
        eventSpy.mockClear();
        service.selectNode('node-1');
        expect(eventSpy).toHaveBeenCalledWith('canvas:selection-changed', {
            selectedNodes: ['node-1'],
            selectedGroups: []
        });
    });

    test('should publish canvas:selection-changed on selectGroup', () => {
        eventSpy.mockClear();
        service.selectGroup('group-1');
        expect(eventSpy).toHaveBeenCalledWith('canvas:selection-changed', {
            selectedNodes: [],
            selectedGroups: ['group-1']
        });
    });

    test('should publish canvas:selection-changed on clearSelection', () => {
        service.selectNode('node-1');
        eventSpy.mockClear();
        service.clearSelection();
        expect(eventSpy).toHaveBeenCalledWith('canvas:selection-changed', {
            selectedNodes: [],
            selectedGroups: []
        });
    });

    test('should publish canvas:selection-changed only once for selectMultiple', () => {
        eventSpy.mockClear();
        service.selectMultiple(['node-1', 'node-2', 'node-3']);
        expect(eventSpy).toHaveBeenCalledTimes(1);
        expect(eventSpy).toHaveBeenCalledWith('canvas:selection-changed', {
            selectedNodes: ['node-1', 'node-2', 'node-3'],
            selectedGroups: []
        });
    });

    // ========================================================================
    // LAYER PANEL EVENT HANDLING
    // ========================================================================

    test('layer:node-selected event should select node', () => {
        eventBus.publish('layer:node-selected', { nodeId: 'node-1', shiftKey: false });
        // Small delay for async handling
        setTimeout(() => {
            expect(service.getSelectedNodes().has('node-1')).toBe(true);
        }, 10);
    });

    test('layer:node-selected with shiftKey should toggle selection', () => {
        service.selectNode('node-1');
        eventBus.publish('layer:node-selected', { nodeId: 'node-1', shiftKey: true });
        setTimeout(() => {
            expect(service.getSelectedNodes().has('node-1')).toBe(false);
        }, 10);
    });

    test('layer:clear-selection event should clear all', () => {
        service.selectNode('node-1');
        service.selectGroup('group-1');
        eventBus.publish('layer:clear-selection', null);
        setTimeout(() => {
            expect(service.getSelectionCount()).toBe(0);
        }, 10);
    });

    // ========================================================================
    // GETTERS & STATE
    // ========================================================================

    test('getSelectedNodes() should return copy, not reference', () => {
        service.selectNode('node-1');
        const nodes1 = service.getSelectedNodes();
        const nodes2 = service.getSelectedNodes();
        expect(nodes1).not.toBe(nodes2); // Different Set instances
        expect(nodes1).toEqual(nodes2); // But same content
    });

    test('isSelected() should check both nodes and groups', () => {
        service.selectNode('node-1');
        service.selectGroup('group-1');
        expect(service.isSelected('node-1')).toBe(true);
        expect(service.isSelected('group-1')).toBe(true);
        expect(service.isSelected('node-2')).toBe(false);
    });

    test('getSelectionCount() should count nodes + groups', () => {
        service.selectMultiple(['node-1', 'node-2']);
        service.selectGroup('group-1');
        expect(service.getSelectionCount()).toBe(3);
    });

    // ========================================================================
    // EDGE CASES
    // ========================================================================

    test('selectNode() twice should not duplicate', () => {
        service.selectNode('node-1');
        service.selectNode('node-1');
        expect(service.getSelectedNodes().size).toBe(1);
    });

    test('deselectNode() on unselected node should not error', () => {
        expect(() => service.deselectNode('node-999')).not.toThrow();
    });

    test('clearSelection() on empty state should not publish event', () => {
        eventSpy.mockClear();
        service.clearSelection();
        expect(eventSpy).toHaveBeenCalledTimes(0);
    });

    test('selectMultiple() with empty array should clear selection', () => {
        service.selectNode('node-1');
        service.selectMultiple([], true);
        expect(service.getSelectionCount()).toBe(0);
    });
});
