/**
 * DropManager Service
 * 
 * Manages Drop Tables and Roll Results for the Drop System (MASTERPLAN Phase 2.0)
 * 
 * EXECUTION FLOW:
 * 
 *   [Get Drop Table]
 *        │
 *        ▼
 *   ┌──────────────────┐
 *   │ Load from DB     │ → DEBUG: "[DropManager] Loading table X..."
 *   │ or Cache         │
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │ Roll Drop        │ → DEBUG: "[DropManager] Rolling from entries..."
 *   │ - Calc Weights   │
 *   │ - Weighted Rand  │ → DEBUG: "[DropManager] Weighted random: X.XXX"
 *   │ - Select Item    │
 *   │ - Calc Quantity  │ → DEBUG: "[DropManager] Selected item: X qty Y"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [Return Drop Result]
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { DropTableDocument, DropEntry, DropResult } from '../types/drop.types';
import { ID, Query, dataService } from '../data/dataService'; // Use centralized dataService
import {
  DropRollCompletedPayload,
  DropRollRequestedPayload,
  publishDropRollCompleted,
  publishDropRollRequested,
} from '../services/drop/DropEvents';

// Database ID handled by DataService
// const DATABASE_ID = 'gameforge-db'; // Removed, handled by DataService

// ============================================================================
// DEBUG-PFLICHT-BLOCK
// ============================================================================

declare global {
  interface Window {
    __DEBUG_DROP_MANAGER__?: boolean;
    __TRIGGER_DROP_MANAGER__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_DROP_MANAGER__ ?? false;
const TRIGGER = () => window.__TRIGGER_DROP_MANAGER__ ?? false;

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/**
 * DropManager State Snapshot (for debugging)
 */
export interface DropManagerState {
  loadedTableIds: string[];
  totalRolls: number;
  lastRollResult: DropResult | null;
  debugEnabled: boolean;
  timestamp: number;
}

// ============================================================================
// DropManager SERVICE
// ============================================================================

export class DropManager {
  private static instance: DropManager | null = null;
  private readonly SERVICE_ID = 'drop-manager';

  // Cache for frequently accessed tables
  private tableCache: Map<string, DropTableDocument> = new Map();
  private totalRolls: number = 0;
  private lastRollResult: DropResult | null = null;

  constructor() {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Constructor called`);

    // Register Trigger Callback (Passive - State Snapshot)
    DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
      this.logSnapshot('trigger-callback');
    });

    // Register Example Callback (Active - TDD Simulation)
    DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Starting Example Simulation...`);

      try {
        // A. Reset State
        this.reset();

        // B. Setup Test Data
        await this.mockInitialData();

        // C. Action: Roll from test table
        const testTableId = 'test-drop-table-001';
        const result = await this.rollDrop(testTableId);

        if (DEBUG()) {
          console.log(`[${this.SERVICE_ID}] 🧪 Roll Complete:`, result);
        }

        // D. Result is automatically dumped via triggerService
      } catch (error) {
        console.error(`[${this.SERVICE_ID}] 🧪 Example failed:`, error);
      }
    });
  }

  /**
   * Singleton pattern
   */
  public static getInstance(): DropManager {
    if (!DropManager.instance) {
      DropManager.instance = new DropManager();
    }
    return DropManager.instance;
  }

  /**
   * Get a drop table from cache or database
   */
  public async getDropTable(tableId: string): Promise<DropTableDocument | null> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Getting table: ${tableId}`);

    // Check cache first
    if (this.tableCache.has(tableId)) {
      if (DEBUG()) console.log(`[${this.SERVICE_ID}] ✓ Found in cache`);
      return this.tableCache.get(tableId) || null;
    }

    try {
      // Load from database via DataService
      const table = await dataService.getById<DropTableDocument>('DROP_TABLES', tableId);

      // Cache it
      if (table) {
        this.tableCache.set(tableId, table);
      }

      if (DEBUG()) console.log(`[${this.SERVICE_ID}] ✓ Loaded from DB and cached`);
      return table;
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] ✗ Failed to load table ${tableId}:`, error);
      return null;
    }
  }

  /**
   * List all drop tables
   */
  public async listDropTables(): Promise<DropTableDocument[]> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Listing all drop tables...`);

    try {
      const tables = await dataService.getAll<DropTableDocument>('DROP_TABLES');

      // Update cache
      tables.forEach(table => {
        this.tableCache.set(table.tableId, table);
      });

      return tables;
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] ✗ Failed to list tables:`, error);
      return [];
    }
  }

  /**
   * Create a new drop table
   */
  public async createDropTable(table: Partial<DropTableDocument>): Promise<DropTableDocument | null> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Creating table:`, table);

    try {
      const docId = table.tableId || ID.unique();
      const payload = {
        ...table,
        tableId: docId,
        updatedAt: new Date().toISOString(),
        createdAt: table.createdAt || new Date().toISOString(),
        id: docId
      };

      const newTable = await dataService.create<DropTableDocument>('DROP_TABLES', payload);

      if (newTable) {
        this.tableCache.set(newTable.tableId, newTable);
      }
      return newTable;
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] ✗ Failed to create table:`, error);
      return null;
    }
  }

  /**
   * Update an existing drop table
   */
  public async updateDropTable(tableId: string, updates: Partial<DropTableDocument>): Promise<DropTableDocument | null> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Updating table: ${tableId}`, updates);

    try {
      const payload = {
        ...updates,
        updatedAt: new Date().toISOString(),
        id: tableId
      };

      const updatedTable = await dataService.update<DropTableDocument>('DROP_TABLES', tableId, payload);

      if (updatedTable) {
        this.tableCache.set(tableId, updatedTable);
      }
      return updatedTable;
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] ✗ Failed to update table ${tableId}:`, error);
      return null;
    }
  }

  /**
   * Delete a drop table
   */
  public async deleteDropTable(tableId: string): Promise<boolean> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Deleting table: ${tableId}`);

    try {
      await dataService.delete('DROP_TABLES', tableId);
      this.tableCache.delete(tableId);
      return true;
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] ✗ Failed to delete table ${tableId}:`, error);
      return false;
    }
  }

  /**
   * Roll a drop from a drop table
   * Implements Weighted Random Selection with Pity System
   */
  public async rollDrop(tableId: string): Promise<DropResult> {
    const requestId = this.generateRequestId(tableId);

    const requestedPayload: DropRollRequestedPayload = {
      requestId,
      tableId,
      source: 'service',
      timestamp: Date.now(),
    };
    publishDropRollRequested(requestedPayload);

    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Rolling from table: ${tableId}`);
    if (TRIGGER()) this.logSnapshot('before-roll', { tableId, requestId });

    const table = await this.getDropTable(tableId);
    if (!table) {
      const failure = this.buildFailureResult(tableId, 'Table not found');
      this.lastRollResult = failure;
      publishDropRollCompleted(this.toCompletedPayload(requestId, tableId, failure));
      return failure;
    }

    // Parse entries from JSON
    let entries: DropEntry[] = [];
    try {
      entries = JSON.parse(table.entries);
    } catch (error) {
      console.error(`[${this.SERVICE_ID}] Failed to parse entries JSON:`, error);
      const failure = this.buildFailureResult(tableId, 'Invalid entries JSON');
      this.lastRollResult = failure;
      publishDropRollCompleted(this.toCompletedPayload(requestId, tableId, failure));
      return failure;
    }

    if (entries.length === 0) {
      const failure = this.buildFailureResult(tableId, 'No entries in drop table');
      this.lastRollResult = failure;
      publishDropRollCompleted(this.toCompletedPayload(requestId, tableId, failure));
      return failure;
    }

    // Perform weighted random selection
    const selectedEntry = this.weightedRandomSelect(entries);
    if (!selectedEntry) {
      const failure = this.buildFailureResult(tableId, 'Weighted selection failed');
      this.lastRollResult = failure;
      publishDropRollCompleted(this.toCompletedPayload(requestId, tableId, failure));
      return failure;
    }

    // Calculate quantity
    const quantity = Math.floor(
      Math.random() * (selectedEntry.quantity.max - selectedEntry.quantity.min + 1) +
      selectedEntry.quantity.min
    );

    const result: DropResult = {
      success: true,
      dropId: this.generateDropId(tableId),
      items: [
        {
          itemId: selectedEntry.itemId,
          quantity,
          rarity: selectedEntry.rarity,
        },
      ],
      targetModId: selectedEntry.targetModId ?? table.modId,
    };

    this.lastRollResult = result;
    this.totalRolls++;

    if (DEBUG()) {
      console.log(`[${this.SERVICE_ID}] ✓ Roll successful:`, result);
    }

    publishDropRollCompleted(this.toCompletedPayload(requestId, tableId, result));
    if (TRIGGER()) this.logSnapshot('after-roll', { tableId, requestId, result });

    return result;
  }

  /**
   * Weighted Random Selection Algorithm
   * 
   * Selects one entry based on its "chance" weight (0.0-1.0)
   * Total of all chances should be <= 1.0
   * 
   * @example
   * Entries: [
   *   { itemId: 'common', chance: 0.7 },   // 70%
   *   { itemId: 'rare', chance: 0.25 },    // 25%
   *   { itemId: 'legendary', chance: 0.05  // 5%
   * ]
   */
  private weightedRandomSelect(entries: DropEntry[]): DropEntry | null {
    if (entries.length === 0) return null;

    // Calculate cumulative weights
    const cumulativeWeights: number[] = [];
    let sum = 0;

    for (const entry of entries) {
      sum += entry.chance;
      cumulativeWeights.push(sum);
    }

    // Generate random number between 0 and sum
    const random = Math.random() * sum;

    if (DEBUG()) {
      console.log(`[${this.SERVICE_ID}] Weighted random: ${random.toFixed(4)} (sum: ${sum.toFixed(4)})`);
    }

    // Find the entry that matches the random number
    for (let i = 0; i < cumulativeWeights.length; i++) {
      if (random <= cumulativeWeights[i]) {
        const selected = entries[i];
        if (DEBUG()) {
          console.log(`[${this.SERVICE_ID}] Selected entry: ${selected.itemId} (chance: ${selected.chance})`);
        }
        return selected;
      }
    }

    // Fallback to last entry (shouldn't happen if weights are correct)
    return entries[entries.length - 1];
  }

  private toCompletedPayload(requestId: string, tableId: string, result: DropResult): DropRollCompletedPayload {
    return {
      requestId,
      tableId,
      success: result.success,
      result,
      error: result.error,
      timestamp: Date.now(),
    };
  }

  private buildFailureResult(tableId: string, error: string): DropResult {
    return {
      success: false,
      dropId: this.generateDropId(tableId),
      items: [],
      targetModId: '',
      error,
    };
  }

  private generateRequestId(tableId: string): string {
    return `${tableId || 'drop-table'}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  private generateDropId(tableId: string): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${tableId || 'drop'}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  private logSnapshot(reason: string, extra: Record<string, unknown> = {}): void {
    console.log(`[${this.SERVICE_ID}] 🎯 TRIGGERED - State Snapshot:`, {
      reason,
      ...this.getState(),
      ...extra,
    });
  }

  /**
   * Reset internal state (for testing)
   */
  private reset(): void {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Resetting state...`);
    this.tableCache.clear();
    this.totalRolls = 0;
    this.lastRollResult = null;
  }

  /**
   * Mock initial data for testing
   */
  private async mockInitialData(): Promise<void> {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Creating mock test data...`);

    // Create a test drop table in cache (not in DB)
    const testTable: DropTableDocument = {
      $id: 'test-drop-table-001',
      id: 'test-drop-table-001',
      tableId: 'test-drop-table-001',
      name: 'Test Drop Table',
      modId: 'test-mod',
      triggerType: 'task_complete',
      entries: JSON.stringify([
        { itemId: 'common-item-1', chance: 0.5, quantity: { min: 1, max: 3 } },
        { itemId: 'rare-item-1', chance: 0.35, quantity: { min: 1, max: 2 } },
        { itemId: 'legendary-item-1', chance: 0.15, quantity: { min: 1, max: 1 } },
      ]),
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.tableCache.set('test-drop-table-001', testTable);
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Mock data created`);
  }

  /**
   * Get current state for debugging
   */
  private getState(): DropManagerState {
    return {
      loadedTableIds: Array.from(this.tableCache.keys()),
      totalRolls: this.totalRolls,
      lastRollResult: this.lastRollResult,
      debugEnabled: DEBUG(),
      timestamp: Date.now(),
    };
  }

  /**
   * Clear the table cache
   */
  public clearCache(): void {
    if (DEBUG()) console.log(`[${this.SERVICE_ID}] Clearing cache...`);
    this.tableCache.clear();
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): { size: number; tableIds: string[] } {
    return {
      size: this.tableCache.size,
      tableIds: Array.from(this.tableCache.keys()),
    };
  }
}

// Export singleton instance
export const dropManager = DropManager.getInstance();

// Expose to window for E2E and Debugging
(window as any).GameForgeDropManager = dropManager;
