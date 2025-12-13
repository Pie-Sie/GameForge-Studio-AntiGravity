/**
 * Stat.types.ts
 * Type definitions for the Stat System (Task 270)
 * 
 * Defines interfaces for:
 * - Stat (entity stat with base value, modifiers, calculated final value)
 * - StatModifier (temporary or permanent stat changes from equipment, buffs, etc.)
 * - StatDefinition (stat metadata: display name, category, constraints)
 * - StatChangeEvent (EventBus payload for stat updates)
 * - StatCalculationResult (debugging info for stat calculations)
 */

/**
 * Stat - Represents a single stat on an entity
 * 
 * Example:
 * ```
 * {
 *   entityId: 'character-123',
 *   key: 'health',
 *   baseValue: 100,
 *   finalValue: 150, // After +50 from equipment
 *   modifiers: [{ id: 'sword-123', type: 'flat', value: 50, ... }],
 *   min: 0,
 *   max: 999
 * }
 * ```
 */
export interface Stat {
    /** Entity ID this stat belongs to */
    entityId: string;
    
    /** Stat key (e.g., 'health', 'mana', 'strength') */
    key: string;
    
    /** Base value before modifiers */
    baseValue: number;
    
    /** Calculated final value after applying all modifiers */
    finalValue: number;
    
    /** Minimum allowed value (clamping) */
    min?: number;
    
    /** Maximum allowed value (clamping) */
    max?: number;
    
    /** Whether this stat is derived from others (e.g., maxHealth = stamina * 10) */
    isDerived: boolean;
    
    /** Formula for derived stats (e.g., "stamina * 10") */
    derivedFormula?: string;
    
    /** Active modifiers affecting this stat */
    modifiers: StatModifier[];
    
    /** When the final value was last calculated */
    lastCalculated: Date;
}

/**
 * StatModifier - Temporary or permanent change to a stat
 * 
 * Types:
 * - flat: Add/subtract fixed value (e.g., +10 strength from sword)
 * - percentage: Add percentage of base value (e.g., +20% health from buff)
 * - multiplicative: Multiply final value (e.g., ×1.5 damage from critical hit)
 * 
 * Priority determines application order (1-100, higher = later):
 * - Flat modifiers: Priority 1-33
 * - Percentage modifiers: Priority 34-66
 * - Multiplicative modifiers: Priority 67-100
 * 
 * Example:
 * ```
 * {
 *   id: 'equipment:sword-123',
 *   source: 'equipment:sword',
 *   type: 'flat',
 *   value: 10,
 *   priority: 10,
 *   expiresAt: null // Permanent
 * }
 * ```
 */
export interface StatModifier {
    /** Unique modifier ID */
    id: string;
    
    /** Source identifier (e.g., 'equipment:sword', 'buff:strength', 'skill:passive') */
    source: string;
    
    /** Modifier type */
    type: 'flat' | 'percentage' | 'multiplicative';
    
    /** Modifier value (flat: absolute, percentage: 0-100, multiplicative: 0-10) */
    value: number;
    
    /** Application priority (1-100, higher = applied later) */
    priority: number;
    
    /** When this modifier expires (null = permanent) */
    expiresAt?: Date | null;
}

/**
 * StatDefinition - Metadata for a stat type
 * 
 * Registered once, used for all entities with this stat.
 * 
 * Example:
 * ```
 * {
 *   key: 'health',
 *   displayName: 'Health Points',
 *   description: 'Amount of damage you can take before dying',
 *   defaultValue: 100,
 *   min: 0,
 *   max: 999,
 *   category: 'resource',
 *   icon: '❤️'
 * }
 * ```
 */
export interface StatDefinition {
    /** Stat key (unique identifier) */
    key: string;
    
    /** Display name for UI */
    displayName: string;
    
    /** Description for tooltips */
    description: string;
    
    /** Default value for new entities */
    defaultValue: number;
    
    /** Minimum allowed value */
    min?: number;
    
    /** Maximum allowed value */
    max?: number;
    
    /** Whether this stat is derived from others */
    isDerived: boolean;
    
    /** Formula for derived stats */
    derivedFormula?: string;
    
    /** Stat category for organization */
    category: 'combat' | 'resource' | 'attribute' | 'custom';
    
    /** Icon for UI (emoji or image path) */
    icon?: string;
}

/**
 * StatChangeEvent - EventBus payload for stat changes
 * 
 * Emitted by StatManager when a stat value changes.
 * Event: 'stat:changed'
 * 
 * Example:
 * ```
 * {
 *   entityId: 'character-123',
 *   statKey: 'health',
 *   oldValue: 100,
 *   newValue: 150,
 *   source: 'equipment',
 *   timestamp: new Date()
 * }
 * ```
 */
export interface StatChangeEvent {
    /** Entity ID */
    entityId: string;
    
    /** Stat key that changed */
    statKey: string;
    
    /** Previous final value */
    oldValue: number;
    
    /** New final value */
    newValue: number;
    
    /** Change source (e.g., 'equipment', 'buff', 'manual') */
    source: string;
    
    /** When the change occurred */
    timestamp: Date;
}

/**
 * StatCalculationResult - Detailed stat calculation info
 * 
 * Used for debugging and UI tooltips.
 * 
 * Example:
 * ```
 * {
 *   baseValue: 100,
 *   finalValue: 150,
 *   modifiers: [{ id: 'sword', type: 'flat', value: 50, ... }],
 *   calculationSteps: [
 *     'Base: 100',
 *     '+50 (flat, equipment:sword)',
 *     'Final: 150'
 *   ]
 * }
 * ```
 */
export interface StatCalculationResult {
    /** Base value before modifiers */
    baseValue: number;
    
    /** Final calculated value */
    finalValue: number;
    
    /** Number of modifiers applied (for StatCalculator) */
    modifiersApplied?: number;
    
    /** Modifiers applied (for StatManager - optional) */
    modifiers?: StatModifier[];
    
    /** Step-by-step calculation breakdown */
    calculationSteps: string[];
}

/**
 * SetStatInput - Input for StatManager.setStat()
 */
export interface SetStatInput {
    entityId: string;
    statKey: string;
    value: number;
    source?: string;
}

/**
 * AddModifierInput - Input for StatManager.addModifier()
 */
export interface AddModifierInput {
    entityId: string;
    statKey: string;
    modifier: StatModifier;
}

/**
 * RemoveModifierInput - Input for StatManager.removeModifier()
 */
export interface RemoveModifierInput {
    entityId: string;
    statKey: string;
    modifierId: string;
}

// ==================== DERIVED STATS (Task 275) ====================

/**
 * DerivedStatDefinition - Extended StatDefinition for derived stats
 * 
 * Derived stats are calculated from other stats using formulas.
 * 
 * Example:
 * ```
 * {
 *   key: 'health',
 *   displayName: 'Health Points',
 *   formula: '${stamina} * 10',
 *   dependencies: ['stamina'],
 *   isDerived: true,
 *   defaultValue: 100,
 *   // ... other StatDefinition fields
 * }
 * ```
 */
export interface DerivedStatDefinition extends StatDefinition {
    /** Always true for derived stats */
    isDerived: true;
    
    /** Formula string (e.g., "${stamina} * 10") */
    formula: string;
    
    /** Stat keys this derived stat depends on */
    dependencies: string[];
}

/**
 * FormulaContext - Context for formula evaluation
 * 
 * Provides:
 * - Current stat values
 * - Math functions (max, min, floor, ceil, round, abs, sqrt)
 * 
 * Example:
 * ```
 * {
 *   stats: { stamina: 10, strength: 15 },
 *   functions: { max: Math.max, min: Math.min, ... }
 * }
 * ```
 */
export interface FormulaContext {
    /** Current stat values (statKey → value) */
    stats: Record<string, number>;
    
    /** Available math functions */
    functions: Record<string, Function>;
}
