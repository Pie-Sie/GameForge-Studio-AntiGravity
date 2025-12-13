# Node Import Guidelines

**Version:** 1.0.0  
**Date:** 2025-11-18  
**For:** External Developers (Asset Creators)

---

## Table of Contents

1. [Introduction](#introduction)
2. [Node Architecture Patterns](#node-architecture-patterns)
3. [File Structure](#file-structure)
4. [Implementation Checklist](#implementation-checklist)
5. [Port Definitions](#port-definitions)
6. [Node Execution Lifecycle](#node-execution-lifecycle)
7. [EventBus Integration](#eventbus-integration)
8. [Self-Manifest Pattern](#self-manifest-pattern)
9. [Testing Requirements](#testing-requirements)
10. [Submission Checklist](#submission-checklist)
11. [Examples & Templates](#examples--templates)
12. [FAQ](#faq)
13. [Support & Resources](#support--resources)

---

## Introduction

### What is a Node?

A **Node** is an atomic logic unit in GameForge Studio's graph-based system. Nodes perform computations, manage state, trigger actions, or handle data transformations. They are the building blocks of **Functions** (internal node graphs) and are connected via **Ports** (inputs/outputs).

### Node Categories

| Category | Purpose | Examples | Complexity |
|----------|---------|----------|------------|
| **Math** | Mathematical operations | AddNode, MultiplyNode, ClampNode | Simple |
| **Data** | Data retrieval/storage | CounterNode, GetComponentValueNode | Simple-Medium |
| **Logic** | Conditional logic | IfElseNode, CompareNode | Medium |
| **Action** | State modifications | CreateEntityNode, ModifyHealthNode | Medium-Complex |
| **Event** | Event listeners | OnKeyPressNode, OnCollisionNode | Medium-Complex |
| **Game Logic** | Game-specific logic | CalculateStatNode, QuestCompletionNode | Complex |

---

## Node Architecture Patterns

### Pattern 1: Simple Math Node (50-100 lines)

**Characteristics:**
- No internal state
- Synchronous execution
- Pure computation (inputs → output)
- No EventBus integration (unless configured)

**Use Cases:**
- Mathematical operations (Add, Multiply, Clamp)
- Data transformations (Parse, Format)
- Simple validations (IsEmpty, IsValid)

**Reference:** `AddNode.ts` (50 lines)

**Example Structure:**
```typescript
export class AddNode extends NodeBase {
    constructor(x = 0, y = 0) {
        super(x, y);
        this.addInput({ id: 'a_in', name: 'A', dataType: 'number' });
        this.addInput({ id: 'b_in', name: 'B', dataType: 'number' });
        this.addOutput({ id: 'result_out', name: 'Result', dataType: 'number' });
    }
    
    execute(input: { a: number, b: number }): { result: number } {
        return { result: input.a + input.b };
    }
}
```

---

### Pattern 2: Stateful Data Node (100-200 lines)

**Characteristics:**
- Internal state management
- EventBus integration (pub/sub)
- Multiple execution paths
- Error handling

**Use Cases:**
- Counters (increment/decrement/reset)
- Data caching (GetEntity, GetItem)
- State queries (GetHealth, GetPosition)

**Reference:** `CounterNode.ts` (158 lines)

**Example Structure:**
```typescript
export class CounterNode extends NodeBase {
    private count: number = 0;
    public nodeId: string;
    
    constructor(x = 0, y = 0, initialValue = 0) {
        super(x, y);
        this.nodeId = this.id;
        this.count = initialValue;
        
        // Ports
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'action_in', name: 'Action', dataType: 'string' });
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });
        this.addOutput({ id: 'value_out', name: 'Value', dataType: 'number' });
        
        this.setupEventListeners();
    }
    
    private setupEventListeners(): void {
        EventBus.getInstance().subscribe(`node:increment:${this.nodeId}`, () => {
            this.execute({ action: 'increment' });
        });
        // ... more listeners
    }
    
    execute(input: { action: string }): { value: number } {
        switch (input.action) {
            case 'increment': this.count++; break;
            case 'decrement': this.count--; break;
            case 'reset': this.count = 0; break;
        }
        this.publishCurrentValue();
        return { value: this.count };
    }
    
    private publishCurrentValue(): void {
        EventBus.getInstance().publish(`node:value:${this.nodeId}`, {
            value: this.count,
            nodeId: this.nodeId
        });
    }
}
```

---

### Pattern 3: Complex Game Logic Node (200-300+ lines)

**Characteristics:**
- Multi-step calculations
- Multiple EventBus events
- Advanced error handling
- Configurable behavior
- Widget integration (pub/sub for UI updates)

**Use Cases:**
- Stat calculations (CalculateStatNode)
- Quest logic (QuestCompletionNode)
- Combat systems (CalculateDamageNode)
- Inventory operations (EquipItemNode)

**Reference:** `CalculateStatNode.ts` (261 lines)

**Example Structure:**
```typescript
export class CalculateStatNode extends NodeBase {
    public nodeId: string;
    private baseValue = 75;
    private maxValue = 100;
    private modifier = 0;
    private statName = 'Health';
    private autoCalculate = true;
    
    constructor(x = 0, y = 0) {
        super(x, y);
        this.nodeId = this.id;
        
        // Input Ports
        this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
        this.addInput({ id: 'base_value', name: 'Base Value', dataType: 'number' });
        this.addInput({ id: 'max_value', name: 'Max Value', dataType: 'number' });
        this.addInput({ id: 'modifier', name: 'Modifier', dataType: 'number' });
        
        // Output Ports
        this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });
        this.addOutput({ id: 'current_value', name: 'Current Value', dataType: 'number' });
        this.addOutput({ id: 'max_value_out', name: 'Max Value', dataType: 'number' });
        this.addOutput({ id: 'percentage', name: 'Percentage', dataType: 'number' });
        this.addOutput({ id: 'display_text', name: 'Display Text', dataType: 'string' });
        
        this.setupEventListeners();
    }
    
    private setupEventListeners(): void {
        const eventBus = EventBus.getInstance();
        
        // Calculate trigger
        eventBus.subscribe(`node:calculate:${this.nodeId}`, () => {
            this.execute({ action: 'calculate' });
        });
        
        // Dynamic value updates
        eventBus.subscribe(`node:update-base:${this.nodeId}`, (data) => {
            this.baseValue = data.value;
            if (this.autoCalculate) this.execute({ action: 'calculate' });
        });
        
        // Configuration updates
        eventBus.subscribe(`node:configure:${this.nodeId}`, (data) => {
            if (data.statName !== undefined) this.statName = data.statName;
            if (data.autoCalculate !== undefined) this.autoCalculate = data.autoCalculate;
        });
    }
    
    execute(input: { action: string }) {
        try {
            // Multi-step calculation
            let currentValue = this.baseValue + this.modifier;
            const percentage = (currentValue / this.maxValue) * 100;
            const displayText = this.formatDisplayText(currentValue, this.maxValue, percentage);
            
            // Publish multiple results
            this.publishResults(currentValue, this.maxValue, percentage, displayText);
            
            // Consolidated state for widgets (CRITICAL for Combined Mode)
            EventBus.getInstance().publish(`node:state:${this.nodeId}`, {
                currentValue,
                maxValue: this.maxValue,
                percentage
            });
            
            return { currentValue, maxValue: this.maxValue, percentage, displayText };
        } catch (error) {
            this.handleError(error);
            return { currentValue: 0, maxValue: this.maxValue, percentage: 0, displayText: 'Error' };
        }
    }
    
    private publishResults(current, max, percentage, text): void {
        const eventBus = EventBus.getInstance();
        eventBus.publish(`node:output:${this.nodeId}:current_value`, { value: current });
        eventBus.publish(`node:output:${this.nodeId}:max_value_out`, { value: max });
        eventBus.publish(`node:output:${this.nodeId}:percentage`, { value: percentage });
        eventBus.publish(`node:output:${this.nodeId}:display_text`, { value: text });
        
        // Flow execution
        eventBus.publish(`node:output:${this.nodeId}:exec_out`, { nodeId: this.nodeId });
    }
    
    private formatDisplayText(current, max, percentage): string {
        return `${current}/${max} (${percentage}%)`;
    }
    
    private handleError(error): void {
        console.error(`[CalculateStatNode:${this.nodeId}] Error:`, error);
        EventBus.getInstance().publish(`stat:error:${this.nodeId}`, {
            nodeId: this.nodeId,
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
}
```

---

## File Structure

### Minimal Structure (Simple Nodes)

```
AddNode.ts          # Node class + manifest (50-100 lines)
```

**Example:**
```typescript
// AddNode.ts
import { NodeBase } from '../NodeBase';
import { NodeManifest } from '../../types/SelfManifest';
import { NodeRegistry } from '../../services/NodeRegistry';

export class AddNode extends NodeBase {
    constructor(x = 0, y = 0) {
        super(x, y);
        this.addInput({ id: 'a_in', name: 'A', dataType: 'number' });
        this.addInput({ id: 'b_in', name: 'B', dataType: 'number' });
        this.addOutput({ id: 'result_out', name: 'Result', dataType: 'number' });
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'AddNode',
    name: 'Add',
    category: 'Math',
    description: 'Adds two numbers.',
    ports: {
        inputs: [
            { id: 'a_in', name: 'A', dataType: 'number' },
            { id: 'b_in', name: 'B', dataType: 'number' }
        ],
        outputs: [
            { id: 'result_out', name: 'Result', dataType: 'number' }
        ]
    },
    version: '1.0.0',
    author: 'Your Name'
};

NodeRegistry.register(NODE_MANIFEST, AddNode);
```

---

### Recommended Structure (Complex Nodes)

```
CalculateStatNode.ts          # Node class (200+ lines)
CalculateStatNode.manifest.ts # Manifest file (optional, for complex schemas)
CalculateStatNode.test.ts     # Unit tests
README.md                      # Documentation
```

**Benefits:**
- Separation of concerns (logic vs. metadata)
- Easier testing (manifest can be mocked)
- Better documentation (README for complex behavior)

---

### External Package Structure (Asset Submission)

```
my-node-package/
├── src/
│   ├── nodes/
│   │   ├── CalculateDamageNode.ts
│   │   ├── QuestCompletionNode.ts
│   │   └── index.ts              # Barrel export
│   ├── types/
│   │   └── NodeTypes.ts          # Shared TypeScript types
│   └── tests/
│       ├── CalculateDamageNode.test.ts
│       └── QuestCompletionNode.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

**package.json requirements:**
```json
{
  "name": "@gameforge/my-node-package",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "peerDependencies": {
    "@gameforge/core": "^1.0.0"
  }
}
```

---

## Implementation Checklist

### Step 1: Define Node Interface & Ports

**TypeScript Interface:**
```typescript
interface CalculateDamageInput {
    baseDamage: number;
    critChance: number;
    critMultiplier: number;
}

interface CalculateDamageOutput {
    finalDamage: number;
    isCrit: boolean;
}
```

**Port Definitions (in constructor):**
```typescript
constructor(x = 0, y = 0) {
    super(x, y);
    
    // Flow inputs (execution triggers)
    this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
    
    // Data inputs
    this.addInput({ id: 'base_damage', name: 'Base Damage', dataType: 'number' });
    this.addInput({ id: 'crit_chance', name: 'Crit Chance', dataType: 'number' });
    this.addInput({ id: 'crit_multiplier', name: 'Crit Multiplier', dataType: 'number' });
    
    // Flow outputs
    this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });
    this.addOutput({ id: 'crit_out', name: 'On Crit', dataType: 'flow' });
    
    // Data outputs
    this.addOutput({ id: 'final_damage', name: 'Final Damage', dataType: 'number' });
    this.addOutput({ id: 'is_crit', name: 'Is Crit', dataType: 'boolean' });
}
```

---

### Step 2: Implement Node Logic

**Execution Method (required):**
```typescript
execute(input: CalculateDamageInput): CalculateDamageOutput {
    try {
        // Random crit check
        const isCrit = Math.random() < input.critChance;
        
        // Calculate damage
        let finalDamage = input.baseDamage;
        if (isCrit) {
            finalDamage *= input.critMultiplier;
        }
        
        // Publish results to EventBus (for widgets/other nodes)
        this.publishResults(finalDamage, isCrit);
        
        // Log (optional)
        console.log(`[CalculateDamageNode] Damage: ${finalDamage}, Crit: ${isCrit}`);
        
        return { finalDamage, isCrit };
        
    } catch (error) {
        console.error(`[CalculateDamageNode] Error:`, error);
        return { finalDamage: 0, isCrit: false };
    }
}
```

**EventBus Publishing (for widget integration):**
```typescript
private publishResults(damage: number, isCrit: boolean): void {
    const eventBus = EventBus.getInstance();
    
    // Output-specific events
    eventBus.publish(`node:output:${this.nodeId}:final_damage`, { value: damage });
    eventBus.publish(`node:output:${this.nodeId}:is_crit`, { value: isCrit });
    
    // Consolidated event (for Combined Mode widgets)
    eventBus.publish(`node:value:${this.nodeId}`, {
        finalDamage: damage,
        isCrit: isCrit,
        nodeId: this.nodeId
    });
    
    // Flow execution (trigger next nodes)
    const flowEvent = isCrit ? 'crit_out' : 'exec_out';
    eventBus.publish(`node:output:${this.nodeId}:${flowEvent}`, {
        nodeId: this.nodeId,
        timestamp: Date.now()
    });
}
```

---

### Step 3: Create Node Manifest

**Manifest Schema:**
```typescript
export const NODE_MANIFEST: NodeManifest = {
    type: 'CalculateDamageNode',          // MUST match class name
    name: 'Calculate Damage',              // Display name in Node Library
    category: 'Game Logic',                // Category for filtering
    description: 'Calculates damage with crit chance and multiplier.',
    ports: {
        inputs: [
            { id: 'exec_in', name: 'Execute', dataType: 'flow' },
            { id: 'base_damage', name: 'Base Damage', dataType: 'number' },
            { id: 'crit_chance', name: 'Crit Chance', dataType: 'number' },
            { id: 'crit_multiplier', name: 'Crit Multiplier', dataType: 'number' }
        ],
        outputs: [
            { id: 'exec_out', name: 'Then', dataType: 'flow' },
            { id: 'crit_out', name: 'On Crit', dataType: 'flow' },
            { id: 'final_damage', name: 'Final Damage', dataType: 'number' },
            { id: 'is_crit', name: 'Is Crit', dataType: 'boolean' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-register node
NodeRegistry.register(NODE_MANIFEST, CalculateDamageNode);
```

**CRITICAL:** Auto-registration ensures the node appears in the Node Library without manual configuration.

---

## Port Definitions

### Port Types

| Port Type | Purpose | Data Types | Examples |
|-----------|---------|------------|----------|
| **Flow** | Execution control | `flow` | exec_in, then_out, on_success, on_error |
| **Data Input** | Input values | `number`, `string`, `boolean`, `object`, `array` | base_value, stat_name, entity_id |
| **Data Output** | Computed results | `number`, `string`, `boolean`, `object`, `array` | result, percentage, display_text |

### Port Naming Conventions

**Inputs:**
- Append `_in` suffix (e.g., `value_in`, `entity_in`)
- Use descriptive names (e.g., `base_damage` not `val1`)
- Group related inputs (e.g., `min_value`, `max_value`)

**Outputs:**
- Append `_out` suffix (e.g., `value_out`, `result_out`)
- Flow outputs: `exec_out`, `then_out`, `on_success`, `on_error`, `on_complete`
- Data outputs: Match computation purpose (e.g., `percentage`, `display_text`, `is_valid`)

**Port ID Requirements:**
- Lowercase with underscores (e.g., `base_value`, `crit_chance`)
- Must be unique within node
- Must match manifest port definitions

---

### Data Types

| Type | Description | Example Values |
|------|-------------|----------------|
| `flow` | Execution trigger | (no value, trigger only) |
| `number` | Integer/float | 42, 3.14, -10 |
| `string` | Text | "Health", "fire_spell" |
| `boolean` | True/false | true, false |
| `object` | Complex data | `{ x: 10, y: 20 }` |
| `array` | List | `[1, 2, 3]` |
| `entity` | Entity reference | Entity ID string |

---

## Node Execution Lifecycle

### 1. Construction Phase

```typescript
constructor(x = 0, y = 0) {
    super(x, y);
    this.nodeId = this.id; // CRITICAL: Assign nodeId for EventBus targeting
    
    // Define ports
    this.addInput({ id: 'exec_in', name: 'Execute', dataType: 'flow' });
    this.addOutput({ id: 'exec_out', name: 'Then', dataType: 'flow' });
    
    // Setup EventBus listeners (if needed)
    this.setupEventListeners();
}
```

**CRITICAL:** Always assign `this.nodeId = this.id` for EventBus integration.

---

### 2. EventBus Setup (Optional but Recommended)

```typescript
private setupEventListeners(): void {
    const eventBus = EventBus.getInstance();
    
    // Action triggers
    eventBus.subscribe(`node:calculate:${this.nodeId}`, () => {
        this.execute({ action: 'calculate' });
    });
    
    // Dynamic updates
    eventBus.subscribe(`node:update-value:${this.nodeId}`, (data: { value: number }) => {
        this.internalState = data.value;
        this.execute({ action: 'recalculate' });
    });
}
```

**Event Naming Convention:**
- `node:<action>:<nodeId>` (e.g., `node:increment:node-123`)
- `node:update-<param>:<nodeId>` (e.g., `node:update-base:node-123`)
- `node:configure:<nodeId>` (for configuration changes)

---

### 3. Execution Phase

```typescript
execute(input: NodeInput): NodeOutput {
    try {
        // 1. Validate inputs
        if (!this.validateInputs(input)) {
            throw new Error('Invalid inputs');
        }
        
        // 2. Perform computation
        const result = this.performCalculation(input);
        
        // 3. Publish results to EventBus
        this.publishResults(result);
        
        // 4. Return output
        return result;
        
    } catch (error) {
        // 5. Handle errors
        this.handleError(error);
        return this.getDefaultOutput();
    }
}
```

---

### 4. Cleanup Phase (Optional)

```typescript
cleanup(): void {
    const eventBus = EventBus.getInstance();
    
    // Unsubscribe all listeners
    eventBus.unsubscribe(`node:calculate:${this.nodeId}`);
    eventBus.unsubscribe(`node:update-value:${this.nodeId}`);
    
    console.log(`[NodeName] Cleanup: ${this.nodeId}`);
}
```

**CRITICAL:** Implement cleanup for nodes with EventBus subscriptions to prevent memory leaks.

---

## EventBus Integration

### EventBus Patterns

#### Pattern 1: Action Triggers (Widget → Node)

**Widget publishes:**
```typescript
eventBus.publish(`node:increment:${nodeId}`, {});
```

**Node subscribes:**
```typescript
eventBus.subscribe(`node:increment:${this.nodeId}`, () => {
    this.execute({ action: 'increment' });
});
```

---

#### Pattern 2: Value Updates (Node → Widget)

**Node publishes:**
```typescript
eventBus.publish(`node:value:${this.nodeId}`, {
    value: this.currentValue,
    nodeId: this.nodeId
});
```

**Widget subscribes:**
```typescript
eventBus.subscribe(`node:value:${nodeId}`, (data: { value: number }) => {
    setValue(data.value);
});
```

---

#### Pattern 3: Combined State (for Combined Mode Widgets)

**Node publishes consolidated state:**
```typescript
eventBus.publish(`node:state:${this.nodeId}`, {
    currentValue: 85,
    maxValue: 100,
    percentage: 85
});
```

**Widget subscribes (Combined Mode):**
```typescript
eventBus.subscribe(`node:state:${nodeId}`, (data) => {
    setCurrentValue(data.currentValue);
    setMaxValue(data.maxValue);
    setPercentage(data.percentage);
});
```

**CRITICAL:** Combined Mode widgets expect a single event with all values. Always publish `node:state:<nodeId>` for multi-output nodes.

---

#### Pattern 4: Port-Specific Outputs (for Separate Mode Widgets)

**Node publishes per-port events:**
```typescript
eventBus.publish(`node:output:${this.nodeId}:current_value`, { value: 85 });
eventBus.publish(`node:output:${this.nodeId}:max_value_out`, { value: 100 });
eventBus.publish(`node:output:${this.nodeId}:percentage`, { value: 85 });
```

**Widget subscribes (Separate Mode):**
```typescript
eventBus.subscribe(`node:output:${currentNodeId}:current_value`, (data) => {
    setCurrentValue(data.value);
});
eventBus.subscribe(`node:output:${maxNodeId}:max_value_out`, (data) => {
    setMaxValue(data.value);
});
```

---

### EventBus Error Handling

```typescript
private handleError(error: Error): void {
    console.error(`[NodeName:${this.nodeId}] Error:`, error);
    
    // Publish error event for widgets/other nodes
    EventBus.getInstance().publish(`node:error:${this.nodeId}`, {
        nodeId: this.nodeId,
        error: error.message,
        timestamp: Date.now()
    });
}
```

**Widgets can subscribe to errors:**
```typescript
eventBus.subscribe(`node:error:${nodeId}`, (data) => {
    console.error('Node error:', data.error);
    setError(data.error);
});
```

---

## Self-Manifest Pattern

### What is a Manifest?

A **Node Manifest** is a metadata object that describes the node's interface, ports, and behavior. It is used by:
- **Node Library** (to display available nodes)
- **Node Registry** (to map node types to classes)
- **Logic Graph Editor** (to render ports and connections)
- **Documentation Tools** (to generate API docs)

---

### Manifest Schema (TypeScript)

```typescript
interface NodeManifest {
    type: string;              // Node class name (e.g., 'CalculateDamageNode')
    name: string;              // Display name (e.g., 'Calculate Damage')
    category: string;          // Category for filtering (e.g., 'Game Logic', 'Math', 'Data')
    description: string;       // Short description (1-2 sentences)
    ports: {
        inputs: PortDefinition[];
        outputs: PortDefinition[];
    };
    version: string;           // Semantic version (e.g., '1.0.0')
    author?: string;           // Author name/organization
    tags?: string[];           // Optional search tags (e.g., ['combat', 'damage', 'crit'])
    icon?: string;             // Optional icon URL
}

interface PortDefinition {
    id: string;                // Port ID (unique within node)
    name: string;              // Display name
    dataType: 'flow' | 'number' | 'string' | 'boolean' | 'object' | 'array' | 'entity';
    defaultValue?: any;        // Optional default value (for data inputs)
    description?: string;      // Optional port description
}
```

---

### Manifest Example

```typescript
export const NODE_MANIFEST: NodeManifest = {
    type: 'CalculateDamageNode',
    name: 'Calculate Damage',
    category: 'Game Logic',
    description: 'Calculates final damage with crit chance and multiplier. Outputs damage value and crit flag.',
    ports: {
        inputs: [
            { 
                id: 'exec_in', 
                name: 'Execute', 
                dataType: 'flow',
                description: 'Trigger damage calculation'
            },
            { 
                id: 'base_damage', 
                name: 'Base Damage', 
                dataType: 'number',
                defaultValue: 10,
                description: 'Base damage before modifiers'
            },
            { 
                id: 'crit_chance', 
                name: 'Crit Chance', 
                dataType: 'number',
                defaultValue: 0.2,
                description: 'Critical hit chance (0.0 - 1.0)'
            },
            { 
                id: 'crit_multiplier', 
                name: 'Crit Multiplier', 
                dataType: 'number',
                defaultValue: 2.0,
                description: 'Damage multiplier on crit'
            }
        ],
        outputs: [
            { 
                id: 'exec_out', 
                name: 'Then', 
                dataType: 'flow',
                description: 'Execute after calculation'
            },
            { 
                id: 'crit_out', 
                name: 'On Crit', 
                dataType: 'flow',
                description: 'Execute only on critical hit'
            },
            { 
                id: 'final_damage', 
                name: 'Final Damage', 
                dataType: 'number',
                description: 'Calculated damage value'
            },
            { 
                id: 'is_crit', 
                name: 'Is Crit', 
                dataType: 'boolean',
                description: 'True if critical hit occurred'
            }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio',
    tags: ['combat', 'damage', 'crit', 'rpg']
};

// Auto-register node
NodeRegistry.register(NODE_MANIFEST, CalculateDamageNode);
```

---

### Self-Manifest Best Practices

1. **Manifest in same file as Node class** (for simple nodes)
2. **Manifest in separate file** (for complex nodes with 50+ lines of metadata)
3. **Always call `NodeRegistry.register()`** at file bottom (auto-registration)
4. **Port IDs must match constructor port definitions**
5. **Provide descriptions for all ports** (used in tooltips/docs)
6. **Use semantic versioning** (1.0.0 = initial release, 1.1.0 = new feature, 2.0.0 = breaking change)

---

## Testing Requirements

### Minimum Requirements

1. **Unit Tests** (test execute method)
2. **Port Validation Tests** (test input/output ports)
3. **Error Handling Tests** (test invalid inputs)
4. **EventBus Tests** (test pub/sub events)

---

### Unit Test Template (Jest)

```typescript
import { CalculateDamageNode } from '../CalculateDamageNode';
import { EventBus } from '../../ecs/EventBus';

describe('CalculateDamageNode', () => {
    let node: CalculateDamageNode;
    let eventBus: EventBus;
    
    beforeEach(() => {
        node = new CalculateDamageNode();
        eventBus = EventBus.getInstance();
    });
    
    afterEach(() => {
        node.cleanup();
    });
    
    test('should calculate damage without crit', () => {
        const input = { baseDamage: 10, critChance: 0, critMultiplier: 2 };
        const result = node.execute(input);
        
        expect(result.finalDamage).toBe(10);
        expect(result.isCrit).toBe(false);
    });
    
    test('should calculate damage with guaranteed crit', () => {
        const input = { baseDamage: 10, critChance: 1, critMultiplier: 2 };
        const result = node.execute(input);
        
        expect(result.finalDamage).toBe(20);
        expect(result.isCrit).toBe(true);
    });
    
    test('should publish EventBus events', (done) => {
        const subscription = eventBus.subscribe(`node:value:${node.nodeId}`, (data) => {
            expect(data.finalDamage).toBeGreaterThan(0);
            expect(data.nodeId).toBe(node.nodeId);
            done();
        });
        
        node.execute({ baseDamage: 10, critChance: 0.5, critMultiplier: 2 });
    });
    
    test('should handle invalid inputs gracefully', () => {
        const input = { baseDamage: -10, critChance: 2, critMultiplier: -1 };
        const result = node.execute(input);
        
        expect(result.finalDamage).toBeGreaterThanOrEqual(0);
    });
});
```

---

### Recommended Additional Tests

1. **Integration Tests** (test node in Logic Graph context)
2. **Widget Integration Tests** (test node → widget communication)
3. **Performance Tests** (test execution speed for 1000+ calls)
4. **Memory Leak Tests** (test cleanup of EventBus subscriptions)

---

## Submission Checklist

### Pre-Submission Criteria

- [ ] **Code Quality**
  - [ ] All code passes TypeScript compilation (`npm run build`)
  - [ ] No console.log() statements (use proper logging)
  - [ ] All functions have TSDoc comments
  - [ ] No TODOs or FIXME comments (or linked to JIRA tickets)
  - [ ] Error handling implemented
- [ ] **Testing**
  - [ ] Unit tests written for execute method
  - [ ] All tests pass (`npm test`)
  - [ ] Test coverage > 80%
  - [ ] EventBus integration tested
- [ ] **Documentation**
  - [ ] README.md with usage examples
  - [ ] Manifest descriptions complete
  - [ ] Code comments for complex logic
  - [ ] EventBus events documented

---

### Package Structure (for Asset Submission)

```
my-node-package/
├── src/
│   ├── nodes/
│   │   ├── CalculateDamageNode.ts      # Node implementation
│   │   └── index.ts                     # Barrel export
│   └── tests/
│       └── CalculateDamageNode.test.ts  # Unit tests
├── package.json                          # NPM package metadata
├── tsconfig.json                         # TypeScript config
└── README.md                             # Documentation
```

**package.json example:**
```json
{
  "name": "@gameforge/calculate-damage-node",
  "version": "1.0.0",
  "description": "Calculate damage with crit chance and multiplier",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "test": "jest"
  },
  "peerDependencies": {
    "@gameforge/core": "^1.0.0"
  }
}
```

---

### Submission Process (GitHub PR)

1. **Fork Repository:** Fork `gameforge-studio` on GitHub
2. **Create Branch:** `git checkout -b feature/calculate-damage-node`
3. **Implement Node:** Write node class + manifest + tests
4. **Run Tests:** `npm test` (all tests must pass)
5. **Build:** `npm run build` (no TypeScript errors)
6. **Commit:** `git commit -m "Add CalculateDamageNode with crit system"`
7. **Push:** `git push origin feature/calculate-damage-node`
8. **Create PR:** Submit Pull Request with description + screenshots/videos
9. **Code Review:** GameForge Studio team reviews code
10. **Approval:** PR merged → Node available in Node Library

---

## Examples & Templates

### Example 1: Simple Math Node (AddNode)

**Complexity:** Simple (50 lines)  
**Use Case:** Addition of two numbers  
**Reference:** `src/core/graph/nodes/AddNode.ts`

**Key Features:**
- No internal state
- No EventBus integration
- Pure computation (inputs → output)
- Minimal manifest

---

### Example 2: Stateful Counter Node (CounterNode)

**Complexity:** Medium (158 lines)  
**Use Case:** Increment/decrement/reset counter with EventBus  
**Reference:** `src/core/graph/nodes/CounterNode.ts`

**Key Features:**
- Internal state (count)
- EventBus pub/sub (increment, decrement, reset actions)
- Value publishing (for widget integration)
- Error handling

---

### Example 3: Complex Stat Calculation Node (CalculateStatNode)

**Complexity:** Complex (261 lines)  
**Use Case:** Calculate stats for StatDisplayWidget (current/max/percentage)  
**Reference:** `src/core/graph/nodes/CalculateStatNode.ts`

**Key Features:**
- Multi-step calculations
- Multiple EventBus events (per-output + consolidated state)
- Configurable behavior (autoCalculate, displayFormat)
- Widget integration (Combined Mode support)
- Error handling with error events

---

## FAQ

### Q1: Can I use external libraries in my node?

**A:** Yes, but declare them as `peerDependencies` in `package.json`. Avoid large libraries (> 500 KB). Prefer native JavaScript/TypeScript when possible.

---

### Q2: How do I test my node locally?

**A:** 
1. Place node file in `src/core/graph/nodes/`
2. Node auto-registers via manifest
3. Open Logic Graph Editor
4. Find node in Node Library
5. Drag onto canvas and test connections

---

### Q3: Can nodes modify database directly?

**A:** No! Nodes should publish EventBus events. Services (e.g., EntityManager, StatManager) handle database operations. This ensures separation of concerns and testability.

---

### Q4: What's the maximum number of ports?

**A:** No hard limit, but keep it reasonable. More than 10 inputs/outputs makes the node hard to use. Consider splitting into multiple nodes or using object ports.

---

### Q5: Can nodes have dependencies on other nodes?

**A:** Nodes should be independent. Dependencies are managed via connections in the Logic Graph. If you need shared logic, extract it to a utility function.

---

### Q6: How do I handle asynchronous operations (API calls, timers)?

**A:** Nodes support async execute methods. Use `async/await` and publish results when ready. Example:
```typescript
async execute(input: NodeInput): Promise<NodeOutput> {
    const data = await fetch('/api/data');
    this.publishResults(data);
    return { data };
}
```

---

### Q7: Can I create custom port data types?

**A:** Yes, use `dataType: 'object'` and define the structure in TypeScript. Example:
```typescript
interface EntityPort {
    entityId: string;
    type: string;
}

this.addOutput({ id: 'entity_out', name: 'Entity', dataType: 'object' });
```

---

### Q8: How do I version my node?

**A:** Use semantic versioning in manifest:
- `1.0.0` = Initial release
- `1.1.0` = New feature (backward compatible)
- `2.0.0` = Breaking change (port changes, behavior changes)

---

### Q9: Can nodes have UI configuration panels?

**A:** Not directly. Nodes are backend logic. Configuration is done via:
1. Input ports (values provided by other nodes)
2. EventBus configuration events (sent by widgets/UI)
3. Node properties (set during node creation)

---

### Q10: What happens if my node crashes?

**A:** Nodes should never crash! Wrap logic in `try/catch`, return default values on error, and publish error events. Example:
```typescript
execute(input) {
    try {
        return this.performCalculation(input);
    } catch (error) {
        this.handleError(error);
        return this.getDefaultOutput();
    }
}
```

---

## Support & Resources

### Documentation
- **Widget Import Guidelines:** `docs/import/WIDGET_IMPORT_GUIDELINES.md`
- **Function Import Guidelines:** `docs/import/FUNCTION_IMPORT_GUIDELINES.md`
- **Asset Import Guidelines:** `docs/import/ASSET_IMPORT_GUIDELINES.md`
- **External Developer Guide:** `docs/import/EXTERNAL_DEVELOPER_GUIDE.md`

### Community
- **GitHub:** https://github.com/gameforge-studio/gameforge-studio
- **Discord:** https://discord.gg/gameforge-studio
- **Forum:** https://forum.gameforge-studio.com

### API Reference
- **Core API:** https://docs.gameforge-studio.com/api/core
- **EventBus API:** https://docs.gameforge-studio.com/api/eventbus
- **Node Registry API:** https://docs.gameforge-studio.com/api/node-registry

---

**Version History:**
- 1.0.0 (2025-11-18): Initial release

**License:** MIT

---

For questions or support, contact: support@gameforge-studio.com
