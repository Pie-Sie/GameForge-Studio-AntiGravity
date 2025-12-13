/**
 * selectionUtils.ts - Selection und Bounds Utilities für Logic Graph Canvas
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_SELECTION_UTILS__?: boolean;
    __TRIGGER_SELECTION_UTILS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SELECTION_UTILS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Marquee Selection / Multi-Select]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ normalizeSelectionRect()    │ → start/end → normalisierte Bounds
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ isNodeInSelection()     │ → node, selection → boolean
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getSelectionBounds()    │ → NodeBase[] → Bounds (min/max)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ boundsIntersect()       │ → Bounds, Bounds → boolean
 *   │ isPointInSelection()    │ → x, y, Bounds → boolean
 *   │ expandBounds()          │ → Bounds, padding → Bounds
 *   │ getBoundsCenter()       │ → Bounds → {x, y}
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Marquee Selection (Drag-Rechteck normalisiert)
 * - Intersection Tests für Node-Selektion
 * - Bounds Expansion für Padding
 */

import { NodeBase } from '../graph/NodeBase';
import { getNodeDimensions } from './nodeGeometry';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('selection-utils', () => {
    console.log('[selectionUtils] 🎯 TRIGGERED - Utility module loaded, provides selection/bounds functions');
});

/**
 * Bounding box rectangle
 */
export interface Bounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Get bounding box that encompasses multiple nodes
 * 
 * Calculates the smallest rectangle that contains all given nodes.
 * Useful for group selection and multi-node operations.
 * 
 * @param nodes - Array of nodes to bound
 * @returns Bounding box, or null if nodes array is empty
 * 
 * @example
 * ```typescript
 * const selectedNodes = [node1, node2, node3];
 * const bounds = getSelectionBounds(selectedNodes);
 * if (bounds) {
 *     console.log(`Selection spans ${bounds.width}x${bounds.height} pixels`);
 * }
 * ```
 */
export function getSelectionBounds(nodes: NodeBase[]): Bounds | null {
    if (nodes.length === 0) return null;
    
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
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
    };
}

/**
 * Check if a point is inside a bounding box
 * 
 * @param x - Point X coordinate
 * @param y - Point Y coordinate
 * @param bounds - Bounding box to test
 * @returns true if point is inside bounds
 * 
 * @example
 * ```typescript
 * const isInside = isPointInSelection(150, 75, {
 *     x: 100,
 *     y: 50,
 *     width: 200,
 *     height: 100
 * });
 * // Returns: true
 * ```
 */
export function isPointInSelection(
    x: number,
    y: number,
    bounds: Bounds
): boolean {
    return (
        x >= bounds.x &&
        x <= bounds.x + bounds.width &&
        y >= bounds.y &&
        y <= bounds.y + bounds.height
    );
}

/**
 * Expand bounding box by adding padding
 * 
 * @param bounds - Original bounding box
 * @param padding - Padding to add on all sides (in pixels)
 * @returns Expanded bounding box
 * 
 * @example
 * ```typescript
 * const original = { x: 100, y: 50, width: 200, height: 100 };
 * const expanded = expandBounds(original, 20);
 * // Returns: { x: 80, y: 30, width: 240, height: 140 }
 * ```
 */
export function expandBounds(bounds: Bounds, padding: number): Bounds {
    return {
        x: bounds.x - padding,
        y: bounds.y - padding,
        width: bounds.width + padding * 2,
        height: bounds.height + padding * 2
    };
}

/**
 * Check if two bounding boxes intersect
 * 
 * @param b1 - First bounding box
 * @param b2 - Second bounding box
 * @returns true if boxes overlap
 * 
 * @example
 * ```typescript
 * const box1 = { x: 0, y: 0, width: 100, height: 100 };
 * const box2 = { x: 50, y: 50, width: 100, height: 100 };
 * const overlaps = boundsIntersect(box1, box2);
 * // Returns: true
 * ```
 */
export function boundsIntersect(b1: Bounds, b2: Bounds): boolean {
    return !(
        b1.x + b1.width < b2.x ||
        b1.x > b2.x + b2.width ||
        b1.y + b1.height < b2.y ||
        b1.y > b2.y + b2.height
    );
}

/**
 * Check if a node is inside a selection rectangle
 * 
 * @param node - Node to test
 * @param selection - Selection rectangle bounds
 * @returns true if node is fully or partially inside selection
 * 
 * @example
 * ```typescript
 * const selectionRect = { x: 0, y: 0, width: 200, height: 200 };
 * const isSelected = isNodeInSelection(node, selectionRect);
 * ```
 */
export function isNodeInSelection(node: NodeBase, selection: Bounds): boolean {
    const dims = getNodeDimensions(node);
    const nodeBounds: Bounds = {
        x: node.x,
        y: node.y,
        width: dims.width,
        height: dims.height
    };
    
    return boundsIntersect(nodeBounds, selection);
}

/**
 * Calculate normalized selection rectangle from drag start/end
 * 
 * Ensures x/y are always top-left corner (handles dragging in any direction).
 * 
 * @param startX - Drag start X
 * @param startY - Drag start Y
 * @param endX - Drag end X
 * @param endY - Drag end Y
 * @returns Normalized bounding box
 * 
 * @example
 * ```typescript
 * // User drags from bottom-right to top-left
 * const rect = normalizeSelectionRect(200, 200, 100, 100);
 * // Returns: { x: 100, y: 100, width: 100, height: 100 }
 * ```
 */
export function normalizeSelectionRect(
    startX: number,
    startY: number,
    endX: number,
    endY: number
): Bounds {
    const x = Math.min(startX, endX);
    const y = Math.min(startY, endY);
    const width = Math.abs(endX - startX);
    const height = Math.abs(endY - startY);
    
    return { x, y, width, height };
}

/**
 * Get center point of a bounding box
 * 
 * @param bounds - Bounding box
 * @returns Center point coordinates
 * 
 * @example
 * ```typescript
 * const center = getBoundsCenter({ x: 100, y: 50, width: 200, height: 100 });
 * // Returns: { x: 200, y: 100 }
 * ```
 */
export function getBoundsCenter(bounds: Bounds): { x: number; y: number } {
    return {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2
    };
}
