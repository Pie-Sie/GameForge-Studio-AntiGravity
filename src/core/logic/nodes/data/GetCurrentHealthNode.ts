/**
 * EXECUTION FLOW (Specialized Data Node - Current Health):
 * 
 *   [Node Execution]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive entityId            │ → Entity ID (string or number)
 *   └──────────┬──────────────────┘   DEBUG: "[GetCurrentHealthNode] EntityId: X"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get World, Parse entityId   │ → RuntimeContext.getWorld(), parseInt()
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get HealthComponent         │ → world.componentManager.getComponent(entityNum, HealthComponent)
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Read currentHealth property │ → currentHP = comp.currentHealth
 *   └──────────┬──────────────────┘   Example: currentHP = 75
 *          │                         DEBUG: "[GetCurrentHealthNode] Current HP: 75"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'node:state' Event  │ → EventBus.publish('node:state:<nodeId>', {value: currentHP})
 *   └──────────┬──────────────────┘   Used by: HealthBar, StatDisplayWidget
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Return {value: currentHP}   │ → Output for ProgressBar widgets (SEPARATE mode)
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Mirrors GetMaxHealthNode but reads currentHealth
 * - Updates in real-time when entity takes damage/heals
 * - Used with GetMaxHealthNode for ProgressBar: current/max display
 */

import { EventBus } from '../../../ecs/EventBus';
import { RuntimeContext } from '../../../runtime/RuntimeContext';
import { HealthComponent } from '../../../library/HealthComponent';

declare global {
  interface Window {
    __DEBUG_NODE_GET_CURRENT_HEALTH__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_GET_CURRENT_HEALTH__ ?? false;

/**
 * GetCurrentHealthNode
 * 
 * Gibt den AKTUELLEN HP-Wert einer Entity zurück.
 * Für Verwendung mit ProgressBar in SEPARATE Mode.
 * 
 * Input: entityId
 * Output: value (aktueller HP-Wert)
 */
export class GetCurrentHealthNode {
    id: string;
    type = 'GetCurrentHealthNode';
    name = 'Get Current Health';
    description = 'Returns the current HP value of an entity';
    position: { x: number; y: number };
    ports: {
        inputs: { id: string; name: string; dataType: string; value: any }[];
        outputs: { id: string; name: string; dataType: string; value: any }[];
    };
    config: Record<string, any>;

    constructor(id: string, position: { x: number; y: number }) {
        this.id = id;
        this.position = position;
        this.config = {};

        this.ports = {
            inputs: [
                {
                    id: 'entityId',
                    name: 'Entity ID',
                    dataType: 'string',
                    value: ''
                }
            ],
            outputs: [
                {
                    id: 'value',
                    name: 'Current HP',
                    dataType: 'number',
                    value: 0
                }
            ]
        };
    }

    async execute(inputs: Record<string, any>): Promise<Record<string, any>> {
        // FIX: Use nullish coalescing to handle entityId = 0 correctly
        const entityId = inputs.entityId ?? '';
        const world = RuntimeContext.getWorld();
        let currentHP = 0;

        if (world) {
            const entityNum = typeof entityId === 'number' ? entityId : parseInt(String(entityId), 10);
            if (!Number.isNaN(entityNum)) {
                const comp = world.componentManager.getComponent(entityNum, HealthComponent);
                if (comp) {
                    currentHP = comp.currentHealth;
                }
            }
        }

        // Emit state update event für Widget-Subscription
        const eventBus = EventBus.getInstance();
        eventBus.publish(`node:state:${this.id}`, { value: currentHP });

        return {
            value: currentHP
        };
    }

    getInputValue(portId: string): any {
        const port = this.ports.inputs.find(p => p.id === portId);
        return port?.value;
    }

    setInputValue(portId: string, value: any): void {
        const port = this.ports.inputs.find(p => p.id === portId);
        if (port) {
            port.value = value;
        }
    }

    getOutputValue(portId: string): any {
        const port = this.ports.outputs.find(p => p.id === portId);
        return port?.value;
    }

    setOutputValue(portId: string, value: any): void {
        const port = this.ports.outputs.find(p => p.id === portId);
        if (port) {
            port.value = value;
        }
    }
}
