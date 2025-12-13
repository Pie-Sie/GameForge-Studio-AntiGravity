/**
 * EXECUTION FLOW (Value Node - Multiple Stats):
 * 
 *   [Graph Init]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Read statKeys[]             │ → ['strength', 'agility', 'intelligence'] (from Inspector)
 *   └──────────┬──────────────────┘   DEBUG: "[MultiValueNode] Loading 3 stats"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ For each statKey in array   │ → Fetch from StatManager
 *   └──────────┬──────────────────┘   statManager.getStat(modId, entityId, statKey)
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Create Dynamic Output Ports │ → One port per statKey
 *   └──────────┬──────────────────┘   Example: 'strength' → 75, 'agility' → 60
 *          │                         DEBUG: "[MultiValueNode] Port 'strength' = 75"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Subscribe to EventBus       │ → 'stat:changed' event
 *   └──────────┬──────────────────┘
 *          │
 *   [stat:changed Event] ←───┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Re-fetch ALL stats          │ → For each statKey in array
 *   └──────────┬──────────────────┘   DEBUG: "[MultiValueNode] Updated: strength=85"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Update ALL Output Ports     │ → Propagate changes to connected nodes
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Value Node (NO execution ports)
 * - Dynamic output ports (one per statKey)
 * - Batch stat retrieval from Database
 * - Used for: Complex formulas, character sheets, combat damage calculations
 */

import { NodeBase } from '../../NodeBase';
import { EventBus } from '../../../ecs/EventBus';
import { StatManager } from '../../../ecs/StatManager';
import type { NodeManifest } from '../../../types/SelfManifest';

declare global {
  interface Window {
    __DEBUG_NODE_MULTI_VALUE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_MULTI_VALUE__ ?? false;

/**
 * MultiValueNode - Holt mehrere Stat-Werte aus der Database (Phase 1.4)
 * 
 * Dieser Node ist ein **Value Node** (kein Logic Node!).
 * Er hat KEINE Execution Ports (exec_in/exec_out).
 * Er liefert kontinuierlich die aktuellen Werte mehrerer Stats gleichzeitig.
 * 
 * Properties (Inspector):
 * - modId (string): Mod identifier (z.B. 'rpg-mod')
 * - entityId (string): Entity identifier (z.B. 'player-001')
 * - statKeys (string[]): Array of stat keys (z.B. ['strength', 'agility', 'intelligence'])
 * 
 * Output Ports (dynamisch basierend auf statKeys):
 * - <statKey> (number): Aktueller Wert des Stats
 *   Beispiel: statKeys = ['strength', 'agility'] → 2 Output Ports: 'strength', 'agility'
 * 
 * EventBus Integration:
 * - Subscribed: stat:changed → Re-trigger wenn einer der Stats sich ändert
 * - Published: node:values:<nodeId> → Benachrichtigt verbundene Nodes (alle Werte)
 * - Published: node:value:<nodeId>:<statKey> → Einzelner Stat-Wert
 * 
 * Template Admin Workflow:
 * 1. Drag MultiValueNode auf Logic Graph Canvas
 * 2. Inspector: Setze modId, entityId
 * 3. Inspector: Füge statKeys hinzu (z.B. ['strength', 'agility', 'intelligence'])
 * 4. Output Ports erscheinen automatisch für jeden statKey
 * 5. Verbinde mit CalculateStatNode oder Math Nodes
 * 
 * Use Case:
 * - Combat Damage Formula: Hole strength + weapon_damage + crit_bonus gleichzeitig
 * - Character Sheet: Zeige multiple stats parallel (health, mana, stamina)
 * - Complex Formulas: Mehrere Stats als Input für Berechnungen
 * 
 * @category Value Nodes
 * @subcategory Database
 */
export class MultiValueNode extends NodeBase {
    
    public nodeId: string;
    
    // Properties (editable via Inspector)
    private modId: string = '';
    private entityId: string = '';
    private statKeys: string[] = [];
    
    // Internal state
    private currentValues: Map<string, number> = new Map();
    private statManager: StatManager | null = null;
    private statChangedCallback: ((event: any) => void) | null = null;

    constructor(x: number = 0, y: number = 0) {
        super(x, y);
        this.nodeId = this.id;

        this.setupEventListeners();
    }

    /**
     * Setup EventBus Listeners
     * 
     * Pattern:
     * - node:configure:<nodeId> → Update properties (modId, entityId, statKeys)
     * - node:get-values:<nodeId> → Trigger manual value fetch for all stats
     * - stat:changed → Auto-update when any stat changes in database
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

            if (data.statKeys !== undefined && Array.isArray(data.statKeys)) {
                const oldKeys = [...this.statKeys];
                this.statKeys = data.statKeys;
                
                // Update output ports if statKeys changed
                if (JSON.stringify(oldKeys) !== JSON.stringify(data.statKeys)) {
                    this.updateOutputPorts();
                    needsRefetch = true;
                }
            }

            if (needsRefetch) {
                this.setupStatSubscription();
                this.fetchAllValues();
            }
        });
        
        // Manual trigger: Get all values
        eventBus.subscribe(`node:get-values:${this.nodeId}`, () => {
            this.fetchAllValues();
        });
    }

    /**
     * Update Output Ports dynamisch basierend auf statKeys
     * 
     * Pattern:
     * - Remove alle existierenden Output Ports
     * - Add 1 Port pro statKey
     * - Port ID = statKey, Port Name = statKey (capitalized)
     */
    private updateOutputPorts(): void {
        // Remove all existing output ports
        this.outputs.clear();
        
        // Add 1 port per statKey
        for (const statKey of this.statKeys) {
            this.addOutput({
                id: statKey,
                name: statKey.charAt(0).toUpperCase() + statKey.slice(1),
                dataType: 'number'
            });
        }
    }

    /**
     * Setup Stat Subscription (Auto-Update)
     * 
     * Pattern:
     * - Subscribe to stat:changed Event
     * - Filter: nur für passende entityId UND statKey in statKeys
     * - Cleanup: unsubscribe alte Subscription
     */
    private setupStatSubscription(): void {
        const eventBus = EventBus.getInstance();
        
        // Cleanup old subscription
        if (this.statChangedCallback) {
            eventBus.unsubscribe('stat:changed', this.statChangedCallback);
        }

        // Create new callback
        this.statChangedCallback = (event: any) => {
            // Filter: Nur für unsere Entity + eines unserer Stats
            if (
                event.entityId === this.entityId && 
                this.statKeys.includes(event.statKey)
            ) {
                this.fetchSingleValue(event.statKey);
            }
        };

        // Subscribe to stat:changed
        eventBus.subscribe('stat:changed', this.statChangedCallback);
    }

    /**
     * Fetch ALL values from Database via StatManager
     * 
     * Pattern:
     * - Get StatManager für modId
     * - Batch fetch all statKeys
     * - Update currentValues Map
     * - Publish to EventBus
     */
    private async fetchAllValues(): Promise<void> {
        if (!this.modId || !this.entityId || this.statKeys.length === 0) {
            return;
        }

        // Get or create StatManager
        if (!this.statManager) {
            this.statManager = StatManager.forMod(this.modId);
        }

        // Fetch all stats
        for (const statKey of this.statKeys) {
            const value = this.statManager.getStat(this.entityId, statKey);
            this.currentValues.set(statKey, value);
        }

        // Publish to EventBus
        this.publishValues();
    }

    /**
     * Fetch SINGLE value from Database (used by auto-update)
     * 
     * @param statKey - Stat key to fetch
     */
    private async fetchSingleValue(statKey: string): Promise<void> {
        if (!this.modId || !this.entityId || !this.statKeys.includes(statKey)) {
            return;
        }

        // Get or create StatManager
        if (!this.statManager) {
            this.statManager = StatManager.forMod(this.modId);
        }

        const value = this.statManager.getStat(this.entityId, statKey);
        this.currentValues.set(statKey, value);

        // Publish single value
        this.publishSingleValue(statKey);
    }

    /**
     * Publish ALL values to EventBus
     * 
     * Pattern:
     * - node:values:<nodeId> → Alle Werte als Object
     * - node:value:<nodeId>:<statKey> → Einzelner Wert pro Port
     */
    private publishValues(): void {
        const eventBus = EventBus.getInstance();
        
        // Publish all values as object
        const valuesObject: Record<string, number> = {};
        for (const [key, value] of this.currentValues.entries()) {
            valuesObject[key] = value;
        }
        
        eventBus.publish(`node:values:${this.nodeId}`, {
            nodeId: this.nodeId,
            values: valuesObject,
            timestamp: Date.now()
        });

        // Publish each value individually
        for (const [statKey, value] of this.currentValues.entries()) {
            eventBus.publish(`node:value:${this.nodeId}:${statKey}`, {
                nodeId: this.nodeId,
                statKey,
                value,
                timestamp: Date.now()
            });
        }
    }

    /**
     * Publish SINGLE value to EventBus (auto-update)
     * 
     * @param statKey - Stat key that changed
     */
    private publishSingleValue(statKey: string): void {
        const eventBus = EventBus.getInstance();
        const value = this.currentValues.get(statKey) || 0;
        
        eventBus.publish(`node:value:${this.nodeId}:${statKey}`, {
            nodeId: this.nodeId,
            statKey,
            value,
            timestamp: Date.now()
        });

        // Also publish all values (for consistency)
        this.publishValues();
    }

    /**
     * Get all values (external API)
     * 
     * @returns Map of statKey → value
     */
    public getValues(): Map<string, number> {
        return new Map(this.currentValues);
    }

    /**
     * Get single value (external API)
     * 
     * @param statKey - Stat key to get
     * @returns Stat value or 0 if not found
     */
    public getValue(statKey: string): number {
        return this.currentValues.get(statKey) || 0;
    }

    /**
     * Get node properties (for Inspector)
     * 
     * @returns Object with modId, entityId, statKeys
     */
    public getProperties(): { modId: string; entityId: string; statKeys: string[] } {
        return {
            modId: this.modId,
            entityId: this.entityId,
            statKeys: [...this.statKeys]
        };
    }

    /**
     * Cleanup on node destruction
     */
    public destroy(): void {
        const eventBus = EventBus.getInstance();
        
        // Unsubscribe from stat:changed
        if (this.statChangedCallback) {
            eventBus.unsubscribe('stat:changed', this.statChangedCallback);
            this.statChangedCallback = null;
        }

        // Unsubscribe from node-specific events
        eventBus.unsubscribe(`node:configure:${this.nodeId}`, () => {});
        eventBus.unsubscribe(`node:get-values:${this.nodeId}`, () => {});

        super.destroy();
    }
}

/**
 * MultiValueNode Manifest (für Node Registry)
 * 
 * Properties:
 * - modId (string): Required, Mod identifier
 * - entityId (string): Required, Entity identifier
 * - statKeys (array): Required, List of stat keys to fetch
 * 
 * Outputs (dynamisch):
 * - <statKey> (number): 1 Port pro stat key
 */
export const MultiValueNodeManifest: NodeManifest = {
    type: 'MultiValueNode',
    name: 'Multi Value',
    description: 'Fetches multiple stat values from database. Outputs one port per stat key.',
    category: 'Data',
    ports: {
        inputs: [],
        outputs: [] // Dynamic: 1 output per statKey
    }
};
