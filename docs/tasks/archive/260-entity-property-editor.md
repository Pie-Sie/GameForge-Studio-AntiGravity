# Task 260: Entity Property Editor

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 4-5h

## 🎯 Ziel
Dynamic Form Generator für Entity Properties (basierend auf propertySchema).

## 📋 Requirements
- ✅ Generate Input Fields from propertySchema
- ✅ Type-specific Inputs:
  - string → TextInput
  - number → NumberInput
  - boolean → Checkbox
  - array → TagInput
  - object → JsonEditor
- ✅ Validation (required, min, max, pattern, enum)
- ✅ Validation Error Display
- ✅ onChange Callback

## 🔧 Implementierung

```typescript
interface EntityPropertyEditorProps {
    entity: Entity;
    template: EntityTemplate;
    isEditMode: boolean;
    onChange: (properties: Record<string, any>) => void;
}

export const EntityPropertyEditor: React.FC<EntityPropertyEditorProps> = ({
    entity,
    template,
    isEditMode,
    onChange
}) => {
    const [properties, setProperties] = useState(entity.properties);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handlePropertyChange = (key: string, value: any) => {
        const updated = { ...properties, [key]: value };
        setProperties(updated);
        
        // Validate
        const propDef = template.propertySchema.find(p => p.key === key);
        const error = validateProperty(value, propDef);
        setErrors({ ...errors, [key]: error });
        
        onChange(updated);
    };

    return (
        <PropertyGrid>
            {template.propertySchema.map(propDef => (
                <PropertyField key={propDef.key}>
                    <Label>
                        {propDef.label}
                        {propDef.required && <RequiredStar>*</RequiredStar>}
                    </Label>
                    
                    {renderInput(propDef, properties[propDef.key], isEditMode, handlePropertyChange)}
                    
                    {errors[propDef.key] && (
                        <ErrorMessage>{errors[propDef.key]}</ErrorMessage>
                    )}
                </PropertyField>
            ))}
        </PropertyGrid>
    );
};

function renderInput(propDef: PropertyDefinition, value: any, isEditMode: boolean, onChange: (key: string, value: any) => void) {
    if (!isEditMode) {
        return <ValueDisplay>{value}</ValueDisplay>;
    }

    switch (propDef.type) {
        case 'string':
            return <TextInput value={value} onChange={(v) => onChange(propDef.key, v)} />;
        case 'number':
            return <NumberInput value={value} min={propDef.validation?.min} max={propDef.validation?.max} onChange={(v) => onChange(propDef.key, v)} />;
        case 'boolean':
            return <Checkbox checked={value} onChange={(v) => onChange(propDef.key, v)} />;
        case 'array':
            return <TagInput tags={value} onChange={(v) => onChange(propDef.key, v)} />;
        case 'object':
            return <JsonEditor value={value} onChange={(v) => onChange(propDef.key, v)} />;
        default:
            return <ValueDisplay>{value}</ValueDisplay>;
    }
}
```

## 🧪 Tests
- Render all property types
- Validate required field
- Validate min/max
- Validate pattern
- Display error messages
- onChange callback

## ✅ Done
- [ ] EntityPropertyEditor.tsx
- [ ] Tests (10+)
