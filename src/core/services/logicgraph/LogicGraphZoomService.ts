/**
 * LogicGraphZoomService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_ZOOM__?: boolean;
    __TRIGGER_LG_ZOOM__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_ZOOM__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Scroll / Pan / Toolbar Action]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ zoomIn() / zoomOut()    │ → Adjusts viewBox scale
 *   └──────────┬──────────────┘        → Respects min/max constraints
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ zoomToPoint(x, y, dir)  │ → Mouse wheel zoom
 *   └──────────┬──────────────┘        → Zooms toward/away from point
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ fitToScreen()           │ → Centers all nodes in view
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus publish        │ → 'canvas:viewbox-changed'
 *   └─────────────────────────┘        → { viewBox }
 * 
 * Key Features:
 * - ViewBox manipulation for zoom/pan
 * - Zoom constraints (min 0.1, max 10.0)
 * - Mouse wheel zoom to point
 * - Fit to screen
 */

import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * ViewBox represents the visible area of the SVG canvas
 * x, y: top-left corner of visible area
 * width, height: dimensions of visible area
 */
export interface ViewBox {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * ZoomConfig defines zoom constraints and behavior
 */
export interface ZoomConfig {
    minZoom: number;      // Minimum zoom level (0.1 = 10%)
    maxZoom: number;      // Maximum zoom level (10.0 = 1000%)
    zoomStep: number;     // Zoom increment per action (0.1 = 10%)
    wheelZoomFactor: number; // Mouse wheel zoom sensitivity (0.1 = 10% per scroll)
}

/**
 * PanState tracks active pan operation
 */
interface PanState {
    active: boolean;
    startX: number;
    startY: number;
    startViewBoxX: number;
    startViewBoxY: number;
}

/**
 * BoundingBox for fit-to-screen calculations
 */
export interface BoundingBox {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}

/**
 * LogicGraphZoomService
 * 
 * Singleton service managing zoom and pan operations for Logic Graph.
 * 
 * @example
 * ```typescript
 * const zoomService = LogicGraphZoomService.getInstance();
 * zoomService.initialize(1920, 1080);
 * zoomService.zoomIn(); // Zoom in by zoomStep
 * zoomService.zoomOut(); // Zoom out by zoomStep
 * zoomService.zoomToPoint(960, 540, 0.1); // Zoom to center by 10%
 * zoomService.fitToScreen(boundingBox); // Fit all nodes in view
 * ```
 */
export class LogicGraphZoomService {
    private static instance: LogicGraphZoomService | null = null;
    
    private eventBus: EventBus;
    
    // ViewBox state (visible area of canvas)
    private viewBox: ViewBox;
    
    // Canvas dimensions (container size)
    private canvasWidth: number = 1920;
    private canvasHeight: number = 1080;
    
    // Zoom configuration
    private config: ZoomConfig;
    
    // Pan state
    private panState: PanState;
    
    private constructor() {
        this.eventBus = EventBus.getInstance();
        
        // Initialize default viewBox (full canvas visible)
        this.viewBox = {
            x: 0,
            y: 0,
            width: this.canvasWidth,
            height: this.canvasHeight,
        };
        
        // Default zoom config
        this.config = {
            minZoom: 0.1,    // 10%
            maxZoom: 5.0,    // 500%
            zoomStep: 0.2,   // 20% per zoom action
            wheelZoomFactor: 0.1, // 10% per scroll
        };
        
        // Initialize pan state
        this.panState = {
            active: false,
            startX: 0,
            startY: 0,
            startViewBoxX: 0,
            startViewBoxY: 0,
        };

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-zoom-service', () => {
            console.log('[LGZoom] 🎯 TRIGGERED - State:', {
                viewBox: this.viewBox,
                zoomLevel: this.getZoomLevel(),
                isPanning: this.panState.active,
                config: this.config
            });
        });
    }
    
    /**
     * Get singleton instance
     */
    public static getInstance(): LogicGraphZoomService {
        if (!LogicGraphZoomService.instance) {
            LogicGraphZoomService.instance = new LogicGraphZoomService();
        }
        return LogicGraphZoomService.instance;
    }
    
    /**
     * Reset singleton instance (for testing)
     */
    public static resetInstance(): void {
        LogicGraphZoomService.instance = null;
    }
    
    // ============================================================================
    // INITIALIZATION & CONFIGURATION
    // ============================================================================
    
    /**
     * Initialize canvas dimensions
     * Call this when SVG container size changes
     */
    public initialize(width: number, height: number): void {
        this.canvasWidth = width;
        this.canvasHeight = height;
        
        // Reset viewBox to show full canvas
        this.viewBox = {
            x: 0,
            y: 0,
            width: width,
            height: height,
        };
        
        this.emitViewBoxChange();
    }
    
    /**
     * Set zoom configuration
     */
    public setConfig(config: Partial<ZoomConfig>): void {
        this.config = { ...this.config, ...config };
    }
    
    /**
     * Get current zoom configuration
     */
    public getConfig(): ZoomConfig {
        return { ...this.config };
    }
    
    // ============================================================================
    // ZOOM OPERATIONS
    // ============================================================================
    
    /**
     * Get current zoom level (1.0 = 100%)
     * Calculated as: canvasWidth / viewBox.width
     */
    public getZoomLevel(): number {
        return this.canvasWidth / this.viewBox.width;
    }
    
    /**
     * Zoom in by zoomStep
     */
    public zoomIn(): void {
        this.zoomToPoint(
            this.viewBox.x + this.viewBox.width / 2,
            this.viewBox.y + this.viewBox.height / 2,
            this.config.zoomStep
        );
    }
    
    /**
     * Zoom out by zoomStep
     */
    public zoomOut(): void {
        this.zoomToPoint(
            this.viewBox.x + this.viewBox.width / 2,
            this.viewBox.y + this.viewBox.height / 2,
            -this.config.zoomStep
        );
    }
    
    /**
     * Zoom to specific point (e.g., mouse position)
     * 
     * @param focusX - X coordinate to zoom towards (in canvas space)
     * @param focusY - Y coordinate to zoom towards (in canvas space)
     * @param zoomDelta - Zoom amount (positive = zoom in, negative = zoom out)
     */
    public zoomToPoint(focusX: number, focusY: number, zoomDelta: number): void {
        const currentZoom = this.getZoomLevel();
        const newZoom = this.constrainZoom(currentZoom + zoomDelta);
        
        // If zoom didn't change (hit constraint), no-op
        if (Math.abs(newZoom - currentZoom) < 0.001) {
            return;
        }
        
        // Calculate new viewBox dimensions
        const newWidth = this.canvasWidth / newZoom;
        const newHeight = this.canvasHeight / newZoom;
        
        // Calculate focus point relative to viewBox (0-1 range)
        const focusRatioX = (focusX - this.viewBox.x) / this.viewBox.width;
        const focusRatioY = (focusY - this.viewBox.y) / this.viewBox.height;
        
        // Calculate new viewBox position (keep focus point stable)
        const newX = focusX - newWidth * focusRatioX;
        const newY = focusY - newHeight * focusRatioY;
        
        this.viewBox = {
            x: newX,
            y: newY,
            width: newWidth,
            height: newHeight,
        };
        
        this.emitViewBoxChange();
    }
    
    /**
     * Set zoom to specific level
     * 
     * @param zoomLevel - Target zoom (1.0 = 100%)
     * @param centerX - Optional center point X (defaults to current view center)
     * @param centerY - Optional center point Y (defaults to current view center)
     */
    public setZoom(zoomLevel: number, centerX?: number, centerY?: number): void {
        const constrainedZoom = this.constrainZoom(zoomLevel);
        
        const cx = centerX ?? this.viewBox.x + this.viewBox.width / 2;
        const cy = centerY ?? this.viewBox.y + this.viewBox.height / 2;
        
        const newWidth = this.canvasWidth / constrainedZoom;
        const newHeight = this.canvasHeight / constrainedZoom;
        
        this.viewBox = {
            x: cx - newWidth / 2,
            y: cy - newHeight / 2,
            width: newWidth,
            height: newHeight,
        };
        
        this.emitViewBoxChange();
    }
    
    /**
     * Fit all nodes in view (with optional padding)
     * 
     * @param boundingBox - Bounding box of all nodes
     * @param padding - Padding around content (default: 50px)
     */
    public fitToScreen(boundingBox: BoundingBox, padding: number = 50): void {
        const contentWidth = boundingBox.maxX - boundingBox.minX;
        const contentHeight = boundingBox.maxY - boundingBox.minY;
        
        // Add padding
        const paddedWidth = contentWidth + padding * 2;
        const paddedHeight = contentHeight + padding * 2;
        
        // Calculate zoom to fit content
        const zoomX = this.canvasWidth / paddedWidth;
        const zoomY = this.canvasHeight / paddedHeight;
        const fitZoom = Math.min(zoomX, zoomY);
        
        // Constrain zoom
        const constrainedZoom = this.constrainZoom(fitZoom);
        
        // Calculate centered viewBox
        const centerX = boundingBox.minX + contentWidth / 2;
        const centerY = boundingBox.minY + contentHeight / 2;
        
        const newWidth = this.canvasWidth / constrainedZoom;
        const newHeight = this.canvasHeight / constrainedZoom;
        
        this.viewBox = {
            x: centerX - newWidth / 2,
            y: centerY - newHeight / 2,
            width: newWidth,
            height: newHeight,
        };
        
        this.emitViewBoxChange();
    }
    
    /**
     * Reset zoom to 100% centered at origin
     */
    public resetZoom(): void {
        this.viewBox = {
            x: 0,
            y: 0,
            width: this.canvasWidth,
            height: this.canvasHeight,
        };
        
        this.emitViewBoxChange();
    }
    
    // ============================================================================
    // PAN OPERATIONS
    // ============================================================================
    
    /**
     * Start pan operation
     * 
     * @param clientX - Mouse X in client coordinates
     * @param clientY - Mouse Y in client coordinates
     */
    public startPan(clientX: number, clientY: number): void {
        this.panState = {
            active: true,
            startX: clientX,
            startY: clientY,
            startViewBoxX: this.viewBox.x,
            startViewBoxY: this.viewBox.y,
        };
        
        this.eventBus.publish('logicgraph:pan:start', {});
    }
    
    /**
     * Update pan operation
     * 
     * @param clientX - Current mouse X in client coordinates
     * @param clientY - Current mouse Y in client coordinates
     */
    public updatePan(clientX: number, clientY: number): void {
        if (!this.panState.active) return;
        
        // Calculate delta in screen pixels
        const deltaScreenX = clientX - this.panState.startX;
        const deltaScreenY = clientY - this.panState.startY;
        
        // Convert screen delta to canvas delta (scale by current zoom)
        const currentZoom = this.getZoomLevel();
        const deltaCanvasX = deltaScreenX / currentZoom;
        const deltaCanvasY = deltaScreenY / currentZoom;
        
        // Update viewBox (inverted because we're moving the viewport)
        this.viewBox.x = this.panState.startViewBoxX - deltaCanvasX;
        this.viewBox.y = this.panState.startViewBoxY - deltaCanvasY;
        
        this.emitViewBoxChange();
    }
    
    /**
     * End pan operation
     */
    public endPan(): void {
        if (!this.panState.active) return;
        
        this.panState.active = false;
        this.eventBus.publish('logicgraph:pan:end', {});
    }
    
    /**
     * Get pan state
     */
    public isPanning(): boolean {
        return this.panState.active;
    }
    
    // ============================================================================
    // VIEW BOX ACCESSORS
    // ============================================================================
    
    /**
     * Get current viewBox
     */
    public getViewBox(): ViewBox {
        return { ...this.viewBox };
    }
    
    /**
     * Get viewBox as SVG attribute string
     * Format: "x y width height"
     */
    public getViewBoxString(): string {
        return `${this.viewBox.x} ${this.viewBox.y} ${this.viewBox.width} ${this.viewBox.height}`;
    }
    
    // ============================================================================
    // UTILITY METHODS
    // ============================================================================
    
    /**
     * Constrain zoom level within min/max bounds
     */
    private constrainZoom(zoom: number): number {
        return Math.max(this.config.minZoom, Math.min(this.config.maxZoom, zoom));
    }
    
    /**
     * Emit viewBox change event
     */
    private emitViewBoxChange(): void {
        this.eventBus.publish('logicgraph:viewbox:changed', {
            viewBox: this.getViewBox(),
            zoom: this.getZoomLevel(),
            viewBoxString: this.getViewBoxString(),
        });
    }
    
    /**
     * Cleanup (remove event listeners, reset state)
     */
    public cleanup(): void {
        this.panState.active = false;
    }
}
