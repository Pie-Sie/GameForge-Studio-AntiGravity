# Function Import Guidelines

**Version:** 1.0.0  
**Date:** 2025-11-18  
**For:** External Developers (Asset Creators)

---

## Table of Contents

1. [Introduction](#introduction)
2. [Function Architecture Patterns](#function-architecture-patterns)
3. [File Structure](#file-structure)
4. [Implementation Checklist](#implementation-checklist)
5. [Internal Graph Composition](#internal-graph-composition)
6. [Node Connections & Data Flow](#node-connections--data-flow)
7. [Function Manifest](#function-manifest)
8. [Testing Requirements](#testing-requirements)
9. [Submission Checklist](#submission-checklist)
10. [Examples & Templates](#examples--templates)
11. [FAQ](#faq)
12. [Support & Resources](#support--resources)

---

## Introduction

### What is a Function?

A **Function** is a composite logic unit in GameForge Studio that encapsulates an **internal node graph**. Functions expose external input/output ports (like Nodes) but internally consist of multiple connected Nodes working together. Functions are reusable, self-contained logic patterns that Template Admins can use in their projects.

**Key Difference: Node vs. Function**
- **Node:** Single atomic operation (e.g., AddNode adds two numbers)
- **Function:** Multiple connected Nodes (e.g., CalculateDamageFunction = BaseDamage → Multiply → Clamp → Format)

---

### Function Use Cases

| Use Case | Description | Example |
|----------|-------------|---------|
| **Complex Calculations** | Multi-step math requiring intermediate values | CalculateDamageFunction (base + modifiers + crit + resistance) |
| **State Machines** | Conditional logic with branching | QuestCompletionFunction (check conditions → update status → trigger rewards) |
| **Batch Operations** | Operations on multiple entities | ApplyBuffToPartyFunction (loop entities → apply stat modifier) |
| **Game Systems** | Complete gameplay mechanics | CombatRoundFunction (calculate damage → apply to health → check death → trigger loot) |

---

### Function Categories

| Category | Purpose | Examples | Complexity |
|----------|---------|----------|------------|
| **Math** | Complex mathematical computations | CalculateDamageFunction, StatScalingFunction | Simple-Medium |
| **Game Logic** | Gameplay mechanics | QuestCompletionFunction, CombatRoundFunction | Medium-Complex |
| **Data Processing** | Data transformations | FilterInventoryFunction, SortEntitiesFunction | Medium |
| **AI Behavior** | NPC decision-making | ChooseTargetFunction, PathfindingFunction | Complex |
| **UI Logic** | UI state management | UpdateQuestLogFunction, RefreshInventoryFunction | Medium |

---

## Function Architecture Patterns

### Pattern 1: Simple Calculation Function (3-5 Nodes)

**Characteristics:**
- Linear flow (A → B → C)
- No branching logic
- Single output value
- Synchronous execution

**Use Cases:**
- Stat calculations (Damage, Defense, Speed)
- Data formatting (FormatCurrencyFunction, FormatDateFunction)
- Simple validations (IsWithinRangeFunction, IsValidEmailFunction)

**Example Structure (CalculateDamageFunction):**
```
[External Input: baseDamage] 
    ↓
[AddNode: baseDamage + weaponDamage] 
    ↓
[MultiplyNode: result * critMultiplier] 
    ↓
[ClampNode: min=0, max=999] 
    ↓
[External Output: finalDamage]
```

**Estimated Complexity:** 50-100 lines (manifest + graph definition)

---

### Pattern 2: Conditional Logic Function (5-10 Nodes)

**Characteristics:**
- Branching logic (if/else)
- Multiple execution paths
- Multiple outputs
- Event triggers

**Use Cases:**
- Quest validation (QuestCompletionFunction)
- Inventory checks (CanEquipItemFunction)
- Conditional rewards (RewardPlayerFunction with conditions)

**Example Structure (QuestCompletionFunction):**
```
[External Input: questId, playerId]
    ↓
[GetQuestStatusNode: fetch quest data]
    ↓
[IfElseNode: allObjectivesComplete?]
    ├─ TRUE → [UpdateQuestStatusNode: status = 'completed']
    │           ↓
    │         [TriggerRewardNode: give XP + items]
    │           ↓
    │         [External Output: success = true]
    │
    └─ FALSE → [External Output: success = false, missingObjectives]
```

**Estimated Complexity:** 100-200 lines

---

### Pattern 3: Complex Game System Function (10-20+ Nodes)

**Characteristics:**
- Multiple branching paths
- Loops/iterations (entity batches)
- Multiple external events (EventBus pub/sub)
- State persistence
- Error recovery

**Use Cases:**
- Combat systems (CombatRoundFunction)
- Crafting systems (CraftItemFunction with material checks + durability + quality rolls)
- AI decision trees (ChooseBestActionFunction)
- Economy simulations (CalculateMarketPriceFunction)

**Example Structure (CombatRoundFunction):**
```
[External Inputs: attackerId, defenderId]
    ↓
[GetEntityStatsNode: fetch attacker stats]
    ↓
[CalculateDamageNode: baseDamage + modifiers + crit]
    ↓
[GetEntityStatsNode: fetch defender stats]
    ↓
[CalculateMitigationNode: armor + resistances]
    ↓
[SubtractNode: damage - mitigation]
    ↓
[ClampNode: min=0]
    ↓
[ModifyHealthNode: apply damage to defender]
    ↓
[IfElseNode: defender health <= 0?]
    ├─ TRUE → [TriggerDeathNode: death animation + loot drop]
    │           ↓
    │         [External Output: combatResult = 'defender_killed']
    │
    └─ FALSE → [External Output: combatResult = 'defender_damaged']
```

**Estimated Complexity:** 200-500+ lines

---

## File Structure

### Minimal Structure (Simple Functions)

```
CalculateDamageFunction.ts          # Function class + manifest + graph definition (100-200 lines)
```

**Example:**
```typescript
// CalculateDamageFunction.ts
import { Graph } from '../Graph';
import { AddNode } from '../nodes/AddNode';
import { MultiplyNode } from '../nodes/MultiplyNode';
import { ClampNode } from '../nodes/ClampNode';
import { FunctionManifest } from '../../types/SelfManifest';
import { FunctionRegistry } from '../../services/FunctionRegistry';

export class CalculateDamageFunction {
    public graph: Graph;
    public functionId: string;
    
    constructor() {
        this.functionId = 'calculate-damage-func';
        this.graph = new Graph();
        this.buildInternalGraph();
    }
    
    private buildInternalGraph(): void {
        // Create nodes
        const addNode = new AddNode(0, 0);
        const multiplyNode = new MultiplyNode(100, 0);
        const clampNode = new ClampNode(200, 0);
        
        // Add nodes to graph
        this.graph.addNode(addNode);
        this.graph.addNode(multiplyNode);
        this.graph.addNode(clampNode);
        
        // Connect nodes
        this.graph.addConnection({ 
            fromNodeId: addNode.id, 
            fromPortId: 'result_out', 
            toNodeId: multiplyNode.id, 
            toPortId: 'a_in' 
        });
        this.graph.addConnection({ 
            fromNodeId: multiplyNode.id, 
            fromPortId: 'result_out', 
            toNodeId: clampNode.id, 
            toPortId: 'value_in' 
        });
    }
    
    // External interface (inputs/outputs)
    execute(input: { baseDamage: number, weaponDamage: number, critMultiplier: number }): { finalDamage: number } {
        // Trigger graph execution (GraphInterpreter will handle this in production)
        // For now, simplified execution:
        const sum = input.baseDamage + input.weaponDamage;
        const multiplied = sum * input.critMultiplier;
        const clamped = Math.max(0, Math.min(999, multiplied));
        
        return { finalDamage: clamped };
    }
}

export const FUNCTION_MANIFEST: FunctionManifest = {
    type: 'CalculateDamageFunction',
    name: 'Calculate Damage',
    category: 'Game Logic',
    description: 'Calculates final damage with weapon bonus and crit multiplier. Clamps result between 0-999.',
    inputs: [
        { id: 'base_damage', name: 'Base Damage', dataType: 'number', defaultValue: 10 },
        { id: 'weapon_damage', name: 'Weapon Damage', dataType: 'number', defaultValue: 5 },
        { id: 'crit_multiplier', name: 'Crit Multiplier', dataType: 'number', defaultValue: 1.0 }
    ],
    outputs: [
        { id: 'final_damage', name: 'Final Damage', dataType: 'number' }
    ],
    internalNodes: ['AddNode', 'MultiplyNode', 'ClampNode'],
    version: '1.0.0',
    author: 'GameForge Studio'
};

FunctionRegistry.register(FUNCTION_MANIFEST, CalculateDamageFunction);
```

---

### Recommended Structure (Complex Functions)

```
CombatRoundFunction/
├── CombatRoundFunction.ts          # Function class (200+ lines)
├── CombatRoundFunction.manifest.ts # Manifest (optional, for complex schemas)
├── CombatRoundFunction.graph.ts    # Graph definition (optional, for large graphs)
├── CombatRoundFunction.test.ts     # Unit tests
└── README.md                        # Documentation
```

**Benefits:**
- Separation of concerns (logic vs. graph vs. manifest)
- Easier testing (graph can be mocked)
- Better documentation (README for complex behavior)

---

### External Package Structure (Asset Submission)

```
my-function-package/
├── src/
│   ├── functions/
│   │   ├── CalculateDamageFunction.ts
│   │   ├── QuestCompletionFunction.ts
│   │   └── index.ts              # Barrel export
│   ├── types/
│   │   └── FunctionTypes.ts      # Shared TypeScript types
│   └── tests/
│       ├── CalculateDamageFunction.test.ts
│       └── QuestCompletionFunction.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

**package.json requirements:**
```json
{
  "name": "@gameforge/my-function-package",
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

### Step 1: Define Function Interface & Ports

**TypeScript Interface:**
```typescript
interface CalculateDamageFunctionInput {
    baseDamage: number;
    weaponDamage: number;
    critMultiplier: number;
    armorReduction?: number; // Optional
}

interface CalculateDamageFunctionOutput {
    finalDamage: number;
    isCrit: boolean;
    damageType: 'physical' | 'magical';
}
```

**External Ports (Function interface):**
```typescript
// Inputs: What Template Admin provides
inputs: [
    { id: 'base_damage', name: 'Base Damage', dataType: 'number', defaultValue: 10 },
    { id: 'weapon_damage', name: 'Weapon Damage', dataType: 'number', defaultValue: 5 },
    { id: 'crit_multiplier', name: 'Crit Multiplier', dataType: 'number', defaultValue: 1.0 },
    { id: 'armor_reduction', name: 'Armor Reduction', dataType: 'number', defaultValue: 0 }
]

// Outputs: What Function returns
outputs: [
    { id: 'final_damage', name: 'Final Damage', dataType: 'number' },
    { id: 'is_crit', name: 'Is Crit', dataType: 'boolean' },
    { id: 'damage_type', name: 'Damage Type', dataType: 'string' }
]
```

---

### Step 2: Build Internal Node Graph

**Graph Construction (in constructor or buildInternalGraph method):**
```typescript
private buildInternalGraph(): void {
    // 1. Create Nodes (atomic operations)
    const addNode = new AddNode(0, 0);           // baseDamage + weaponDamage
    const multiplyNode = new MultiplyNode(100, 0); // sum * critMultiplier
    const subtractNode = new SubtractNode(200, 0); // result - armorReduction
    const clampNode = new ClampNode(300, 0);     // clamp(0, 999)
    const formatNode = new FormatNode(400, 0);   // format output
    
    // 2. Add Nodes to Graph
    this.graph.addNode(addNode);
    this.graph.addNode(multiplyNode);
    this.graph.addNode(subtractNode);
    this.graph.addNode(clampNode);
    this.graph.addNode(formatNode);
    
    // 3. Connect Nodes (data flow)
    this.graph.addConnection({
        fromNodeId: addNode.id,
        fromPortId: 'result_out',
        toNodeId: multiplyNode.id,
        toPortId: 'a_in'
    });
    
    this.graph.addConnection({
        fromNodeId: multiplyNode.id,
        fromPortId: 'result_out',
        toNodeId: subtractNode.id,
        toPortId: 'a_in'
    });
    
    this.graph.addConnection({
        fromNodeId: subtractNode.id,
        fromPortId: 'result_out',
        toNodeId: clampNode.id,
        toPortId: 'value_in'
    });
    
    this.graph.addConnection({
        fromNodeId: clampNode.id,
        fromPortId: 'result_out',
        toNodeId: formatNode.id,
        toPortId: 'value_in'
    });
}
```

---

### Step 3: Implement Execution Method

**Execute Method (external interface):**
```typescript
execute(input: CalculateDamageFunctionInput): CalculateDamageFunctionOutput {
    try {
        // Validate inputs
        if (input.baseDamage < 0 || input.weaponDamage < 0) {
            throw new Error('Damage values cannot be negative');
        }
        
        // Trigger graph execution
        // In production, GraphInterpreter handles this
        // For now, manual execution:
        
        const sum = input.baseDamage + input.weaponDamage;
        const multiplied = sum * input.critMultiplier;
        const reduced = multiplied - (input.armorReduction || 0);
        const finalDamage = Math.max(0, Math.min(999, reduced));
        
        const isCrit = input.critMultiplier > 1.0;
        const damageType = 'physical'; // Can be extended with logic node
        
        // Publish EventBus events (for widget integration)
        this.publishResults(finalDamage, isCrit, damageType);
        
        return { finalDamage, isCrit, damageType };
        
    } catch (error) {
        console.error(`[CalculateDamageFunction] Error:`, error);
        return { finalDamage: 0, isCrit: false, damageType: 'physical' };
    }
}
```

---

### Step 4: Create Function Manifest

**Manifest Schema:**
```typescript
export const FUNCTION_MANIFEST: FunctionManifest = {
    type: 'CalculateDamageFunction',
    name: 'Calculate Damage',
    category: 'Game Logic',
    description: 'Calculates final damage with weapon bonus, crit multiplier, and armor reduction. Clamps result between 0-999.',
    inputs: [
        { 
            id: 'base_damage', 
            name: 'Base Damage', 
            dataType: 'number', 
            defaultValue: 10,
            description: 'Character base damage stat'
        },
        { 
            id: 'weapon_damage', 
            name: 'Weapon Damage', 
            dataType: 'number', 
            defaultValue: 5,
            description: 'Weapon damage bonus'
        },
        { 
            id: 'crit_multiplier', 
            name: 'Crit Multiplier', 
            dataType: 'number', 
            defaultValue: 1.0,
            description: 'Multiplier for critical hits (1.0 = no crit)'
        },
        { 
            id: 'armor_reduction', 
            name: 'Armor Reduction', 
            dataType: 'number', 
            defaultValue: 0,
            description: 'Target armor damage reduction'
        }
    ],
    outputs: [
        { 
            id: 'final_damage', 
            name: 'Final Damage', 
            dataType: 'number',
            description: 'Calculated damage value (0-999)'
        },
        { 
            id: 'is_crit', 
            name: 'Is Crit', 
            dataType: 'boolean',
            description: 'True if critical hit occurred'
        },
        { 
            id: 'damage_type', 
            name: 'Damage Type', 
            dataType: 'string',
            description: 'Damage type (physical/magical)'
        }
    ],
    internalNodes: ['AddNode', 'MultiplyNode', 'SubtractNode', 'ClampNode', 'FormatNode'],
    version: '1.0.0',
    author: 'GameForge Studio',
    tags: ['combat', 'damage', 'calculation', 'rpg']
};

// Auto-register function
FunctionRegistry.register(FUNCTION_MANIFEST, CalculateDamageFunction);
```

---

## Internal Graph Composition

### Graph Planning

**Before implementation, plan your graph:**

1. **Identify Inputs:** What data does the function receive?
2. **Identify Outputs:** What data does the function return?
3. **Break Down Logic:** What steps are needed? (Addition, Multiplication, Conditional, etc.)
4. **Map to Nodes:** Which existing Nodes can perform these steps?
5. **Define Connections:** How does data flow between Nodes?
6. **Handle Errors:** What happens if a Node fails?

**Example Planning (QuestCompletionFunction):**
```
Inputs: questId, playerId
Outputs: success (boolean), rewards (array)

Steps:
1. Fetch quest data → GetQuestNode
2. Check all objectives complete → AllObjectivesCompleteNode (custom logic node)
3. If complete:
   a. Update quest status → UpdateQuestStatusNode
   b. Give rewards → GiveRewardsNode
   c. Trigger event → TriggerQuestCompleteEventNode
4. Return success status

Nodes Needed:
- GetQuestNode (data retrieval)
- AllObjectivesCompleteNode (custom logic)
- IfElseNode (branching)
- UpdateQuestStatusNode (data modification)
- GiveRewardsNode (action)
- TriggerQuestCompleteEventNode (event)
```

---

### Node Placement Strategy

**Visual Layout (for Logic Graph Editor):**
```
x=0       x=100     x=200     x=300     x=400
[Input] → [Add]  → [Multiply] → [Clamp] → [Output]
```

**Code Implementation:**
```typescript
const addNode = new AddNode(0, 0);       // x=0, y=0
const multiplyNode = new MultiplyNode(100, 0); // x=100, y=0
const clampNode = new ClampNode(200, 0); // x=200, y=0

// Branching layout:
//         [If]
//        ↙    ↘
// [TrueNode] [FalseNode]
//   x=50,y=100  x=150,y=100

const ifNode = new IfElseNode(0, 0);
const trueNode = new ActionNode(50, 100);  // Offset below and left
const falseNode = new ActionNode(150, 100); // Offset below and right
```

**Best Practices:**
- Space nodes 100-150 pixels apart horizontally
- Use vertical offset (100-150 pixels) for branching
- Keep related nodes close together
- Avoid crossing connections (use intermediate nodes if needed)

---

## Node Connections & Data Flow

### Connection Types

| Connection Type | Purpose | Example |
|-----------------|---------|---------|
| **Data Flow** | Pass computed values between nodes | AddNode.result_out → MultiplyNode.a_in |
| **Execution Flow** | Control execution order | IfElseNode.then_out → ActionNode.exec_in |
| **Conditional Flow** | Branch based on conditions | IfElseNode.true_out → TrueActionNode.exec_in |
| **Event Flow** | Trigger EventBus events | ActionNode.complete_out → EventNode.trigger_in |

---

### Connection Syntax

```typescript
this.graph.addConnection({
    fromNodeId: sourceNode.id,    // Node ID (string)
    fromPortId: 'result_out',      // Output port ID (string)
    toNodeId: targetNode.id,       // Node ID (string)
    toPortId: 'value_in'           // Input port ID (string)
});
```

**Port ID Requirements:**
- Must match port definitions in Node classes
- Output port → Input port only (no output → output connections)
- Data type compatibility (number → number, string → string, etc.)

---

### Data Type Validation

**Automatic Validation (future feature):**
```typescript
// ❌ INVALID: Type mismatch
this.graph.addConnection({
    fromNodeId: addNode.id,        // Output: number
    fromPortId: 'result_out',
    toNodeId: stringNode.id,       // Input: string
    toPortId: 'text_in'            // Type mismatch!
});

// ✅ VALID: Type match
this.graph.addConnection({
    fromNodeId: addNode.id,        // Output: number
    fromPortId: 'result_out',
    toNodeId: multiplyNode.id,     // Input: number
    toPortId: 'a_in'               // Type match!
});
```

**Current Workaround:** Manual validation in execute method or use intermediate conversion nodes (NumberToStringNode, StringToNumberNode).

---

### Branching Logic Example

**Conditional Execution:**
```typescript
// Quest Completion Check
const ifNode = new IfElseNode(0, 0);
const updateQuestNode = new UpdateQuestStatusNode(100, 100);
const sendErrorNode = new SendErrorNode(100, -100);

// Connection 1: If condition TRUE → Update quest
this.graph.addConnection({
    fromNodeId: ifNode.id,
    fromPortId: 'true_out',
    toNodeId: updateQuestNode.id,
    toPortId: 'exec_in'
});

// Connection 2: If condition FALSE → Send error
this.graph.addConnection({
    fromNodeId: ifNode.id,
    fromPortId: 'false_out',
    toNodeId: sendErrorNode.id,
    toPortId: 'exec_in'
});
```

---

## Function Manifest

### Manifest Schema (TypeScript)

```typescript
interface FunctionManifest {
    type: string;              // Function class name (e.g., 'CalculateDamageFunction')
    name: string;              // Display name (e.g., 'Calculate Damage')
    category: string;          // Category for filtering
    description: string;       // Short description (1-2 sentences)
    inputs: PortDefinition[];  // External input ports
    outputs: PortDefinition[]; // External output ports
    internalNodes: string[];   // List of Node types used internally
    version: string;           // Semantic version (e.g., '1.0.0')
    author?: string;           // Author name/organization
    tags?: string[];           // Optional search tags
    icon?: string;             // Optional icon URL
}
```

---

### Manifest Example (Combat Round Function)

```typescript
export const FUNCTION_MANIFEST: FunctionManifest = {
    type: 'CombatRoundFunction',
    name: 'Combat Round',
    category: 'Game Logic',
    description: 'Executes a complete combat round: calculate damage → apply mitigation → modify health → check death → trigger loot. Returns combat result.',
    inputs: [
        { id: 'attacker_id', name: 'Attacker ID', dataType: 'string' },
        { id: 'defender_id', name: 'Defender ID', dataType: 'string' },
        { id: 'attack_type', name: 'Attack Type', dataType: 'string', defaultValue: 'melee' }
    ],
    outputs: [
        { id: 'combat_result', name: 'Combat Result', dataType: 'string' },
        { id: 'damage_dealt', name: 'Damage Dealt', dataType: 'number' },
        { id: 'defender_health', name: 'Defender Health', dataType: 'number' },
        { id: 'is_defender_dead', name: 'Is Defender Dead', dataType: 'boolean' }
    ],
    internalNodes: [
        'GetEntityStatsNode',
        'CalculateDamageNode',
        'CalculateMitigationNode',
        'SubtractNode',
        'ClampNode',
        'ModifyHealthNode',
        'IfElseNode',
        'TriggerDeathNode'
    ],
    version: '1.0.0',
    author: 'GameForge Studio',
    tags: ['combat', 'rpg', 'damage', 'health', 'death']
};

FunctionRegistry.register(FUNCTION_MANIFEST, CombatRoundFunction);
```

---

## Testing Requirements

### Minimum Requirements

1. **Unit Tests** (test execute method with various inputs)
2. **Graph Structure Tests** (test node connections)
3. **Error Handling Tests** (test invalid inputs)
4. **Integration Tests** (test with real nodes, not mocks)

---

### Unit Test Template (Jest)

```typescript
import { CalculateDamageFunction } from '../CalculateDamageFunction';

describe('CalculateDamageFunction', () => {
    let func: CalculateDamageFunction;
    
    beforeEach(() => {
        func = new CalculateDamageFunction();
    });
    
    test('should calculate damage without crit', () => {
        const input = { baseDamage: 10, weaponDamage: 5, critMultiplier: 1.0, armorReduction: 0 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBe(15); // 10 + 5
        expect(result.isCrit).toBe(false);
    });
    
    test('should calculate damage with crit', () => {
        const input = { baseDamage: 10, weaponDamage: 5, critMultiplier: 2.0, armorReduction: 0 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBe(30); // (10 + 5) * 2
        expect(result.isCrit).toBe(true);
    });
    
    test('should apply armor reduction', () => {
        const input = { baseDamage: 20, weaponDamage: 10, critMultiplier: 1.0, armorReduction: 15 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBe(15); // (20 + 10) - 15
    });
    
    test('should clamp damage to 0-999 range', () => {
        const input = { baseDamage: 1000, weaponDamage: 500, critMultiplier: 2.0, armorReduction: 0 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBe(999); // Clamped to max
    });
    
    test('should handle negative damage (armor > damage)', () => {
        const input = { baseDamage: 5, weaponDamage: 5, critMultiplier: 1.0, armorReduction: 20 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBe(0); // Clamped to 0
    });
    
    test('should handle invalid inputs gracefully', () => {
        const input = { baseDamage: -10, weaponDamage: -5, critMultiplier: 0, armorReduction: -100 };
        const result = func.execute(input);
        
        expect(result.finalDamage).toBeGreaterThanOrEqual(0);
    });
});
```

---

### Graph Structure Test

```typescript
describe('CalculateDamageFunction - Graph Structure', () => {
    test('should have correct number of nodes', () => {
        const func = new CalculateDamageFunction();
        expect(func.graph.nodes.size).toBe(5); // AddNode, MultiplyNode, SubtractNode, ClampNode, FormatNode
    });
    
    test('should have correct connections', () => {
        const func = new CalculateDamageFunction();
        expect(func.graph.connections.size).toBe(4); // 4 connections between 5 nodes
    });
    
    test('should have valid connection data flow', () => {
        const func = new CalculateDamageFunction();
        const connections = Array.from(func.graph.connections.values());
        
        // Check first connection: AddNode → MultiplyNode
        const firstConn = connections[0];
        expect(firstConn.fromPortId).toBe('result_out');
        expect(firstConn.toPortId).toBe('a_in');
    });
});
```

---

## Submission Checklist

### Pre-Submission Criteria

- [ ] **Code Quality**
  - [ ] All code passes TypeScript compilation (`npm run build`)
  - [ ] No console.log() statements (use proper logging)
  - [ ] All functions have TSDoc comments
  - [ ] No TODOs or FIXME comments
  - [ ] Error handling implemented
- [ ] **Testing**
  - [ ] Unit tests for execute method
  - [ ] Graph structure tests
  - [ ] All tests pass (`npm test`)
  - [ ] Test coverage > 80%
- [ ] **Documentation**
  - [ ] README.md with usage examples
  - [ ] Manifest descriptions complete
  - [ ] Internal graph diagram (visual or text-based)
  - [ ] Input/output documentation

---

### Package Structure (for Asset Submission)

```
my-function-package/
├── src/
│   ├── functions/
│   │   ├── CalculateDamageFunction.ts
│   │   └── index.ts
│   └── tests/
│       └── CalculateDamageFunction.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

---

### Submission Process (GitHub PR)

1. **Fork Repository:** Fork `gameforge-studio` on GitHub
2. **Create Branch:** `git checkout -b feature/calculate-damage-function`
3. **Implement Function:** Write function class + manifest + tests
4. **Run Tests:** `npm test` (all tests must pass)
5. **Build:** `npm run build` (no TypeScript errors)
6. **Commit:** `git commit -m "Add CalculateDamageFunction with armor mitigation"`
7. **Push:** `git push origin feature/calculate-damage-function`
8. **Create PR:** Submit Pull Request with description + internal graph diagram
9. **Code Review:** GameForge Studio team reviews code
10. **Approval:** PR merged → Function available in Function Library

---

## Examples & Templates

### Example 1: Simple Calculation Function (CalculateDamageFunction)

**Complexity:** Simple (100 lines)  
**Use Case:** Multi-step damage calculation  
**Internal Nodes:** AddNode, MultiplyNode, ClampNode

**Key Features:**
- Linear data flow (A → B → C)
- No branching logic
- Single output value

---

### Example 2: Conditional Logic Function (QuestCompletionFunction)

**Complexity:** Medium (200 lines)  
**Use Case:** Quest validation with branching logic  
**Internal Nodes:** GetQuestNode, AllObjectivesCompleteNode, IfElseNode, UpdateQuestStatusNode, GiveRewardsNode

**Key Features:**
- Branching logic (if/else)
- Multiple execution paths
- Multiple outputs (success status + rewards)

---

### Example 3: Complex Game System Function (CombatRoundFunction)

**Complexity:** Complex (500+ lines)  
**Use Case:** Complete combat round with multiple systems  
**Internal Nodes:** GetEntityStatsNode, CalculateDamageNode, CalculateMitigationNode, SubtractNode, ClampNode, ModifyHealthNode, IfElseNode, TriggerDeathNode

**Key Features:**
- Multi-stage calculations
- Branching logic (death check)
- External events (death, loot drop)
- Error recovery

---

## FAQ

### Q1: Can Functions call other Functions?

**A:** Yes! Functions can contain FunctionCallNodes which execute other Functions. Example:
```typescript
const calculateDamageFunc = new FunctionCallNode('CalculateDamageFunction');
this.graph.addNode(calculateDamageFunc);
```

---

### Q2: How do I debug a Function's internal graph?

**A:** Use GraphValidator to check connections, enable verbose logging, and use Logic Graph Editor to visualize the graph.

---

### Q3: Can Functions have loops?

**A:** Yes, use LoopNode or WhileNode for iterations. Example:
```typescript
const loopNode = new LoopNode(0, 0);
loopNode.configure({ iterations: 10 });
```

---

### Q4: What's the maximum number of internal nodes?

**A:** No hard limit, but keep it reasonable. More than 50 nodes becomes hard to maintain. Consider splitting into multiple Functions.

---

### Q5: Can Functions access database directly?

**A:** No! Use data nodes (GetEntityNode, UpdateEntityNode) which interact with Services. This ensures separation of concerns.

---

### Q6: How do I handle asynchronous operations in Functions?

**A:** Nodes can be async. GraphInterpreter handles async execution automatically. Ensure all nodes await promises.

---

### Q7: Can Functions have multiple execution paths that run in parallel?

**A:** Yes! Use ParallelNode to execute multiple branches simultaneously. Example:
```typescript
const parallelNode = new ParallelNode();
parallelNode.addBranch(branch1);
parallelNode.addBranch(branch2);
```

---

### Q8: How do I version a Function?

**A:** Use semantic versioning in manifest:
- `1.0.0` = Initial release
- `1.1.0` = New feature (backward compatible)
- `2.0.0` = Breaking change (input/output changes, internal logic changes)

---

### Q9: Can Functions have configuration panels?

**A:** Not directly. Configuration is done via:
1. Input ports (values provided by other nodes)
2. Function properties (set during function creation)
3. EventBus configuration events

---

### Q10: What happens if a Function crashes?

**A:** Functions should never crash! Wrap logic in try/catch, return default values on error, and publish error events.

---

## Support & Resources

### Documentation
- **Widget Import Guidelines:** `docs/import/WIDGET_IMPORT_GUIDELINES.md`
- **Node Import Guidelines:** `docs/import/NODE_IMPORT_GUIDELINES.md`
- **Asset Import Guidelines:** `docs/import/ASSET_IMPORT_GUIDELINES.md`
- **External Developer Guide:** `docs/import/EXTERNAL_DEVELOPER_GUIDE.md`

### Community
- **GitHub:** https://github.com/gameforge-studio/gameforge-studio
- **Discord:** https://discord.gg/gameforge-studio
- **Forum:** https://forum.gameforge-studio.com

### API Reference
- **Core API:** https://docs.gameforge-studio.com/api/core
- **Graph API:** https://docs.gameforge-studio.com/api/graph
- **Function Registry API:** https://docs.gameforge-studio.com/api/function-registry

---

**Version History:**
- 1.0.0 (2025-11-18): Initial release

**License:** MIT

---

For questions or support, contact: support@gameforge-studio.com
