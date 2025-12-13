# Task 243: CounterNode implementieren

**Status:** 🔄 In Progress  
**Priority:** HIGH  
**Phase:** P0.4 - Beispiel-Widget MIT Node  
**Assignee:** AI Assistant  
**Created:** 2025-11-09

---

## 🎯 Ziel

Implementiere die **Logic Layer** für das Click Counter Beispiel - eine vollständig funktionsfähige Node, die als Vorlage für alle zukünftigen Nodes dient.

---

## 📋 Requirements

### Funktional:
- ✅ State Management (count: number)
- ✅ EventBus Integration (subscribe & publish)
- ✅ Drei Actions (increment, decrement, reset)
- ✅ Get-Value Request Handling
- ✅ cleanup() für Teardown

### Technisch:
- ✅ Extends Node Base Class
- ✅ TypeScript strict mode
- ✅ JSDoc für alle Methoden
- ✅ Error Handling

---

## 📁 Dateien

### Neu:
- `src/core/library/CounterNode.ts`
- `docs/nodes/COUNTER_NODE.md`

### Ändern:
- `src/core/graph/node-manifest.json` (Entry hinzufügen)

---

## 🔧 Implementierung

### CounterNode.ts Struktur:

```typescript
import { Node } from '../Node';
import { EventBus } from '../../ecs/EventBus';

/**
 * CounterNode - Verwaltet einen einfachen Zähler-State
 * 
 * @example
 * const node = new CounterNode('counter-1');
 * node.execute({ action: 'increment' });
 * 
 * @category State Management
 * @subcategory Counters
 */
export class CounterNode extends Node {
    private count: number = 0;

    constructor(id: string, initialValue: number = 0) {
        super(id, 'CounterNode');
        this.count = initialValue;
        this.setupEventListeners();
    }

    /**
     * Setup EventBus Listeners
     * Pattern: node:<action>:<nodeId>
     */
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();
        
        // Action: Increment
        eventBus.subscribe(`node:increment:${this.id}`, () => {
            this.execute({ action: 'increment' });
        });
        
        // Action: Decrement
        eventBus.subscribe(`node:decrement:${this.id}`, () => {
            this.execute({ action: 'decrement' });
        });
        
        // Action: Reset
        eventBus.subscribe(`node:reset:${this.id}`, () => {
            this.execute({ action: 'reset' });
        });
        
        // Request: Get current value
        eventBus.subscribe(`node:get-value:${this.id}`, () => {
            this.publishCurrentValue();
        });
    }

    /**
     * Execute Counter Action
     * @param input - Action to perform
     * @returns Current count value
     */
    execute(input: { action: 'increment' | 'decrement' | 'reset' }): { value: number } {
        try {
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
                default:
                    throw new Error(`Unknown action: ${input.action}`);
            }
            
            this.publishCurrentValue();
            return { value: this.count };
        } catch (error) {
            console.error(`[CounterNode] Error:`, error);
            EventBus.getInstance().publish(`node:error:${this.id}`, {
                error: error instanceof Error ? error.message : 'Unknown error',
                nodeId: this.id
            });
            return { value: this.count };
        }
    }

    /**
     * Publish current count to EventBus
     */
    private publishCurrentValue(): void {
        EventBus.getInstance().publish(`node:value:${this.id}`, {
            value: this.count,
            nodeId: this.id
        });
    }

    /**
     * Cleanup - Unsubscribe all EventBus listeners
     */
    cleanup(): void {
        const eventBus = EventBus.getInstance();
        // Note: Proper unsubscribe requires storing listener references
        // For now, EventBus handles cleanup internally
        console.log(`[CounterNode] Cleanup: ${this.id}`);
    }
}
```

---

## 🧪 Tests

### Test 1: Increment
```typescript
it('should increment count on increment action', (done) => {
    const node = new CounterNode('test-counter-1', 0);
    const eventBus = EventBus.getInstance();
    
    eventBus.subscribe('node:value:test-counter-1', (payload) => {
        expect(payload.value).toBe(1);
        expect(payload.nodeId).toBe('test-counter-1');
        done();
    });
    
    eventBus.publish('node:increment:test-counter-1');
});
```

### Test 2: Decrement
```typescript
it('should decrement count on decrement action', (done) => {
    const node = new CounterNode('test-counter-2', 5);
    const eventBus = EventBus.getInstance();
    
    eventBus.subscribe('node:value:test-counter-2', (payload) => {
        expect(payload.value).toBe(4);
        done();
    });
    
    eventBus.publish('node:decrement:test-counter-2');
});
```

### Test 3: Reset
```typescript
it('should reset count to 0 on reset action', (done) => {
    const node = new CounterNode('test-counter-3', 42);
    const eventBus = EventBus.getInstance();
    
    eventBus.subscribe('node:value:test-counter-3', (payload) => {
        expect(payload.value).toBe(0);
        done();
    });
    
    eventBus.publish('node:reset:test-counter-3');
});
```

### Test 4: Get Value
```typescript
it('should return current value on get-value request', (done) => {
    const node = new CounterNode('test-counter-4', 10);
    const eventBus = EventBus.getInstance();
    
    eventBus.subscribe('node:value:test-counter-4', (payload) => {
        expect(payload.value).toBe(10);
        done();
    });
    
    eventBus.publish('node:get-value:test-counter-4');
});
```

---

## 🎨 UI Test Button (SystemTestPanel)

```typescript
// In SystemTestPanel.tsx
const testCounterNode = () => {
    const node = new CounterNode('demo-counter', 0);
    
    console.log('[TEST] CounterNode initialized');
    
    // Subscribe to value updates
    EventBus.getInstance().subscribe('node:value:demo-counter', (payload) => {
        console.log(`[TEST] CounterNode value: ${payload.value}`);
    });
    
    // Test increment
    EventBus.getInstance().publish('node:increment:demo-counter');
    
    setTimeout(() => {
        // Test decrement
        EventBus.getInstance().publish('node:decrement:demo-counter');
    }, 500);
    
    setTimeout(() => {
        // Test reset
        EventBus.getInstance().publish('node:reset:demo-counter');
    }, 1000);
    
    setTimeout(() => {
        // Test get value
        EventBus.getInstance().publish('node:get-value:demo-counter');
    }, 1500);
};

// Button
<button onClick={testCounterNode}>
    Test CounterNode
</button>
```

---

## 📚 Dokumentation

### docs/nodes/COUNTER_NODE.md:

```markdown
# CounterNode

**Category:** State Management  
**Subcategory:** Counters  
**Version:** 1.0.0

## Beschreibung

CounterNode verwaltet einen einfachen numerischen Zähler-State. Die Node kann inkrementiert, dekrementiert und zurückgesetzt werden.

## Use Cases

- Click Counter
- Event Counter
- Progress Tracking
- Score Management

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

## Beispiel-Verwendung

### 1. Initialisierung:
\`\`\`typescript
const counter = new CounterNode('my-counter', 0);
\`\`\`

### 2. Widget-Integration:
\`\`\`typescript
// Im Widget:
useEffect(() => {
    const handleValue = (payload) => {
        setCount(payload.value);
    };
    
    EventBus.getInstance().subscribe('node:value:my-counter', handleValue);
    EventBus.getInstance().publish('node:get-value:my-counter');
    
    return () => {
        EventBus.getInstance().unsubscribe('node:value:my-counter', handleValue);
    };
}, [nodeId]);
\`\`\`

### 3. Action Triggern:
\`\`\`typescript
const handleClick = () => {
    EventBus.getInstance().publish('node:increment:my-counter');
};
\`\`\`

## Template Admin Konfiguration

### Im Inspector:
1. Widget platzieren
2. Node Configuration → "Counter Node" auswählen
3. Event Bindings → onClick: "increment"
4. Widget Features → enable_decrementButton, enable_resetButton

## Debugging

### Console Logs:
- `[CounterNode] Cleanup: <nodeId>` - Bei cleanup()
- `[CounterNode] Error: <message>` - Bei Fehler

### DevTools:
1. Öffne Console
2. `EventBus.getInstance()` eingeben
3. Events manuell publishen:
   \`\`\`javascript
   EventBus.getInstance().publish('node:increment:my-counter');
   \`\`\`

## Best Practices

✅ **DO:**
- Immer initialValue setzen
- cleanup() aufrufen bei Unmount
- Error Handling nutzen

❌ **DON'T:**
- Keine negativen initialValues (ohne Grund)
- Nicht ohne EventBus-Subscription verwenden
- Keine Mutations von außen (nur über EventBus)

## Related

- **Widget:** ClickCounterWidget
- **Guidelines:** WIDGET_DEVELOPMENT_GUIDELINES.md
- **Example:** docs/examples/CLICK_COUNTER_EXAMPLE.md
```

---

## ✅ Definition of Done

- [ ] CounterNode.ts implementiert
- [ ] Alle 4 Unit-Tests bestehen
- [ ] SystemTestPanel Button funktioniert
- [ ] Console Logs zeigen korrekte Werte
- [ ] JSDoc vollständig
- [ ] docs/nodes/COUNTER_NODE.md erstellt
- [ ] node-manifest.json Entry hinzugefügt
- [ ] Code Review bestanden
- [ ] Keine ESLint/TypeScript Errors

---

## 🔗 Related Tasks

- **Prerequisite:** Task 242 (Feature-Toggle UI)
- **Next:** Task 244 (ClickCounterWidget)
- **Blocks:** Task 245 (Widget Manifest)

---

**Geschätzte Zeit:** 2-3 Stunden  
**Tatsächliche Zeit:** TBD
