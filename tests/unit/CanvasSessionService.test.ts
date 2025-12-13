/**
 * CanvasSessionService Unit Tests
 * 
 * Tests für CanvasSessionService - Runtime Canvas Management.
 * 
 * @jest-environment jsdom
 */

import { CanvasSessionService } from '../../src/core/services/logicgraph/CanvasSessionService';
import { LayerLibraryService } from '../../src/core/services/logicgraph/LayerLibraryService';
import { Graph } from '../../src/core/graph/Graph';
import { LogicGraphGroupService } from '../../src/core/services/logicgraph/LogicGraphGroupService';

describe('CanvasSessionService', () => {
  let canvasService: CanvasSessionService;
  let layerLibrary: LayerLibraryService;
  let graph: Graph;
  let groupService: LogicGraphGroupService;
  const testProjectId = 'test-project-canvas-123';

  beforeEach(async () => {
    // Clear localStorage
    localStorage.clear();

    // Initialize services
    layerLibrary = LayerLibraryService.getInstance();
    await layerLibrary.initialize(testProjectId);

    graph = new Graph();
    groupService = LogicGraphGroupService.getInstance();

    canvasService = CanvasSessionService.getInstance();
    canvasService.initialize(graph, groupService);
  });

  afterEach(() => {
    layerLibrary.clear();
    canvasService.clearMappings();
  });

  // ==================== INITIALIZATION ====================

  describe('initialize()', () => {
    it('should initialize with Graph and GroupService', () => {
      const newService = CanvasSessionService.getInstance();
      const newGraph = new Graph();
      const newGroupService = LogicGraphGroupService.getInstance();

      expect(() => {
        newService.initialize(newGraph, newGroupService);
      }).not.toThrow();
    });

    it('should throw error when not initialized', () => {
      const newService = CanvasSessionService.getInstance();
      // Reset initialization
      (newService as any).graph = null;
      (newService as any).groupService = null;

      expect(() => {
        newService.loadItem('layer-node-test');
      }).toThrow('CanvasSessionService not initialized');
    });
  });

  // ==================== LOAD ITEM ====================

  describe('loadItem()', () => {
    it('should load node item into canvas', () => {
      // Add node to Layer Library
      const layerItem = layerLibrary.addItem({
        type: 'node',
        name: 'Test Add Node',
        metadata: {
          nodeType: 'AddNode',
          properties: { x: 100, y: 200 },
        },
        canvasStatus: 'unloaded',
      });

      // Load into Canvas
      const canvasNode = canvasService.loadItem(layerItem.id);

      expect(canvasNode).not.toBeNull();
      expect(graph.nodes.has(canvasNode!.id)).toBe(true);
      expect(canvasService.isLoaded(layerItem.id)).toBe(true);

      // Check Layer Library status
      const updatedItem = layerLibrary.getItem(layerItem.id);
      expect(updatedItem!.canvasStatus).toBe('loaded');
    });

    it('should load group item into canvas', () => {
      // Add group to Layer Library
      const layerItem = layerLibrary.addItem({
        type: 'group',
        name: 'Test Group',
        metadata: {
          groupData: {
            nodeIds: ['node-1', 'node-2'],
            width: 400,
            height: 300,
          },
        },
        canvasStatus: 'unloaded',
      });

      // Load into Canvas
      const canvasGroup = canvasService.loadItem(layerItem.id);

      expect(canvasGroup).not.toBeNull();
      expect(canvasService.isLoaded(layerItem.id)).toBe(true);

      // Check Layer Library status
      const updatedItem = layerLibrary.getItem(layerItem.id);
      expect(updatedItem!.canvasStatus).toBe('loaded');
    });

    it('should return null if item already loaded', () => {
      const layerItem = layerLibrary.addItem({
        type: 'node',
        name: 'Duplicate Load Test',
        metadata: {
          nodeType: 'AddNode',
          properties: {},
        },
        canvasStatus: 'unloaded',
      });

      // First load
      const firstLoad = canvasService.loadItem(layerItem.id);
      expect(firstLoad).not.toBeNull();

      // Second load (should fail)
      const secondLoad = canvasService.loadItem(layerItem.id);
      expect(secondLoad).toBeNull();
    });

    it('should return null if layer item not found', () => {
      const result = canvasService.loadItem('non-existent-layer-id');
      expect(result).toBeNull();
    });
  });

  // ==================== UNLOAD ITEM ====================

  describe('unloadItem()', () => {
    it('should unload node from canvas', () => {
      // Add and load node
      const layerItem = layerLibrary.addItem({
        type: 'node',
        name: 'Unload Test Node',
        metadata: {
          nodeType: 'AddNode',
          properties: {},
        },
        canvasStatus: 'unloaded',
      });

      const canvasNode = canvasService.loadItem(layerItem.id);
      expect(canvasNode).not.toBeNull();
      expect(graph.nodes.has(canvasNode!.id)).toBe(true);

      // Unload
      const result = canvasService.unloadItem(canvasNode!.id);
      expect(result).toBe(true);
      expect(graph.nodes.has(canvasNode!.id)).toBe(false);
      expect(canvasService.isLoaded(layerItem.id)).toBe(false);

      // Check Layer Library status
      const updatedItem = layerLibrary.getItem(layerItem.id);
      expect(updatedItem!.canvasStatus).toBe('unloaded');
    });

    it('should return false if canvas item not found', () => {
      const result = canvasService.unloadItem('non-existent-canvas-id');
      expect(result).toBe(false);
    });
  });

  // ==================== CLEAR CANVAS ====================

  describe('clearCanvas()', () => {
    it('should clear all items from canvas', () => {
      // Add and load multiple items
      const node1 = layerLibrary.addItem({
        type: 'node',
        name: 'Node 1',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const node2 = layerLibrary.addItem({
        type: 'node',
        name: 'Node 2',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      canvasService.loadItem(node1.id);
      canvasService.loadItem(node2.id);

      expect(canvasService.getLoadedItems()).toHaveLength(2);
      expect(graph.nodes.size).toBe(2);

      // Clear Canvas
      canvasService.clearCanvas();

      expect(canvasService.getLoadedItems()).toHaveLength(0);
      expect(graph.nodes.size).toBe(0);

      // Check Layer Library status (items still exist, just unloaded)
      const item1 = layerLibrary.getItem(node1.id);
      const item2 = layerLibrary.getItem(node2.id);
      expect(item1!.canvasStatus).toBe('unloaded');
      expect(item2!.canvasStatus).toBe('unloaded');
    });

    it('should handle empty canvas', () => {
      expect(() => {
        canvasService.clearCanvas();
      }).not.toThrow();
    });
  });

  // ==================== QUERIES ====================

  describe('queries', () => {
    beforeEach(() => {
      // Add test items
      const node = layerLibrary.addItem({
        type: 'node',
        name: 'Query Test Node',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      canvasService.loadItem(node.id);
    });

    it('isLoaded() should return true for loaded items', () => {
      const items = layerLibrary.getAllItems();
      expect(items).toHaveLength(1);
      expect(canvasService.isLoaded(items[0].id)).toBe(true);
    });

    it('isLoaded() should return false for unloaded items', () => {
      const unloadedItem = layerLibrary.addItem({
        type: 'node',
        name: 'Unloaded Node',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      expect(canvasService.isLoaded(unloadedItem.id)).toBe(false);
    });

    it('getLoadedItems() should return all loaded items', () => {
      const loaded = canvasService.getLoadedItems();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].type).toBe('node');
    });

    it('getCanvasIdForLayerItem() should return canvas ID', () => {
      const items = layerLibrary.getAllItems();
      const canvasId = canvasService.getCanvasIdForLayerItem(items[0].id);
      expect(canvasId).not.toBeNull();
      expect(typeof canvasId).toBe('string');
    });

    it('getLayerIdForCanvasItem() should return layer ID', () => {
      const items = layerLibrary.getAllItems();
      const canvasId = canvasService.getCanvasIdForLayerItem(items[0].id);
      const layerId = canvasService.getLayerIdForCanvasItem(canvasId!);
      expect(layerId).toBe(items[0].id);
    });

    it('should return null for non-existent mappings', () => {
      expect(canvasService.getCanvasIdForLayerItem('non-existent')).toBeNull();
      expect(canvasService.getLayerIdForCanvasItem('non-existent')).toBeNull();
    });
  });

  // ==================== MAPPING MANAGEMENT ====================

  describe('mapping management', () => {
    it('should maintain bidirectional mapping', () => {
      const layerItem = layerLibrary.addItem({
        type: 'node',
        name: 'Mapping Test',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const canvasNode = canvasService.loadItem(layerItem.id);
      expect(canvasNode).not.toBeNull();

      // Check bidirectional mapping
      const canvasId = canvasService.getCanvasIdForLayerItem(layerItem.id);
      const layerId = canvasService.getLayerIdForCanvasItem(canvasNode!.id);

      expect(canvasId).toBe(canvasNode!.id);
      expect(layerId).toBe(layerItem.id);
    });

    it('clearMappings() should remove all mappings', () => {
      const layerItem = layerLibrary.addItem({
        type: 'node',
        name: 'Clear Mapping Test',
        metadata: { nodeType: 'AddNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      canvasService.loadItem(layerItem.id);
      expect(canvasService.getLoadedItems()).toHaveLength(1);

      canvasService.clearMappings();
      expect(canvasService.getLoadedItems()).toHaveLength(0);
    });
  });
});
