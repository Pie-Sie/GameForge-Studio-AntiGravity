# Widget Development Guidelines (DRAFT v0.4)
**Status:** 🚧 In Development  
**Erstellt:** 2025-11-09  
**Aktualisiert:** 2025-11-22 - CollisionDetectionService für Layout Widgets
**Zweck:** Klare Richtlinien für die Entwicklung von Widgets mit Node-Integration

---

## 🎯 **NEU: CollisionDetectionService für Layout Widgets (2025-11-22)**

**USE CASE:** Layout Widgets im UI Editor können Collision Detection aktivieren um Überlappungen mit anderen Widgets zu vermeiden.

### **Service API:**

```typescript
import { CollisionDetectionService } from '../core/services/logicgraph/CollisionDetectionService';

const collisionService = CollisionDetectionService.getInstance();

// Check ob Widget mit anderen Widgets überlappt
const bounds = { x: widget.x, y: widget.y, width: widget.width, height: widget.height };
const hasCollision = collisionService.checkOverlap(boundsA, boundsB);
```

### **Verfügbare Methoden:**

1. **`checkOverlap(boundsA, boundsB)`** - AABB Collision Detection
   ```typescript
   const overlaps = collisionService.checkOverlap(
       { x: 100, y: 100, width: 200, height: 150 },
       { x: 250, y: 180, width: 300, height: 200 }
   ); // false (keine Überlappung)
   ```

2. **`calculateOverlapArea(boundsA, boundsB)`** - Berechnet Überlappungsfläche in px²
   ```typescript
   const area = collisionService.calculateOverlapArea(boundsA, boundsB); // z.B. 4800 (px²)
   ```

3. **`getDistance(boundsA, boundsB)`** - Minimale Distanz zwischen Widgets
   ```typescript
   const distance = collisionService.getDistance(boundsA, boundsB); // z.B. 50 (px)
   ```

### **Widget Property für Collision Detection:**

```typescript
// Im Widget Manifest (OPTIONAL für Layout Widgets):
{
    name: 'enableCollisionDetection',
    type: 'boolean',
    label: 'Collision Detection',
    defaultValue: false,
    description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop'
}
```

### **Implementation Pattern:**

```typescript
// In Widget Component (z.B. ButtonWidget.tsx):
const handleDragEnd = (e: DragEvent) => {
    if (props.enableCollisionDetection) {
        const collisionService = CollisionDetectionService.getInstance();
        const newBounds = { x: newX, y: newY, width: props.width, height: props.height };
        
        // Check gegen alle anderen Widgets im Canvas
        const allWidgets = getCanvasWidgets(); // Implementierungsdetail
        const wouldCollide = allWidgets.some(w => 
            w.id !== props.id && collisionService.checkOverlap(newBounds, {
                x: w.x, y: w.y, width: w.width, height: w.height
            })
        );
        
        if (wouldCollide) {
            // Snap to collision-free position
            const freePos = findCollisionFreePosition(newX, newY, props.width, props.height);
            updatePosition(freePos.x, freePos.y);
        } else {
            updatePosition(newX, newY);
        }
    }
};
```

### **Edge Cases:**
- **Edge-to-Edge Touching:** Gilt NICHT als Überlappung (AABB `<=` operator)
- **Hidden Widgets:** Standardmäßig NICHT in Collision-Check (über Parameter steuerbar)
- **Performance:** Service ist Singleton, effizient für viele Widgets

**SIEHE AUCH:**
- Unit Tests: `tests/unit/services/CollisionDetectionService.test.ts` (21 Tests)
- Service Code: `src/core/services/logicgraph/CollisionDetectionService.ts`

---

## 🔧 **PFLICHT: Property-Template-Services verwenden!**

**KRITISCH:** Seit 2025-11-14 MÜSSEN alle Widgets **Property-Template-Services** verwenden!

### **Warum Property-Template-Services?**
- ✅ **DRY Principle:** Keine doppelten Property-Definitionen
- ✅ **Konsistenz:** Alle Widgets haben identische Property-Options
- ✅ **Wartbarkeit:** Änderungen an EINER Stelle (Service) wirken auf ALLE Widgets
- ✅ **Template Admin Experience:** Einheitliche Inspector-UX

### **Verfügbare Services:**
1. **TextStyleService** - Text Presets (heading-1, body, caption)
2. **FontPropertyService** - Font Family, Size, Weight, Shadow
3. **ColorPropertyService** - Brand/Status/Neutral Colors, Opacity
4. **BorderPropertyService** - Border Style, Width, Radius
5. **SpacingPropertyService** - Padding, Margin, Gap (8px Grid)
6. **AnimationPropertyService** - Fade, Slide, Bounce, Level-Up
7. **NodePropertyTemplateService** - Node Integration (3-Mode System)

**SIEHE:** `docs/services/PROPERTY_TEMPLATE_SERVICES.md` für vollständige Dokumentation!

---

## 👁️ **Editor Visual Indicators Pattern**

**USE CASE:** Wenn Widget mehrere Render-Modi hat, die visuell nicht offensichtlich sind.

### **Pattern: Outline-based Mode Indicators**

```typescript
// Example: LabelWidget targetElement (div vs span)
const containerStyle: React.CSSProperties = {
    // User-defined border takes precedence
    borderWidth: userStyles.borderWidth,
    borderStyle: userStyles.borderStyle,
    borderColor: userStyles.borderColor,
    
    // EDITOR VISUAL INDICATOR: Only show when no user border
    outline: (!userStyles.borderWidth || userStyles.borderWidth === '0px')
        ? (mode === 'variant-a' ? '1px solid rgba(100, 150, 255, 0.3)' : '1px dashed rgba(100, 150, 255, 0.3)')
        : undefined,
    outlineOffset: '2px'
};
```

### **Wichtige Regeln:**

1. **Outline NUR ohne User-Border**
   ```typescript
   outline: (!userBorder) ? editorIndicator : undefined
   ```
   → User-Border hat Vorrang, Editor-Outline ist nur Fallback

2. **Subtle Colors (opacity 0.3)**
   ```typescript
   rgba(100, 150, 255, 0.3) // Blau mit 30% Transparenz
   ```
   → Nicht zu aufdringlich, aber sichtbar

3. **optionLabels im Manifest**
   ```typescript
   {
       name: 'targetElement',
       options: ['div', 'span'],
       optionLabels: ['Block Mode (div - solid outline)', 'Inline Mode (span - dashed outline)']
   }
   ```
   → Erklärt Unterschied direkt im Inspector

4. **Dokumentiere Visual Indicators**
   - Widget README: "Visual Indicators" Sektion
   - Description Field im Manifest
   - Template Admin Guide

### **Beispiele:**
- **LabelWidget:** `div` (solid outline) vs `span` (dashed outline)
- **ButtonWidget:** `button` (solid outline) vs `div` (dashed outline)
- **ImageWidget:** `img` (solid) vs `background-image` (dashed)

### **Warum Outline statt Border?**
- Border beeinflusst Layout (Box-Model)
- Outline ist visueller Indikator ohne Layout-Effekt
- `outlineOffset: '2px'` schafft Abstand zur Content-Area

---

## ⚠️ FUNDAMENTALE SYSTEM-ARCHITEKTUR

### **KRITISCH: Zwei Widget-Typen - KEINE Vermischung!**

#### **1. LAYOUT-WIDGETS (Visuell/Design)**
- **Zweck:** Visuelle Präsentation im Windows Editor
- **Design:** VOLLSTÄNDIG im Windows Editor konfigurierbar (Größe, Farben, Fonts, etc.)
- **Properties:** NUR Inhalt/Daten, KEINE Style-Einstellungen
- **Inspector:** Zeigt NUR funktionale Properties (z.B. `nodeId`, `src`, `text`)
- **Beispiele:** Heading, Image, Spacer, Button, **ProgressBar**, **StatDisplay**
- **Manifest-Kategorie:** `'Layout'`, `'Content'`, `'widgets'`

#### **1A. LABEL WIDGETS (Text-Only)**
- **Zweck:** Statische Text-Labels für UI-Beschriftung
- **Node-Connection:** KEINE (pure static text)
- **Use Case:** Template Admin erstellt Labels "Stärke:", "Leben:", "Verteidigung:" links neben Werten
- **Properties:** `text` (string), `fontSize`, `fontWeight`, `color`
- **Beispiele:** Heading, Text, Label

#### **1B. VALUE DISPLAY WIDGETS (Dynamic Values)**
- **Zweck:** MINIMAL Wert-Anzeige MIT Node-Connection
- **Node-Connection:** PFLICHT (zeigt dynamische Werte von Nodes)
- **Use Case:** Zeigt Werte rechts neben Labels (z.B. "450", "85", "62")
- **Properties:** `nodeId` (required), optional `label` (fallback text)
- **Styling:** Minimal (font size, color) - KEIN komplexes Design!
- **Beispiele:** **StatDisplay**, **PercentageDisplay**
- **WICHTIG:** StatDisplay ist KEIN komplexes Widget - nur pure Wert-Anzeige!

#### **2. FUNKTIONS-WIDGETS (System/Steuerung)**
- **Zweck:** System-Funktionalität (Tabs, Modals, Windows)
- **Design:** NICHT designbar (feste System-Styles)
- **Properties:** System-Konfiguration (z.B. `tabs[]`, `windowId`)
- **Inspector:** System-spezifische Einstellungen
- **Beispiele:** EmptyWindow, EmptyPopup, SystemTabs, SystemModal
- **Manifest-Kategorie:** `'Windows'`, `'System'`

---

## 🚨 VERBOTENE ARCHITEKTUR-FEHLER

### **FEHLER 1: Style-Properties in Funktions-Widgets**
❌ **FALSCH:**
```typescript
// StatDisplayWidget mit colorScheme, displayFormat im Inspector
properties: [
  { name: 'colorScheme', type: 'select', ... }  // FALSCH!
  { name: 'displayFormat', type: 'select', ... } // FALSCH!
]
```

✅ **RICHTIG:**
```typescript
// StatDisplayWidget als LAYOUT-Widget
properties: [
  { name: 'nodeId', type: 'string', label: 'Connected Node' }
  { name: 'label', type: 'string', label: 'Label Text' }
]
// Alle Styles im Windows Editor!
styles: {
  appearance: [ /* backgroundColor, textColor, etc. */ ],
  typography: [ /* fontSize, fontWeight, etc. */ ]
}
```

### **FEHLER 2: Node-Funktionalität ohne Node-Binding**
❌ **FALSCH:**
```typescript
// Widget mit eigener State-Logic
const [value, setValue] = useState(0);
```

✅ **RICHTIG:**
```typescript
// Widget als Display für Node-State
const nodeId = props.nodeId;
EventBus.subscribe(`node:state:${nodeId}`, handleStateUpdate);
```

### **FEHLER 3: Funktions-Widget in 'widgets' Kategorie**
❌ **FALSCH:**
```typescript
{ id: 'system-modal', category: 'widgets' }  // FALSCH!
```

✅ **RICHTIG:**
```typescript
{ id: 'system-modal', category: 'System' }  // Richtig!
{ id: 'progress-bar', category: 'widgets' } // Layout-Widget!
```

---

## 📖 Übersicht

Dieses Dokument definiert Standards für die Entwicklung von Widgets im GameForge Studio. Widgets sind UI-Komponenten, die mit Logic Graph Nodes kommunizieren um Funktionalität bereitzustellen.

**Entwicklungsprinzip:**  
- **Node-First:** IMMER von der Node-Logik ausgehen
- **Layout-First:** IMMER designbar im Windows Editor (außer System-Widgets)
- **EventBus-Communication:** IMMER entkoppelte Kommunikation

Diese Richtlinien werden durch iterative Entwicklung von Widgets (Level 1-4) erstellt und verfeinert.

---

## 🏗️ Architektur-Übersicht

### **Komponenten:**

1. **Widget (UI Layer)**
   - React Component
   - Präsentiert Daten
   - Empfängt User-Input
   - Kommuniziert via EventBus mit Nodes

2. **Node (Logic Layer)**
   - Verwaltet State/Logic
   - Führt Operationen aus (DB, Calculation, etc.)
   - Kommuniziert via EventBus mit Widgets

3. **EventBus (Communication)**
   - Entkoppelt Widget ↔ Node
   - Erlaubt 1:N und N:1 Beziehungen
   - Event-basierte Architektur

4. **WindowDesign (Configuration)**
   - Speichert Widget-Layout
   - Speichert Node-Bindings
   - Speichert Styles

### **Datenfluss:**

```
┌─────────────┐                 ┌──────────────┐
│   Widget    │────EventBus────>│     Node     │
│  (Display)  │<───EventBus─────│   (Logic)    │
└─────────────┘                 └──────────────┘
       │                                │
       │                                │
       v                                v
┌─────────────┐                 ┌──────────────┐
│    User     │                 │   Database   │
│   Action    │                 │   /Memory    │
└─────────────┘                 └──────────────┘
```

---

## 📝 Level 1: Single-Node Widgets

### **Definition:**
Widgets die mit **einem** Node kommunizieren und **keine Datenbank** verwenden.

### **Use Cases:**
- Counter, Toggle, Color Picker
- Einfache Interaktionen
- In-Memory State

---

### **1.1 Node Implementation**

#### **Template:**

```typescript
import { Node } from '../Node';
import { EventBus } from '../../ecs/EventBus';

interface MyNodeConfig {
    // Configuration properties
    initialValue?: any;
}

export class MyNode extends Node {
    private state: any;

    constructor(id: string, config: MyNodeConfig = {}) {
        super(id, 'MyNode');
        this.state = config.initialValue;
        this.setupEventListeners();
    }

    private setupEventListeners() {
        const eventBus = EventBus.getInstance();
        
        // Pattern: node:<action>:<nodeId>
        eventBus.subscribe(`node:action:${this.id}`, (payload) => {
            this.handleAction(payload);
        });
        
        eventBus.subscribe(`node:get-value:${this.id}`, () => {
            this.publishCurrentValue();
        });
    }

    private handleAction(payload: any) {
        // Perform action
        // Update state
        this.publishCurrentValue();
    }

    private publishCurrentValue() {
        EventBus.getInstance().publish(`node:value:${this.id}`, {
            value: this.state,
            nodeId: this.id
        });
    }

    execute(input: any): any {
        // Optional: Direct execution
        return { value: this.state };
    }

    cleanup() {
        const eventBus = EventBus.getInstance();
        // Unsubscribe all listeners
        eventBus.unsubscribe(`node:action:${this.id}`, () => {});
        eventBus.unsubscribe(`node:get-value:${this.id}`, () => {});
    }
}
```

#### **Naming Conventions:**

**EventBus Events (Node → Widget):**
- `node:value:${nodeId}` - Current value update
- `node:error:${nodeId}` - Error occurred
- `node:ready:${nodeId}` - Node initialized

**EventBus Events (Widget → Node):**
- `node:<action>:${nodeId}` - Trigger action
- `node:get-value:${nodeId}` - Request current value
- `node:reset:${nodeId}` - Reset to initial state

#### **Best Practices:**

✅ **DO:**
- Always implement `cleanup()` method
- Publish value after every state change
- Log important state changes
- Handle errors gracefully
- Validate input before processing

❌ **DON'T:**
- Store references to widgets
- Mutate external state
- Block execution (use async if needed)
- Forget to unsubscribe in cleanup

---

### **1.2 Widget Implementation**

#### **Template:**

```typescript
import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';

interface MyWidgetProps {
    widgetId?: string;
    styles?: Record<string, any>;
    nodeId?: string; // Required for functionality
    // Widget-specific props
}

const MyWidget: React.FC<MyWidgetProps> = ({
    widgetId,
    styles: customStyles,
    nodeId
}) => {
    const [value, setValue] = useState<any>(null);

    // Flatten styles from WindowDesign
    const flattenedStyles: React.CSSProperties = customStyles
        ? Object.values(customStyles).reduce((acc, group) => {
            if (typeof group === 'object' && group !== null && !Array.isArray(group)) {
                Object.assign(acc, group);
            }
            return acc;
        }, {} as React.CSSProperties)
        : {};

    // Setup EventBus listeners
    useEffect(() => {
        if (!nodeId) {
            console.warn('[MyWidget] No nodeId provided');
            return;
        }

        const eventBus = EventBus.getInstance();

        const handleValueUpdate = (payload: { value: any; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                setValue(payload.value);
            }
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleValueUpdate);
        
        // Request initial value
        eventBus.publish(`node:get-value:${nodeId}`);

        return () => {
            eventBus.unsubscribe(`node:value:${nodeId}`, handleValueUpdate);
        };
    }, [nodeId]);

    const handleAction = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:action:${nodeId}`, { /* payload */ });
    };

    return (
        <div 
            style={{ ...inlineStyles.container, ...flattenedStyles }} 
            data-widget-id={widgetId}
        >
            {/* Widget UI */}
            {!nodeId && <p style={inlineStyles.warning}>⚠️ No Node connected</p>}
        </div>
    );
};

const inlineStyles: { [key: string]: React.CSSProperties } = {
    container: { /* base styles */ },
    warning: { color: '#ff6b6b', fontSize: '0.8rem' }
};

export default MyWidget;
```

#### **Required Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `widgetId` | `string` | Optional | Unique widget instance ID |
| `styles` | `Record<string, any>` | Optional | Styles from WindowDesign |
| `nodeId` | `string` | Optional* | Connected node ID |

*Optional in type, but **required for functionality**. Show warning if missing.

#### **Best Practices:**

✅ **DO:**
- Flatten styles from `customStyles`
- Show warning if `nodeId` missing
- Request initial value on mount
- Unsubscribe in cleanup
- Use `data-widget-id` for debugging

❌ **DON'T:**
- Store business logic in widget
- Manage complex state in widget
- Call dataService directly (use Node)
- Forget to check if `nodeId` exists

---

### **1.3 Manifest Entries**

#### **Node Manifest:**

**File:** `src/core/graph/node-manifest.json`

```json
{
  "id": "my-node",
  "name": "My Node",
  "category": "State|Data|Action",
  "description": "Brief description of what this node does",
  "className": "MyNode",
  "inputs": [
    {
      "name": "inputName",
      "type": "string|number|boolean|any",
      "description": "What this input does",
      "default": "defaultValue",
      "required": false
    }
  ],
  "outputs": [
    {
      "name": "outputName",
      "type": "string|number|boolean|any",
      "description": "What this output provides"
    }
  ],
  "compatibleWidgets": ["widget-id-1", "widget-id-2"]
}
```

#### **Widget Manifest:**

**Database:** `WIDGETS` collection

```json
{
  "id": "my-widget",
  "name": "My Widget",
  "category": "Funktionen (Steuerung)|Funktionen (Visuale Komponenten)|Layout",
  "description": "Brief description of widget functionality",
  "requiredNodes": ["my-node"],
  "optionalNodes": [],
  "configSchema": {
    "type": "object",
    "properties": {
      "propName": {
        "type": "string",
        "default": "value",
        "description": "What this prop does"
      }
    }
  }
}
```

---

### **1.4 Registration**

#### **1. Register Node:**

**File:** `src/core/graph/node-manifest.json`
```json
{ /* Add entry */ }
```

#### **2. Register Widget:**

**A) Database (Preferred):**
```typescript
// Via seed-widgets.ts or manually
await dataService.create('WIDGETS', {
    id: 'my-widget',
    name: 'My Widget',
    // ...
});
```

**B) Component Registry:**

**File:** `src/core/ui/UIEditorPanel.tsx`
```typescript
import MyWidget from './widgets/MyWidget';

const componentRegistry: ComponentRegistry = {
    'my-widget': MyWidget,
    // ...
};
```

---

### **1.5 Testing**

#### **Unit Tests (Node):**

```typescript
describe('MyNode', () => {
    let node: MyNode;
    let eventBus: EventBus;

    beforeEach(() => {
        eventBus = EventBus.getInstance();
        node = new MyNode('test-node-1');
    });

    afterEach(() => {
        node.cleanup();
    });

    it('should increment value on action', (done) => {
        eventBus.subscribe('node:value:test-node-1', (payload) => {
            expect(payload.value).toBe(1);
            done();
        });

        eventBus.publish('node:action:test-node-1');
    });
});
```

#### **Integration Tests (Widget ↔ Node):**

```typescript
describe('MyWidget with MyNode', () => {
    it('should display value from node', async () => {
        const node = new MyNode('test-node');
        const { getByText } = render(<MyWidget nodeId="test-node" />);
        
        // Trigger action
        eventBus.publish('node:action:test-node');
        
        // Wait for update
        await waitFor(() => {
            expect(getByText('1')).toBeInTheDocument();
        });
        
        node.cleanup();
    });
});
```

---

## 📊 Checklist für Level 1 Widget

- [ ] Node implementiert
  - [ ] State Management
  - [ ] EventBus Listeners (subscribe)
  - [ ] EventBus Publishers (publish)
  - [ ] cleanup() Methode
- [ ] Widget implementiert
  - [ ] Props Interface (widgetId, styles, nodeId)
  - [ ] Style Flattening
  - [ ] EventBus Listeners
  - [ ] Warning wenn nodeId fehlt
- [ ] Manifests
  - [ ] Node Manifest Eintrag
  - [ ] Widget Manifest Eintrag (DB)
  - [ ] compatibleWidgets / requiredNodes definiert
- [ ] Registration
  - [ ] Node in node-manifest.json
  - [ ] Widget in WIDGETS collection
  - [ ] Widget in componentRegistry
- [ ] Tests
  - [ ] Node Unit Tests
  - [ ] Widget Integration Tests
  - [ ] E2E Test im Windows Editor

---

## 🔄 Nächste Steps

**Level 2 wird hinzugefügt nach Completion von:**
- ClickCounterWidget
- ToggleSwitchWidget
- ColorPickerWidget

**Neue Kapitel (kommt in v0.2):**
- Multi-Node Orchestration
- Database Integration (dataService)
- Error Handling Pattern
- Loading States

---

## 📚 Beispiele

### **Implementierte Level 1 Widgets:**

1. **ClickCounterWidget** → IncrementCounterNode
   - Siehe: `Tasks/PHASE1_01_CLICK_COUNTER_WIDGET.md`
   - Pattern: Simple Increment/Decrement

2. **ToggleSwitchWidget** → ToggleStateNode
   - Siehe: `Tasks/PHASE1_02_TOGGLE_SWITCH_WIDGET.md`
   - Pattern: Boolean State Toggle

3. **ColorPickerWidget** → SetColorNode
   - Siehe: `Tasks/PHASE1_03_COLOR_PICKER_WIDGET.md`
   - Pattern: Complex Data Type (RGB)

---

## ❓ FAQ

**Q: Warum EventBus statt Direct Reference?**  
A: Entkopplung. Widgets und Nodes können unabhängig entwickelt werden. Erlaubt N:M Beziehungen.

**Q: Kann ein Widget mehrere Nodes verwenden?**  
A: Ja, aber das ist Level 2+. Für Level 1: Ein Node pro Widget.

**Q: Muss der Node im Logic Graph sein?**  
A: Aktuell nein (Memory-only). Ab Level 2 mit DB: Empfohlen für Persistenz.

**Q: Wie debugge ich EventBus Communication?**  
A: Console logs in Node + Widget. DevTools: `EventBus.getInstance()` in Console.

---

## 🔗 Related Documents

- `WIDGET_NODE_INTEGRATION_ROADMAP.md` - Gesamtübersicht
- `Tasks/PHASE1_01_CLICK_COUNTER_WIDGET.md` - Erste Implementierung
- `GEMINI.md` - Task Management Richtlinien
