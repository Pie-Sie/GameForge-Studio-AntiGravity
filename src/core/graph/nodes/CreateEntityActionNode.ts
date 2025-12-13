/**
 * EXECUTION FLOW:
 * 
 *   [flow_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive template_in,        │ → Template Name (string)
 *   │ position_in                 │   Position {x, y} (vector2)
 *   └──────────┬──────────────────┘   DEBUG: "[CreateEntityActionNode] Template: X, Pos: Y"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Fetch Template              │ → TemplateManager.getTemplate(templateName)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Create Entity               │ → EntityManager.createEntity(template)
 *   └──────────┬──────────────────┘   Generates unique Entity ID
 *          │                          DEBUG: "[CreateEntityActionNode] Created Entity: ID"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Add Components from Template│ → For each component schema in template:
 *   └──────────┬──────────────────┘     ComponentManager.addComponent(entity, type, data)
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set Position Component      │ → PositionComponent.x = position_in.x
 *   └──────────┬──────────────────┘   PositionComponent.y = position_in.y
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'entity:created'    │ → EventBus.publish('entity:created', {entityId, template})
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Emit entity_out, flow_out   │ → entity_out = new Entity ID
 *   └─────────────────────────────┘   flow_out = Continue chain
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_CREATE_ENTITY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_CREATE_ENTITY__ ?? false;

/**
 * @class CreateEntityActionNode
 * @description An action node that creates a new entity from a specified template at a given position.
 */
export class CreateEntityActionNode extends NodeBase {
    /**
     * Initializes a new instance of the CreateEntityActionNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Define input ports
        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'template_in', name: 'Template Name', dataType: 'string' });
        this.addInput({ id: 'position_in', name: 'Position', dataType: 'any' }); // Should be a 'vector2' or similar type

        // Define output ports
        this.addOutput({ id: 'flow_out', name: 'Next', dataType: 'flow' });
        this.addOutput({ id: 'entity_out', name: 'New Entity', dataType: 'any' }); // Should be 'entity' type
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'CreateEntityActionNode',
    name: 'Create Entity',
    category: 'Action',
    description: 'Action node that creates a new entity from a specified template at a given position.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'template_in', name: 'Template Name', dataType: 'string' },
            { id: 'position_in', name: 'Position', dataType: 'any' }
        ],
        outputs: [
            { id: 'flow_out', name: 'Next', dataType: 'flow' },
            { id: 'entity_out', name: 'New Entity', dataType: 'any' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CreateEntityActionNode);
