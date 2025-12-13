# Task 275: Derived Stats System

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 10-12 Stunden  
**Abhängigkeiten:** Task 270, 273

## 🎯 Ziel
**Derived Stats** = Stats die sich aus anderen Stats berechnen (z.B. `health = stamina × 10`).

---

## 📋 Anforderungen

### Derived Stat Features:
1. **Formula-Based:**
   - `health = stamina * 10`
   - `critChance = dexterity / 100`
   - `maxMana = intelligence * 5 + wisdom * 2`

2. **Auto-Update:**
   - Wenn `stamina` ändert → `health` neu berechnen
   - Dependency Tracking (welche Stats beeinflussen welche)

3. **Circular Dependency Detection:**
   - `health = stamina * 10`
   - `stamina = health / 10` ← FEHLER!

4. **Formula Syntax:**
   - Simple Math: `+`, `-`, `*`, `/`, `^` (power)
   - Referenzen: `${statKey}` → aktueller Wert
   - Functions: `max(a, b)`, `min(a, b)`, `floor()`, `ceil()`, `round()`

---

## 🏗️ Implementierung

### Types:

```typescript
// src/types/Stat.types.ts (erweitert)

export interface DerivedStatDefinition extends StatDefinition {
  isDerived: true;
  formula: string; // z.B. "${stamina} * 10"
  dependencies: string[]; // z.B. ["stamina"]
}

export interface FormulaContext {
  stats: Record<string, number>; // Alle verfügbaren Stats
  functions: Record<string, Function>; // Verfügbare Funktionen
}
```

### DerivedStatCalculator:

```typescript
// src/core/stats/DerivedStatCalculator.ts

export class DerivedStatCalculator {
  private statManager: StatManager;

  constructor(statManager: StatManager) {
    this.statManager = statManager;
  }

  /**
   * Berechnet einen Derived Stat aus seiner Formula
   */
  public calculate(
    entityId: string, 
    definition: DerivedStatDefinition
  ): number {
    // Dependency Values sammeln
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

    // Formula evaluieren
    try {
      return this.evaluateFormula(definition.formula, context);
    } catch (error) {
      console.error(`[DerivedStat] Failed to calculate ${definition.key}:`, error);
      return definition.defaultValue;
    }
  }

  /**
   * Evaluiert eine Formula-String zu einem Wert
   */
  private evaluateFormula(formula: string, context: FormulaContext): number {
    // Replace ${statKey} mit Werten
    let expression = formula;
    for (const [key, value] of Object.entries(context.stats)) {
      expression = expression.replace(
        new RegExp(`\\$\\{${key}\\}`, 'g'),
        String(value)
      );
    }

    // Sichere Evaluation (ohne eval!)
    return this.safeEvaluate(expression, context.functions);
  }

  /**
   * Sichere Math-Expression Evaluation
   */
  private safeEvaluate(expression: string, functions: Record<string, Function>): number {
    // Whitelist erlaubte Zeichen
    if (!/^[0-9+\-*/(). ,]+$/.test(expression.replace(/\b(max|min|floor|ceil|round|abs|sqrt)\b/g, ''))) {
      throw new Error(`Invalid expression: ${expression}`);
    }

    // Function Replacements
    let safeExpr = expression;
    for (const [name, fn] of Object.entries(functions)) {
      const regex = new RegExp(`\\b${name}\\s*\\(([^)]+)\\)`, 'g');
      safeExpr = safeExpr.replace(regex, (_, args) => {
        const evaledArgs = args.split(',').map((a: string) => this.safeEvaluate(a.trim(), functions));
        return String(fn(...evaledArgs));
      });
    }

    // Simple Math Evaluation
    return Function(`"use strict"; return (${safeExpr})`)();
  }

  /**
   * Erkennt zirkuläre Abhängigkeiten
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
   * Erstellt Dependency Graph (welcher Stat hängt von welchem ab)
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
   * Berechnet Update-Reihenfolge (Topological Sort)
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
}
```

### StatManager Integration:

```typescript
// src/core/stats/StatManager.ts (erweitert)

export class StatManager {
  private derivedStatCalculator: DerivedStatCalculator;
  private derivedStatDefinitions: Map<string, DerivedStatDefinition>;

  constructor() {
    // ... existing code ...
    this.derivedStatCalculator = new DerivedStatCalculator(this);
    this.derivedStatDefinitions = new Map();

    // Auto-Update bei Stat-Änderungen
    this.eventBus.on('stat:changed', (event) => {
      this.updateDerivedStats(event.entityId, event.statKey);
    });
  }

  /**
   * Registriert eine Derived Stat Definition
   */
  public registerDerivedStat(definition: DerivedStatDefinition): void {
    // Circular Dependency Check
    const tempDefs = new Map(this.derivedStatDefinitions);
    tempDefs.set(definition.key, definition);
    
    const errors = this.derivedStatCalculator.detectCircularDependencies(tempDefs);
    if (errors.length > 0) {
      throw new Error(`Circular dependencies detected:\n${errors.join('\n')}`);
    }

    this.derivedStatDefinitions.set(definition.key, definition);
    this.statDefinitions.set(definition.key, definition);
  }

  /**
   * Berechnet einen Derived Stat
   */
  private calculateDerivedStat(entityId: string, statKey: string): number {
    const definition = this.derivedStatDefinitions.get(statKey);
    if (!definition) {
      throw new Error(`Not a derived stat: ${statKey}`);
    }

    return this.derivedStatCalculator.calculate(entityId, definition);
  }

  /**
   * Aktualisiert alle abhängigen Derived Stats
   */
  private updateDerivedStats(entityId: string, changedStatKey: string): void {
    // Finde alle Derived Stats die von changedStatKey abhängen
    const dependents: string[] = [];
    
    for (const [key, def] of this.derivedStatDefinitions.entries()) {
      if (def.dependencies.includes(changedStatKey)) {
        dependents.push(key);
      }
    }

    // Update in richtiger Reihenfolge
    const order = this.derivedStatCalculator.getUpdateOrder(this.derivedStatDefinitions);
    const toUpdate = order.filter(key => dependents.includes(key));

    for (const key of toUpdate) {
      const newValue = this.calculateDerivedStat(entityId, key);
      const oldValue = this.getStat(entityId, key);

      if (newValue !== oldValue) {
        // Setze neuen Wert (ohne Modifier-Recalc, da bereits calculated)
        const stat = this.getStatInternal(entityId, key);
        if (stat) {
          stat.baseValue = newValue;
          stat.finalValue = newValue;
          
          this.eventBus.emit<StatChangeEvent>('stat:changed', {
            entityId,
            statKey: key,
            oldValue,
            newValue,
            source: 'derived',
            timestamp: new Date()
          });
        }
      }
    }
  }

  /**
   * Überschreibt getStat für Derived Stats
   */
  public getStat(entityId: string, statKey: string): number {
    const definition = this.derivedStatDefinitions.get(statKey);
    
    if (definition) {
      // Derived Stat → Berechnen
      return this.calculateDerivedStat(entityId, statKey);
    }

    // Normal Stat
    const stat = this.getStatInternal(entityId, statKey);
    if (stat) {
      return stat.finalValue;
    }

    // Fallback
    const def = this.getStatDefinition(statKey);
    return def?.defaultValue ?? 0;
  }
}
```

---

## 🧪 Testing Requirements

### Derived Stat Tests (16 Tests):
```typescript
describe('Derived Stats', () => {
  test('Simple formula: health = stamina * 10');
  test('Complex formula: maxMana = int * 5 + wis * 2');
  test('Function usage: critChance = min(dex/100, 1)');
  test('Auto-update when dependency changes');
  test('Multiple derived stats chain');
  test('Circular dependency detection');
  test('Dependency graph building');
  test('Update order (topological sort)');
  test('Invalid formula throws error');
  test('Missing dependency returns default');
  test('Derived stat cannot have modifiers');
  test('Formula with division by zero');
  test('Formula with negative values');
  test('Formula with decimals');
  test('Performance: 50 derived stats');
  test('Formula syntax validation');
});
```

---

## 📚 Dokumentation

- Tutorial: "Derived Stats Guide"
- Examples: RPG Stats, Resource Pools
- Troubleshooting: "Circular Dependencies"

---

## ✅ Definition of Done

- [ ] DerivedStatCalculator implementiert
- [ ] Formula Evaluator (sicher, kein eval)
- [ ] Circular Dependency Detection
- [ ] Auto-Update System
- [ ] 16 Tests bestehen
- [ ] Dokumentation vollständig
