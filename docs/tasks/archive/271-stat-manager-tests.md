# Task 271: StatManager Tests - Umfassende Test-Coverage

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 6-8 Stunden  
**Abhängigkeiten:** Task 270

## 🎯 Ziel
Vollständige Test-Abdeckung für StatManager (Unit + Integration).

---

## 🧪 Test-Suiten

### 1. Stat Definition Tests (6 Tests)
```typescript
describe('Stat Definitions', () => {
  test('Register stat definition');
  test('Retrieve stat definition');
  test('List all definitions');
  test('Override existing definition');
  test('Default values applied correctly');
  test('Category filtering');
});
```

### 2. Stat CRUD Tests (12 Tests)
```typescript
describe('Stat CRUD', () => {
  test('Set stat value');
  test('Get stat value (calculated)');
  test('Get base stat value');
  test('Get all stats for entity');
  test('Delete single stat');
  test('Clear all stats');
  test('Return default value if stat not set');
  test('Throw error for invalid entity');
  test('Throw error for invalid stat key');
  test('Throw error for invalid value (NaN)');
  test('Update existing stat');
  test('Multiple entities isolated stats');
});
```

### 3. Batch Operations Tests (4 Tests)
```typescript
describe('Batch Operations', () => {
  test('Set multiple stats at once');
  test('Get multiple stats at once');
  test('Transaction rollback on error');
  test('Empty batch operations');
});
```

### 4. EventBus Integration Tests (6 Tests)
```typescript
describe('EventBus', () => {
  test('Emit stat:changed on setStat');
  test('Emit stat:recalculated after modifier change');
  test('Emit stats:cleared on clearStats');
  test('Emit stat:deleted on deleteStat');
  test('Event contains correct data');
  test('Multiple listeners receive events');
});
```

### 5. Validation Tests (8 Tests)
```typescript
describe('Validation', () => {
  test('Reject invalid stat key (special chars)');
  test('Reject invalid stat key (spaces)');
  test('Reject NaN values');
  test('Reject non-numeric values');
  test('Apply min constraint');
  test('Apply max constraint');
  test('Clamp to min/max during calculation');
  test('Allow null/undefined for optional fields');
});
```

### 6. Cache Tests (6 Tests)
```typescript
describe('Cache', () => {
  test('Cache stat values after getStat');
  test('Invalidate cache on setStat');
  test('Invalidate cache on addModifier');
  test('Invalidate cache on removeModifier');
  test('LRU eviction at 500 entries');
  test('Cache hit performance improvement');
});
```

### 7. Modifier Tests (12 Tests)
```typescript
describe('Modifiers', () => {
  test('Add flat modifier');
  test('Add percentage modifier');
  test('Add multiplicative modifier');
  test('Remove modifier by ID');
  test('Remove modifiers by source');
  test('Expired modifiers auto-removed');
  test('Modifier priority ordering');
  test('Multiple modifiers same type');
  test('Modifier stacking (flat → % → mult)');
  test('Recalculate after modifier change');
  test('Modifier with expiry date');
  test('Modifier persistence after reload');
});
```

### 8. Debugging Tests (4 Tests)
```typescript
describe('Debugging', () => {
  test('getStatCalculationDetails returns steps');
  test('Calculation details include all modifiers');
  test('Empty stat returns null details');
  test('Calculation steps readable format');
});
```

---

## 📊 Coverage-Ziele

- **Line Coverage:** 95%+
- **Branch Coverage:** 90%+
- **Function Coverage:** 100%

---

## ✅ Definition of Done

- [ ] Alle 58 Tests implementiert
- [ ] Alle Tests bestehen
- [ ] Coverage-Ziele erreicht
- [ ] Edge Cases abgedeckt
- [ ] Performance Tests (Cache)
- [ ] Integration Tests mit EntityManager
