# CounterNode

**Category:** State Management  
**Subcategory:** Counters  
**Version:** 1.0.0  
**Phase:** P0.4

## Beschreibung

CounterNode verwaltet einen einfachen numerischen Zähler-State. Die Node kann inkrementiert, dekrementiert und zurückgesetzt werden. Sie dient als Vorlage für alle zukünftigen State-Management-Nodes.

## Use Cases

- **Click Counter:** Zählt Button-Klicks
- **Event Counter:** Zählt Game-Events
- **Progress Tracking:** Verfolgt Fortschritt
- **Score Management:** Verwaltung von Punkten

## EventBus API

### Subscribe (Inputs):
- `node:increment:<nodeId>` - Erhöht count um 1
- `node:decrement:<nodeId>` - Verringert count um 1
- `node:reset:<nodeId>` - Setzt count auf 0
- `node:get-value:<nodeId>` - Fordert aktuellen Wert an

### Publish (Outputs):
- `node:value:<nodeId>` - Sendet aktuellen count
  - Payload: `{ value: number, nodeId: string }`
- `node:error:<nodeId>` - Sendet Error
  - Payload: `{ error: string, nodeId: string }`

## Code-Beispiele

### 1. Initialisierung:
```typescript
// Mit Standard-Wert (0)
const counter = new CounterNode();

// Mit initial-Wert (10)
const counter = new CounterNode(0, 0, 10);
```

### 2. Widget-Integration:
```typescript
// Im Widget:
useEffect(() => {
    const handleValue = (payload: { value: number; nodeId: string }) => {
        setCount(payload.value);
    };
    
    EventBus.getInstance().subscribe(`node:value:${nodeId}`, handleValue);
    EventBus.getInstance().publish(`node:get-value:${nodeId}`);
    
    return () => {
        EventBus.getInstance().unsubscribe(`node:value:${nodeId}`, handleValue);
    };
}, [nodeId]);
```

### 3. Action Triggern:
```typescript
const handleIncrement = () => {
    EventBus.getInstance().publish(`node:increment:${nodeId}`);
};

const handleDecrement = () => {
    EventBus.getInstance().publish(`node:decrement:${nodeId}`);
};

const handleReset = () => {
    EventBus.getInstance().publish(`node:reset:${nodeId}`);
};
```

### 4. Direct Execute:
```typescript
// Direkt ohne EventBus
const result = counter.execute({ action: 'increment' });
console.log(`New value: ${result.value}`);
```

## Template Admin Konfiguration

### Im Logic Graph Editor:
1. Node aus Library ziehen
2. Initial Value setzen (optional)
3. Mit Widget verbinden

### Im Widget Inspector:
1. Widget platzieren
2. **Node Configuration** → CounterNode auswählen
3. **Event Bindings** → onClick: "increment"
4. **Widget Features** → enable_decrementButton, enable_resetButton

## Input/Output Ports

### Inputs:
- **exec_in** (flow) - Execution trigger
- **action_in** (string) - Action type ('increment', 'decrement', 'reset')

### Outputs:
- **exec_out** (flow) - Continue execution
- **value_out** (number) - Current count value
- **error_out** (string) - Error message (if any)

## Error Handling

```typescript
// Error-Event subscriben
EventBus.getInstance().subscribe(`node:error:${nodeId}`, (payload) => {
    console.error(`Counter Error: ${payload.error}`);
    // User-Feedback anzeigen
});
```

**Mögliche Errors:**
- `Unknown action: <action>` - Unbekannte Action übergeben

## Debugging

### Console Logs:
```javascript
// Manual Testing in Browser Console
const EventBus = window.GameForge.EventBus;

// Subscribe to value updates
EventBus.subscribe('node:value:my-counter', (payload) => {
    console.log(`Count: ${payload.value}`);
});

// Trigger actions
EventBus.publish('node:increment:my-counter');
EventBus.publish('node:decrement:my-counter');
EventBus.publish('node:reset:my-counter');
EventBus.publish('node:get-value:my-counter');
```

### DevTools Events:
- `[CounterNode] Cleanup: <nodeId>` - Bei cleanup()
- `[CounterNode] Error: <message>` - Bei Fehler

## Performance

- **Memory:** ~1KB per Node instance
- **EventBus Overhead:** 4 subscriptions per Node
- **Cleanup:** Wichtig bei dynamischen Nodes

## Best Practices

### ✅ DO:
- Immer `cleanup()` aufrufen bei Component unmount
- Initial Value bei Initialisierung setzen
- Error Events subscriben für User-Feedback
- Eindeutige nodeIds verwenden

### ❌ DON'T:
- Node-State direkt mutieren (nur über EventBus)
- Cleanup vergessen → Memory Leaks
- Negative Werte ohne Validation
- EventBus ohne Error-Handling nutzen

## Testing

### Unit Test Beispiel:
```typescript
describe('CounterNode', () => {
    let node: CounterNode;
    
    beforeEach(() => {
        node = new CounterNode(0, 0, 0);
    });
    
    afterEach(() => {
        node.cleanup();
    });
    
    it('should increment count', (done) => {
        const eventBus = EventBus.getInstance();
        
        eventBus.subscribe(`node:value:${node.nodeId}`, (payload) => {
            expect(payload.value).toBe(1);
            done();
        });
        
        eventBus.publish(`node:increment:${node.nodeId}`);
    });
});
```

## Related

- **Next:** ClickCounterWidget (Task 244)
- **Guidelines:** WIDGET_DEVELOPMENT_GUIDELINES.md
- **Example:** docs/examples/CLICK_COUNTER_EXAMPLE.md
- **Base Class:** NodeBase.ts

## Changelog

- **v1.0.0** - Initial implementation
  - Basic increment/decrement/reset
  - EventBus integration
  - Error handling
  - JSDoc documentation