/**
 * StatCalculator.ts
 * Pure Function Class for Stat Calculations (Extracted from StatManager.ts)
 * 
 * EXECUTION FLOW:
 * 
 *   [Input: base, modifiers, limits]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Filter expired mods     │
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ Sort by priority        │
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ Apply FLAT modifiers    │ → +10, +50, etc.
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ Apply PERCENTAGE mods   │ → +20% of base
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ Apply MULTIPLICATIVE    │ → ×1.5, ×2.0
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ Clamp to min/max        │
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   [Output: finalValue + calculationSteps]
 * 
 * Purpose:
 * - Pure calculation logic, completely stateless
 * - Zero external dependencies (no EventBus, no Manager)
 * - Perfect for unit testing
 * - Extracted from StatManager.recalculateStat()
 * 
 * Testability:
 * - Static methods only
 * - Deterministic: same input → same output
 * - No side effects
 */

import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { StatModifier, StatCalculationResult } from '../types/Stat.types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_STAT_CALCULATOR__?: boolean;
    __TRIGGER_STAT_CALCULATOR__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_STAT_CALCULATOR__ ?? false;

// ==========================================
// TYPES
// ==========================================
export interface StatLimits {
    min?: number;
    max?: number;
}

export interface CalculationOptions {
    /** Reference date for expiry checks (default: now) */
    referenceDate?: Date;
    /** Round result to N decimal places (default: 2) */
    decimalPlaces?: number;
}

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// ==========================================
DataflowServiceRegistry.registerTriggerCallback('ecs-stat-calculator', () => {
    console.log('[StatCalculator] 🎯 TRIGGERED - Module State:', {
        timestamp: new Date().toISOString(),
        moduleLoaded: true,
        isStateless: true,
        description: 'Pure function class - no instance state',
        availableMethods: ['calculate', 'filterExpiredModifiers', 'sortByPriority']
    });
});

DataflowServiceRegistry.registerExampleCallback('ecs-stat-calculator', async () => {
    console.log('[StatCalculator] 🧪 EXAMPLE FLOW - Stat Calculation Demo');
    
    // Step 1: Simple calculation (base only)
    const result1 = StatCalculator.calculate(100, [], {});
    console.log('[StatCalculator] 🧪 Step 1: Base only (100):', result1);
    
    // Step 2: With flat modifier
    const result2 = StatCalculator.calculate(100, [
        { id: 'sword', source: 'equipment:sword', type: 'flat', value: 50, priority: 10 }
    ], {});
    console.log('[StatCalculator] 🧪 Step 2: +50 flat (100 + 50 = 150):', result2);
    
    // Step 3: With percentage modifier
    const result3 = StatCalculator.calculate(100, [
        { id: 'buff', source: 'buff:strength', type: 'percentage', value: 20, priority: 50 }
    ], {});
    console.log('[StatCalculator] 🧪 Step 3: +20% (100 + 20 = 120):', result3);
    
    // Step 4: Combined modifiers
    const result4 = StatCalculator.calculate(100, [
        { id: 'sword', source: 'equipment:sword', type: 'flat', value: 50, priority: 10 },
        { id: 'buff', source: 'buff:strength', type: 'percentage', value: 20, priority: 50 },
        { id: 'crit', source: 'skill:critical', type: 'multiplicative', value: 1.5, priority: 80 }
    ], { min: 0, max: 999 });
    console.log('[StatCalculator] 🧪 Step 4: Combined (100 +50 +20% ×1.5):', result4);
    
    // Step 5: With clamping
    const result5 = StatCalculator.calculate(100, [
        { id: 'mega-buff', source: 'cheat:god-mode', type: 'multiplicative', value: 100, priority: 90 }
    ], { min: 0, max: 999 });
    console.log('[StatCalculator] 🧪 Step 5: Clamped to max 999:', result5);
    
    console.log('[StatCalculator] ✅ EXAMPLE FLOW COMPLETE');
});

/**
 * StatCalculator - Pure Function Class for Stat Calculations
 * 
 * All methods are static and stateless.
 * No external dependencies - perfect for unit testing.
 * 
 * @example
 * ```typescript
 * const result = StatCalculator.calculate(
 *   100, // base value
 *   [
 *     { id: 'sword', source: 'equipment', type: 'flat', value: 50, priority: 10 },
 *     { id: 'buff', source: 'buff', type: 'percentage', value: 20, priority: 50 }
 *   ],
 *   { min: 0, max: 999 }
 * );
 * 
 * console.log(result.finalValue); // 170 (100 + 50 + 20% of 100)
 * console.log(result.calculationSteps); // ['Base: 100', '+50 (flat)', '+20% (20.00)']
 * ```
 */
export class StatCalculator {
    
    // Private constructor prevents instantiation (static-only class)
    private constructor() {
        throw new Error('StatCalculator is a static class and cannot be instantiated');
    }
    
    /**
     * Calculate final stat value from base + modifiers + limits
     * 
     * Application order:
     * 1. Filter expired modifiers
     * 2. Sort by priority (lower first)
     * 3. Apply FLAT modifiers (+/- absolute values)
     * 4. Apply PERCENTAGE modifiers (% of base value)
     * 5. Apply MULTIPLICATIVE modifiers (multiply current value)
     * 6. Clamp to min/max limits
     * 
     * @param base - Base stat value before modifiers
     * @param modifiers - Array of modifiers to apply
     * @param limits - Min/max constraints
     * @param options - Calculation options (reference date, decimal places)
     * @returns Calculation result with finalValue and steps
     */
    static calculate(
        base: number,
        modifiers: StatModifier[],
        limits: StatLimits,
        options: CalculationOptions = {}
    ): StatCalculationResult {
        const { referenceDate = new Date(), decimalPlaces = 2 } = options;
        
        if (DEBUG()) console.log(`[StatCalculator] calculate(base=${base}, mods=${modifiers.length})`);
        
        // Filter expired modifiers
        const activeModifiers = this.filterExpiredModifiers(modifiers, referenceDate);
        
        // Sort by priority (lower priority first)
        const sortedModifiers = this.sortByPriority(activeModifiers);
        
        let value = base;
        const steps: string[] = [`Base: ${value}`];
        
        // Apply FLAT modifiers first
        for (const mod of sortedModifiers.filter(m => m.type === 'flat')) {
            value += mod.value;
            steps.push(`${mod.value >= 0 ? '+' : ''}${mod.value} (flat, ${mod.source})`);
        }
        
        // Apply PERCENTAGE modifiers (of base value)
        for (const mod of sortedModifiers.filter(m => m.type === 'percentage')) {
            const increase = (base * mod.value) / 100;
            value += increase;
            steps.push(`+${mod.value}% (${increase.toFixed(2)}, ${mod.source})`);
        }
        
        // Apply MULTIPLICATIVE modifiers
        for (const mod of sortedModifiers.filter(m => m.type === 'multiplicative')) {
            value *= mod.value;
            steps.push(`×${mod.value} (${mod.source})`);
        }
        
        // Apply min/max constraints
        if (limits.min !== undefined && value < limits.min) {
            value = limits.min;
            steps.push(`Clamped to min: ${limits.min}`);
        }
        if (limits.max !== undefined && value > limits.max) {
            value = limits.max;
            steps.push(`Clamped to max: ${limits.max}`);
        }
        
        // Round to specified decimal places
        const finalValue = Math.round(value * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
        
        const result: StatCalculationResult = {
            finalValue,
            calculationSteps: steps,
            modifiersApplied: sortedModifiers.length,
            baseValue: base
        };
        
        if (DEBUG()) console.log(`[StatCalculator] Result:`, result);
        
        return result;
    }
    
    /**
     * Filter out expired modifiers
     * 
     * @param modifiers - Array of modifiers
     * @param referenceDate - Date to check expiry against
     * @returns Active (non-expired) modifiers
     */
    static filterExpiredModifiers(modifiers: StatModifier[], referenceDate: Date = new Date()): StatModifier[] {
        return modifiers.filter(m => !m.expiresAt || m.expiresAt > referenceDate);
    }
    
    /**
     * Sort modifiers by priority (lower priority first)
     * 
     * @param modifiers - Array of modifiers
     * @returns Sorted modifiers (ascending priority)
     */
    static sortByPriority(modifiers: StatModifier[]): StatModifier[] {
        return [...modifiers].sort((a, b) => a.priority - b.priority);
    }
    
    /**
     * Validate a modifier object
     * 
     * @param modifier - Modifier to validate
     * @returns Validation result with errors if any
     */
    static validateModifier(modifier: Partial<StatModifier>): { valid: boolean; errors: string[] } {
        const errors: string[] = [];
        
        if (!modifier.id) errors.push('Missing required field: id');
        if (!modifier.source) errors.push('Missing required field: source');
        if (!modifier.type) errors.push('Missing required field: type');
        if (!['flat', 'percentage', 'multiplicative'].includes(modifier.type ?? '')) {
            errors.push(`Invalid type: ${modifier.type}. Must be flat, percentage, or multiplicative`);
        }
        if (typeof modifier.value !== 'number') errors.push('Missing or invalid field: value (must be number)');
        if (typeof modifier.priority !== 'number') errors.push('Missing or invalid field: priority (must be number)');
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
}
