/**
 * EXECUTION FLOW (Specialized Data Node):
 * 
 *   [Node Execution]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Receive entityId input      │ → Entity ID (string or number)
 *   └──────────┬──────────────────┘   DEBUG: "[GetMaxHealthNode] EntityId: X"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get World from RuntimeContext│ → RuntimeContext.getWorld()
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Parse entityId to number    │ → parseInt(entityId, 10)
 *   └──────────┬──────────────────┘   Handles string inputs ("123" → 123)
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Get HealthComponent         │ → world.componentManager.getComponent(entityNum, HealthComponent)
 *   └──────────┬──────────────────┘   DEBUG: "[GetMaxHealthNode] HealthComponent found"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Read maxHealth property     │ → maxHP = comp.maxHealth
 *   └──────────┬──────────────────┘   Example: maxHP = 100
 *          │                         DEBUG: "[GetMaxHealthNode] Max HP: 100"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'node:state' Event  │ → EventBus.publish('node:state:<nodeId>', {value: maxHP})
 *   └──────────┬──────────────────┘   Widgets subscribe to this event
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Return {value: maxHP}       │ → Output value for ProgressBar widgets
 *   └─────────────────────────────┘
 * 
 * Key Features:
 * - Specialized Data Node for ProgressBar SEPARATE mode
 * - EventBus integration for widget updates
 * - Used by: HealthBar widgets, UI displays, combat systems
 */

import { EventBus } from '../../../ecs/EventBus';
import { RuntimeContext } from '../../../runtime/RuntimeContext';
import { HealthComponent } from '../../../library/HealthComponent';

declare global {
  interface Window {
    __DEBUG_NODE_GET_MAX_HEALTH__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_GET_MAX_HEALTH__ ?? false;

/**
 * GetMaxHealthNode
 * 
 * Gibt den MAXIMALEN HP-Wert einer Entity zurück (durch Stats/Equipment beeinflusst).
 * Für Verwendung mit ProgressBar in SEPARATE Mode.
 * 
 * Input: entityId
 * Output: value (maximaler HP-Wert)
 */
export class GetMaxHealthNode {
    id: string;
    type = 'GetMaxHealthNode';
    name = 'Get Max Health';
    description = 'Returns the maximum HP value of an entity (base + modifiers)';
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
                    name: 'Max HP',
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
        let maxHP = 0;

        if (world) {
            const entityNum = typeof entityId === 'number' ? entityId : parseInt(String(entityId), 10);
            if (!Number.isNaN(entityNum)) {
                const comp = world.componentManager.getComponent(entityNum, HealthComponent);
                if (comp) {
                    maxHP = comp.maxHealth;
                }
            }
        }

        // Emit state update event für Widget-Subscription
        const eventBus = EventBus.getInstance();
        eventBus.publish(`node:state:${this.id}`, { value: maxHP });

        return {
            value: maxHP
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
