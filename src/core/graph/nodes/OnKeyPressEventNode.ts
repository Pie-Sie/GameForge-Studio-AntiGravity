/*
 * EXECUTION FLOW:
 * 
 *   [Keyboard Event Detected]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Check Key Match  │ → DEBUG: "[OnKeyPressEventNode] Key pressed: X"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Emit flow_out]
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_KEYPRESS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_KEYPRESS__ ?? false;

/**
 * @class OnKeyPressEventNode
 * @description An event node that triggers when a specific keyboard key is pressed.
 */
export class OnKeyPressEventNode extends NodeBase {
    /**
     * Initializes a new instance of the OnKeyPressEventNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        // Define the input and output ports
        this.addInput({ id: 'key_in', name: 'Key', dataType: 'string' });
        this.addOutput({ id: 'flow_out', name: 'On Press', dataType: 'flow' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'OnKeyPressEventNode',
    name: 'On Key Press',
    category: 'Event',
    description: 'Event node that triggers when a specific keyboard key is pressed.',
    ports: {
        inputs: [
            { id: 'key_in', name: 'Key', dataType: 'string' }
        ],
        outputs: [
            { id: 'flow_out', name: 'On Press', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, OnKeyPressEventNode);
