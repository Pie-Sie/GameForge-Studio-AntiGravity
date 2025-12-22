/*
 * EXECUTION FLOW:
 * 
 *   [constructor(x, y)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Initialize Ports │ → DEBUG: "[NodeBase] Node created: TYPE"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [execute(inputs, context)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Process Inputs   │ → DEBUG: "[NodeBase] Executing with inputs"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Compute Outputs  │ → DEBUG: "[NodeBase] Execution complete"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Return ExecutionResult]
 */

import { NodeId, INodeInput, INodeOutput } from './types';
import { IExecutable, ExecutionContext, ExecutionResult } from './IExecutable';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { EventBus } from '../ecs/EventBus';

declare global {
    interface Window {
        __DEBUG_NODE_BASE__?: boolean;
        __TRIGGER_NODE_BASE__?: boolean;
        __DEBUG_NODES__?: boolean; // Global flag for ALL node types
    }
}
const DEBUG = () => window.__DEBUG_NODE_BASE__ ?? window.__DEBUG_NODES__ ?? false;
const TRIGGER = () => window.__TRIGGER_NODE_BASE__ ?? false;

// Track all node instances for trigger access
const allNodeInstances: Set<NodeBase> = new Set();

// Add a serializable interface
export interface SerializableNode {
    id: NodeId;
    type: string;
    x: number;
    y: number;
}

// Register trigger callback for all nodes
DataflowServiceRegistry.registerTriggerCallback('node-base', () => {
    console.log('[NodeBase] 🎯 TRIGGERED - State:', {
        timestamp: new Date().toISOString(),
        totalNodes: allNodeInstances.size,
        nodeTypes: Array.from(new Set(Array.from(allNodeInstances).map(n => n.constructor.name))),
    });
});

/**
 * @class NodeBase
 * @description The fundamental base class for all nodes in the Logic Graph.
 * It defines the core properties of a node, such as its unique ID, position,
 * and its input and output ports.
 * 
 * Now implements IExecutable for GraphExecutor compatibility.
 * Subclasses should override execute() with their specific logic.
 * 
 * @implements {IExecutable}
 */
export class NodeBase implements IExecutable {
    public id: NodeId; // Made mutable for deserialization
    public x: number;
    public y: number;
    public inputs: Map<string, INodeInput>;
    public outputs: Map<string, INodeOutput>;

    /** Cached input values (for manual/default values) */
    protected inputValues: Map<string, unknown> = new Map();

    /** Cached output values (from last execution) */
    protected outputValues: Map<string, unknown> = new Map();

    /** EventBus instance */
    protected eventBus: EventBus = EventBus.getInstance();

    /**
     * Initializes a new instance of the NodeBase class.
     * @param {number} x - The initial x-coordinate of the node.
     * @param {number} y - The initial y-coordinate of the node.
     */
    constructor(x: number = 0, y: number = 0) {
        this.id = crypto.randomUUID();
        this.x = x;
        this.y = y;
        this.inputs = new Map();
        this.outputs = new Map();

        allNodeInstances.add(this);
        if (DEBUG()) console.log('[NodeBase] Constructor - Node created:', { id: this.id, type: this.constructor.name, x, y });

        // Subscribe to value requests from Widgets
        this.eventBus.subscribe(`node:get-value:${this.id}`, () => {
            // Re-emit all current output values
            this.outputs.forEach((port) => {
                const value = this.outputValues.get(port.id);
                if (value !== undefined) {
                    this.eventBus.publish(`node:value:${this.id}`, {
                        portId: port.id,
                        value: value
                    });
                }
            });
        });
    }

    /**
     * Adds an input port to the node.
     * @param {INodeInput} input - The input port to add.
     */
    protected addInput(input: INodeInput): void {
        this.inputs.set(input.id, input);
    }

    /**
     * Adds an output port to the node.
     * @param {INodeOutput} output - The output port to add.
     */
    protected addOutput(output: INodeOutput): void {
        this.outputs.set(output.id, output);
    }

    /**
     * Serializes the node's state into a plain object.
     * @returns {SerializableNode} A JSON-friendly representation of the node.
     */
    public serialize(): SerializableNode {
        return {
            id: this.id,
            type: this.constructor.name,
            x: this.x,
            y: this.y,
        };
    }

    // ========================================================================
    // IExecutable Implementation
    // ========================================================================

    /**
     * Execute the node's logic.
     * Override in subclasses to implement specific behavior.
     * 
     * @param inputs - Map of inputPortId → value (from connected nodes)
     * @param context - Execution context with runtime info
     * @returns Promise with output values
     */
    public async execute(
        inputs: Record<string, unknown>,
        context: ExecutionContext
    ): Promise<ExecutionResult> {
        if (DEBUG()) console.log('[NodeBase] Execute:', { nodeId: this.id, type: this.constructor.name, inputs });

        // Default implementation: pass-through first input to first output
        // Subclasses should override this method
        const startTime = performance.now();

        try {
            // Store received inputs
            for (const [portId, value] of Object.entries(inputs)) {
                this.inputValues.set(portId, value);
            }

            // Default: no outputs (subclass should override)
            const outputs: Record<string, unknown> = {};

            // Store outputs
            for (const [portId, value] of Object.entries(outputs)) {
                this.setOutputValue(portId, value); // Use setter to trigger events
            }

            if (DEBUG()) console.log('[NodeBase] Execute complete:', { nodeId: this.id, outputs, executionTimeMs: performance.now() - startTime });

            return {
                outputs,
                executionTimeMs: performance.now() - startTime
            };
        } catch (error) {
            console.error('[NodeBase] Execute error:', { nodeId: this.id, error });
            return {
                outputs: {},
                executionTimeMs: performance.now() - startTime,
                error: {
                    message: error instanceof Error ? error.message : 'Unknown error',
                    recoverable: true
                }
            };
        }
    }

    /**
     * Get the current value of an input port.
     * @param portId - Input port identifier
     * @returns Current value or undefined
     */
    public getInputValue(portId: string): unknown {
        return this.inputValues.get(portId);
    }

    /**
     * Set the value of an input port manually.
     * @param portId - Input port identifier
     * @param value - Value to set
     */
    public setInputValue(portId: string, value: unknown): void {
        this.inputValues.set(portId, value);
    }

    /**
     * Get the last computed value of an output port.
     * @param portId - Output port identifier
     * @returns Last computed value or undefined
     */
    public getOutputValue(portId: string): unknown {
        return this.outputValues.get(portId);
    }

    /**
     * Set the value of an output port.
     * Used internally during execution and publishes updates to Widgets.
     * @param portId - Output port identifier
     * @param value - Value to set
     */
    protected setOutputValue(portId: string, value: unknown): void {
        this.outputValues.set(portId, value);

        // Publish update for Widgets
        this.eventBus.publish(`node:value:${this.id}`, {
            portId: portId,
            value: value
        });
        // Also ensure node:output alias works if needed
        this.eventBus.publish(`node:output:${this.id}`, {
            portId: portId,
            value: value
        });
    }
}