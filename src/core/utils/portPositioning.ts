/**
 * portPositioning.ts - Port Position Berechnung für Logic Graph
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_PORT_POSITIONING__?: boolean;
    __TRIGGER_PORT_POSITIONING__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_PORT_POSITIONING__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Connection Drag / Port Hover / Click]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculatePortPosition() │ → node, portId, type → {x, y} absolut
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getPortAtPosition()     │ → x, y, nodes → {nodeId, portId, type, dataType}
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getPortColor()          │ → dataType → hex color
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ isValidPortConnection() │ → from/to → boolean (Validierung)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Zentrale PORT_CONSTANTS (synchron mit Node.tsx)
 * - Hit-Detection für Port-Hover/Click
 * - Connection-Validierung (Output→Input, keine Self-Loops)
 */

import { NodeBase } from '../graph/NodeBase';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('port-positioning', () => {
    console.log('[portPositioning] 🎯 TRIGGERED - Constants:', PORT_CONSTANTS);
});

/**
 * Port positioning constants (MUST MATCH Node.tsx)
 */
export const PORT_CONSTANTS = {
    PORT_RADIUS: 8,
    PORT_MARGIN_Y: 20,
    HEADER_HEIGHT: 30,
    NODE_WIDTH: 200,
} as const;

/**
 * Port position data
 */
export interface PortPosition {
    x: number;
    y: number;
}

/**
 * Port type identifier
 */
export type PortType = 'input' | 'output';

/**
 * Calculate absolute position of a port on a node
 * 
 * @param node - The node containing the port
 * @param portId - The port ID to find
 * @param portType - Whether this is an input or output port
 * @returns Port position in canvas coordinates, or null if port not found
 * 
 * @example
 * ```typescript
 * const node = graph.nodes.get('node-123');
 * const portPos = calculatePortPosition(node, 'port-1', 'output');
 * console.log(`Port at (${portPos.x}, ${portPos.y})`);
 * ```
 */
export function calculatePortPosition(
    node: NodeBase,
    portId: string,
    portType: PortType
): PortPosition | null {
    const { PORT_RADIUS, PORT_MARGIN_Y, HEADER_HEIGHT, NODE_WIDTH } = PORT_CONSTANTS;

    // Find port index in respective array
    let portIndex: number;
    
    if (portType === 'output') {
        const outputsArray = Array.from(node.outputs.values()) as Array<{ 
            id: string; 
            name: string; 
            dataType: string 
        }>;
        portIndex = outputsArray.findIndex(p => p.id === portId);
        
        if (portIndex === -1) return null;
        
        return {
            x: node.x + NODE_WIDTH,
            y: node.y + HEADER_HEIGHT + PORT_MARGIN_Y + portIndex * (PORT_RADIUS * 2 + PORT_MARGIN_Y)
        };
    } else {
        const inputsArray = Array.from(node.inputs.values()) as Array<{ 
            id: string; 
            name: string; 
            dataType: string 
        }>;
        portIndex = inputsArray.findIndex(p => p.id === portId);
        
        if (portIndex === -1) return null;
        
        return {
            x: node.x,
            y: node.y + HEADER_HEIGHT + PORT_MARGIN_Y + portIndex * (PORT_RADIUS * 2 + PORT_MARGIN_Y)
        };
    }
}

/**
 * Get port color based on data type
 * 
 * Used for visual differentiation of port types.
 * 
 * @param dataType - The port's data type
 * @returns Hex color code
 * 
 * @example
 * ```typescript
 * const color = getPortColor('number'); // Returns '#3b82f6' (blue)
 * ```
 */
export function getPortColor(dataType: string): string {
    const colorMap: Record<string, string> = {
        'number': '#3b82f6',    // Blue
        'string': '#10b981',    // Green
        'boolean': '#f59e0b',   // Orange
        'object': '#8b5cf6',    // Purple
        'any': '#6b7280',       // Gray
        'trigger': '#ef4444',   // Red
    };
    
    return colorMap[dataType] || '#6b7280'; // Default gray
}

/**
 * Find port at given canvas coordinates
 * 
 * Used for hover detection and connection drag targets.
 * 
 * @param x - Canvas X coordinate
 * @param y - Canvas Y coordinate
 * @param nodes - Array of nodes to check
 * @param tolerance - Distance tolerance in pixels (default 10)
 * @returns Port information if found, null otherwise
 * 
 * @example
 * ```typescript
 * const port = getPortAtPosition(150, 200, graph.nodes, 10);
 * if (port) {
 *     console.log(`Found ${port.type} port ${port.id} on node ${port.nodeId}`);
 * }
 * ```
 */
export function getPortAtPosition(
    x: number,
    y: number,
    nodes: NodeBase[],
    tolerance: number = 10
): { 
    nodeId: string; 
    portId: string; 
    portType: PortType;
    dataType: string;
} | null {
    for (const node of nodes) {
        // Check input ports
        const inputsArray = Array.from(node.inputs.values()) as Array<{ 
            id: string; 
            name: string; 
            dataType: string 
        }>;
        
        for (const port of inputsArray) {
            const pos = calculatePortPosition(node, port.id, 'input');
            if (!pos) continue;
            
            const distance = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
            if (distance <= tolerance) {
                return {
                    nodeId: node.id,
                    portId: port.id,
                    portType: 'input',
                    dataType: port.dataType
                };
            }
        }
        
        // Check output ports
        const outputsArray = Array.from(node.outputs.values()) as Array<{ 
            id: string; 
            name: string; 
            dataType: string 
        }>;
        
        for (const port of outputsArray) {
            const pos = calculatePortPosition(node, port.id, 'output');
            if (!pos) continue;
            
            const distance = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
            if (distance <= tolerance) {
                return {
                    nodeId: node.id,
                    portId: port.id,
                    portType: 'output',
                    dataType: port.dataType
                };
            }
        }
    }
    
    return null;
}

/**
 * Validate if a connection between two ports is allowed
 * 
 * Rules:
 * - Output → Input only
 * - No self-connections
 * - Compatible data types (or 'any')
 * 
 * @param fromNodeId - Source node ID
 * @param fromPortType - Source port type
 * @param fromDataType - Source port data type
 * @param toNodeId - Target node ID
 * @param toPortType - Target port type
 * @param toDataType - Target port data type
 * @returns true if connection is valid
 * 
 * @example
 * ```typescript
 * const isValid = isValidPortConnection(
 *     'node-1', 'output', 'number',
 *     'node-2', 'input', 'number'
 * ); // Returns true
 * 
 * const isInvalid = isValidPortConnection(
 *     'node-1', 'input', 'number',
 *     'node-2', 'output', 'number'
 * ); // Returns false (input → output not allowed)
 * ```
 */
export function isValidPortConnection(
    fromNodeId: string,
    fromPortType: PortType,
    fromDataType: string,
    toNodeId: string,
    toPortType: PortType,
    toDataType: string
): boolean {
    // Rule 1: Output → Input only
    if (fromPortType !== 'output' || toPortType !== 'input') {
        return false;
    }
    
    // Rule 2: No self-connections
    if (fromNodeId === toNodeId) {
        return false;
    }
    
    // Rule 3: Type compatibility
    // - Exact match OR
    // - Either port is 'any' type (wildcard)
    return fromDataType === toDataType || 
           fromDataType === 'any' || 
           toDataType === 'any';
}
