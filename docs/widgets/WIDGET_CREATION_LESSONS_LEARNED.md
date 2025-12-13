# Widget Development: Lessons Learned & Best Practices

**ERSTELLT:** 2025-01-12  
**BASIERT AUF:** Display Node Value Widget Migration (Stat Display → Display Node Value)  
**ZWECK:** Analyse des kompletten Widget-Entwicklungs-Prozesses zur Ableitung von Richtlinien

---

## 📋 WIDGET-ENTSTEHUNGS-PROZESS (Schritt-für-Schritt)

### **Phase 1: Planung & Design**
1. **Use Case definieren:** Was soll das Widget tun?
2. **Node-Integration prüfen:** Braucht das Widget Logic Graph Daten?
3. **Widget-Typ wählen:**
   - **Layout-Widget:** 100% designbar (Properties nur für Funktion, Styles für Design)
   - **Funktions-Widget:** Business-Logic + UI (deprecated für neue Widgets!)
4. **Properties planen:** Welche Konfigurationen braucht der User?
5. **Styles planen:** Welche Design-Optionen braucht der User?

---

### **Phase 2: Implementation**

#### **2.1 Widget Component erstellen**
**Datei:** `src/core/ui/widgets/MyWidget.tsx`

```typescript
import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../services/SelfManifest';

interface MyWidgetProps {
    // Funktionale Properties (aus Manifest)
    nodeId?: string;
    label?: string;
    
    // Style Properties (aus Manifest styles)
    styles?: {
        sizing?: { width?: string; height?: string };
        colors?: { backgroundColor?: string; textColor?: string };
        typography?: { fontSize?: number; fontWeight?: string };
        spacing?: { padding?: string; margin?: string };
        borders?: { borderRadius?: string; border?: string };
    };
}

const MyWidget: React.FC<MyWidgetProps> = ({ 
    nodeId = '',
    label = 'Default Label',
    styles = {}
}) => {
    const [value, setValue] = useState<any>(null);
    const [isConnected, setIsConnected] = useState(false);

    // Node Integration (falls Widget Node-gesteuert)
    useEffect(() => {
        if (!nodeId) {
            setIsConnected(false);
            return;
        }

        setIsConnected(true);
        const eventBus = EventBus.getInstance();

        const handleUpdate = (data: any) => {
            setValue(data.value);
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleUpdate);
        return () => eventBus.unsubscribe(`node:value:${nodeId}`, handleUpdate);
    }, [nodeId]);

    // Extract styles with defaults
    const {
        width = 'auto',
        height = 'auto'
    } = styles.sizing || {};
    
    const {
        backgroundColor = '#252526',
        textColor = '#eeeeee'
    } = styles.colors || {};

    return (
        <div style={{
            width,
            height,
            backgroundColor,
            color: textColor,
            padding: styles.spacing?.padding || '0.75rem',
            borderRadius: styles.borders?.borderRadius || '4px'
        }}>
            {label && <span>{label}</span>}
            {isConnected ? <span>{value}</span> : <p>⚠️ No Node connected</p>}
        </div>
    );
};

export default MyWidget;
```

#### **2.2 Widget Manifest erstellen**
**WICHTIG:** Am Ende der Component-Datei!

```typescript
// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'my-widget',  // kebab-case, eindeutig!
    name: 'My Widget', // User-facing Name
    description: 'Short description what this widget does.',
    category: 'Layout', // Layout | Forms | Content | Windows
    
    properties: [
        { 
            name: 'nodeId',  // ⚠️ MUSS mit 'nodeid' enden (case-insensitive)!
            type: 'string', 
            label: 'Node ID', 
            defaultValue: '', 
            description: 'ID of the Logic Graph node.' 
        },
        { 
            name: 'label', 
            type: 'string', 
            label: 'Label', 
            defaultValue: 'Default', 
            description: 'Label text.' 
        }
    ],
    
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'Container width.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'Container height.' }
        ],
        colors: [
            { name: 'backgroundColor', type: 'color', label: 'Background', defaultValue: '#252526', description: 'Background color.' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#eeeeee', description: 'Text color.' }
        ],
        typography: [
            { name: 'fontSize', type: 'number', label: 'Font Size (px)', defaultValue: 16, description: 'Font size.' },
            { name: 'fontWeight', type: 'select', label: 'Font Weight', defaultValue: 'normal', options: ['normal', 'bold'], description: 'Font weight.' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0.75rem', description: 'Inner spacing.' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Outer spacing.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '4px', description: 'Corner rounding.' },
            { name: 'border', type: 'string', label: 'Border', defaultValue: '1px solid #444', description: 'Border style.' }
        ]
    }
};
```

#### **2.3 Widget registrieren (Auto-Register)**
**WICHTIG:** Am Ende der Component-Datei, nach Manifest!

```typescript
// ============================================================================
// AUTO-REGISTRATION (Self-Manifest System)
// ============================================================================

import { WidgetRegistry } from '../../services/WidgetRegistry';

WidgetRegistry.register(WIDGET_MANIFEST, MyWidget);
```

---

### **Phase 3: Database Integration**

#### **3.1 Widget zu db-seed.json hinzufügen**
**Datei:** `src/core/data/db-seed.json`

```json
{
    "widgets": [
        {
            "id": "my-widget",
            "name": "My Widget",
            "description": "Short description what this widget does.",
            "category": "Layout"
        }
    ]
}
```

**⚠️ WICHTIG:** `id` muss mit Widget Manifest `id` übereinstimmen!

#### **3.2 Database reseeden**
```bash
npx tsx scripts/reseed-widgets.ts
```

#### **3.3 LibraryPanel Mapping hinzufügen**
**Datei:** `src/core/ui/LibraryPanel.tsx` (Lines ~130-145)

```typescript
const nameToComponentType: Record<string, string> = {
    'My Widget': 'my-widget',  // ← Hier hinzufügen!
    // ... andere Widgets
};
```

---

### **Phase 4: Testing & Verification**

#### **4.1 Automated Tests**
```bash
# Registry Test
npx tsx scripts/test-widget-registry.ts

# Expected Output:
# ✅ my-widget: Component: MyWidget, Category: Layout, Properties: 2
```

#### **4.2 Browser Tests**
1. **F5** - App neu laden
2. **Sidebar** - Widget in Library sichtbar?
3. **Drag & Drop** - Widget auf Canvas ziehen
4. **Inspector** - Properties korrekt?
5. **Node Integration** (falls vorhanden):
   - Node ID Dropdown vorhanden?
   - Node auswählen → Widget zeigt Wert?
6. **Console (F12)** - 0 Fehler?

---

## 🚨 KRITISCHE PROBLEME & LÖSUNGEN

### **Problem 1: NodeSelector Dropdown fehlt**

**SYMPTOME:**
- Widget hat `nodeId` Property
- Inspector zeigt nur Text-Input (kein Dropdown)
- Console: Keine Errors

**ROOT CAUSE:**
```typescript
// ❌ FALSCH: Case-sensitive check
if (prop.type === 'string' && key.endsWith('NodeId'))

// Problem: "nodeId" !== "NodeId" (lowercase 'i' vs uppercase 'I')
```

**LÖSUNG:**
```typescript
// ✅ RICHTIG: Case-INSENSITIVE check
if (prop.type === 'string' && key.toLowerCase().endsWith('nodeid'))
```

**FILES GEÄNDERT:**
- `src/core/ui/WidgetInspector.tsx` (Line 82)

**WARUM ES PASSIERTE:**
- JavaScript ist case-sensitive: `"nodeId".endsWith("NodeId")` = `false`
- DisplayNodeValue Widget benutzte `nodeId` (camelCase mit lowercase 'i')
- ProgressBar/PercentageDisplay benutzen `combinedNodeId` (uppercase 'I')
- Inspector-Check war nur für uppercase 'I' geschrieben

**PREVENTION:**
- ✅ Property Namen IMMER case-insensitive prüfen
- ✅ Dokumentation: Beide Schreibweisen erlauben (`nodeId`, `nodeID`, `combinedNodeId`)
- ✅ Tests: Beide Varianten testen

---

### **Problem 2: Widget Definition im Inspector nicht gefunden**

**SYMPTOME:**
- Widget wird gerendert (sichtbar auf Canvas)
- Inspector zeigt "Widget not found" oder keine Properties
- Console: `[UIEditorPanel] Widget definition not found: my-widget`

**ROOT CAUSE:**
```typescript
// UIEditorPanel lädt nur aus widgetManifest (WidgetManifestService)
let widgetDefinition = widgetManifest.widgets.find((w: any) => w.id === widgetData.componentType);

// Self-Manifest Widgets sind NICHT in widgetManifest!
```

**LÖSUNG:**
```typescript
// Hybrid: Zuerst Legacy Manifest, dann WidgetRegistry
let widgetDefinition = widgetManifest.widgets.find((w: any) => w.id === widgetData.componentType);

if (!widgetDefinition) {
    const registryManifest = WidgetRegistry.getManifest(widgetData.componentType);
    if (registryManifest) {
        widgetDefinition = registryManifest;
    }
}
```

**FILES GEÄNDERT:**
- `src/core/ui/UIEditorPanel.tsx` (handleWidgetSelect, Line ~667)

**PREVENTION:**
- ✅ IMMER in WidgetRegistry NACHSCHAUEN wenn Legacy Manifest fehlt
- ✅ Fallback-Chain: Legacy → Registry → Database
- ✅ Console-Logs für Debugging

---

### **Problem 3: Widget in Sidebar nicht sichtbar**

**SYMPTOME:**
- Widget in db-seed.json vorhanden
- Database reseeded (erfolgreich)
- Widget erscheint NICHT in Library Sidebar

**ROOT CAUSE:**
```typescript
// LibraryPanel mappt Widget-Namen zu componentType
const nameToComponentType: Record<string, string> = {
    'My Widget': 'my-widget',  // ← FEHLT!
};

// Ohne Mapping: Widget wird mit UUID statt componentType gerendert
// UIEditorPanel findet Widget NICHT in componentRegistry/WidgetRegistry
```

**LÖSUNG:**
```typescript
// src/core/ui/LibraryPanel.tsx (Lines ~130-145)
const nameToComponentType: Record<string, string> = {
    'My Widget': 'my-widget',  // ← Hinzufügen!
    // ... andere Widgets
};
```

**FILES GEÄNDERT:**
- `src/core/ui/LibraryPanel.tsx` (nameToComponentType mapping)

**PREVENTION:**
- ✅ Bei JEDEM neuen Widget: nameToComponentType aktualisieren
- ✅ Automated Test: Prüfe ob alle DB-Widgets gemappt sind
- ✅ Dokumentation: 3-File-Sync (Widget Component + db-seed.json + LibraryPanel)

---

### **Problem 4: Label-Text bricht um ("Sho w Lab el")**

**SYMPTOME:**
- Inspector zeigt Properties
- Label-Text bricht MITTEN im Wort um
- Beispiel: "Show Label" wird zu "Sho w Lab el"

**ROOT CAUSE:**
```typescript
// BooleanCheckbox CSS
label: {
    maxWidth: '40%',        // Percentage → zu schmal!
    wordWrap: 'break-word', // Bricht ÜBERALL um, auch mitten im Wort
}
```

**LÖSUNG:**
```typescript
label: {
    maxWidth: '120px',        // Fixed width statt Percentage
    whiteSpace: 'nowrap',     // KEIN Umbruch
    overflow: 'hidden',       // Text abschneiden
    textOverflow: 'ellipsis', // ... am Ende zeigen
}
```

**FILES GEÄNDERT:**
- `src/core/ui/inputs/BooleanCheckbox.tsx` (Line ~47)
- Möglicherweise andere Input-Components (TextInput, NumberInput, etc.)

**PREVENTION:**
- ✅ IMMER `whiteSpace: 'nowrap'` für Labels verwenden
- ✅ Fixed width statt Percentage (predictable)
- ✅ `textOverflow: 'ellipsis'` für lange Labels

---

## ✅ CHECKLISTE: Neues Widget erstellen

### **📝 PLANUNG**
- [ ] Use Case definiert
- [ ] Node-Integration geplant (falls nötig)
- [ ] Properties Liste erstellt
- [ ] Styles Liste erstellt

### **💻 CODE**
- [ ] Widget Component erstellt (`src/core/ui/widgets/MyWidget.tsx`)
- [ ] Interface mit allen Props (funktional + styles)
- [ ] EventBus Integration (falls Node-gesteuert)
- [ ] Cleanup-Function (`useEffect` return)
- [ ] WIDGET_MANIFEST exportiert
- [ ] WidgetRegistry.register() aufgerufen

### **🗄️ DATABASE**
- [ ] Widget in `db-seed.json` eingetragen
- [ ] `npx tsx scripts/reseed-widgets.ts` ausgeführt
- [ ] LibraryPanel `nameToComponentType` aktualisiert

### **🧪 TESTING**
- [ ] `npx tsx scripts/test-widget-registry.ts` → PASS
- [ ] Browser: Widget in Sidebar sichtbar
- [ ] Browser: Drag & Drop funktioniert
- [ ] Browser: Inspector zeigt Properties
- [ ] Browser: Node Dropdown (falls Node-gesteuert)
- [ ] Browser Console: 0 Fehler

### **📚 DOKUMENTATION**
- [ ] `docs/widgets/MY_WIDGET.md` erstellt
- [ ] Architecture dokumentiert
- [ ] Test Plan dokumentiert
- [ ] Known Bugs dokumentiert (falls vorhanden)

---

## 📊 WIDGET-TYPEN VERGLEICH

| Aspekt | Layout-Widget | Funktions-Widget |
|--------|---------------|------------------|
| **Design** | 100% im Windows Editor | Teilweise hardcoded |
| **Inspector Properties** | NUR Funktionale Props | Funktionale + Design Props |
| **Inspector Styles** | ALLE Design-Props | Wenige/Keine |
| **Komplexität** | Niedrig | Hoch |
| **Wartbarkeit** | ✅ Sehr gut | ❌ Schwierig |
| **User Experience** | ✅ Flexibel | ⚠️ Eingeschränkt |
| **Empfehlung** | ✅ FÜR NEUE WIDGETS! | ❌ Deprecated |

**Beispiele:**
- **Layout-Widget:** DisplayNodeValue, ProgressBar, PercentageDisplay
- **Funktions-Widget:** TaskList, CreateTaskForm (legacy, nicht nachmachen!)

---

## 🔗 DEPENDENCIES MAPPING

**Widget Datei → Registry → Database → Sidebar → Inspector**

```
src/core/ui/widgets/MyWidget.tsx
  ├─ WIDGET_MANIFEST exportiert
  │  ├─ id: 'my-widget'
  │  ├─ properties: [...]
  │  └─ styles: {...}
  │
  ├─ WidgetRegistry.register(WIDGET_MANIFEST, MyWidget)
  │  └─ src/core/services/WidgetRegistry.ts
  │     └─ Singleton mit Map<id, {manifest, component}>
  │
  └─ EventBus Integration (optional)
     └─ `node:value:${nodeId}` Topic

src/core/data/db-seed.json
  └─ widgets: [{ id: 'my-widget', name: 'My Widget', ... }]
     └─ scripts/reseed-widgets.ts
        └─ Appwrite Database (WIDGETS Collection)
           └─ src/core/ui/LibraryPanel.tsx
              ├─ dataService.getAll('WIDGETS')
              ├─ nameToComponentType mapping
              └─ Sidebar Rendering (Category → Widget Card)
                 └─ User Drag & Drop
                    └─ src/core/ui/UIEditorPanel.tsx
                       ├─ WidgetRegistry.get('my-widget')
                       ├─ Widget Rendering auf Canvas
                       └─ Inspector (onSelect)
                          └─ src/core/ui/WidgetInspector.tsx
                             ├─ WidgetRegistry.getManifest('my-widget')
                             ├─ Properties Rendering
                             │  └─ NodeSelector (falls *nodeid Property)
                             └─ Styles Rendering
```

---

## 📚 VERWANDTE DOKUMENTATION

- **Widget Development Guidelines:** `WIDGET_DEVELOPMENT_GUIDELINES.md`
- **Node Integration Guide:** `docs/WIDGET_NODE_INTEGRATION_GUIDE.md`
- **Self-Manifest System:** `docs/SELF_MANIFEST_MIGRATION.md`
- **Anwendungsarchitektur:** `Anwendungsarchitektur.json`

---

## 🎯 FAZIT

**SIMPLE REGEL FÜR NEUE WIDGETS:**

1. ✅ **Component + Manifest + Auto-Register** in EINER Datei
2. ✅ **db-seed.json + reseed** für Database
3. ✅ **LibraryPanel nameToComponentType** Mapping
4. ✅ **Property Namen mit 'nodeid' enden** (case-insensitive) für Node-Integration
5. ✅ **Layout-Widget Approach** (Properties nur funktional, Styles nur Design)
6. ✅ **Testing:** Registry Test → Browser Test → Console Check

**KEIN manueller Code in Services nötig!** Self-Manifest System handhabt alles automatisch.
