/*
 * EXECUTION FLOW:
 * 
 *   [validate(graph)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Iterate          │ → DEBUG: "[GraphValidator] Validating X connections"
 *   │ Connections      │
 *   └────────┬─────────┘
 *            │
 *            ▼ (for each)
 *   ┌──────────────────┐
 *   │ validateConnection│ → DEBUG: "[GraphValidator] Checking connection Y"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Return Errors Array]
 */

import { Graph } from './Graph';
import { Connection } from './Connection';
import { PortDataType } from './types';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_GRAPH_VALIDATOR__?: boolean;
    __TRIGGER_GRAPH_VALIDATOR__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GRAPH_VALIDATOR__ ?? false;
const TRIGGER = () => window.__TRIGGER_GRAPH_VALIDATOR__ ?? false;

// Register trigger callback
DataflowServiceRegistry.registerTriggerCallback('graph-validator', () => {
  console.log('[GraphValidator] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    message: 'GraphValidator is stateless - trigger for validation test only',
  });
});

/**
 * @class GraphValidator
 * @description Provides methods to validate the logical integrity of a Graph.
 */
export class GraphValidator {
    /**
     * Validates a graph for logical errors, such as incompatible port connections.
     * @param {Graph} graph - The graph to validate.
     * @returns {string[]} An array of error messages. An empty array indicates a valid graph.
     */
    public validate(graph: Graph): string[] {
        if (DEBUG()) console.log('[GraphValidator] Validating graph:', { nodesCount: graph.nodes.size, connectionsCount: graph.connections.size });
        const errors: string[] = [];

        for (const connection of graph.connections.values()) {
            const error = this.validateConnection(connection, graph);
            if (error) {
                errors.push(error);
                if (DEBUG()) console.log('[GraphValidator] Validation error:', { connectionId: connection.id, error });
            }
        }

        if (DEBUG()) console.log('[GraphValidator] Validation complete:', { errorsCount: errors.length });
        return errors;
    }

    /**
     * Validates a single connection.
     * @private
     * @param {Connection} connection - The connection to validate.
     * @param {Graph} graph - The parent graph.
     * @returns {string | null} An error message if invalid, otherwise null.
     */
    private validateConnection(connection: Connection, graph: Graph): string | null {
        const fromNode = graph.nodes.get(connection.fromNodeId);
        const toNode = graph.nodes.get(connection.toNodeId);

        if (!fromNode || !toNode) {
            return `Connection ${connection.id} references non-existent nodes.`;
        }

        const fromPort = fromNode.outputs.get(connection.fromPortId);
        const toPort = toNode.inputs.get(connection.toPortId);

        if (!fromPort || !toPort) {
            return `Connection ${connection.id} references non-existent ports.`;
        }

        // Type compatibility check
        if (fromPort.dataType !== 'any' && toPort.dataType !== 'any' && fromPort.dataType !== toPort.dataType) {
            return `Type mismatch in connection ${connection.id}: Cannot connect ${fromPort.dataType} to ${toPort.dataType}.`;
        }
        
        return null;
    }
}
