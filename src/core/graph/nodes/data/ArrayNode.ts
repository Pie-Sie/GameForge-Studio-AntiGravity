import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class ArrayNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        // Initial simplified version: Create array from 2 inputs
        this.addInput({ id: 'item1', name: 'Item 1', dataType: 'any' });
        this.addInput({ id: 'item2', name: 'Item 2', dataType: 'any' });
        this.addOutput({ id: 'array', name: 'Array', dataType: 'array' });
        this.addOutput({ id: 'length', name: 'Length', dataType: 'number' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const result: any[] = [];

        if (inputs['item1'] !== undefined) result.push(inputs['item1']);
        if (inputs['item2'] !== undefined) result.push(inputs['item2']);

        this.setOutputValue('array', result);
        this.setOutputValue('length', result.length);

        return {
            outputs: {
                'array': result,
                'length': result.length
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'ArrayNode',
    name: 'Array Create',
    category: 'Data',
    description: 'Creates a new array from provided items.',
    ports: {
        inputs: [
            { id: 'item1', name: 'Item 1', dataType: 'any' },
            { id: 'item2', name: 'Item 2', dataType: 'any' }
        ],
        outputs: [
            { id: 'array', name: 'Array', dataType: 'array' },
            { id: 'length', name: 'Length', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, ArrayNode);
