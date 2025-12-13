# Asset Import Guidelines

**Version:** 1.0.0  
**Date:** 2025-11-18  
**For:** External Developers (Asset Creators)

---

## Table of Contents

1. [Introduction](#introduction)
2. [Asset Architecture](#asset-architecture)
3. [Package Structure](#package-structure)
4. [Component Integration](#component-integration)
5. [Manifest Schema](#manifest-schema)
6. [Database Schema Integration](#database-schema-integration)
7. [Testing Requirements](#testing-requirements)
8. [Submission Checklist](#submission-checklist)
9. [Examples & Templates](#examples--templates)
10. [FAQ](#faq)
11. [Support & Resources](#support--resources)

---

## Introduction

### What is an Asset Package?

An **Asset Package** is a complete, self-contained collection of:
- **Nodes** (logic units)
- **Widgets** (UI components)
- **Functions** (internal node graphs)
- **Database Schema** (collections, relationships)
- **Assets** (icons, sounds, sprites)
- **Documentation** (usage guide, API reference)

Asset Packages are designed to be **imported, configured, and used** by Template Admins to build Mods.

---

### Asset Package Goals

1. **Reusability:** Template Admins can import pre-built systems (Combat, Inventory, Quest)
2. **Configurability:** Template Admins customize values (stat scaling, UI colors, feature toggles)
3. **Modularity:** Assets work independently or integrate with other assets
4. **Marketplace:** Assets can be sold/distributed via GameForge Marketplace

---

### Asset Package Examples

| Asset Package | Components | Use Cases |
|---------------|------------|-----------|
| **RPG Combat System** | 5 Nodes + 3 Widgets + 2 Functions + Combat schema | Turn-based RPG, Action RPG |
| **Inventory System** | 8 Nodes + 4 Widgets + 1 Function + Inventory schema | Any game with items |
| **Quest System** | 6 Nodes + 5 Widgets + 3 Functions + Quest schema | Quest-based games, RPG |
| **Pet System** | 10 Nodes + 6 Widgets + 2 Functions + Pet schema | Virtual pet games, companions |
| **Crafting System** | 7 Nodes + 5 Widgets + 2 Functions + Recipe schema | Crafting games, survival |

---

## Asset Architecture

### Asset Components Overview

```
Asset Package
├── Nodes (Logic)
│   ├── CalculateDamageNode.ts
│   ├── ApplyStatusEffectNode.ts
│   └── CheckCombatEndNode.ts
│
├── Widgets (UI)
│   ├── HealthBarWidget.tsx
│   ├── CombatLogWidget.tsx
│   └── StatusEffectIconWidget.tsx
│
├── Functions (Composite Logic)
│   ├── CombatRoundFunction.ts
│   └── ApplyDamageWithEffectsFunction.ts
│
├── Database Schema
│   ├── combat-schema.json
│   └── status-effects-schema.json
│
├── Assets (Media)
│   ├── icons/
│   │   ├── sword.png
│   │   └── shield.png
│   └── sounds/
│       ├── hit.mp3
│       └── death.mp3
│
└── Documentation
    ├── README.md
    ├── API-REFERENCE.md
    └── USAGE-GUIDE.md
```

---

### Asset Integration Workflow

**Template Admin Workflow:**

```
1. Install Asset Package
   ↓
2. Asset Components Auto-Register
   - Nodes appear in Node Library
   - Widgets appear in Widget Library
   - Functions appear in Function Library
   - Database schema created automatically
   ↓
3. Template Admin Configures Asset
   - Adjust stat scaling (damage formula)
   - Customize UI (colors, fonts)
   - Enable/disable features (status effects toggle)
   ↓
4. Template Admin Uses Asset
   - Drag Widgets onto UI Editor
   - Connect Nodes in Logic Graph
   - Call Functions from other Nodes
   ↓
5. Template Admin Publishes Mod
   - Asset configuration saved to Mod manifest
   - End-Users install Mod via Launcher
```

---

## Package Structure

### Minimum Structure

```
my-rpg-combat-asset/
├── src/
│   ├── nodes/
│   │   ├── CalculateDamageNode.ts
│   │   └── index.ts
│   ├── widgets/
│   │   ├── HealthBarWidget.tsx
│   │   └── index.ts
│   └── schema/
│       └── combat-schema.json
├── package.json
├── tsconfig.json
└── README.md
```

---

### Recommended Structure

```
my-rpg-combat-asset/
├── src/
│   ├── nodes/
│   │   ├── CalculateDamageNode.ts
│   │   ├── ApplyStatusEffectNode.ts
│   │   ├── CheckCombatEndNode.ts
│   │   └── index.ts
│   ├── widgets/
│   │   ├── HealthBarWidget.tsx
│   │   ├── CombatLogWidget.tsx
│   │   ├── StatusEffectIconWidget.tsx
│   │   └── index.ts
│   ├── functions/
│   │   ├── CombatRoundFunction.ts
│   │   └── index.ts
│   ├── schema/
│   │   ├── combat-schema.json
│   │   ├── status-effects-schema.json
│   │   └── index.ts
│   ├── assets/
│   │   ├── icons/
│   │   │   ├── sword.png
│   │   │   └── shield.png
│   │   └── sounds/
│   │       ├── hit.mp3
│   │       └── death.mp3
│   ├── types/
│   │   └── CombatTypes.ts
│   └── tests/
│       ├── CalculateDamageNode.test.ts
│       ├── HealthBarWidget.test.tsx
│       └── CombatRoundFunction.test.ts
├── docs/
│   ├── README.md
│   ├── API-REFERENCE.md
│   ├── USAGE-GUIDE.md
│   └── CHANGELOG.md
├── package.json
├── tsconfig.json
└── LICENSE
```

---

### Full Production Structure (Marketplace-Ready)

```
my-rpg-combat-asset/
├── src/                          # Source code
├── dist/                         # Compiled output (generated)
├── docs/                         # Documentation
├── examples/                     # Usage examples
│   ├── basic-combat.md
│   ├── status-effects.md
│   └── custom-damage-formula.md
├── tests/                        # Tests (Jest)
├── .github/
│   └── workflows/
│       └── test.yml              # CI/CD pipeline
├── package.json
├── tsconfig.json
├── jest.config.js
├── LICENSE
├── README.md
└── CONTRIBUTING.md
```

---

## Component Integration

### Node Integration

**Nodes must follow Node Import Guidelines:**
- Extend `NodeBase`
- Define ports (inputs/outputs)
- Implement `execute()` method
- Create `NODE_MANIFEST`
- Auto-register via `NodeRegistry.register()`

**Example:**
```typescript
// src/nodes/CalculateDamageNode.ts
import { NodeBase } from '@gameforge/core/graph/NodeBase';
import { NodeManifest } from '@gameforge/core/types/SelfManifest';
import { NodeRegistry } from '@gameforge/core/services/NodeRegistry';

export class CalculateDamageNode extends NodeBase {
    constructor(x = 0, y = 0) {
        super(x, y);
        this.addInput({ id: 'base_damage', name: 'Base Damage', dataType: 'number' });
        this.addOutput({ id: 'final_damage', name: 'Final Damage', dataType: 'number' });
    }
    
    execute(input: { baseDamage: number }): { finalDamage: number } {
        // Damage calculation logic
        return { finalDamage: input.baseDamage };
    }
}

export const NODE_MANIFEST: NodeManifest = {
    type: 'CalculateDamageNode',
    name: 'Calculate Damage',
    category: 'RPG Combat',
    description: 'Calculates damage with weapon bonuses and crit multiplier.',
    ports: { /* ... */ },
    version: '1.0.0',
    author: 'Your Name'
};

NodeRegistry.register(NODE_MANIFEST, CalculateDamageNode);
```

**Barrel Export (src/nodes/index.ts):**
```typescript
export * from './CalculateDamageNode';
export * from './ApplyStatusEffectNode';
export * from './CheckCombatEndNode';
```

---

### Widget Integration

**Widgets must follow Widget Import Guidelines:**
- React functional component
- Accept `widgetId` prop
- Implement `WidgetManifest`
- Auto-register via `WidgetRegistry.register()`

**Example:**
```typescript
// src/widgets/HealthBarWidget.tsx
import React from 'react';
import { WidgetManifest } from '@gameforge/core/types/SelfManifest';
import { WidgetRegistry } from '@gameforge/core/services/WidgetRegistry';

interface HealthBarWidgetProps {
    widgetId: string;
    currentHealth?: number;
    maxHealth?: number;
}

export const HealthBarWidget: React.FC<HealthBarWidgetProps> = ({ 
    widgetId, 
    currentHealth = 75, 
    maxHealth = 100 
}) => {
    const percentage = (currentHealth / maxHealth) * 100;
    
    return (
        <div style={{ width: '100%', height: '20px', background: '#333' }}>
            <div style={{ 
                width: `${percentage}%`, 
                height: '100%', 
                background: 'linear-gradient(90deg, #00ff00, #ffff00, #ff0000)' 
            }} />
        </div>
    );
};

export const WIDGET_MANIFEST: WidgetManifest = {
    type: 'HealthBarWidget',
    name: 'Health Bar',
    category: 'RPG Combat',
    description: 'Visual health bar with gradient color based on health percentage.',
    properties: [
        { name: 'currentHealth', type: 'number', defaultValue: 75 },
        { name: 'maxHealth', type: 'number', defaultValue: 100 }
    ],
    version: '1.0.0',
    author: 'Your Name'
};

WidgetRegistry.register(WIDGET_MANIFEST, HealthBarWidget);
```

**Barrel Export (src/widgets/index.ts):**
```typescript
export * from './HealthBarWidget';
export * from './CombatLogWidget';
export * from './StatusEffectIconWidget';
```

---

### Function Integration

**Functions must follow Function Import Guidelines:**
- Contain internal node graph (`Graph` instance)
- Define external inputs/outputs
- Implement `execute()` method
- Create `FUNCTION_MANIFEST`
- Auto-register via `FunctionRegistry.register()`

**Example:**
```typescript
// src/functions/CombatRoundFunction.ts
import { Graph } from '@gameforge/core/graph/Graph';
import { FunctionManifest } from '@gameforge/core/types/SelfManifest';
import { FunctionRegistry } from '@gameforge/core/services/FunctionRegistry';
import { CalculateDamageNode } from '../nodes/CalculateDamageNode';
import { ApplyStatusEffectNode } from '../nodes/ApplyStatusEffectNode';

export class CombatRoundFunction {
    public graph: Graph;
    
    constructor() {
        this.graph = new Graph();
        this.buildInternalGraph();
    }
    
    private buildInternalGraph(): void {
        const calcDamageNode = new CalculateDamageNode(0, 0);
        const applyEffectNode = new ApplyStatusEffectNode(100, 0);
        
        this.graph.addNode(calcDamageNode);
        this.graph.addNode(applyEffectNode);
        
        this.graph.addConnection({
            fromNodeId: calcDamageNode.id,
            fromPortId: 'final_damage',
            toNodeId: applyEffectNode.id,
            toPortId: 'damage_in'
        });
    }
    
    execute(input: { attackerId: string, defenderId: string }) {
        // Execute internal graph
        // Return combat result
        return { success: true, damageDealt: 25 };
    }
}

export const FUNCTION_MANIFEST: FunctionManifest = {
    type: 'CombatRoundFunction',
    name: 'Combat Round',
    category: 'RPG Combat',
    description: 'Executes a complete combat round with damage calculation and status effects.',
    inputs: [
        { id: 'attacker_id', name: 'Attacker ID', dataType: 'string' },
        { id: 'defender_id', name: 'Defender ID', dataType: 'string' }
    ],
    outputs: [
        { id: 'success', name: 'Success', dataType: 'boolean' },
        { id: 'damage_dealt', name: 'Damage Dealt', dataType: 'number' }
    ],
    internalNodes: ['CalculateDamageNode', 'ApplyStatusEffectNode'],
    version: '1.0.0',
    author: 'Your Name'
};

FunctionRegistry.register(FUNCTION_MANIFEST, CombatRoundFunction);
```

**Barrel Export (src/functions/index.ts):**
```typescript
export * from './CombatRoundFunction';
```

---

## Manifest Schema

### Asset Package Manifest (package.json)

**Required Fields:**
```json
{
  "name": "@gameforge/rpg-combat-asset",
  "version": "1.0.0",
  "description": "Complete RPG combat system with damage calculation, status effects, and health management",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "author": "Your Name",
  "license": "MIT",
  "keywords": [
    "gameforge",
    "asset",
    "rpg",
    "combat",
    "damage",
    "health"
  ],
  "peerDependencies": {
    "@gameforge/core": "^1.0.0",
    "react": "^18.0.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "jest": "^29.0.0",
    "@testing-library/react": "^14.0.0"
  },
  "scripts": {
    "build": "tsc",
    "test": "jest",
    "lint": "eslint src/**/*.ts"
  },
  "gameforge": {
    "assetType": "package",
    "components": {
      "nodes": ["CalculateDamageNode", "ApplyStatusEffectNode", "CheckCombatEndNode"],
      "widgets": ["HealthBarWidget", "CombatLogWidget", "StatusEffectIconWidget"],
      "functions": ["CombatRoundFunction"]
    },
    "requiredDatabaseSchema": "src/schema/combat-schema.json",
    "configurableProperties": {
      "damageFormula": {
        "type": "string",
        "description": "Damage calculation formula",
        "default": "baseDamage * critMultiplier"
      },
      "maxHealth": {
        "type": "number",
        "description": "Maximum health value",
        "default": 100
      },
      "statusEffectsEnabled": {
        "type": "boolean",
        "description": "Enable status effects (poison, burn, etc.)",
        "default": true
      }
    }
  }
}
```

**Custom Fields (gameforge object):**
- `assetType`: "package" (always)
- `components`: Lists all nodes, widgets, functions
- `requiredDatabaseSchema`: Path to schema JSON file
- `configurableProperties`: Properties Template Admins can customize

---

### Component Barrel Export (src/index.ts)

**Main Entry Point:**
```typescript
// src/index.ts
export * from './nodes';
export * from './widgets';
export * from './functions';
export * from './types/CombatTypes';

// Re-export schema for database setup
export { default as CombatSchema } from './schema/combat-schema.json';
```

---

## Database Schema Integration

### Schema Definition (JSON)

**Example: combat-schema.json**
```json
{
  "schemaVersion": "1.0.0",
  "collections": [
    {
      "name": "COMBAT_ENTITIES",
      "description": "Stores combat-related entity data",
      "attributes": [
        {
          "key": "entityId",
          "type": "string",
          "size": 128,
          "required": true,
          "unique": true
        },
        {
          "key": "currentHealth",
          "type": "integer",
          "required": true,
          "default": 100
        },
        {
          "key": "maxHealth",
          "type": "integer",
          "required": true,
          "default": 100
        },
        {
          "key": "baseDamage",
          "type": "integer",
          "required": true,
          "default": 10
        },
        {
          "key": "armor",
          "type": "integer",
          "required": true,
          "default": 0
        }
      ],
      "indexes": [
        {
          "key": "entityId",
          "type": "unique",
          "orders": ["ASC"]
        }
      ]
    },
    {
      "name": "COMBAT_STATUS_EFFECTS",
      "description": "Stores active status effects on entities",
      "attributes": [
        {
          "key": "effectId",
          "type": "string",
          "size": 128,
          "required": true,
          "unique": true
        },
        {
          "key": "entityId",
          "type": "string",
          "size": 128,
          "required": true
        },
        {
          "key": "effectType",
          "type": "string",
          "size": 64,
          "required": true
        },
        {
          "key": "duration",
          "type": "integer",
          "required": true,
          "default": 3
        },
        {
          "key": "strength",
          "type": "integer",
          "required": true,
          "default": 1
        }
      ],
      "indexes": [
        {
          "key": "entityId",
          "type": "key",
          "orders": ["ASC"]
        },
        {
          "key": "effectType",
          "type": "key",
          "orders": ["ASC"]
        }
      ]
    }
  ],
  "relationships": [
    {
      "from": "COMBAT_STATUS_EFFECTS",
      "to": "COMBAT_ENTITIES",
      "type": "many-to-one",
      "foreignKey": "entityId"
    }
  ]
}
```

---

### Auto-Setup Script (Appwrite Integration)

**Schema Setup (runs on asset installation):**
```typescript
// src/schema/setup-combat-schema.ts
import { Databases } from 'appwrite';
import CombatSchema from './combat-schema.json';

export async function setupCombatSchema(databases: Databases, databaseId: string) {
    for (const collection of CombatSchema.collections) {
        try {
            // Create collection
            await databases.createCollection(
                databaseId,
                collection.name,
                collection.name,
                []
            );
            
            // Create attributes
            for (const attr of collection.attributes) {
                if (attr.type === 'string') {
                    await databases.createStringAttribute(
                        databaseId,
                        collection.name,
                        attr.key,
                        attr.size,
                        attr.required,
                        attr.default,
                        false
                    );
                } else if (attr.type === 'integer') {
                    await databases.createIntegerAttribute(
                        databaseId,
                        collection.name,
                        attr.key,
                        attr.required,
                        attr.min || 0,
                        attr.max || 999999,
                        attr.default,
                        false
                    );
                }
            }
            
            // Create indexes
            for (const index of collection.indexes) {
                await databases.createIndex(
                    databaseId,
                    collection.name,
                    index.key,
                    index.type,
                    [index.key],
                    index.orders
                );
            }
            
            console.log(`✅ Collection ${collection.name} created successfully`);
        } catch (error) {
            console.error(`❌ Error creating collection ${collection.name}:`, error);
        }
    }
}
```

**Usage (Template Admin workflow):**
```typescript
import { setupCombatSchema } from '@gameforge/rpg-combat-asset/schema';

// On asset installation
await setupCombatSchema(databases, 'my-project-db');
```

---

## Testing Requirements

### Minimum Requirements

1. **Unit Tests** (all nodes, widgets, functions)
2. **Integration Tests** (node → widget communication)
3. **Database Schema Tests** (schema setup, CRUD operations)
4. **End-to-End Tests** (complete workflows)

---

### Test Coverage Goals

- **Nodes:** > 80% coverage
- **Widgets:** > 70% coverage (UI tests optional)
- **Functions:** > 80% coverage
- **Schema:** 100% coverage (all collections, attributes)

---

### Test Template (Jest)

```typescript
// tests/CalculateDamageNode.test.ts
import { CalculateDamageNode } from '../src/nodes/CalculateDamageNode';

describe('CalculateDamageNode', () => {
    let node: CalculateDamageNode;
    
    beforeEach(() => {
        node = new CalculateDamageNode();
    });
    
    test('should calculate basic damage', () => {
        const result = node.execute({ baseDamage: 10, weaponDamage: 5 });
        expect(result.finalDamage).toBe(15);
    });
    
    test('should apply crit multiplier', () => {
        const result = node.execute({ baseDamage: 10, weaponDamage: 5, critMultiplier: 2 });
        expect(result.finalDamage).toBe(30);
    });
    
    test('should handle negative values', () => {
        const result = node.execute({ baseDamage: -10, weaponDamage: 5 });
        expect(result.finalDamage).toBeGreaterThanOrEqual(0);
    });
});
```

---

### Integration Test Example

```typescript
// tests/CombatSystem.integration.test.ts
import { CalculateDamageNode } from '../src/nodes/CalculateDamageNode';
import { HealthBarWidget } from '../src/widgets/HealthBarWidget';
import { EventBus } from '@gameforge/core/ecs/EventBus';

describe('Combat System Integration', () => {
    test('should update health bar when damage is dealt', (done) => {
        const node = new CalculateDamageNode();
        const eventBus = EventBus.getInstance();
        
        // Subscribe to damage event
        eventBus.subscribe(`node:value:${node.nodeId}`, (data) => {
            expect(data.finalDamage).toBe(25);
            done();
        });
        
        // Execute node
        node.execute({ baseDamage: 20, weaponDamage: 5 });
    });
});
```

---

## Submission Checklist

### Pre-Submission Criteria

- [ ] **Code Quality**
  - [ ] All code passes TypeScript compilation
  - [ ] No console.log() statements
  - [ ] All functions have TSDoc comments
  - [ ] No TODOs or FIXME comments
  - [ ] Error handling implemented
- [ ] **Testing**
  - [ ] Unit tests written (> 80% coverage)
  - [ ] Integration tests written
  - [ ] All tests pass (`npm test`)
  - [ ] Database schema tested
- [ ] **Documentation**
  - [ ] README.md complete
  - [ ] API-REFERENCE.md complete
  - [ ] USAGE-GUIDE.md with examples
  - [ ] CHANGELOG.md
- [ ] **Package**
  - [ ] package.json complete with gameforge metadata
  - [ ] TypeScript config valid
  - [ ] Build script works (`npm run build`)
  - [ ] All barrel exports correct
- [ ] **Schema**
  - [ ] Database schema JSON valid
  - [ ] Auto-setup script tested
  - [ ] All collections, attributes, indexes defined

---

### Submission Process (GitHub PR)

1. **Fork Repository:** Fork `gameforge-studio` on GitHub
2. **Create Branch:** `git checkout -b feature/rpg-combat-asset`
3. **Implement Asset:** Write all components, tests, docs
4. **Run Tests:** `npm test` (all tests must pass)
5. **Build:** `npm run build` (no TypeScript errors)
6. **Commit:** `git commit -m "Add RPG Combat Asset with damage, health, status effects"`
7. **Push:** `git push origin feature/rpg-combat-asset`
8. **Create PR:** Submit Pull Request with:
   - Description of asset functionality
   - Component list (nodes, widgets, functions)
   - Usage examples
   - Screenshots/videos (if applicable)
   - Test results
9. **Code Review:** GameForge Studio team reviews code
10. **Approval:** PR merged → Asset available in Marketplace

---

## Examples & Templates

### Example 1: Simple Stat System Asset

**Components:**
- 1 Node: `CalculateStatNode`
- 1 Widget: `StatDisplayWidget`
- 1 Schema: `stats-schema.json`

**Complexity:** Simple (200 lines total)

---

### Example 2: Inventory System Asset

**Components:**
- 8 Nodes: `AddItemNode`, `RemoveItemNode`, `GetItemNode`, etc.
- 4 Widgets: `InventoryGridWidget`, `ItemTooltipWidget`, etc.
- 1 Function: `TransferItemFunction`
- 1 Schema: `inventory-schema.json`

**Complexity:** Medium (1500 lines total)

---

### Example 3: RPG Combat System Asset

**Components:**
- 10 Nodes: `CalculateDamageNode`, `ApplyStatusEffectNode`, etc.
- 6 Widgets: `HealthBarWidget`, `CombatLogWidget`, etc.
- 3 Functions: `CombatRoundFunction`, `ApplyDamageWithEffectsFunction`, etc.
- 2 Schemas: `combat-schema.json`, `status-effects-schema.json`

**Complexity:** Complex (3000+ lines total)

---

## FAQ

### Q1: Can assets depend on other assets?

**A:** Yes! Declare dependencies in `peerDependencies`. Example:
```json
{
  "peerDependencies": {
    "@gameforge/inventory-system": "^1.0.0"
  }
}
```

---

### Q2: How do I test my asset locally?

**A:** Link asset package to local GameForge Studio:
```bash
cd my-rpg-combat-asset
npm link

cd ../gameforge-studio
npm link @gameforge/rpg-combat-asset
```

---

### Q3: Can assets have external dependencies?

**A:** Yes, but keep them minimal. Declare all dependencies in `peerDependencies`. Avoid large libraries (> 500 KB).

---

### Q4: How do I version my asset?

**A:** Use semantic versioning:
- `1.0.0` = Initial release
- `1.1.0` = New feature (backward compatible)
- `2.0.0` = Breaking change (schema changes, API changes)

---

### Q5: Can assets have paid/premium features?

**A:** Yes! Use feature flags:
```json
{
  "gameforge": {
    "premiumFeatures": {
      "advancedStatusEffects": {
        "enabled": false,
        "requiresLicense": true
      }
    }
  }
}
```

---

### Q6: How do I handle asset updates?

**A:** Provide migration scripts:
```typescript
// migrations/1.0.0-to-1.1.0.ts
export async function migrate(databases, databaseId) {
    // Add new attribute to existing collection
    await databases.createStringAttribute(
        databaseId,
        'COMBAT_ENTITIES',
        'newAttribute',
        128,
        false
    );
}
```

---

### Q7: Can assets include custom CSS?

**A:** Yes! Include CSS files in package:
```typescript
// src/widgets/HealthBarWidget.tsx
import './HealthBarWidget.css';
```

---

### Q8: How do I handle asset conflicts?

**A:** Use unique prefixes for all IDs:
```typescript
const NODE_MANIFEST = {
    type: 'RPGCombat_CalculateDamageNode', // Prefix: RPGCombat_
    // ...
};
```

---

### Q9: Can assets access external APIs?

**A:** Yes, but use environment variables for API keys:
```typescript
const apiKey = process.env.GAMEFORGE_COMBAT_API_KEY;
```

---

### Q10: How do I monetize my asset?

**A:** Submit to GameForge Marketplace. Set price in marketplace dashboard. GameForge handles payments, you receive revenue share.

---

## Support & Resources

### Documentation
- **Widget Import Guidelines:** `docs/import/WIDGET_IMPORT_GUIDELINES.md`
- **Node Import Guidelines:** `docs/import/NODE_IMPORT_GUIDELINES.md`
- **Function Import Guidelines:** `docs/import/FUNCTION_IMPORT_GUIDELINES.md`
- **External Developer Guide:** `docs/import/EXTERNAL_DEVELOPER_GUIDE.md`

### Community
- **GitHub:** https://github.com/gameforge-studio/gameforge-studio
- **Discord:** https://discord.gg/gameforge-studio
- **Forum:** https://forum.gameforge-studio.com
- **Marketplace:** https://marketplace.gameforge-studio.com

### API Reference
- **Core API:** https://docs.gameforge-studio.com/api/core
- **Asset API:** https://docs.gameforge-studio.com/api/asset
- **Database API:** https://docs.gameforge-studio.com/api/database

---

**Version History:**
- 1.0.0 (2025-11-18): Initial release

**License:** MIT

---

For questions or support, contact: support@gameforge-studio.com
