# Task 270: StatManager Core - Stat CRUD & Management

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 12-14 Stunden  
**Abhängigkeiten:** Task 250 (EntityManager)

## 🎯 Ziel
Implementierung des **StatManager** - Zentrale Verwaltung von Stats für Entities.

---

## 📋 Anforderungen

### Funktionale Anforderungen:
1. **Stat CRUD:**
   - `setStat(entityId, statKey, value)` - Basiswert setzen
   - `getStat(entityId, statKey)` - Berechneter Wert abrufen
   - `getBaseStat(entityId, statKey)` - Basiswert ohne Modifikatoren
   - `getAllStats(entityId)` - Alle Stats eines Entity
   - `deleteStat(entityId, statKey)` - Stat entfernen

2. **Stat Cache:**
   - LRU Cache für berechnete Stat-Werte
   - Cache invalidieren bei Änderungen
   - Max 500 Einträge pro Entity

3. **EventBus Integration:**
   - Event: `stat:changed` → { entityId, statKey, oldValue, newValue, source }
   - Event: `stat:recalculated` → { entityId, statKey, baseValue, finalValue, modifiers }
   - Event: `stats:cleared` → { entityId }

4. **Batch Operations:**
   - `setStats(entityId, statsObject)` - Mehrere Stats setzen
   - `getStats(entityId, statKeys[])` - Mehrere Stats abrufen
   - Transaktionale Updates (alle oder keine)

5. **Validation:**
   - Stat-Keys müssen alphanumerisch sein
   - Werte müssen Zahlen sein (oder null)
   - Min/Max Constraints pro Stat (optional)

---

## 🏗️ Technische Architektur

### Core Types:

```typescript
// src/types/Stat.types.ts

export interface Stat {
  entityId: string;
  key: string;
  baseValue: number;
  finalValue: number; // Nach Modifikatoren
  min?: number;
  max?: number;
  isDerived: boolean; // true = berechnet aus anderen Stats
  derivedFormula?: string; // z.B. "health = stamina * 10"
  modifiers: StatModifier[];
  lastCalculated: Date;
}

export interface StatModifier {
  id: string;
  source: string; // z.B. "equipment:sword", "buff:strength"
  type: 'flat' | 'percentage' | 'multiplicative';
  value: number;
  priority: number; // 1-100, höher = später anwenden
  expiresAt?: Date;
}

export interface StatDefinition {
  key: string;
  displayName: string;
  description: string;
  defaultValue: number;
  min?: number;
  max?: number;
  isDerived: boolean;
  derivedFormula?: string;
  category: 'combat' | 'resource' | 'attribute' | 'custom';
  icon?: string;
}

export interface StatChangeEvent {
  entityId: string;
  statKey: string;
  oldValue: number;
  newValue: number;
  source: string;
  timestamp: Date;
}

export interface StatCalculationResult {
  baseValue: number;
  finalValue: number;
  modifiers: StatModifier[];
  calculationSteps: string[];
}
```

### StatManager Implementierung:

```typescript
// src/core/stats/StatManager.ts

import { EventBus } from '../events/EventBus';
import { EntityManager } from '../entity/EntityManager';
import { LRUCache } from '../utils/LRUCache';
import type { Stat, StatModifier, StatDefinition, StatChangeEvent, StatCalculationResult } from '../../types/Stat.types';

export class StatManager {
  private static instance: StatManager;
  private eventBus: EventBus;
  private entityManager: EntityManager;
  private statCache: LRUCache<string, Stat>;
  private statDefinitions: Map<string, StatDefinition>;
  private entityStats: Map<string, Map<string, Stat>>; // entityId → statKey → Stat

  private constructor() {
    this.eventBus = EventBus.getInstance();
    this.entityManager = EntityManager.getInstance();
    this.statCache = new LRUCache<string, Stat>(500);
    this.statDefinitions = new Map();
    this.entityStats = new Map();
  }

  public static getInstance(): StatManager {
    if (!StatManager.instance) {
      StatManager.instance = new StatManager();
    }
    return StatManager.instance;
  }

  // ==================== STAT DEFINITIONS ====================

  /**
   * Registriert eine Stat-Definition (z.B. "health", "mana", "strength")
   */
  public registerStatDefinition(definition: StatDefinition): void {
    this.statDefinitions.set(definition.key, definition);
    console.log(`[StatManager] Registered stat definition: ${definition.key}`);
  }

  /**
   * Ruft eine Stat-Definition ab
   */
  public getStatDefinition(key: string): StatDefinition | undefined {
    return this.statDefinitions.get(key);
  }

  /**
   * Listet alle registrierten Stat-Definitionen
   */
  public getAllStatDefinitions(): StatDefinition[] {
    return Array.from(this.statDefinitions.values());
  }

  // ==================== STAT CRUD ====================

  /**
   * Setzt den Basiswert eines Stats
   */
  public setStat(entityId: string, statKey: string, value: number, source: string = 'manual'): void {
    this.validateStatKey(statKey);
    this.validateStatValue(value);

    const entity = this.entityManager.getEntity(entityId);
    if (!entity) {
      throw new Error(`Entity not found: ${entityId}`);
    }

    const definition = this.getStatDefinition(statKey);
    const currentStat = this.getStatInternal(entityId, statKey);
    const oldValue = currentStat?.finalValue ?? definition?.defaultValue ?? 0;

    // Stat erstellen/aktualisieren
    const stat: Stat = {
      entityId,
      key: statKey,
      baseValue: value,
      finalValue: value, // Wird durch recalculate() aktualisiert
      min: definition?.min,
      max: definition?.max,
      isDerived: definition?.isDerived ?? false,
      derivedFormula: definition?.derivedFormula,
      modifiers: currentStat?.modifiers ?? [],
      lastCalculated: new Date()
    };

    // In Map speichern
    if (!this.entityStats.has(entityId)) {
      this.entityStats.set(entityId, new Map());
    }
    this.entityStats.get(entityId)!.set(statKey, stat);

    // Finalwert berechnen
    this.recalculateStat(entityId, statKey);

    // Cache invalidieren
    this.invalidateCache(entityId, statKey);

    // Event auslösen
    const newValue = this.getStat(entityId, statKey);
    this.eventBus.emit<StatChangeEvent>('stat:changed', {
      entityId,
      statKey,
      oldValue,
      newValue,
      source,
      timestamp: new Date()
    });
  }

  /**
   * Ruft den berechneten Stat-Wert ab (mit Modifikatoren)
   */
  public getStat(entityId: string, statKey: string): number {
    const stat = this.getStatInternal(entityId, statKey);
    if (stat) {
      return stat.finalValue;
    }

    // Fallback: Definition Default
    const definition = this.getStatDefinition(statKey);
    return definition?.defaultValue ?? 0;
  }

  /**
   * Ruft den Basis-Stat-Wert ab (ohne Modifikatoren)
   */
  public getBaseStat(entityId: string, statKey: string): number {
    const stat = this.getStatInternal(entityId, statKey);
    if (stat) {
      return stat.baseValue;
    }

    const definition = this.getStatDefinition(statKey);
    return definition?.defaultValue ?? 0;
  }

  /**
   * Ruft alle Stats eines Entity ab
   */
  public getAllStats(entityId: string): Map<string, Stat> {
    return this.entityStats.get(entityId) ?? new Map();
  }

  /**
   * Löscht einen Stat
   */
  public deleteStat(entityId: string, statKey: string): void {
    const stats = this.entityStats.get(entityId);
    if (stats) {
      stats.delete(statKey);
      this.invalidateCache(entityId, statKey);
      
      this.eventBus.emit('stat:deleted', { entityId, statKey });
    }
  }

  /**
   * Löscht alle Stats eines Entity
   */
  public clearStats(entityId: string): void {
    this.entityStats.delete(entityId);
    this.invalidateCacheForEntity(entityId);
    
    this.eventBus.emit('stats:cleared', { entityId });
  }

  // ==================== BATCH OPERATIONS ====================

  /**
   * Setzt mehrere Stats gleichzeitig (transaktional)
   */
  public setStats(entityId: string, stats: Record<string, number>, source: string = 'batch'): void {
    try {
      for (const [key, value] of Object.entries(stats)) {
        this.setStat(entityId, key, value, source);
      }
    } catch (error) {
      console.error('[StatManager] Batch set failed:', error);
      throw error;
    }
  }

  /**
   * Ruft mehrere Stats ab
   */
  public getStats(entityId: string, statKeys: string[]): Record<string, number> {
    const result: Record<string, number> = {};
    for (const key of statKeys) {
      result[key] = this.getStat(entityId, key);
    }
    return result;
  }

  // ==================== STAT CALCULATION ====================

  /**
   * Berechnet den Finalwert eines Stats (Basiswert + Modifikatoren)
   */
  private recalculateStat(entityId: string, statKey: string): void {
    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) return;

    // Abgelaufene Modifikatoren entfernen
    stat.modifiers = stat.modifiers.filter(m => !m.expiresAt || m.expiresAt > new Date());

    // Nach Priorität sortieren
    stat.modifiers.sort((a, b) => a.priority - b.priority);

    let value = stat.baseValue;
    const steps: string[] = [`Base: ${value}`];

    // Flat Modifiers zuerst
    for (const mod of stat.modifiers.filter(m => m.type === 'flat')) {
      value += mod.value;
      steps.push(`+${mod.value} (flat, ${mod.source})`);
    }

    // Percentage Modifiers
    for (const mod of stat.modifiers.filter(m => m.type === 'percentage')) {
      const increase = (stat.baseValue * mod.value) / 100;
      value += increase;
      steps.push(`+${mod.value}% (${increase}, ${mod.source})`);
    }

    // Multiplicative Modifiers
    for (const mod of stat.modifiers.filter(m => m.type === 'multiplicative')) {
      value *= mod.value;
      steps.push(`×${mod.value} (${mod.source})`);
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

    stat.finalValue = Math.round(value * 100) / 100; // 2 Dezimalstellen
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

  /**
   * Berechnet alle Stats eines Entity neu
   */
  public recalculateAllStats(entityId: string): void {
    const stats = this.entityStats.get(entityId);
    if (stats) {
      for (const statKey of stats.keys()) {
        this.recalculateStat(entityId, statKey);
      }
    }
  }

  // ==================== MODIFIERS ====================

  /**
   * Fügt einen Modifier zu einem Stat hinzu
   */
  public addModifier(entityId: string, statKey: string, modifier: StatModifier): void {
    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) {
      // Stat existiert nicht → erstellen mit Default
      const definition = this.getStatDefinition(statKey);
      this.setStat(entityId, statKey, definition?.defaultValue ?? 0);
    }

    const updatedStat = this.getStatInternal(entityId, statKey)!;
    updatedStat.modifiers.push(modifier);

    this.recalculateStat(entityId, statKey);
    this.invalidateCache(entityId, statKey);
  }

  /**
   * Entfernt einen Modifier
   */
  public removeModifier(entityId: string, statKey: string, modifierId: string): void {
    const stat = this.getStatInternal(entityId, statKey);
    if (stat) {
      stat.modifiers = stat.modifiers.filter(m => m.id !== modifierId);
      this.recalculateStat(entityId, statKey);
      this.invalidateCache(entityId, statKey);
    }
  }

  /**
   * Entfernt alle Modifier von einer Source (z.B. "equipment:sword")
   */
  public removeModifiersBySource(entityId: string, source: string): void {
    const stats = this.entityStats.get(entityId);
    if (stats) {
      for (const [statKey, stat] of stats.entries()) {
        const beforeCount = stat.modifiers.length;
        stat.modifiers = stat.modifiers.filter(m => m.source !== source);
        
        if (stat.modifiers.length !== beforeCount) {
          this.recalculateStat(entityId, statKey);
          this.invalidateCache(entityId, statKey);
        }
      }
    }
  }

  // ==================== HELPERS ====================

  private getStatInternal(entityId: string, statKey: string): Stat | undefined {
    return this.entityStats.get(entityId)?.get(statKey);
  }

  private validateStatKey(key: string): void {
    if (!/^[a-zA-Z0-9_]+$/.test(key)) {
      throw new Error(`Invalid stat key: ${key}. Must be alphanumeric with underscores.`);
    }
  }

  private validateStatValue(value: number): void {
    if (typeof value !== 'number' || isNaN(value)) {
      throw new Error(`Invalid stat value: ${value}. Must be a number.`);
    }
  }

  private invalidateCache(entityId: string, statKey: string): void {
    const cacheKey = `${entityId}:${statKey}`;
    this.statCache.delete(cacheKey);
  }

  private invalidateCacheForEntity(entityId: string): void {
    // Clear all cache entries for this entity
    const prefix = `${entityId}:`;
    for (const key of this.statCache.keys()) {
      if (key.startsWith(prefix)) {
        this.statCache.delete(key);
      }
    }
  }

  // ==================== DEBUGGING ====================

  /**
   * Gibt detaillierte Stat-Informationen zurück (für Debugging)
   */
  public getStatCalculationDetails(entityId: string, statKey: string): StatCalculationResult | null {
    const stat = this.getStatInternal(entityId, statKey);
    if (!stat) return null;

    const steps: string[] = [`Base: ${stat.baseValue}`];
    let value = stat.baseValue;

    for (const mod of stat.modifiers) {
      const before = value;
      switch (mod.type) {
        case 'flat':
          value += mod.value;
          steps.push(`${before} + ${mod.value} = ${value} (flat, ${mod.source})`);
          break;
        case 'percentage':
          const increase = (stat.baseValue * mod.value) / 100;
          value += increase;
          steps.push(`${before} + ${mod.value}% of base = ${value} (${mod.source})`);
          break;
        case 'multiplicative':
          value *= mod.value;
          steps.push(`${before} × ${mod.value} = ${value} (${mod.source})`);
          break;
      }
    }

    return {
      baseValue: stat.baseValue,
      finalValue: stat.finalValue,
      modifiers: stat.modifiers,
      calculationSteps: steps
    };
  }
}
```

---

## 🧪 Testing Requirements

### Unit Tests (24 Tests):

```typescript
// src/core/stats/__tests__/StatManager.test.ts

describe('StatManager', () => {
  let statManager: StatManager;
  let entityManager: EntityManager;
  let eventBus: EventBus;

  beforeEach(() => {
    statManager = StatManager.getInstance();
    entityManager = EntityManager.getInstance();
    eventBus = EventBus.getInstance();
  });

  describe('Stat Definitions', () => {
    test('should register stat definition', () => { /* ... */ });
    test('should retrieve stat definition', () => { /* ... */ });
    test('should list all definitions', () => { /* ... */ });
  });

  describe('Stat CRUD', () => {
    test('should set stat value', () => { /* ... */ });
    test('should get stat value', () => { /* ... */ });
    test('should get base stat value', () => { /* ... */ });
    test('should return default value if stat not set', () => { /* ... */ });
    test('should delete stat', () => { /* ... */ });
    test('should clear all stats', () => { /* ... */ });
    test('should throw error for invalid entity', () => { /* ... */ });
  });

  describe('Batch Operations', () => {
    test('should set multiple stats', () => { /* ... */ });
    test('should get multiple stats', () => { /* ... */ });
    test('should rollback on batch error', () => { /* ... */ });
  });

  describe('EventBus', () => {
    test('should emit stat:changed event', () => { /* ... */ });
    test('should emit stat:recalculated event', () => { /* ... */ });
    test('should emit stats:cleared event', () => { /* ... */ });
  });

  describe('Validation', () => {
    test('should validate stat key format', () => { /* ... */ });
    test('should validate stat value type', () => { /* ... */ });
    test('should apply min constraint', () => { /* ... */ });
    test('should apply max constraint', () => { /* ... */ });
  });

  describe('Cache', () => {
    test('should cache stat values', () => { /* ... */ });
    test('should invalidate cache on update', () => { /* ... */ });
    test('should respect LRU limit', () => { /* ... */ });
  });
});
```

---

## 📚 Dokumentation

- Tutorial: "Stat System Basics"
- API Reference: StatManager Methods
- Examples: Basic stat setup
- Troubleshooting: Common validation errors

---

## ✅ Definition of Done

- [ ] StatManager implementiert
- [ ] Alle 24 Tests bestehen
- [ ] Cache funktioniert (LRU)
- [ ] EventBus integriert
- [ ] Dokumentation vollständig
- [ ] Code Review abgeschlossen
- [ ] Manuelle Tests mit SystemTestPanel
