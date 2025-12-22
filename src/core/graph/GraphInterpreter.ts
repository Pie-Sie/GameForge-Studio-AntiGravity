/*
 * EXECUTION FLOW:
 * 
 *   [executeEvent(eventName)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Find Event Node  │ → DEBUG: "[GraphInterpreter] Looking for event: X"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Create Context   │ → DEBUG: "[GraphInterpreter] Context for entity: Y"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Traverse Graph   │ → DEBUG: "[GraphInterpreter] Executing nodes..."
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Execution Complete]
 */

import { Graph } from './Graph';
import { ExecutionContext } from './ExecutionContext';
import { Entity } from '../ecs/types';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_GRAPH_INTERPRETER__?: boolean;
    __TRIGGER_GRAPH_INTERPRETER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GRAPH_INTERPRETER__ ?? false;
const TRIGGER = () => window.__TRIGGER_GRAPH_INTERPRETER__ ?? false;

// Track last instance for trigger access
let lastInterpreterInstance: GraphInterpreter | null = null;

/**
 * @class GraphInterpreter
 * @description The runtime engine for executing the logic defined in a Graph.
 * (This is currently a placeholder for future implementation).
 */
export class GraphInterpreter {
  private graph: Graph;

  /**
   * Initializes a new instance of the GraphInterpreter.
   * @param {Graph} graph - The logic graph to be executed.
   */
  constructor(graph: Graph) {
    this.graph = graph;
    lastInterpreterInstance = this;

    if (DEBUG()) console.log('[GraphInterpreter] Constructor - Interpreter ready', { nodesCount: graph.nodes.size });

    // Register trigger callback
    DataflowServiceRegistry.registerTriggerCallback('graph-interpreter', () => {
      console.log('[GraphInterpreter] 🎯 TRIGGERED - State:', {
        timestamp: new Date().toISOString(),
        graphNodesCount: this.graph.nodes.size,
        graphConnectionsCount: this.graph.connections.size,
      });
    });
  }

  /**
   * Starts the execution of the graph from a specific event node.
   * @param {string} eventName - The name of the event that triggered the execution.
   * @param {any} payload - The data associated with the event.
   */
  public executeEvent(eventName: string, payload: any): void {
    if (DEBUG()) console.log('[GraphInterpreter] executeEvent:', { eventName, payload });

    // Future logic: Find corresponding event node in the graph and start traversing the execution flow.

    // For now, we assume a payload might contain an entity to scope to.
    // This is a simplification; a real implementation would be more robust.
    const primaryEntity: Entity | undefined = payload.entityA ?? payload.entity;

    if (primaryEntity !== undefined) {
      if (DEBUG()) console.log('[GraphInterpreter] Creating ExecutionContext for entity:', primaryEntity);
      const context = new ExecutionContext(primaryEntity);
      // TODO: Start graph traversal with this context.
    } else {
      console.warn(`[GraphInterpreter] Event "${eventName}" triggered but no primary entity found in payload. Creating fallback 'system' entity.`);
      // Fallback for global events (like Game Start) that might not be scoped to a specific entity yet
      const systemEntity: Entity = { id: 'system', components: {} };
      const context = new ExecutionContext(systemEntity);
      // TODO: Start graph traversal with this context.
    }
  }
}