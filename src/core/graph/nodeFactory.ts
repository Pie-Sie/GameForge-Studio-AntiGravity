/*
 * EXECUTION FLOW:
 * 
 *   [createNode(type, x, y)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Lookup Registry  │ → DEBUG: "[nodeFactory] Creating node: TYPE"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Instantiate Node │ → DEBUG: "[nodeFactory] Node created with ID"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Return NodeBase Instance]
 */

import { NodeBase } from './NodeBase';
import { OnCollisionEventNode } from './nodes/OnCollisionEventNode';
import { OnKeyPressEventNode } from './nodes/OnKeyPressEventNode';
import { ModifyHealthActionNode } from './nodes/ModifyHealthActionNode';
import { CreateEntityActionNode } from './nodes/CreateEntityActionNode';
import { DestroyEntityActionNode } from './nodes/DestroyEntityActionNode';
import { GetComponentValueNode } from './nodes/GetComponentValueNode';
import { SetComponentValueNode } from './nodes/SetComponentValueNode';
import { IfElseNode } from './nodes/IfElseNode';
import { AddNode } from './nodes/AddNode';
import { LogoutNode } from './nodes/LogoutNode';
import { CreateTaskNode } from './nodes/CreateTaskNode';
import { CounterNode } from './nodes/CounterNode';
import { CalculateStatNode } from './nodes/CalculateStatNode';
import { CreateDropTableNode } from './nodes/drop/CreateDropTableNode';
import { RollDropNode } from './nodes/drop/RollDropNode';
import { SendRewardToLauncherNode } from './nodes/drop/SendRewardToLauncherNode';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_NODE_FACTORY__?: boolean;
    __TRIGGER_NODE_FACTORY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_FACTORY__ ?? false;
const TRIGGER = () => window.__TRIGGER_NODE_FACTORY__ ?? false;

type NodeConstructor = new (x: number, y: number) => NodeBase;

// A registry of all available node types.
const nodeRegistry: Map<string, NodeConstructor> = new Map();

// Register trigger callback
DataflowServiceRegistry.registerTriggerCallback('node-factory', () => {
  console.log('[nodeFactory] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    registeredNodeTypes: Array.from(nodeRegistry.keys()),
    totalTypes: nodeRegistry.size,
  });
});

// Register all known node types.
nodeRegistry.set('OnCollisionEventNode', OnCollisionEventNode);
nodeRegistry.set('OnKeyPressEventNode', OnKeyPressEventNode);
nodeRegistry.set('ModifyHealthActionNode', ModifyHealthActionNode);
nodeRegistry.set('CreateEntityActionNode', CreateEntityActionNode);
nodeRegistry.set('DestroyEntityActionNode', DestroyEntityActionNode);
nodeRegistry.set('GetComponentValueNode', GetComponentValueNode);
nodeRegistry.set('SetComponentValueNode', SetComponentValueNode);
nodeRegistry.set('IfElseNode', IfElseNode);
nodeRegistry.set('AddNode', AddNode);
nodeRegistry.set('LogoutNode', LogoutNode);
nodeRegistry.set('CreateTaskNode', CreateTaskNode);
nodeRegistry.set('CounterNode', CounterNode);
nodeRegistry.set('CalculateStatNode', CalculateStatNode);
nodeRegistry.set('CreateDropTableNode', CreateDropTableNode);
nodeRegistry.set('RollDropNode', RollDropNode);
nodeRegistry.set('SendRewardToLauncherNode', SendRewardToLauncherNode);


/**
 * Creates an instance of a node class based on its type name.
 * @param {string} type - The name of the node class (e.g., 'OnCollisionEventNode').
 * @param {number} x - The x-coordinate for the new node.
 * @param {number} y - The y-coordinate for the new node.
 * @returns {NodeBase | undefined} An instance of the requested node, or undefined if the type is not registered.
 */
export function createNode(type: string, x: number, y: number): NodeBase | undefined {
    if (DEBUG()) console.log('[nodeFactory] Creating node:', { type, x, y });
    
    const NodeClass = nodeRegistry.get(type);
    if (!NodeClass) {
        console.warn(`[nodeFactory] Node type "${type}" not found in registry.`);
        return undefined;
    }
    
    const nodeInstance = new NodeClass(x, y);
    if (DEBUG()) console.log('[nodeFactory] Node created:', { type, nodeId: nodeInstance.id });
    
    return nodeInstance;
}