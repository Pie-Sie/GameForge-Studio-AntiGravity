/**
 * nodeGeometry.ts - Node Dimension und Bounds Berechnung
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_NODE_GEOMETRY__?: boolean;
    __TRIGGER_NODE_GEOMETRY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_GEOMETRY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Group Creation / Selection / Hit-Test]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getNodeDimensions()     │ → NodeBase → {width, height} basierend auf Ports
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌──────────────────────────────┐
 *   │ getNodeDimensionsByCounts()  │ → inputsCount, outputsCount → {width, height}
 *   └──────────┬───────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateGroupBounds()  │ → NodeBase[] → {x, y, width, height} mit Padding
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getNodeBounds()         │ → NodeBase → {x, y, width, height}
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Exakte Node-Dimensionen basierend auf Port-Anzahl
 * - Konstanten synchron mit Node.tsx (200px width, 30px header)
 * - Group Bounds Berechnung mit konfigurierbarem Padding
 */

import { NodeBase } from '../graph/NodeBase';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('node-geometry', () => {
    console.log('[nodeGeometry] 🎯 TRIGGERED - Utility module loaded, provides node dimension calculations');
});

/**
 * Get Node Visual Dimensions
 * 
 * PROBLEM: Nodes have different sizes based on:
 * - Number of input/output ports
 * - Node type (Event, Action, Data)
 * - Custom rendering
 * 
 * SOLUTION: Calculate approximate dimensions based on Node structure
 * 
 * @param node - Node to measure
 * @returns {width, height} - Approximate dimensions in pixels
 */
export function getNodeDimensions(node: NodeBase): { width: number; height: number } {
    // Base dimensions (Node header + body)
    const BASE_WIDTH = 200; // CRITICAL FIX: Actual node width from Node.tsx (was 180, causing right padding bug)
    const HEADER_HEIGHT = 30; // CRITICAL FIX: Must match Node.tsx HEADER_HEIGHT (was 60)
    
    // Port dimensions (must match Node.tsx: PORT_RADIUS*2 + PORT_MARGIN_Y = 16 + 20 = 36)
    const PORT_RADIUS = 8;
    const PORT_MARGIN_Y = 20;
    const PORT_HEIGHT = (PORT_RADIUS * 2) + PORT_MARGIN_Y; // 36px per port (was 24)
    const inputCount = node.inputs.size;
    const outputCount = node.outputs.size;
    const maxPorts = Math.max(inputCount, outputCount);
    
    // Calculate height based on ports (MATCHES Node.tsx formula exactly)
    const portsHeight = maxPorts * PORT_HEIGHT;
    
    // Total height (header + ports, NO extra padding - already in PORT_MARGIN_Y)
    const totalHeight = HEADER_HEIGHT + portsHeight; // CRITICAL FIX: Removed duplicate +20 padding
    
    // Width is mostly consistent (some nodes might be wider)
    // TODO: Add node-type specific width overrides if needed
    const totalWidth = BASE_WIDTH;
    
    return {
        width: totalWidth,
        height: totalHeight
    };
}

/**
 * Lightweight Dimensions-Helper ohne NodeBase-Abhängigkeit
 * Verwendung: Wenn nur die Anzahl der Ports vorliegt (z.B. aus LocalStorage)
 */
export function getNodeDimensionsByCounts(inputsCount: number, outputsCount: number): { width: number; height: number } {
    const BASE_WIDTH = 200;
    const HEADER_HEIGHT = 30;
    const PORT_RADIUS = 8;
    const PORT_MARGIN_Y = 20;
    const PORT_HEIGHT = (PORT_RADIUS * 2) + PORT_MARGIN_Y; // 36
    const maxPorts = Math.max(inputsCount || 0, outputsCount || 0);
    return {
        width: BASE_WIDTH,
        height: HEADER_HEIGHT + (maxPorts * PORT_HEIGHT)
    };
}

/**
 * Calculate Group Bounds from Nodes
 * 
 * Calculates the bounding box that encompasses all given nodes
 * with padding.
 * 
 * @param nodes - Array of nodes to bound
 * @param padding - Padding around nodes (default 20px)
 * @returns {x, y, width, height} - Group bounds
 */
export function calculateGroupBounds(
    nodes: NodeBase[], 
    padding: number = 30 // Standard padding for group bounds
): { x: number; y: number; width: number; height: number } {
    if (nodes.length === 0) {
        return { x: 0, y: 0, width: 100, height: 100 };
    }
    
    // Calculate min/max considering actual node dimensions
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    
    nodes.forEach(node => {
        const dims = getNodeDimensions(node);
        
        minX = Math.min(minX, node.x);
        minY = Math.min(minY, node.y);
        maxX = Math.max(maxX, node.x + dims.width);
        maxY = Math.max(maxY, node.y + dims.height);
    });
    
    return {
        x: minX - padding,
        y: minY - padding,
        width: (maxX - minX) + (padding * 2),
        height: (maxY - minY) + (padding * 2)
    };
}

/**
 * Get Node Bounds (Position + Dimensions)
 * 
 * Returns the bounding box of a single node including its position.
 * Used for selection, collision detection, and group calculations.
 * 
 * @param node - Node to get bounds for
 * @returns {x, y, width, height} - Node bounds
 */
export function getNodeBounds(node: NodeBase): { x: number; y: number; width: number; height: number } {
    const PORT_RADIUS = 8;
    const PORT_MARGIN_Y = 20;
    const HEADER_HEIGHT = 30;
    const nodeWidth = 200;
    
    // CRITICAL FIX: Safe access to inputs/outputs (might be undefined)
    const inputsCount = node.inputs?.size || 0;
    const outputsCount = node.outputs?.size || 0;
    const rows = Math.max(inputsCount, outputsCount);
    const nodeHeight = HEADER_HEIGHT + rows * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
    
    return { 
        x: node.x || 0, 
        y: node.y || 0, 
        width: nodeWidth, 
        height: nodeHeight 
    };
}
