/**
 * EXECUTION FLOW (Data Component - AI Behavior):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new AIPatrolComponent()     │ → waypoints=[{x:0,y:0}, {x:100,y:0}], speed=2
 *   └──────────┬──────────────────┘   currentWaypointIndex=0
 *          │                        DEBUG: "[AIPatrolComponent] Created: 2 waypoints"
 *          ▼
 *   [Every Frame]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ AIPatrolSystem.update()     │ → Reads currentWaypointIndex
 *   └──────────┬──────────────────┘   target = waypoints[currentWaypointIndex]
 *          │                        DEBUG: "[AIPatrolComponent] Target waypoint: {x,y}"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Calculate direction vector  │ → dir = (target - position) / distance
 *   └──────────┬──────────────────┘   velocity = dir * speed
 *          │                        DEBUG: "[AIPatrolComponent] Moving to waypoint"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Check if reached waypoint   │ → if (distance < threshold)
 *   └──────────┬──────────────────┘   currentWaypointIndex++
 *          │                        if (index >= waypoints.length) index = 0
 *          ▼                        DEBUG: "[AIPatrolComponent] Reached waypoint, next: X"
 *   ┌─────────────────────────────┐
 *   │ Loop or Reverse (Optional)  │ → Depends on patrol mode
 *   └─────────────────────────────┘   Loop: 0→1→2→0 | Reverse: 0→1→2→1→0
 *                                    DEBUG: "[AIPatrolComponent] Patrol mode: loop"
 * 
 * Key Features:
 * - Modified by: AIPatrolSystem (currentWaypointIndex)
 * - Read by: AIPatrolSystem (every frame)
 * - Works with: VelocityComponent (sets velocity towards waypoint)
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_AI_PATROL__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_AI_PATROL__ ?? false;

/**
 * @interface IWaypoint
 * @description Defines the structure for a single waypoint with x and y coordinates.
 */
export interface IWaypoint {
    x: number;
    y: number;
}

/**
 * @class AIPatrolComponent
 * @description Manages AI patrolling behavior for an entity.
 * It defines a series of waypoints for the entity to follow and the speed at which it moves.
 * Inherits from ComponentBase.
 */
export class AIPatrolComponent extends ComponentBase {
    /**
     * An array of waypoints that define the patrol path for the AI entity.
     * Each waypoint is an object with x and y coordinates.
     * @public
     * @type {IWaypoint[]}
     */
    public waypoints: IWaypoint[];

    /**
     * The speed at which the AI entity moves between waypoints.
     * @public
     * @type {number}
     */
    public speed: number;
    
    /**
     * The index of the current waypoint in the waypoints array that the entity is moving towards.
     * @public
     * @type {number}
     */
    public currentWaypointIndex: number;


    /**
     * Initializes a new instance of the AIPatrolComponent.
     * @param {IWaypoint[]} [waypoints=[]] - The initial array of waypoints. Defaults to an empty array.
     * @param {number} [speed=1] - The movement speed of the AI. Defaults to 1.
     */
    constructor(waypoints: IWaypoint[] = [], speed: number = 1) {
        super();
        this.waypoints = waypoints;
        this.speed = speed;
        this.currentWaypointIndex = 0;
    }
}