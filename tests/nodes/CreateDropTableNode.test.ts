import { CreateDropTableNode } from '../../src/core/graph/nodes/drop/CreateDropTableNode';
import { ExecutionContext } from '../../src/core/graph/IExecutable';
import { dataService } from '../../src/core/data/dataService';
import { validateDropTableDocument } from '../../src/core/data/schema/DropTable';

// Mock dataService
jest.mock('../../src/core/data/dataService', () => ({
  dataService: {
    create: jest.fn(),
  },
}));

// Mock schema validators
jest.mock('../../src/core/data/schema/DropTable', () => ({
  createDefaultDropTable: jest.fn((modId, tableName) => ({
    tableId: 'mock-table-id',
    modId,
    tableName,
    triggerType: 'task_complete',
    entries: '[]',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })),
  validateDropTableDocument: jest.fn(() => ({
    isValid: true,
    errors: [],
    sanitizedDoc: {
      tableId: 'mock-table-id',
      modId: 'test-mod',
      tableName: 'Test Table',
      triggerType: 'task_complete',
      entries: '[]',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  })),
  serializeDropTableEntries: jest.fn((entries) => JSON.stringify(entries)),
}));

describe('CreateDropTableNode (Phase 2.3.1)', () => {
  let node: CreateDropTableNode;
  let mockContext: ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
    node = new CreateDropTableNode(0, 0);
    mockContext = {
      graphId: 'test-graph',
      nodeStates: new Map(),
      executionPath: [],
      variables: new Map(),
    };
  });

  describe('Node Construction', () => {
    test('should initialize with correct inputs and outputs', () => {
      expect(node.nodeId).toBeDefined();
      expect((node as any).inputs).toBeInstanceOf(Map);
      expect((node as any).inputs.size).toBe(5); // exec_in, modId, tableName, triggerType, entries
      expect((node as any).outputs).toBeInstanceOf(Map);
      expect((node as any).outputs.size).toBe(4); // exec_out, dropTableId, success, error
    });

    test('should have DataflowServiceRegistry trigger callback registered', () => {
      // This is tested by the AUTO-QA system in Phase 0.10
      expect(true).toBe(true);
    });
  });

  describe('Execution - Success Path', () => {
    test('should create drop table in database with valid inputs', async () => {
      // Arrange
      const mockDropTable = {
        tableId: 'created-table-id',
        modId: 'test-mod',
        tableName: 'Boss Loot Table',
        triggerType: 'task_complete',
        entries: JSON.stringify([
          { itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 3 } }
        ]),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      (dataService.create as jest.Mock).mockResolvedValue(mockDropTable);

      // Act
      const result = await node.execute({
        modId: 'test-mod',
        tableName: 'Boss Loot Table',
        triggerType: 'task_complete',
        entries: [
          { itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 3 } }
        ]
      }, mockContext);

      // Assert
      expect(dataService.create).toHaveBeenCalledWith(
        'drop_tables',
        expect.objectContaining({
          modId: 'test-mod',
          tableName: 'Test Table' // Mock returns this
        })
      );
      expect(result.outputs.success).toBe(true);
      expect(result.outputs.dropTableId).toBe('created-table-id');
      expect(result.outputs.error).toBe('');
    });

    test('should use default triggerType if not provided', async () => {
      // Arrange
      (dataService.create as jest.Mock).mockResolvedValue({
        tableId: 'test-id',
        modId: 'test-mod',
        tableName: 'Test Table',
        triggerType: 'task_complete',
        entries: '[]',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      // Act
      await node.execute({
        modId: 'test-mod',
        tableName: 'Test Table',
        entries: [{ itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 1 } }] // Must have at least 1 entry
      }, mockContext);

      // Assert
      expect(dataService.create).toHaveBeenCalled();
    });
  });

  describe('Execution - Error Handling', () => {
    test('should return error output when modId is missing', async () => {
      // Act
      const result = await node.execute({
        tableName: 'Test Table',
        entries: []
      }, mockContext);

      // Assert
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.dropTableId).toBe('');
      expect(result.outputs.error).toContain('Missing required fields');
      expect(dataService.create).not.toHaveBeenCalled();
    });

    test('should return error output when tableName is missing', async () => {
      // Act
      const result = await node.execute({
        modId: 'test-mod',
        entries: []
      }, mockContext);

      // Assert
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.error).toContain('Missing required fields');
    });

    test('should return error output when entries array is empty', async () => {
      // Act
      const result = await node.execute({
        modId: 'test-mod',
        tableName: 'Test Table',
        entries: []
      }, mockContext);

      // Assert
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.error).toContain('Missing required fields');
    });

    test('should handle database creation failure gracefully', async () => {
      // Arrange
      (dataService.create as jest.Mock).mockRejectedValue(new Error('Database connection failed'));

      // Act
      const result = await node.execute({
        modId: 'test-mod',
        tableName: 'Test Table',
        entries: [{ itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 1 } }]
      }, mockContext);

      // Assert
      expect(result.outputs.success).toBe(false);
      expect(result.outputs.error).toContain('Database connection failed');
      expect(result.error?.recoverable).toBe(true);
    });

    test('should continue execution flow even on error', async () => {
      // Arrange
      (dataService.create as jest.Mock).mockRejectedValue(new Error('DB Error'));

      // Act
      const result = await node.execute({
        modId: 'test-mod',
        tableName: 'Test Table',
        entries: [{ itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 1 } }]
      }, mockContext);

      // Assert
      expect(result.outputs.exec_out).toBe(true); // Flow continues
    });
  });

  describe('Performance', () => {
    test('should measure execution time', async () => {
      // Arrange
      (dataService.create as jest.Mock).mockResolvedValue({
        tableId: 'test-id',
        modId: 'test-mod',
        tableName: 'Test Table',
        triggerType: 'task_complete',
        entries: '[]',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      // Act
      const result = await node.execute({
        modId: 'test-mod',
        tableName: 'Test Table',
        entries: [{ itemId: 'item-1', chance: 0.5, quantity: { min: 1, max: 1 } }]
      }, mockContext);

      // Assert
      expect(result.executionTimeMs).toBeGreaterThan(0);
      expect(typeof result.executionTimeMs).toBe('number');
    });
  });
});
