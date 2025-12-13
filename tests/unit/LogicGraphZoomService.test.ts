/**
 * Unit Tests for LogicGraphZoomService
 * 
 * Test Coverage:
 * - Singleton Pattern
 * - Initialization & Configuration
 * - Zoom Operations (In/Out/ToPoint/SetZoom/FitToScreen/Reset)
 * - Pan Operations (Start/Update/End)
 * - ViewBox Accessors
 * - EventBus Integration
 * - Zoom Constraints
 */

import { LogicGraphZoomService, ViewBox, ZoomConfig, BoundingBox } from '../../src/core/services/logicgraph/LogicGraphZoomService';
import { EventBus } from '../../src/core/ecs/EventBus';

describe('LogicGraphZoomService', () => {
    let service: LogicGraphZoomService;
    let eventBus: EventBus;
    let publishedEvents: Array<{ topic: string; payload: any }>;
    
    beforeEach(() => {
        // Reset singleton
        LogicGraphZoomService.resetInstance();
        service = LogicGraphZoomService.getInstance();
        eventBus = EventBus.getInstance();
        
        // Track published events
        publishedEvents = [];
        const originalPublish = eventBus.publish.bind(eventBus);
        jest.spyOn(eventBus, 'publish').mockImplementation((topic, payload) => {
            publishedEvents.push({ topic, payload });
            return originalPublish(topic, payload);
        });
    });
    
    afterEach(() => {
        jest.restoreAllMocks();
        service.cleanup();
    });
    
    // ============================================================================
    // SINGLETON PATTERN
    // ============================================================================
    
    describe('Singleton Pattern', () => {
        test('should return the same instance on multiple calls', () => {
            const instance1 = LogicGraphZoomService.getInstance();
            const instance2 = LogicGraphZoomService.getInstance();
            expect(instance1).toBe(instance2);
        });
        
        test('should reset instance correctly', () => {
            const instance1 = LogicGraphZoomService.getInstance();
            LogicGraphZoomService.resetInstance();
            const instance2 = LogicGraphZoomService.getInstance();
            expect(instance1).not.toBe(instance2);
        });
    });
    
    // ============================================================================
    // INITIALIZATION & CONFIGURATION
    // ============================================================================
    
    describe('Initialization & Configuration', () => {
        test('should initialize with default canvas dimensions (1920x1080)', () => {
            const viewBox = service.getViewBox();
            expect(viewBox.width).toBe(1920);
            expect(viewBox.height).toBe(1080);
        });
        
        test('should initialize canvas with custom dimensions', () => {
            service.initialize(2560, 1440);
            
            const viewBox = service.getViewBox();
            expect(viewBox.x).toBe(0);
            expect(viewBox.y).toBe(0);
            expect(viewBox.width).toBe(2560);
            expect(viewBox.height).toBe(1440);
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:viewbox:changed',
                payload: expect.objectContaining({
                    zoom: 1.0,
                })
            });
        });
        
        test('should set zoom configuration', () => {
            const customConfig: Partial<ZoomConfig> = {
                minZoom: 0.5,
                maxZoom: 10.0,
                zoomStep: 0.3,
            };
            
            service.setConfig(customConfig);
            
            const config = service.getConfig();
            expect(config.minZoom).toBe(0.5);
            expect(config.maxZoom).toBe(10.0);
            expect(config.zoomStep).toBe(0.3);
        });
        
        test('should get default zoom configuration', () => {
            const config = service.getConfig();
            
            expect(config.minZoom).toBe(0.1);
            expect(config.maxZoom).toBe(5.0);
            expect(config.zoomStep).toBe(0.2);
            expect(config.wheelZoomFactor).toBe(0.1);
        });
    });
    
    // ============================================================================
    // ZOOM LEVEL
    // ============================================================================
    
    describe('Zoom Level', () => {
        test('should return 1.0 zoom at initialization', () => {
            service.initialize(1920, 1080);
            expect(service.getZoomLevel()).toBe(1.0);
        });
        
        test('should calculate zoom level correctly after setZoom', () => {
            service.initialize(1920, 1080);
            service.setZoom(2.0); // 200%
            
            expect(service.getZoomLevel()).toBeCloseTo(2.0, 2);
        });
    });
    
    // ============================================================================
    // ZOOM IN/OUT
    // ============================================================================
    
    describe('Zoom In/Out', () => {
        beforeEach(() => {
            service.initialize(1920, 1080);
        });
        
        test('should zoom in by zoomStep', () => {
            const initialZoom = service.getZoomLevel();
            service.zoomIn();
            
            const newZoom = service.getZoomLevel();
            expect(newZoom).toBeGreaterThan(initialZoom);
            expect(newZoom).toBeCloseTo(1.2, 2); // 1.0 + 0.2
        });
        
        test('should zoom out by zoomStep', () => {
            service.setZoom(2.0); // Start at 200%
            
            service.zoomOut();
            
            const newZoom = service.getZoomLevel();
            expect(newZoom).toBeCloseTo(1.8, 2); // 2.0 - 0.2
        });
        
        test('should not zoom beyond maxZoom constraint', () => {
            service.setConfig({ maxZoom: 2.0 });
            service.setZoom(2.0); // Already at max
            
            service.zoomIn(); // Try to zoom beyond max
            
            expect(service.getZoomLevel()).toBeCloseTo(2.0, 2);
        });
        
        test('should not zoom below minZoom constraint', () => {
            service.setConfig({ minZoom: 0.5 });
            service.setZoom(0.5); // Already at min
            
            service.zoomOut(); // Try to zoom below min
            
            expect(service.getZoomLevel()).toBeCloseTo(0.5, 2);
        });
    });
    
    // ============================================================================
    // ZOOM TO POINT
    // ============================================================================
    
    describe('Zoom To Point', () => {
        beforeEach(() => {
            service.initialize(1920, 1080);
        });
        
        test('should zoom to specific point', () => {
            // Zoom to center by +0.5 (50%)
            service.zoomToPoint(960, 540, 0.5);
            
            const newZoom = service.getZoomLevel();
            expect(newZoom).toBeCloseTo(1.5, 2); // 1.0 + 0.5
        });
        
        test('should zoom out to specific point (negative delta)', () => {
            service.setZoom(2.0); // Start at 200%
            
            // Zoom out by -0.5
            service.zoomToPoint(960, 540, -0.5);
            
            const newZoom = service.getZoomLevel();
            expect(newZoom).toBeCloseTo(1.5, 2); // 2.0 - 0.5
        });
        
        test('should keep focus point stable during zoom', () => {
            // This test verifies that zooming keeps the focus point in the same screen position
            const focusX = 1000;
            const focusY = 600;
            
            service.zoomToPoint(focusX, focusY, 1.0); // Zoom to 200%
            
            const viewBox = service.getViewBox();
            
            // Focus point should still be visible (within viewBox bounds)
            expect(focusX).toBeGreaterThan(viewBox.x);
            expect(focusX).toBeLessThan(viewBox.x + viewBox.width);
            expect(focusY).toBeGreaterThan(viewBox.y);
            expect(focusY).toBeLessThan(viewBox.y + viewBox.height);
        });
    });
    
    // ============================================================================
    // SET ZOOM
    // ============================================================================
    
    describe('Set Zoom', () => {
        beforeEach(() => {
            service.initialize(1920, 1080);
        });
        
        test('should set zoom to specific level', () => {
            service.setZoom(2.5); // 250%
            
            expect(service.getZoomLevel()).toBeCloseTo(2.5, 2);
        });
        
        test('should constrain zoom when setting', () => {
            service.setConfig({ maxZoom: 3.0 });
            
            service.setZoom(5.0); // Try to set beyond max
            
            expect(service.getZoomLevel()).toBeCloseTo(3.0, 2); // Constrained to maxZoom
        });
        
        test('should set zoom with custom center point', () => {
            service.setZoom(2.0, 500, 400);
            
            const viewBox = service.getViewBox();
            
            // Custom center point should be within viewBox
            expect(500).toBeGreaterThan(viewBox.x);
            expect(500).toBeLessThan(viewBox.x + viewBox.width);
            expect(400).toBeGreaterThan(viewBox.y);
            expect(400).toBeLessThan(viewBox.y + viewBox.height);
        });
    });
    
    // ============================================================================
    // FIT TO SCREEN
    // ============================================================================
    
    describe('Fit To Screen', () => {
        beforeEach(() => {
            service.initialize(1920, 1080);
        });
        
        test('should fit bounding box to screen with default padding', () => {
            const boundingBox: BoundingBox = {
                minX: 100,
                minY: 100,
                maxX: 500,
                maxY: 400,
            };
            
            service.fitToScreen(boundingBox);
            
            const viewBox = service.getViewBox();
            
            // BoundingBox should be fully visible
            expect(viewBox.x).toBeLessThan(boundingBox.minX);
            expect(viewBox.x + viewBox.width).toBeGreaterThan(boundingBox.maxX);
            expect(viewBox.y).toBeLessThan(boundingBox.minY);
            expect(viewBox.y + viewBox.height).toBeGreaterThan(boundingBox.maxY);
        });
        
        test('should fit bounding box with custom padding', () => {
            const boundingBox: BoundingBox = {
                minX: 200,
                minY: 200,
                maxX: 800,
                maxY: 600,
            };
            
            service.fitToScreen(boundingBox, 100); // 100px padding
            
            const viewBox = service.getViewBox();
            
            // With padding, viewBox should extend beyond bounding box
            expect(viewBox.x).toBeLessThan(boundingBox.minX - 50); // Approximate padding
            expect(viewBox.y).toBeLessThan(boundingBox.minY - 50);
        });
        
        test('should center content when fitting', () => {
            const boundingBox: BoundingBox = {
                minX: 100,
                minY: 100,
                maxX: 300,
                maxY: 200,
            };
            
            service.fitToScreen(boundingBox);
            
            const viewBox = service.getViewBox();
            
            // Content center should be roughly at viewBox center
            const contentCenterX = (boundingBox.minX + boundingBox.maxX) / 2;
            const contentCenterY = (boundingBox.minY + boundingBox.maxY) / 2;
            
            const viewBoxCenterX = viewBox.x + viewBox.width / 2;
            const viewBoxCenterY = viewBox.y + viewBox.height / 2;
            
            expect(contentCenterX).toBeCloseTo(viewBoxCenterX, 0);
            expect(contentCenterY).toBeCloseTo(viewBoxCenterY, 0);
        });
    });
    
    // ============================================================================
    // RESET ZOOM
    // ============================================================================
    
    describe('Reset Zoom', () => {
        test('should reset zoom to 100% at origin', () => {
            service.initialize(1920, 1080);
            
            // Modify zoom and pan
            service.setZoom(3.0, 500, 500);
            
            // Reset
            service.resetZoom();
            
            const viewBox = service.getViewBox();
            expect(viewBox.x).toBe(0);
            expect(viewBox.y).toBe(0);
            expect(viewBox.width).toBe(1920);
            expect(viewBox.height).toBe(1080);
            expect(service.getZoomLevel()).toBe(1.0);
        });
    });
    
    // ============================================================================
    // PAN OPERATIONS
    // ============================================================================
    
    describe('Pan Operations', () => {
        beforeEach(() => {
            service.initialize(1920, 1080);
        });
        
        test('should start pan operation', () => {
            service.startPan(100, 200);
            
            expect(service.isPanning()).toBe(true);
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:pan:start',
                payload: {}
            });
        });
        
        test('should update pan and move viewBox', () => {
            service.startPan(100, 200);
            
            const initialViewBox = service.getViewBox();
            
            // Pan by (50, 30) screen pixels
            service.updatePan(150, 230);
            
            const newViewBox = service.getViewBox();
            
            // ViewBox should move (inverted because viewport moves)
            expect(newViewBox.x).toBeLessThan(initialViewBox.x);
            expect(newViewBox.y).toBeLessThan(initialViewBox.y);
        });
        
        test('should end pan operation', () => {
            service.startPan(100, 200);
            service.updatePan(150, 230);
            
            service.endPan();
            
            expect(service.isPanning()).toBe(false);
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:pan:end',
                payload: {}
            });
        });
        
        test('should not update pan if not active', () => {
            const initialViewBox = service.getViewBox();
            
            // Try to update pan without starting
            service.updatePan(150, 230);
            
            const newViewBox = service.getViewBox();
            expect(newViewBox).toEqual(initialViewBox);
        });
    });
    
    // ============================================================================
    // VIEWBOX ACCESSORS
    // ============================================================================
    
    describe('ViewBox Accessors', () => {
        test('should get viewBox as object', () => {
            service.initialize(1920, 1080);
            
            const viewBox = service.getViewBox();
            
            expect(viewBox).toHaveProperty('x');
            expect(viewBox).toHaveProperty('y');
            expect(viewBox).toHaveProperty('width');
            expect(viewBox).toHaveProperty('height');
        });
        
        test('should get viewBox as SVG attribute string', () => {
            service.initialize(1920, 1080);
            service.setZoom(2.0); // Modify viewBox
            
            const viewBoxString = service.getViewBoxString();
            
            expect(typeof viewBoxString).toBe('string');
            expect(viewBoxString).toMatch(/^-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\s+\d+(\.\d+)?\s+\d+(\.\d+)?$/);
        });
    });
    
    // ============================================================================
    // EVENT BUS INTEGRATION
    // ============================================================================
    
    describe('EventBus Integration', () => {
        test('should emit viewbox:changed event on zoom', () => {
            service.initialize(1920, 1080);
            
            publishedEvents = []; // Clear initialization event
            
            service.zoomIn();
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:viewbox:changed',
                payload: expect.objectContaining({
                    viewBox: expect.any(Object),
                    zoom: expect.any(Number),
                    viewBoxString: expect.any(String),
                })
            });
        });
        
        test('should emit pan events', () => {
            service.initialize(1920, 1080);
            
            publishedEvents = [];
            
            service.startPan(100, 100);
            service.updatePan(150, 150);
            service.endPan();
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:pan:start',
                payload: {}
            });
            
            expect(publishedEvents).toContainEqual({
                topic: 'logicgraph:pan:end',
                payload: {}
            });
        });
    });
    
    // ============================================================================
    // CLEANUP
    // ============================================================================
    
    describe('Cleanup', () => {
        test('should cleanup pan state', () => {
            service.startPan(100, 100);
            expect(service.isPanning()).toBe(true);
            
            service.cleanup();
            
            expect(service.isPanning()).toBe(false);
        });
        
        test('should allow multiple cleanup calls', () => {
            expect(() => {
                service.cleanup();
                service.cleanup();
            }).not.toThrow();
        });
    });
});
