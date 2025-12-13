# Task 253: Entity Template System

**Status:** ⏳ Pending | **Priority:** CRITICAL | **Phase:** P1.1 | **Time:** 6-8h

## 🎯 Ziel
Entity Template System - SuperAdmins definieren Blueprints (Character, Item, Quest Templates) aus denen Entities erstellt werden.

## 📋 Requirements

### Funktional:
- ✅ Template Definition (name, category, icon, properties, stats)
- ✅ Default Values (defaultProperties, defaultStats)
- ✅ Property Schema (type, required, validation)
- ✅ Stat Schema (min, max, defaultValue)
- ✅ Template Categories (Character, Item, Quest, etc.)
- ✅ Template Inheritance (BaseTemplate → SpecificTemplate)
- ✅ Validation (validate properties against schema)

### Technisch:
- ✅ TemplateManager (Singleton)
- ✅ Appwrite Database Integration
- ✅ Cache Layer
- ✅ EventBus Integration

## 📁 Dateien

### Neu:
- `src/core/ecs/TemplateManager.ts`
- `src/core/ecs/types/Template.types.ts`
- `src/core/ecs/validators/TemplateValidator.ts`
- `docs/systems/ENTITY_TEMPLATE_SYSTEM.md`

## 🔧 Implementierung

### Template.types.ts:
```typescript
export interface EntityTemplate {
    $id: string;
    name: string;
    description: string;
    category: 'character' | 'item' | 'quest' | 'location' | 'custom';
    icon: string;
    
    // Property Schema
    propertySchema: PropertyDefinition[];
    defaultProperties: Record<string, any>;
    
    // Stat Schema
    statSchema: StatDefinition[];
    defaultStats: Record<string, number>;
    
    // Inheritance
    extendsTemplateId?: string;
    
    // Metadata
    version: string;
    author: string;
    tags: string[];
}

export interface PropertyDefinition {
    key: string;
    label: string;
    type: 'string' | 'number' | 'boolean' | 'array' | 'object';
    required: boolean;
    defaultValue?: any;
    validation?: {
        min?: number;
        max?: number;
        pattern?: string;
        enum?: any[];
    };
}

export interface StatDefinition {
    key: string;
    label: string;
    min: number;
    max: number;
    defaultValue: number;
    category: 'primary' | 'secondary' | 'derived';
}
```

### TemplateManager.ts:
```typescript
export class TemplateManager {
    private static instance: TemplateManager;
    
    async createTemplate(input: CreateTemplateInput): Promise<EntityTemplate> {}
    async getTemplate(templateId: string): Promise<EntityTemplate | null> {}
    async updateTemplate(templateId: string, updates: UpdateTemplateInput): Promise<EntityTemplate> {}
    async deleteTemplate(templateId: string): Promise<void> {}
    async queryTemplates(options: TemplateQueryOptions): Promise<EntityTemplate[]> {}
    async validateEntity(entity: Entity, template: EntityTemplate): Promise<ValidationResult> {}
}
```

## 🧪 Tests
- Create Template
- Get Template (Cache Hit/Miss)
- Update Template
- Delete Template
- Query Templates by Category
- Template Inheritance
- Validate Entity against Template

## ✅ Done
- [ ] TemplateManager.ts implementiert
- [ ] Template.types.ts erstellt
- [ ] TemplateValidator.ts implementiert
- [ ] Tests geschrieben (15+ Tests)
- [ ] SystemTestPanel Button
- [ ] Dokumentation
