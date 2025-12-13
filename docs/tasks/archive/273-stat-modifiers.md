# Task 273: Stat Modifiers - Flat, Percentage, Multiplicative

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 10-12 Stunden  
**Abhängigkeiten:** Task 270

## 🎯 Ziel
Implementierung des **Modifier Systems** für Stats (Buffs, Debuffs, Equipment-Boni).

---

## 📋 Anforderungen

### Modifier-Typen:

1. **Flat Modifier:**
   - Addiert festen Wert zum Basiswert
   - Beispiel: `+10 Damage`, `+5 Armor`
   - Anwendung: `finalValue = baseValue + flatMod1 + flatMod2 + ...`

2. **Percentage Modifier:**
   - Addiert Prozentsatz des Basiswerts
   - Beispiel: `+20% Health`, `+15% Strength`
   - Anwendung: `finalValue = baseValue + (baseValue * percentMod1/100) + ...`

3. **Multiplicative Modifier:**
   - Multipliziert aktuellen Wert
   - Beispiel: `×1.5 Damage`, `×2.0 XP Gain`
   - Anwendung: `finalValue = currentValue * multMod1 * multMod2 * ...`

### Modifier-Eigenschaften:

```typescript
interface StatModifier {
  id: string;                // Eindeutige ID
  source: string;            // Quelle (equipment:sword, buff:strength, etc.)
  type: 'flat' | 'percentage' | 'multiplicative';
  value: number;             // Wert (+10, +20%, ×1.5)
  priority: number;          // 1-100 (höher = später anwenden)
  expiresAt?: Date;          // Optional: Ablaufzeit
  stackable: boolean;        // Können mehrere vom gleichen source existieren?
  metadata?: Record<string, any>; // Custom Data
}
```

---

## 🏗️ Implementierung

### ModifierManager (Integration in StatManager):

```typescript
// src/core/stats/StatManager.ts (erweitert)

export class StatManager {
  // ... existing code ...

  // ==================== MODIFIER MANAGEMENT ====================

  /**
   * Fügt einen Modifier zu einem Stat hinzu
   */
  public addModifier(
    entityId: string, 
    statKey: string, 
    modifier: Omit<StatModifier, 'id'>
  ): string {
    // Generate unique ID
    const id = `mod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullModifier: StatModifier = { ...modifier, id };

    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) {
      // Stat existiert nicht → erstellen
      const definition = this.getStatDefinition(statKey);
      this.setStat(entityId, statKey, definition?.defaultValue ?? 0);
    }

    const updatedStat = this.getStatInternal(entityId, statKey)!;

    // Stackable Check
    if (!modifier.stackable) {
      // Entferne existierende Modifier von gleicher Source
      updatedStat.modifiers = updatedStat.modifiers.filter(
        m => m.source !== modifier.source
      );
    }

    updatedStat.modifiers.push(fullModifier);
    this.recalculateStat(entityId, statKey);
    this.invalidateCache(entityId, statKey);

    this.eventBus.emit('modifier:added', { entityId, statKey, modifier: fullModifier });

    return id; // Return ID für späteres Entfernen
  }

  /**
   * Entfernt einen Modifier per ID
   */
  public removeModifier(entityId: string, statKey: string, modifierId: string): boolean {
    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) return false;

    const beforeCount = stat.modifiers.length;
    stat.modifiers = stat.modifiers.filter(m => m.id !== modifierId);

    if (stat.modifiers.length !== beforeCount) {
      this.recalculateStat(entityId, statKey);
      this.invalidateCache(entityId, statKey);
      this.eventBus.emit('modifier:removed', { entityId, statKey, modifierId });
      return true;
    }

    return false;
  }

  /**
   * Entfernt alle Modifier von einer Source
   */
  public removeModifiersBySource(entityId: string, source: string): number {
    let removedCount = 0;
    const stats = this.entityStats.get(entityId);

    if (stats) {
      for (const [statKey, stat] of stats.entries()) {
        const beforeCount = stat.modifiers.length;
        stat.modifiers = stat.modifiers.filter(m => m.source !== source);
        
        const removed = beforeCount - stat.modifiers.length;
        if (removed > 0) {
          removedCount += removed;
          this.recalculateStat(entityId, statKey);
          this.invalidateCache(entityId, statKey);
        }
      }
    }

    if (removedCount > 0) {
      this.eventBus.emit('modifiers:removed:bulk', { entityId, source, count: removedCount });
    }

    return removedCount;
  }

  /**
   * Entfernt abgelaufene Modifier (automatisch bei Recalculation)
   */
  public cleanupExpiredModifiers(entityId: string): number {
    let removedCount = 0;
    const now = new Date();
    const stats = this.entityStats.get(entityId);

    if (stats) {
      for (const [statKey, stat] of stats.entries()) {
        const beforeCount = stat.modifiers.length;
        stat.modifiers = stat.modifiers.filter(m => !m.expiresAt || m.expiresAt > now);
        
        const removed = beforeCount - stat.modifiers.length;
        if (removed > 0) {
          removedCount += removed;
          this.recalculateStat(entityId, statKey);
          this.invalidateCache(entityId, statKey);
        }
      }
    }

    return removedCount;
  }

  /**
   * Listet alle Modifier eines Stats
   */
  public getModifiers(entityId: string, statKey: string): StatModifier[] {
    const stat = this.getStatInternal(entityId, statKey);
    return stat ? [...stat.modifiers] : [];
  }

  /**
   * Listet alle Modifier von einer Source (über alle Stats)
   */
  public getModifiersBySource(entityId: string, source: string): StatModifier[] {
    const result: StatModifier[] = [];
    const stats = this.entityStats.get(entityId);

    if (stats) {
      for (const stat of stats.values()) {
        result.push(...stat.modifiers.filter(m => m.source === source));
      }
    }

    return result;
  }

  // ==================== STAT CALCULATION (erweitert) ====================

  /**
   * Berechnet finalValue mit allen Modifiern
   */
  private recalculateStat(entityId: string, statKey: string): void {
    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) return;

    // Cleanup abgelaufene Modifier
    const now = new Date();
    stat.modifiers = stat.modifiers.filter(m => !m.expiresAt || m.expiresAt > now);

    // Nach Priorität sortieren
    stat.modifiers.sort((a, b) => a.priority - b.priority);

    let value = stat.baseValue;
    const steps: string[] = [`Base: ${value}`];

    // Phase 1: Flat Modifiers
    const flatMods = stat.modifiers.filter(m => m.type === 'flat');
    for (const mod of flatMods) {
      value += mod.value;
      steps.push(`+${mod.value} flat (${mod.source}) = ${value}`);
    }

    // Phase 2: Percentage Modifiers (beziehen sich auf BASEVALUE)
    const percentMods = stat.modifiers.filter(m => m.type === 'percentage');
    for (const mod of percentMods) {
      const increase = (stat.baseValue * mod.value) / 100;
      value += increase;
      steps.push(`+${mod.value}% of base (${increase}, ${mod.source}) = ${value}`);
    }

    // Phase 3: Multiplicative Modifiers
    const multMods = stat.modifiers.filter(m => m.type === 'multiplicative');
    for (const mod of multMods) {
      value *= mod.value;
      steps.push(`×${mod.value} (${mod.source}) = ${value}`);
    }

    // Min/Max Constraints
    if (stat.min !== undefined && value < stat.min) {
      value = stat.min;
      steps.push(`Clamped to min: ${stat.min}`);
    }
    if (stat.max !== undefined && value > stat.max) {
      value = stat.max;
      steps.push(`Clamped to max: ${stat.max}`);
    }

    stat.finalValue = Math.round(value * 100) / 100;
    stat.lastCalculated = new Date();

    this.eventBus.emit('stat:recalculated', {
      entityId,
      statKey,
      baseValue: stat.baseValue,
      finalValue: stat.finalValue,
      modifiers: stat.modifiers,
      calculationSteps: steps
    });
  }
}
```

---

## 🧪 Testing Requirements

### Modifier Tests (18 Tests):
```typescript
describe('Stat Modifiers', () => {
  test('Add flat modifier (+10 damage)');
  test('Add percentage modifier (+20% health)');
  test('Add multiplicative modifier (×1.5 xp)');
  test('Remove modifier by ID');
  test('Remove modifiers by source');
  test('Expired modifier auto-removed');
  test('Multiple flat modifiers stack');
  test('Multiple percentage modifiers stack');
  test('Multiple multiplicative modifiers multiply');
  test('Modifier priority ordering');
  test('Non-stackable modifier replaces old');
  test('Stackable modifier allows duplicates');
  test('Calculation order: flat → % → mult');
  test('Percentage based on BASE value');
  test('Min/Max applied after modifiers');
  test('getModifiers returns copies');
  test('getModifiersBySource filters correctly');
  test('cleanupExpiredModifiers removes old');
});
```

---

## 📚 Dokumentation

- Tutorial: "Modifier System Guide"
- Examples: Equipment Bonuses, Buff Spells, Debuffs
- Troubleshooting: "Why doesn't my modifier apply?"

---

## ✅ Definition of Done

- [ ] Modifier System implementiert
- [ ] Alle 3 Typen funktionieren
- [ ] Priority Ordering korrekt
- [ ] Expiry System funktioniert
- [ ] 18 Tests bestehen
- [ ] Dokumentation vollständig
