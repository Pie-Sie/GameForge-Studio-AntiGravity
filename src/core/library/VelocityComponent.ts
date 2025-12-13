/**
 * EXECUTION FLOW (Data Component - Movement):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new VelocityComponent(vx,vy)│ → Constructor initializes velocity
 *   └──────────┬──────────────────┘   Default: (0, 0)
 *          │                        DEBUG: "[VelocityComponent] Created: {vx, vy}"
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PlayerInputSystem.update()  │ → Modifies velocity based on input
 *   └──────────┬──────────────────┘   Example: velocity.vx = 5 (right key pressed)
 *          │                        DEBUG: "[VelocityComponent] Input: vx=5"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PhysicsSystem.update()      │ → Applies friction
 *   └──────────┬──────────────────┘   velocity.vx *= (1 - friction)
 *          │                        velocity.vy += gravity * deltaTime
 *          ▼                        DEBUG: "[VelocityComponent] Physics: {vx, vy}"
 *   ┌─────────────────────────────┐
 *   │ MovementSystem.update()     │ → Applies velocity to position
 *   └──────────┬──────────────────┘   position.x += velocity.vx * deltaTime
 *          │                        position.y += velocity.vy * deltaTime
 *          ▼                        DEBUG: "[VelocityComponent] Applied: {vx, vy}"
 *   ┌─────────────────────────────┐
 *   │ AIPatrolSystem.update()     │ → Sets velocity towards waypoint
 *   └─────────────────────────────┘   velocity.vx = direction.x * speed
 *                                    DEBUG: "[VelocityComponent] AI: {vx, vy}"
 * 
 * Key Features:
 * - Modified by: PlayerInputSystem, PhysicsSystem, AIPatrolSystem
 * - Consumed by: MovementSystem (applies to PositionComponent)
 * - Frame-dependent: Updated every frame by multiple systems
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_VELOCITY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_VELOCITY__ ?? false;

/**
 * @class VelocityComponent
 * @description Represents the velocity of an entity in 2D space.
 * Inherits from ComponentBase, providing the default `isActive` property.
 * This component is used by movement systems to update an entity's position.
 */
export class VelocityComponent extends ComponentBase {
    /**
     * The velocity of the entity on the x-axis.
     * @public
     * @type {number}
     */
    public vx: number;

    /**
     * The velocity of the entity on the y-axis.
     * @public
     * @type {number}
     */
    public vy: number;

    /**
     * Initializes a new instance of the VelocityComponent.
     * @param {number} [vx=0] - The initial velocity on the x-axis. Defaults to 0.
     * @param {number} [vy=0] - The initial velocity on the y-axis. Defaults to 0.
     */
    constructor(vx: number = 0, vy: number = 0) {
        super();
        this.vx = vx;
        this.vy = vy;
    }
}
