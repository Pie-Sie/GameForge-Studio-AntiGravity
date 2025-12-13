# Widget Development Guidelines - Node Output Categories

## Node Output Category System

### Zweck
Widgets wie ProgressBar benötigen spezifische Node-Output-Strukturen. Das Kategorien-System ermöglicht präzises Filtering im NodeSelector basierend auf Widget-Requirements.

---

## Kategorie-Definitionen

### 1. **Single Value Output** 
**Beschreibung:** Node hat genau 1 Output Port mit einem primitiven Wert (number, string, boolean)

**Typische Node-Beispiele:**
- `GetCurrentHealthNode` → Output: `currentHealth: number`
- `GetMaxHealthNode` → Output: `maxHealth: number`
- `GetPlayerNameNode` → Output: `playerName: string`
- `IsAliveNode` → Output: `isAlive: boolean`

**Verwendung:**
- ProgressBar `Separate Mode` → 2x Single Value Nodes (currentValue + maxValue)
- Text Widget → 1x Single Value Node (displayText)
- Conditional Display → 1x Single Value Boolean Node

**Database Schema:**
```json
{
  "type": "GetCurrentHealthNode",
  "category": "Stats",
  "outputCategory": "single-value",
  "outputPorts": [
    { "id": "currentHealth", "type": "number" }
  ]
}
```

---

### 2. **Double Value Output**
**Beschreibung:** Node hat genau 2 Output Ports (typisch: current + max, min + max, start + end)

**Typische Node-Beispiele:**
- `CalculateStatNode` → Outputs: `currentValue: number`, `maxValue: number`
- `GetHealthRangeNode` → Outputs: `minHealth: number`, `maxHealth: number`
- `GetTimeRangeNode` → Outputs: `startTime: number`, `endTime: number`

**Verwendung:**
- ProgressBar `Combined Mode` → 1x Double Value Node (beides in einem)
- Range Slider Widget → 1x Double Value Node

**Database Schema:**
```json
{
  "type": "CalculateStatNode",
  "category": "Stats",
  "outputCategory": "double-value",
  "outputPorts": [
    { "id": "currentValue", "type": "number" },
    { "id": "maxValue", "type": "number" }
  ]
}
```

---

### 3. **Multi Value Output**
**Beschreibung:** Node hat 3+ Output Ports (komplexe Datenstrukturen)

**Typische Node-Beispiele:**
- `GetPlayerStatsNode` → Outputs: `health: number`, `mana: number`, `stamina: number`, `level: number`
- `GetInventoryItemNode` → Outputs: `itemName: string`, `quantity: number`, `rarity: string`
- `CalculateDamageNode` → Outputs: `baseDamage: number`, `critChance: number`, `finalDamage: number`

**Verwendung:**
- Dashboard Widgets mit mehreren Anzeigen
- Complex Data Display Widgets
- Multi-Bar Widgets (Health + Mana + Stamina)

**Database Schema:**
```json
{
  "type": "GetPlayerStatsNode",
  "category": "Stats",
  "outputCategory": "multi-value",
  "outputPorts": [
    { "id": "health", "type": "number" },
    { "id": "mana", "type": "number" },
    { "id": "stamina", "type": "number" },
    { "id": "level", "type": "number" }
  ]
}
```

---

### 4. **No Output (Action Only)**
**Beschreibung:** Node hat keine Outputs, führt nur Actions aus (Side Effects)

**Typische Node-Beispiele:**
- `LogoutNode` → Führt Logout aus, kein Return
- `SaveGameNode` → Speichert Spiel, kein Return
- `PlaySoundNode` → Spielt Sound ab, kein Return

**Verwendung:**
- Button Widgets → Trigger Action Nodes
- Event Nodes ohne Rückgabewert

**Database Schema:**
```json
{
  "type": "LogoutNode",
  "category": "Actions",
  "outputCategory": "no-output",
  "outputPorts": []
}
```

---

### 5. **Event Emitter**
**Beschreibung:** Node emittiert Events über EventBus, keine direkten Outputs

**Typische Node-Beispiele:**
- `OnCollisionEventNode` → Emittiert `collision:detected`
- `OnTimerCompleteNode` → Emittiert `timer:complete`
- `OnLevelUpNode` → Emittiert `player:levelup`

**Verwendung:**
- Trigger-Nodes für andere Graph-Flows
- Event-basierte Architektur

**Database Schema:**
```json
{
  "type": "OnCollisionEventNode",
  "category": "Events",
  "outputCategory": "event-emitter",
  "outputPorts": [],
  "emitsEvents": ["collision:detected"]
}
```

---

## NodeSelector Filter-Implementierung

### ProgressBar Widget Example

```typescript
// In WidgetInspector.tsx - NodeSelector Rendering Logic

if (key === 'combinedNodeId') {
    // COMBINED MODE: Benötigt Double Value Node
    filterNodeTypes = {
        outputCategory: 'double-value',
        requiredOutputs: ['currentValue', 'maxValue']
    };
} else if (key === 'currentValueNodeId' || key === 'maxValueNodeId') {
    // SEPARATE MODE: Benötigt Single Value Nodes
    filterNodeTypes = {
        outputCategory: 'single-value',
        requiredOutputs: ['number'] // Type statt specific port name
    };
}
```

### NodeService Filter Method

```typescript
// In NodeService.ts

public filterByOutputCategory(
    nodeTypes: NodeManifest[], 
    category: 'single-value' | 'double-value' | 'multi-value' | 'no-output' | 'event-emitter'
): NodeManifest[] {
    return nodeTypes.filter(node => node.outputCategory === category);
}

public filterByRequiredOutputs(
    nodeTypes: NodeManifest[], 
    requiredOutputs: string[]
): NodeManifest[] {
    return nodeTypes.filter(node => {
        const nodeOutputs = node.outputPorts?.map(p => p.id) || [];
        return requiredOutputs.every(required => nodeOutputs.includes(required));
    });
}
```

---

## Migration Guide für bestehende Nodes

### Schritt 1: Database Schema Update
Füge `outputCategory` Attribut zur `nodes` Collection hinzu:

```typescript
// In scripts/schema.ts
{
    key: 'outputCategory', 
    type: 'string', 
    size: 50, 
    required: true
}
```

### Schritt 2: Seed Data Update
Aktualisiere `db-seed.json` für alle Nodes:

```json
{
  "type": "GetCurrentHealthNode",
  "name": "Get Current Health",
  "category": "Stats",
  "outputCategory": "single-value",
  "outputPorts": [
    { "id": "currentHealth", "type": "number" }
  ]
}
```

### Schritt 3: NodeManifest Interface Update
```typescript
// In NodeService.ts
export interface NodeManifest {
    type: string;
    name: string;
    category: string;
    description: string;
    outputCategory: 'single-value' | 'double-value' | 'multi-value' | 'no-output' | 'event-emitter';
    outputPorts?: Array<{ id: string; type: string }>;
}
```

---

## Best Practices

### ✅ DO:
- Kategorisiere Nodes nach Output-Struktur, nicht nach Funktionalität
- Single Value für atomare Werte (1 Port)
- Double Value für zusammengehörige Wert-Paare (current/max, min/max)
- Multi Value nur wenn wirklich >2 zusammengehörige Outputs
- No Output für reine Action-Nodes

### ❌ DON'T:
- Mische nicht verschiedene Output-Kategorien in einem Node
- Verwende Single Value nicht für strukturierte Daten (→ Multi Value)
- Erstelle keine Double Value Nodes für unabhängige Werte (→ 2x Single Value)

---

## Testing

### Test Case: ProgressBar Combined Mode
```typescript
// Node: CalculateStatNode (outputCategory: 'double-value')
const testNode = {
    type: 'CalculateStatNode',
    outputCategory: 'double-value',
    outputPorts: [
        { id: 'currentValue', type: 'number' },
        { id: 'maxValue', type: 'number' }
    ]
};

// Expected: NodeSelector zeigt nur Double Value Nodes
```

### Test Case: ProgressBar Separate Mode
```typescript
// Nodes: GetCurrentHealthNode + GetMaxHealthNode (outputCategory: 'single-value')
const currentNode = {
    type: 'GetCurrentHealthNode',
    outputCategory: 'single-value',
    outputPorts: [{ id: 'currentHealth', type: 'number' }]
};

// Expected: NodeSelector zeigt nur Single Value Nodes
```

---

## Zukunftserweiterungen

### Phase 2: Type-Based Filtering
```typescript
// Filter nicht nur nach Anzahl, sondern auch nach Datentyp
filterNodeTypes = {
    outputCategory: 'single-value',
    outputType: 'number' // nur number-Outputs
};
```

### Phase 3: Semantic Filtering
```typescript
// Filter nach semantischer Bedeutung
filterNodeTypes = {
    outputCategory: 'double-value',
    semanticType: 'stat-range' // nur Stat-bezogene Double Values
};
```

---

**Letzte Aktualisierung:** 2025-11-12  
**Verantwortlich:** Node-Widget Integration System  
**Status:** ✅ Definiert, 🚧 Implementierung ausstehend
