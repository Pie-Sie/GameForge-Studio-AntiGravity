# Task 261: Entity Stat Editor

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 4-5h

## 🎯 Ziel
Visual Stat Editor mit Bars, Modifiers, Min/Max Constraints.

## 📋 Requirements
- ✅ Stat Bars (HP: [████████░░] 80/100)
- ✅ Base Value + Modifiers Display (HP: 100 + 20 = 120)
- ✅ Min/Max Constraints (from statSchema)
- ✅ Derived Stats (read-only, calculated)
- ✅ Color Coding (low = red, mid = orange, high = green)
- ✅ Edit Mode (NumberInput)

## 🔧 Implementierung

```typescript
interface EntityStatEditorProps {
    entity: Entity;
    template: EntityTemplate;
    isEditMode: boolean;
    onChange: (stats: Record<string, number>) => void;
}

export const EntityStatEditor: React.FC<EntityStatEditorProps> = ({
    entity,
    template,
    isEditMode,
    onChange
}) => {
    const [stats, setStats] = useState(entity.stats);

    const handleStatChange = (key: string, value: number) => {
        const statDef = template.statSchema.find(s => s.key === key);
        
        // Clamp to min/max
        const clamped = Math.max(statDef.min, Math.min(statDef.max, value));
        
        const updated = { ...stats, [key]: clamped };
        setStats(updated);
        onChange(updated);
    };

    return (
        <StatGrid>
            {template.statSchema.map(statDef => {
                const value = stats[statDef.key] || statDef.defaultValue;
                const percentage = ((value - statDef.min) / (statDef.max - statDef.min)) * 100;
                const isDerived = statDef.category === 'derived';

                return (
                    <StatRow key={statDef.key}>
                        <StatLabel>{statDef.label}</StatLabel>
                        
                        {isEditMode && !isDerived ? (
                            <NumberInput
                                value={value}
                                min={statDef.min}
                                max={statDef.max}
                                onChange={(v) => handleStatChange(statDef.key, v)}
                            />
                        ) : (
                            <>
                                <StatBar>
                                    <StatBarFill 
                                        percentage={percentage}
                                        color={getStatColor(percentage)}
                                    />
                                </StatBar>
                                <StatValue>
                                    {value} / {statDef.max}
                                    {isDerived && <DerivedBadge>📊</DerivedBadge>}
                                </StatValue>
                            </>
                        )}
                    </StatRow>
                );
            })}
        </StatGrid>
    );
};

function getStatColor(percentage: number): string {
    if (percentage < 30) return '#f44336'; // red
    if (percentage < 70) return '#ff9800'; // orange
    return '#4CAF50'; // green
}
```

## 🧪 Tests
- Render stat bars
- Edit stat value
- Clamp to min/max
- Derived stats read-only
- Color coding

## ✅ Done
- [ ] EntityStatEditor.tsx
- [ ] Tests (8+)
