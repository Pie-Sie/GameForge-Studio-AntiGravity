/**
 * EXECUTION FLOW (Data Component - Health Management):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new HealthComponent(max,cur)│ → Constructor: maxHealth=100, currentHealth=100
 *   └──────────┬──────────────────┘   DEBUG: "[HealthComponent] Created: max=100, cur=100"
 *          │
 *          ▼
 *   [Combat Event: Entity Takes Damage]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ HealthSystem.update()       │ → Processes damage events
 *   └──────────┬──────────────────┘   currentHealth -= damageAmount
 *          │                        Clamps: max(0, currentHealth)
 *          ▼                        DEBUG: "[HealthComponent] Damage: -25, cur=75"
 *   ┌─────────────────────────────┐
 *   │ Check if currentHealth <= 0 │ → Death condition
 *   └──────────┬──────────────────┘
 *          │
 *          ├──── currentHealth > 0 ────┐
 *          │                            ▼
 *          │                    ┌─────────────────────────────┐
 *          │                    │ Publish 'entity:damaged'    │
 *          │                    └─────────────────────────────┘
 *          │
 *          └──── currentHealth <= 0 ───┐
 *                                       ▼
 *                              ┌─────────────────────────────┐
 *                              │ Publish 'entity:death'      │ → Triggers death animation
 *                              └──────────┬──────────────────┘   Removes entity from world
 *                                         │                    DEBUG: "[HealthComponent] Death"
 *                                         ▼
 *                              ┌─────────────────────────────┐
 *                              │ EntityManager.deleteEntity()│
 *                              └─────────────────────────────┘
 *   [Healing Event]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ HealthSystem.update()       │ → currentHealth += healAmount
 *   └──────────┬──────────────────┘   Clamps: min(maxHealth, currentHealth)
 *          │                        DEBUG: "[HealthComponent] Heal: +20, cur=95"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ UI Update (HealthBar)       │ → GetCurrentHealthNode reads currentHealth
 *   └─────────────────────────────┘   Displays health percentage
 * 
 * Key Features:
 * - Modified by: HealthSystem (damage/heal)
 * - Read by: GetCurrentHealthNode, GetMaxHealthNode, UI widgets
 * - Event triggers: 'entity:damaged', 'entity:death'
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_HEALTH__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_HEALTH__ ?? false;

/**
 * @class HealthComponent
 * @description Represents the health of an entity, including its maximum and current health points.
 * Inherits from ComponentBase, providing the default `isActive` property.
 */
export class HealthComponent extends ComponentBase {
    /**
     * The maximum health points of the entity.
     * @public
     * @type {number}
     */
    public maxHealth: number;

    /**
     * The current health points of the entity.
     * @public
     * @type {number}
     */
    public currentHealth: number;

    /**
     * Initializes a new instance of the HealthComponent.
     * @param {number} [maxHealth=100] - The maximum health. Defaults to 100.
     * @param {number} [currentHealth] - The current health. Defaults to the value of maxHealth if not provided.
     */
    constructor(maxHealth: number = 100, currentHealth?: number) {
        super();
        this.maxHealth = maxHealth;
        this.currentHealth = currentHealth !== undefined ? currentHealth : maxHealth;
    }
}
