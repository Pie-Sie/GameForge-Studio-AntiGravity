/**
 * GameLoop.ts - Main Game Loop Controller
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GAME_LOOP__?: boolean;
    __TRIGGER_GAME_LOOP__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GAME_LOOP__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Starts Game]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ start()                 │ → Sets _isRunning = true
 *   └──────────┬──────────────┘        → Initializes lastTime = performance.now()
 *          │                            → Calls requestAnimationFrame(update)
 *          ▼
 *   [Every Frame (60fps target)]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ update(currentTime)     │ → Calculates deltaTime = (current - last) / 1000
 *   └──────────┬──────────────┘        → Clamps deltaTime (max 0.1s to prevent huge jumps)
 *          │                            → Calls systemManager.updateAll(deltaTime)
 *          ▼                            → Requests next frame if still running
 *   ┌─────────────────────────┐
 *   │ systemManager.updateAll │ → Executes all active systems in priority order
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ requestAnimationFrame() │ → Schedules next update() call
 *   └──────────┬──────────────┘        → Browser optimizes timing (~16.67ms for 60fps)
 *          │
 *          ▼
 *   [User Stops Game]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ stop()                  │ → Sets _isRunning = false
 *   └─────────────────────────┘        → Calls cancelAnimationFrame(animationFrameId)
 *                                       → Stops update loop
 * 
 * Key Features:
 * - Browser-native timing (requestAnimationFrame)
 * - Delta time calculation (seconds since last frame)
 * - Delta time clamping (prevents physics explosions on tab unfocus)
 * - Public isRunning getter (read-only access)
 * - Automatic stop on component unmount
 */

import { SystemManager } from './SystemManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Statische Referenz für die letzte Instanz (für Debug-Trigger)
let lastGameLoopInstance: GameLoop | null = null;

// Register trigger callback für Dataflow-Debugging
DataflowServiceRegistry.registerTriggerCallback('ecs-game-loop', () => {
    if (lastGameLoopInstance) {
        console.log('[GameLoop] 🎯 TRIGGERED - State:', {
            isRunning: lastGameLoopInstance.isRunning,
            lastTime: lastGameLoopInstance['lastTime'],
            animationFrameId: lastGameLoopInstance['animationFrameId']
        });
    } else {
        console.log('[GameLoop] 🎯 TRIGGERED - No instance available');
    }
});

/**
 * @class GameLoop
 * @description Orchestrates the main game loop using requestAnimationFrame for smooth and efficient updates.
 */
export class GameLoop {
    private systemManager: SystemManager;
    // FIX: Renamed private property `isRunning` to `_isRunning` to be used with a public getter.
    private _isRunning: boolean = false;
    private animationFrameId: number = 0;
    private lastTime: number = 0;

    /**
     * Initializes a new instance of the GameLoop.
     * @param {SystemManager} systemManager - A reference to the SystemManager.
     */
    constructor(systemManager: SystemManager) {
        if (!systemManager) {
            throw new Error("[GameLoop] SystemManager cannot be null or undefined.");
        }
        this.systemManager = systemManager;
        
        // Speichere die letzte Instanz für Debug-Zugriff
        lastGameLoopInstance = this;
    }

    // FIX: Added a public getter for 'isRunning' to allow read-only access from outside the class, which resolves the error in index.tsx.
    /**
     * Gets a value indicating whether the game loop is currently running.
     * @returns {boolean} True if the loop is running, false otherwise.
     */
    public get isRunning(): boolean {
        return this._isRunning;
    }

    /**
     * The main update method that is called on each frame by requestAnimationFrame.
     * @private
     * @param {number} currentTime - The current timestamp provided by requestAnimationFrame.
     */
    private update = (currentTime: number) => {
        if (!this._isRunning) return;

        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
    
        // Clamp deltaTime to prevent massive jumps if the tab loses focus for a long time.
        const clampedDeltaTime = Math.min(deltaTime, 0.1);
        this.systemManager.updateAll(clampedDeltaTime);
    
        this.animationFrameId = requestAnimationFrame(this.update);
    }
    
    /**
     * Starts the game loop if it is not already running.
     * It initializes the time for the first frame and requests the first animation frame.
     */
    public start(): void {
        if (this._isRunning) {
            console.warn('[GameLoop] Start called but loop is already running.');
            return;
        }
        this._isRunning = true;
        // Initialize lastTime right before the first frame request to ensure the first update call has a valid deltaTime.
        this.lastTime = performance.now();
        
        this.animationFrameId = requestAnimationFrame(this.update);
    }

    /**
     * Stops the game loop.
     */
    public stop(): void {
         if (!this._isRunning) {
            console.warn('[GameLoop] Stop called but loop is not running.');
            return;
         }
         this._isRunning = false;
         cancelAnimationFrame(this.animationFrameId);
    }
}