/*
 * EXECUTION FLOW:
 * 
 *   [addNode()/addConnection()]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │  Validate Entry  │ → DEBUG: "[Graph] Adding node/connection..."
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ LayerLibrary     │ → DEBUG: "[Graph] Registering in LayerLibrary"
 *   │ Integration      │
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Store in Maps    │ → DEBUG: "[Graph] Stored: X nodes, Y connections"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Publish Events]
 */

import { NodeBase, SerializableNode } from './NodeBase';
import { Connection, SerializableConnection } from './Connection';
import { NodeId } from './types';
import { createNode } from './nodeFactory';
import { ConnectionValidator, ValidationResult, PortType } from '../services/ConnectionValidator';
import { LogicGraphConnectionValidator, ExtendedValidationResult } from '../services/logicgraph/LogicGraphConnectionValidator';
import { EventBus } from '../ecs/EventBus';
import { LayerLibraryService } from '../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService';
import { LogicGraphGroupService } from '../services/logicgraph/LogicGraphGroupService';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

declare global {
    interface Window {
        __DEBUG_GRAPH__?: boolean;
        __TRIGGER_GRAPH__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_GRAPH__ ?? false;
const TRIGGER = () => window.__TRIGGER_GRAPH__ ?? false;

interface SerializedGraph {
    nodes: SerializableNode[];
    connections: SerializableConnection[];
}

// Register trigger callback for Dataflow Debug
DataflowServiceRegistry.registerTriggerCallback('graph', () => {
    if (DEBUG()) console.log('[Graph] 🎯 TRIGGERED - State:', {
        timestamp: new Date().toISOString(),
        nodesCount: Graph.lastGraphInstance?.nodes.size ?? 0,
        connectionsCount: Graph.lastGraphInstance?.connections.size ?? 0,
    });
});

// Track last instance for trigger access
let lastGraphInstance: Graph | null = null;

/**
 * @class Graph
 * @description A data structure that represents a complete logic graph.
 * It serves as a container for all nodes and connections, managing their
 * addition, removal, and retrieval.
 */
export class Graph {
    public nodes: Map<NodeId, NodeBase>;
    public connections: Map<string, Connection>;

    /**
     * Initializes a new instance of the Graph class.
     */
    constructor() {
        this.nodes = new Map();
        this.connections = new Map();
        lastGraphInstance = this;

        if (DEBUG()) console.log('[Graph] Constructor - New graph instance created');
    }

    private static get lastGraphInstance() {
        return lastGraphInstance;
    }

    /**
     * Adds a node to the graph.
     * @param {NodeBase} node - The node to add.
     */
    public addNode(node: NodeBase): void {
        if (this.nodes.has(node.id)) {
            console.warn(`[Graph] Node with ID ${node.id} already exists.`);
            return;
        }
        if (DEBUG()) console.log('[Graph] Adding node:', { nodeId: node.id, type: node.constructor.name, x: node.x, y: node.y });
        this.nodes.set(node.id, node);

        // 2-LAYER INTEGRATION: Register in LayerLibrary
        try {
            const layerLibrary = LayerLibraryService.getInstance();
            const canvasSession = CanvasSessionService.getInstance();

            // BUGFIX BUG-DROP-002: Check if node already exists in LayerLibrary (via reverse mapping)
            // This prevents duplicates when restoring from localStorage during F5 reload
            const existingLayerItemId = canvasSession.getLayerIdForCanvasItem(node.id);
            
            if (existingLayerItemId) {
                // Node already in LayerLibrary → Skip addItem, just update mapping
                if (DEBUG()) console.log(`[Graph] Node already in LayerLibrary: ${existingLayerItemId} → ${node.id} (skip addItem)`);
                return;
            }

            const nodeType = node.constructor.name;
            const layerItem = layerLibrary.addItem({
                type: 'node',
                name: nodeType.replace('Node', ''),
                canvasStatus: 'loaded',
                metadata: {
                    nodeType: nodeType,
                    properties: {
                        x: node.x,
                        y: node.y
                    }
                }
            });

            // Register Canvas Mapping (Canvas Node ID → Layer Item ID)
            canvasSession['layerToCanvasMap'].set(layerItem.id, node.id);
            canvasSession['canvasToLayerMap'].set(node.id, layerItem.id);

            // Mark as loaded
            layerLibrary.markAsLoaded(layerItem.id);

            if (DEBUG()) console.log(`[Graph] Node registered in LayerLibrary: ${layerItem.id} → ${node.id}`);
        } catch (error) {
            console.warn('[Graph] Failed to register node in LayerLibrary:', error);
        }
    }

    /**
     * Removes a node from the graph, along with any connections attached to it.
     * @param {NodeId} nodeId - The ID of the node to remove.
     * @returns {boolean} True if the node was found and removed, false otherwise.
     */
    public removeNode(nodeId: NodeId): boolean {
        if (!this.nodes.has(nodeId)) {
            return false;
        }

        // Remove all connections associated with this node
        this.connections.forEach((conn, connId) => {
            if (conn.fromNodeId === nodeId || conn.toNodeId === nodeId) {
                this.connections.delete(connId);
            }
        });

        return this.nodes.delete(nodeId);
    }

    /**
     * Adds a connection to the graph.
     * BUG FIX: Auto-adds target node to source node's group if they're in different groups
     * @param {Connection} connection - The connection to add.
     */
    public addConnection(connection: Connection): void {
        if (this.connections.has(connection.id)) {
            console.warn(`[Graph] Connection with ID ${connection.id} already exists.`);
            return;
        }
        // Basic validation
        if (!this.nodes.has(connection.fromNodeId) || !this.nodes.has(connection.toNodeId)) {
            console.error(`[Graph] Cannot add connection: one or both nodes do not exist.`);
            return;
        }
        if (DEBUG()) console.log('[Graph] Adding connection:', { from: connection.fromNodeId, to: connection.toNodeId, fromPort: connection.fromPortId, toPort: connection.toPortId });

        // BUG FIX: Auto-group management for connected nodes
        // If nodes are in different groups, add target node to source node's group
        try {
            const groupService = LogicGraphGroupService.getInstance();
            const allGroups = groupService.getAllGroups();

            // Find groups containing each node
            const fromNodeGroup = allGroups.find(g => g.nodeIds?.includes(connection.fromNodeId));
            const toNodeGroup = allGroups.find(g => g.nodeIds?.includes(connection.toNodeId));

            // Case 1: From-Node in group, To-Node NOT in group → Add To-Node to From-Node's group
            if (fromNodeGroup && !toNodeGroup) {
                groupService.addNodeToGroup(fromNodeGroup.id, connection.toNodeId);
                if (DEBUG()) console.log(`[Graph] Auto-added node ${connection.toNodeId} to group ${fromNodeGroup.id}`);
            }
            // Case 2: To-Node in group, From-Node NOT in group → Add From-Node to To-Node's group
            else if (toNodeGroup && !fromNodeGroup) {
                groupService.addNodeToGroup(toNodeGroup.id, connection.fromNodeId);
                if (DEBUG()) console.log(`[Graph] Auto-added node ${connection.fromNodeId} to group ${toNodeGroup.id}`);
            }
            // Case 3: Both in DIFFERENT groups → Merge into From-Node's group (output node's group)
            else if (fromNodeGroup && toNodeGroup && fromNodeGroup.id !== toNodeGroup.id) {
                groupService.addNodeToGroup(fromNodeGroup.id, connection.toNodeId);
                // Remove from old group
                groupService.removeNodeFromGroup(toNodeGroup.id, connection.toNodeId);
                if (DEBUG()) console.log(`[Graph] Moved node ${connection.toNodeId} from group ${toNodeGroup.id} to ${fromNodeGroup.id}`);
            }
        } catch (err) {
            console.warn('[Graph] Failed to auto-manage groups for connection:', err);
        }

        this.connections.set(connection.id, connection);

        // BUG FIX: Publish event for canvas re-render
        try {
            const eventBus = EventBus.getInstance();
            eventBus.publish('logicgraph:connection:created', { connection });
        } catch (err) {
            console.warn('[Graph] Failed to publish connection:created event:', err);
        }

        // BUGFIX BUG-002: Persist all connections for F5 reload
        this.persistAllConnections();
    }

    /**
     * Removes a connection from the graph.
     * @param {string} connectionId - The ID of the connection to remove.
     * @returns {boolean} True if the connection was found and removed, false otherwise.
     */
    public removeConnection(connectionId: string): boolean {
        const removed = this.connections.delete(connectionId);
        if (removed) {
            // BUGFIX BUG-002: Persist after removal
            this.persistAllConnections();
        }
        return removed;
    }

    /**
     * BUGFIX BUG-002: Persist all connections to LayerLibrary for F5 reload
     * Called after add/remove connection
     */
    private persistAllConnections(): void {
        try {
            const layerLibrary = LayerLibraryService.getInstance();
            const canvasSession = CanvasSessionService.getInstance();

            const connectionsToSave: Array<{
                id: string;
                fromNodeId: string;
                fromPortId: string;
                toNodeId: string;
                toPortId: string;
                fromLayerItemId?: string;
                toLayerItemId?: string;
            }> = [];

            this.connections.forEach((conn, id) => {
                // Get Layer IDs for nodes (for mapping on reload)
                const fromLayerItemId = canvasSession.getLayerIdForCanvasItem(conn.fromNodeId);
                const toLayerItemId = canvasSession.getLayerIdForCanvasItem(conn.toNodeId);

                connectionsToSave.push({
                    id,
                    fromNodeId: conn.fromNodeId,
                    fromPortId: conn.fromPortId,
                    toNodeId: conn.toNodeId,
                    toPortId: conn.toPortId,
                    fromLayerItemId: fromLayerItemId || undefined,
                    toLayerItemId: toLayerItemId || undefined
                });
            });

            layerLibrary.saveConnections(connectionsToSave);
        } catch (err) {
            console.warn('[Graph] Failed to persist connections:', err);
        }
    }

    /**
     * Serializes the entire graph state into a JSON-friendly object.
     * @returns {SerializedGraph} A plain object representing the graph.
     */
    public serialize(): SerializedGraph {
        const serializedNodes = Array.from(this.nodes.values()).map(node => node.serialize());
        const serializedConnections = Array.from(this.connections.values()).map(conn => conn.serialize());
        return {
            nodes: serializedNodes,
            connections: serializedConnections,
        };
    }

    /**
     * Deserializes graph state from a plain object, reconstructing the graph.
     * @param {SerializedGraph} state - The serialized graph state.
     */
    public deserialize(state: SerializedGraph): void {
        this.nodes.clear();
        this.connections.clear();

        if (state.nodes) {
            for (const nodeData of state.nodes) {
                const nodeInstance = createNode(nodeData.type, nodeData.x, nodeData.y);
                if (nodeInstance) {
                    nodeInstance.id = nodeData.id; // Restore original ID
                    this.addNode(nodeInstance);
                }
            }
        }

        if (state.connections) {
            for (const connData of state.connections) {
                const connInstance = new Connection(connData.fromNodeId, connData.fromPortId, connData.toNodeId, connData.toPortId);
                connInstance.id = connData.id; // Restore original ID
                this.addConnection(connInstance);
            }
        }
    }

    /**
     * Validate if a connection between two ports is valid
     * 
     * Checks:
     * - Both nodes exist
     * - Source port exists and is output
     * - Target port exists and is input
     * - Port types are compatible (via ConnectionValidator)
     * 
     * @param fromNodeId - Source node ID
     * @param fromPortName - Source output port name
     * @param toNodeId - Target node ID
     * @param toPortName - Target input port name
     * @returns ValidationResult with valid flag and optional error message
     * 
     * @example
     * ```typescript
     * const graph = new Graph();
     * const result = graph.canConnect('node-1', 'result', 'node-2', 'input');
     * 
     * if (result.valid) {
     *   // Create connection
     *   graph.addConnection(new Connection('node-1', 'result', 'node-2', 'input'));
     * } else {
     *   console.error(result.error);
     * }
     * ```
     */
    public canConnect(
        fromNodeId: NodeId,
        fromPortName: string,
        toNodeId: NodeId,
        toPortName: string
    ): ValidationResult {
        // Use LogicGraphConnectionValidator for comprehensive validation
        // (Type compatibility, cycle detection, duplicate prevention, port direction)
        const validator = LogicGraphConnectionValidator.getInstance();
        validator.setGraph(this);

        const result = validator.validateConnection({
            fromNodeId,
            fromPortId: fromPortName,
            toNodeId,
            toPortId: toPortName,
        });

        // Return ValidationResult (ExtendedValidationResult is compatible)
        return {
            valid: result.valid,
            error: result.error,
        };
    }
}