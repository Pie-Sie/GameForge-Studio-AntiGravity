# Task 263: EntityListWidget

**Status:** ⏳ Pending | **Priority:** HIGH | **Phase:** P1.1 | **Time:** 5-6h

## 🎯 Ziel
Widget zur Anzeige einer Entity-Collection (Filter, Sort, Search, Pagination).

## 📋 Requirements
- ✅ Display Entity List (Icon, Name, Stats)
- ✅ Filter by Template
- ✅ Sort by Name/Date
- ✅ Search by Name
- ✅ Pagination (20 items per page)
- ✅ Click Entity → Open EntityInspector
- ✅ EventBus Integration (entity:created → refresh list)

## 📁 Dateien
- `src/core/widgets/EntityListWidget.tsx`
- `src/core/widgets/EntityListWidget.manifest.json`

## 🔧 Implementierung

```typescript
interface EntityListWidgetProps {
    config: {
        templateId?: string; // Filter by template
        ownerId?: string; // Filter by owner
        limit?: number;
    };
}

export const EntityListWidget: React.FC<EntityListWidgetProps> = ({ config }) => {
    const [entities, setEntities] = useState<Entity[]>([]);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<'name' | 'createdAt'>('name');
    const [page, setPage] = useState(0);
    const [selectedEntity, setSelectedEntity] = useState<string | null>(null);

    useEffect(() => {
        loadEntities();
        
        // Subscribe to entity:created
        const handleCreated = () => loadEntities();
        EventBus.getInstance().subscribe('entity:created', handleCreated);
        
        return () => {
            EventBus.getInstance().unsubscribe('entity:created', handleCreated);
        };
    }, [config, search, sortBy, page]);

    const loadEntities = async () => {
        const results = await EntityManager.getInstance().queryEntities({
            templateId: config.templateId,
            ownerId: config.ownerId,
            limit: config.limit || 20,
            offset: page * 20,
            sortBy,
            sortOrder: 'asc'
        });
        
        // Filter by search
        const filtered = search
            ? results.filter(e => e.name.toLowerCase().includes(search.toLowerCase()))
            : results;
        
        setEntities(filtered);
    };

    return (
        <ListContainer>
            {/* Search + Sort */}
            <ListHeader>
                <SearchInput
                    placeholder="Search entities..."
                    value={search}
                    onChange={setSearch}
                />
                <SortDropdown
                    value={sortBy}
                    onChange={setSortBy}
                    options={[
                        { value: 'name', label: 'Name' },
                        { value: 'createdAt', label: 'Created' }
                    ]}
                />
            </ListHeader>

            {/* Entity List */}
            <EntityList>
                {entities.map(entity => (
                    <EntityListItem
                        key={entity.$id}
                        onClick={() => setSelectedEntity(entity.$id)}
                    >
                        <EntityIcon>{entity.icon}</EntityIcon>
                        <EntityInfo>
                            <EntityName>{entity.name}</EntityName>
                            <EntityStats>
                                {Object.entries(entity.stats).slice(0, 3).map(([key, value]) => (
                                    <StatBadge key={key}>{key}: {value}</StatBadge>
                                ))}
                            </EntityStats>
                        </EntityInfo>
                    </EntityListItem>
                ))}
            </EntityList>

            {/* Pagination */}
            <Pagination>
                <PrevButton onClick={() => setPage(p => Math.max(0, p - 1))}>
                    ← Previous
                </PrevButton>
                <PageInfo>Page {page + 1}</PageInfo>
                <NextButton onClick={() => setPage(p => p + 1)}>
                    Next →
                </NextButton>
            </Pagination>

            {/* Inspector Modal */}
            {selectedEntity && (
                <Modal onClose={() => setSelectedEntity(null)}>
                    <EntityInspector
                        entityId={selectedEntity}
                        onClose={() => setSelectedEntity(null)}
                    />
                </Modal>
            )}
        </ListContainer>
    );
};
```

## 🧪 Tests
- Render entity list
- Search entities
- Sort by name/date
- Pagination
- Click entity → open inspector
- EventBus entity:created refresh

## ✅ Done
- [ ] EntityListWidget.tsx
- [ ] EntityListWidget.manifest.json
- [ ] Tests (10+)
- [ ] SystemTestPanel Button
