# Task 277: Stat Calculator - Unified Stat Computation

**Phase:** 1.2 Stat System  
**Priority:** 🟡 HIGH  
**Geschätzte Zeit:** 8-10 Stunden  
**Abhängigkeiten:** Task 270, 273, 275

## 🎯 Ziel
**StatCalculator** = Zentrale Berechnungs-Engine für alle Stat-Werte (Normal + Derived + Modifiers).

---

## 📋 Anforderungen

### Features:
1. **Unified API:**
   - `calculate(entityId, statKey)` → finalValue
   - Handles: Normal Stats, Derived Stats, Modifiers
   - Cache-aware

2. **Batch Calculation:**
   - `calculateAll(entityId)` → alle Stats
   - `calculateMultiple(entityId, keys[])` → mehrere Stats

3. **Debugging:**
   - `explainCalculation(entityId, statKey)` → detaillierte Schritte
   - `visualizeStatGraph(entityId)` → Dependency Graph

4. **Performance:**
   - Lazy Evaluation (nur bei Bedarf)
   - Memoization (Cache wiederverwendbar)
   - Batch Processing (mehrere Stats parallel)

---

## 🏗️ Implementierung

```typescript
// src/core/stats/StatCalculator.ts

export class StatCalculator {
  private statManager: StatManager;
  private derivedCalculator: DerivedStatCalculator;
  private calculationCache: Map<string, { value: number; timestamp: Date }>;

  constructor(statManager: StatManager) {
    this.statManager = statManager;
    this.derivedCalculator = new DerivedStatCalculator(statManager);
    this.calculationCache = new Map();
  }

  /**
   * Berechnet einen Stat-Wert (mit Cache)
   */
  public calculate(entityId: string, statKey: string): number {
    const cacheKey = `${entityId}:${statKey}`;
    const cached = this.calculationCache.get(cacheKey);

    if (cached && this.isCacheValid(cached.timestamp)) {
      return cached.value;
    }

    const value = this.statManager.getStat(entityId, statKey);
    this.calculationCache.set(cacheKey, { value, timestamp: new Date() });
    
    return value;
  }

  /**
   * Berechnet alle Stats eines Entity
   */
  public calculateAll(entityId: string): Record<string, number> {
    const result: Record<string, number> = {};
    const allStats = this.statManager.getAllStats(entityId);

    for (const [key] of allStats) {
      result[key] = this.calculate(entityId, key);
    }

    return result;
  }

  /**
   * Berechnet mehrere Stats
   */
  public calculateMultiple(entityId: string, keys: string[]): Record<string, number> {
    const result: Record<string, number> = {};
    
    for (const key of keys) {
      result[key] = this.calculate(entityId, key);
    }

    return result;
  }

  /**
   * Erklärt die Berechnung eines Stats (Debugging)
   */
  public explainCalculation(entityId: string, statKey: string): string {
    const details = this.statManager.getStatCalculationDetails(entityId, statKey);
    
    if (!details) {
      return `Stat ${statKey} not found for entity ${entityId}`;
    }

    return details.calculationSteps.join('\n');
  }

  /**
   * Cache-Validierung
   */
  private isCacheValid(timestamp: Date): boolean {
    const maxAge = 1000; // 1 Sekunde
    return (Date.now() - timestamp.getTime()) < maxAge;
  }

  /**
   * Invalidiert Cache
   */
  public invalidateCache(entityId: string, statKey?: string): void {
    if (statKey) {
      this.calculationCache.delete(`${entityId}:${statKey}`);
    } else {
      // Alle Stats des Entity
      for (const key of this.calculationCache.keys()) {
        if (key.startsWith(`${entityId}:`)) {
          this.calculationCache.delete(key);
        }
      }
    }
  }
}
```

---

## 🧪 Testing Requirements (12 Tests)
- Calculate normal stat
- Calculate derived stat
- Calculate with modifiers
- Batch calculate all stats
- Batch calculate multiple stats
- Cache hit performance
- Cache invalidation
- explainCalculation output
- Missing stat returns default
- Performance: 1000 calculations
- Concurrent calculations
- Memory leak prevention

---

## ✅ Definition of Done
- [ ] StatCalculator implementiert
- [ ] Cache funktioniert
- [ ] Alle 12 Tests bestehen
- [ ] Dokumentation vollständig
