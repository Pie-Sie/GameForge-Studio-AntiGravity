# Task 257: Entity Hierarchy Traversal

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 4-5h

## 🎯 Ziel
Effiziente Hierarchie-Traversierung (getAncestors, getDescendants, getSiblings).

## 📋 Requirements
- ✅ getAncestors(entityId) - alle Parents bis root
- ✅ getDescendants(entityId, depth?) - alle Children rekursiv
- ✅ getSiblings(entityId) - Entities mit gleichem Parent
- ✅ getRoot(entityId) - Top-Level Parent
- ✅ getDepth(entityId) - Hierarchie-Ebene (0 = root)
- ✅ Performance: Cache Hierarchy Paths

## 🔧 Implementierung

```typescript
export class HierarchyTraverser {
    /**
     * Get all ancestors (parent, grandparent, ...)
     */
    async getAncestors(entityId: string): Promise<Entity[]> {
        const ancestors: Entity[] = [];
        let current = await entityManager.getEntity(entityId);
        
        while (current?.parentId) {
            const parent = await entityManager.getEntity(current.parentId);
            if (!parent) break;
            ancestors.push(parent);
            current = parent;
        }
        
        return ancestors;
    }
    
    /**
     * Get all descendants (children, grandchildren, ...)
     */
    async getDescendants(entityId: string, maxDepth?: number): Promise<Entity[]> {
        const descendants: Entity[] = [];
        
        async function traverse(id: string, depth: number) {
            if (maxDepth && depth >= maxDepth) return;
            
            const children = await relationManager.getChildren(id);
            descendants.push(...children);
            
            for (const child of children) {
                await traverse(child.$id, depth + 1);
            }
        }
        
        await traverse(entityId, 0);
        return descendants;
    }
    
    /**
     * Get siblings (entities with same parent)
     */
    async getSiblings(entityId: string): Promise<Entity[]> {
        const entity = await entityManager.getEntity(entityId);
        if (!entity?.parentId) return [];
        
        const siblings = await relationManager.getChildren(entity.parentId);
        return siblings.filter(s => s.$id !== entityId);
    }
}
```

## 🧪 Tests
- getAncestors() - 3-level hierarchy
- getDescendants() - recursive
- getDescendants(depth=2) - max depth
- getSiblings() - same parent
- getRoot() - top-level
- Performance: 1000 entities hierarchy

## ✅ Done
- [ ] HierarchyTraverser.ts
- [ ] Tests (10+)
- [ ] Performance Optimizations
