# Task 256: Entity Relations Tests

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 3-4h

## 🧪 Tests (15+ Tests)

### setParent():
- Set parent successfully
- Update both child.parentId and parent.children[]
- Detect circular dependency (A → B → A)
- Prevent self-reference (A → A)

### removeParent():
- Remove parent successfully
- Update both entities
- Handle orphan

### getChildren():
- Get direct children
- Get recursive children (all descendants)
- Empty children array

### addReference():
- Add M:N reference
- Bidirectional update

### Cascade Delete:
- Cascade: Delete all children
- Restrict: Throw error if has children
- Set-null: Remove parent reference from children

### Edge Cases:
- Delete entity with 100+ children (performance)
- Circular dependency A → B → C → A
- Multi-level hierarchy (depth 10+)

## ✅ Done
- [ ] tests/unit/RelationManager.test.ts
- [ ] tests/integration/RelationManager.integration.test.ts
- [ ] Coverage > 90%
