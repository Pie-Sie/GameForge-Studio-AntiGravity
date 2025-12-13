/*
 * EXECUTION FLOW:
 * 
 *   [Collision Detected in Physics]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Trigger Node     │ → DEBUG: "[OnCollisionEventNode] Collision: A ↔ B"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Emit flow_out + entityA_out + entityB_out]
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_COLLISION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_COLLISION__ ?? false;

/**
 * @class OnCollisionEventNode
 * @description An event node that triggers when a collision is detected between two entities.
 * It provides the two colliding entities as data outputs.
 */
export class OnCollisionEventNode extends NodeBase {
    /**
     * Initializes a new instance of the OnCollisionEventNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Define the output ports for this event node
        this.addOutput({ id: 'flow_out', name: 'On Collision', dataType: 'flow' });
        this.addOutput({ id: 'entityA_out', name: 'Entity A', dataType: 'any' }); // Should be 'entity' type later
        this.addOutput({ id: 'entityB_out', name: 'Entity B', dataType: 'any' }); // Should be 'entity' type later
        
        if (DEBUG()) console.log('[OnCollisionEventNode] Constructor:', { id: this.id, x, y });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'OnCollisionEventNode',
    name: 'On Collision',
    category: 'Event',
    description: 'Event node that triggers when two entities collide in the physics system.',
    ports: {
        inputs: [
            { id: 'entity_a_in', name: 'Entity A', dataType: 'entity' },
            { id: 'entity_b_in', name: 'Entity B', dataType: 'entity' }
        ],
        outputs: [
            { id: 'flow_out', name: 'On Collision', dataType: 'flow' },
            { id: 'entity_a_out', name: 'Entity A', dataType: 'entity' },
            { id: 'entity_b_out', name: 'Entity B', dataType: 'entity' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, OnCollisionEventNode);
