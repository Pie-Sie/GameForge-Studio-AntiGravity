import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { EventBus } from '../../../ecs/EventBus';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

export class EmitEventNode extends NodeBase {
    constructor(x: number, y: number) {
        super(x, y);
        this.addInput({ id: 'trigger', name: 'Trigger', dataType: 'flow' });
        this.addInput({ id: 'eventName', name: 'Event Name', dataType: 'string' });
        this.addInput({ id: 'payload', name: 'Payload', dataType: 'any' });

        this.addOutput({ id: 'done', name: 'Done', dataType: 'flow' });
    }

    public async execute(inputs: Record<string, unknown>, _context: ExecutionContext): Promise<ExecutionResult> {
        const eventName = String(inputs['eventName'] || '');
        const payload = inputs['payload'] || {};

        if (eventName) {
            console.log(`[EmitEventNode] Publishing: ${eventName}`, payload);
            EventBus.getInstance().publish(eventName, payload);
        } else {
            console.warn('[EmitEventNode] No event name provided.');
        }

        return {
            outputs: {
                'done': true
            }
        };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'EmitEventNode',
    name: 'Emit Event',
    category: 'Control',
    description: 'Publishes an event to the global EventBus.',
    ports: {
        inputs: [
            { id: 'trigger', name: 'Trigger', dataType: 'flow' },
            { id: 'eventName', name: 'Event Name', dataType: 'string' },
            { id: 'payload', name: 'Payload', dataType: 'any' }
        ],
        outputs: [
            { id: 'done', name: 'Done', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, EmitEventNode);
