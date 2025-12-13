/*
 * EXECUTION FLOW (Phase 2.3.1 - PRODUCTION):
 *
 *   [Trigger/Entry Point]
 *          │
 *          ▼
 *   ┌──────────────────────────────┐
 *   │ Step 1: Validate Inputs      │ → DEBUG: "[CreateDropTableNode] Validating schema"
 *   └────────────┬─────────────────┘
 *                │ (Fail → Error Output)
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 2: DB Create (Appwrite) │ → DEBUG: "[CreateDropTableNode] Creating in DB"
 *   └────────────┬─────────────────┘
 *                │ (Fail → Error Output)
 *                ▼
 *   ┌──────────────────────────────┐
 *   │ Step 3: Output Result        │ → DEBUG: "[CreateDropTableNode] Success"
 *   └──────────────────────────────┘
 *
 *   [Output/Event]
 */

import { NodeBase } from '../../NodeBase';
import { ExecutionContext, ExecutionResult } from '../../IExecutable';
import { DataflowServiceRegistry } from '../../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { NodeManifest } from '../../../types/SelfManifest';
import { NodeRegistry } from '../../../services/NodeRegistry';
import { dataService } from '../../../data/dataService';
import { 
  createDefaultDropTable, 
  validateDropTableDocument,
  serializeDropTableEntries,
  type DropTableDocument,
  type DropEntry
} from '../../../data/schema/DropTable';

// ============================================================================
// ADMIN DATAFLOW DEBUG INTEGRATION (KEEP - User-Anforderung)
// ============================================================================
DataflowServiceRegistry.registerTriggerCallback('create-drop-table-node', () => {
  console.log('[CreateDropTableNode] 🎯 TRIGGERED - State Snapshot:', {
    timestamp: new Date().toISOString(),
    nodeType: 'CreateDropTableNode',
    note: 'Dataflow Debug Trigger from Admin Panel'
  });
});

export class CreateDropTableNode extends NodeBase {
  public nodeId: string;

  constructor(x: number = 0, y: number = 0) {
    super(x, y);
    this.nodeId = this.id;
    
    // Flow control
    (this as any).addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
    
    // Data inputs (updated structure for DB schema)
    (this as any).addInput({ id: 'modId', name: 'Mod ID', dataType: 'string' });
    (this as any).addInput({ id: 'tableName', name: 'Table Name', dataType: 'string' });
    (this as any).addInput({ id: 'triggerType', name: 'Trigger Type', dataType: 'string' }); // task_complete, achievement, manual
    (this as any).addInput({ id: 'entries', name: 'Drop Entries', dataType: 'any' }); // DropEntry[]
    
    // Outputs
    (this as any).addOutput({ id: 'exec_out', name: 'Done', dataType: 'flow' });
    (this as any).addOutput({ id: 'dropTableId', name: 'Table ID', dataType: 'string' });
    (this as any).addOutput({ id: 'success', name: 'Success', dataType: 'boolean' });
    (this as any).addOutput({ id: 'error', name: 'Error', dataType: 'string' });
  }

  async execute(inputs: Record<string, unknown>, context: ExecutionContext): Promise<ExecutionResult> {
    const startTime = performance.now();
    
    try {
      // === STEP 1: Validate Inputs ===
      const modId = (inputs['modId'] as string) || '';
      const tableName = (inputs['tableName'] as string) || '';
      const triggerType = (inputs['triggerType'] as string) || 'task_complete';
      const entries = (inputs['entries'] as DropEntry[]) || [];

      if (!modId || !tableName || entries.length === 0) {
        throw new Error('Missing required fields: modId, tableName, or entries');
      }

      // Create default drop table structure
      const dropTableDoc: Partial<DropTableDocument> = createDefaultDropTable(modId, tableName);
      
      // Override triggerType if provided
      if (triggerType) {
        dropTableDoc.triggerType = triggerType as any;
      }
      
      // Add entries via serialization (runtime validation)
      dropTableDoc.entries = serializeDropTableEntries(entries);

      // Validate complete document before DB write
      validateDropTableDocument(dropTableDoc);

      // === STEP 2: Database Write ===
      const createdDoc = await dataService.create<DropTableDocument>(
        'drop_tables',
        dropTableDoc as DropTableDocument
      );

      // === STEP 3: Success Output ===
      const executionTimeMs = performance.now() - startTime;
      
      return {
        outputs: {
          exec_out: true,
          dropTableId: createdDoc.tableId,
          success: true,
          error: ''
        },
        executionTimeMs
      };

    } catch (error: any) {
      console.error('[CreateDropTableNode] Execution failed:', error);
      
      const executionTimeMs = performance.now() - startTime;
      
      return {
        outputs: {
          exec_out: true, // Continue flow even on error
          dropTableId: '',
          success: false,
          error: error.message || 'Unknown error'
        },
        executionTimeMs,
        error: {
          message: error.message,
          recoverable: true
        }
      };
    }
  }
}

// ============================================================================
// NODE MANIFEST (Self-Manifest System)
// ============================================================================

export const NODE_MANIFEST: NodeManifest = {
  type: 'CreateDropTableNode',
  name: 'Create Drop Table',
  category: 'Data',
  description: 'Creates a new drop table with weighted items for the drop system.',
  ports: {
    inputs: [
      { id: 'exec_in', name: 'Execute', dataType: 'flow' },
      { id: 'tableName', name: 'Table Name', dataType: 'string' },
      { id: 'items', name: 'Items', dataType: 'any' }
    ],
    outputs: [
      { id: 'exec_out', name: 'Done', dataType: 'flow' },
      { id: 'result', name: 'Result', dataType: 'any' }
    ]
  },
  version: '1.0.0',
  author: 'GameForge Studio'
};

// Auto-Register Node
NodeRegistry.register(NODE_MANIFEST, CreateDropTableNode);
