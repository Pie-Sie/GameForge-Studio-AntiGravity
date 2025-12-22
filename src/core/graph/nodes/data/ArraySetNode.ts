import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ArraySetNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'array_in', name: 'Array', dataType: 'array' });
        this.addInput({ id: 'index_in', name: 'Index', dataType: 'number' });
        this.addInput({ id: 'value_in', name: 'Value', dataType: 'any' });

        this.addOutput({ id: 'flow_out', name: 'Out', dataType: 'flow' });
        this.addOutput({ id: 'array_out', name: 'Modified Array', dataType: 'array' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        // We clone to keep it somewhat immutable at the graph level
        const originalArray = (inputs['array_in'] as any[]) || [];
        const index = Number(inputs['index_in'] ?? 0);
        const value = inputs['value_in'];

        const newArray = [...originalArray];
        if (index >= 0) {
            newArray[index] = value;
        }

        this.setOutputValue('array_out', newArray);

        return {
            outputs: {
                'array_out': newArray,
                'flow_out': true
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ArraySetNode',
    name: 'Array Set',
    category: 'Data',
    description: 'Sets a value at a specific index in an array.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'array_in', name: 'Array', dataType: 'array' },
            { id: 'index_in', name: 'Index', dataType: 'number' },
            { id: 'value_in', name: 'Value', dataType: 'any' }
        ],
        outputs: [
            { id: 'flow_out', name: 'Out', dataType: 'flow' },
            { id: 'array_out', name: 'Modified Array', dataType: 'array' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ArraySetNode);
