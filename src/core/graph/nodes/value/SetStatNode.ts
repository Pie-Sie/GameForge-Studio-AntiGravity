/**
 * EXECUTION FLOW (Logic Node - Write Operation):
 * 
 *   [exec_in triggered]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive value_in            │ → New stat value (number)
 *   └──────────┬──────────────────┘   DEBUG: "[SetStatNode] Setting statKey to value: X"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Read Properties             │ → modId, entityId, statKey (from Inspector)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get StatManager             │ → StatManager.getInstance()
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Write to Database           │ → statManager.setStat(modId, entityId, statKey, value)
 *   └──────────┬──────────────────┘   Writes to Appwrite Database
 *          │                         DEBUG: "[SetStatNode] DB Write Success"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'stat:changed'      │ → EventBus.publish('stat:changed', {modId, entityId, statKey, value})
 *   └──────────┬──────────────────┘   Triggers SingleValueNode/MultiValueNode updates
 *          │                         DEBUG: "[SetStatNode] Published stat:changed"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'node:executed'     │ → EventBus.publish('node:executed:<nodeId>')
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Emit exec_out               │ → Continue execution chain
 *   └─────────────────────────────┘   DEBUG: "[SetStatNode] Execution complete"
 * 
 * Key Features:
 * - Logic Node (HAS execution ports)
 * - Writes to Appwrite Database
 * - Publishes 'stat:changed' event to notify Value Nodes
 * - Use Case: Damage systems, leveling, buff application
 */

import { NodeBase } from '../../NodeBase';
import { EventBus } from '../../../ecs/EventBus';
import { StatManager } from '../../../ecs/StatManager';
import type { NodeManifest } from '../../../types/SelfManifest';

declare global {
  interface Window {
    __DEBUG_NODE_SET_STAT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_SET_STAT__ ?? false;

/**
 * SetStatNode - Schreibt einen Stat-Wert in die Database (Phase 1.5)
 * 
 * Dieser Node ist ein **Logic Node** (KEIN Value Node!).
 * Er hat Execution Ports (exec_in/exec_out) und wird durch Logic Flow getriggert.
 * Er schreibt einen Wert in die Database und benachrichtigt andere Nodes.
 * 
 * Properties (Inspector):
 * - modId (string): Mod identifier (z.B. 'rpg-mod')
 * - entityId (string): Entity identifier (z.B. 'player-001')
 * - statKey (string): Stat key (z.B. 'strength', 'health')
 * 
 * Input Ports:
 * - exec_in (execution): Trigger zum Ausführen der Write-Operation
 * - value (number): Der zu schreibende Wert
 * 
 * Output Ports:
 * - exec_out (execution): Wird nach erfolgreichem Write getriggert
 * 
 * EventBus Integration:
 * - Subscribed: node:execute:<nodeId> → Trigger execution (write to DB)
 * - Published: stat:changed → Benachrichtigt SingleValueNode/MultiValueNode
 * - Published: node:executed:<nodeId> → Execution complete
 * 
 * Template Admin Workflow:
 * 1. Drag SetStatNode auf Logic Graph Canvas
 * 2. Inspector: Setze modId, entityId, statKey
 * 3. Verbinde "value" Input Port mit Calculation Node Output
 * 4. Verbinde "exec_in" mit vorherigem Logic Node
 * 5. Bei Execution: Wert wird in DB geschrieben → stat:changed Event
 * 
 * Use Case:
 * - Damage Calculation: CalculateStatNode → SetStatNode (update health)
 * - Leveling System: XP Gain → SetStatNode (update xp, level)
 * - Buff System: Apply Buff → SetStatNode (update stat modifier)
 * 
 * @category Logic Nodes
 * @subcategory Database
 */
export class SetStatNode extends NodeBase {
    
    public nodeId: string;
    
    // Properties (editable via Inspector)
    private modId: string = '';
    private entityId: string = '';
    private statKey: string = '';
    
    // Internal state
    private inputValue: number = 0;
    private statManager: StatManager | null = null;

    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id;
        
        // Execution Ports (Logic Node!)
        this.addInput({
            id: 'exec_in',
            name: 'Execute',
            dataType: 'execution'
        });
        
        this.addOutput({
            id: 'exec_out',
            name: 'Next',
            dataType: 'execution'
        });
        
        // Data Input Port
        this.addInput({
            id: 'value',
            name: 'Value',
            dataType: 'number'
        });

        this.setupEventListeners();
    }

    /**
     * Setup EventBus Listeners
     * 
     * Pattern:
     * - node:configure:<nodeId> → Update properties (modId, entityId, statKey)
     * - node:execute:<nodeId> → Trigger write operation
     * - node:set-input:<nodeId>:value → Set input value from connected node
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();
        
        // Configure: Update node properties
        eventBus.subscribe(`node:configure:${this.nodeId}`, (data: any) => {
            if (data.modId !== undefined) {
                this.modId = data.modId;
                this.statManager = null; // Reset StatManager
            }

            if (data.entityId !== undefined) {
                this.entityId = data.entityId;
            }

            if (data.statKey !== undefined) {
                this.statKey = data.statKey;
            }
        });
        
        // Set Input: Receive value from connected node
        eventBus.subscribe(`node:set-input:${this.nodeId}:value`, (data: any) => {
            if (data.value !== undefined) {
                this.inputValue = data.value;
            }
        });
        
        // Execute: Write to database
        eventBus.subscribe(`node:execute:${this.nodeId}`, async () => {
            await this.execute();
        });
    }

    /**
     * Execute: Write stat value to Database
     * 
     * Pattern:
     * 1. Validate properties (modId, entityId, statKey)
     * 2. Get or create StatManager for mod
     * 3. Write value via StatManager.setStat()
     * 4. Publish stat:changed Event (triggers SingleValueNode/MultiValueNode)
     * 5. Publish node:executed Event (triggers next Logic Node)
     */
    private async execute(): Promise<void> {
        const eventBus = EventBus.getInstance();
        
        // Validate properties
        if (!this.modId || !this.entityId || !this.statKey) {
            console.error(`[SetStatNode] Missing properties: modId=${this.modId}, entityId=${this.entityId}, statKey=${this.statKey}`);
            return;
        }

        try {
            // Get or create StatManager
            if (!this.statManager) {
                this.statManager = StatManager.forMod(this.modId);
            }

            // Write to database
            this.statManager.setStat(this.entityId, this.statKey, this.inputValue);
            
            // Publish stat:changed (triggers auto-update in SingleValueNode/MultiValueNode)
            eventBus.publish('stat:changed', {
                modId: this.modId,
                entityId: this.entityId,
                statKey: this.statKey,
                value: this.inputValue,
                timestamp: Date.now()
            });
            
            // Publish node:executed (triggers next logic node)
            eventBus.publish(`node:executed:${this.nodeId}`, {
                nodeId: this.nodeId,
                success: true,
                timestamp: Date.now()
            });
            
        } catch (error) {
            console.error(`[SetStatNode] Execution error:`, error);
            
            eventBus.publish(`node:executed:${this.nodeId}`, {
                nodeId: this.nodeId,
                success: false,
                error: error instanceof Error ? error.message : String(error),
                timestamp: Date.now()
            });
        }
    }

    /**
     * Get current input value (external API)
     * 
     * @returns Current input value
     */
    public getValue(): number {
        return this.inputValue;
    }

    /**
     * Get node properties (for Inspector)
     * 
     * @returns Object with modId, entityId, statKey
     */
    public getProperties(): { modId: string; entityId: string; statKey: string } {
        return {
            modId: this.modId,
            entityId: this.entityId,
            statKey: this.statKey
        };
    }

    /**
     * Cleanup on node destruction
     */
    public destroy(): void {
        const eventBus = EventBus.getInstance();
        
        // Unsubscribe from all node-specific events
        eventBus.unsubscribe(`node:configure:${this.nodeId}`, () => {});
        eventBus.unsubscribe(`node:set-input:${this.nodeId}:value`, () => {});
        eventBus.unsubscribe(`node:execute:${this.nodeId}`, () => {});

        super.destroy();
    }
}

/**
 * SetStatNode Manifest (für Node Registry)
 * 
 * Properties:
 * - modId (string): Required, Mod identifier
 * - entityId (string): Required, Entity identifier
 * - statKey (string): Required, Stat key to write
 * 
 * Inputs:
 * - exec_in (execution): Trigger execution
 * - value (number): Value to write to database
 * 
 * Outputs:
 * - exec_out (execution): Execution complete
 */
export const SetStatNodeManifest: NodeManifest = {
    type: 'SetStatNode',
    name: 'Set Stat',
    description: 'Writes a stat value to database. Triggers stat:changed event for auto-update.',
    category: 'Data',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'execution' },
            { id: 'value', name: 'Value', dataType: 'number' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Next', dataType: 'execution' }
        ]
    }
};
