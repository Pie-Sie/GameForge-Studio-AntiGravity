/**
 * EXECUTION FLOW:
 * 
 *   [flow_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive entity_in, amount_in│ → Target Entity + Amount (+ heal, - damage)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get HealthComponent         │ → ComponentManager.getComponent(entity, 'Health')
 *   └──────────┬──────────────────┘   DEBUG: "[ModifyHealthActionNode] Entity X Health: Y"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Modify health.current       │ → health.current += amount
 *   └──────────┬──────────────────┘   Clamp: min=0, max=health.max
 *          │                          DEBUG: "[ModifyHealthActionNode] New Health: Z"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Check if entity died        │ → if (health.current <= 0) emit 'entity:death'
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Emit flow_out               │ → Continue execution chain
 *   └─────────────────────────────┘
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_MODIFY_HEALTH__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_MODIFY_HEALTH__ ?? false;

/**
 * @class ModifyHealthActionNode
 * @description An action node that modifies the health of a target entity.
 */
export class ModifyHealthActionNode extends NodeBase {
    /**
     * Initializes a new instance of the ModifyHealthActionNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Define input ports
        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'entity_in', name: 'Target Entity', dataType: 'any' }); // Should be 'entity' type
        this.addInput({ id: 'amount_in', name: 'Amount', dataType: 'number' });
        
        // Define output ports
        this.addOutput({ id: 'flow_out', name: 'Next', dataType: 'flow' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'ModifyHealthActionNode',
    name: 'Modify Health',
    category: 'Action',
    description: 'Action node that modifies the health of a target entity by a specified amount (positive = heal, negative = damage).',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'entity_in', name: 'Target Entity', dataType: 'any' },
            { id: 'amount_in', name: 'Amount', dataType: 'number' }
        ],
        outputs: [
            { id: 'flow_out', name: 'Next', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, ModifyHealthActionNode);
