import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class EqualsNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'a', name: 'A', dataType: 'any' });
        this.addInput({ id: 'b', name: 'B', dataType: 'any' });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'boolean' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const a = inputs['a'];
        const b = inputs['b'];

        // Strict equality check
        const result = a === b;

        return {
            outputs: {
                'result': result
            }
        };
    }
}
