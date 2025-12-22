import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

const getGlobalStore = () => {
    if (!(window as any).__GAME_VARIABLES__) {
        (window as any).__GAME_VARIABLES__ = new Map<string, any>();
    }
    return (window as any).__GAME_VARIABLES__ as Map<string, any>;
};

export class GetVariableNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'name', name: 'Name', dataType: 'string' });
        this.addOutput({ id: 'value', name: 'Value', dataType: 'any' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const name = String(inputs['name'] ?? '');

        let value = undefined;
        if (name) {
            value = getGlobalStore().get(name);
        }

        return {
            outputs: {
                'value': value
            }
        };
    }
}
