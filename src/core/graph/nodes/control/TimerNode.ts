import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class TimerNode extends NodeBase {
    private intervalId: number | null = null;
    private isRunning: boolean = false;

    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'start', name: 'Start', dataType: 'flow' });
        this.addInput({ id: 'stop', name: 'Stop', dataType: 'flow' });
        this.addInput({ id: 'interval', name: 'Ms', dataType: 'number', defaultValue: 1000 });
        this.addOutput({ id: 'tick', name: 'Tick', dataType: 'flow' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const intervalMs = Number(inputs['interval'] ?? 1000);

        // If 'start' port has a signal (is not undefined/null)
        if (inputs['start'] !== undefined && !this.isRunning) {
            this.startTimer(intervalMs);
        }

        if (inputs['stop'] !== undefined && this.isRunning) {
            this.stopTimer();
        }

        return {
            outputs: {}
        };
    }

    private startTimer(ms: number) {
        this.stopTimer();
        this.isRunning = true;
        this.intervalId = window.setInterval(() => {
            if (!this.isRunning) return;
            this.setOutputValue('tick', Date.now());
        }, ms);
    }

    private stopTimer() {
        if (this.intervalId !== null) {
            window.clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.isRunning = false;
    }

    public dispose() {
        this.stopTimer();
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'TimerNode',
    name: 'Timer',
    category: 'Control',
    description: 'Triggers a Tick output at a specified interval.',
    ports: {
        inputs: [
            { id: 'start', name: 'Start', dataType: 'flow' },
            { id: 'stop', name: 'Stop', dataType: 'flow' },
            { id: 'interval', name: 'Ms', dataType: 'number', defaultValue: 1000 }
        ],
        outputs: [
            { id: 'tick', name: 'Tick', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, TimerNode);
