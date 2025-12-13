# Phase 1 - Task 1: ClickCounterWidget + IncrementCounterNode
**Status:** 🟡 Planned  
**Erstellt:** 2025-11-09  
**Level:** 1 (Single-Node Widget)  
**Zweck:** Erste Implementierung zur Entwicklung der Widget-Node Integration Richtlinien

---

## 🎯 Ziel
Entwickle das einfachste mögliche Widget mit Node-Integration um den Basis-Mechanismus zu etablieren und erste Richtlinien zu dokumentieren.

---

## 📋 Requirements

### **Funktional:**
- User klickt Button → Counter erhöht sich
- Counter-State wird im Node verwaltet (nicht im Widget)
- Widget zeigt aktuellen Counter-Stand an
- Reset-Button setzt Counter zurück

### **Technisch:**
- Widget: `ClickCounterWidget.tsx`
- Node: `IncrementCounterNode.ts`
- Communication: EventBus
- State Management: Node-intern (Memory, kein DB)

---

## 🔧 Implementierung

### **1. IncrementCounterNode**

**Datei:** `src/core/graph/nodes/IncrementCounterNode.ts`

```typescript
import { Node } from '../Node';
import { EventBus } from '../../ecs/EventBus';

interface IncrementCounterNodeConfig {
    initialValue?: number;
    step?: number;
}

export class IncrementCounterNode extends Node {
    private counter: number;
    private step: number;

    constructor(id: string, config: IncrementCounterNodeConfig = {}) {
        super(id, 'IncrementCounterNode');
        this.counter = config.initialValue || 0;
        this.step = config.step || 1;
        this.setupEventListeners();
    }

    private setupEventListeners() {
        const eventBus = EventBus.getInstance();
        
        // Listen for increment trigger from widget
        eventBus.subscribe(`node:increment:${this.id}`, () => {
            this.increment();
        });
        
        // Listen for reset trigger
        eventBus.subscribe(`node:reset:${this.id}`, () => {
            this.reset();
        });
        
        // Listen for get current value request
        eventBus.subscribe(`node:get-value:${this.id}`, () => {
            this.publishCurrentValue();
        });
    }

    private increment() {
        this.counter += this.step;
        console.log(`[IncrementCounterNode ${this.id}] Incremented to: ${this.counter}`);
        this.publishCurrentValue();
    }

    private reset() {
        this.counter = this.step === 1 ? 0 : this.counter - this.counter; // Reset to 0 or initial
        console.log(`[IncrementCounterNode ${this.id}] Reset to: ${this.counter}`);
        this.publishCurrentValue();
    }

    private publishCurrentValue() {
        EventBus.getInstance().publish(`node:value:${this.id}`, {
            value: this.counter,
            nodeId: this.id
        });
    }

    execute(input: any): any {
        // Optional: Direct execution if needed
        this.increment();
        return { value: this.counter };
    }

    cleanup() {
        const eventBus = EventBus.getInstance();
        eventBus.unsubscribe(`node:increment:${this.id}`, () => {});
        eventBus.unsubscribe(`node:reset:${this.id}`, () => {});
        eventBus.unsubscribe(`node:get-value:${this.id}`, () => {});
    }
}
```

---

### **2. ClickCounterWidget**

**Datei:** `src/core/ui/widgets/ClickCounterWidget.tsx`

```typescript
import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';

interface ClickCounterWidgetProps {
    widgetId?: string;
    styles?: Record<string, any>;
    nodeId?: string; // ID of the IncrementCounterNode instance
    buttonText?: string;
    showReset?: boolean;
}

const ClickCounterWidget: React.FC<ClickCounterWidgetProps> = ({
    widgetId,
    styles: customStyles,
    nodeId,
    buttonText = 'Click Me',
    showReset = true
}) => {
    const [count, setCount] = useState<number>(0);

    // Flatten style groups
    const flattenedStyles: React.CSSProperties = customStyles
        ? Object.values(customStyles).reduce((acc, group) => {
            if (typeof group === 'object' && group !== null && !Array.isArray(group)) {
                Object.assign(acc, group);
            }
            return acc;
        }, {} as React.CSSProperties)
        : {};

    useEffect(() => {
        if (!nodeId) {
            console.warn('[ClickCounterWidget] No nodeId provided, widget will not function');
            return;
        }

        const eventBus = EventBus.getInstance();

        // Listen for value updates from node
        const handleValueUpdate = (payload: { value: number; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                setCount(payload.value);
            }
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleValueUpdate);

        // Request initial value
        eventBus.publish(`node:get-value:${nodeId}`);

        return () => {
            eventBus.unsubscribe(`node:value:${nodeId}`, handleValueUpdate);
        };
    }, [nodeId]);

    const handleIncrement = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:increment:${nodeId}`);
    };

    const handleReset = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:reset:${nodeId}`);
    };

    return (
        <div 
            style={{ ...inlineStyles.container, ...flattenedStyles }} 
            data-widget-id={widgetId}
        >
            <h4 style={inlineStyles.title}>Click Counter</h4>
            <div style={inlineStyles.display}>
                <span style={inlineStyles.count}>{count}</span>
            </div>
            <div style={inlineStyles.buttonGroup}>
                <button onClick={handleIncrement} style={inlineStyles.button}>
                    {buttonText}
                </button>
                {showReset && (
                    <button onClick={handleReset} style={inlineStyles.resetButton}>
                        Reset
                    </button>
                )}
            </div>
            {!nodeId && (
                <p style={inlineStyles.warning}>⚠️ No Node connected</p>
            )}
        </div>
    );
};

const inlineStyles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '1rem',
        backgroundColor: '#252526',
        borderRadius: '4px',
        border: '1px solid #444',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        alignItems: 'center'
    },
    title: {
        margin: 0,
        fontSize: '1rem',
        color: '#eee'
    },
    display: {
        backgroundColor: '#1e1e1e',
        padding: '1.5rem',
        borderRadius: '8px',
        minWidth: '120px',
        textAlign: 'center'
    },
    count: {
        fontSize: '2.5rem',
        fontWeight: 'bold',
        color: '#007acc'
    },
    buttonGroup: {
        display: 'flex',
        gap: '0.5rem'
    },
    button: {
        backgroundColor: '#007acc',
        color: 'white',
        border: 'none',
        padding: '0.75rem 1.5rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: '600'
    },
    resetButton: {
        backgroundColor: '#555',
        color: 'white',
        border: 'none',
        padding: '0.75rem 1.5rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem'
    },
    warning: {
        color: '#ff6b6b',
        fontSize: '0.8rem',
        margin: 0
    }
};

export default ClickCounterWidget;
```

---

### **3. Node Manifest Eintrag**

**Datei:** `src/core/graph/node-manifest.json`

```json
{
  "id": "increment-counter",
  "name": "Increment Counter",
  "category": "State",
  "description": "Maintains an incrementing counter in memory",
  "className": "IncrementCounterNode",
  "inputs": [
    {
      "name": "initialValue",
      "type": "number",
      "description": "Starting value",
      "default": 0
    },
    {
      "name": "step",
      "type": "number",
      "description": "Increment step",
      "default": 1
    }
  ],
  "outputs": [
    {
      "name": "value",
      "type": "number",
      "description": "Current counter value"
    }
  ],
  "compatibleWidgets": ["click-counter"]
}
```

---

### **4. Widget Manifest Eintrag**

**Datei:** `src/core/data/widget-manifest.json` (oder DB: WIDGETS)

```json
{
  "id": "click-counter",
  "name": "Click Counter",
  "category": "Funktionen (Steuerung)",
  "description": "Simple click counter with node integration",
  "requiredNodes": ["increment-counter"],
  "configSchema": {
    "type": "object",
    "properties": {
      "buttonText": {
        "type": "string",
        "default": "Click Me",
        "description": "Text on increment button"
      },
      "showReset": {
        "type": "boolean",
        "default": true,
        "description": "Show reset button"
      }
    }
  }
}
```

---

### **5. Windows Editor Integration**

**Neue Funktion:** Node-Picker im Windows Editor

**Anforderungen:**
- Wenn Widget platziert wird, zeige verfügbare Nodes (basierend auf `compatibleWidgets`)
- User wählt Node-Instanz aus Logic Graph
- Binding wird in `WindowDesign.nodeBindings` gespeichert

**UI Mockup:**
```
┌─────────────────────────────────┐
│ Widget: Click Counter           │
├─────────────────────────────────┤
│ Connected Node:                 │
│ ┌─────────────────────────────┐ │
│ │ [Select Node...]         ▼  │ │
│ └─────────────────────────────┘ │
│                                 │
│ Available Nodes:                │
│ • IncrementCounter_1 (Graph A) │
│ • IncrementCounter_2 (Graph B) │
│                                 │
│ [Create New Node]               │
└─────────────────────────────────┘
```

---

## 📊 Subtasks

### **Implementation:**
- [ ] 1.1: Erstelle `IncrementCounterNode.ts`
- [ ] 1.2: Erstelle `ClickCounterWidget.tsx`
- [ ] 1.3: Registriere Node in `node-manifest.json`
- [ ] 1.4: Registriere Widget in Widget-Manifest (DB oder JSON)
- [ ] 1.5: Registriere Widget in `componentRegistry` (UIEditorPanel.tsx)

### **Windows Editor Integration:**
- [ ] 2.1: Erstelle `NodePicker` Komponente (ähnlich WidgetPicker)
- [ ] 2.2: Erweitere `WindowDesign` Interface um `nodeBindings`
- [ ] 2.3: Implementiere Node-Selection UI im Inspector
- [ ] 2.4: Speichere Node-Binding in WindowDesign
- [ ] 2.5: Übergebe `nodeId` Prop an Widget beim Rendering

### **Testing:**
- [ ] 3.1: Unit Test: IncrementCounterNode increment/reset
- [ ] 3.2: Integration Test: Widget ↔ Node Communication
- [ ] 3.3: E2E Test: Windows Editor → Node Selection → Widget funktioniert

### **Documentation:**
- [ ] 4.1: Erstelle `WIDGET_DEVELOPMENT_GUIDELINES.md` (Draft 0.1)
- [ ] 4.2: Dokumentiere EventBus Communication Pattern
- [ ] 4.3: Erstelle Flowchart: Widget → EventBus → Node → EventBus → Widget
- [ ] 4.4: Dokumentiere Node-Manifest Schema
- [ ] 4.5: Dokumentiere Widget-Manifest Schema Erweiterung

---

## ✅ Definition of Done

- [ ] ClickCounterWidget im Windows Editor platzierbar
- [ ] Node-Picker zeigt verfügbare Nodes
- [ ] Counter funktioniert (increment/reset)
- [ ] Binding wird in WindowDesign gespeichert
- [ ] Beim Laden: Widget bekommt korrekte `nodeId`
- [ ] Richtlinien Draft 0.1 dokumentiert EventBus Pattern
- [ ] Code reviewed & getestet

---

## 📚 Learnings → Richtlinien

**Nach Completion dokumentieren:**

1. **EventBus Naming Convention:**
   - `node:increment:${nodeId}` (Widget → Node)
   - `node:value:${nodeId}` (Node → Widget)
   - Pattern: `node:<action>:<nodeId>`

2. **Widget Props Pattern:**
   - `nodeId?: string` (always optional, warn if missing)
   - `widgetId?: string` (for identification)
   - `styles?: Record<string, any>` (for Windows Editor)

3. **Node Cleanup:**
   - Always implement `cleanup()` method
   - Unsubscribe from all EventBus listeners

4. **State Location:**
   - ✅ DO: Node verwaltet State
   - ❌ DON'T: Widget verwaltet State (nur Display)

---

## 🔗 Next Task
**Phase 1 - Task 2:** `PHASE1_02_TOGGLE_SWITCH_WIDGET.md`
