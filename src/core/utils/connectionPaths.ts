/**
 * connectionPaths.ts - SVG Path Calculation Utilities für Logic Graph Connections
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_CONNECTION_PATHS__?: boolean;
    __TRIGGER_CONNECTION_PATHS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_CONNECTION_PATHS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [LogicGraphConnections / TempConnectionLine]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateBezierPath()   │ → Point, Point → SVG Bezier Curve String
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateStraightPath() │ → Point, Point → SVG Line String
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateManhattanPath()│ → Point, Point → SVG Manhattan Path String
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getPathMidpoint()       │ → Point, Point → Midpoint (for labels)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getDistance() / Angle() │ → Point, Point → Euclidean dist / Radians
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Pure functions (no side effects)
 * - Supports Bezier, Straight, Manhattan path styles
 * - Geometry helpers (distance, angle, midpoint)
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('connection-paths', () => {
    console.log('[connectionPaths] 🎯 TRIGGERED - Utility module loaded, provides path calculation functions');
});

/**
 * 2D Point in canvas coordinates
 */
export interface Point {
    x: number;
    y: number;
}

/**
 * Calculate Bezier curve path (smooth S-curve)
 * 
 * Creates a horizontal S-curve connecting two points.
 * Control point offset is proportional to horizontal distance.
 * 
 * @param from - Source point
 * @param to - Target point
 * @param controlOffsetFactor - Control point distance factor (default 0.5)
 * @returns SVG path string
 * 
 * @example
 * ```typescript
 * const path = calculateBezierPath(
 *     { x: 100, y: 50 },
 *     { x: 300, y: 150 }
 * );
 * // Returns: "M 100 50 C 200 50, 200 150, 300 150"
 * ```
 */
export function calculateBezierPath(
    from: Point,
    to: Point,
    controlOffsetFactor: number = 0.5
): string {
    const dx = to.x - from.x;
    const controlOffset = Math.abs(dx) * controlOffsetFactor;
    
    // Horizontal control points (S-curve)
    const controlX1 = from.x + (dx > 0 ? controlOffset : -controlOffset);
    const controlY1 = from.y;
    const controlX2 = to.x + (dx > 0 ? -controlOffset : controlOffset);
    const controlY2 = to.y;
    
    return `M ${from.x} ${from.y} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${to.x} ${to.y}`;
}

/**
 * Calculate straight line path
 * 
 * Simple direct line between two points.
 * 
 * @param from - Source point
 * @param to - Target point
 * @returns SVG path string
 * 
 * @example
 * ```typescript
 * const path = calculateStraightPath(
 *     { x: 100, y: 50 },
 *     { x: 300, y: 150 }
 * );
 * // Returns: "M 100 50 L 300 150"
 * ```
 */
export function calculateStraightPath(from: Point, to: Point): string {
    return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
}

/**
 * Calculate Manhattan path (right-angle)
 * 
 * Creates a path with only horizontal and vertical segments.
 * Useful for circuit-diagram style connections.
 * 
 * @param from - Source point
 * @param to - Target point
 * @returns SVG path string
 * 
 * @example
 * ```typescript
 * const path = calculateManhattanPath(
 *     { x: 100, y: 50 },
 *     { x: 300, y: 150 }
 * );
 * // Returns: "M 100 50 L 200 50 L 200 150 L 300 150"
 * ```
 */
export function calculateManhattanPath(from: Point, to: Point): string {
    const midX = (from.x + to.x) / 2;
    
    return `M ${from.x} ${from.y} L ${midX} ${from.y} L ${midX} ${to.y} L ${to.x} ${to.y}`;
}

/**
 * Get midpoint of a path
 * 
 * Calculates the center point between two coordinates.
 * Useful for label placement on connections.
 * 
 * @param from - Source point
 * @param to - Target point
 * @returns Midpoint coordinates
 * 
 * @example
 * ```typescript
 * const mid = getPathMidpoint(
 *     { x: 100, y: 50 },
 *     { x: 300, y: 150 }
 * );
 * // Returns: { x: 200, y: 100 }
 * ```
 */
export function getPathMidpoint(from: Point, to: Point): Point {
    return {
        x: (from.x + to.x) / 2,
        y: (from.y + to.y) / 2
    };
}

/**
 * Calculate distance between two points
 * 
 * @param from - First point
 * @param to - Second point
 * @returns Euclidean distance in pixels
 * 
 * @example
 * ```typescript
 * const dist = getDistance(
 *     { x: 0, y: 0 },
 *     { x: 3, y: 4 }
 * );
 * // Returns: 5
 * ```
 */
export function getDistance(from: Point, to: Point): number {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculate angle between two points
 * 
 * @param from - Source point
 * @param to - Target point
 * @returns Angle in radians
 * 
 * @example
 * ```typescript
 * const angle = getAngle(
 *     { x: 0, y: 0 },
 *     { x: 1, y: 1 }
 * );
 * // Returns: Math.PI / 4 (45 degrees)
 * ```
 */
export function getAngle(from: Point, to: Point): number {
    return Math.atan2(to.y - from.y, to.x - from.x);
}
