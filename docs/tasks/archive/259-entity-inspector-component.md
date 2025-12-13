# Task 259: EntityInspector Component

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 5-6h

## 🎯 Ziel
React Component für Entity-Inspektion (Properties, Stats, Relations anzeigen/bearbeiten).

## 📋 Requirements
- ✅ Display Entity Info (Name, Icon, Status)
- ✅ Display Properties (from propertySchema)
- ✅ Display Stats (from statSchema)
- ✅ Display Relations (Parent, Children, References)
- ✅ Edit Mode Toggle (View ↔ Edit)
- ✅ Save Changes Button
- ✅ Validation Errors Display
- ✅ EventBus Integration (entity:updated)

## 📁 Dateien
- `src/core/ui/EntityInspector.tsx`
- `src/core/ui/EntityInspector.styles.ts`

## 🔧 Implementierung

```typescript
interface EntityInspectorProps {
    entityId: string;
    onClose?: () => void;
}

export const EntityInspector: React.FC<EntityInspectorProps> = ({ entityId, onClose }) => {
    const [entity, setEntity] = useState<Entity | null>(null);
    const [template, setTemplate] = useState<EntityTemplate | null>(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [changes, setChanges] = useState<Partial<Entity>>({});

    useEffect(() => {
        loadEntity();
    }, [entityId]);

    const loadEntity = async () => {
        const e = await EntityManager.getInstance().getEntity(entityId);
        setEntity(e);
        
        if (e) {
            const t = await TemplateManager.getInstance().getTemplate(e.templateId);
            setTemplate(t);
        }
    };

    const handleSave = async () => {
        await EntityManager.getInstance().updateEntity(entityId, changes);
        setIsEditMode(false);
        setChanges({});
        await loadEntity();
    };

    return (
        <InspectorContainer>
            {/* Header */}
            <InspectorHeader>
                <EntityIcon>{entity?.icon}</EntityIcon>
                <EntityName>{entity?.name}</EntityName>
                <StatusBadge status={entity?.status}>{entity?.status}</StatusBadge>
                <EditButton onClick={() => setIsEditMode(!isEditMode)}>
                    {isEditMode ? '✖ Cancel' : '✏️ Edit'}
                </EditButton>
            </InspectorHeader>

            {/* Properties Section */}
            <InspectorSection title="Properties">
                <EntityPropertyEditor
                    entity={entity}
                    template={template}
                    isEditMode={isEditMode}
                    onChange={(properties) => setChanges({ ...changes, properties })}
                />
            </InspectorSection>

            {/* Stats Section */}
            <InspectorSection title="Stats">
                <EntityStatEditor
                    entity={entity}
                    template={template}
                    isEditMode={isEditMode}
                    onChange={(stats) => setChanges({ ...changes, stats })}
                />
            </InspectorSection>

            {/* Relations Section */}
            <InspectorSection title="Relations">
                <EntityRelationsView entityId={entityId} />
            </InspectorSection>

            {/* Save Button */}
            {isEditMode && (
                <SaveButton onClick={handleSave}>
                    💾 Save Changes
                </SaveButton>
            )}
        </InspectorContainer>
    );
};
```

## 🧪 Tests
- Render Entity Info
- Toggle Edit Mode
- Save Changes
- Validation Errors
- EventBus entity:updated

## ✅ Done
- [ ] EntityInspector.tsx
- [ ] EntityInspector.styles.ts
- [ ] Tests (8+)
- [ ] SystemTestPanel Button
