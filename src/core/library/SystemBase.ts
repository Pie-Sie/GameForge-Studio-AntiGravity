/**
 * EXECUTION FLOW (Abstract Base Class - System Lifecycle):
 * 
 *   [System Registration]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new ConcreteSystem(         │ → Constructor: super([ComponentA, ComponentB])
 *   │   requiredComponents)       │   Stores component class references
 *   └──────────┬──────────────────┘   DEBUG: "[SystemBase] Created: ConcreteSystem"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ World.registerSystem()      │ → Adds system to World.systems[]
 *   └──────────┬──────────────────┘   Order matters (input → physics → render)
 *          │                        DEBUG: "[SystemBase] Registered"
 *          ▼
 *   [Every Frame - Game Loop]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ World.update(deltaTime)     │ → Iterates systems in registration order
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ system.update(dt, em, cm)   │ → Abstract method implemented by subclass
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Query entities with         │ → cm.getEntitiesWith(requiredComponents)
 *   │ requiredComponents          │   Returns only matching entities
 *   └──────────┬──────────────────┘   DEBUG: "[SystemBase] Processing X entities"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Process each entity         │ → Read/modify components
 *   └──────────┬──────────────────┘   Example: position.x += velocity.vx * dt
 *          │
 *          ▼
 *   [Next System in Queue]
 * 
 * Key Features:
 * - Abstract base for all game systems (MovementSystem, PhysicsSystem, etc.)
 * - requiredComponents: Declares entity filter (ECS query)
 * - update(): Template method pattern - must be implemented
 * - Provides: EntityManager, ComponentManager references
 */

import { ISystem } from '../ecs/ISystem';
import { EntityManager } from '../ecs/EntityManager';
import { ComponentManager } from '../ecs/ComponentManager';
import { ComponentClass } from '../ecs/types';
import { IComponent } from '../ecs/Component';

declare global {
  interface Window {
    __DEBUG_LIBRARY_SYSTEM_BASE__?: boolean;
    __TRIGGER_LIBRARY_SYSTEM_BASE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_SYSTEM_BASE__ ?? false;

/**
 * @abstract
 * @class SystemBase
 * @description An abstract base class for game-specific systems, providing a structured
 * template for implementing system logic. It ensures that systems declare their
 * required components and implement an update method.
 */
export abstract class SystemBase implements ISystem {
    /**
     * An array of component classes that an entity must possess for this system
     * to operate on it. This is used by the system to query for relevant entities.
     * @public
     * @readonly
     * @type {ComponentClass<IComponent>[]}
     */
    public readonly requiredComponents: ComponentClass<IComponent>[];

    /**
     * Initializes a new instance of the SystemBase class.
     * @param {ComponentClass<IComponent>[]} requiredComponents - An array of component classes that this system requires to process an entity.
     */
    protected constructor(requiredComponents: ComponentClass<IComponent>[]) {
        this.requiredComponents = requiredComponents;
    }

    /**
     * The core logic of the system, which is executed on every frame of the game loop.
     * This method must be implemented by all concrete child classes.
     * @abstract
     * @param {number} deltaTime - The time elapsed since the last frame, in seconds.
     * @param {EntityManager} entityManager - A reference to the EntityManager for entity-related operations.
     * @param {ComponentManager} componentManager - A reference to the ComponentManager for component-related operations.
     */
    public abstract update(deltaTime: number, entityManager: EntityManager, componentManager: ComponentManager): void;
}
