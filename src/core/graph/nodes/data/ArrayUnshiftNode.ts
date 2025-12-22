import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ArrayUnshiftNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'array', name: 'Array', dataType: 'array' });
        this.addInput({ id: 'item', name: 'Item', dataType: 'any' });
        this.addOutput({ id: 'array', name: 'Array', dataType: 'array' });
        this.addOutput({ id: 'length', name: 'Length', dataType: 'number' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const array = inputs['array'] as any[];
        const item = inputs['item'];

        if (Array.isArray(array) && item !== undefined) {
            array.unshift(item); // Modifies in place
        }

        this.setOutputValue('array', array);
        this.setOutputValue('length', array ? array.length : 0);

        return {
            outputs: {
                'array': array,
                'length': array ? array.length : 0
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ArrayUnshiftNode',
    name: 'Array Unshift (Prepend)',
    category: 'Data',
    description: 'Adds an item to the beginning of an array.',
    ports: {
        inputs: [
            { id: 'array', name: 'Array', dataType: 'array' },
            { id: 'item', name: 'Item', dataType: 'any' }
        ],
        outputs: [
            { id: 'array', name: 'Array', dataType: 'array' },
            { id: 'length', name: 'Length', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ArrayUnshiftNode);
