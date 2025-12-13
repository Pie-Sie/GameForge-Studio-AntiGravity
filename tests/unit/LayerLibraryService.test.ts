/**
 * LayerLibraryService Unit Tests
 * 
 * Tests für LayerLibraryService CRUD Operations, Persistenz und EventBus Integration.
 * 
 * @jest-environment jsdom
 */

import { LayerLibraryService } from '../../src/core/services/logicgraph/LayerLibraryService';
import type { LayerItem } from '../../src/core/services/logicgraph/types/LayerLibrary.types';

describe('LayerLibraryService', () => {
  let service: LayerLibraryService;
  const testProjectId = 'test-project-123';

  beforeEach(async () => {
    // Clear localStorage
    localStorage.clear();

    // Get fresh instance
    service = LayerLibraryService.getInstance();
    await service.initialize(testProjectId);
  });

  afterEach(() => {
    service.clear();
  });

  // ==================== INITIALIZATION ====================

  describe('initialize()', () => {
    it('should initialize service with project ID', async () => {
      expect(service.getCurrentProjectId()).toBe(testProjectId);
    });

    it('should load empty library on first init', async () => {
      const items = service.getAllItems();
      expect(items).toEqual([]);
    });
  });

  // ==================== CRUD OPERATIONS ====================

  describe('addItem()', () => {
    it('should add node item', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Test Node',
        metadata: {
          nodeType: 'AddNode',
          properties: { a: 5, b: 10 },
        },
        canvasStatus: 'unloaded',
      });

      expect(item.id).toMatch(/^layer-node-/);
      expect(item.type).toBe('node');
      expect(item.name).toBe('Test Node');
      expect(item.createdAt).toBeGreaterThan(0);
    });

    it('should add group item', () => {
      const item = service.addItem({
        type: 'group',
        name: 'Test Group',
        metadata: {
          groupData: {
            x: 100,
            y: 100,
            nodeIds: ['node-1', 'node-2'],
            width: 400,
            height: 300,
          },
        },
        canvasStatus: 'unloaded',
      });

      expect(item.id).toMatch(/^layer-group-/);
      expect(item.type).toBe('group');
    });

    it('should throw error on invalid item', () => {
      expect(() => {
        service.addItem({
          type: 'node',
          name: '',
          metadata: {} as any,
          canvasStatus: 'unloaded',
        });
      }).toThrow();
    });

    it('should auto-save after add', () => {
      service.addItem({
        type: 'node',
        name: 'Auto Save Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const key = `layerLibrary_${testProjectId}`;
      const data = localStorage.getItem(key);
      expect(data).not.toBeNull();

      const parsed = JSON.parse(data!);
      expect(parsed.items).toHaveLength(1);
    });
  });

  describe('removeItem()', () => {
    it('should remove item by ID', () => {
      const item = service.addItem({
        type: 'node',
        name: 'To Remove',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const result = service.removeItem(item.id);
      expect(result).toBe(true);

      const found = service.getItem(item.id);
      expect(found).toBeNull();
    });

    it('should return false if item not found', () => {
      const result = service.removeItem('non-existent-id');
      expect(result).toBe(false);
    });
  });

  describe('updateItem()', () => {
    it('should update item properties', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Original Name',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const updated = service.updateItem(item.id, {
        name: 'Updated Name',
        canvasStatus: 'loaded',
      });

      expect(updated).not.toBeNull();
      expect(updated!.name).toBe('Updated Name');
      expect(updated!.canvasStatus).toBe('loaded');
    });

    it('should return null if item not found', () => {
      const result = service.updateItem('non-existent-id', { name: 'Test' });
      expect(result).toBeNull();
    });

    it('should throw error on invalid update', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      expect(() => {
        service.updateItem(item.id, {
          metadata: {} as any, // Invalid metadata
        });
      }).toThrow();
    });
  });

  describe('getItem()', () => {
    it('should get item by ID', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Find Me',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const found = service.getItem(item.id);
      expect(found).not.toBeNull();
      expect(found!.name).toBe('Find Me');
    });

    it('should return null if not found', () => {
      const found = service.getItem('non-existent-id');
      expect(found).toBeNull();
    });
  });

  describe('getAllItems()', () => {
    it('should return all items', () => {
      service.addItem({
        type: 'node',
        name: 'Node 1',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      service.addItem({
        type: 'group',
        name: 'Group 1',
        metadata: { groupData: { x: 0, y: 0, nodeIds: [], width: 100, height: 100 } },
        canvasStatus: 'unloaded',
      });

      const items = service.getAllItems();
      expect(items).toHaveLength(2);
    });
  });

  // ==================== FILTERING ====================

  describe('filtering methods', () => {
    beforeEach(() => {
      service.addItem({
        type: 'node',
        name: 'Node 1',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'loaded',
      });

      service.addItem({
        type: 'node',
        name: 'Node 2',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      service.addItem({
        type: 'group',
        name: 'Group 1',
        metadata: { groupData: { x: 0, y: 0, nodeIds: [], width: 100, height: 100 } },
        canvasStatus: 'loaded',
      });
    });

    it('getNodeItems() should return only nodes', () => {
      const nodes = service.getNodeItems();
      expect(nodes).toHaveLength(2);
      expect(nodes.every((n) => n.type === 'node')).toBe(true);
    });

    it('getGroupItems() should return only groups', () => {
      const groups = service.getGroupItems();
      expect(groups).toHaveLength(1);
      expect(groups.every((g) => g.type === 'group')).toBe(true);
    });

    it('getLoadedItems() should return only loaded items', () => {
      const loaded = service.getLoadedItems();
      expect(loaded).toHaveLength(2);
      expect(loaded.every((i) => i.canvasStatus === 'loaded')).toBe(true);
    });

    it('getUnloadedItems() should return only unloaded items', () => {
      const unloaded = service.getUnloadedItems();
      expect(unloaded).toHaveLength(1);
      expect(unloaded.every((i) => i.canvasStatus === 'unloaded')).toBe(true);
    });
  });

  // ==================== CANVAS STATUS ====================

  describe('canvas status management', () => {
    it('markAsLoaded() should update status', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      service.markAsLoaded(item.id);

      const updated = service.getItem(item.id);
      expect(updated!.canvasStatus).toBe('loaded');
    });

    it('markAsUnloaded() should update status', () => {
      const item = service.addItem({
        type: 'node',
        name: 'Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'loaded',
      });

      service.markAsUnloaded(item.id);

      const updated = service.getItem(item.id);
      expect(updated!.canvasStatus).toBe('unloaded');
    });
  });

  // ==================== PERSISTENCE ====================

  describe('persistence', () => {
    it('save() should persist to localStorage', () => {
      service.addItem({
        type: 'node',
        name: 'Persist Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      const key = `layerLibrary_${testProjectId}`;
      const data = localStorage.getItem(key);
      expect(data).not.toBeNull();

      const parsed = JSON.parse(data!);
      expect(parsed.projectId).toBe(testProjectId);
      expect(parsed.items).toHaveLength(1);
    });

    it('load() should restore from localStorage', async () => {
      // Add item and save
      service.addItem({
        type: 'node',
        name: 'Load Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      // Create new service instance and load
      const newService = LayerLibraryService.getInstance();
      await newService.initialize(testProjectId);

      const items = newService.getAllItems();
      expect(items).toHaveLength(1);
      expect(items[0].name).toBe('Load Test');
    });

    it('clear() should remove all items', () => {
      service.addItem({
        type: 'node',
        name: 'Clear Test',
        metadata: { nodeType: 'TestNode', properties: {} },
        canvasStatus: 'unloaded',
      });

      service.clear();

      const items = service.getAllItems();
      expect(items).toHaveLength(0);
    });
  });
});
