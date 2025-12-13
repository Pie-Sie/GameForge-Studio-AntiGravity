import { EventBus } from '../../../src/core/ecs/EventBus';
import { LogicGraphSelectionService } from '../../../src/core/services/logicgraph/LogicGraphSelectionService';

describe('LogicGraphSelectionService Repro', () => {
    let service: LogicGraphSelectionService;
    let eventBus: EventBus;
    let eventSpy: jest.Mock;

    beforeEach(() => {
        LogicGraphSelectionService.resetInstance();
        service = LogicGraphSelectionService.getInstance();
        eventBus = EventBus.getInstance();
        eventSpy = jest.fn();
        eventBus.publish = eventSpy;
    });

    afterEach(() => {
        LogicGraphSelectionService.resetInstance();
        jest.clearAllMocks();
    });

    // REPRO: Persistence Bug
    // Scenario: Select node, then add another node to selection, then toggle one off.
    test('Persistence: Multi-select and toggle should maintain correct state', () => {
        service.selectNode('node-1');
        expect(service.getSelectedNodes().has('node-1')).toBe(true);

        service.selectNode('node-2', false); // Add to selection
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);

        service.toggleSelection('node-1'); // Remove node-1
        expect(service.getSelectedNodes().has('node-1')).toBe(false);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);
    });

    // REPRO: Creation Bug (Service side)
    // Scenario: selectInRectangle should handle empty arrays and clearing correctly
    test('Creation: selectInRectangle should handle empty arrays', () => {
        service.selectNode('node-1');
        service.selectInRectangle([], [], true); // Should clear
        expect(service.getSelectedNodes().size).toBe(0);
    });

    test('Creation: selectInRectangle should not clear if clearPrevious is false', () => {
        service.selectNode('node-1');
        service.selectInRectangle(['node-2'], [], false);
        expect(service.getSelectedNodes().has('node-1')).toBe(true);
        expect(service.getSelectedNodes().has('node-2')).toBe(true);
    });
});
