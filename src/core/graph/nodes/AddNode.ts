/**
 * EXECUTION FLOW (Math Node - Pure Function):
 * 
 *   [Graph Execution OR Value Change]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive a_in, b_in          │ → Values from connected nodes (or defaults: 0, 0)
 *   └──────────┬──────────────────┘   DEBUG: "[AddNode] A=5, B=10"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Perform Addition            │ → result = a + b
 *   └──────────┬──────────────────┘   Example: 5 + 10 = 15
 *          │                         DEBUG: "[AddNode] Result: 15"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set result_out              │ → Output port receives result value
 *   └──────────┬──────────────────┘   Connected nodes receive new value
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Return ExecutionResult      │ → {outputs: {result_out: 15}, executionTimeMs: 0.5}
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Math Node (NO execution ports, pure data transformation)
 * - Implements IExecutable for GraphExecutor compatibility
 * - Stateless (no internal state, pure function)
 * - Used for: Damage formulas, stat calculations, score additions
 */

import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';
import { ExecutionContext, ExecutionResult } from '../IExecutable';

declare global {
    interface Window {
        __DEBUG_NODE_ADD__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_NODE_ADD__ ?? false;

/**
 * @class AddNode
 * @description A math node that performs addition on two number inputs.
 * Implements IExecutable via NodeBase for GraphExecutor compatibility.
 */
export class AddNode extends NodeBase {
    /**
     * Initializes a new instance of the AddNode.
     * @param {number} [x=0] - The x-coordinate of the node.
     * @param {number} [y=0] - The y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        super(x, y);

        this.addInput({ id: 'a_in', name: 'A', dataType: 'number' });
        this.addInput({ id: 'b_in', name: 'B', dataType: 'number' });

        this.addOutput({ id: 'result_out', name: 'Result', dataType: 'number' });

        // Set default values
        this.setInputValue('a_in', 0);
        this.setInputValue('b_in', 0);
    }

    /**
     * Execute the addition operation.
     * @param inputs - Input values from connected nodes
     * @param context - Execution context
     * @returns Result with sum in 'result_out'
     */
    public async execute(
        inputs: Record<string, unknown>,
        context: ExecutionContext
    ): Promise<ExecutionResult> {
        const startTime = performance.now();

        try {
            // Get input values
            const a = this.resolveInput(inputs, 'a_in', 0);
            const b = this.resolveInput(inputs, 'b_in', 0);

            let result: any;

            // Vector2D Addition Support
            if (this.isVector(a) && this.isVector(b)) {
                result = {
                    x: (a as any).x + (b as any).x,
                    y: (a as any).y + (b as any).y
                };
            } else {
                // Default Number Addition
                result = (Number(a) || 0) + (Number(b) || 0);
            }

            // Store output
            this.setOutputValue('result_out', result);

            if (context.debug) {
                console.log(`[AddNode][${this.id}] ${JSON.stringify(a)} + ${JSON.stringify(b)} = ${JSON.stringify(result)}`);
            }

            return {
                outputs: { 'result_out': result },
                executionTimeMs: performance.now() - startTime
            };
        } catch (error) {
            return {
                outputs: { 'result_out': 0 },
                executionTimeMs: performance.now() - startTime,
                error: {
                    message: error instanceof Error ? error.message : 'Unknown error',
                    recoverable: true
                }
            };
        }
    }

    private isVector(val: any): boolean {
        return typeof val === 'object' && val !== null && 'x' in val && 'y' in val;
    }

    /**
     * Resolve input value from connections or default.
     */
    private resolveInput(inputs: Record<string, unknown>, portId: string, defaultValue: number): any {
        if (portId in inputs) return inputs[portId];
        return this.getInputValue(portId) ?? defaultValue;
    }
}

// ... Manifest Update ...
export const NODE_MANIFEST: NodeManifest = {
    type: 'AddNode',
    name: 'Add',
    category: 'Math',
    description: 'Math node that performs addition on numbers or Vector2D objects.',
    ports: {
        inputs: [
            { id: 'a_in', name: 'A', dataType: 'any' },
            { id: 'b_in', name: 'B', dataType: 'any' }
        ],
        outputs: [
            { id: 'result_out', name: 'Result', dataType: 'any' }
        ]
    },
    version: '1.1.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, AddNode);
