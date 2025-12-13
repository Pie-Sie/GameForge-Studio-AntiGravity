# Task 258: Entity Relations Documentation

**Status:** ⏳ Pending | **Priority:** MEDIUM | **Phase:** P1.1 | **Time:** 2-3h

## 📚 Dokumentation

### docs/systems/ENTITY_RELATIONS.md:
1. **Übersicht** - Parent-Child vs References
2. **Parent-Child Relations** - Hierarchie aufbauen
3. **Cascade Delete** - 3 Modi (cascade, restrict, set-null)
4. **Circular Dependencies** - Prävention
5. **Hierarchy Traversal** - Ancestors, Descendants, Siblings
6. **Performance** - Caching, Batch Operations
7. **Best Practices** - DO/DON'T
8. **Examples** - Character → Inventory → Items

### Examples:
```typescript
// Parent-Child
await relationManager.setParent('item-1', 'inventory-1');

// Cascade Delete
const character = await entityManager.getEntity('char-1');
character.cascadeDelete = 'cascade'; // delete all children
await relationManager.deleteWithCascade('char-1');

// Hierarchy Traversal
const ancestors = await hierarchyTraverser.getAncestors('item-1');
// [inventory-1, character-1, user-1]
```

## ✅ Done
- [ ] docs/systems/ENTITY_RELATIONS.md (15+ Seiten)
- [ ] docs/examples/relations-examples.md
- [ ] Diagramme (hierarchy tree)
