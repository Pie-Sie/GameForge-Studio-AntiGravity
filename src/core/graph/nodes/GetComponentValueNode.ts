/**
 * EXECUTION FLOW (Data Retrieval Node):
 * 
 *   [Inputs Received]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive entity_in,          │ → Entity ID (number)
 *   │ component_in, property_in   │   Component name (string)
 *   └──────────┬──────────────────┘   Property name (string)
 *          │                         DEBUG: "[GetComponentValueNode] Entity:X, Component:Y, Property:Z"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Validate Entity exists      │ → EntityManager.getEntity(entityId)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get Component by name       │ → ComponentManager.getComponent(entity, componentType)
 *   └──────────┬──────────────────┘   Example: Get 'HealthComponent' from entity
 *          │                         DEBUG: "[GetComponentValueNode] Component found: HealthComponent"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Access Property             │ → component[property]
 *   └──────────┬──────────────────┘   Example: component['currentHealth'] = 75
 *          │                         DEBUG: "[GetComponentValueNode] Value: 75"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set value_out               │ → Output port receives property value
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Data Node (NO execution ports, data-only)
 * - Flexible component/property access
 * - Used for: Reading entity component data, conditional logic, UI display
 * - Example: Get player.health.current, enemy.position.x, item.sprite.texture
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_GET_COMPONENT_VALUE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_GET_COMPONENT_VALUE__ ?? false;

/**
 * @class GetComponentValueNode
 * @description A node that retrieves the value of a specific property from a component on an entity.
 */
export class GetComponentValueNode extends NodeBase {
    /**
     * Initializes a new instance of the GetComponentValueNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        this.addInput({ id: 'entity_in', name: 'Entity', dataType: 'any' });
        this.addInput({ id: 'component_in', name: 'Component', dataType: 'string' });
        this.addInput({ id: 'property_in', name: 'Property', dataType: 'string' });
        
        this.addOutput({ id: 'value_out', name: 'Value', dataType: 'any' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'GetComponentValueNode',
    name: 'Get Component Value',
    category: 'Data',
    description: 'Data node that retrieves the value of a specific property from a component on an entity.',
    ports: {
        inputs: [
            { id: 'entity_in', name: 'Entity', dataType: 'any' },
            { id: 'component_in', name: 'Component', dataType: 'string' },
            { id: 'property_in', name: 'Property', dataType: 'string' }
        ],
        outputs: [
            { id: 'value_out', name: 'Value', dataType: 'any' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, GetComponentValueNode);
