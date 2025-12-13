/**
 * EXECUTION FLOW (Data Component - Input Mapping):
 * 
 *   [Entity Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ new PlayerInputComponent()  │ → Constructor: initialBindings Map
 *   └──────────┬──────────────────┘   Default: empty Map
 *          │                        Example: {'w': 'move_up', 's': 'move_down'}
 *          ▼                        DEBUG: "[PlayerInputComponent] Created: 4 bindings"
 *   ┌─────────────────────────────┐
 *   │ Store keyBindings Map       │ → keyBindings.set('w', 'move_up')
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   [Every Frame - Input Event]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Browser KeyDown Event       │ → User presses 'w' key
 *   └──────────┬──────────────────┘   DEBUG: "[PlayerInputComponent] Key: w"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PlayerInputSystem.update()  │ → Gets PlayerInputComponent
 *   └──────────┬──────────────────┘   Checks keyBindings.has('w')
 *          │                        action = keyBindings.get('w') → 'move_up'
 *          ▼                        DEBUG: "[PlayerInputComponent] Action: move_up"
 *   ┌─────────────────────────────┐
 *   │ Execute Action              │ → Modify VelocityComponent
 *   └──────────┬──────────────────┘   velocity.vy = -5 (move up)
 *          │
 *          ▼
 *   [KeyUp Event]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ PlayerInputSystem.update()  │ → Stops action
 *   └──────────┬──────────────────┘   velocity.vy = 0
 *          │                        DEBUG: "[PlayerInputComponent] Released: w"
 *          ▼
 *   [Runtime Rebinding (Optional)]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ UI Settings Panel           │ → User changes keybinding
 *   └──────────┬──────────────────┘   keyBindings.set('ArrowUp', 'move_up')
 *          │                        keyBindings.delete('w')
 *          │                        DEBUG: "[PlayerInputComponent] Rebind: ArrowUp → move_up"
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Save to Database            │ → Persist user preferences
 *   └─────────────────────────────┘   Load on next session
 *                                    DEBUG: "[PlayerInputComponent] Saved bindings"
 * 
 * Key Features:
 * - Modified by: UI Settings (rebinding)
 * - Read by: PlayerInputSystem (every frame)
 * - Flexible: Supports runtime keybinding changes
 */

import { ComponentBase } from './ComponentBase';

declare global {
  interface Window {
    __DEBUG_LIBRARY_PLAYER_INPUT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_PLAYER_INPUT__ ?? false;

/**
 * @class PlayerInputComponent
 * @description Manages key bindings for a player-controlled entity.
 * It maps keyboard inputs (like 'w', 'ArrowUp') to game actions (like 'move_up').
 * Inherits from ComponentBase.
 */
export class PlayerInputComponent extends ComponentBase {
    /**
     * A map where the key is the keyboard input (e.g., 'w', ' ') and the value
     * is the action to be triggered (e.g., 'move_up', 'jump').
     * @public
     * @type {Map<string, string>}
     */
    public keyBindings: Map<string, string>;

    /**
     * Initializes a new instance of the PlayerInputComponent.
     * @param {Map<string, string>} [initialBindings] - An optional map of initial key bindings.
     * Defaults to an empty map.
     */
    constructor(initialBindings: Map<string, string> = new Map()) {
        super();
        this.keyBindings = initialBindings;
    }
}
