# Task 276: Derived Stats Tests

**Phase:** 1.2 Stat System  
**Priority:** 🔴 CRITICAL  
**Geschätzte Zeit:** 6-7 Stunden  
**Abhängigkeiten:** Task 275

## 🧪 Test-Suiten

### 1. Formula Evaluation (8 Tests)
- Simple formula: a * b
- Complex formula: a * 5 + b * 2
- Division formula: a / b
- Power formula: a ^ 2
- Function: max(a, b)
- Function: min(a, b)
- Function: floor(a / b)
- Nested functions: max(min(a, 100), 0)

### 2. Dependency Management (6 Tests)
- Detect circular dependency (A→B→A)
- Detect deep circular (A→B→C→A)
- Build dependency graph
- Topological sort (update order)
- Multiple independent derived stats
- Chain of derived stats (A→B→C)

### 3. Auto-Update (6 Tests)
- Update when dependency changes
- Update multiple derived stats
- Update chain (A changes → B updates → C updates)
- No update if value unchanged
- Event emitted after update
- Performance: 100 stats, 50 derived

### 4. Edge Cases (8 Tests)
- Division by zero returns default
- Missing dependency returns default
- Invalid formula throws error
- Negative values handled
- Decimal values precision
- Formula with constants
- Empty dependencies array
- Derived stat as dependency

### 5. Security (4 Tests)
- Reject malicious code (eval attempt)
- Whitelist characters only
- Function injection blocked
- Safe expression evaluation

**Total:** 32 Tests

---

## ✅ Definition of Done
- [ ] Alle 32 Tests implementiert
- [ ] 95%+ Coverage
- [ ] Security Tests bestehen
