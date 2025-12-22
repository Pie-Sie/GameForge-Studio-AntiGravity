import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class IfElseNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'flow_in', name: 'In', dataType: 'flow' });
        this.addInput({ id: 'condition', name: 'Condition', dataType: 'boolean' });

        this.addOutput({ id: 'true', name: 'True', dataType: 'flow' });
        this.addOutput({ id: 'false', name: 'False', dataType: 'flow' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        // IfElse only flows if triggered (simple check, though actual flow triggers are handled by GraphExecutor)
        // However, if we are here, we are executed.

        const condition = Boolean(inputs['condition']);

        if (condition) {
            this.setOutputValue('true', 'signal');
        } else {
            this.setOutputValue('false', 'signal');
        }

        return {
            outputs: {
                'true': condition ? 'signal' : undefined,
                'false': !condition ? 'signal' : undefined
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'IfElseNode',
    name: 'If / Else',
    category: 'Control',
    description: 'Routes flow based on a boolean condition.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'In', dataType: 'flow' },
            { id: 'condition', name: 'Condition', dataType: 'boolean' }
        ],
        outputs: [
            { id: 'true', name: 'True', dataType: 'flow' },
            { id: 'false', name: 'False', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, IfElseNode);
