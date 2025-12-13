# Widget Development Guidelines

**Version:** 1.0.0  
**Zielgruppe:** Externe Entwickler, die Widgets für GameForge Studio entwickeln möchten  
**Letzte Aktualisierung:** 2025-11-18

---

## 📋 Inhaltsverzeichnis

1. [Einführung](#einführung)
2. [Widget Architecture Patterns](#widget-architecture-patterns)
3. [File Structure](#file-structure)
4. [Implementation Checklist](#implementation-checklist)
5. [Node Integration (3-Mode System)](#node-integration-3-mode-system)
6. [Self-Manifest Pattern](#self-manifest-pattern)
7. [Testing Requirements](#testing-requirements)
8. [Submission Checklist](#submission-checklist)
9. [Examples & Templates](#examples--templates)

---

## Einführung

### Was ist ein Widget?

Ein Widget ist eine **wiederverwendbare UI-Komponente** in GameForge Studio. Widgets können:
- **Statisch** sein (nur Darstellung, keine Logik)
- **Node-gesteuert** sein (Daten von Logic Graph Nodes empfangen)
- **Interaktiv** sein (User-Interaktionen verarbeiten, Events feuern)

### Widget-Kategorien

| Kategorie | Beschreibung | Beispiele |
|-----------|--------------|-----------|
| **Layout** | Strukturelle Komponenten (Container, Panels) | ProgressBar, Label, Section |
| **Functional** | Interaktive Components (Buttons, Forms) | ClickCounter, InventorySlot |
| **Deprecated** | Legacy Components (nicht für neue Projekte) | OldButton |

**WICHTIG:** Externe Entwickler sollten primär **Layout** oder **Functional** Widgets erstellen.

---

## Widget Architecture Patterns

### Pattern 1: Pure Layout Widget (Simple)

**Eigenschaften:**
- Keine Node-Integration
- Nur visuelle Properties (Font, Color, Size)
- Inline Styling (keine separaten CSS Files)
- ~50-100 lines

**Use Cases:** Labels, Dividers, Spacers

**Referenz-Widget:** `LabelWidget.tsx`

### Pattern 2: Node-Integrated Widget (Medium)

**Eigenschaften:**
- 3-Mode Node Integration (manual/combined/separate)
- EventBus Subscriptions für Node-Updates
- Readonly conditionals für Node-controlled Properties
- ~150-250 lines

**Use Cases:** ProgressBar, StatDisplay, PercentageDisplay

**Referenz-Widget:** `ProgressBarWidget.tsx`

### Pattern 3: Interactive Widget (Complex)

**Eigenschaften:**
- User-Interaktionen (onClick, onDrag, etc.)
- EventBus Publishes für Actions
- State Management (useState, useReducer)
- ~250-400 lines

**Use Cases:** ClickCounter, InventorySlot, DialogTrigger

**Referenz-Widget:** `ClickCounterWidget.tsx`

---

## File Structure

### Minimale Widget-Struktur (Required)

```
src/core/ui/widgets/
└── YourWidget.tsx          # Widget Component + Manifest
```

### Empfohlene Widget-Struktur (Best Practice)

```
src/core/ui/widgets/
├── YourWidget.tsx          # Widget Component + Manifest
├── YourWidget.test.ts      # Jest Unit Tests
└── README.md               # Widget Documentation
```

### Template-basierte Widget-Struktur (External Developers)

```
external-widgets/
└── your-widget-package/
    ├── manifest.json       # Widget Package Metadata
    ├── src/
    │   └── YourWidget.tsx  # Widget Component
    ├── tests/
    │   └── YourWidget.test.ts
    ├── docs/
    │   └── README.md       # Usage Guide
    └── examples/
        └── example.json    # Example Configuration
```

---

## Implementation Checklist

### ✅ Schritt 1: Interface definieren

```typescript
interface YourWidgetProps {
    widgetId: string;           // REQUIRED (unique widget instance ID)
    
    // Widget-specific properties
    label?: string;
    value?: number;
    
    // Node Integration (if applicable)
    nodeMode?: 'manual' | 'combined' | 'separate';
    combinedNodeId?: string;
    
    // Styles (from Windows Editor)
    styles?: {
        appearance?: {
            bgColor?: string;
            borderRadius?: string;
        };
        sizing?: {
            width?: string;
            height?: string;
        };
        typography?: {
            fontSize?: string;
            fontWeight?: string;
        };
    };
}
```

**WICHTIG:**
- `widgetId` ist **PFLICHT** (wird vom UI Editor automatisch generiert)
- Alle anderen Props sind optional mit Default-Werten
- Styles folgen **Property-Template-Services** Pattern (siehe unten)

### ✅ Schritt 2: Component implementieren

```typescript
import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

const YourWidget: React.FC<YourWidgetProps> = ({
    widgetId,
    label = 'Default Label',
    value = 0,
    nodeMode = 'manual',
    styles = {}
}) => {
    const [currentValue, setCurrentValue] = useState(value);

    // Node Integration (if applicable)
    useEffect(() => {
        if (nodeMode === 'manual') {
            setCurrentValue(value);
            return;
        }

        const eventBus = EventBus.getInstance();
        // Subscribe to node updates...
        
    }, [nodeMode, value]);

    // Extract styles with defaults
    const bgColor = styles.appearance?.bgColor || '#2a2a2a';
    const width = styles.sizing?.width || '200px';

    return (
        <div style={{ backgroundColor: bgColor, width }}>
            <span>{label}: {currentValue}</span>
        </div>
    );
};

export default YourWidget;
```

**WICHTIG:**
- `useState` für lokale Widget-State
- `useEffect` für Node-Subscriptions
- Inline Styles mit Fallback-Werten
- Keine externe CSS-Dependencies

### ✅ Schritt 3: Manifest erstellen (Self-Manifest Pattern)

```typescript
export const WIDGET_MANIFEST: WidgetManifest = {
    name: 'Your Widget',
    description: 'Short description of widget functionality.',
    category: 'Layout', // or 'Functional'
    properties: [
        { 
            name: 'label', 
            type: 'string', 
            label: 'Label Text', 
            defaultValue: 'Default', 
            description: 'Text displayed in widget.',
            category: 'Display' 
        },
        { 
            name: 'value', 
            type: 'number', 
            label: 'Value', 
            defaultValue: 0, 
            description: 'Numeric value.',
            category: 'Values',
            readonly: { when: 'nodeMode', notEquals: 'manual' } // Optional: Node-controlled
        },
    ],
    styles: {
        appearance: [
            { name: 'bgColor', type: 'color', label: 'Background Color', defaultValue: '#2a2a2a' },
        ],
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: '200px' },
        ],
    },
    version: '1.0.0',
    author: 'Your Name',
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, YourWidget);
```

**WICHTIG:**
- `name` ist **PFLICHT** (unique identifier)
- `category` muss `'Layout'` oder `'Functional'` sein
- Properties haben `category` für Inspector-Gruppierung
- Styles folgen predefined groups (`appearance`, `sizing`, `typography`, `spacing`, `borders`)

---

## Node Integration (3-Mode System)

### Mode 1: Manual (No Database)

**Use Case:** Static values, no node connection required

**Properties:**
```typescript
nodeMode: 'manual'
value: 50  // Editable in Inspector
```

**Logic:**
```typescript
useEffect(() => {
    if (nodeMode === 'manual') {
        setCurrentValue(value);
        return;
    }
}, [nodeMode, value]);
```

**Inspector UI:**
- "Value" Input: **Editable** (green badge)
- No Node ID fields visible

### Mode 2: Combined Node

**Use Case:** Single node provides multiple values (e.g., CalculateStatNode)

**Properties:**
```typescript
nodeMode: 'combined'
combinedNodeId: 'calculate-stat-node-123'
```

**Logic:**
```typescript
useEffect(() => {
    if (nodeMode !== 'combined' || !combinedNodeId) return;

    const eventBus = EventBus.getInstance();
    const handleUpdate = (data: any) => {
        setCurrentValue(data.current || data.value || 0);
        setMaxValue(data.max || 100);
    };

    const unsub = eventBus.subscribe(`node:state:${combinedNodeId}`, handleUpdate);
    return () => unsub();
}, [nodeMode, combinedNodeId]);
```

**Inspector UI:**
- "Value" Input: **Read-Only** (yellow badge)
- "Combined Node ID" Input: Visible (NodeSelector dropdown)

### Mode 3: Separate Nodes

**Use Case:** Multiple nodes, each provides one value

**Properties:**
```typescript
nodeMode: 'separate'
currentValueNodeId: 'get-current-health-node-456'
maxValueNodeId: 'get-max-health-node-789'
```

**Logic:**
```typescript
useEffect(() => {
    if (nodeMode !== 'separate') return;

    const eventBus = EventBus.getInstance();
    const subscriptions: (() => void)[] = [];

    if (currentValueNodeId) {
        const unsub = eventBus.subscribe(`node:state:${currentValueNodeId}`, (data: any) => {
            setCurrentValue(data.value || 0);
        });
        subscriptions.push(unsub);
    }

    if (maxValueNodeId) {
        const unsub = eventBus.subscribe(`node:state:${maxValueNodeId}`, (data: any) => {
            setMaxValue(data.value || 100);
        });
        subscriptions.push(unsub);
    }

    return () => subscriptions.forEach(unsub => unsub());
}, [nodeMode, currentValueNodeId, maxValueNodeId]);
```

**Inspector UI:**
- "Value" Input: **Read-Only** (yellow badge)
- "Current Value Node ID" Input: Visible (NodeSelector)
- "Max Value Node ID" Input: Visible (NodeSelector)

---

## Self-Manifest Pattern

### Was ist ein Self-Manifest?

Ein Self-Manifest ist ein **in-code Widget-Manifest**, das:
1. Widget-Metadata definiert (Name, Description, Category)
2. Properties & Styles deklariert (für Inspector)
3. Widget automatisch registriert (beim App-Start)

### Warum Self-Manifest?

- **Single Source of Truth:** Code + Manifest in EINER Datei
- **Type Safety:** TypeScript Interface + Manifest müssen synchron bleiben
- **Auto-Registration:** Widget ist sofort verfügbar nach Import
- **No Config Files:** Keine separaten JSON/YAML Files nötig

### Manifest-Schema

```typescript
export interface WidgetManifest {
    name: string;                  // Widget Name (unique)
    description: string;           // Short description
    category: 'Layout' | 'Functional' | 'Deprecated';
    properties: PropertyDefinition[];
    styles: {
        appearance?: PropertyDefinition[];
        sizing?: PropertyDefinition[];
        typography?: PropertyDefinition[];
        spacing?: PropertyDefinition[];
        borders?: PropertyDefinition[];
    };
    version: string;               // Semantic Versioning (1.0.0)
    author: string;                // Developer Name
}

interface PropertyDefinition {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'select' | 'color';
    label: string;
    defaultValue: any;
    description: string;
    category?: string;             // Inspector grouping (Display, Values, Node Integration)
    options?: string[];            // For type='select'
    optionLabels?: string[];       // Display labels for options
    readonly?: {                   // Conditional readonly
        when: string;              // Property name to check
        equals?: any;
        notEquals?: any;
    };
}
```

---

## Testing Requirements

### Minimum Requirements

- [ ] **Unit Tests:** Jest tests für Core-Logik
- [ ] **Type Safety:** TypeScript Compilation ohne Errors
- [ ] **Inspector Integration:** Widget erscheint in Library
- [ ] **Manual Mode:** Widget funktioniert ohne Node-Connection

### Recommended Tests

- [ ] **Node Integration:** Tests für alle 3 Modes (manual/combined/separate)
- [ ] **Event Subscriptions:** EventBus Subscriptions korrekt aufgeräumt
- [ ] **Props Validation:** Invalid Props werden sauber gehandled
- [ ] **Style Fallbacks:** Default-Styles funktionieren wenn keine Props

### Test-Template

```typescript
import { render, screen } from '@testing-library/react';
import YourWidget from './YourWidget';

describe('YourWidget', () => {
    test('renders with default props', () => {
        render(<YourWidget widgetId="test-widget" />);
        expect(screen.getByText(/default label/i)).toBeInTheDocument();
    });

    test('applies custom styles', () => {
        render(
            <YourWidget 
                widgetId="test-widget"
                styles={{ appearance: { bgColor: '#ff0000' } }}
            />
        );
        const element = screen.getByText(/default label/i).parentElement;
        expect(element).toHaveStyle({ backgroundColor: '#ff0000' });
    });

    // Add more tests...
});
```

---

## Submission Checklist

### Pre-Submission

- [ ] **Code Quality:**
  - [ ] TypeScript Compilation: 0 Errors
  - [ ] ESLint: 0 Errors/Warnings
  - [ ] No console.log() in production code
  - [ ] TSDoc comments für alle Public Methods

- [ ] **Testing:**
  - [ ] Unit Tests: 100% Coverage für Core Logic
  - [ ] Manual Testing: Widget functional in UI Editor
  - [ ] Browser Tests: No Console Errors

- [ ] **Documentation:**
  - [ ] README.md mit Usage Examples
  - [ ] Inline Comments für komplexe Logic
  - [ ] Manifest Properties haben klare Descriptions

### Submission Package

Erstelle ein `.zip` Package mit:

```
your-widget-package.zip
├── manifest.json          # Package Metadata
├── src/
│   └── YourWidget.tsx     # Widget Component
├── tests/
│   └── YourWidget.test.ts
├── docs/
│   └── README.md
└── examples/
    └── example-config.json
```

**manifest.json Schema:**

```json
{
    "type": "widget",
    "name": "YourWidget",
    "version": "1.0.0",
    "author": "Your Name",
    "description": "Short description",
    "category": "Layout",
    "dependencies": [],
    "createdAt": "2025-11-18T00:00:00Z"
}
```

### Submission Process

1. **GitHub PR:** Submit PR to `external-widgets/` folder
2. **Code Review:** Core Team reviews Code Quality + Tests
3. **Approval:** Widget wird in Marketplace freigegeben
4. **Publication:** Widget verfügbar für Template Admins

---

## Examples & Templates

### Example 1: Simple Label Widget

**File:** `src/core/ui/widgets/LabelWidget.tsx`

**Complexity:** LOW (~50 lines)

**Features:**
- Text Display
- Font/Color Customization
- No Node Integration

**[View Source →](../src/core/ui/widgets/LabelWidget.tsx)**

### Example 2: Progress Bar Widget

**File:** `src/core/ui/widgets/ProgressBarWidget.tsx`

**Complexity:** MEDIUM (~250 lines)

**Features:**
- 3-Mode Node Integration
- Visual Progress Bar
- Percentage Display
- Readonly Conditionals

**[View Source →](../src/core/ui/widgets/ProgressBarWidget.tsx)**

### Example 3: Click Counter Widget

**File:** `src/core/ui/widgets/ClickCounterWidget.tsx`

**Complexity:** HIGH (~300 lines)

**Features:**
- User Interaction (onClick)
- EventBus Publish (counter:increment)
- State Persistence
- Node Integration

**[View Source →](../src/core/ui/widgets/ClickCounterWidget.tsx)**

---

## FAQ

**Q: Kann ich externe Libraries verwenden?**  
A: Ja, aber Dependencies müssen in `manifest.json` deklariert werden. Core Team prüft Sicherheit.

**Q: Wie teste ich mein Widget lokal?**  
A: Kopiere Widget in `src/core/ui/widgets/` → `npm run dev` → Widget erscheint in Library

**Q: Kann ich CSS Modules verwenden?**  
A: Nein. Nur Inline Styles erlaubt (Performance + Isolation Gründe).

**Q: Wie viele Properties sollte ein Widget haben?**  
A: Maximum 10-15 Properties (Inspector-Übersichtlichkeit). Nutze Property Groups.

**Q: Kann ich andere Widgets in meinem Widget verwenden?**  
A: Ja, aber nur Core Widgets (ProgressBar, Label). Keine External Widget Dependencies.

---

## Support & Resources

- **GitHub Repo:** [github.com/gameforge-studio/external-widgets](https://github.com/gameforge-studio/external-widgets)
- **Discord Community:** [discord.gg/gameforge](https://discord.gg/gameforge)
- **API Documentation:** [docs.gameforge.studio/api](https://docs.gameforge.studio/api)

---

**Version History:**
- `1.0.0` (2025-11-18): Initial Release
