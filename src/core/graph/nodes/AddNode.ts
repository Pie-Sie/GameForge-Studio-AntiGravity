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
            // Get input values (from connections or defaults)
            const a = this.resolveInput(inputs, 'a_in', 0);
            const b = this.resolveInput(inputs, 'b_in', 0);
            
            // Perform calculation
            const result = a + b;
            
            // Store output
            this.setOutputValue('result_out', result);
            
            // Debug logging
            if (context.debug) {
                console.log(`[AddNode][${this.id}] ${a} + ${b} = ${result}`);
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
    
    /**
     * Resolve input value from connections or default.
     */
    private resolveInput(inputs: Record<string, unknown>, portId: string, defaultValue: number): number {
        // First check if connection provided a value
        if (portId in inputs) {
            const val = inputs[portId];
            if (typeof val === 'number') return val;
            if (typeof val === 'string') return parseFloat(val) || defaultValue;
        }
        // Fall back to stored input value
        const stored = this.getInputValue(portId);
        if (typeof stored === 'number') return stored;
        return defaultValue;
    }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
    type: 'AddNode',
    name: 'Add',
    category: 'Math',
    description: 'Math node that performs addition on two number inputs.',
    ports: {
        inputs: [
            { id: 'a_in', name: 'A', dataType: 'number' },
            { id: 'b_in', name: 'B', dataType: 'number' }
        ],
        outputs: [
            { id: 'result_out', name: 'Result', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, AddNode);
