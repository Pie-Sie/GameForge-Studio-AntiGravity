import { SystemBase } from './SystemBase';
import { EventBus } from '../ecs/EventBus';
import { GraphInterpreter } from '../graph/GraphInterpreter';
import { Graph } from '../graph/Graph';

/**
 * ┌────────────────────────────────────────────────────────────────┐
 * │            EXECUTION FLOW: LogicSystem (Event-Driven)          │
 * ├────────────────────────────────────────────────────────────────┤
 * │ ┌──────────────────────┐                                       │
 * │ │   System Init        │                                       │
 * │ └──────────┬───────────┘                                       │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ Constructor:                                             │  │
 * │ │   ├─ super([])  // No required components (event-driven)    │  │
 * │ │   ├─ Get EventBus instance                                  │  │
 * │ │   ├─ Get GraphInterpreter instance                          │  │
 * │ │   ├─ Subscribe: 'collision:detected' → handleCollision      │  │
 * │ │   └─ [DEBUG] Log: LogicSystem initialized                   │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ [WAIT] EventBus idle... (no frame-driven logic)              │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ EVENT: 'collision:detected' published                        │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ handleCollision(payload):                                    │  │
 * │ │   ├─ Extract entityA, entityB from payload                   │  │
 * │ │   ├─ [DEBUG] Log: Collision event received                   │  │
 * │ │   ├─ Call GraphInterpreter.executeEvent('OnCollision', {     │  │
 * │ │   │     entityA, entityB, ...payload                         │  │
 * │ │   │   })                                                     │  │
 * │ │   ├─ GraphInterpreter triggers OnCollisionEventNode          │  │
 * │ │   └─ [DEBUG] Log: Graph execution complete                   │  │
 * │ └──────────┬───────────────────────────────────────────────┘  │
 * │            ▼                                                    │
 * │ ┌──────────────────────────────────────────────────────────┐  │
 * │ │ Return to idle state (wait for next event)                   │  │
 * │ └──────────────────────────────────────────────────────────┘  │
 * └────────────────────────────────────────────────────────────────┘
 */

declare global {
    interface Window {
        __DEBUG_LIBRARY_SYSTEM_LOGIC__?: boolean;
    }
}

const DEBUG = () => window.__DEBUG_LIBRARY_SYSTEM_LOGIC__ ?? false;

/**
 * @class LogicSystem
 * @description Acts as the bridge between the core ECS EventBus and the GraphInterpreter.
 * It listens for global game events and triggers the execution of the logic graph.
 * @extends SystemBase
 */
export class LogicSystem extends SystemBase {
    private interpreter: GraphInterpreter;
    private graph: Graph;

    /**
     * Initializes a new instance of the LogicSystem.
     * @param {Graph} graph - The main logic graph.
     * @param {GraphInterpreter} interpreter - The runtime interpreter for the graph.
     */
    constructor(graph: Graph, interpreter: GraphInterpreter) {
        super([]); // This system is purely event-driven.
        this.graph = graph;
        this.interpreter = interpreter;
        this.subscribeToEvents();
    }

    /**
     * Subscribes to relevant game events from the EventBus.
     * @private
     */
    private subscribeToEvents(): void {
        const eventBus = EventBus.getInstance();
        eventBus.subscribe('collision:detected', this.handleCollision);
        eventBus.subscribe('game:start', this.handleGameStart);
        // Future subscriptions (e.g., for key presses) will go here.
    }

    private handleGameStart = (): void => {
        this.interpreter.executeEvent('OnStart', {});
    };

    /**
     * The update method is empty as this system is purely event-driven.
     */
    public update(): void {
        // No logic needed here.
    }

    private handleCollision = (payload: { entityA: number, entityB: number }): void => {
        // Map the ECS event to the graph interpreter's execution method.
        this.interpreter.executeEvent('OnCollision', payload);
    };
}