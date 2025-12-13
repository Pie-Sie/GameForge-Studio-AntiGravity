/**
 * EXECUTION FLOW (Data Component - Collision Bounds):
 * 
 *   [Entity Creation] → new ColliderComponent('box', {width:50, height:50})
 *          │           DEBUG: "[ColliderComponent] Created: shape=box, size=50x50"
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PhysicsSystem.update()      │ → Broad phase: Check all entity pairs
 *   └──────────┬──────────────────┘   Narrow phase: AABB or Circle collision
 *          │                        Uses ColliderComponent.shape, size
 *          ▼                        Combines with PositionComponent (x, y)
 *   ┌─────────────────────────────┐
 *   │ Collision Detection         │ → if (overlaps) handle collision
 *   └──────────┬──────────────────┘   DEBUG: "[ColliderComponent] Collision: A ↔ B"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Publish 'collision' event   │ → OnCollisionEventNode triggers
 *   └─────────────────────────────┘   Collision response (bounce, damage)
 *                                    DEBUG: "[ColliderComponent] Event published"
 * 
 * Key Features:
 * - Read by: PhysicsSystem (collision detection)
 * - Works with: PositionComponent (for bounds calculation)
 * - Supports: 'box', 'circle' shapes (extensible)
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_COLLIDER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_COLLIDER__ ?? false;

/**
 * @interface IColliderSize
 * @description Defines the dimensions for a collider shape.
 */
export interface IColliderSize {
    width: number;
    height: number;
}

/**
 * @class ColliderComponent
 * @description Represents the collision boundary of an entity.
 * It defines the shape (e.g., 'box', 'circle') and size of the collider,
 * which is used by the physics system to detect collisions.
 * Inherits from ComponentBase.
 */
export class ColliderComponent extends ComponentBase {
    /**
     * The shape of the collider. Can be 'box', 'circle', or other custom shapes.
     * @public
     * @type {string}
     */
    public shape: string;

    /**
     * The size of the collider, typically width and height.
     * @public
     * @type {IColliderSize}
     */
    public size: IColliderSize;

    /**
     * Initializes a new instance of the ColliderComponent.
     * @param {string} [shape='box'] - The shape of the collider. Defaults to 'box'.
     * @param {IColliderSize} [size={ width: 10, height: 10 }] - The dimensions of the collider.
     */
    constructor(shape: string = 'box', size: IColliderSize = { width: 10, height: 10 }) {
        super();
        this.shape = shape;
        this.size = size;
    }
}