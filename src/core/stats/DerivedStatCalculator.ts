/**
 * DerivedStatCalculator
 * 
 * Handles calculation of derived stats (stats calculated from other stats using formulas).
 * Features:
 * - Formula evaluation with safe math operations
 * - Circular dependency detection
 * - Dependency graph building
 * - Topological sort for update ordering
 * - Built-in math functions (max, min, floor, ceil, round, abs, sqrt)
 * 
 * @example
 * ```typescript
 * // health = stamina * 10
 * // critChance = min(dexterity / 100, 1)
 * // maxMana = intelligence * 5 + wisdom * 2
 * ```
 */

import type { StatManager } from '../ecs/StatManager';
import type { DerivedStatDefinition, FormulaContext } from '../ecs/types/Stat.types';

export class DerivedStatCalculator {
    private statManager: StatManager;

    constructor(statManager: StatManager) {
        this.statManager = statManager;
    }

    /**
     * Calculates a derived stat value from its formula
     * 
     * @param entityId - Entity to calculate stat for
     * @param definition - Derived stat definition with formula
     * @returns Calculated stat value
     * 
     * @example
     * ```typescript
     * const calc = new DerivedStatCalculator(statManager);
     * const def: DerivedStatDefinition = {
     *   key: 'health',
     *   formula: '${stamina} * 10',
     *   dependencies: ['stamina'],
     *   // ... other fields
     * };
     * const health = calc.calculate(entityId, def); // 100 (if stamina = 10)
     * ```
     */
    public calculate(
        entityId: string,
        definition: DerivedStatDefinition
    ): number {
        // Gather dependency values
        const context: FormulaContext = {
            stats: {},
            functions: {
                max: Math.max,
                min: Math.min,
                floor: Math.floor,
                ceil: Math.ceil,
                round: Math.round,
                abs: Math.abs,
                sqrt: Math.sqrt,
            }
        };

        for (const dep of definition.dependencies) {
            context.stats[dep] = this.statManager.getStat(entityId, dep);
        }

        // Evaluate formula
        try {
            return this.evaluateFormula(definition.formula, context);
        } catch (error) {
            console.error(`[DerivedStat] Failed to calculate ${definition.key}:`, error);
            return definition.defaultValue;
        }
    }

    /**
     * Evaluates a formula string to a numeric value
     * 
     * @param formula - Formula string (e.g., "${stamina} * 10")
     * @param context - Context with stat values and functions
     * @returns Calculated value
     * 
     * @throws Error if formula contains invalid syntax
     */
    private evaluateFormula(formula: string, context: FormulaContext): number {
        // Replace ${statKey} with values
        let expression = formula;
        for (const [key, value] of Object.entries(context.stats)) {
            expression = expression.replace(
                new RegExp(`\\$\\{${key}\\}`, 'g'),
                String(value)
            );
        }

        // Safe evaluation (no eval!)
        return this.safeEvaluate(expression, context.functions);
    }

    /**
     * Safely evaluates a math expression without using eval()
     * 
     * @param expression - Math expression (e.g., "10 * 5")
     * @param functions - Available functions (max, min, etc.)
     * @returns Calculated value
     * 
     * @throws Error if expression contains invalid characters
     */
    private safeEvaluate(expression: string, functions: Record<string, Function>): number {
        // Whitelist allowed characters (digits, operators, parentheses, spaces, commas)
        const allowedPattern = /^[0-9+\-*/(). ,]+$/;
        const expressionWithoutFunctions = expression.replace(/\b(max|min|floor|ceil|round|abs|sqrt)\b/g, '');
        
        if (!allowedPattern.test(expressionWithoutFunctions)) {
            throw new Error(`Invalid expression: ${expression}`);
        }

        // Replace function calls with evaluated results
        let safeExpr = expression;
        for (const [name, fn] of Object.entries(functions)) {
            const regex = new RegExp(`\\b${name}\\s*\\(([^)]+)\\)`, 'g');
            safeExpr = safeExpr.replace(regex, (_, args) => {
                const evaledArgs = args.split(',').map((a: string) => {
                    const trimmed = a.trim();
                    // Recursively evaluate arguments (may contain nested functions)
                    return this.safeEvaluate(trimmed, functions);
                });
                return String(fn(...evaledArgs));
            });
        }

        // Evaluate simple math expression using Function constructor (safer than eval)
        try {
            return Function(`"use strict"; return (${safeExpr})`)() as number;
        } catch (error) {
            throw new Error(`Failed to evaluate expression: ${safeExpr}`);
        }
    }

    /**
     * Detects circular dependencies in derived stat definitions
     * 
     * @param definitions - Map of derived stat definitions
     * @returns Array of error messages (empty if no circular dependencies)
     * 
     * @example
     * ```typescript
     * // ERROR: health = stamina * 10, stamina = health / 10
     * const errors = calc.detectCircularDependencies(definitions);
     * console.log(errors); // ["Circular dependency: health → stamina → health"]
     * ```
     */
    public detectCircularDependencies(
        definitions: Map<string, DerivedStatDefinition>
    ): string[] {
        const errors: string[] = [];
        const visited = new Set<string>();
        const stack = new Set<string>();

        const visit = (key: string, path: string[]) => {
            if (stack.has(key)) {
                errors.push(`Circular dependency: ${[...path, key].join(' → ')}`);
                return;
            }

            if (visited.has(key)) return;

            const def = definitions.get(key);
            if (!def) return;

            visited.add(key);
            stack.add(key);

            for (const dep of def.dependencies) {
                if (definitions.has(dep)) {
                    visit(dep, [...path, key]);
                }
            }

            stack.delete(key);
        };

        for (const key of definitions.keys()) {
            visit(key, []);
        }

        return errors;
    }

    /**
     * Builds dependency graph (which stat depends on which)
     * 
     * @param definitions - Map of derived stat definitions
     * @returns Map of stat key → dependency keys
     * 
     * @example
     * ```typescript
     * // health = stamina * 10 → dependencies: [stamina]
     * // attack = strength + dexterity → dependencies: [strength, dexterity]
     * const graph = calc.buildDependencyGraph(definitions);
     * console.log(graph.get('health')); // ['stamina']
     * console.log(graph.get('attack')); // ['strength', 'dexterity']
     * ```
     */
    public buildDependencyGraph(
        definitions: Map<string, DerivedStatDefinition>
    ): Map<string, string[]> {
        const graph = new Map<string, string[]>();

        for (const [key, def] of definitions.entries()) {
            graph.set(key, def.dependencies);
        }

        return graph;
    }

    /**
     * Calculates update order for derived stats using topological sort
     * 
     * Ensures dependencies are updated before dependents:
     * - stamina changes → health updates (health depends on stamina)
     * - strength/dexterity change → attack updates (attack depends on both)
     * 
     * @param definitions - Map of derived stat definitions
     * @returns Array of stat keys in update order
     * 
     * @example
     * ```typescript
     * // Given: health = stamina * 10, attack = strength + health
     * // Order: [stamina, health, attack] (stamina has no deps, health depends on stamina, attack depends on health)
     * const order = calc.getUpdateOrder(definitions);
     * console.log(order); // ['stamina', 'health', 'attack']
     * ```
     */
    public getUpdateOrder(
        definitions: Map<string, DerivedStatDefinition>
    ): string[] {
        const graph = this.buildDependencyGraph(definitions);
        const visited = new Set<string>();
        const order: string[] = [];

        const visit = (key: string) => {
            if (visited.has(key)) return;
            visited.add(key);

            const deps = graph.get(key) ?? [];
            for (const dep of deps) {
                if (graph.has(dep)) {
                    visit(dep);
                }
            }

            order.push(key);
        };

        for (const key of definitions.keys()) {
            visit(key);
        }

        return order;
    }

    /**
     * Validates a formula string for syntax errors
     * 
     * @param formula - Formula to validate
     * @returns Object with valid flag and error message
     * 
     * @example
     * ```typescript
     * const result = calc.validateFormula('${stamina} * 10');
     * console.log(result); // { valid: true }
     * 
     * const bad = calc.validateFormula('${stamina} & 10'); // Invalid operator &
     * console.log(bad); // { valid: false, error: 'Invalid expression: ...' }
     * ```
     */
    public validateFormula(formula: string): { valid: boolean; error?: string } {
        try {
            // Test with dummy values
            const context: FormulaContext = {
                stats: {},
                functions: {
                    max: Math.max,
                    min: Math.min,
                    floor: Math.floor,
                    ceil: Math.ceil,
                    round: Math.round,
                    abs: Math.abs,
                    sqrt: Math.sqrt,
                }
            };

            // Replace stat references with 1
            const testFormula = formula.replace(/\$\{[a-zA-Z_][a-zA-Z0-9_]*\}/g, '1');
            
            this.safeEvaluate(testFormula, context.functions);
            return { valid: true };
        } catch (error) {
            return {
                valid: false,
                error: error instanceof Error ? error.message : String(error)
            };
        }
    }
}
