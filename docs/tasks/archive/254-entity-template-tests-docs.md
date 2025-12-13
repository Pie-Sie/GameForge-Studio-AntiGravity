# Task 254: Entity Template Tests + Docs

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 3-4h

## 🎯 Ziel
Vollständige Test-Coverage + Dokumentation für Entity Template System.

## 📁 Dateien

### Tests:
- `tests/unit/TemplateManager.test.ts` (20+ Tests)
- `tests/integration/TemplateManager.integration.test.ts`
- `tests/unit/TemplateValidator.test.ts` (15+ Tests)

### Dokumentation:
- `docs/systems/ENTITY_TEMPLATE_SYSTEM.md` (Tutorial + API)
- `docs/examples/template-examples.md` (10+ Examples)

## 🧪 Test Coverage

### TemplateManager Tests:
- createTemplate() - success
- createTemplate() - validation error
- getTemplate() - cache hit/miss
- updateTemplate() - merge propertySchema
- deleteTemplate() - cascade to entities?
- queryTemplates() - filter by category
- Template Inheritance - extends base template
- validateEntity() - valid entity
- validateEntity() - invalid property type
- validateEntity() - missing required property
- validateEntity() - stat out of range

### TemplateValidator Tests:
- validatePropertySchema() - valid schema
- validatePropertySchema() - invalid type
- validateStatSchema() - valid schema
- validateStatSchema() - min > max
- validateEntityAgainstTemplate() - all checks
- validateInheritance() - circular dependency detection

## 📚 Dokumentation

### Template System Tutorial:
1. Create Character Template (properties + stats)
2. Create Item Template (inheritance from base)
3. Validate Entity against Template
4. Query Templates by Category
5. Update Template Schema (migration)

### Examples:
- Character Template (HP, MP, Level, Class)
- Item Template (Name, Type, Rarity, Stats)
- Quest Template (Title, Description, Rewards)
- Template Inheritance (Weapon extends Item)

## ✅ Done
- [ ] TemplateManager.test.ts (20+ Tests)
- [ ] TemplateValidator.test.ts (15+ Tests)
- [ ] Integration Tests
- [ ] docs/systems/ENTITY_TEMPLATE_SYSTEM.md
- [ ] docs/examples/template-examples.md
- [ ] Test Coverage > 90%
