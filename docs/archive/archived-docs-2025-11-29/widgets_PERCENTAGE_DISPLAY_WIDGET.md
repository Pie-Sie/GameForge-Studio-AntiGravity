# Percentage Display Widget (W1.1)

**Status:** 🔧 IN DEVELOPMENT - Rendering Bug unter Analyse  
**Erstellt:** 2025-01-12  
**Kategorie:** Layout Widget (Text-Only)  

## Übersicht

Text-basiertes Prozent-Display ohne visuellen Balken. Perfekt für flexible Layouts wo nur die Zahl benötigt wird (z.B. "HP: 75%" als Text).

**Beziehung zu anderen Widgets:**
- **Progress Bar (W1.2):** Gleiche Node-Integration, aber MIT visuellem Balken
- **Stat Display (existierend):** Ähnlich, aber ohne Prozent-Berechnung

## Architektur

### 3-Mode System (identisch zu Progress Bar)

```typescript
type NodeMode = 'manual' | 'combined' | 'separate';

// MANUAL MODE: Statische Werte
currentValue: 75
maxValue: 100
→ Anzeige: "HP: 75%"

// COMBINED MODE: CalculateStatNode (DOUBLE_VALUE)
combinedNodeId: "health-stat-node"
→ Node liefert { current: 50, max: 100 }
→ Anzeige: "HP: 50%"

// SEPARATE MODE: Zwei SINGLE_VALUE Nodes
currentValueNodeId: "current-health-node"
maxValueNodeId: "max-health-node"
→ Node1 liefert: 80, Node2 liefert: 120
→ Anzeige: "HP: 66.7%" (mit decimals: 1)
```

### Berechnungsmethoden

```typescript
type CalculationMethod = 'percentage' | 'division' | 'ratio';

// PERCENTAGE (default): (current / max) * 100
75 / 100 = 75%

// DIVISION: current / max (then *100 for display)
75 / 100 = 0.75 → 75%

// RATIO: current / max (0-1 range)
75 / 100 = 0.75 → 0.75
```

## Implementation

### Datei-Struktur

```
src/core/ui/widgets/PercentageDisplayWidget.tsx  (199 Zeilen)
src/core/data/db-seed.json                       (Zeile 136: percentage-display)
src/core/services/WidgetManifestService.ts       (Zeile 424: percentage-display)
src/core/ui/UIEditorPanel.tsx                    (Zeile 82: componentRegistry)
```

### Properties (11 Total)

**Node Integration (5):**
- `nodeMode`: 'manual' | 'combined' | 'separate'
- `combinedNodeId`: string (Combined Mode)
- `currentValueNodeId`: string (Separate Mode)
- `maxValueNodeId`: string (Separate Mode)
- `calculationMethod`: 'percentage' | 'division' | 'ratio'

**Manual Mode (3):**
- `currentValue`: number (default: 50)
- `minValue`: number (default: 0)
- `maxValue`: number (default: 100)

**Display (3):**
- `prefix`: string (z.B. "HP: ")
- `suffix`: string (default: "%")
- `decimals`: number (0-2, default: 0)

### Style Groups (6)

1. **sizing:** width, height
2. **typography:** fontSize, fontWeight, color
3. **alignment:** textAlign (left/center/right)
4. **spacing:** padding, margin
5. **background:** backgroundColor
6. **borders:** borderRadius, border

## Code-Beispiele

### Widget Component (Auszug)

```typescript
const PercentageDisplayWidget: React.FC<PercentageDisplayWidgetProps> = ({
    widgetId,
    nodeMode = 'manual',
    currentValue = 50,
    minValue = 0,
    maxValue = 100,
    prefix = '',
    suffix = '%',
    decimals = 0,
    calculationMethod = 'percentage',
    combinedNodeId = '',
    currentValueNodeId = '',
    maxValueNodeId = '',
    styles = {}
}) => {
    // Runtime State (von Nodes)
    const [runtimeCurrentValue, setRuntimeCurrentValue] = useState<number>(currentValue);
    const [runtimeMaxValue, setRuntimeMaxValue] = useState<number>(maxValue);

    // CRITICAL: useMemo für Prozent-Berechnung (React Re-Rendering)
    const percentage = useMemo(() => {
        return calculatePercentage(
            runtimeCurrentValue,
            runtimeMaxValue,
            minValue,
            calculationMethod
        );
    }, [runtimeCurrentValue, runtimeMaxValue, minValue, calculationMethod]);

    // EventBus Subscriptions (3 Modi)
    useEffect(() => {
        const eventBus = EventBus.getInstance();

        if (nodeMode === 'combined' && combinedNodeId) {
            // Subscribe zu CalculateStatNode (liefert {current, max})
            const unsubCombined = eventBus.subscribe(
                `node:value:${combinedNodeId}`,
                (data: any) => {
                    setRuntimeCurrentValue(data.current ?? currentValue);
                    setRuntimeMaxValue(data.max ?? maxValue);
                }
            );
            return () => unsubCombined();
        }
        
        if (nodeMode === 'separate') {
            // Subscribe zu 2 SINGLE_VALUE Nodes
            const unsubCurrent = currentValueNodeId
                ? eventBus.subscribe(`node:value:${currentValueNodeId}`, ...)
                : undefined;
            const unsubMax = maxValueNodeId
                ? eventBus.subscribe(`node:value:${maxValueNodeId}`, ...)
                : undefined;
            return () => { unsubCurrent?.(); unsubMax?.(); };
        }
    }, [nodeMode, combinedNodeId, currentValueNodeId, maxValueNodeId]);

    return (
        <div style={containerStyles}>
            {prefix}{percentage.toFixed(decimals)}{suffix}
        </div>
    );
};
```

## Debug-Session (2025-01-12)

### Problembeschreibung

**User Report:**
1. ✅ Widget in Library sichtbar
2. ❌ Widget kann nicht auf Canvas gezogen werden
3. ❌ Inspector zeigt nur Category/Type/ID (keine Properties)

### Root Cause Analyse

**Durchgeführte Debugging-Schritte:**

1. **Database Verification:**
   - ✅ Widget in DB: ID `69141505d7a470250373`
   - ✅ Config JSON korrekt
   - ✅ Category: 'Layout' → Korrigiert zu 'widgets'

2. **Service Registration:**
   - ❌ **BUG GEFUNDEN:** WidgetManifestService hatte statisches Manifest ohne percentage-display
   - ✅ **FIX:** Eintrag manuell hinzugefügt (Zeile 424)
   - ⚠️ Service ist Singleton → HMR funktioniert nicht → Dev Server Neustart nötig

3. **Component Registry:**
   - ✅ `componentRegistry['percentage-display']` = PercentageDisplayWidget
   - ✅ Import in UIEditorPanel.tsx korrekt

4. **Rendering Issue (AKTUELL):**
   - ❌ Default-Layout in index.tsx wird nicht gerendert
   - ❌ `[Column DEBUG] Rendering percentage-display` Log erscheint NIE
   - ❌ Auto-Select useEffect läuft nicht
   - **Console Output:** ce.md zeigt NUR EventBus Logs, keine Column-Logs

### Debug-Code (Temporär)

**index.tsx - Default Layout:**
```typescript
const [uiEditorLayout, setUiEditorLayout] = useState<any[]>([{
    id: 'debug-section-1',
    columnLayout: 1,
    columns: [{
        id: 'debug-column-1',
        widgets: [{
            id: 'debug-percentage-display',
            componentType: 'percentage-display',
            props: { nodeMode: 'manual', currentValue: 75, ... },
            styles: { ... }
        }]
    }]
}]);
```

**index.tsx - Auto-Select useEffect:**
```typescript
useEffect(() => {
    const autoSelectTimer = setTimeout(() => {
        if (mainView === 'ui-editor' && uiEditorLayout.length > 0) {
            EventBus.getInstance().publish('ui-element:selected', { ... });
        }
    }, 2000);
    return () => clearTimeout(autoSelectTimer);
}, [world, graph, mainView, uiEditorLayout, widgetManifest]);
```

**Column.tsx - Rendering Debug:**
```typescript
if (widgetData.componentType === 'percentage-display') {
    console.log('[Column DEBUG] Rendering percentage-display:', {
        componentType, componentExists: !!WidgetComponent, ...
    });
}
```

### Nächste Schritte

1. ⏳ **Default-Layout Debug:** Warum wird Section nicht gerendert?
2. ⏳ **useEffect Dependencies:** Korrektur der Timing-Issues
3. ⏳ **Inspector Loading:** Warum werden Properties nicht geladen?

## Testing

### Manuel Mode Test (MANUEL_MODE_TEST_GUIDE.md)

```bash
# 1. Browser öffnen: http://localhost:3000
# 2. UI Editor Tab → Percentage Display aus Library
# 3. Auf Canvas ziehen
# 4. Inspector: Current Value ändern (z.B. 25 → 90)
# 5. Erwartung: Text ändert sich sofort (useMemo Update)
```

**Erfolgs-Kriterien:**
- ✅ Widget sichtbar auf Canvas
- ✅ Text zeigt korrekten Prozentsatz
- ✅ Props-Änderungen → Sofortige Anzeige-Updates
- ✅ Prefix/Suffix werden angezeigt

## Known Issues

1. **Rendering Bug (CRITICAL):**
   - Widget erscheint nicht auf Canvas
   - Inspector zeigt keine Properties
   - Default-Layout wird nicht gerendert
   - **Status:** 🔧 Unter Analyse (Debug-Logs in ce.md)

2. **Dev Server HMR:**
   - WidgetManifestService Änderungen benötigen Server-Neustart
   - Singleton-Pattern verhindert Hot-Reload
   - **Workaround:** `npm run dev` nach Service-Änderungen

3. **Node Execution (BEKANNT):**
   - Combined/Separate Mode funktionieren nicht
   - GraphInterpreter ist Placeholder
   - **Workaround:** Manuel Mode nutzen für Tests

## Integration Checklist

Für zukünftige Widgets (Referenz):

- [x] Widget Component erstellen (src/core/ui/widgets/)
- [x] componentRegistry registrieren (UIEditorPanel.tsx)
- [x] WidgetManifestService Eintrag (properties + styles)
- [x] db-seed.json Entry (mit config JSON)
- [ ] Widget rendert auf Canvas ⚠️
- [ ] Inspector zeigt alle Properties ⚠️
- [ ] Database Seeding verifizieren
- [ ] Browser Testing (Manuel Mode)
- [ ] Dokumentation erstellen

## Vergleich: ProgressBar vs PercentageDisplay

| Feature | Progress Bar | Percentage Display |
|---------|-------------|-------------------|
| Visual Bar | ✅ Ja | ❌ Nein |
| Node Integration | 3 Modi | 3 Modi (identisch) |
| Properties | 10 | 11 |
| Style Groups | 4 | 6 |
| Calculation | useMemo | useMemo (identisch) |
| EventBus | Subscription | Subscription (identisch) |
| Use Case | Visual Progress | Text-Only Display |

## Änderungshistorie

**2025-01-12:**
- ✅ Widget Component erstellt (199 Zeilen)
- ✅ Properties & Styles definiert
- ✅ Database Entry erstellt
- ✅ WidgetManifestService registriert
- ✅ componentRegistry aktualisiert
- ⏳ Rendering Bug unter Debug
- 📝 Dokumentation erstellt

**Next Session:**
- 🔧 Rendering Bug Fix
- 🧪 Manuel Mode Testing
- 📚 Testing Guide Update
