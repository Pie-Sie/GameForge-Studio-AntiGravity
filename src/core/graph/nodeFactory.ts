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

import { VariableNode } from './nodes/asset/VariableNode';
import { DateNode } from './nodes/asset/DateNode';
import { TimeNode } from './nodes/asset/TimeNode';
import { SubtractNode } from './nodes/math/SubtractNode';
import { MultiplyNode } from './nodes/math/MultiplyNode';
import { DivideNode } from './nodes/math/DivideNode';
import { ModuloNode } from './nodes/math/ModuloNode';
import { RandomNode } from './nodes/math/RandomNode';
import { FloorNode } from './nodes/math/FloorNode';
import { EqualsNode } from './nodes/logic/EqualsNode';
import { GreaterNode } from './nodes/logic/GreaterNode';
import { LessNode } from './nodes/logic/LessNode';
import { AndNode } from './nodes/logic/AndNode';
import { OrNode } from './nodes/logic/OrNode';
import { NotNode } from './nodes/logic/NotNode';
import { SetVariableNode } from './nodes/data/SetVariableNode';
import { GetVariableNode } from './nodes/data/GetVariableNode';
import { ArrayNode } from './nodes/data/ArrayNode';
import { TimerNode } from './nodes/control/TimerNode';
import { LoopNode } from './nodes/control/LoopNode';
import { InputNode } from './nodes/control/InputNode';
import './nodes/index'; // Ensure all nodes register themselves with NodeRegistry
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { NodeRegistry } from '../services/NodeRegistry';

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
nodeRegistry.set('VariableNode', VariableNode);
nodeRegistry.set('DateNode', DateNode);
nodeRegistry.set('TimeNode', TimeNode);

// Math
nodeRegistry.set('SubtractNode', SubtractNode);
nodeRegistry.set('MultiplyNode', MultiplyNode);
nodeRegistry.set('DivideNode', DivideNode);
nodeRegistry.set('ModuloNode', ModuloNode);
nodeRegistry.set('RandomNode', RandomNode);
nodeRegistry.set('FloorNode', FloorNode);

// Logic
nodeRegistry.set('EqualsNode', EqualsNode);
nodeRegistry.set('GreaterNode', GreaterNode);
nodeRegistry.set('LessNode', LessNode);
nodeRegistry.set('AndNode', AndNode);
nodeRegistry.set('OrNode', OrNode);
nodeRegistry.set('NotNode', NotNode);

// Data
nodeRegistry.set('SetVariableNode', SetVariableNode);
nodeRegistry.set('GetVariableNode', GetVariableNode);
nodeRegistry.set('ArrayNode', ArrayNode);

// Control
nodeRegistry.set('TimerNode', TimerNode);
nodeRegistry.set('LoopNode', LoopNode);
nodeRegistry.set('InputNode', InputNode);


/**
 * Creates an instance of a node class based on its type name.
 * @param {string} type - The name of the node class (e.g., 'OnCollisionEventNode').
 * @param {number} x - The x-coordinate for the new node.
 * @param {number} y - The y-coordinate for the new node.
 * @returns {NodeBase | undefined} An instance of the requested node, or undefined if the type is not registered.
 */
export function createNode(type: string, x: number, y: number): NodeBase | undefined {
  if (DEBUG()) console.log('[nodeFactory] Creating node:', { type, x, y });

  let NodeClass = nodeRegistry.get(type);

  // Fallback: Check global NodeRegistry (Single Source of Truth)
  if (!NodeClass) {
    if (DEBUG()) console.log(`[nodeFactory] Type "${type}" not in local map, checking NodeRegistry...`);
    NodeClass = NodeRegistry.get(type);
  }

  if (!NodeClass) {
    console.warn(`[nodeFactory] Node type "${type}" not found in registry (Local or Global).`);
    return undefined;
  }

  const nodeInstance = new NodeClass(x, y);
  if (DEBUG()) console.log('[nodeFactory] Node created:', { type, nodeId: nodeInstance.id });

  return nodeInstance;
}