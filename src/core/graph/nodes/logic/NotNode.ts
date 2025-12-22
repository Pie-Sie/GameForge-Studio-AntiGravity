import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class NotNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'in', name: 'In', dataType: 'boolean' });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'boolean' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const val = Boolean(inputs['in'] ?? false);

        const result = !val;

        return {
            outputs: {
                'result': result
            }
        };
    }
}
