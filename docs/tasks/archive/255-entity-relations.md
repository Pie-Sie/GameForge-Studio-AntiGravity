# Task 255: Entity Relations System

**Status:** ⏳ Pending | **Priority:** CRITICAL | **Phase:** P1.1 | **Time:** 6-8h

## 🎯 Ziel
Parent-Child Relations, Many-to-Many References, Bidirectional Relations, Cascade Delete.

## 📋 Requirements
- ✅ Parent-Child Relations (1:N)
- ✅ References (M:N)
- ✅ Bidirectional Updates (child.parentId ↔ parent.children[])
- ✅ Cascade Delete Options (cascade | restrict | set-null)
- ✅ Circular Dependency Detection
- ✅ Orphan Prevention

## 📁 Dateien
- `src/core/ecs/RelationManager.ts`
- `src/core/ecs/types/Relation.types.ts`

## 🔧 Implementierung

### Relation.types.ts:
```typescript
export interface EntityRelation {
    sourceId: string;
    targetId: string;
    type: 'parent-child' | 'reference';
    cascadeDelete: 'cascade' | 'restrict' | 'set-null';
}

export interface RelationManager {
    setParent(childId: string, parentId: string): Promise<void>;
    removeParent(childId: string): Promise<void>;
    getChildren(parentId: string): Promise<Entity[]>;
    getParent(childId: string): Promise<Entity | null>;
    addReference(sourceId: string, targetId: string): Promise<void>;
    removeReference(sourceId: string, targetId: string): Promise<void>;
    getReferences(entityId: string): Promise<Entity[]>;
}
```

### RelationManager.ts Core:
```typescript
export class RelationManager {
    async setParent(childId: string, parentId: string): Promise<void> {
        // 1. Check circular dependency
        if (await this.wouldCreateCycle(childId, parentId)) {
            throw new Error('Circular dependency detected');
        }
        
        // 2. Update child.parentId
        await entityManager.updateEntity(childId, { parentId });
        
        // 3. Update parent.children[]
        const parent = await entityManager.getEntity(parentId);
        await entityManager.updateEntity(parentId, {
            children: [...(parent.children || []), childId]
        });
    }
    
    async deleteWithCascade(entityId: string): Promise<void> {
        const entity = await entityManager.getEntity(entityId);
        
        // Get cascade rules from template
        const cascadeRule = entity.cascadeDelete || 'restrict';
        
        if (cascadeRule === 'cascade') {
            // Delete all children
            const children = await this.getChildren(entityId);
            for (const child of children) {
                await this.deleteWithCascade(child.$id);
            }
        } else if (cascadeRule === 'restrict') {
            const children = await this.getChildren(entityId);
            if (children.length > 0) {
                throw new Error('Cannot delete: Entity has children');
            }
        } else if (cascadeRule === 'set-null') {
            // Remove parent reference from children
            const children = await this.getChildren(entityId);
            for (const child of children) {
                await this.removeParent(child.$id);
            }
        }
        
        await entityManager.deleteEntity(entityId, true);
    }
}
```

## 🧪 Tests
- setParent() - bidirectional update
- Circular dependency detection
- Cascade delete
- Restrict delete (has children)
- Set-null delete
- getChildren() recursive

## ✅ Done
- [ ] RelationManager.ts
- [ ] Relation.types.ts
- [ ] Tests (12+)
- [ ] SystemTestPanel Button
