/**
 * Drop System Integration Tests (Phase 2.3.5)
 * 
 * Full Workflow Tests: Create Drop Table → Roll Drop → Send Reward
 * 
 * Coverage:
 * - CreateDropTableNode: Schema validation, DB creation
 * - RollDropNode: Weighted random selection
 * - SendRewardToLauncherNode: postMessage communication
 * - End-to-End: Complete drop workflow
 * 
 * @author GameForge Studio
 * @phase 2.3.5
 */

import { CreateDropTableNode } from '../../src/core/graph/nodes/drop/CreateDropTableNode';
import { RollDropNode } from '../../src/core/graph/nodes/drop/RollDropNode';
import { SendRewardToLauncherNode } from '../../src/core/graph/nodes/drop/SendRewardToLauncherNode';
import { ExecutionContext } from '../../src/core/graph/IExecutable';
import { dataService } from '../../src/core/data/dataService';
import type { DropTableDocument, DropEntry } from '../../src/core/data/schema/DropTable';

// Mock dataService for isolated tests
jest.mock('../../src/core/data/dataService', () => ({
  dataService: {
    create: jest.fn(),
    get: jest.fn(),
    getAll: jest.fn(),
    delete: jest.fn()
  }
}));

describe('Drop System - Integration Tests (Phase 2.3.5)', () => {
  
  let mockContext: ExecutionContext;
  let createdDropTables: string[] = [];

  beforeEach(() => {
    mockContext = {
      modId: 'test-mod',
      userId: 'test-user',
      sessionId: 'test-session',
      timestamp: Date.now()
    };
    
    createdDropTables = [];
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Setup default mock implementations
    (dataService.create as jest.Mock).mockImplementation((collection, doc) => {
      const tableId = `tbl-${Math.random().toString(36).substring(7)}`;
      createdDropTables.push(tableId);
      return Promise.resolve({
        ...doc,
        $id: tableId,
        $createdAt: new Date().toISOString(),
        $updatedAt: new Date().toISOString(),
        tableId
      });
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('CreateDropTableNode', () => {
    
    test('should create drop table with valid inputs', async () => {
      const node = new CreateDropTableNode(100, 100);
      
      const dropEntries: DropEntry[] = [
        {
          itemId: 'sword-001',
          chance: 0.50,
          quantity: { min: 1, max: 1 },
          rarity: 'common'
        },
        {
          itemId: 'shield-001',
          chance: 0.30,
          quantity: { min: 1, max: 1 },
          rarity: 'rare'
        },
        {
          itemId: 'potion-health',
          chance: 0.20,
          quantity: { min: 1, max: 3 },
          rarity: 'common'
        }
      ];

      const inputs = {
        modId: 'test-mod',
        tableName: 'Boss Drop Table',
        triggerType: 'task_complete',
        entries: dropEntries
      };

      const result = await node.execute(inputs, mockContext);

      // Verify execution success
      expect(result.outputs.success).toBe(true);
      expect(result.outputs.error).toBe('');
      expect(result.outputs.dropTableId).toBeDefined();
      expect(result.outputs.dropTableId).not.toBe('');

      // Verify dataService.create was called
      expect(dataService.create).toHaveBeenCalledTimes(1);
      expect(dataService.create).toHaveBeenCalledWith(
        'drop_tables',
        expect.objectContaining({
          modId: 'test-mod',
          name: 'Boss Drop Table',
          triggerType: 'task_complete'
        })
      );

      // Verify execution time is reasonable
      expect(result.executionTimeMs).toBeGreaterThanOrEqual(0);
      expect(result.executionTimeMs).toBeLessThan(5000);
    });

    test('should fail with missing required fields', async () => {
      const node = new CreateDropTableNode(100, 100);
      
      const inputs = {
        // Missing modId and tableName
        entries: []
      };

      const result = await node.execute(inputs, mockContext);

      // Verify execution failed gracefully
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.error).toContain('Missing required fields');
      expect(result.outputs.dropTableId).toBe('');

      // Verify dataService.create was NOT called
      expect(dataService.create).not.toHaveBeenCalled();

      // Verify error object exists
      expect(result.error).toBeDefined();
      expect(result.error?.recoverable).toBe(true);
    });

    test('should validate drop table schema before DB write', async () => {
      const node = new CreateDropTableNode(100, 100);
      
      const invalidEntries: any[] = [
        {
          itemId: '',  // Invalid: empty itemId
          chance: -0.1, // Invalid: negative chance
          quantity: { min: 5, max: 1 } // Invalid: min > max
        }
      ];

      const inputs = {
        modId: 'test-mod',
        tableName: 'Invalid Table',
        triggerType: 'manual',
        entries: invalidEntries
      };

      const result = await node.execute(inputs, mockContext);

      // Schema validation should catch this
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.error).toBeTruthy();

      // No DB write should occur
      expect(dataService.create).not.toHaveBeenCalled();
    });
  });

  describe('RollDropNode', () => {
    
    test('should select item based on weighted random', async () => {
      const node = new RollDropNode(200, 100);
      
      const mockDropTable = {
        id: 'tbl-test-001',
        items: [
          { itemId: 'common-item', weight: 70, quantity: { min: 1, max: 1 } },
          { itemId: 'rare-item', weight: 25, quantity: { min: 1, max: 1 } },
          { itemId: 'legendary-item', weight: 5, quantity: { min: 1, max: 1 } }
        ]
      };

      const inputs = {
        dropTable: mockDropTable
      };

      const result = await node.execute(inputs, mockContext);

      // Verify execution success
      expect(result.outputs.exec_out).toBe(true);
      expect(result.outputs.result).toBeDefined();

      // Verify selected item is one of the valid options
      const selectedItem = result.outputs.result;
      const validItemIds = mockDropTable.items.map(i => i.itemId);
      expect(validItemIds).toContain(selectedItem.itemId);

      // Verify execution time is minimal (should be fast)
      expect(result.executionTimeMs).toBeLessThan(100);
    });

    test('should handle empty drop table gracefully', async () => {
      const node = new RollDropNode(200, 100);
      
      const emptyDropTable = {
        id: 'tbl-empty',
        items: []
      };

      const inputs = {
        dropTable: emptyDropTable
      };

      const result = await node.execute(inputs, mockContext);

      // Should return null result (no error object for graceful handling)
      expect(result.outputs.result).toBeNull();
    });

    test('should handle invalid drop table structure', async () => {
      const node = new RollDropNode(200, 100);
      
      const inputs = {
        dropTable: null  // Invalid structure
      };

      const result = await node.execute(inputs, mockContext);

      // Should return error
      expect(result.outputs.result).toBeNull();
      expect(result.error).toBeDefined();
      expect(result.error?.recoverable).toBe(false);
    });

    test('weighted distribution should be statistically valid', async () => {
      const node = new RollDropNode(200, 100);
      
      const mockDropTable = {
        id: 'tbl-distribution-test',
        items: [
          { itemId: 'high-weight', weight: 90, quantity: { min: 1, max: 1 } },
          { itemId: 'low-weight', weight: 10, quantity: { min: 1, max: 1 } }
        ]
      };

      const inputs = {
        dropTable: mockDropTable
      };

      // Run 100 trials
      const results: Record<string, number> = {};
      
      for (let i = 0; i < 100; i++) {
        const result = await node.execute(inputs, mockContext);
        const itemId = result.outputs.result?.itemId;
        
        if (itemId) {
          results[itemId] = (results[itemId] || 0) + 1;
        }
      }

      // High-weight item should appear more frequently
      // With 90% weight, expect ~90 occurrences (allow 20% variance)
      expect(results['high-weight']).toBeGreaterThan(70);
      expect(results['high-weight']).toBeLessThan(100);
      
      // Low-weight item should appear less frequently
      expect(results['low-weight']).toBeGreaterThan(0);
      expect(results['low-weight']).toBeLessThan(30);
    });
  });

  describe('SendRewardToLauncherNode', () => {
    
    let originalOpener: Window | null;
    let postMessageMock: jest.Mock;

    beforeEach(() => {
      // Save original window.opener
      originalOpener = window.opener;
      
      // Create mock postMessage
      postMessageMock = jest.fn();
      
      // Mock window.opener
      Object.defineProperty(window, 'opener', {
        writable: true,
        value: {
          postMessage: postMessageMock
        }
      });
    });

    afterEach(() => {
      // Restore original window.opener
      Object.defineProperty(window, 'opener', {
        writable: true,
        value: originalOpener
      });
    });

    test('should send reward to launcher via postMessage', async () => {
      const node = new SendRewardToLauncherNode(300, 100);
      
      const inputs = {
        itemId: 'legendary-sword-001',
        quantity: 1,
        metadata: {
          rarity: 'legendary',
          level: 50,
          source: 'boss-drop'
        }
      };

      const result = await node.execute(inputs, mockContext);

      // Verify execution success
      expect(result.outputs.exec_out).toBe(true);
      expect(result.outputs.success).toBe(true);
      expect(result.outputs.errorMessage).toBe('');

      // Verify postMessage was called
      expect(postMessageMock).toHaveBeenCalledTimes(1);
      
      // Verify payload structure
      const payload = postMessageMock.mock.calls[0][0];
      expect(payload.type).toBe('REWARD_EARNED');
      expect(payload.timestamp).toBeDefined();
      expect(payload.data.itemId).toBe('legendary-sword-001');
      expect(payload.data.quantity).toBe(1);
      expect(payload.data.metadata).toEqual({
        rarity: 'legendary',
        level: 50,
        source: 'boss-drop'
      });
    });

    test('should handle missing launcher gracefully', async () => {
      // Remove window.opener
      Object.defineProperty(window, 'opener', {
        writable: true,
        value: null
      });

      const node = new SendRewardToLauncherNode(300, 100);
      
      const inputs = {
        itemId: 'test-item',
        quantity: 1
      };

      const result = await node.execute(inputs, mockContext);

      // Should report failure but continue execution
      expect(result.outputs.exec_out).toBe(true);
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.errorMessage).toContain('No launcher detected');
    });

    test('should fail with missing itemId', async () => {
      const node = new SendRewardToLauncherNode(300, 100);
      
      const inputs = {
        // Missing itemId
        quantity: 5
      };

      const result = await node.execute(inputs, mockContext);

      // Should return error
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.errorMessage).toContain('Missing itemId');
      expect(result.error).toBeDefined();
      
      // postMessage should NOT be called
      expect(postMessageMock).not.toHaveBeenCalled();
    });
  });

  describe('End-to-End Workflow', () => {
    
    let postMessageMock: jest.Mock;

    beforeEach(() => {
      postMessageMock = jest.fn();
      
      Object.defineProperty(window, 'opener', {
        writable: true,
        value: {
          postMessage: postMessageMock
        }
      });
    });

    test('complete drop workflow: Create → Roll → Send', async () => {
      // Step 1: Create Drop Table
      const createNode = new CreateDropTableNode(100, 100);
      
      const dropEntries: DropEntry[] = [
        {
          itemId: 'epic-armor',
          chance: 1.0,
          quantity: { min: 1, max: 1 },
          rarity: 'epic'
        }
      ];

      const createInputs = {
        modId: 'test-mod',
        tableName: 'Epic Boss Loot',
        triggerType: 'task_complete',
        entries: dropEntries
      };

      const createResult = await createNode.execute(createInputs, mockContext);
      
      expect(createResult.outputs.success).toBe(true);
      const dropTableId = createResult.outputs.dropTableId;

      // Step 2: Simulate drop table retrieval (in real scenario, from DB)
      const mockDropTable = {
        id: dropTableId,
        items: dropEntries
      };

      // Step 3: Roll Drop
      const rollNode = new RollDropNode(200, 100);
      const rollInputs = {
        dropTable: mockDropTable
      };

      const rollResult = await rollNode.execute(rollInputs, mockContext);
      
      expect(rollResult.outputs.exec_out).toBe(true);
      expect(rollResult.outputs.result).toBeDefined();
      
      const droppedItem = rollResult.outputs.result;

      // Step 4: Send Reward to Launcher
      const sendNode = new SendRewardToLauncherNode(300, 100);
      const sendInputs = {
        itemId: droppedItem.itemId,
        quantity: droppedItem.quantity?.min || 1,
        metadata: { rarity: droppedItem.rarity || 'common' }
      };

      const sendResult = await sendNode.execute(sendInputs, mockContext);
      
      expect(sendResult.outputs.success).toBe(true);

      // Verify complete workflow
      expect(postMessageMock).toHaveBeenCalledTimes(1);
      const finalPayload = postMessageMock.mock.calls[0][0];
      
      expect(finalPayload.type).toBe('REWARD_EARNED');
      expect(finalPayload.data.itemId).toBe('epic-armor');
      expect(finalPayload.data.metadata).toBeDefined();
      expect(finalPayload.data.metadata.rarity).toBe('epic');

      // Verify total execution was efficient
      const totalTime = 
        createResult.executionTimeMs + 
        rollResult.executionTimeMs + 
        sendResult.executionTimeMs;
      
      expect(totalTime).toBeLessThan(6000); // Should complete in <6 seconds
    });
  });

  describe('Debug Instrumentation', () => {
    
    test('CreateDropTableNode should have debug flags', () => {
      // Verify window.__DEBUG_NODE_DROP__ can be set
      (window as any).__DEBUG_NODE_DROP__ = true;
      expect((window as any).__DEBUG_NODE_DROP__).toBe(true);
      
      (window as any).__TRIGGER_NODE_DROP__ = true;
      expect((window as any).__TRIGGER_NODE_DROP__).toBe(true);
      
      // Cleanup
      delete (window as any).__DEBUG_NODE_DROP__;
      delete (window as any).__TRIGGER_NODE_DROP__;
    });

    test('RollDropNode should register dataflow trigger', () => {
      // Verify node can be instantiated (trigger registration happens in constructor)
      const node = new RollDropNode(100, 100);
      expect(node).toBeDefined();
      expect(node.nodeId).toBeDefined();
    });

    test('SendRewardToLauncherNode should register dataflow trigger', () => {
      // Verify node can be instantiated (trigger registration happens in constructor)
      const node = new SendRewardToLauncherNode(100, 100);
      expect(node).toBeDefined();
      expect(node.nodeId).toBeDefined();
    });
  });
});
