/**
 * EXECUTION FLOW:
 * 
 *   [flow_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive Inputs              │ → entity_in, component_in, property_in, value_in
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Validate Entity exists      │ → DEBUG: "[SetComponentValueNode] Entity: X"
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get Component by name       │ → ComponentManager.getComponent(entity, componentType)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set property value          │ → component[property] = value
 *   └──────────┬──────────────────┘   DEBUG: "[SetComponentValueNode] Set property=value"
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
    __DEBUG_NODE_SET_COMPONENT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_SET_COMPONENT__ ?? false;

/**
 * @class SetComponentValueNode
 * @description An action node that sets the value of a specific property on a component of an entity.
 */
export class SetComponentValueNode extends NodeBase {
    /**
     * Initializes a new instance of the SetComponentValueNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'entity_in', name: 'Entity', dataType: 'any' });
        this.addInput({ id: 'component_in', name: 'Component', dataType: 'string' });
        this.addInput({ id: 'property_in', name: 'Property', dataType: 'string' });
        this.addInput({ id: 'value_in', name: 'Value', dataType: 'any' });

        this.addOutput({ id: 'flow_out', name: 'Next', dataType: 'flow' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'SetComponentValueNode',
    name: 'Set Component Value',
    category: 'Action',
    description: 'Action node that sets the value of a specific property on a component of an entity.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'entity_in', name: 'Entity', dataType: 'any' },
            { id: 'component_in', name: 'Component', dataType: 'string' },
            { id: 'property_in', name: 'Property', dataType: 'string' },
            { id: 'value_in', name: 'Value', dataType: 'any' }
        ],
        outputs: [
            { id: 'flow_out', name: 'Next', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, SetComponentValueNode);
