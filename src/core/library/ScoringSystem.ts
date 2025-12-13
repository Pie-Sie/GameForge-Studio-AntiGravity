import { SystemBase } from './SystemBase';
import { EntityManager } from '../ecs/EntityManager';
import { ComponentManager } from '../ecs/ComponentManager';
import { EventBus } from '../ecs/EventBus';
import { PlayerInputComponent } from './PlayerInputComponent';
import { ScoreComponent } from './ScoreComponent';
import { Entity } from '../ecs/types';

/**
 * ┌────────────────────────────────────────────────────────────────┐
 * │          EXECUTION FLOW: ScoringSystem (Event-Driven)          │
 * ├────────────────────────────────────────────────────────────────┤
 * │ ┌──────────────────────┐                                       │
 * │ │   System Init        │                                       │
 * │ └──────────┬───────────┘                                       │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ Constructor:                                             │  │
 * │ │   ├─ super([])  // No required components (event-driven)    │  │
 * │ │   ├─ Get EventBus instance                                  │  │
 * │ │   ├─ Subscribe: 'collision:detected' → handleCollision      │  │
 * │ │   └─ [DEBUG] Log: ScoringSystem initialized                 │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ [WAIT] EventBus idle... (no frame-driven logic)              │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ EVENT: 'collision:detected' published by PhysicsSystem       │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ handleCollision(payload):                                    │  │
 * │ │   ├─ Extract entityA, entityB                                │  │
 * │ │   ├─ BRANCH: Check if player + pickup collision              │  │
 * │ │   │   ├─ IF entityA is 'player' AND entityB is 'pickup':     │  │
 * │ │   │   │   ├─ Get ScoreComponent from pickup                  │  │
 * │ │   │   │   ├─ Get ScoreComponent from player                  │  │
 * │ │   │   │   ├─ player.score.points += pickup.score.points      │  │
 * │ │   │   │   ├─ EntityManager.destroyEntity(pickupId)           │  │
 * │ │   │   │   ├─ EventBus.publish('score:updated', {points})     │  │
 * │ │   │   │   └─ [DEBUG] Log: Score +X, total: Y                 │  │
 * │ │   │   └─ ELSE: Ignore collision (not scoring-relevant)       │  │
 * │ │   └─ Continue                                                │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ Return to idle state (wait for next event)                   │  │
 * │ └──────────────────────────────────────────────────────────┘  │
 * └────────────────────────────────────────────────────────────────┘
 */

declare global {
  interface Window {
    __DEBUG_LIBRARY_SYSTEM_SCORING__?: boolean;
  }
}

const DEBUG = () => window.__DEBUG_LIBRARY_SYSTEM_SCORING__ ?? false;

/**
 * @class ScoringSystem
 * @description An event-based system that handles score accumulation based on collision events.
 * It listens for collisions between a player and score-providing entities.
 * @extends SystemBase
 */
export class ScoringSystem extends SystemBase {
    private entityManager: EntityManager;
    private componentManager: ComponentManager;

    /**
     * Initializes a new instance of the ScoringSystem.
     * @param {EntityManager} entityManager - The entity manager to destroy entities.
     * @param {ComponentManager} componentManager - The component manager to access component data.
     */
    constructor(entityManager: EntityManager, componentManager: ComponentManager) {
        super([]); // This system doesn't operate on a component query in its update loop.
        this.entityManager = entityManager;
        this.componentManager = componentManager;

        EventBus.getInstance().subscribe('collision:detected', this.handleCollision);
    }

    /**
     * The update method is empty as this system is purely event-driven.
     * @param {number} deltaTime - The time elapsed since the last frame.
     */
    public update(deltaTime: number): void {
        // Event-driven, no logic needed here.
    }

    /**
     * Handles the 'collision:detected' event.
     * Checks if a player entity has collided with a pickup entity and transfers the score.
     * @private
     * @param {{ entityA: Entity, entityB: Entity }} payload - The event payload containing the two colliding entities.
     */
    private handleCollision = (payload: { entityA: Entity, entityB: Entity }): void => {
        const { entityA, entityB } = payload;

        const entityAPlayer = this.componentManager.getComponent(entityA, PlayerInputComponent);
        const entityAScore = this.componentManager.getComponent(entityA, ScoreComponent);
        const entityBScore = this.componentManager.getComponent(entityB, ScoreComponent);
        
        const entityBPlayer = this.componentManager.getComponent(entityB, PlayerInputComponent);

        let playerEntity: Entity | null = null;
        let pickupEntity: Entity | null = null;
        
        if (entityAPlayer && entityBScore) {
           playerEntity = entityA;
           pickupEntity = entityB;
        } else if (entityBPlayer && entityAScore) {
           playerEntity = entityB;
           // FIX: Corrected typo from 'a' to 'entityA'.
           pickupEntity = entityA;
        }

        if (playerEntity !== null && pickupEntity !== null) {
            const playerScore = this.componentManager.getComponent(playerEntity, ScoreComponent);
            const pickupScore = this.componentManager.getComponent(pickupEntity, ScoreComponent);

            if (playerScore && pickupScore) {
                playerScore.points += pickupScore.points;
                this.entityManager.destroyRuntimeEntity(pickupEntity);
            }
        }
    };
}