# Task 264: EntityCardWidget

**Status:** ⏳ Pending | **Priority:** MEDIUM | **Phase:** P1.1 | **Time:** 3-4h

## 🎯 Ziel
Compact Card View für einzelne Entity (Icon, Name, Primary Stat).

## 📋 Requirements
- ✅ Display Entity Icon
- ✅ Display Entity Name
- ✅ Display Primary Stat (HP Bar)
- ✅ Compact View (150x200px)
- ✅ Click → Open EntityInspector
- ✅ Configurable (which stat to display)

## 📁 Dateien
- `src/core/widgets/EntityCardWidget.tsx`
- `src/core/widgets/EntityCardWidget.manifest.json`

## 🔧 Implementierung

```typescript
interface EntityCardWidgetProps {
    config: {
        entityId: string;
        showStat?: string; // e.g., 'hp'
    };
}

export const EntityCardWidget: React.FC<EntityCardWidgetProps> = ({ config }) => {
    const [entity, setEntity] = useState<Entity | null>(null);
    const [showInspector, setShowInspector] = useState(false);

    useEffect(() => {
        loadEntity();
        
        // Subscribe to entity:updated
        const handleUpdated = (payload: any) => {
            if (payload.entityId === config.entityId) {
                loadEntity();
            }
        };
        
        EventBus.getInstance().subscribe('entity:updated', handleUpdated);
        
        return () => {
            EventBus.getInstance().unsubscribe('entity:updated', handleUpdated);
        };
    }, [config.entityId]);

    const loadEntity = async () => {
        const e = await EntityManager.getInstance().getEntity(config.entityId);
        setEntity(e);
    };

    if (!entity) return <LoadingCard>Loading...</LoadingCard>;

    const statKey = config.showStat || 'hp';
    const statValue = entity.stats[statKey] || 0;

    return (
        <>
            <CardContainer onClick={() => setShowInspector(true)}>
                <CardIcon>{entity.icon}</CardIcon>
                <CardName>{entity.name}</CardName>
                
                {config.showStat && (
                    <StatBar>
                        <StatBarFill percentage={(statValue / 100) * 100} />
                        <StatLabel>{statKey.toUpperCase()}: {statValue}</StatLabel>
                    </StatBar>
                )}
            </CardContainer>

            {showInspector && (
                <Modal onClose={() => setShowInspector(false)}>
                    <EntityInspector
                        entityId={entity.$id}
                        onClose={() => setShowInspector(false)}
                    />
                </Modal>
            )}
        </>
    );
};
```

## 🧪 Tests
- Render entity card
- Display stat bar
- Click → open inspector
- EventBus entity:updated refresh

## ✅ Done
- [ ] EntityCardWidget.tsx
- [ ] EntityCardWidget.manifest.json
- [ ] Tests (6+)
- [ ] SystemTestPanel Button
