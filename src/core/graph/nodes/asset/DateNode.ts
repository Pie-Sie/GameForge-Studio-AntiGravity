import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class DateNode extends NodeBase {
    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.addOutput({ id: 'date', name: 'Date', dataType: 'string' });

        // Initial value
        this.updateDate();
    }

    private updateDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString();
        this.setOutputValue('date', dateStr);
        return dateStr;
    }

    public async execute(inputs: Record<string, unknown>, context: ExecutionContext): Promise<ExecutionResult> {
        const val = this.updateDate();
        return {
            outputs: {
                date: val
            },
            executionTimeMs: 0
        };
    }
}
