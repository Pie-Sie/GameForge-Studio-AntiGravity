/**
 * viewportUtils.ts - Viewport Transformationen für Logic Graph Canvas
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_VIEWPORT_UTILS__?: boolean;
    __TRIGGER_VIEWPORT_UTILS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_VIEWPORT_UTILS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Mouse Event / Wheel Zoom / Pan]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ transformScreenToCanvas()  │ → screen coords → canvas coords
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ transformCanvasToScreen()  │ → canvas coords → screen coords
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyZoomAroundPoint()  │ → oldZoom, newZoom, pivot → newPan
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ clampZoom()             │ → zoom → clamped (0.1-5.0)
 *   │ calculateZoomIncrement()│ → zoom, direction → newZoom
 *   │ calculatePanDelta()     │ → direction → {x, y}
 *   │ isPointVisible()        │ → canvasXY, viewport → boolean
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Screen ↔ Canvas Koordinaten-Transformation
 * - Zoom um Pivot-Punkt (Maus bleibt stationär)
 * - Pan via Arrow Keys / Drag
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('viewport-utils', () => {
    console.log('[viewportUtils] 🎯 TRIGGERED - Utility module loaded, provides coordinate transformation functions');
});

/**
 * 2D transformation (zoom + pan)
 */
export interface ViewportTransform {
    zoom: number;
    pan: { x: number; y: number };
}

/**
 * Transform screen coordinates to canvas coordinates
 * 
 * Used for:
 * - Converting mouse position to node placement position
 * - Hit testing (which node was clicked?)
 * 
 * @param screenX - Screen X coordinate (relative to viewport)
 * @param screenY - Screen Y coordinate (relative to viewport)
 * @param zoom - Current zoom level (1.0 = 100%)
 * @param pan - Current pan offset
 * @returns Canvas coordinates
 * 
 * @example
 * ```typescript
 * // User clicks at screen position (500, 300)
 * // Zoom: 1.5x, Pan: (100, 50)
 * const canvasPos = transformScreenToCanvas(500, 300, 1.5, { x: 100, y: 50 });
 * // Returns: { x: 266.67, y: 166.67 }
 * ```
 */
export function transformScreenToCanvas(
    screenX: number,
    screenY: number,
    zoom: number,
    pan: { x: number; y: number }
): { x: number; y: number } {
    return {
        x: (screenX - pan.x) / zoom,
        y: (screenY - pan.y) / zoom
    };
}

/**
 * Transform canvas coordinates to screen coordinates
 * 
 * Used for:
 * - Rendering nodes at correct screen position
 * - Drawing connections between nodes
 * 
 * @param canvasX - Canvas X coordinate
 * @param canvasY - Canvas Y coordinate
 * @param zoom - Current zoom level (1.0 = 100%)
 * @param pan - Current pan offset
 * @returns Screen coordinates
 * 
 * @example
 * ```typescript
 * // Node at canvas position (100, 200)
 * // Zoom: 1.5x, Pan: (50, 50)
 * const screenPos = transformCanvasToScreen(100, 200, 1.5, { x: 50, y: 50 });
 * // Returns: { x: 200, y: 350 }
 * ```
 */
export function transformCanvasToScreen(
    canvasX: number,
    canvasY: number,
    zoom: number,
    pan: { x: number; y: number }
): { x: number; y: number } {
    return {
        x: canvasX * zoom + pan.x,
        y: canvasY * zoom + pan.y
    };
}

/**
 * Apply zoom around a specific pivot point
 * 
 * When zooming, the point under the mouse cursor should remain stationary.
 * This requires adjusting both zoom and pan simultaneously.
 * 
 * @param oldZoom - Current zoom level
 * @param newZoom - Target zoom level
 * @param pivotX - Screen X coordinate of zoom center (usually mouse position)
 * @param pivotY - Screen Y coordinate of zoom center
 * @param currentPan - Current pan offset
 * @returns New pan offset that keeps pivot point stationary
 * 
 * @example
 * ```typescript
 * // User scrolls wheel at screen position (400, 300)
 * // Current: zoom=1.0, pan=(0, 0)
 * // Target: zoom=1.5
 * const newPan = applyZoomAroundPoint(1.0, 1.5, 400, 300, { x: 0, y: 0 });
 * // Returns: { x: -200, y: -150 } (keeps point (400,300) stationary)
 * ```
 */
export function applyZoomAroundPoint(
    oldZoom: number,
    newZoom: number,
    pivotX: number,
    pivotY: number,
    currentPan: { x: number; y: number }
): { x: number; y: number } {
    // Convert pivot to canvas coordinates
    const canvasX = (pivotX - currentPan.x) / oldZoom;
    const canvasY = (pivotY - currentPan.y) / oldZoom;
    
    // Calculate new pan to keep pivot at same screen position
    return {
        x: pivotX - canvasX * newZoom,
        y: pivotY - canvasY * newZoom
    };
}

/**
 * Clamp zoom level to valid range
 * 
 * Prevents zooming out too far (nodes become invisible) or
 * zooming in too far (canvas becomes unusable).
 * 
 * @param zoom - Desired zoom level
 * @param min - Minimum zoom (default 0.1 = 10%)
 * @param max - Maximum zoom (default 5.0 = 500%)
 * @returns Clamped zoom level
 * 
 * @example
 * ```typescript
 * const safe = clampZoom(0.05); // Returns: 0.1 (minimum)
 * const safe2 = clampZoom(10); // Returns: 5.0 (maximum)
 * ```
 */
export function clampZoom(
    zoom: number,
    min: number = 0.1,
    max: number = 5.0
): number {
    return Math.min(Math.max(zoom, min), max);
}

/**
 * Calculate zoom increment for smooth zooming
 * 
 * @param currentZoom - Current zoom level
 * @param direction - Zoom direction (1 = in, -1 = out)
 * @param step - Zoom step factor (default 1.2 = 20% change)
 * @returns New zoom level (clamped)
 * 
 * @example
 * ```typescript
 * const zoomIn = calculateZoomIncrement(1.0, 1); // Returns: 1.2
 * const zoomOut = calculateZoomIncrement(1.0, -1); // Returns: 0.833
 * ```
 */
export function calculateZoomIncrement(
    currentZoom: number,
    direction: 1 | -1,
    step: number = 1.2
): number {
    const newZoom = direction > 0 
        ? currentZoom * step 
        : currentZoom / step;
    
    return clampZoom(newZoom);
}

/**
 * Calculate pan delta for arrow key navigation
 * 
 * @param direction - Direction ('up' | 'down' | 'left' | 'right')
 * @param step - Pan step in pixels (default 50)
 * @returns Pan delta
 * 
 * @example
 * ```typescript
 * const delta = calculatePanDelta('up', 50);
 * // Returns: { x: 0, y: 50 }
 * const newPan = { x: pan.x + delta.x, y: pan.y + delta.y };
 * ```
 */
export function calculatePanDelta(
    direction: 'up' | 'down' | 'left' | 'right',
    step: number = 50
): { x: number; y: number } {
    switch (direction) {
        case 'up': return { x: 0, y: step };
        case 'down': return { x: 0, y: -step };
        case 'left': return { x: step, y: 0 };
        case 'right': return { x: -step, y: 0 };
    }
}

/**
 * Check if a canvas point is visible in the viewport
 * 
 * @param canvasX - Canvas X coordinate
 * @param canvasY - Canvas Y coordinate
 * @param viewport - Viewport dimensions
 * @param transform - Current zoom/pan
 * @returns true if point is visible
 * 
 * @example
 * ```typescript
 * const visible = isPointVisible(1000, 500, 
 *     { width: 1920, height: 1080 },
 *     { zoom: 1.0, pan: { x: 0, y: 0 } }
 * );
 * ```
 */
export function isPointVisible(
    canvasX: number,
    canvasY: number,
    viewport: { width: number; height: number },
    transform: ViewportTransform
): boolean {
    const screen = transformCanvasToScreen(
        canvasX, 
        canvasY, 
        transform.zoom, 
        transform.pan
    );
    
    return (
        screen.x >= 0 &&
        screen.x <= viewport.width &&
        screen.y >= 0 &&
        screen.y <= viewport.height
    );
}
