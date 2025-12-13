# Task 262: EntityInspector Tests + Docs

**Status:** ⏳ Pending | **Priority:** MEDIUM | **Phase:** P1.1 | **Time:** 3-4h

## 🧪 Tests (20+ Tests)

### EntityInspector:
- Render entity info
- Toggle edit mode
- Save changes
- Cancel changes
- Display validation errors
- EventBus integration

### EntityPropertyEditor:
- Render string input
- Render number input
- Render boolean checkbox
- Render array tags
- Render object JSON editor
- Validate required field
- Validate min/max
- Display error messages

### EntityStatEditor:
- Render stat bars
- Edit stat value
- Clamp to min/max
- Derived stats read-only
- Color coding (low/mid/high)

## 📚 Dokumentation

### docs/ui/ENTITY_INSPECTOR.md:
1. **Übersicht** - EntityInspector Komponente
2. **Props** - entityId, onClose
3. **Sections** - Properties, Stats, Relations
4. **Edit Mode** - Toggle, Save, Cancel
5. **Property Editor** - Dynamic Forms
6. **Stat Editor** - Bars, Constraints
7. **Examples** - Usage in Windows Editor

## ✅ Done
- [ ] tests/unit/EntityInspector.test.tsx
- [ ] tests/unit/EntityPropertyEditor.test.tsx
- [ ] tests/unit/EntityStatEditor.test.tsx
- [ ] docs/ui/ENTITY_INSPECTOR.md
