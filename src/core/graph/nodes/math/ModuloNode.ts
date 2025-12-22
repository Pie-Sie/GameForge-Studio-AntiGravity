import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ModuloNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'a', name: 'A', dataType: 'number' });
        this.addInput({ id: 'b', name: 'B', dataType: 'number' });
        this.addOutput({ id: 'result', name: 'Result', dataType: 'number' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const a = Number(inputs['a'] ?? 0);
        const b = Number(inputs['b'] ?? 0);

        if (b === 0) {
            return {
                outputs: { 'result': 0 },
                error: {
                    message: 'Modulo by zero',
                    recoverable: true
                }
            };
        }

        const result = a % b;
        this.setOutputValue('result', result);

        return {
            outputs: {
                'result': result
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ModuloNode',
    name: 'Modulo',
    category: 'Math',
    description: 'Calculates the remainder of A divided by B (A % B).',
    ports: {
        inputs: [
            { id: 'a', name: 'A', dataType: 'number' },
            { id: 'b', name: 'B', dataType: 'number' }
        ],
        outputs: [
            { id: 'result', name: 'Result', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ModuloNode);
