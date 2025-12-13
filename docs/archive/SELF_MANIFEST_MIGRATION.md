# Self-Manifest System Migration

## 🎯 Ziel

Jedes Widget, Node, Function und Asset definiert sein eigenes Manifest IM CODE.  
**KEINE zentrale Liste mehr** (WidgetManifestService.ts, node-manifest.json).

## ✅ Vorteile

1. **Single Source of Truth:** Name direkt im Widget-Code
2. **Externe Widgets:** Können sich selbst registrieren
3. **Hot-Reload:** Funktioniert automatisch
4. **Reduzierte Maintenance:** Keine Duplikate in DB/Service/Datei
5. **Type-Safety:** TypeScript prüft Manifest-Struktur

## 📋 Migration Status

### Phase 1: Interface & Registry ✅
- [x] `src/core/types/SelfManifest.ts` - Interface Definitionen
- [x] `src/core/services/WidgetRegistry.ts` - Widget Registry System
- [x] Beispiel: DisplayNodeValueWidget migriert

### Phase 2: Widget Migration (IN PROGRESS)
- [x] DisplayNodeValueWidget.tsx (Beispiel)
- [ ] TaskListWidget.tsx
- [ ] CreateTaskFormWidget.tsx
- [ ] HeadingWidget.tsx
- [ ] SpacerWidget.tsx
- [ ] ImageWidget.tsx
- [ ] ButtonWidget.tsx
- [ ] EmptyWindow.tsx
- [ ] EmptyPopup.tsx
- [ ] ClickCounterWidget.tsx
- [ ] ProgressBarWidget.tsx
- [ ] PercentageDisplayWidget.tsx

### Phase 3: Node Migration
- [ ] NodeRegistry.ts erstellen
- [ ] Alle Nodes migrieren (NODE_MANIFEST exportieren)
- [ ] node-manifest.json löschen

### Phase 4: Function Migration
- [ ] FunctionRegistry.ts erstellen
- [ ] Function-System anpassen

### Phase 5: Cleanup
- [ ] WidgetManifestService.ts löschen
- [ ] UIEditorPanel.tsx auf WidgetRegistry umstellen
- [ ] DB Seed-System anpassen
- [ ] Tests aktualisieren

## 🔧 Widget Migration Pattern

### ALT (Centralized):
```typescript
// WidgetManifestService.ts
{
    id: 'display-node-value',
    name: 'Display Node Value',
    properties: [...]
}

// DisplayNodeValueWidget.tsx
export default DisplayNodeValueWidget;
```

### NEU (Self-Manifest):
```typescript
// DisplayNodeValueWidget.tsx
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

const DisplayNodeValueWidget: React.FC<Props> = ({ ... }) => {
    // Widget Logic
};

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'display-node-value',
    name: 'Display Node Value',
    description: '...',
    category: 'Layout',
    properties: [...],
    styles: {...},
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register
WidgetRegistry.register(WIDGET_MANIFEST, DisplayNodeValueWidget);

export default DisplayNodeValueWidget;
```

## 🔄 UIEditorPanel Integration

### ALT:
```typescript
const componentRegistry: Record<string, React.ComponentType<any>> = {
    'display-node-value': DisplayNodeValueWidget,
    'task-list': TaskListWidget,
    // ... manuell pflegen
};
```

### NEU:
```typescript
// Automatisch durch Widget-Imports
import DisplayNodeValueWidget from './widgets/DisplayNodeValueWidget'; // registriert sich selbst!
import TaskListWidget from './widgets/TaskListWidget'; // registriert sich selbst!

// Usage
const Widget = WidgetRegistry.get(componentType);
if (!Widget) {
    console.error(`Widget '${componentType}' not found`);
    return null;
}
return <Widget {...props} />;
```

## 📦 DB Seed Integration

### Script: `scripts/generate-db-seed.ts`
```typescript
import { WidgetRegistry } from '../src/core/services/WidgetRegistry';

// Import alle Widgets (registrieren sich automatisch)
import '../src/core/ui/widgets/DisplayNodeValueWidget';
import '../src/core/ui/widgets/TaskListWidget';
// ...

// Generiere DB Seed aus Registry
const widgetSeeds = WidgetRegistry.getAllManifests().map(manifest => ({
    id: manifest.id,
    name: manifest.name,
    description: manifest.description,
    category: manifest.category,
    config: JSON.stringify({ properties: manifest.properties, styles: manifest.styles })
}));

// Write to db-seed.json
fs.writeFileSync('src/core/data/db-seed.json', JSON.stringify({ widgets: widgetSeeds }, null, 2));
```

## 🚀 Node Migration Pattern

```typescript
// CalculateStatNode.ts
export const NODE_MANIFEST: NodeManifest = {
    type: 'CalculateStatNode',
    name: 'Calculate Stat',
    category: 'Data',
    description: 'Calculates a stat value (base + modifier)',
    ports: {
        inputs: [
            { id: 'baseValue', name: 'Base Value', dataType: 'number' },
            { id: 'modifier', name: 'Modifier', dataType: 'number' }
        ],
        outputs: [
            { id: 'result', name: 'Result', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

NodeRegistry.register(NODE_MANIFEST, CalculateStatNode);
```

## ⏱️ Geschätzter Aufwand

- Phase 1: Interface & Registry - ✅ **DONE (1h)**
- Phase 2: Widget Migration - **4 Stunden** (12 Widgets à 20 Min)
- Phase 3: Node Migration - **3 Stunden** (ca. 20 Nodes)
- Phase 4: Function Migration - **2 Stunden**
- Phase 5: Cleanup & Testing - **2 Stunden**

**Total: ~12 Stunden** (ohne Phase 1, da bereits erledigt)

## 📝 Next Steps

1. ✅ Phase 1 abgeschlossen
2. **JETZT:** Automatisches Script zum Migrieren aller Widgets erstellen
3. Widgets testen (UI Editor, Inspector)
4. Nodes migrieren
5. WidgetManifestService.ts löschen

## 🔗 Siehe auch

- `docs/development-guidline-widgets.json` - Widget Development Rules
- `docs/development-guidline-nodes.json` - Node Development Rules
- `docs/ARCHITECTURE_WIDGET_SELF_MANIFEST_EVALUATION.md` - Architecture Decision
- `docs/Vereinfacht-konzept.md` - System Overview
