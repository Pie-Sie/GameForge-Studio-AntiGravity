/**
 * LogicGraphConnectionValidator
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_CONNECTION_VALIDATOR__?: boolean;
    __TRIGGER_LG_CONNECTION_VALIDATOR__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_CONNECTION_VALIDATOR__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Connection Attempt]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ validateConnection()    │ → Checks all criteria:
 *   └──────────┬──────────────┘        → Type compatibility
 *          │                            → Cycle detection
 *          ▼                            → Duplicate prevention
 *   ┌─────────────────────────┐
 *   │ detectCycle()           │ → DFS traversal from target
 *   └──────────┬──────────────┘        → Returns true if cycle found
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Return ValidationResult │ → { isValid, errorType, details }
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Type compatibility via ConnectionValidator
 * - Cycle detection (prevents infinite loops)
 * - Duplicate prevention (one connection per input)
 * - Port direction validation (output → input)
 */

import { EventBus } from '../../ecs/EventBus';
import { Graph } from '../../graph/Graph';
import { NodeBase } from '../../graph/NodeBase';
import { Connection } from '../../graph/Connection';
import { ConnectionValidator, ValidationResult, PortType } from '../ConnectionValidator';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * Validation error types
 */
export enum ValidationError {
    TYPE_MISMATCH = 'TYPE_MISMATCH',
    CYCLE_DETECTED = 'CYCLE_DETECTED',
    DUPLICATE_CONNECTION = 'DUPLICATE_CONNECTION',
    INVALID_PORT_DIRECTION = 'INVALID_PORT_DIRECTION',
    NODE_NOT_FOUND = 'NODE_NOT_FOUND',
    PORT_NOT_FOUND = 'PORT_NOT_FOUND',
    SELF_CONNECTION = 'SELF_CONNECTION',
}

/**
 * Extended validation result with error type
 */
export interface ExtendedValidationResult extends ValidationResult {
    errorType?: ValidationError;
    details?: string;
}

/**
 * Connection definition for validation
 */
export interface ConnectionDefinition {
    fromNodeId: string;
    fromPortId: string;
    toNodeId: string;
    toPortId: string;
}

/**
 * LogicGraphConnectionValidator
 * 
 * Comprehensive connection validation service for Logic Graph.
 * 
 * @example
 * ```typescript
 * const validator = LogicGraphConnectionValidator.getInstance();
 * validator.setGraph(graph);
 * 
 * const result = validator.validateConnection({
 *   fromNodeId: 'node-1',
 *   fromPortId: 'output',
 *   toNodeId: 'node-2',
 *   toPortId: 'input'
 * });
 * 
 * if (!result.valid) {
 *   console.error(result.error, result.errorType);
 * }
 * ```
 */
export class LogicGraphConnectionValidator {
    private static instance: LogicGraphConnectionValidator | null = null;
    
    private eventBus: EventBus;
    private typeValidator: ConnectionValidator;
    private graph: Graph | null = null;
    
    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.typeValidator = ConnectionValidator.getInstance();

        // PHASE 0.10: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-connection-validator', () => {
            console.log('[LGConnectionValidator] 🎯 TRIGGERED - State:', {
                hasGraph: !!this.graph,
                hasTypeValidator: !!this.typeValidator
            });
        });

        // Example Flow: Testet validateConnection mit validen und ungültigen Parametern
        DataflowServiceRegistry.registerExampleCallback('lg-connection-validator', async () => {
            console.log('[LGConnectionValidator] 🧪 EXAMPLE FLOW - Testing validation scenarios...');
            
            // Szenario 1: Valide Connection (simuliert)
            const validConn: ConnectionDefinition = {
                fromNodeId: 'node-A',
                fromPortId: 'output',
                toNodeId: 'node-B',
                toPortId: 'input'
            };
            
            // Szenario 2: Self-Connection (immer ungültig)
            const selfConn: ConnectionDefinition = {
                fromNodeId: 'node-A',
                fromPortId: 'output',
                toNodeId: 'node-A',
                toPortId: 'input'
            };
            
            console.log('[LGConnectionValidator] 🧪 Testing VALID connection:', validConn);
            const validResult = this.validateConnection(validConn);
            console.log('[LGConnectionValidator] 🧪 Result (valid scenario):', {
                isValid: validResult.valid,
                error: validResult.error,
                errorType: validResult.errorType
            });
            
            console.log('[LGConnectionValidator] 🧪 Testing SELF-CONNECTION (should fail):', selfConn);
            const selfResult = this.validateConnection(selfConn);
            console.log('[LGConnectionValidator] 🧪 Result (self-connection):', {
                isValid: selfResult.valid,
                error: selfResult.error,
                errorType: selfResult.errorType,
                expectedError: ValidationError.SELF_CONNECTION
            });
            
            await new Promise(resolve => setTimeout(resolve, 100));
            
            console.log('[LGConnectionValidator] ✅ EXAMPLE FLOW COMPLETE - Validation tests done');
            return {
                validScenario: validResult,
                selfConnectionScenario: selfResult,
                success: true
            };
        });
    }
    
    /**
     * Get singleton instance
     */
    public static getInstance(): LogicGraphConnectionValidator {
        if (!LogicGraphConnectionValidator.instance) {
            LogicGraphConnectionValidator.instance = new LogicGraphConnectionValidator();
        }
        return LogicGraphConnectionValidator.instance;
    }
    
    /**
     * Reset singleton instance (for testing)
     */
    public static resetInstance(): void {
        LogicGraphConnectionValidator.instance = null;
    }
    
    // ============================================================================
    // CONFIGURATION
    // ============================================================================
    
    /**
     * Set Graph instance for validation
     */
    public setGraph(graph: Graph): void {
        this.graph = graph;
    }
    
    // ============================================================================
    // COMPREHENSIVE VALIDATION
    // ============================================================================
    
    /**
     * Validate connection with all checks
     * 
     * Performs:
     * 1. Graph existence check
     * 2. Node existence check
     * 3. Port existence check
     * 4. Self-connection check
     * 5. Port direction check (output → input)
     * 6. Type compatibility check
     * 7. Duplicate connection check
     * 8. Cycle detection
     */
    public validateConnection(conn: ConnectionDefinition): ExtendedValidationResult {
        // 1. Graph existence check
        if (!this.graph) {
            return {
                valid: false,
                error: 'Graph not initialized',
                errorType: ValidationError.NODE_NOT_FOUND,
            };
        }
        
        // 2. Node existence check
        const fromNode = this.graph.nodes.get(conn.fromNodeId);
        const toNode = this.graph.nodes.get(conn.toNodeId);
        
        if (!fromNode) {
            return {
                valid: false,
                error: `Source node "${conn.fromNodeId}" not found`,
                errorType: ValidationError.NODE_NOT_FOUND,
            };
        }
        
        if (!toNode) {
            return {
                valid: false,
                error: `Target node "${conn.toNodeId}" not found`,
                errorType: ValidationError.NODE_NOT_FOUND,
            };
        }
        
        // 3. Self-connection check
        if (conn.fromNodeId === conn.toNodeId) {
            return {
                valid: false,
                error: 'Cannot connect node to itself',
                errorType: ValidationError.SELF_CONNECTION,
            };
        }
        
        // 4. Port existence check
        const outputPort = fromNode.outputs.get(conn.fromPortId);
        const inputPort = toNode.inputs.get(conn.toPortId);
        
        if (!outputPort) {
            return {
                valid: false,
                error: `Output port "${conn.fromPortId}" not found on node "${conn.fromNodeId}"`,
                errorType: ValidationError.PORT_NOT_FOUND,
            };
        }
        
        if (!inputPort) {
            return {
                valid: false,
                error: `Input port "${conn.toPortId}" not found on node "${conn.toNodeId}"`,
                errorType: ValidationError.PORT_NOT_FOUND,
            };
        }
        
        // 5. Type compatibility check
        const typeResult = this.typeValidator.canConnect(
            outputPort.dataType as PortType,
            inputPort.dataType as PortType
        );
        
        if (!typeResult.valid) {
            return {
                valid: false,
                error: typeResult.error,
                errorType: ValidationError.TYPE_MISMATCH,
                details: `Cannot connect ${outputPort.dataType} → ${inputPort.dataType}`,
            };
        }
        
        // 6. Duplicate connection check
        const duplicateResult = this.checkDuplicateConnection(conn);
        if (!duplicateResult.valid) {
            return duplicateResult;
        }
        
        // 7. Cycle detection
        const cycleResult = this.detectCycle(conn);
        if (!cycleResult.valid) {
            return cycleResult;
        }
        
        // All checks passed
        this.eventBus.publish('logicgraph:connection:validated', {
            connection: conn,
            valid: true,
        });
        
        return { valid: true };
    }
    
    // ============================================================================
    // DUPLICATE CONNECTION CHECK
    // ============================================================================
    
    /**
     * Check if connection already exists (duplicate)
     * Logic Graph rule: ONE connection per input port
     */
    private checkDuplicateConnection(conn: ConnectionDefinition): ExtendedValidationResult {
        if (!this.graph) {
            return { valid: true }; // Skip check if no graph
        }
        
        // Check if any existing connection targets the same input port
        for (const [connId, existingConn] of this.graph.connections) {
            if (
                existingConn.toNodeId === conn.toNodeId &&
                existingConn.toPortId === conn.toPortId
            ) {
                return {
                    valid: false,
                    error: `Input port "${conn.toPortId}" on node "${conn.toNodeId}" already has a connection`,
                    errorType: ValidationError.DUPLICATE_CONNECTION,
                    details: `Existing connection: ${existingConn.fromNodeId}.${existingConn.fromPortId} → ${existingConn.toNodeId}.${existingConn.toPortId}`,
                };
            }
        }
        
        return { valid: true };
    }
    
    /**
     * Check if duplicate connection exists (public API)
     */
    public hasDuplicateConnection(conn: ConnectionDefinition): boolean {
        return !this.checkDuplicateConnection(conn).valid;
    }
    
    // ============================================================================
    // CYCLE DETECTION
    // ============================================================================
    
    /**
     * Detect if adding this connection would create a cycle
     * Uses Depth-First Search (DFS) with visited tracking
     */
    private detectCycle(conn: ConnectionDefinition): ExtendedValidationResult {
        if (!this.graph) {
            return { valid: true }; // Skip check if no graph
        }
        
        // Build adjacency list (current connections + proposed connection)
        const adjacencyList = this.buildAdjacencyList(conn);
        
        // DFS from target node to see if we can reach source node
        const visited = new Set<string>();
        const recursionStack = new Set<string>();
        
        if (this.hasCycleDFS(conn.toNodeId, conn.fromNodeId, adjacencyList, visited, recursionStack)) {
            return {
                valid: false,
                error: 'Connection would create a cycle',
                errorType: ValidationError.CYCLE_DETECTED,
                details: `Adding ${conn.fromNodeId} → ${conn.toNodeId} creates circular dependency`,
            };
        }
        
        return { valid: true };
    }
    
    /**
     * Build adjacency list from existing + proposed connections
     */
    private buildAdjacencyList(proposedConn: ConnectionDefinition): Map<string, string[]> {
        const adjacencyList = new Map<string, string[]>();
        
        if (!this.graph) return adjacencyList;
        
        // Add existing connections
        for (const [, conn] of this.graph.connections) {
            if (!adjacencyList.has(conn.fromNodeId)) {
                adjacencyList.set(conn.fromNodeId, []);
            }
            adjacencyList.get(conn.fromNodeId)!.push(conn.toNodeId);
        }
        
        // Add proposed connection
        if (!adjacencyList.has(proposedConn.fromNodeId)) {
            adjacencyList.set(proposedConn.fromNodeId, []);
        }
        adjacencyList.get(proposedConn.fromNodeId)!.push(proposedConn.toNodeId);
        
        return adjacencyList;
    }
    
    /**
     * DFS cycle detection algorithm
     * Returns true if path from current → target exists
     */
    private hasCycleDFS(
        current: string,
        target: string,
        adjacencyList: Map<string, string[]>,
        visited: Set<string>,
        recursionStack: Set<string>
    ): boolean {
        // Reached target - cycle detected!
        if (current === target) {
            return true;
        }
        
        // Already visited this path
        if (visited.has(current)) {
            return false;
        }
        
        // Mark as visited
        visited.add(current);
        recursionStack.add(current);
        
        // Explore neighbors
        const neighbors = adjacencyList.get(current) || [];
        for (const neighbor of neighbors) {
            // Skip if already in recursion stack (back edge)
            if (recursionStack.has(neighbor)) {
                continue;
            }
            
            // Recurse
            if (this.hasCycleDFS(neighbor, target, adjacencyList, visited, recursionStack)) {
                return true;
            }
        }
        
        // Backtrack
        recursionStack.delete(current);
        
        return false;
    }
    
    /**
     * Check if graph has any cycles (public API)
     */
    public hasAnyCycle(): boolean {
        if (!this.graph) return false;
        
        const adjacencyList = new Map<string, string[]>();
        
        // Build adjacency list from all connections
        for (const [, conn] of this.graph.connections) {
            if (!adjacencyList.has(conn.fromNodeId)) {
                adjacencyList.set(conn.fromNodeId, []);
            }
            adjacencyList.get(conn.fromNodeId)!.push(conn.toNodeId);
        }
        
        const visited = new Set<string>();
        const recursionStack = new Set<string>();
        
        // Check for cycles starting from each node
        for (const [nodeId] of this.graph.nodes) {
            if (!visited.has(nodeId)) {
                if (this.detectCycleFromNode(nodeId, adjacencyList, visited, recursionStack)) {
                    return true;
                }
            }
        }
        
        return false;
    }
    
    /**
     * DFS cycle detection for entire graph
     */
    private detectCycleFromNode(
        nodeId: string,
        adjacencyList: Map<string, string[]>,
        visited: Set<string>,
        recursionStack: Set<string>
    ): boolean {
        visited.add(nodeId);
        recursionStack.add(nodeId);
        
        const neighbors = adjacencyList.get(nodeId) || [];
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
                if (this.detectCycleFromNode(neighbor, adjacencyList, visited, recursionStack)) {
                    return true;
                }
            } else if (recursionStack.has(neighbor)) {
                // Back edge found - cycle detected
                return true;
            }
        }
        
        recursionStack.delete(nodeId);
        return false;
    }
    
    // ============================================================================
    // UTILITY METHODS
    // ============================================================================
    
    /**
     * Validate multiple connections in batch
     */
    public validateConnections(connections: ConnectionDefinition[]): ExtendedValidationResult[] {
        return connections.map(conn => this.validateConnection(conn));
    }
    
    /**
     * Get all valid connection targets for a source port
     * 
     * @param sourceNodeId - Source node ID
     * @param sourcePortId - Source output port ID
     * @returns Array of valid target node IDs
     */
    public getValidTargets(sourceNodeId: string, sourcePortId: string): string[] {
        if (!this.graph) return [];
        
        const sourceNode = this.graph.nodes.get(sourceNodeId);
        if (!sourceNode) return [];
        
        const outputPort = sourceNode.outputs.get(sourcePortId);
        if (!outputPort) return [];
        
        const validTargets: string[] = [];
        
        // Check each node as potential target
        for (const [targetNodeId, targetNode] of this.graph.nodes) {
            if (targetNodeId === sourceNodeId) continue; // Skip self
            
            // Check each input port
            for (const [inputPortId, inputPort] of targetNode.inputs) {
                const result = this.validateConnection({
                    fromNodeId: sourceNodeId,
                    fromPortId: sourcePortId,
                    toNodeId: targetNodeId,
                    toPortId: inputPortId,
                });
                
                if (result.valid) {
                    validTargets.push(targetNodeId);
                    break; // One valid port is enough
                }
            }
        }
        
        return validTargets;
    }
    
    /**
     * Cleanup (remove event listeners, reset state)
     */
    public cleanup(): void {
        // No event listeners to clean up currently
    }
}
