import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

// Simple global variable store for this phase
const getGlobalStore = () => {
    if (!(window as any).__GAME_VARIABLES__) {
        (window as any).__GAME_VARIABLES__ = new Map<string, any>();
    }
    return (window as any).__GAME_VARIABLES__ as Map<string, any>;
};

export class SetVariableNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'name', name: 'Name', dataType: 'string' });
        this.addInput({ id: 'value', name: 'Value', dataType: 'any' });
        this.addInput({ id: 'trigger', name: 'Set', dataType: 'flow' });
        this.addOutput({ id: 'done', name: 'Done', dataType: 'flow' });
        this.addOutput({ id: 'outValue', name: 'Value', dataType: 'any' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const name = String(inputs['name'] ?? '');
        const value = inputs['value'];

        if (name) {
            getGlobalStore().set(name, value);
        }

        return {
            outputs: {
                'done': true, // Flow trigger
                'outValue': value
            }
        };
    }
}
