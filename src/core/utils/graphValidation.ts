/**
 * graphValidation.ts - Type Guards und Validierungsfunktionen für Logic Graph
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GRAPH_VALIDATION__?: boolean;
    __TRIGGER_GRAPH_VALIDATION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GRAPH_VALIDATION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Graph Load / Import / Paste]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ isValidNode()           │ → any → boolean (Type Guard)
 *   │ isValidConnection()     │ → any → boolean (Type Guard)
 *   │ isValidGroup()          │ → any → boolean (Type Guard)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ validateNodes()         │ → Node[] → ValidationResult
 *   │ validateConnections()   │ → Connection[] → ValidationResult
 *   │ validateGroups()        │ → Group[] → ValidationResult
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ validateGraphState()    │ → Komplett-Validierung aller Komponenten
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ detectCircularConn()    │ → Connection[] → string[] (Cycle-Detection)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Type Guards für runtime Validierung
 * - Referentielle Integrität (Node-IDs in Connections/Groups)
 * - Zyklus-Erkennung via DFS
 */

import { NodeBase } from '../graph/NodeBase';
import { Connection } from '../graph/Connection';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('graph-validation', () => {
    console.log('[graphValidation] 🎯 TRIGGERED - Utility module loaded, provides validation functions');
});

/**
 * Group data structure
 */
export interface Group {
    id: string;
    label: string;
    nodeIds: string[];
    x: number;
    y: number;
    width: number;
    height: number;
    color?: string;
}

/**
 * Validation result
 */
export interface ValidationResult {
    valid: boolean;
    errors: string[];
}

/**
 * Type guard: Check if value is a valid Node
 * 
 * @param value - Value to check
 * @returns true if value is a valid Node
 * 
 * @example
 * ```typescript
 * if (isValidNode(data)) {
 *     console.log(`Node ${data.id} at (${data.x}, ${data.y})`);
 * }
 * ```
 */
export function isValidNode(value: any): value is NodeBase {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof value.id === 'string' &&
        typeof value.x === 'number' &&
        typeof value.y === 'number' &&
        typeof value.type === 'string' &&
        value.inputs instanceof Map &&
        value.outputs instanceof Map
    );
}

/**
 * Type guard: Check if value is a valid Connection
 * 
 * @param value - Value to check
 * @returns true if value is a valid Connection
 * 
 * @example
 * ```typescript
 * if (isValidConnection(data)) {
 *     console.log(`Connection from ${data.sourceNodeId} to ${data.targetNodeId}`);
 * }
 * ```
 */
export function isValidConnection(value: any): value is Connection {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof value.id === 'string' &&
        typeof value.sourceNodeId === 'string' &&
        typeof value.targetNodeId === 'string' &&
        typeof value.sourcePort === 'string' &&
        typeof value.targetPort === 'string'
    );
}

/**
 * Type guard: Check if value is a valid Group
 * 
 * @param value - Value to check
 * @returns true if value is a valid Group
 * 
 * @example
 * ```typescript
 * if (isValidGroup(data)) {
 *     console.log(`Group "${data.label}" contains ${data.nodeIds.length} nodes`);
 * }
 * ```
 */
export function isValidGroup(value: any): value is Group {
    return (
        typeof value === 'object' &&
        value !== null &&
        typeof value.id === 'string' &&
        typeof value.label === 'string' &&
        Array.isArray(value.nodeIds) &&
        typeof value.x === 'number' &&
        typeof value.y === 'number' &&
        typeof value.width === 'number' &&
        typeof value.height === 'number'
    );
}

/**
 * Validate array of nodes
 * 
 * @param nodes - Array to validate
 * @returns Validation result with error details
 * 
 * @example
 * ```typescript
 * const result = validateNodes(graph.nodes);
 * if (!result.valid) {
 *     console.error('Invalid nodes:', result.errors);
 * }
 * ```
 */
export function validateNodes(nodes: any[]): ValidationResult {
    const errors: string[] = [];
    
    if (!Array.isArray(nodes)) {
        return { valid: false, errors: ['Nodes must be an array'] };
    }
    
    nodes.forEach((node, index) => {
        if (!isValidNode(node)) {
            errors.push(`Invalid node at index ${index}: ${JSON.stringify(node)}`);
        }
    });
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Validate array of connections
 * 
 * @param connections - Array to validate
 * @param nodes - Array of nodes (for referential integrity check)
 * @returns Validation result with error details
 * 
 * @example
 * ```typescript
 * const result = validateConnections(graph.connections, graph.nodes);
 * if (!result.valid) {
 *     console.error('Invalid connections:', result.errors);
 * }
 * ```
 */
export function validateConnections(
    connections: any[],
    nodes?: NodeBase[]
): ValidationResult {
    const errors: string[] = [];
    
    if (!Array.isArray(connections)) {
        return { valid: false, errors: ['Connections must be an array'] };
    }
    
    const nodeIds = nodes ? new Set(nodes.map(n => n.id)) : null;
    
    connections.forEach((conn, index) => {
        if (!isValidConnection(conn)) {
            errors.push(`Invalid connection at index ${index}`);
            return;
        }
        
        // Check referential integrity if nodes provided
        if (nodeIds) {
            if (!nodeIds.has(conn.sourceNodeId)) {
                errors.push(`Connection ${conn.id} references non-existent source node ${conn.sourceNodeId}`);
            }
            if (!nodeIds.has(conn.targetNodeId)) {
                errors.push(`Connection ${conn.id} references non-existent target node ${conn.targetNodeId}`);
            }
        }
    });
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Validate array of groups
 * 
 * @param groups - Array to validate
 * @param nodes - Array of nodes (for referential integrity check)
 * @returns Validation result with error details
 * 
 * @example
 * ```typescript
 * const result = validateGroups(groups, graph.nodes);
 * if (!result.valid) {
 *     console.error('Invalid groups:', result.errors);
 * }
 * ```
 */
export function validateGroups(
    groups: any[],
    nodes?: NodeBase[]
): ValidationResult {
    const errors: string[] = [];
    
    if (!Array.isArray(groups)) {
        return { valid: false, errors: ['Groups must be an array'] };
    }
    
    const nodeIds = nodes ? new Set(nodes.map(n => n.id)) : null;
    
    groups.forEach((group, index) => {
        if (!isValidGroup(group)) {
            errors.push(`Invalid group at index ${index}`);
            return;
        }
        
        // Check referential integrity if nodes provided
        if (nodeIds) {
            group.nodeIds.forEach(nodeId => {
                if (!nodeIds.has(nodeId)) {
                    errors.push(`Group "${group.label}" references non-existent node ${nodeId}`);
                }
            });
        }
        
        // Check for duplicate node IDs within group
        const uniqueNodeIds = new Set(group.nodeIds);
        if (uniqueNodeIds.size !== group.nodeIds.length) {
            errors.push(`Group "${group.label}" contains duplicate node IDs`);
        }
    });
    
    return {
        valid: errors.length === 0,
        errors
    };
}

/**
 * Validate entire graph state
 * 
 * Performs comprehensive validation of all graph components.
 * 
 * @param nodes - Array of nodes
 * @param connections - Array of connections
 * @param groups - Array of groups
 * @returns Validation result with all errors
 * 
 * @example
 * ```typescript
 * const result = validateGraphState(
 *     graph.nodes,
 *     graph.connections,
 *     graph.groups
 * );
 * 
 * if (!result.valid) {
 *     console.error('Graph validation failed:');
 *     result.errors.forEach(err => console.error(`  - ${err}`));
 * }
 * ```
 */
export function validateGraphState(
    nodes: any[],
    connections: any[],
    groups: any[]
): ValidationResult {
    const allErrors: string[] = [];
    
    // Validate nodes
    const nodesResult = validateNodes(nodes);
    if (!nodesResult.valid) {
        allErrors.push(...nodesResult.errors);
    }
    
    // Validate connections (with referential integrity)
    const connectionsResult = validateConnections(
        connections,
        nodesResult.valid ? nodes : undefined
    );
    if (!connectionsResult.valid) {
        allErrors.push(...connectionsResult.errors);
    }
    
    // Validate groups (with referential integrity)
    const groupsResult = validateGroups(
        groups,
        nodesResult.valid ? nodes : undefined
    );
    if (!groupsResult.valid) {
        allErrors.push(...groupsResult.errors);
    }
    
    return {
        valid: allErrors.length === 0,
        errors: allErrors
    };
}

/**
 * Check for circular connections
 * 
 * Detects cycles in the graph that could cause infinite loops.
 * 
 * @param connections - Array of connections
 * @returns Array of node IDs involved in cycles
 * 
 * @example
 * ```typescript
 * const cycles = detectCircularConnections(graph.connections);
 * if (cycles.length > 0) {
 *     console.warn('Circular dependencies detected:', cycles);
 * }
 * ```
 */
export function detectCircularConnections(connections: Connection[]): string[] {
    // Build adjacency list
    const graph = new Map<string, Set<string>>();
    connections.forEach(conn => {
        if (!graph.has(conn.sourceNodeId)) {
            graph.set(conn.sourceNodeId, new Set());
        }
        graph.get(conn.sourceNodeId)!.add(conn.targetNodeId);
    });
    
    // DFS to detect cycles
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const cycleNodes: string[] = [];
    
    function dfs(nodeId: string): boolean {
        visited.add(nodeId);
        recursionStack.add(nodeId);
        
        const neighbors = graph.get(nodeId);
        if (neighbors) {
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    if (dfs(neighbor)) {
                        cycleNodes.push(nodeId);
                        return true;
                    }
                } else if (recursionStack.has(neighbor)) {
                    cycleNodes.push(nodeId);
                    return true;
                }
            }
        }
        
        recursionStack.delete(nodeId);
        return false;
    }
    
    // Check all nodes
    for (const nodeId of graph.keys()) {
        if (!visited.has(nodeId)) {
            dfs(nodeId);
        }
    }
    
    return [...new Set(cycleNodes)];
}
