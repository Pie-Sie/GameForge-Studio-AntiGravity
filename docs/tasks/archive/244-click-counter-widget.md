# Task 244: ClickCounterWidget implementieren

**Status:** ⏳ Pending  
**Priority:** HIGH  
**Phase:** P0.4 - Beispiel-Widget MIT Node  
**Assignee:** AI Assistant  
**Created:** 2025-11-09

---

## 🎯 Ziel

Implementiere das **UI Widget** für das Click Counter Beispiel - ein vollständig funktionsfähiges Widget, das als Vorlage für alle zukünftigen Widgets dient.

---

## 📋 Requirements

### Funktional:
- ✅ Display current count (live updates)
- ✅ Increment Button (+)
- ✅ Decrement Button (-) [optional, feature toggle]
- ✅ Reset Button (🔄) [optional, feature toggle]
- ✅ EventBus Integration (subscribe & publish)
- ✅ Node Connection (via props.config.nodeId)

### Technisch:
- ✅ React TypeScript Component
- ✅ Styled-Components
- ✅ Widget Manifest (features, defaultProps)
- ✅ TypeScript strict mode
- ✅ JSDoc für alle Props

---

## 📁 Dateien

### Neu:
- `src/core/widgets/ClickCounterWidget.tsx`
- `src/core/widgets/ClickCounterWidget.manifest.json`
- `docs/widgets/CLICK_COUNTER_WIDGET.md`

### Ändern:
- `src/core/widgets/widget-registry.ts` (Import + Register)

---

## 🔧 Implementierung

### ClickCounterWidget.tsx Struktur:

```typescript
import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { EventBus } from '../../ecs/EventBus';

/**
 * ClickCounterWidget Props
 */
interface ClickCounterWidgetProps {
    config: {
        nodeId: string;
        label?: string;
        showDecrement?: boolean;
        showReset?: boolean;
    };
}

/**
 * ClickCounterWidget - Displays a counter with increment/decrement/reset buttons
 * 
 * @example
 * <ClickCounterWidget 
 *   config={{ 
 *     nodeId: 'counter-1', 
 *     label: 'Clicks',
 *     showDecrement: true,
 *     showReset: true
 *   }} 
 * />
 * 
 * @category Widgets
 * @subcategory Input
 */
export const ClickCounterWidget: React.FC<ClickCounterWidgetProps> = ({ config }) => {
    const [count, setCount] = useState<number>(0);
    const { nodeId, label = 'Count', showDecrement = false, showReset = false } = config;

    useEffect(() => {
        const eventBus = EventBus.getInstance();

        // Subscribe to value updates
        const handleValue = (payload: { value: number; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                setCount(payload.value);
            }
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleValue);

        // Request initial value
        eventBus.publish(`node:get-value:${nodeId}`);

        return () => {
            eventBus.unsubscribe(`node:value:${nodeId}`, handleValue);
        };
    }, [nodeId]);

    const handleIncrement = () => {
        EventBus.getInstance().publish(`node:increment:${nodeId}`);
    };

    const handleDecrement = () => {
        EventBus.getInstance().publish(`node:decrement:${nodeId}`);
    };

    const handleReset = () => {
        EventBus.getInstance().publish(`node:reset:${nodeId}`);
    };

    return (
        <Container>
            <Label>{label}</Label>
            <CountDisplay>{count}</CountDisplay>
            <ButtonGroup>
                <IncrementButton onClick={handleIncrement}>
                    +
                </IncrementButton>
                {showDecrement && (
                    <DecrementButton onClick={handleDecrement}>
                        -
                    </DecrementButton>
                )}
                {showReset && (
                    <ResetButton onClick={handleReset}>
                        🔄
                    </ResetButton>
                )}
            </ButtonGroup>
        </Container>
    );
};

// Styled Components
const Container = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--color-bg-secondary, #2a2a2a);
    border: 1px solid var(--color-border, #444);
    border-radius: 8px;
    min-width: 200px;
`;

const Label = styled.div`
    font-size: 14px;
    color: var(--color-text-secondary, #aaa);
    text-transform: uppercase;
    letter-spacing: 0.5px;
`;

const CountDisplay = styled.div`
    font-size: 48px;
    font-weight: bold;
    color: var(--color-primary, #4CAF50);
    font-family: 'Courier New', monospace;
`;

const ButtonGroup = styled.div`
    display: flex;
    gap: 8px;
`;

const BaseButton = styled.button`
    padding: 12px 24px;
    font-size: 24px;
    font-weight: bold;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
    
    &:hover {
        transform: scale(1.05);
    }
    
    &:active {
        transform: scale(0.95);
    }
`;

const IncrementButton = styled(BaseButton)`
    background: var(--color-success, #4CAF50);
    color: white;
    
    &:hover {
        background: var(--color-success-hover, #45a049);
    }
`;

const DecrementButton = styled(BaseButton)`
    background: var(--color-warning, #ff9800);
    color: white;
    
    &:hover {
        background: var(--color-warning-hover, #e68900);
    }
`;

const ResetButton = styled(BaseButton)`
    background: var(--color-error, #f44336);
    color: white;
    padding: 12px 20px;
    
    &:hover {
        background: var(--color-error-hover, #da190b);
    }
`;
```

---

### ClickCounterWidget.manifest.json:

```json
{
    "id": "click-counter-widget",
    "name": "Click Counter Widget",
    "category": "Input",
    "subcategory": "Counters",
    "description": "A counter widget with increment, decrement, and reset buttons",
    "version": "1.0.0",
    "author": "GameForge Studio",
    "requiresNode": true,
    "compatibleNodes": ["counter-node"],
    "defaultProps": {
        "config": {
            "nodeId": "",
            "label": "Count",
            "showDecrement": false,
            "showReset": false
        }
    },
    "features": [
        {
            "id": "enable_decrementButton",
            "name": "Enable Decrement Button",
            "description": "Shows the decrement (-) button",
            "defaultValue": false,
            "propPath": "config.showDecrement"
        },
        {
            "id": "enable_resetButton",
            "name": "Enable Reset Button",
            "description": "Shows the reset (🔄) button",
            "defaultValue": false,
            "propPath": "config.showReset"
        }
    ],
    "eventBindings": [
        {
            "id": "onClick_increment",
            "event": "onClick",
            "action": "increment",
            "description": "Triggers increment when widget is clicked"
        }
    ],
    "props": [
        {
            "name": "nodeId",
            "type": "string",
            "required": true,
            "description": "ID of the CounterNode to connect to",
            "category": "Node Configuration"
        },
        {
            "name": "label",
            "type": "string",
            "required": false,
            "defaultValue": "Count",
            "description": "Label displayed above the counter",
            "category": "Appearance"
        }
    ]
}
```

---

## 🧪 Tests

### Test 1: Initial Render
```typescript
it('should render with initial count from node', async () => {
    const node = new CounterNode('test-counter-1', 5);
    const { getByText } = render(
        <ClickCounterWidget config={{ nodeId: 'test-counter-1' }} />
    );
    
    await waitFor(() => {
        expect(getByText('5')).toBeInTheDocument();
    });
});
```

### Test 2: Increment
```typescript
it('should increment count on button click', async () => {
    const node = new CounterNode('test-counter-2', 0);
    const { getByText } = render(
        <ClickCounterWidget config={{ nodeId: 'test-counter-2' }} />
    );
    
    const incrementBtn = getByText('+');
    fireEvent.click(incrementBtn);
    
    await waitFor(() => {
        expect(getByText('1')).toBeInTheDocument();
    });
});
```

### Test 3: Decrement (Feature Toggle)
```typescript
it('should show decrement button when enabled', () => {
    const node = new CounterNode('test-counter-3', 5);
    const { getByText } = render(
        <ClickCounterWidget config={{ 
            nodeId: 'test-counter-3',
            showDecrement: true
        }} />
    );
    
    expect(getByText('-')).toBeInTheDocument();
});

it('should not show decrement button when disabled', () => {
    const node = new CounterNode('test-counter-4', 5);
    const { queryByText } = render(
        <ClickCounterWidget config={{ 
            nodeId: 'test-counter-4',
            showDecrement: false
        }} />
    );
    
    expect(queryByText('-')).not.toBeInTheDocument();
});
```

### Test 4: Reset (Feature Toggle)
```typescript
it('should reset count when reset button clicked', async () => {
    const node = new CounterNode('test-counter-5', 10);
    const { getByText } = render(
        <ClickCounterWidget config={{ 
            nodeId: 'test-counter-5',
            showReset: true
        }} />
    );
    
    const resetBtn = getByText('🔄');
    fireEvent.click(resetBtn);
    
    await waitFor(() => {
        expect(getByText('0')).toBeInTheDocument();
    });
});
```

---

## 🎨 UI Test Button (SystemTestPanel)

```typescript
// In SystemTestPanel.tsx
const testClickCounterWidget = () => {
    const testContainer = document.createElement('div');
    testContainer.id = 'click-counter-test';
    document.body.appendChild(testContainer);
    
    // Initialize Node
    const node = new CounterNode('demo-counter-widget', 0);
    
    console.log('[TEST] ClickCounterWidget initialized');
    
    // Render Widget
    const root = ReactDOM.createRoot(testContainer);
    root.render(
        <ClickCounterWidget 
            config={{ 
                nodeId: 'demo-counter-widget',
                label: 'Test Counter',
                showDecrement: true,
                showReset: true
            }} 
        />
    );
    
    console.log('[TEST] Widget rendered. Check UI.');
};

// Button
<button onClick={testClickCounterWidget}>
    Test ClickCounterWidget
</button>
```

---

## 📚 Dokumentation

### docs/widgets/CLICK_COUNTER_WIDGET.md:

```markdown
# ClickCounterWidget

**Category:** Input  
**Subcategory:** Counters  
**Version:** 1.0.0

## Beschreibung

ClickCounterWidget zeigt einen Zähler mit Increment/Decrement/Reset Buttons an. Verbindet sich mit einer CounterNode via EventBus.

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `config.nodeId` | string | ✅ Yes | - | ID of CounterNode |
| `config.label` | string | ❌ No | "Count" | Label above counter |
| `config.showDecrement` | boolean | ❌ No | false | Show decrement button |
| `config.showReset` | boolean | ❌ No | false | Show reset button |

## Features

### 1. Enable Decrement Button
- **ID:** `enable_decrementButton`
- **Description:** Shows the decrement (-) button
- **Default:** false

### 2. Enable Reset Button
- **ID:** `enable_resetButton`
- **Description:** Shows the reset (🔄) button
- **Default:** false

## EventBus Integration

### Subscribe:
- `node:value:<nodeId>` - Receives count updates

### Publish:
- `node:increment:<nodeId>` - On + button click
- `node:decrement:<nodeId>` - On - button click
- `node:reset:<nodeId>` - On 🔄 button click
- `node:get-value:<nodeId>` - On mount (initial value)

## Template Admin Workflow

### 1. Platzieren:
1. Widget Library → "Click Counter Widget" auswählen
2. Auf Page ziehen

### 2. Node verbinden:
1. Widget selektieren
2. Inspector → Node Configuration
3. "Counter Node" aus Dropdown wählen
4. ⚠️ Warning verschwindet

### 3. Features aktivieren:
1. Inspector → Widget Features
2. ✅ Enable Decrement Button
3. ✅ Enable Reset Button
4. Buttons erscheinen im Live-Preview

### 4. Customization:
1. Inspector → Appearance
2. Label: "Meine Clicks"
3. Live-Preview updated

## Debugging

### Console Logs:
```javascript
// Check EventBus
EventBus.getInstance().publish('node:increment:my-counter');

// Check count
EventBus.getInstance().subscribe('node:value:my-counter', (p) => {
    console.log('Count:', p.value);
});
```

### DevTools:
1. Inspect Element
2. Check for `click-counter-widget` class
3. Verify styled-components CSS

## Troubleshooting

### Problem: Counter zeigt 0 trotz Node mit initialValue
**Lösung:** 
- Check nodeId Match (Widget props vs. Node constructor)
- Check EventBus subscription
- Check console for errors

### Problem: Buttons reagieren nicht
**Lösung:**
- Check EventBus publish calls
- Check Node setupEventListeners()
- Check Node execute() method

### Problem: Feature Toggles wirken nicht
**Lösung:**
- Check manifest propPath: `config.showDecrement`
- Check Widget props destructuring
- Check conditional render: `{showDecrement && ...}`

## Best Practices

✅ **DO:**
- Immer nodeId prop setzen
- Cleanup EventBus subscriptions (useEffect return)
- Features via Feature Toggles (nicht hardcoded)

❌ **DON'T:**
- Keine State Mutations ohne EventBus
- Keine direkten Node-Aufrufe (nur EventBus)
- Keine inline styles (styled-components nutzen)

## Related

- **Node:** CounterNode
- **Guidelines:** WIDGET_DEVELOPMENT_GUIDELINES.md
- **Example:** docs/examples/CLICK_COUNTER_EXAMPLE.md
```

---

## ✅ Definition of Done

- [ ] ClickCounterWidget.tsx implementiert
- [ ] ClickCounterWidget.manifest.json erstellt
- [ ] Alle 6 Unit-Tests bestehen
- [ ] SystemTestPanel Button funktioniert
- [ ] Widget rendert korrekt im Browser
- [ ] Feature Toggles funktionieren
- [ ] EventBus Integration funktioniert
- [ ] JSDoc vollständig
- [ ] docs/widgets/CLICK_COUNTER_WIDGET.md erstellt
- [ ] widget-registry.ts Entry hinzugefügt
- [ ] Code Review bestanden
- [ ] Keine ESLint/TypeScript Errors

---

## 🔗 Related Tasks

- **Prerequisite:** Task 243 (CounterNode)
- **Next:** Task 245 (Widget Manifest & Registry)
- **Blocks:** Task 246 (Live-Preview)

---

**Geschätzte Zeit:** 3-4 Stunden  
**Tatsächliche Zeit:** TBD
