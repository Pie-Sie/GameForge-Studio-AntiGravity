/**
 * @file IExecutable.ts
 * @module core/graph
 * 
 * Unified interface for all executable nodes in the Logic Graph.
 * This interface bridges the gap between:
 * - NodeBase (src/core/graph/nodes/) - visual graph nodes
 * - Logic Nodes (src/core/logic/nodes/) - runtime logic nodes
 * 
 * Debug: window.GameForgeDebug.GraphExecutor.inspectNode(nodeId)
 * 
 * Related files:
 * - src/core/graph/GraphExecutor.ts
 * - src/core/graph/NodeBase.ts
 * - src/core/graph/nodes/*.ts
 * 
 * Created: 2025-11-29 (Phase -0.1.0)
 */

import { NodeId, PortDataType } from './types';

// ============================================================================
// EXECUTION CONTEXT
// ============================================================================

/**
 * Context passed to node during execution.
 * Contains runtime information and services.
 */
export interface ExecutionContext {
    /** Current timestamp of execution */
    timestamp: number;
    
    /** Execution mode */
    mode: 'full' | 'incremental' | 'debug';
    
    /** Optional: Source node that triggered this execution */
    triggeredBy?: NodeId;
    
    /** Optional: Debug flag for verbose logging */
    debug?: boolean;
}

// ============================================================================
// EXECUTION RESULT
// ============================================================================

/**
 * Result of a node execution.
 * Maps output port IDs to their computed values.
 */
export interface ExecutionResult {
    /** Map of outputPortId → value */
    outputs: Record<string, unknown>;
    
    /** Execution time in milliseconds */
    executionTimeMs?: number;
    
    /** Optional error if execution partially failed */
    error?: {
        message: string;
        portId?: string;
        recoverable: boolean;
    };
}

// ============================================================================
// MAIN INTERFACE
// ============================================================================

/**
 * IExecutable - Core interface for all executable nodes.
 * 
 * @example
 * ```typescript
 * class AddNode extends NodeBase implements IExecutable {
 *   async execute(inputs: Record<string, unknown>, ctx: ExecutionContext): Promise<ExecutionResult> {
 *     const a = inputs['a_in'] as number ?? 0;
 *     const b = inputs['b_in'] as number ?? 0;
 *     return {
 *       outputs: { 'result_out': a + b }
 *     };
 *   }
 * }
 * ```
 */
export interface IExecutable {
    /** Unique node identifier */
    readonly id: NodeId;
    
    /**
     * Execute the node's logic.
     * 
     * @param inputs - Map of inputPortId → value (from connected nodes)
     * @param context - Execution context with runtime info
     * @returns Promise with output values
     * 
     * @throws Should NOT throw - use ExecutionResult.error for graceful degradation
     */
    execute(
        inputs: Record<string, unknown>,
        context: ExecutionContext
    ): Promise<ExecutionResult>;
    
    /**
     * Get the current value of an input port.
     * Used when no connection provides a value (default/manual input).
     * 
     * @param portId - Input port identifier
     * @returns Current value or undefined
     */
    getInputValue(portId: string): unknown;
    
    /**
     * Set the value of an input port manually.
     * Used for user-configured values in the editor.
     * 
     * @param portId - Input port identifier
     * @param value - Value to set
     */
    setInputValue(portId: string, value: unknown): void;
    
    /**
     * Get the last computed value of an output port.
     * Used for caching and incremental execution.
     * 
     * @param portId - Output port identifier
     * @returns Last computed value or undefined
     */
    getOutputValue(portId: string): unknown;
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a node implements IExecutable.
 * 
 * @param node - Any object to check
 * @returns true if node implements IExecutable
 * 
 * @example
 * ```typescript
 * const node = graph.nodes.get(nodeId);
 * if (isExecutable(node)) {
 *   const result = await node.execute(inputs, ctx);
 * }
 * ```
 */
export function isExecutable(node: unknown): node is IExecutable {
    if (!node || typeof node !== 'object') return false;
    
    const n = node as Record<string, unknown>;
    return (
        typeof n.id === 'string' &&
        typeof n.execute === 'function' &&
        typeof n.getInputValue === 'function' &&
        typeof n.setInputValue === 'function' &&
        typeof n.getOutputValue === 'function'
    );
}

// ============================================================================
// HELPER TYPES
// ============================================================================

/**
 * Port value with type information.
 * Used for runtime type validation.
 */
export interface TypedPortValue {
    value: unknown;
    type: PortDataType;
    portId: string;
}

/**
 * Execution statistics for debugging.
 */
export interface ExecutionStats {
    nodeId: NodeId;
    executionTimeMs: number;
    inputCount: number;
    outputCount: number;
    hadError: boolean;
    timestamp: number;
}
