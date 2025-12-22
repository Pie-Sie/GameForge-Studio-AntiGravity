/**
 * Node Registry Index
 * 
 * This file imports all node definitions to ensure they are registered
 * with the NodeRegistry via their self-registration calls.
 */

// Core Nodes
// Core Nodes
// AddNode and IfElseNode moved to specific categories
import './CounterNode';
import './CalculateStatNode';
import './CheckCollisionNode';
import './CreateEntityActionNode';
import './DestroyEntityActionNode';
import './GetComponentValueNode';
import './SetComponentValueNode';
import './LogoutNode';
import './ModifyHealthActionNode';
import './OnCollisionEventNode';
import './OnKeyPressEventNode';
import './logic/OnStartNode';
import './CreateTaskNode';

// Control Nodes
import './control/TimerNode';
import './control/InputNode';
import './control/IfElseNode';
import './control/EmitEventNode';
import './control/LoopNode';

// Math Nodes
import './math/AddNode';
import './math/DivideNode';
import './math/FloorNode';
import './math/ModuloNode';
import './math/MultiplyNode';
import './math/RandomNode';
import './math/SubtractNode';

// Data Nodes
import './data/ArrayNode';
import './data/ArrayGetNode';
import './data/ArraySetNode';
import './data/ArrayUnshiftNode';
import './data/ArrayPopNode';
import './data/GetVariableNode';
import './data/SetVariableNode';

console.log('[Nodes] All core nodes imported for registration.');
