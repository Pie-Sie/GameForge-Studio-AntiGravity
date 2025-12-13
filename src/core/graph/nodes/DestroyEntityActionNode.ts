/**
 * EXECUTION FLOW:
 * 
 *   [flow_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive entity_in           │ → Target Entity ID
 *   └──────────┬──────────────────┘   DEBUG: "[DestroyEntityActionNode] Destroying: X"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Validate Entity exists      │ → EntityManager.getEntity(entityId)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Remove Relations            │ → RelationManager.removeParent(entity)
 *   └──────────┬──────────────────┘   RelationManager.clearReferences(entity)
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Remove Components           │ → ComponentManager.removeAllComponents(entity)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Delete Entity               │ → EntityManager.deleteEntity(entityId)
 *   └──────────┬──────────────────┘   Publishes 'entity:deleted' event
 *          │                          DEBUG: "[DestroyEntityActionNode] Destroyed: X"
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
    __DEBUG_NODE_DESTROY_ENTITY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_DESTROY_ENTITY__ ?? false;

/**
 * @class DestroyEntityActionNode
 * @description An action node that destroys a target entity from the world.
 */
export class DestroyEntityActionNode extends NodeBase {
    /**
     * Initializes a new instance of the DestroyEntityActionNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Define input ports
        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'entity_in', name: 'Target Entity', dataType: 'any' }); // Should be 'entity' type
        
        // Define output ports
        this.addOutput({ id: 'flow_out', name: 'Next', dataType: 'flow' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'DestroyEntityActionNode',
    name: 'Destroy Entity',
    category: 'Action',
    description: 'Action node that destroys/removes a specified entity from the scene.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'entity_in', name: 'Target Entity', dataType: 'entity' }
        ],
        outputs: [
            { id: 'flow_out', name: 'Next', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, DestroyEntityActionNode);
