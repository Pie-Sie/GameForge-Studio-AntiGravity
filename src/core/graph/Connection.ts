/*
 * EXECUTION FLOW:
 * 
 *   [constructor(fromNode, fromPort, toNode, toPort)]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Generate UUID    │ → DEBUG: "[Connection] Created: X → Y"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [serialize()]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ Export to JSON   │ → DEBUG: "[Connection] Serializing connection"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Saved/Transmitted]
 */

import { NodeId } from './types';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
  interface Window {
    __DEBUG_CONNECTION__?: boolean;
    __TRIGGER_CONNECTION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_CONNECTION__ ?? false;
const TRIGGER = () => window.__TRIGGER_CONNECTION__ ?? false;

// Track all connections for trigger access
const allConnections: Set<Connection> = new Set();

export interface SerializableConnection {
    id: string;
    fromNodeId: NodeId;
    fromPortId: string;
    toNodeId: NodeId;
    toPortId: string;
}

// Register trigger callback for all connections
DataflowServiceRegistry.registerTriggerCallback('connection', () => {
  console.log('[Connection] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    totalConnections: allConnections.size,
    connections: Array.from(allConnections).map(c => ({ id: c.id, from: `${c.fromNodeId}.${c.fromPortId}`, to: `${c.toNodeId}.${c.toPortId}` })),
  });
});

/**
 * @class Connection
 * @description Represents a connection (edge) between an output port of one node
 * and an input port of another node in the Logic Graph.
 */
export class Connection {
    public id: string; // Made mutable for deserialization
    public fromNodeId: NodeId;
    public fromPortId: string;
    public toNodeId: NodeId;
    public toPortId: string;

    /**
     * Initializes a new instance of the Connection class.
     * @param {NodeId} fromNodeId - The ID of the source node.
     * @param {string} fromPortId - The ID of the source port on the source node.
     * @param {NodeId} toNodeId - The ID of the target node.
     * @param {string} toPortId - The ID of the target port on the target node.
     */
    constructor(fromNodeId: NodeId, fromPortId: string, toNodeId: NodeId, toPortId: string) {
        this.id = crypto.randomUUID();
        this.fromNodeId = fromNodeId;
        this.fromPortId = fromPortId;
        this.toNodeId = toNodeId;
        this.toPortId = toPortId;
        
        allConnections.add(this);
        if (DEBUG()) console.log('[Connection] Constructor - Created:', { id: this.id, from: `${fromNodeId}.${fromPortId}`, to: `${toNodeId}.${toPortId}` });
    }
    
    // Cleanup when connection is removed
    public destroy(): void {
        allConnections.delete(this);
        if (DEBUG()) console.log('[Connection] Destroyed:', { id: this.id });
    }

    /**
     * Serializes the connection's state into a plain object.
     * @returns {SerializableConnection} A JSON-friendly representation of the connection.
     */
    public serialize(): SerializableConnection {
        return {
            id: this.id,
            fromNodeId: this.fromNodeId,
            fromPortId: this.fromPortId,
            toNodeId: this.toNodeId,
            toPortId: this.toPortId,
        };
    }
}