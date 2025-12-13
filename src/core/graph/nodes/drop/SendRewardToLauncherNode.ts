/*
 * EXECUTION FLOW:
 *
 *   [Trigger/Entry Point]
 *          │
 *          ▼
 *   ┌──────────────────────────────┐
 *   │ Step 1: Validate Reward Data │ → DEBUG: "[SendRewardToLauncherNode] Step 1: Validating reward"
 *   └────────────┬─────────────────┘
 *                │
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 2: Prepare Payload      │ → DEBUG: "[SendRewardToLauncherNode] Step 2: Preparing launcher payload"
 *   └────────────┬─────────────────┘
 *                │
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 3: Send to Launcher     │ → DEBUG: "[SendRewardToLauncherNode] Step 3: Sending reward to launcher"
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

DataflowServiceRegistry.registerTriggerCallback('send-reward-to-launcher-node', () => {
  console.log('[SendRewardToLauncherNode] 🎯 TRIGGERED - State Snapshot:', {
    timestamp: Date.now(),
    nodeType: 'SendRewardToLauncherNode',
    launcherAvailable: !!window.opener
  });
});

/**
 * SendRewardToLauncherNode
 * 
 * Sends reward data to the GameForge Launcher via window.postMessage.
 * Used in the Drop & Reward system to notify the launcher about earned rewards.
 * 
 * Phase: 2.3.3
 */
export class SendRewardToLauncherNode extends NodeBase {
  public nodeId: string;

  constructor(x: number = 0, y: number = 0) {
    super(x, y);
    this.nodeId = this.id;
    
    // Inputs
    (this as any).addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
    (this as any).addInput({ id: 'itemId', name: 'Item ID', dataType: 'string' });
    (this as any).addInput({ id: 'quantity', name: 'Quantity', dataType: 'number', defaultValue: 1 });
    (this as any).addInput({ id: 'metadata', name: 'Metadata', dataType: 'any' });
    
    // Outputs
    (this as any).addOutput({ id: 'exec_out', name: 'Done', dataType: 'flow' });
    (this as any).addOutput({ id: 'success', name: 'Success', dataType: 'boolean' });
    (this as any).addOutput({ id: 'errorMessage', name: 'Error', dataType: 'string' });
  }

  async execute(inputs: Record<string, unknown>, context: ExecutionContext): Promise<ExecutionResult> {
    const startTime = Date.now();

    // Step 1: Validate Reward Data
    if (DEBUG()) console.log('[SendRewardToLauncherNode] Step 1: Validating reward', { inputs });

    const itemId = inputs['itemId'] as string;
    const quantity = (inputs['quantity'] as number) || 1;
    const metadata = inputs['metadata'] as Record<string, unknown>;

    if (!itemId) {
      console.error('[SendRewardToLauncherNode] Error: Missing itemId');
      return {
        outputs: {
          exec_out: true,
          success: false,
          errorMessage: 'Missing itemId'
        },
        executionTimeMs: Date.now() - startTime,
        error: { message: 'Missing itemId', recoverable: false }
      };
    }

    // Step 2: Prepare Payload
    if (DEBUG()) console.log('[SendRewardToLauncherNode] Step 2: Preparing launcher payload', {
      itemId,
      quantity,
      metadata
    });

    const rewardPayload = {
      type: 'REWARD_EARNED',
      timestamp: Date.now(),
      data: {
        itemId,
        quantity,
        metadata: metadata || {}
      }
    };

    // Step 3: Send to Launcher
    if (DEBUG()) console.log('[SendRewardToLauncherNode] Step 3: Sending reward to launcher', {
      hasOpener: !!window.opener,
      payload: rewardPayload
    });

    let success = false;
    let errorMessage = '';

    try {
      // Check if launcher is available (window.opener exists)
      if (!window.opener) {
        console.warn('[SendRewardToLauncherNode] Warning: No launcher detected (window.opener is null)');
        errorMessage = 'No launcher detected';
        success = false;
      } else {
        // Send message to launcher
        window.opener.postMessage(rewardPayload, '*');
        console.log('[SendRewardToLauncherNode] ✅ Reward sent to launcher successfully');
        success = true;
      }
    } catch (error: any) {
      console.error('[SendRewardToLauncherNode] Error: Failed to send reward', error);
      errorMessage = error?.message || 'Unknown error';
      success = false;
    }

    if (TRIGGER()) {
      console.log('[SendRewardToLauncherNode] 🎯 TRIGGERED - State Snapshot:', {
        timestamp: Date.now(),
        rewardPayload,
        success,
        errorMessage,
        launcherAvailable: !!window.opener
      });
    }

    return {
      outputs: {
        exec_out: true,
        success,
        errorMessage: errorMessage || ''
      },
      executionTimeMs: Date.now() - startTime
    };
  }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
  type: 'SendRewardToLauncherNode',
  name: 'Send Reward to Launcher',
  category: 'Data',
  description: 'Sends reward data to the GameForge Launcher via window.postMessage. Used to notify the launcher about earned rewards.',
  ports: {
    inputs: [
      { id: 'exec_in', name: 'Execute', dataType: 'flow' },
      { id: 'itemId', name: 'Item ID', dataType: 'string' },
      { id: 'quantity', name: 'Quantity', dataType: 'number' },
      { id: 'metadata', name: 'Metadata', dataType: 'any' }
    ],
    outputs: [
      { id: 'exec_out', name: 'Done', dataType: 'flow' },
      { id: 'success', name: 'Success', dataType: 'boolean' },
      { id: 'errorMessage', name: 'Error', dataType: 'string' }
    ]
  },
  version: '1.0.0',
  author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, SendRewardToLauncherNode);
