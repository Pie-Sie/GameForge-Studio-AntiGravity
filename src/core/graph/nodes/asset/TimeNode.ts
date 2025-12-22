import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';

export class TimeNode extends NodeBase {
    private timer: any;

    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.addOutput({ id: 'time', name: 'Time', dataType: 'string' });

        // Initial value
        this.updateTime();

        // Start Ticker (Example of "Function" nature)
        // In a real system, this might be managed by a Scheduler Service, 
        // but for a self-contained Asset Node, this is acceptable.
        this.timer = setInterval(() => {
            this.updateTime();
        }, 1000);
    }

    private updateTime() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString();
        this.setOutputValue('time', timeStr);
        return timeStr;
    }

    // Cleanup when node is destroyed (if applicable)
    public destroy() {
        if (this.timer) clearInterval(this.timer);
    }

    public async execute(inputs: Record<string, unknown>, context: ExecutionContext): Promise<ExecutionResult> {
        // Execute just refreshes the current state
        const val = this.updateTime();
        return {
            outputs: {
                time: val
            },
            executionTimeMs: 0
        };
    }
}
