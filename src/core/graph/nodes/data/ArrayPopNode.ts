import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ArrayPopNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'array', name: 'Array', dataType: 'array' });
        this.addOutput({ id: 'item', name: 'Item', dataType: 'any' });
        this.addOutput({ id: 'array', name: 'Array', dataType: 'array' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const array = inputs['array'] as any[];
        let item: any = undefined;

        if (Array.isArray(array) && array.length > 0) {
            item = array.pop(); // Modifies in place
        }

        this.setOutputValue('item', item);
        this.setOutputValue('array', array);

        return {
            outputs: {
                'item': item,
                'array': array
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ArrayPopNode',
    name: 'Array Pop (Remove Last)',
    category: 'Data',
    description: 'Removes the last item from an array and returns it.',
    ports: {
        inputs: [
            { id: 'array', name: 'Array', dataType: 'array' }
        ],
        outputs: [
            { id: 'item', name: 'Item', dataType: 'any' },
            { id: 'array', name: 'Array', dataType: 'array' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ArrayPopNode);
