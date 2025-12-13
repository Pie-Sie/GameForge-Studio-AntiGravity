/**
 * Component.ts - Base Component Interface
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_COMPONENT__?: boolean;
    __TRIGGER_COMPONENT__?: boolean;
  }
}

/**
 * EXECUTION FLOW:
 * 
 *   [System queries entities]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ ComponentManager.get()  │ → Returns IComponent instance
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Check isActive flag     │ → Systems skip inactive components
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Read/Write properties   │ → Direct property access on component
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - isActive flag for enable/disable logic
 * - Pure data container (no methods required)
 * - Type-safe via ComponentClass<T> in types.ts
 */

/**
 * Base interface for all components.
 * Components are data containers that add properties to entities.
 */
export interface IComponent {
    /**
     * A flag indicating whether the component is currently active and should be processed by systems.
     */
    isActive: boolean;
}
