import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ArrayGetNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'array_in', name: 'Array', dataType: 'array' });
        this.addInput({ id: 'index_in', name: 'Index', dataType: 'number' });

        this.addOutput({ id: 'value_out', name: 'Value', dataType: 'any' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const array = (inputs['array_in'] as any[]) || [];
        const index = Number(inputs['index_in'] ?? 0);

        const value = array[index];
        this.setOutputValue('value_out', value);

        return {
            outputs: {
                'value_out': value
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ArrayGetNode',
    name: 'Array Get',
    category: 'Data',
    description: 'Gets a value at a specific index from an array.',
    ports: {
        inputs: [
            { id: 'array_in', name: 'Array', dataType: 'array' },
            { id: 'index_in', name: 'Index', dataType: 'number' }
        ],
        outputs: [
            { id: 'value_out', name: 'Value', dataType: 'any' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ArrayGetNode);
