/**
 * EXECUTION FLOW (State Management Node):
 * 
 *   [exec_in triggered OR EventBus Action]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive action_in           │ → 'increment' | 'decrement' | 'reset' | 'set'
 *   └──────────┬──────────────────┘   DEBUG: "[CounterNode] Action: increment"
 *          │
 *          ├──── 'increment' ────┐
 *          │                        ▼
 *          │                ┌─────────────────────────────┐
 *          │                │ count++                     │ → Example: 5 → 6
 *          │                └──────────┬──────────────────┘   DEBUG: "[CounterNode] New Count: 6"
 *          │
 *          ├──── 'decrement' ────┐
 *          │                        ▼
 *          │                ┌─────────────────────────────┐
 *          │                │ count--                     │ → Example: 6 → 5
 *          │                └──────────┬──────────────────┘   DEBUG: "[CounterNode] New Count: 5"
 *          │
 *          ├──── 'reset' ────┐
 *          │                   ▼
 *          │           ┌─────────────────────────────┐
 *          │           │ count = initialValue        │ → Example: 5 → 0
 *          │           └──────────┬──────────────────┘   DEBUG: "[CounterNode] Reset to 0"
 *          │
 *          └──── 'set' ────┐
 *                          ▼
 *                  ┌─────────────────────────────┐
 *                  │ count = value_in            │ → Example: 5 → 100
 *                  └──────────┬──────────────────┘   DEBUG: "[CounterNode] Set to 100"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set value_out               │ → Output current count
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Emit exec_out               │ → Continue execution chain
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - State Management Node (maintains internal count state)
 * - EventBus integration for external control
 * - Use Case: Kill counters, score tracking, wave numbers, combo systems
 */

import { NodeBase } from '../NodeBase';
import { EventBus } from '../../ecs/EventBus';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

declare global {
    interface Window {
        __DEBUG_NODE_COUNTER__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_NODE_COUNTER__ ?? false;

/**
 * CounterNode - Verwaltet einen einfachen Zähler-State
 * 
 * @example
 * const node = new CounterNode();
 * node.execute({ action: 'increment' });
 * 
 * @category State Management
 * @subcategory Counters
 */
export class CounterNode extends NodeBase {
    private count: number = 0;
    public nodeId: string; // For EventBus targeting

    constructor(x: number = 0, y: number = 0, initialValue: number = 0) {
        super(x, y);
        this.count = initialValue;
        this.nodeId = this.id; // Use NodeBase.id as nodeId

        // Execution input
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });

        // Action input
        this.addInput({ id: 'action_in', name: 'Action', dataType: 'string' });

        // Execution output
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });

        // Value output
        this.addOutput({ id: 'value_out', name: 'Value', dataType: 'number' });

        // Error output
        this.addOutput({ id: 'error_out', name: 'Error', dataType: 'string' });

        this.setupEventListeners();
    }

    /**
     * Setup EventBus Listeners
     * Pattern: node:<action>:<nodeId>
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();

        // Action: Increment
        eventBus.subscribe(`node:increment:${this.nodeId}`, () => {
            this.handleCounterAction({ action: 'increment' });
        });

        // Action: Decrement
        eventBus.subscribe(`node:decrement:${this.nodeId}`, () => {
            this.handleCounterAction({ action: 'decrement' });
        });

        // Action: Reset
        eventBus.subscribe(`node:reset:${this.nodeId}`, () => {
            this.handleCounterAction({ action: 'reset' });
        });

        // Request: Get current value
        eventBus.subscribe(`node:get-value:${this.nodeId}`, () => {
            this.publishCurrentValue();
        });
    }

    /**
     * Standard Graph Execution
     */
    public async execute(inputs: Record<string, unknown>, context: any): Promise<any> {
        const action = inputs['action_in'] as string;
        if (action === 'increment' || action === 'decrement' || action === 'reset') {
            const result = this.handleCounterAction({ action });
            return {
                outputs: {
                    'exec_out': true,
                    'value_out': result.value
                }
            };
        }
        return { outputs: {} };
    }

    /**
     * Execute Counter Action
     * @param input - Action to perform
     * @returns Current count value
     */
    handleCounterAction(input: { action: 'increment' | 'decrement' | 'reset' }): { value: number } {
        try {
            switch (input.action) {
                case 'increment':
                    this.count++;
                    break;
                case 'decrement':
                    this.count--;
                    break;
                case 'reset':
                    this.count = 0;
                    break;
                default:
                    throw new Error(`Unknown action: ${input.action}`);
            }

            this.publishCurrentValue();
            return { value: this.count };
        } catch (error) {
            console.error(`[CounterNode] Error:`, error);
            EventBus.getInstance().publish(`node:error:${this.nodeId}`, {
                error: error instanceof Error ? error.message : 'Unknown error',
                nodeId: this.nodeId
            });
            return { value: this.count };
        }
    }

    /**
     * Publish current count to EventBus
     */
    private publishCurrentValue(): void {
        EventBus.getInstance().publish(`node:value:${this.nodeId}`, {
            value: this.count,
            nodeId: this.nodeId
        });
    }

    /**
     * Cleanup - Unsubscribe all EventBus listeners
     */
    cleanup(): void {
        const eventBus = EventBus.getInstance();
        // Note: Proper unsubscribe requires storing listener references
        // For now, EventBus handles cleanup internally
        console.log(`[CounterNode] Cleanup: ${this.nodeId}`);
    }

    /**
     * Get current count value
     * @returns Current count
     */
    getValue(): number {
        return this.count;
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'CounterNode',
    name: 'Counter',
    category: 'Data',
    description: 'Simple stateful counter node with increment/decrement/reset and EventBus integration.',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'flow' },
            { id: 'action_in', name: 'Action', dataType: 'string' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Then', dataType: 'flow' },
            { id: 'value_out', name: 'Value', dataType: 'number' },
            { id: 'error_out', name: 'Error', dataType: 'string' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CounterNode);