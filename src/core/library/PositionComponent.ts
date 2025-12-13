/**
 * EXECUTION FLOW (Data Component - ECS Lifecycle):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ ComponentManager.addComponent│ → Adds PositionComponent to entity
 *   └──────────┬──────────────────┘   Constructor: new PositionComponent(x, y, z)
 *          │                        Default: (0, 0, 0)
 *          ▼                        DEBUG: "[PositionComponent] Created: {x, y, z}"
 *   ┌─────────────────────────────┐
 *   │ Store in ComponentManager   │ → components[entityId][PositionComponent]
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ MovementSystem.update()     │ → Reads position.x, position.y
 *   └──────────┬──────────────────┘   Modifies based on velocity
 *          │                        position.x += velocity.vx * deltaTime
 *          ▼                        DEBUG: "[PositionComponent] Updated: {x, y}"
 *   ┌─────────────────────────────┐
 *   │ RenderingSystem.update()    │ → Reads position for sprite rendering
 *   └──────────┬──────────────────┘   Draws sprite at (position.x, position.y)
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PhysicsSystem.update()      │ → Uses position for collision detection
 *   └──────────┬──────────────────┘   Updates position on collision
 *          │
 *          ▼
 *   [Entity Deletion]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ ComponentManager.remove()   │ → Removes component from storage
 *   └─────────────────────────────┘   Garbage collected
 *                                    DEBUG: "[PositionComponent] Destroyed"
 * 
 * Key Features:
 * - Pure data container (no logic)
 * - Used by: MovementSystem, RenderingSystem, PhysicsSystem, AIPatrolSystem
 * - ECS Pattern: Data-oriented design for cache efficiency
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_POSITION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_POSITION__ ?? false;

/**
 * @class PositionComponent
 * @description Represents the position of an entity in 3D space.
 * Inherits from ComponentBase, providing the default `isActive` property.
 * This component is fundamental for any entity that needs to have a location
 * within the game world.
 */
export class PositionComponent extends ComponentBase {
    /**
     * The x-coordinate of the entity's position.
     * @public
     * @type {number}
     */
    public x: number;

    /**
     * The y-coordinate of the entity's position.
     * @public
     * @type {number}
     */
    public y: number;

    /**
     * The z-coordinate of the entity's position.
     * This can be used for depth sorting in 2D games or for true 3D positioning.
     * @public
     * @type {number}
     */
    public z: number;

    /**
     * Initializes a new instance of the PositionComponent.
     * @param {number} [x=0] - The initial x-coordinate. Defaults to 0.
     * @param {number} [y=0] - The initial y-coordinate. Defaults to 0.
     * @param {number} [z=0] - The initial z-coordinate. Defaults to 0.
     */
    constructor(x: number = 0, y: number = 0, z: number = 0) {
        super();
        this.x = x;
        this.y = y;
        this.z = z;
    }
}
