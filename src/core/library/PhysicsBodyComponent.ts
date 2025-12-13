/**
 * EXECUTION FLOW (Data Component - Physics Properties):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new PhysicsBodyComponent()  │ → Constructor: mass=1, friction=0.1
 *   └──────────┬──────────────────┘   DEBUG: "[PhysicsBodyComponent] Created: mass=1, friction=0.1"
 *          │
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PhysicsSystem.update()      │ → Applies friction to velocity
 *   └──────────┬──────────────────┘   velocity.vx *= (1 - friction)
 *          │                        velocity.vy *= (1 - friction)
 *          ▼                        DEBUG: "[PhysicsBodyComponent] Friction applied"
 *   ┌─────────────────────────────┐
 *   │ Apply Forces                │ → Force / mass = acceleration
 *   └──────────┬──────────────────┘   Example: push_force=10, mass=2 → accel=5
 *          │                        velocity += acceleration * deltaTime
 *          ▼                        DEBUG: "[PhysicsBodyComponent] Force applied: accel=5"
 *   ┌─────────────────────────────┐
 *   │ Collision Response          │ → Uses mass for momentum transfer
 *   └──────────┬──────────────────┘   Heavy objects (high mass) push light objects
 *          │                        Example: mass=10 vs mass=1 → light object bounces
 *          │                        DEBUG: "[PhysicsBodyComponent] Collision: mass ratio=10"
 *          ▼
 *   [Gravity Application]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PhysicsSystem.update()      │ → velocity.vy += gravity * mass * deltaTime
 *   └──────────┬──────────────────┘   Heavy objects fall faster (realistic)
 *          │                        DEBUG: "[PhysicsBodyComponent] Gravity: vy+=9.8"
 *          ▼
 *   [Terminal Velocity Check]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Clamp velocity              │ → if (speed > maxSpeed) clamp velocity
 *   └─────────────────────────────┘   friction prevents infinite acceleration
 *                                    DEBUG: "[PhysicsBodyComponent] Clamped to maxSpeed"
 * 
 * Key Features:
 * - Modified by: PhysicsSystem (indirect via velocity)
 * - Read by: PhysicsSystem (every frame)
 * - Realistic physics: Mass affects force response, friction slows movement
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_PHYSICS_BODY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_PHYSICS_BODY__ ?? false;

/**
 * @class PhysicsBodyComponent
 * @description Represents the physical properties of an entity, such as mass and friction.
 * This component is essential for any physics-based interactions and calculations.
 * Inherits from ComponentBase, providing the default `isActive` property.
 */
export class PhysicsBodyComponent extends ComponentBase {
    /**
     * The mass of the entity, affecting how it responds to forces.
     * @public
     * @type {number}
     */
    public mass: number;

    /**
     * The friction coefficient, affecting how the entity slows down over time.
     * @public
     * @type {number}
     */
    public friction: number;

    /**
     * Initializes a new instance of the PhysicsBodyComponent.
     * @param {number} [mass=1] - The initial mass of the entity. Defaults to 1.
     * @param {number} [friction=0.1] - The initial friction coefficient. Defaults to 0.1.
     */
    constructor(mass: number = 1, friction: number = 0.1) {
        super();
        this.mass = mass;
        this.friction = friction;
    }
}
