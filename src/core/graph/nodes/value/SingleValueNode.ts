/**
 * EXECUTION FLOW (Value Node - Kontinuierliche Aktualisierung):
 * 
 *   [Graph Init]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Read Properties             │ → modId, entityId, statKey (from Inspector)
 *   └──────────┬──────────────────┘   DEBUG: "[SingleValueNode] modId:X, entityId:Y, statKey:Z"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get StatManager             │ → StatManager.getInstance()
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Fetch Stat from DB          │ → statManager.getStat(modId, entityId, statKey)
 *   └──────────┬──────────────────┘   DEBUG: "[SingleValueNode] DB Value: 75"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Set Output Value            │ → value_out = currentValue
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Subscribe to EventBus       │ → 'stat:changed' event
 *   └──────────┬──────────────────┘
 *          │
 *          └───── Wait for Stat Update
 *                         │
 *   [stat:changed Event] ←───┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Re-fetch from DB            │ → statManager.getStat(modId, entityId, statKey)
 *   └──────────┬──────────────────┘   DEBUG: "[SingleValueNode] Updated Value: 85"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Update value_out            │ → Connected nodes receive new value
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish node:value Event    │ → EventBus.publish('node:value:<nodeId>', {value})
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Value Node (NO execution ports)
 * - Continuous value updates via EventBus
 * - Database-backed stat retrieval
 * - Used by: CalculateStatNode, IfElseNode, Math Nodes
 */

import { NodeBase } from '../../NodeBase';
import { EventBus } from '../../../ecs/EventBus';
import { StatManager } from '../../../ecs/StatManager';
import type { NodeManifest } from '../../../types/SelfManifest';

declare global {
  interface Window {
    __DEBUG_NODE_SINGLE_VALUE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_SINGLE_VALUE__ ?? false;

/**
 * SingleValueNode - Holt einen einzelnen Stat-Wert aus der Database (Phase 1.3)
 * 
 * Dieser Node ist ein **Value Node** (kein Logic Node!).
 * Er hat KEINE Execution Ports (exec_in/exec_out).
 * Er liefert kontinuierlich den aktuellen Wert eines Stats.
 * 
 * Properties (Inspector):
 * - modId (string): Mod identifier (z.B. 'rpg-mod')
 * - entityId (string): Entity identifier (z.B. 'player-001')
 * - statKey (string): Stat key (z.B. 'strength', 'health')
 * 
 * Output Port:
 * - value (number): Aktueller Stat-Wert aus Database
 * 
 * EventBus Integration:
 * - Subscribed: stat:changed → Re-trigger wenn Stat sich ändert
 * - Published: node:value:<nodeId> → Benachrichtigt verbundene Nodes
 * 
 * Template Admin Workflow:
 * 1. Drag SingleValueNode auf Logic Graph Canvas
 * 2. Inspector: Setze modId, entityId, statKey
 * 3. Output Port "value" zeigt aktuellen DB-Wert
 * 4. Verbinde mit CalculateStatNode oder anderen Math Nodes
 * 
 * @category Value Nodes
 * @subcategory Database
 */
export class SingleValueNode extends NodeBase {
    
    public nodeId: string;
    
    // Properties (editable via Inspector)
    private modId: string = '';
    private entityId: string = '';
    private statKey: string = '';
    
    // Internal state
    private currentValue: number = 0;
    private statManager: StatManager | null = null;
    private statChangedCallback: ((event: any) => void) | null = null;

    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id;
        
        // Output Port: value
        this.addOutput({ 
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
     * - node:get-value:<nodeId> → Trigger manual value fetch
     * - stat:changed → Auto-update when stat changes in database
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();
        
        // Configure: Update node properties
        eventBus.subscribe(`node:configure:${this.nodeId}`, (data: any) => {
            let needsRefetch = false;

            if (data.modId !== undefined && data.modId !== this.modId) {
                this.modId = data.modId;
                this.statManager = null; // Reset StatManager
                needsRefetch = true;
            }

            if (data.entityId !== undefined && data.entityId !== this.entityId) {
                this.entityId = data.entityId;
                needsRefetch = true;
            }

            if (data.statKey !== undefined && data.statKey !== this.statKey) {
                this.statKey = data.statKey;
                needsRefetch = true;
            }

            if (needsRefetch) {
                this.setupStatSubscription();
                this.fetchValue();
            }
        });
        
        // Manual trigger: Get value
        eventBus.subscribe(`node:get-value:${this.nodeId}`, () => {
            this.fetchValue();
        });
    }

    /**
     * Setup subscription to stat:changed events
     * 
     * Subscribes to StatManager events for this specific stat.
     * When stat changes, automatically re-fetch and publish new value.
     */
    private setupStatSubscription(): void {
        const eventBus = EventBus.getInstance();

        // Unsubscribe previous subscription if exists
        if (this.statChangedCallback) {
            eventBus.unsubscribe('stat:changed', this.statChangedCallback);
            this.statChangedCallback = null;
        }

        // Only subscribe if properties are set
        if (!this.entityId || !this.statKey) {
            return;
        }

        // Create callback and store reference
        this.statChangedCallback = (event: any) => {
            // Check if this event is for our stat
            if (event.entityId === this.entityId && event.statKey === this.statKey) {
                console.log(`[SingleValueNode] Stat changed: ${this.entityId}.${this.statKey} = ${event.newValue}`);
                this.currentValue = event.newValue;
                this.publishValue();
            }
        };

        // Subscribe to stat:changed events
        eventBus.subscribe('stat:changed', this.statChangedCallback);
    }

    /**
     * Fetch stat value from database via StatManager
     * 
     * Steps:
     * 1. Get mod-scoped StatManager instance
     * 2. Call getStat(entityId, statKey)
     * 3. Update currentValue
     * 4. Publish to EventBus
     */
    private fetchValue(): void {
        // Validate properties
        if (!this.modId || !this.entityId || !this.statKey) {
            console.warn(`[SingleValueNode] Missing properties: modId=${this.modId}, entityId=${this.entityId}, statKey=${this.statKey}`);
            this.currentValue = 0;
            this.publishValue();
            return;
        }

        try {
            // Get mod-scoped StatManager
            if (!this.statManager) {
                this.statManager = StatManager.forMod(this.modId);
            }

            // Fetch stat value
            const value = this.statManager.getStat(this.entityId, this.statKey);
            this.currentValue = value;

            console.log(`[SingleValueNode] Fetched value: ${this.entityId}.${this.statKey} = ${value}`);
            this.publishValue();

        } catch (error) {
            console.error(`[SingleValueNode] Error fetching stat:`, error);
            this.currentValue = 0;
            this.publishValue();
        }
    }

    /**
     * Publish current value to EventBus
     * 
     * Event: node:value:<nodeId>
     * Data: { value: number }
     * 
     * Connected nodes can subscribe to this event to receive updates.
     */
    private publishValue(): void {
        const eventBus = EventBus.getInstance();
        eventBus.publish(`node:value:${this.nodeId}`, {
            value: this.currentValue,
            entityId: this.entityId,
            statKey: this.statKey
        });
    }

    /**
     * Get current value (for direct access)
     * 
     * @returns Current stat value
     */
    public getValue(): number {
        return this.currentValue;
    }

    /**
     * Get node properties (for Inspector display)
     * 
     * @returns Object with modId, entityId, statKey, currentValue
     */
    public getProperties(): { modId: string; entityId: string; statKey: string; currentValue: number } {
        return {
            modId: this.modId,
            entityId: this.entityId,
            statKey: this.statKey,
            currentValue: this.currentValue
        };
    }

    /**
     * Cleanup on node destroy
     */
    public destroy(): void {
        if (this.statChangedCallback) {
            const eventBus = EventBus.getInstance();
            eventBus.unsubscribe('stat:changed', this.statChangedCallback);
            this.statChangedCallback = null;
        }
    }
}

/**
 * Node Manifest for SingleValueNode
 * 
 * Defines how this node appears in the Node Library and Inspector.
 */
export const SingleValueNodeManifest: NodeManifest = {
    type: 'SingleValueNode',
    name: 'Single Value',
    description: 'Holt einen einzelnen Stat-Wert aus der Database. Aktualisiert automatisch bei Änderungen. Properties: modId, entityId, statKey.',
    category: 'Data',
    
    ports: {
        inputs: [],
        outputs: [
            {
                id: 'value',
                name: 'Value',
                dataType: 'number'
            }
        ]
    }
};
