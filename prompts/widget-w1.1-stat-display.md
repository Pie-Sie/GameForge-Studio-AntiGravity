# PROMPT: W1.1 - StatDisplayWidget + CalculateStatNode

## 🎯 Aufgabe
Implementiere **StatDisplayWidget** + **CalculateStatNode** - MINIMAL Value Display Widget.

**WICHTIG:** StatDisplayWidget ist ein MINIMALES Widget!
- ✅ NUR: Wert-Anzeige ("450", "85", "62") mit Node-Connection
- ❌ NICHT: Komplexe UI mit Labels, Icons, Modifiers
- ✅ Pattern: Label Widget (links) + StatDisplay Widget (rechts) separat platziert

---

## 📋 Kontext

**Phase:** 1 (Basis-Komponenten)  
**Zweck:** Einzelnen Stat-Wert anzeigen (HP, Attack, etc.) mit Node-basierter Berechnung  
**Lernen:** Stat Calculation Pattern, EventBus Communication

**Dokumente:**
- Task-Details: `Tasks/W1.1-stat-display-widget.md`
- Guidelines: `WIDGET_DEVELOPMENT_GUIDELINES.md`
- Roadmap: `Tasks/WIDGET_NODE_INTEGRATION_ROADMAP.md`

---

## ✅ Was zu tun ist

### **1. Node Implementation**
**Datei:** `src/core/graph/nodes/CalculateStatNode.ts`

**Features:**
- Base Value + Modifier = Final Value
- Min/Max Clamping
- EventBus Listeners:
  - `node:set-base:${nodeId}` - Update base value
  - `node:set-modifier:${nodeId}` - Update modifier
  - `node:get-value:${nodeId}` - Request current value
- EventBus Publisher:
  - `node:value:${nodeId}` - Send current value

**Code-Template:** Siehe `Tasks/W1.1-stat-display-widget.md` Section 1

---

### **2. Widget Implementation**
**Datei:** `src/core/ui/widgets/StatDisplayWidget.tsx`

**Features:**
- Zeigt Stat-Wert an (z.B. "HP: 450")
- Optional: Modifier separat anzeigen (+15)
- Optional: Color Coding (low=red, high=green)
- Warning wenn nodeId fehlt

**Props:**
```typescript
{
    widgetId?: string;
    styles?: Record<string, any>;
    nodeId?: string;
    label?: string;
    showModifier?: boolean;
    colorCode?: boolean;
    thresholdLow?: number;
    thresholdHigh?: number;
}
```

**Code-Template:** Siehe `Tasks/W1.1-stat-display-widget.md` Section 2

---

### **3. Registration**

**A) Node Manifest:**
```json
// src/core/graph/node-manifest.json
{
  "id": "calculate-stat",
  "name": "Calculate Stat",
  "category": "Game/Stats",
  "description": "Calculates stat value: Base + Modifier",
  "className": "CalculateStatNode",
  "inputs": [
    { "name": "statName", "type": "string", "description": "Stat name (HP, Attack, etc.)" },
    { "name": "baseValue", "type": "number", "description": "Base stat value" },
    { "name": "modifier", "type": "number", "default": 0 },
    { "name": "minValue", "type": "number", "default": 0 },
    { "name": "maxValue", "type": "number", "default": 9999 }
  ],
  "outputs": [
    { "name": "value", "type": "number", "description": "Calculated final value" }
  ],
  "compatibleWidgets": ["stat-display"]
}
```

**B) Widget Manifest (DB: WIDGETS):**
```typescript
await dataService.create('WIDGETS', {
    id: 'stat-display',
    name: 'Stat Display',
    category: 'Funktionen (Visuale Komponenten)',
    description: 'Displays a single stat value (HP, Attack, Speed, etc.)',
    requiredNodes: ['calculate-stat'],
    configSchema: {
        type: 'object',
        properties: {
            label: { type: 'string', default: 'Stat' },
            showModifier: { type: 'boolean', default: false },
            colorCode: { type: 'boolean', default: false }
        }
    }
});
```

**C) Component Registry:**
```typescript
// src/core/ui/UIEditorPanel.tsx
import StatDisplayWidget from './widgets/StatDisplayWidget';

const componentRegistry: ComponentRegistry = {
    'stat-display': StatDisplayWidget,
    // ... existing
};
```

---

### **4. Testing**

**Unit Tests:**
```typescript
// src/core/graph/nodes/__tests__/CalculateStatNode.test.ts
describe('CalculateStatNode', () => {
    it('should calculate base + modifier', () => {
        const node = new CalculateStatNode('test-1', {
            statName: 'HP',
            baseValue: 100,
            modifier: 50
        });
        expect(node.execute({}).value).toBe(150);
        node.cleanup();
    });

    it('should clamp to min/max', () => {
        const node = new CalculateStatNode('test-2', {
            statName: 'Attack',
            baseValue: 5,
            modifier: -10,
            minValue: 1
        });
        expect(node.execute({}).value).toBe(1);
        node.cleanup();
    });
});
```

**Integration Test:**
```typescript
// src/core/ui/widgets/__tests__/StatDisplayWidget.test.tsx
describe('StatDisplayWidget', () => {
    it('should display value from node', async () => {
        const node = new CalculateStatNode('test-node', {
            statName: 'HP',
            baseValue: 100,
            modifier: 25
        });
        
        const { getByText } = render(
            <StatDisplayWidget nodeId="test-node" label="Health" />
        );
        
        await waitFor(() => {
            expect(getByText('125')).toBeInTheDocument();
        });
        
        node.cleanup();
    });
});
```

---

## ✅ Definition of Done

- [ ] `CalculateStatNode.ts` erstellt & implementiert
- [ ] `StatDisplayWidget.tsx` erstellt & implementiert
- [ ] Node in `node-manifest.json` registriert
- [ ] Widget in DB (WIDGETS) registriert
- [ ] Widget in `componentRegistry` registriert
- [ ] Tests geschrieben & bestanden
- [ ] Widget im Windows Editor platzierbar
- [ ] Widget zeigt Werte korrekt an
- [ ] Optional Features (colorCode, showModifier) funktionieren

---

## 📚 Nach Completion

### **1. Dokumentation aktualisieren:**
```markdown
// WIDGET_DEVELOPMENT_GUIDELINES.md

## Stat Calculation Pattern

**Use Case:** Anzeige von berechneten Stats (Game: HP, Attack | Self-Org: Progress, Performance)

**Node:** CalculateStatNode
- Base Value + Modifier = Final Value
- Min/Max Clamping
- Events: set-base, set-modifier, get-value

**Widget:** StatDisplayWidget
- Props: label, showModifier, colorCode
- Optional: Color Coding (low=red, high=green)

**Example:**
```typescript
<StatDisplayWidget 
    nodeId="hp-node" 
    label="Health Points"
    showModifier={true}
    colorCode={true}
    thresholdLow={30}
    thresholdHigh={70}
/>
```
```

### **2. Learnings dokumentieren:**
- Stat Calculation Pattern etabliert
- Visual Feedback (Color Coding)
- Use Case Variabilität (Game vs Self-Org)

### **3. Nächste Task vorbereiten:**
- Erstelle `Tasks/W1.2-progress-bar-widget.md`
- Erstelle `prompts/widget-w1.2-progress-bar.md`

---

## 🔗 Related

- Task: `Tasks/W1.1-stat-display-widget.md`
- Guidelines: `WIDGET_DEVELOPMENT_GUIDELINES.md`
- Roadmap: `Tasks/WIDGET_NODE_INTEGRATION_ROADMAP.md`
- Next: `Tasks/W1.2-progress-bar-widget.md`

---

## 🚀 Start Command

```bash
# Nach Completion:
git add .
git commit -m "feat(widgets): W1.1 StatDisplayWidget + CalculateStatNode"

# Update Guidelines:
# - Dokumentiere Stat Calculation Pattern
# - Füge Code Examples hinzu
# - Update Checklist in Guidelines

# Create next task:
# Tasks/W1.2-progress-bar-widget.md
# prompts/widget-w1.2-progress-bar.md
```
