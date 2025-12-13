# ClickCounterWidget

**Category:** Interactive Widgets  
**Subcategory:** State Display  
**Version:** 1.0.0  
**Phase:** P0.4

## Beschreibung

ClickCounterWidget ist die UI-Komponente für Click Counter Funktionalität. Es zeigt einen Zähler-Wert an und bietet Buttons für Increment, Decrement und Reset. Das Widget kommuniziert über EventBus mit einer CounterNode.

## Use Cases

- **Click Tracking:** Zählt User-Interaktionen
- **Progress Counter:** Zeigt Fortschritt an
- **Game Score Display:** Punktestand-Anzeige
- **Event Counter:** Verfolgt Game-Events

## EventBus Integration

### Subscribe (Empfängt):
- `node:value:<nodeId>` - Aktueller Count vom CounterNode
  - Payload: `{ value: number, nodeId: string }`
- `node:error:<nodeId>` - Fehler-Meldungen vom CounterNode
  - Payload: `{ error: string, nodeId: string }`

### Publish (Sendet):
- `node:get-value:<nodeId>` - Fordert aktuellen Wert an
- `node:increment:<nodeId>` - Inkrementiert den Counter
- `node:decrement:<nodeId>` - Dekrementiert den Counter  
- `node:reset:<nodeId>` - Setzt Counter auf 0

## Props Interface

```typescript
interface IClickCounterWidgetProps {
    nodeId?: string;              // Node ID für CounterNode-Verbindung
    label?: string;               // Display-Label ('Count')
    showDecrement?: boolean;      // Zeige Decrement Button (false)
    showReset?: boolean;          // Zeige Reset Button (false)
    incrementText?: string;       // Text für Increment Button ('+')
    decrementText?: string;       // Text für Decrement Button ('-')  
    resetText?: string;           // Text für Reset Button ('🔄')
    size?: 'small' | 'medium' | 'large';  // Widget-Größe ('medium')
    customStyles?: Record<string, any>;   // CSS Custom Properties
    widgetId?: string;            // Widget-Identifikation
}
```

## Template Admin Konfiguration

### Im UI Editor:
1. Widget aus Library ziehen
2. Widget selektieren → Inspector öffnet sich

### Inspector Configuration:
```
┌─ Node Configuration ─────────────┐
│ Connected Node: [CounterNode ▼]  │
│ Node ID: counter-123             │
└──────────────────────────────────┘

┌─ Widget Properties ──────────────┐
│ Label: [Count            ]       │
│ Increment Text: [+]              │
│ Decrement Text: [-]              │
│ Reset Text: [🔄]                 │
│ Size: [Medium ▼]                │
└──────────────────────────────────┘

┌─ Widget Features ────────────────┐
│ ☑ Show Decrement Button          │
│ ☑ Show Reset Button              │
└──────────────────────────────────┘

┌─ Styles ─────────────────────────┐
│ Background: [#2a2a2a]            │
│ Border Color: [#444]             │
│ Count Color: [#4CAF50]           │
│ Count Size: [48px]               │
└──────────────────────────────────┘
```

## Code-Beispiele

### 1. Basic Usage:
```tsx
<ClickCounterWidget 
    nodeId="my-counter"
    label="Clicks"
/>
```

### 2. Full Featured:
```tsx
<ClickCounterWidget 
    nodeId="game-score"
    label="Score"
    showDecrement={true}
    showReset={true}
    size="large"
    incrementText="⬆"
    decrementText="⬇"
    resetText="↺"
/>
```

### 3. Custom Styling:
```tsx
<ClickCounterWidget 
    nodeId="custom-counter"
    customStyles={{
        '--counter-bg': '#1e1e2e',
        '--count-color': '#89b4fa',
        '--count-size': '72px'
    }}
/>
```

### 4. Widget Registration:
```typescript
// In WidgetManifestService.ts
{
    id: 'click-counter',
    name: 'Click Counter',
    description: 'Interactive counter with increment/decrement buttons',
    category: 'Interactive',
    properties: [
        { name: 'nodeId', type: 'node-select', label: 'Counter Node' },
        { name: 'label', type: 'string', label: 'Label' },
        { name: 'showDecrement', type: 'boolean', label: 'Show Decrement' },
        { name: 'showReset', type: 'boolean', label: 'Show Reset' }
    ]
}
```

## CSS Customization

### CSS Variables:
```css
.clickCounterWidget {
    --counter-bg: #2a2a2a;              /* Widget background */
    --counter-border: #444;             /* Border color */
    --counter-border-radius: 8px;       /* Border radius */
    --counter-padding: 16px;            /* Internal padding */
    --counter-gap: 12px;                /* Gap between elements */
    
    --label-color: #aaa;                /* Label text color */
    --label-size: 14px;                 /* Label font size */
    
    --count-color: #4CAF50;             /* Count number color */
    --count-size: 48px;                 /* Count font size */
    --count-font: 'Courier New';        /* Count font family */
    
    --button-size: 24px;                /* Button font size */
    --button-padding: 12px 24px;        /* Button padding */
    --button-border-radius: 6px;        /* Button border radius */
}
```

### Size Variants:
- **Small:** Compact version, 150px min-width
- **Medium:** Default size, 200px min-width  
- **Large:** Extended version, 250px min-width

### Theme Support:
- Dark Mode: Automatic via `prefers-color-scheme`
- Light Mode: Automatic contrast adjustment
- High Contrast: Enhanced borders and focus
- Reduced Motion: Disabled animations

## Connection Status

### Visual Indicators:
- 🟢 **Connected:** Node verbunden, Events funktionieren
- 🔴 **Disconnected:** Keine Node-Verbindung
- ⚠️ **No Node:** Keine nodeId konfiguriert

### Connection Flow:
1. Widget mounted → Subscribe zu EventBus
2. Publish `node:get-value` → Request initial value
3. CounterNode responds → Update display
4. Status indicator: Connected

## Error Handling

### Error Cases:
```typescript
// Kein CounterNode verbunden
if (!nodeId) {
    return <WarningMessage />;
}

// Node existiert nicht
EventBus.subscribe(`node:error:${nodeId}`, (payload) => {
    console.error(`Counter Error: ${payload.error}`);
});

// EventBus Cleanup
useEffect(() => {
    return () => {
        eventBus.unsubscribe(`node:value:${nodeId}`, handleValue);
    };
}, [nodeId]);
```

### User Feedback:
- Warning-Box wenn keine Node verbunden
- Connection-Status-Indicator
- Console-Logging für Debugging

## Performance

### Optimization:
- **Event Cleanup:** useEffect cleanup verhindert Memory Leaks
- **Conditional Rendering:** Buttons nur wenn enabled
- **Minimal Re-renders:** useState nur für count
- **CSS Variables:** Efficient styling ohne JS-Overhead

### Memory:
- ~2KB per Widget instance
- 2 EventBus subscriptions per Widget
- Automatic cleanup on unmount

## Accessibility

### ARIA Support:
- Buttons haben focus indicators
- Touch-friendly 44px minimum button size
- High contrast mode support
- Screen reader friendly text

### Keyboard Support:
- Tab navigation zwischen Buttons
- Enter/Space für Button-Activation
- Focus-Visible outline

## Testing

### Unit Test Beispiel:
```typescript
describe('ClickCounterWidget', () => {
    it('should display count value from EventBus', async () => {
        const { getByText } = render(
            <ClickCounterWidget nodeId="test-counter" />
        );
        
        // Simulate EventBus value update
        act(() => {
            EventBus.getInstance().publish('node:value:test-counter', {
                value: 42,
                nodeId: 'test-counter'
            });
        });
        
        expect(getByText('42')).toBeInTheDocument();
    });
});
```

### Integration Test:
```typescript
it('should communicate with CounterNode via EventBus', () => {
    const mockPublish = jest.spyOn(EventBus.prototype, 'publish');
    
    const { getByRole } = render(
        <ClickCounterWidget nodeId="test" />
    );
    
    fireEvent.click(getByRole('button', { name: '+' }));
    
    expect(mockPublish).toHaveBeenCalledWith(
        'node:increment:test',
        undefined
    );
});
```

## Debugging

### Console Commands:
```javascript
// Manual Widget Testing in Browser Console
const eventBus = window.GameForge.EventBus;

// Subscribe to see all counter events
eventBus.subscribe('node:value:my-counter', (payload) => {
    console.log('Counter Value:', payload.value);
});

// Manually trigger events
eventBus.publish('node:increment:my-counter');
eventBus.publish('node:get-value:my-counter');
```

### DevTools:
1. React DevTools → ClickCounterWidget
2. Props Inspection → nodeId, count state
3. EventBus Events → Console logs

## Best Practices

### ✅ DO:
- Immer nodeId konfigurieren
- CSS Variables für Theme-Konsistenz nutzen
- Error-Handling implementieren
- EventBus Cleanup in useEffect

### ❌ DON'T:
- Widget ohne CounterNode verwenden
- Direct State manipulation (nur über EventBus)
- CSS Inline-Styles (CSS Variables preferred)
- Event-Subscriptions ohne Cleanup

## Related

- **Node:** CounterNode (Task 243)
- **Next:** Task 245 (Widget Manifest & Registry)
- **Guidelines:** WIDGET_DEVELOPMENT_GUIDELINES.md
- **Example:** docs/examples/CLICK_COUNTER_EXAMPLE.md

## Changelog

- **v1.0.0** - Initial implementation
  - EventBus integration
  - Three button types (increment, decrement, reset)
  - CSS customization support
  - Connection status indicators
  - Accessibility features