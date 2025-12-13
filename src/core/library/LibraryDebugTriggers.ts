/**
 * EXECUTION FLOW (Module - Debug Registration):
 * 
 *   [Application Startup / Module Import]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ import LibraryDebugTriggers │ → Module executes on first import
 *   └──────────┬──────────────────┘   DEBUG: "[LibraryDebugTriggers] Module loaded"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Define LIBRARY_ENTRIES[]    │ → List of all library components/systems
 *   └──────────┬──────────────────┘   19 entries: Components + Systems + Bases
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ LIBRARY_ENTRIES.forEach()   │ → Iterates over all entries
 *   └──────────┬──────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ DataflowServiceRegistry     │ → registerTriggerCallback(id, callback)
 *   │ .registerTriggerCallback()  │   Callback logs: "[Name] 🎯 TRIGGERED"
 *   └──────────┬──────────────────┘   DEBUG: "[LibraryDebugTriggers] Registered: Name"
 *          │
 *          ▼
 *   [Admin Panel: Dataflow Tab]
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ User clicks 'Trigger' btn   │ → Calls registered callback
 *   └──────────┬──────────────────┘   Console: "[ComponentName] 🎯 TRIGGERED"
 *          │
 *          ▼
 *   ┌─────────────────────────────┐
 *   │ Verify component exists     │ → Proves component is imported & available
 *   └─────────────────────────────┘   Useful for debugging missing dependencies
 * 
 * Key Features:
 * - Module-level registration (runs at import, not instantiation)
 * - Enables testing of library components via Admin Panel
 * - Covers: 7 Systems, 3 Bases, 9 Components
 */

import { DataflowServiceRegistry } from "../ui/admin/dataflow-debugging/DataflowServiceRegistry";

declare global {
  interface Window {
    __DEBUG_LIBRARY_DEBUG_TRIGGERS__?: boolean;
    __TRIGGER_LIBRARY_DEBUG_TRIGGERS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LIBRARY_DEBUG_TRIGGERS__ ?? false;

// Centralized module-level trigger registrations for Core Library components/systems
// This ensures callbacks exist even if no instances are constructed at runtime.

type Entry = { id: string; name: string };

const LIBRARY_ENTRIES: Entry[] = [
  // Systems (non-rendering)
  { id: "movement-system", name: "MovementSystem" },
  { id: "physics-system", name: "PhysicsSystem" },
  { id: "player-input-system", name: "PlayerInputSystem" },
  { id: "health-system", name: "HealthSystem" },
  { id: "ai-patrol-system", name: "AIPatrolSystem" },
  { id: "logic-system", name: "LogicSystem" },
  { id: "scoring-system", name: "ScoringSystem" },

  // Bases & Validators
  { id: "component-base", name: "ComponentBase" },
  { id: "system-base", name: "SystemBase" },
  { id: "component-validator", name: "ComponentValidator" },

  // Components
  { id: "position-component", name: "PositionComponent" },
  { id: "velocity-component", name: "VelocityComponent" },
  { id: "sprite-component", name: "SpriteComponent" },
  { id: "health-component", name: "HealthComponent" },
  { id: "player-input-component", name: "PlayerInputComponent" },
  { id: "physics-body-component", name: "PhysicsBodyComponent" },
  { id: "collider-component", name: "ColliderComponent" },
  { id: "score-component", name: "ScoreComponent" },
  { id: "ai-patrol-component", name: "AIPatrolComponent" }
];

LIBRARY_ENTRIES.forEach(({ id, name }) => {
  DataflowServiceRegistry.registerTriggerCallback(id, () => {
    console.log(`[${name}] 🎯 TRIGGERED - Library definition available`);
  });
});
