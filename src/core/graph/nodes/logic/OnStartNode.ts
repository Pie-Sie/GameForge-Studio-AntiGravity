import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class OnStartNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addOutput({ id: 'flow', name: 'Start', dataType: 'flow' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        // Just trigger the flow
        this.setOutputValue('flow', 'signal');

        return {
            outputs: {
                'flow': 'signal'
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'OnStartNode',
    name: 'On Start',
    category: 'Event',
    description: 'Triggered when the game starts.',
    ports: {
        inputs: [],
        outputs: [
            { id: 'flow', name: 'Start', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, OnStartNode);
