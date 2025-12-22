import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class RandomNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'min', name: 'Min', dataType: 'number', defaultValue: 0 });
        this.addInput({ id: 'max', name: 'Max', dataType: 'number', defaultValue: 1 });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'number' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const min = Number(inputs['min'] ?? 0);
        const max = Number(inputs['max'] ?? 1);

        const result = Math.random() * (max - min) + min;
        this.setOutputValue('result', result);

        return {
            outputs: {
                'result': result
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'RandomNode',
    name: 'Random',
    category: 'Math',
    description: 'Generates a random number between Min and Max.',
    ports: {
        inputs: [
            { id: 'min', name: 'Min', dataType: 'number', defaultValue: 0 },
            { id: 'max', name: 'Max', dataType: 'number', defaultValue: 1 }
        ],
        outputs: [
            { id: 'result', name: 'Result', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, RandomNode);
