import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class GreaterNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'a', name: 'A', dataType: 'number' });
        this.addInput({ id: 'b', name: 'B', dataType: 'number' });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'boolean' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const a = Number(inputs['a'] ?? 0);
        const b = Number(inputs['b'] ?? 0);

        const result = a > b;

        return {
            outputs: {
                'result': result
            }
        };
    }
}
