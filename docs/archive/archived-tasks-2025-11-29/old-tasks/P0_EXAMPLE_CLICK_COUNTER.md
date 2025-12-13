# P0 Example: Click Counter Widget + Node

## 🎯 Ziel
Erstes vollständig funktionsfähiges Widget MIT Node-Integration zum Testen der neuen Inspector-Features.

---

## 📋 Deliverables

### **1. CounterNode** (Logic)
```typescript
// src/core/library/CounterNode.ts
export class CounterNode extends Node {
    private count: number = 0;

    execute(input: { action: 'increment' | 'decrement' | 'reset' }) {
        switch (input.action) {
            case 'increment':
                this.count++;
                break;
            case 'decrement':
                this.count--;
                break;
            case 'reset':
                this.count = 0;
                break;
        }
        
        // Publish new value to all listening widgets
        EventBus.getInstance().publish(`node:value:${this.id}`, {
            value: this.count,
            nodeId: this.id
        });
        
        return { value: this.count };
    }
}
```

### **2. ClickCounterWidget** (UI)
```typescript
// src/core/ui/widgets/ClickCounterWidget.tsx
const ClickCounterWidget: React.FC<ClickCounterWidgetProps> = ({
    nodeId,
    onClickAction = 'increment',
    enable_decrementButton = true,
    enable_resetButton = true,
    styles
}) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!nodeId) return;

        const handleValueUpdate = (payload: { value: number; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                setCount(payload.value);
            }
        };

        EventBus.getInstance().subscribe(`node:value:${nodeId}`, handleValueUpdate);
        EventBus.getInstance().publish(`node:get-value:${nodeId}`); // Request initial value

        return () => {
            EventBus.getInstance().unsubscribe(`node:value:${nodeId}`, handleValueUpdate);
        };
    }, [nodeId]);

    const handleClick = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:${onClickAction}:${nodeId}`);
    };

    return (
        <div style={flattenedStyles}>
            <h3>Counter: {count}</h3>
            <button onClick={handleClick}>+</button>
            {enable_decrementButton && <button onClick={() => /* ... */}>-</button>}
            {enable_resetButton && <button onClick={() => /* ... */}>Reset</button>}
        </div>
    );
};
```

### **3. Widget Manifest** (DB)
```json
{
  "id": "click-counter",
  "name": "Click Counter",
  "category": "Funktionen (Steuerung)",
  "requiredNodes": ["counter-node"],
  "features": [
    { "name": "decrementButton", "label": "Show Decrement Button", "description": "Display the minus button" },
    { "name": "resetButton", "label": "Show Reset Button", "description": "Display the reset button" }
  ],
  "configSchema": {
    "nodeId": { "type": "string", "required": true },
    "onClickAction": { "type": "string", "default": "increment" },
    "enable_decrementButton": { "type": "boolean", "default": true },
    "enable_resetButton": { "type": "boolean", "default": true }
  }
}
```

---

## ✅ Test-Szenarien

### **Test 1: Node-Config UI**
1. Widget im Windows Editor platzieren
2. Inspector öffnen
3. ⚡ Node Configuration → Select "Counter Node"
4. → Widget sollte nodeId speichern

### **Test 2: Event-Binding UI**
1. Node verbunden
2. 🔗 Event Bindings erscheint
3. onClick Event → Select "increment"
4. → Widget sollte onClickAction speichern

### **Test 3: Feature-Toggle UI**
1. ✨ Widget Features erscheint
2. Checkbox "Show Decrement Button" → Deaktivieren
3. → Minus-Button verschwindet im Widget

### **Test 4: Funktionalität**
1. Plus-Button klicken
2. → Counter erhöht sich (EventBus → Node → Widget)
3. → Wert wird angezeigt

---

## 📊 Success Criteria

- [ ] CounterNode implementiert
- [ ] ClickCounterWidget implementiert
- [ ] Widget Manifest in DB
- [ ] Inspector zeigt Node-Config
- [ ] Inspector zeigt Event-Bindings
- [ ] Inspector zeigt Feature-Toggles
- [ ] Widget funktioniert (Counter +/-)
- [ ] Feature-Toggles funktionieren (Buttons verschwinden)
