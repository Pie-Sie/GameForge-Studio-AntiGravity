/*
 * EXECUTION FLOW:
 *
 *   [Trigger/Entry Point]
 *          │
 *          ▼
 *   ┌──────────────────────────────┐
 *   │ Step 1: Validate Table ID    │ → DEBUG: "[RollDropNode] Step 1: Validating tableId"
 *   └────────────┬─────────────────┘
 *                │
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 2: Roll Drop (Random)   │ → DEBUG: "[RollDropNode] Step 2: Rolling drop with weights"
 *   └────────────┬─────────────────┘
 *                │
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 3: Output Result        │ → DEBUG: "[RollDropNode] Step 3: Selected item"
 *   └──────────────────────────────┘
 *
 *   [Output/Event]
 */

import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { DataflowServiceRegistry } from '../../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';

// DEBUG-PFLICHT-BLOCK
declare global {
  interface Window {
    __DEBUG_NODE_DROP__?: boolean;
    __TRIGGER_NODE_DROP__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_DROP__ ?? false;
const TRIGGER = () => window.__TRIGGER_NODE_DROP__ ?? false;

DataflowServiceRegistry.registerTriggerCallback('roll-drop-node', () => {
  console.log('[RollDropNode] 🎯 TRIGGERED - State Snapshot:', {
    timestamp: Date.now(),
    nodeType: 'RollDropNode',
  });
});

export class RollDropNode extends NodeBase {
  public nodeId: string;

  constructor(x: number = 0, y: number = 0) {
    super(x, y);
    this.nodeId = this.id;
    (this as any).addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
    (this as any).addInput({ id: 'dropTable', name: 'Drop Table', dataType: 'any' });
    (this as any).addOutput({ id: 'exec_out', name: 'Done', dataType: 'flow' });
    (this as any).addOutput({ id: 'result', name: 'Dropped Item', dataType: 'any' });
  }

  async execute(inputs: Record<string, unknown>, context: ExecutionContext): Promise<ExecutionResult> {
    if (DEBUG()) console.log('[RollDropNode] Step 1: Validating tableId', { inputs });
    
    const dropTable = inputs['dropTable'] as any;
    if (!dropTable || !Array.isArray(dropTable.items)) {
      console.error('[RollDropNode] Error: Invalid drop table', { dropTable });
      return { 
        outputs: { result: null }, 
        executionTimeMs: 0, 
        error: { message: 'Invalid drop table', recoverable: false } 
      };
    }

    if (DEBUG()) console.log('[RollDropNode] Step 2: Rolling drop with weights', { 
      tableId: dropTable.id, 
      itemCount: dropTable.items.length 
    });

    // Weighted Random Selection
    const items = dropTable.items;
    const totalWeight = items.reduce((sum: number, item: any) => sum + (item.weight || 1), 0);
    let random = Math.random() * totalWeight;
    
    let selectedItem = null;
    for (const item of items) {
      random -= (item.weight || 1);
      if (random <= 0) {
        selectedItem = item;
        break;
      }
    }

    if (DEBUG()) console.log('[RollDropNode] Step 3: Selected item', { selectedItem });
    
    if (TRIGGER()) {
      console.log('[RollDropNode] 🎯 TRIGGERED - State Snapshot:', {
        timestamp: Date.now(),
        dropTable,
        selectedItem,
        totalWeight
      });
    }

    return { 
      outputs: { 
        exec_out: true, 
        result: selectedItem 
      }, 
      executionTimeMs: 1 
    };
  }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
  type: 'RollDropNode',
  name: 'Roll Drop',
  category: 'Data',
  description: 'Performs a weighted random roll on a drop table and returns the selected item.',
  ports: {
    inputs: [
      { id: 'exec_in', name: 'Execute', dataType: 'flow' },
      { id: 'dropTable', name: 'Drop Table', dataType: 'any' }
    ],
    outputs: [
      { id: 'exec_out', name: 'Done', dataType: 'flow' },
      { id: 'result', name: 'Dropped Item', dataType: 'any' }
    ]
  },
  version: '1.0.0',
  author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, RollDropNode);
