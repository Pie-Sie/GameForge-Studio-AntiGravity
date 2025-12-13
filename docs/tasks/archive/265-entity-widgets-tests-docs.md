# Task 265: Entity Widgets Tests + Docs

**Status:** ⏳ Pending | **Priority:** MEDIUM | **Phase:** P1.1 | **Time:** 3-4h

## 🧪 Tests (15+ Tests)

### EntityListWidget:
- Render entity list
- Search entities
- Sort by name
- Sort by createdAt
- Pagination (prev/next)
- Filter by templateId
- Click entity → open inspector
- EventBus entity:created refresh

### EntityCardWidget:
- Render entity card
- Display stat bar
- Click card → open inspector
- EventBus entity:updated refresh
- Loading state
- Error state (entity not found)

## 📚 Dokumentation

### docs/widgets/ENTITY_LIST_WIDGET.md:
- **Props:** templateId, ownerId, limit
- **Features:** Search, Sort, Pagination
- **Usage:** Display Character Inventory
- **Examples:** 10+ Examples

### docs/widgets/ENTITY_CARD_WIDGET.md:
- **Props:** entityId, showStat
- **Features:** Compact View, Click to Inspect
- **Usage:** Dashboard Cards
- **Examples:** 5+ Examples

## 🔧 Widget Registry Integration

```typescript
// src/core/widgets/widget-registry.ts
import { EntityListWidget } from './EntityListWidget';
import { EntityCardWidget } from './EntityCardWidget';

export const widgetRegistry = {
    ...existingWidgets,
    'entity-list-widget': EntityListWidget,
    'entity-card-widget': EntityCardWidget,
};
```

## 📦 Widget Manifests

### EntityListWidget.manifest.json:
```json
{
    "id": "entity-list-widget",
    "name": "Entity List Widget",
    "category": "Data Display",
    "requiresNode": false,
    "defaultProps": {
        "config": {
            "limit": 20
        }
    },
    "features": [
        {
            "id": "enable_search",
            "name": "Enable Search",
            "defaultValue": true,
            "propPath": "config.enableSearch"
        },
        {
            "id": "enable_pagination",
            "name": "Enable Pagination",
            "defaultValue": true,
            "propPath": "config.enablePagination"
        }
    ]
}
```

## ✅ Done
- [ ] tests/unit/EntityListWidget.test.tsx
- [ ] tests/unit/EntityCardWidget.test.tsx
- [ ] docs/widgets/ENTITY_LIST_WIDGET.md
- [ ] docs/widgets/ENTITY_CARD_WIDGET.md
- [ ] widget-registry.ts updated
- [ ] Manifest files created
