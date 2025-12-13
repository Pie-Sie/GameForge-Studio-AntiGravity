/**
 * EXECUTION FLOW:
 * 
 *   [flow_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive condition_in        │ → boolean value (true/false)
 *   └──────────┬──────────────────┘   DEBUG: "[IfElseNode] Condition: X"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Evaluate Condition          │ → if (condition_in === true)
 *   └──────────┬──────────────────┘
 *          │
 *          ├──── true ────┐
 *          │              ▼
 *          │       ┌─────────────────────────────┐
 *          │       │ Emit flow_true_out          │ → Continue TRUE branch
 *          │       └─────────────────────────────┘   DEBUG: "[IfElseNode] TRUE path"
 *          │
 *          └──── false ───┐
 *                         ▼
 *                  ┌─────────────────────────────┐
 *                  │ Emit flow_false_out         │ → Continue FALSE branch
 *                  └─────────────────────────────┘   DEBUG: "[IfElseNode] FALSE path"
 * 
 * Key Features:
 * - Branching execution path (if/else logic)
 * - Only ONE output is triggered per execution
 * - Supports boolean expressions from upstream nodes
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_IFELSE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_IFELSE__ ?? false;

/**
 * @class IfElseNode
 * @description A control flow node that branches the execution path based on a boolean condition.
 */
export class IfElseNode extends NodeBase {
    /**
     * Initializes a new instance of the IfElseNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        this.addInput({ id: 'flow_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'condition_in', name: 'Condition', dataType: 'boolean' });

        this.addOutput({ id: 'flow_true_out', name: 'True', dataType: 'flow' });
        this.addOutput({ id: 'flow_false_out', name: 'False', dataType: 'flow' });
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'IfElseNode',
    name: 'If/Else',
    category: 'Logic',
    description: 'Control flow node that branches execution based on a boolean condition.',
    ports: {
        inputs: [
            { id: 'flow_in', name: 'Execute', dataType: 'flow' },
            { id: 'condition_in', name: 'Condition', dataType: 'boolean' }
        ],
        outputs: [
            { id: 'flow_true_out', name: 'True', dataType: 'flow' },
            { id: 'flow_false_out', name: 'False', dataType: 'flow' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, IfElseNode);
