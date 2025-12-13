import * as PIXI from 'pixi.js';
import { debugLog } from '../debug/DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * @interface GridConfig
 * @description Defines the configuration for the canvas grid.
 */
export interface GridConfig {
    isVisible: boolean;
    size: number;
    color1: number;
    color2: number;
}

/**
 * @interface FrameConfig
 * @description Defines the configuration for the device preview frame.
 */
export interface FrameConfig {
    isVisible: boolean;
    width: number;
    height: number;
    color: number;
    orientation: 'portrait' | 'landscape';
    autoHeight: boolean;
}


/**
 * @class Renderer
 * @description A singleton class that encapsulates the Pixi.js application and its core functionalities.
 * It manages the canvas, stage, camera controls, and grid overlay.
 */
export class Renderer {
    private static instance: Renderer;
    public app!: PIXI.Application;
    public isInitialized: boolean = false;
    private isInitializing: boolean = false; // Lock for async init

    private isPanning = false;
    private lastPanPosition = { x: 0, y: 0 };
    private grid!: PIXI.Graphics;
    private deviceFrame!: PIXI.Graphics;
    private deviceLabel!: PIXI.Text;
    private currentContainer?: HTMLElement;
    private canvasElement?: HTMLCanvasElement;

    private gridConfig: GridConfig = {
        isVisible: true,  // ENABLED by default
        size: 100,
        color1: 0x444444,
        color2: 0x333333,
    };

    private frameConfig: FrameConfig = {
        isVisible: false,
        width: 1920,
        height: 1080,
        color: 0x00aaff,
        orientation: 'landscape',
        autoHeight: false,
    };

    private constructor() {
        // Graphics objects will be created in init() after PIXI app is ready

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('renderer', () => {
            console.log('[Renderer] 🎯 TRIGGERED - State:', {
                isInitialized: this.isInitialized,
                isInitializing: this.isInitializing,
                isPanning: this.isPanning,
                hasApp: !!this.app,
                gridVisible: this.gridConfig?.isVisible
            });
        });
    }

    /**
     * Returns the singleton instance of the Renderer.
     * @returns {Renderer} The single instance of the Renderer.
     */
    public static getInstance(): Renderer {
        if (!Renderer.instance) {
            Renderer.instance = new Renderer();
        }
        return Renderer.instance;
    }

    /**
     * Gets the canvas element safely
     */
    private getCanvas(): HTMLCanvasElement | null {
        if (this.canvasElement) return this.canvasElement;
        if (!this.app) return null;

        // Direct access to internal renderer canvas (bypasses getter)
        const internalRenderer = (this.app as any)._renderer || (this.app as any).renderer;
        if (internalRenderer && internalRenderer.view instanceof HTMLCanvasElement) {
            this.canvasElement = internalRenderer.view;
            return internalRenderer.view;
        }

        // Fallback: try canvas property from renderer
        if (internalRenderer && internalRenderer.canvas instanceof HTMLCanvasElement) {
            this.canvasElement = internalRenderer.canvas;
            return internalRenderer.canvas;
        }

        return null;
    }

    /**
     * Initializes the Pixi.js application.
     */
    public async init(container: HTMLElement, width: number, height: number) {
        // CRITICAL FIX: Prevent re-initialization on HMR to avoid FATAL Extension Handler error
        // PixiJS registers Extensions GLOBALLY on module load, not per-app-instance
        if (this.isInitialized) {
            console.warn('[Renderer] Already initialized. Re-attaching to container instead of re-initializing.');
            // Just re-attach canvas if needed
            if (this.canvasElement && !container.contains(this.canvasElement)) {
                this.attachTo(container);
                // Update size if needed
                if (this.app.renderer.width !== width || this.app.renderer.height !== height) {
                    this.resize(width, height);
                }
            }
            return;
        }

        if (this.isInitializing) {
            console.warn('[Renderer] Already initializing, please wait...');
            return;
        }

        this.isInitializing = true;
        debugLog('renderer', '[Renderer] Starting initialization with size:', width, 'x', height);

        // Create canvas element manually (DO NOT mount yet to prevent context loss)
        const canvas = document.createElement('canvas');
        // DON'T set width/height attributes - let CSS handle it
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.id = 'pixi-canvas'; // Add ID for debugging
        this.canvasElement = canvas;

        // Add WebGL context lost/restored event listeners for debugging
        canvas.addEventListener('webglcontextlost', (e) => {
            console.error('[Renderer] WebGL context LOST!', e);
            e.preventDefault(); // Prevent default to allow restoration
        });
        canvas.addEventListener('webglcontextrestored', () => {
            debugLog('renderer', '[Renderer] WebGL context RESTORED');
        });

        // CRITICAL FIX: Destroy existing PIXI app before creating new one
        // This prevents "Extension type environment already has a handler" error on HMR
        if (this.app) {
            debugLog('renderer', '[Renderer] Destroying existing PIXI app to prevent Extension Handler error');
            try {
                this.app.destroy(true, { children: true, texture: true, textureSource: true });
            } catch (e) {
                console.warn('[Renderer] Error destroying old PIXI app:', e);
            }
        }

        // Create Application with the pre-created canvas
        this.app = new PIXI.Application();

        // Initialize the app with our canvas (BEFORE mounting to DOM)
        try {
            await (this.app as any).init({
                canvas: canvas,
                width: width,
                height: height,
                backgroundColor: 0x1a1a1a,
                antialias: true,
                resolution: window.devicePixelRatio || 1,
                autoDensity: true,
            });
        } catch (e: any) {
            // Known issue with PixiJS v8 HMR: Global extensions (like 'environment') persist and throw on re-registration.
            // If this happens, we can safely ignore it as the extension is already active.
            if (e.message && e.message.includes('Extension type environment already has a handler')) {
                console.warn('[Renderer] Suppressed known PIXI Extension error (HMR artifact):', e.message);
            } else {
                // Re-throw other errors
                throw e;
            }
        }

        debugLog('renderer', '[Renderer] PIXI Application initialized', this.app);

        // NOW mount to DOM after WebGL is initialized
        container.appendChild(canvas);
        this.currentContainer = container;
        debugLog('renderer', '[Renderer] Canvas mounted to DOM');

        // Create graphics after app is ready
        this.grid = new PIXI.Graphics();
        this.deviceFrame = new PIXI.Graphics();
        this.deviceLabel = new PIXI.Text({
            text: '',
            style: {
                fontFamily: 'Arial, sans-serif',
                fontSize: 18,
                fill: 0xffffff,
                align: 'left',
                stroke: { color: '#000000', width: 4, join: 'round' }
            }
        });

        // Center the stage view
        this.app.stage.x = width / 2;
        this.app.stage.y = height / 2;

        this.app.stage.interactive = true;
        this.app.stage.on('pointerdown', this.onDragStart);

        // Attach event listeners to canvas
        if (this.canvasElement) {
            try {
                this.canvasElement.addEventListener('wheel', this.onZoom, { passive: false });
                this.canvasElement.addEventListener('contextmenu', (e: Event) => e.preventDefault());
            } catch (e) {
                console.warn('[Renderer] Could not attach event listeners:', e);
            }
        }

        this.grid.zIndex = -1;
        this.grid.visible = this.gridConfig.isVisible;
        this.app.stage.addChild(this.grid);

        this.deviceFrame.zIndex = -0.5;
        this.deviceFrame.visible = this.frameConfig.isVisible;
        this.app.stage.addChild(this.deviceFrame);

        this.deviceLabel.zIndex = 10000;
        this.deviceLabel.visible = this.frameConfig.isVisible;
        this.app.stage.addChild(this.deviceLabel);

        if (this.gridConfig.isVisible) {
            this.drawGrid();
        }
        if (this.frameConfig.isVisible) {
            this.drawDeviceFrame();
        }

        // Mark as initialized to prevent re-initialization
        this.isInitialized = true;
        this.isInitializing = false;

        // Ensure stage is centered after initialization (in case resize was called early)
        this.app.stage.x = width / 2;
        this.app.stage.y = height / 2;

        debugLog('renderer', '[Renderer] Initialization complete, stage centered at:', this.app.stage.x, this.app.stage.y);
    }

    /**
     * Attaches the renderer's canvas to the provided container element.
     */
    public attachTo(container: HTMLElement) {
        if (!this.canvasElement) {
            console.warn('[Renderer] Cannot attach - canvas not created yet');
            return;
        }

        // If already attached to this container, do nothing
        if (this.currentContainer === container && container.contains(this.canvasElement)) {
            debugLog('renderer', '[Renderer] Already attached to this container');
            return;
        }

        // Remove from previous container if exists
        if (this.currentContainer && this.currentContainer.contains(this.canvasElement)) {
            try { this.currentContainer.removeChild(this.canvasElement); } catch (e) { /* ignore */ }
        }

        // Append to new container
        container.appendChild(this.canvasElement);
        this.currentContainer = container;

        debugLog('renderer', '[Renderer] Canvas attached to container', container);
    }

    /**
     * Detaches the renderer's canvas from its current container if any.
     */
    public detach() {
        if (this.currentContainer && this.canvasElement && this.currentContainer.contains(this.canvasElement)) {
            try { this.currentContainer.removeChild(this.canvasElement); } catch (e) { /* ignore */ }
        }
        this.currentContainer = undefined;
    }

    public resize(width: number, height: number): void {
        if (!this.isInitialized) return;

        debugLog('renderer', '[Renderer] Resizing to:', width, 'x', height);

        this.app.renderer.resize(width, height);

        // Update canvas element size
        if (this.canvasElement) {
            this.canvasElement.width = width;
            this.canvasElement.height = height;
        }

        this.app.stage.x = width / 2;
        this.app.stage.y = height / 2;

        if (this.gridConfig.isVisible) {
            this.drawGrid();
        }
        if (this.frameConfig.isVisible) {
            this.drawDeviceFrame();
        }
    }

    public setGridConfig(config: Partial<GridConfig>): void {
        Object.assign(this.gridConfig, config);
        this.grid.visible = this.gridConfig.isVisible;
        if (this.isInitialized && this.gridConfig.isVisible) {
            this.drawGrid();
        }
    }

    public setFrameConfig(config: Partial<FrameConfig>): void {
        const needsRedraw = this.frameConfig.isVisible !== config.isVisible ||
            this.frameConfig.width !== config.width ||
            this.frameConfig.height !== config.height ||
            this.frameConfig.color !== config.color ||
            this.frameConfig.orientation !== config.orientation ||
            this.frameConfig.autoHeight !== config.autoHeight;

        Object.assign(this.frameConfig, config);
        this.deviceFrame.visible = this.frameConfig.isVisible;
        this.deviceLabel.visible = this.frameConfig.isVisible;
        if (this.isInitialized && needsRedraw) {
            this.drawDeviceFrame();
        }
    }

    private onDragStart = (event: PIXI.FederatedPointerEvent) => {
        if (event.button === 1 || event.button === 2) {
            if (!this.isPanning) {
                this.isPanning = true;
                window.addEventListener('pointermove', this.onDragMove);
                window.addEventListener('pointerup', this.onDragEnd);
            }
            this.lastPanPosition = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
            const canvas = this.getCanvas();
            if (canvas) canvas.style.cursor = 'grabbing';
        }
    };

    private onDragEnd = (event: PointerEvent) => {
        if (this.isPanning) {
            this.isPanning = false;
            const canvas = this.getCanvas();
            if (canvas) canvas.style.cursor = 'default';
            window.removeEventListener('pointermove', this.onDragMove);
            window.removeEventListener('pointerup', this.onDragEnd);
        }
    };

    private onDragMove = (event: PointerEvent) => {
        if (this.isPanning) {
            const dx = event.clientX - this.lastPanPosition.x;
            const dy = event.clientY - this.lastPanPosition.y;

            this.app.stage.pivot.x -= dx / this.app.stage.scale.x;
            this.app.stage.pivot.y -= dy / this.app.stage.scale.y;

            this.lastPanPosition = { x: event.clientX, y: event.clientY };
            if (this.gridConfig.isVisible) this.drawGrid();
            if (this.frameConfig.isVisible) this.drawDeviceFrame();
        }
    };

    private onZoom = (event: WheelEvent) => {
        event.preventDefault();
        if (!this.isInitialized) return;

        const zoomFactor = 1.1;
        const oldScale = this.app.stage.scale.x;
        const newScale = event.deltaY < 0 ? oldScale * zoomFactor : oldScale / zoomFactor;

        const pointer = new PIXI.Point(event.offsetX, event.offsetY);
        const worldPos = this.app.stage.toLocal(pointer);

        this.app.stage.scale.set(newScale);

        const newWorldPos = this.app.stage.toLocal(pointer);

        this.app.stage.pivot.x += (worldPos.x - newWorldPos.x);
        this.app.stage.pivot.y += (worldPos.y - newWorldPos.y);

        if (this.gridConfig.isVisible) this.drawGrid();
        if (this.frameConfig.isVisible) this.drawDeviceFrame();
    };

    private drawGrid = () => {
        if (!this.gridConfig.isVisible || !this.isInitialized) return;

        this.grid.clear();

        const scale = this.app.stage.scale.x;
        let gridSize = this.gridConfig.size;
        if (scale < 0.25) gridSize *= 4;
        else if (scale < 0.75) gridSize *= 2;
        else if (scale > 2) gridSize /= 2;

        const view = this.getViewBounds();

        const startX = Math.floor(view.x / gridSize);
        const endX = Math.ceil((view.x + view.width) / gridSize);
        const startY = Math.floor(view.y / gridSize);
        const endY = Math.ceil((view.y + view.height) / gridSize);

        const color1 = this.gridConfig.color1;
        const color2 = this.gridConfig.color2;

        for (let i = startX; i < endX; i++) {
            for (let j = startY; j < endY; j++) {
                const color = (i + j) % 2 === 0 ? color1 : color2;
                this.grid.rect(i * gridSize, j * gridSize, gridSize, gridSize).fill(color);
            }
        }
    }

    private drawDeviceFrame = () => {
        if (!this.frameConfig.isVisible || !this.isInitialized) {
            this.deviceLabel.visible = false;
            this.deviceFrame.visible = false;
            return;
        }

        this.deviceFrame.clear();
        this.deviceFrame.visible = true;
        this.deviceLabel.visible = true;

        const borderWidth = 4 / this.app.stage.scale.x;
        this.deviceFrame.stroke({ width: borderWidth, color: this.frameConfig.color });

        let width = this.frameConfig.width;
        let height = this.frameConfig.height;

        if (this.frameConfig.orientation === 'portrait' && width > height) {
            [width, height] = [height, width];
        } else if (this.frameConfig.orientation === 'landscape' && height > width) {
            [width, height] = [height, width];
        }

        this.deviceFrame.drawRect(-width / 2, -height / 2, width, height);

        this.deviceLabel.text = `${this.frameConfig.orientation.charAt(0).toUpperCase() + this.frameConfig.orientation.slice(1)} (${width}x${height})`;

        const view = this.getViewBounds();
        this.deviceLabel.scale.set(1 / this.app.stage.scale.x);
        this.deviceLabel.x = view.x + (10 / this.app.stage.scale.x);
        this.deviceLabel.y = view.y + (10 / this.app.stage.scale.y);
    }

    public getViewBounds(): PIXI.Rectangle {
        if (!this.isInitialized) {
            return new PIXI.Rectangle(0, 0, 0, 0);
        }

        const topLeft = this.app.stage.toLocal(new PIXI.Point(0, 0));
        const width = this.app.screen.width / this.app.stage.scale.x;
        const height = this.app.screen.height / this.app.stage.scale.y;

        return new PIXI.Rectangle(topLeft.x, topLeft.y, width, height);
    }
}
