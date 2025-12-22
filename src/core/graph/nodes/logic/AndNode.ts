import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class AndNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'a', name: 'A', dataType: 'boolean' });
        this.addInput({ id: 'b', name: 'B', dataType: 'boolean' });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'boolean' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const a = Boolean(inputs['a'] ?? false);
        const b = Boolean(inputs['b'] ?? false);

        const result = a && b;

        return {
            outputs: {
                'result': result
            }
        };
    }
}
