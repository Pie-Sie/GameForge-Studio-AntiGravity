# Bug Log - GameForge Studio

This file tracks critical bugs discovered during development, their root causes, fixes, and lessons learned.

---

## [CRITICAL] entityId=0 Falsy Value Bug

**Date:** 2025-11-18  
**Reporter:** AI Agent (Runtime Testing)  
**Severity:** Critical  
**Impact:** ALL nodes using entity IDs fail for entity 0

### Description

GetCurrentHealthNode and GetMaxHealthNode returned 0 for all entities when `entityId = 0` was passed to `execute()`. The nodes interpreted entity ID 0 as "no entity" instead of "entity with ID 0".

### Reproduction Steps

1. Create runtime entity: `entityManager.createRuntimeEntity()` → Returns 0 (first entity)
2. Add HealthComponent with currentHealth=75, maxHealth=100
3. Execute GetCurrentHealthNode: `node.execute({ entityId: 0 })`
4. **Expected:** Returns { value: 75 }
5. **Actual:** Returns { value: 0 }

### Root Cause

Both nodes used the logical OR operator (`||`) for optional parameter handling:

```typescript
// ❌ WRONG - Treats 0 as falsy
const entityId = inputs.entityId || '';
```

When `entityId = 0`:
- JavaScript evaluates `0 || ''` 
- Since `0` is falsy, it returns `''` (empty string)
- Node then tries to parse `''` as entity ID
- Result: No entity found, returns default value 0

### Fix

Changed to nullish coalescing operator (`??`):

```typescript
// ✅ CORRECT - Only treats null/undefined as missing
const entityId = inputs.entityId ?? '';
```

**Files Changed:**
- `src/core/logic/nodes/data/GetCurrentHealthNode.ts` (line 52)
- `src/core/logic/nodes/data/GetMaxHealthNode.ts` (line 52)

### Validation

**Test Script:** `scripts/[TEST]_health-progressbar-runtime.ts`

```
[TEST] Step 4: Test GetCurrentHealthNode (real ECS integration)
[ANALYSIS] Executing GetCurrentHealthNode with entityId=0 (type: number)
[ANALYSIS] GetCurrentHealthNode emitted: value=75
[SUCCESS] GetCurrentHealthNode: Correct value (75) emitted via node:state event
```

### Impact Analysis

**Affected Nodes (Potential):**
- ✅ GetCurrentHealthNode (FIXED)
- ✅ GetMaxHealthNode (FIXED)
- ⚠️ ModifyHealthActionNode (needs review)
- ⚠️ GetComponentValueNode (needs review)
- ⚠️ SetComponentValueNode (needs review)
- ⚠️ Any node using `inputs.entityId || defaultValue` pattern

**Severity Justification:**
- Entity 0 is the FIRST entity created by EntityManager
- In many games, entity 0 = Player Character
- Bug would make Player Character stats unusable
- Template Admins would see "broken" nodes with no error message
- Hard to debug (no console errors, just wrong values)

### Lessons Learned

1. **ALWAYS use `??` instead of `||` for optional parameters**
   - `||` checks for falsy values (0, false, '', null, undefined)
   - `??` only checks for null/undefined
   - For entity IDs, 0 is a VALID value!

2. **Test edge cases explicitly**
   - Entity 0 is a common edge case
   - Runtime integration tests catch these bugs
   - Unit tests with mocks might miss this (mocked entity IDs are usually > 0)

3. **Document parameter semantics**
   - Add JSDoc: `@param {number} entityId - Entity ID (0 is valid)`
   - Clarify: "0 is a valid entity ID, not 'no entity'"

4. **Code Review Checklist**
   - Search codebase for `|| ''` pattern with numeric inputs
   - Replace with `??` where 0/false are valid values
   - Add tests for edge cases (0, negative numbers, etc.)

### Related Issues

- None (first occurrence)

### Prevention

**New Rule for Node Development:**
```typescript
// ✅ DO: Use nullish coalescing for optional numeric/boolean params
const entityId = inputs.entityId ?? -1; // -1 = invalid entity
const isActive = inputs.isActive ?? true; // true = default

// ❌ DON'T: Use logical OR with numeric/boolean params
const entityId = inputs.entityId || -1; // Breaks for entityId=0
const isActive = inputs.isActive || true; // Breaks for isActive=false
```

**Code Review Checklist Item:**
- [ ] All nodes using entity IDs handle 0 correctly
- [ ] All nodes using boolean flags handle false correctly
- [ ] All optional parameters use `??` not `||`

---

## Template for Future Bugs

```markdown
## [SEVERITY] Bug Title

**Date:** YYYY-MM-DD
**Reporter:** Name
**Severity:** Critical / High / Medium / Low
**Impact:** One-line summary

### Description
What went wrong?

### Reproduction Steps
1. Step 1
2. Step 2
3. Expected: X
4. Actual: Y

### Root Cause
Why did it happen?

### Fix
How was it resolved?

**Files Changed:**
- path/to/file.ts (line X)

### Validation
How was the fix verified?

### Impact Analysis
What else could be affected?

### Lessons Learned
What did we learn? How to prevent in future?

### Related Issues
Links to related bugs/tasks

### Prevention
Rules/patterns to avoid this in future
```
