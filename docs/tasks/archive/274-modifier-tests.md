# Task 274: Modifier Tests

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 6-7 Stunden  
**Abhängigkeiten:** Task 273

## 🧪 Test-Suiten

### 1. Flat Modifiers (6 Tests)
- Add single flat modifier
- Add multiple flat modifiers (stack)
- Flat modifier with priority
- Remove flat modifier
- Flat modifier with expiry
- Flat modifier non-stackable

### 2. Percentage Modifiers (6 Tests)
- Add single percentage modifier
- Multiple percentage modifiers stack
- Percentage based on BASE value
- Remove percentage modifier
- Percentage with priority
- Percentage modifier expires

### 3. Multiplicative Modifiers (6 Tests)
- Add multiplicative modifier
- Multiple multiplicative modifiers (multiply together)
- Mult modifier priority
- Remove mult modifier
- Mult modifier expires
- Edge case: ×0 modifier

### 4. Modifier Ordering (8 Tests)
- Flat → Percentage → Multiplicative order
- Priority within same type
- Complex combination (all 3 types)
- Priority override default order
- Multiple sources same priority
- Recalculation after priority change
- Visual calculation steps
- Performance: 100+ modifiers

### 5. Source Management (6 Tests)
- Remove by source (single stat)
- Remove by source (all stats)
- Get modifiers by source
- Non-stackable per source
- Multiple sources same stat
- Source metadata preserved

### 6. Expiry System (6 Tests)
- Auto-cleanup on recalculate
- Manual cleanup expired
- Expired not applied
- Future expiry preserved
- cleanupExpiredModifiers batch
- Expiry event emitted

**Total:** 38 Tests

---

## ✅ Definition of Done
- [ ] Alle 38 Tests implementiert
- [ ] 95%+ Coverage
- [ ] Performance Tests
