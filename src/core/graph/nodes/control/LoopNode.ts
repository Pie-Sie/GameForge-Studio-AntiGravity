import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class LoopNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'flow', name: 'In', dataType: 'flow' });
        this.addInput({ id: 'start', name: 'Start', dataType: 'number', defaultValue: 0 });
        this.addInput({ id: 'end', name: 'End', dataType: 'number', defaultValue: 10 });
        this.addInput({ id: 'step', name: 'Step', dataType: 'number', defaultValue: 1 });

        this.addOutput({ id: 'body', name: 'Loop Body', dataType: 'flow' });
        this.addOutput({ id: 'index', name: 'Index', dataType: 'number' });
        this.addOutput({ id: 'completed', name: 'Completed', dataType: 'flow' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const start = Number(inputs['start'] ?? 0);
        const end = Number(inputs['end'] ?? 10);
        const step = Number(inputs['step'] ?? 1);

        // Prevent infinite loops / zero step
        if (step === 0) {
            return {
                outputs: {},
                error: { message: 'Step cannot be zero', recoverable: true }
            };
        }

        const isUp = step > 0;

        for (let i = start; isUp ? i < end : i > end; i += step) {
            // Emitting 'index' first so it's available for the body
            this.setOutputValue('index', i);

            // Emitting 'body' flow trigger
            this.setOutputValue('body', true);

            // Optional: Yield to event loop to allow UI updates/other processing
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        // Loop finished
        return {
            outputs: {
                'completed': true
            }
        };
    }
}
