# Task 245: Widget Manifest & Registry Integration

**Status:** ⏳ Pending  
**Priority:** HIGH  
**Phase:** P0.4 - Beispiel-Widget MIT Node  
**Assignee:** AI Assistant  
**Created:** 2025-11-09

---

## 🎯 Ziel

Integriere CounterNode + ClickCounterWidget in die bestehenden Registry-Systeme. Template Admins können das vollständige Click Counter Beispiel nutzen.

---

## 📋 Requirements

### Funktional:
- ✅ CounterNode in node-manifest.json registrieren
- ✅ ClickCounterWidget in widget-registry.ts registrieren
- ✅ Manifest-Validierung (requiredNode, compatibleNodes)
- ✅ Widget in Library sichtbar
- ✅ End-to-End Test (Platzieren → Node verbinden → Features aktivieren → Funktioniert)

### Technisch:
- ✅ JSON Schema für Manifests
- ✅ Registry Loader aktualisieren
- ✅ TypeScript Types

---

## 📁 Dateien

### Ändern:
- `src/core/graph/node-manifest.json`
- `src/core/widgets/widget-registry.ts`
- `src/core/widgets/widget-manifest-loader.ts`

### Neu:
- `docs/examples/CLICK_COUNTER_EXAMPLE.md`

---

## 🔧 Implementierung

### node-manifest.json:

```json
{
    "nodes": [
        {
            "id": "counter-node",
            "name": "Counter Node",
            "category": "State Management",
            "subcategory": "Counters",
            "description": "Manages a simple counter state with increment, decrement, and reset actions",
            "version": "1.0.0",
            "author": "GameForge Studio",
            "className": "CounterNode",
            "filePath": "src/core/library/CounterNode.ts",
            "inputs": [
                {
                    "id": "increment",
                    "name": "Increment",
                    "description": "Increases count by 1",
                    "eventPattern": "node:increment:<nodeId>"
                },
                {
                    "id": "decrement",
                    "name": "Decrement",
                    "description": "Decreases count by 1",
                    "eventPattern": "node:decrement:<nodeId>"
                },
                {
                    "id": "reset",
                    "name": "Reset",
                    "description": "Resets count to 0",
                    "eventPattern": "node:reset:<nodeId>"
                },
                {
                    "id": "get-value",
                    "name": "Get Value",
                    "description": "Requests current count value",
                    "eventPattern": "node:get-value:<nodeId>"
                }
            ],
            "outputs": [
                {
                    "id": "value",
                    "name": "Value",
                    "description": "Emits current count value",
                    "eventPattern": "node:value:<nodeId>",
                    "payload": "{ value: number, nodeId: string }"
                },
                {
                    "id": "error",
                    "name": "Error",
                    "description": "Emits error message",
                    "eventPattern": "node:error:<nodeId>",
                    "payload": "{ error: string, nodeId: string }"
                }
            ],
            "defaultConfig": {
                "initialValue": 0
            }
        }
    ]
}
```

---

### widget-registry.ts:

```typescript
import { ClickCounterWidget } from './ClickCounterWidget';

/**
 * Widget Registry
 * Maps widget IDs to React Components
 */
export const widgetRegistry: Record<string, React.ComponentType<any>> = {
    // ...existing widgets
    'click-counter-widget': ClickCounterWidget,
};

/**
 * Load Widget Component by ID
 */
export function loadWidget(widgetId: string): React.ComponentType<any> | null {
    const Widget = widgetRegistry[widgetId];
    if (!Widget) {
        console.error(`[WidgetRegistry] Widget not found: ${widgetId}`);
        return null;
    }
    return Widget;
}
```

---

### widget-manifest-loader.ts:

```typescript
import clickCounterManifest from './ClickCounterWidget.manifest.json';

/**
 * Widget Manifest Loader
 * Loads all widget manifests
 */
export function loadWidgetManifests(): WidgetManifest[] {
    return [
        // ...existing manifests
        clickCounterManifest,
    ];
}

/**
 * Get Widget Manifest by ID
 */
export function getWidgetManifest(widgetId: string): WidgetManifest | null {
    const manifests = loadWidgetManifests();
    const manifest = manifests.find(m => m.id === widgetId);
    if (!manifest) {
        console.error(`[WidgetManifestLoader] Manifest not found: ${widgetId}`);
        return null;
    }
    return manifest;
}

/**
 * Validate Widget Manifest
 */
export function validateWidgetManifest(manifest: WidgetManifest): boolean {
    // Required fields
    if (!manifest.id || !manifest.name || !manifest.version) {
        console.error('[WidgetManifestLoader] Missing required fields');
        return false;
    }
    
    // requiresNode validation
    if (manifest.requiresNode && (!manifest.compatibleNodes || manifest.compatibleNodes.length === 0)) {
        console.error('[WidgetManifestLoader] requiresNode=true but no compatibleNodes defined');
        return false;
    }
    
    // features validation
    if (manifest.features) {
        for (const feature of manifest.features) {
            if (!feature.id || !feature.name || !feature.propPath) {
                console.error(`[WidgetManifestLoader] Invalid feature: ${feature.id}`);
                return false;
            }
        }
    }
    
    return true;
}
```

---

## 🧪 Tests

### Test 1: CounterNode in Manifest
```typescript
it('should load CounterNode from manifest', () => {
    const manifest = loadNodeManifest();
    const counterNode = manifest.nodes.find(n => n.id === 'counter-node');
    
    expect(counterNode).toBeDefined();
    expect(counterNode.name).toBe('Counter Node');
    expect(counterNode.inputs).toHaveLength(4);
    expect(counterNode.outputs).toHaveLength(2);
});
```

### Test 2: ClickCounterWidget in Registry
```typescript
it('should load ClickCounterWidget from registry', () => {
    const Widget = loadWidget('click-counter-widget');
    
    expect(Widget).toBeDefined();
    expect(Widget).toBe(ClickCounterWidget);
});
```

### Test 3: Manifest Validation
```typescript
it('should validate widget manifest', () => {
    const validManifest = {
        id: 'test-widget',
        name: 'Test Widget',
        version: '1.0.0',
        requiresNode: true,
        compatibleNodes: ['counter-node']
    };
    
    expect(validateWidgetManifest(validManifest)).toBe(true);
});

it('should reject invalid manifest', () => {
    const invalidManifest = {
        id: 'test-widget',
        requiresNode: true,
        compatibleNodes: [] // Empty!
    };
    
    expect(validateWidgetManifest(invalidManifest)).toBe(false);
});
```

### Test 4: End-to-End
```typescript
it('should work end-to-end', () => {
    // 1. Load Widget from Registry
    const Widget = loadWidget('click-counter-widget');
    expect(Widget).toBeDefined();
    
    // 2. Load Manifest
    const manifest = getWidgetManifest('click-counter-widget');
    expect(manifest).toBeDefined();
    
    // 3. Validate Manifest
    expect(validateWidgetManifest(manifest)).toBe(true);
    
    // 4. Check requiresNode
    expect(manifest.requiresNode).toBe(true);
    expect(manifest.compatibleNodes).toContain('counter-node');
    
    // 5. Initialize Node
    const node = new CounterNode('test-counter', 0);
    expect(node).toBeDefined();
    
    // 6. Render Widget
    const { getByText } = render(
        <Widget config={{ nodeId: 'test-counter' }} />
    );
    
    // 7. Test Increment
    const incrementBtn = getByText('+');
    fireEvent.click(incrementBtn);
    
    // 8. Verify Count
    await waitFor(() => {
        expect(getByText('1')).toBeInTheDocument();
    });
});
```

---

## 🎨 UI Test Button (SystemTestPanel)

```typescript
// In SystemTestPanel.tsx
const testClickCounterIntegration = () => {
    console.log('[TEST] Click Counter Integration');
    
    // Step 1: Load Widget from Registry
    const Widget = loadWidget('click-counter-widget');
    console.log('Step 1: Widget loaded', Widget);
    
    // Step 2: Load Manifest
    const manifest = getWidgetManifest('click-counter-widget');
    console.log('Step 2: Manifest loaded', manifest);
    
    // Step 3: Validate Manifest
    const isValid = validateWidgetManifest(manifest);
    console.log('Step 3: Manifest valid', isValid);
    
    // Step 4: Initialize Node
    const node = new CounterNode('demo-integration', 0);
    console.log('Step 4: Node initialized', node);
    
    // Step 5: Render Widget
    const testContainer = document.createElement('div');
    testContainer.id = 'click-counter-integration-test';
    document.body.appendChild(testContainer);
    
    const root = ReactDOM.createRoot(testContainer);
    root.render(
        <Widget 
            config={{ 
                nodeId: 'demo-integration',
                label: 'Integration Test',
                showDecrement: true,
                showReset: true
            }} 
        />
    );
    
    console.log('[TEST] Widget rendered. Test manually:');
    console.log('1. Click + button → count should increase');
    console.log('2. Click - button → count should decrease');
    console.log('3. Click 🔄 button → count should reset to 0');
};

// Button
<button onClick={testClickCounterIntegration}>
    Test Click Counter Integration
</button>
```

---

## 📚 Dokumentation

### docs/examples/CLICK_COUNTER_EXAMPLE.md:

```markdown
# Click Counter Example

**Version:** 1.0.0  
**Components:** CounterNode + ClickCounterWidget  
**Category:** Complete Example

## Beschreibung

Das Click Counter Beispiel demonstriert die vollständige Integration von Node + Widget + Inspector. Template Admins lernen:
- Wie man Widgets platziert
- Wie man Widgets mit Nodes verbindet
- Wie man Features aktiviert
- Wie man Event Bindings konfiguriert

## Components

### 1. CounterNode
- **ID:** `counter-node`
- **Category:** State Management
- **Actions:** increment, decrement, reset, get-value
- **State:** count (number)

### 2. ClickCounterWidget
- **ID:** `click-counter-widget`
- **Category:** Input
- **Props:** nodeId, label, showDecrement, showReset
- **Features:** Enable Decrement Button, Enable Reset Button

## Template Admin Workflow

### Schritt 1: Widget platzieren
1. Windows Editor öffnen
2. Widget Library → "Input" Category
3. "Click Counter Widget" auswählen
4. Auf Page ziehen

### Schritt 2: Node verbinden
1. Widget selektieren
2. Inspector → Node Configuration Section
3. ⚠️ Warning: "No Node connected"
4. Dropdown öffnen → "Counter Node" auswählen
5. ✅ InfoBox: "Connected to: counter-node"

### Schritt 3: Features aktivieren
1. Inspector → Widget Features Section
2. ✅ "Enable Decrement Button" aktivieren
3. ✅ "Enable Reset Button" aktivieren
4. Live-Preview: - und 🔄 Buttons erscheinen

### Schritt 4: Event Bindings (optional)
1. Inspector → Event Bindings Section
2. onClick Action → "Increment" auswählen
3. Widget Click → Counter erhöht sich

### Schritt 5: Testen
1. Live-Preview öffnen
2. + Button klicken → Count: 1
3. - Button klicken → Count: 0
4. 🔄 Button klicken → Count: 0

## SuperAdmin: Asset Creation

### Schritt 1: CounterNode erstellen
```typescript
// src/core/library/CounterNode.ts
export class CounterNode extends Node {
    private count: number = 0;
    // ...implementation
}
```

### Schritt 2: Node Manifest
```json
{
    "id": "counter-node",
    "name": "Counter Node",
    "inputs": ["increment", "decrement", "reset", "get-value"],
    "outputs": ["value", "error"]
}
```

### Schritt 3: ClickCounterWidget erstellen
```typescript
// src/core/widgets/ClickCounterWidget.tsx
export const ClickCounterWidget: React.FC = ({ config }) => {
    // ...implementation
}
```

### Schritt 4: Widget Manifest
```json
{
    "id": "click-counter-widget",
    "requiresNode": true,
    "compatibleNodes": ["counter-node"],
    "features": [...]
}
```

### Schritt 5: Registry Integration
```typescript
// widget-registry.ts
export const widgetRegistry = {
    'click-counter-widget': ClickCounterWidget
};
```

## Debugging

### Problem: Widget nicht in Library
**Lösung:**
- Check widget-registry.ts Entry
- Check widget-manifest-loader.ts Import
- Restart Dev Server

### Problem: Node verbinden funktioniert nicht
**Lösung:**
- Check node-manifest.json Entry
- Check CounterNode Import
- Check EventBus Integration

### Problem: Feature Toggles wirken nicht
**Lösung:**
- Check manifest features array
- Check propPath: `config.showDecrement`
- Check Widget conditional render

## Best Practices

✅ **DO:**
- Jedes Asset dokumentieren (Node + Widget)
- Manifests validieren (validateWidgetManifest)
- End-to-End Tests schreiben

❌ **DON'T:**
- Keine Assets ohne Manifest
- Keine Registry ohne Validation
- Keine fehlenden Dokumentation

## Related

- **Task 243:** CounterNode
- **Task 244:** ClickCounterWidget
- **Guidelines:** ASSET_CREATION_GUIDE.md, WIDGET_DEVELOPMENT_GUIDELINES.md
```

---

## ✅ Definition of Done

- [ ] node-manifest.json Entry hinzugefügt
- [ ] widget-registry.ts Entry hinzugefügt
- [ ] widget-manifest-loader.ts aktualisiert
- [ ] validateWidgetManifest() implementiert
- [ ] Alle 4 Unit-Tests bestehen
- [ ] End-to-End Test besteht
- [ ] SystemTestPanel Button funktioniert
- [ ] Widget in Library sichtbar
- [ ] docs/examples/CLICK_COUNTER_EXAMPLE.md erstellt
- [ ] Code Review bestanden
- [ ] Keine ESLint/TypeScript Errors

---

## 🔗 Related Tasks

- **Prerequisite:** Task 243 (CounterNode) + Task 244 (ClickCounterWidget)
- **Next:** Task 246 (Live-Preview System)

---

**Geschätzte Zeit:** 2-3 Stunden  
**Tatsächliche Zeit:** TBD
