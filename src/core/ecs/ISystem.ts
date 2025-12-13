/**
 * ISystem.ts - System Interface Definition
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_ISYSTEM__?: boolean;
    __TRIGGER_ISYSTEM__?: boolean;
  }
}

/**
 * EXECUTION FLOW:
 * 
 *   [GameLoop.update()]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ SystemManager.updateAll │ → Iterates registered systems
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ ISystem.update(dt,em,cm)│ → System implements this method
 *   └──────────┬──────────────┘        → dt: deltaTime (seconds)
 *          │                            → em: EntityManager (optional)
 *          ▼                            → cm: ComponentManager (optional)
 *   ┌─────────────────────────┐
 *   │ Query entities/comps    │ → System queries what it needs
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Process logic           │ → System-specific game logic
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Single update() method contract
 * - Optional EntityManager/ComponentManager params
 * - deltaTime in seconds (not ms)
 */

import { EntityManager } from './EntityManager';
import { ComponentManager } from './ComponentManager';

/**
 * @interface ISystem
 * @description Defines the contract for a system in the ECS architecture.
 * Systems contain the logic that operates on entities with specific components.
 */
export interface ISystem {
    /**
     * The update method is called by the SystemManager on every frame of the game loop.
     * @param {number} deltaTime - The time elapsed since the last frame, in seconds.
     * @param {EntityManager} [entityManager] - Optional reference to the EntityManager for querying entities.
     * @param {ComponentManager} [componentManager] - Optional reference to the ComponentManager for querying components.
     */
    update(deltaTime: number, entityManager?: EntityManager, componentManager?: ComponentManager): void;
}
