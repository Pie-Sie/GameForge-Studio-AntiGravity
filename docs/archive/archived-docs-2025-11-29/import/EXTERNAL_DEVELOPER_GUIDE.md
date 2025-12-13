# External Developer Guide

**Version:** 1.0.0  
**Date:** 2025-11-18  
**For:** External Developers (Asset Creators)

---

## 🎯 Welcome to GameForge Studio

GameForge Studio is a **No-Code Mod Creation Platform** that enables external developers to create **Assets** (Nodes, Widgets, Functions, complete systems) that Template Admins can use to build Mods. This guide is your **entry point** to the GameForge ecosystem.

---

## 📚 Table of Contents

1. [Quick Start (5 Minutes)](#quick-start-5-minutes)
2. [Asset Types Overview](#asset-types-overview)
3. [Development Workflow](#development-workflow)
4. [Sandbox Environment Setup](#sandbox-environment-setup)
5. [Submission Process](#submission-process)
6. [Best Practices](#best-practices)
7. [FAQ (Comprehensive)](#faq-comprehensive)
8. [Community & Support](#community--support)
9. [Troubleshooting](#troubleshooting)

---

## Quick Start (5 Minutes)

### Step 1: Clone Template Repository

```bash
# Clone GameForge Asset Template
git clone https://github.com/gameforge-studio/asset-template.git my-first-asset
cd my-first-asset

# Install dependencies
npm install
```

---

### Step 2: Create Your First Widget

**File:** `src/widgets/MyFirstWidget.tsx`

```typescript
import React from 'react';
import { WidgetManifest } from '@gameforge/core/types/SelfManifest';
import { WidgetRegistry } from '@gameforge/core/services/WidgetRegistry';

interface MyFirstWidgetProps {
    widgetId: string;
    label?: string;
}

export const MyFirstWidget: React.FC<MyFirstWidgetProps> = ({ 
    widgetId, 
    label = 'Hello GameForge!' 
}) => {
    return (
        <div style={{ padding: '10px', background: '#2196F3', color: 'white' }}>
            {label}
        </div>
    );
};

export const WIDGET_MANIFEST: WidgetManifest = {
    type: 'MyFirstWidget',
    name: 'My First Widget',
    category: 'Examples',
    description: 'A simple widget that displays text.',
    properties: [
        { name: 'label', type: 'string', defaultValue: 'Hello GameForge!' }
    ],
    version: '1.0.0',
    author: 'Your Name'
};

WidgetRegistry.register(WIDGET_MANIFEST, MyFirstWidget);
```

---

### Step 3: Test Locally

```bash
# Start development server
npm run dev

# Open browser
# Navigate to: http://localhost:3000
# Find your widget in Widget Library
# Drag onto UI Editor canvas
```

---

### Step 4: Write Unit Test

**File:** `src/tests/MyFirstWidget.test.tsx`

```typescript
import { render, screen } from '@testing-library/react';
import { MyFirstWidget } from '../widgets/MyFirstWidget';

test('should render label', () => {
    render(<MyFirstWidget widgetId="test-widget" label="Test Label" />);
    expect(screen.getByText('Test Label')).toBeInTheDocument();
});
```

```bash
# Run tests
npm test
```

---

### Step 5: Submit to Marketplace

```bash
# Build production bundle
npm run build

# Create GitHub Pull Request (see Submission Process section)
git checkout -b feature/my-first-widget
git add .
git commit -m "Add MyFirstWidget"
git push origin feature/my-first-widget
```

**Done!** Your widget is ready for review. The GameForge team will review and merge if approved.

---

## Asset Types Overview

### 1. **Widgets** (UI Components)

**Purpose:** Visual components that Template Admins place in their Mod UIs.

**Examples:**
- Button, Label, Image
- HealthBar, ManaBar, XPBar
- InventorySlot, QuestLog, ChatBox

**Complexity:** Simple-Medium (50-300 lines)

**Documentation:** [Widget Import Guidelines](./WIDGET_IMPORT_GUIDELINES.md)

**Use Cases:**
- Display data from Nodes (read-only)
- Trigger Node actions (buttons)
- User input (forms, sliders)

---

### 2. **Nodes** (Logic Units)

**Purpose:** Atomic logic operations that Template Admins connect in Logic Graphs.

**Examples:**
- Math: AddNode, MultiplyNode, ClampNode
- Data: CounterNode, GetEntityNode, SetValueNode
- Game Logic: CalculateDamageNode, QuestCompletionNode

**Complexity:** Simple-Complex (50-300 lines)

**Documentation:** [Node Import Guidelines](./NODE_IMPORT_GUIDELINES.md)

**Use Cases:**
- Calculations (damage, stats, percentages)
- State management (counters, toggles)
- Data retrieval/modification (database queries)

---

### 3. **Functions** (Composite Logic)

**Purpose:** Internal node graphs that encapsulate multi-step logic.

**Examples:**
- CalculateDamageFunction (AddNode → MultiplyNode → ClampNode)
- QuestCompletionFunction (GetQuestNode → IfElseNode → UpdateQuestNode)
- CombatRoundFunction (10+ nodes for complete combat system)

**Complexity:** Medium-Complex (100-500+ lines)

**Documentation:** [Function Import Guidelines](./FUNCTION_IMPORT_GUIDELINES.md)

**Use Cases:**
- Complex calculations (multi-step formulas)
- Branching logic (if/else, loops)
- Game systems (combat, crafting, quests)

---

### 4. **Asset Packages** (Complete Systems)

**Purpose:** Complete systems with Nodes + Widgets + Functions + Database Schema.

**Examples:**
- RPG Combat System (damage, health, status effects)
- Inventory System (items, slots, stacking)
- Quest System (objectives, rewards, completion)
- Pet System (feeding, happiness, evolution)

**Complexity:** Complex (1000-5000+ lines)

**Documentation:** [Asset Import Guidelines](./ASSET_IMPORT_GUIDELINES.md)

**Use Cases:**
- Complete gameplay mechanics
- Full-featured systems
- Marketplace-ready products

---

## Asset Comparison Table

| Aspect | Widget | Node | Function | Asset Package |
|--------|--------|------|----------|---------------|
| **Purpose** | UI Component | Logic Unit | Composite Logic | Complete System |
| **Complexity** | Simple-Medium | Simple-Complex | Medium-Complex | Complex |
| **Lines of Code** | 50-300 | 50-300 | 100-500+ | 1000-5000+ |
| **Testing** | UI Tests | Unit Tests | Unit + Integration | Unit + Integration + E2E |
| **Documentation** | Manifest + README | Manifest + README | Manifest + README + Graph Diagram | Full Docs (API, Usage, Examples) |
| **Submission Time** | 1-2 days | 1-3 days | 2-5 days | 1-2 weeks |
| **Revenue Potential** | Low | Low-Medium | Medium | High |

---

## Development Workflow

### Phase 1: Design & Planning

**Step 1: Define Use Case**
- What problem does your asset solve?
- Who is the target audience? (Template Admins building which type of Mod?)
- What are the core features?

**Example:**
```
Asset: HealthBar Widget
Problem: Template Admins need visual health display
Target: RPG/Combat Mods
Core Features:
- Display current/max health
- Color gradient (green → yellow → red)
- Node integration (updates on health changes)
```

---

**Step 2: Check Existing Assets**
- Search GameForge Asset Registry (https://registry.gameforge-studio.com)
- Avoid duplicates! Improve existing assets instead of creating new ones.

```bash
# Search for existing assets
curl https://registry.gameforge-studio.com/api/search?q=health+bar
```

---

**Step 3: Design Interface**

**For Widgets:**
- What properties does it have? (label, color, size, etc.)
- What events does it trigger? (onClick, onHover, etc.)
- What nodes does it integrate with?

**For Nodes:**
- What inputs/outputs? (ports)
- What calculation/logic?
- What EventBus events does it publish/subscribe?

**For Functions:**
- What external inputs/outputs?
- What internal nodes are needed?
- What is the execution flow?

---

### Phase 2: Implementation

**Step 1: Setup Development Environment**

```bash
# Clone template
git clone https://github.com/gameforge-studio/asset-template.git my-asset
cd my-asset

# Install dependencies
npm install

# Start dev server
npm run dev
```

---

**Step 2: Implement Component**

**Follow Guidelines:**
- [Widget Import Guidelines](./WIDGET_IMPORT_GUIDELINES.md) for Widgets
- [Node Import Guidelines](./NODE_IMPORT_GUIDELINES.md) for Nodes
- [Function Import Guidelines](./FUNCTION_IMPORT_GUIDELINES.md) for Functions
- [Asset Import Guidelines](./ASSET_IMPORT_GUIDELINES.md) for Asset Packages

**Code Quality Standards:**
- TypeScript strict mode enabled
- TSDoc comments for all classes/methods
- Error handling (try/catch blocks)
- Input validation
- No console.log() in production code

---

**Step 3: Write Tests**

**Minimum Requirements:**
- Unit tests for all logic
- Integration tests for EventBus communication
- Widget tests (if applicable)

```bash
# Run tests
npm test

# Check coverage
npm run test:coverage
```

**Coverage Goals:**
- Nodes: > 80%
- Widgets: > 70%
- Functions: > 80%

---

**Step 4: Write Documentation**

**Required Files:**
- `README.md`: Overview, installation, usage examples
- `API-REFERENCE.md`: Detailed API documentation (for complex assets)
- `CHANGELOG.md`: Version history

**README Template:**
```markdown
# Asset Name

## Overview
[1-2 sentence description]

## Installation
```bash
npm install @gameforge/your-asset
```

## Usage
[Code examples]

## API
[Link to API-REFERENCE.md]

## License
MIT
```

---

### Phase 3: Testing & Validation

**Step 1: Local Testing**

```bash
# Link asset to GameForge Studio
npm link

cd ../gameforge-studio
npm link @gameforge/your-asset

# Test in real environment
npm run dev
```

**Manual Testing Checklist:**
- [ ] Asset appears in Library (Widget/Node/Function)
- [ ] Properties render in Inspector
- [ ] EventBus communication works
- [ ] Database operations work (if applicable)
- [ ] No console errors
- [ ] Performance acceptable (< 16ms render time for widgets)

---

**Step 2: Automated Testing**

```bash
# Run all tests
npm test

# Run linter
npm run lint

# Build production bundle
npm run build
```

**Pre-Submission Checklist:**
- [ ] All tests passing
- [ ] No linter errors
- [ ] Build successful (no TypeScript errors)
- [ ] Documentation complete
- [ ] CHANGELOG.md updated

---

### Phase 4: Submission & Review

**Step 1: Create GitHub Pull Request**

```bash
git checkout -b feature/your-asset-name
git add .
git commit -m "Add [Asset Name] with [features]"
git push origin feature/your-asset-name
```

**PR Description Template:**
```markdown
## Asset Name
[Name]

## Asset Type
[Widget / Node / Function / Asset Package]

## Description
[Detailed description of functionality]

## Components
- Widgets: [list]
- Nodes: [list]
- Functions: [list]

## Use Cases
[3-5 use cases]

## Screenshots/Videos
[Attach screenshots or video demo]

## Testing
- Unit Tests: [X/Y passing]
- Integration Tests: [X/Y passing]
- Manual Tests: [Completed]

## Documentation
- [x] README.md
- [x] API-REFERENCE.md (if complex)
- [x] CHANGELOG.md

## Checklist
- [x] All tests passing
- [x] No TypeScript errors
- [x] Documentation complete
- [x] Code reviewed (self-review)
```

---

**Step 2: Code Review**

**Review Timeline:**
- Simple assets (Widgets/Nodes): 1-3 days
- Complex assets (Functions/Packages): 3-7 days

**Review Criteria:**
- Code quality (TypeScript, error handling, comments)
- Test coverage (> 80% for logic, > 70% for UI)
- Documentation completeness
- Performance (no memory leaks, efficient rendering)
- Architecture (follows GameForge patterns)

**Common Feedback:**
- "Add error handling for edge case X"
- "Increase test coverage for method Y"
- "Improve TSDoc comments for class Z"
- "Refactor method A for better readability"

---

**Step 3: Approval & Merge**

**If Approved:**
- PR merged to `main` branch
- Asset auto-deployed to Marketplace
- Asset available for Template Admins

**If Changes Requested:**
- Address feedback
- Update PR
- Re-submit for review

---

### Phase 5: Maintenance & Updates

**Versioning:**
- `1.0.0` = Initial release
- `1.1.0` = New feature (backward compatible)
- `1.0.1` = Bug fix
- `2.0.0` = Breaking change

**Update Workflow:**
```bash
# Create update branch
git checkout -b update/your-asset-v1.1.0

# Implement changes
# Update CHANGELOG.md
# Update version in package.json

# Submit PR
git commit -m "Update [Asset] to v1.1.0: [feature description]"
git push origin update/your-asset-v1.1.0
```

---

## Sandbox Environment Setup

### Local Development Environment

**Prerequisites:**
- Node.js 18+ (https://nodejs.org/)
- Git (https://git-scm.com/)
- VS Code (https://code.visualstudio.com/) recommended

**Setup:**
```bash
# Clone GameForge Studio
git clone https://github.com/gameforge-studio/gameforge-studio.git
cd gameforge-studio

# Install dependencies
npm install

# Start dev server
npm run dev
```

**Hot Reload:**
- Changes to widgets/nodes auto-reload
- No need to restart server

---

### Testing Playground

**File:** `src/dev/TestPlayground.tsx`

```typescript
// Quick testing area for your asset
import React from 'react';
import { MyFirstWidget } from './widgets/MyFirstWidget';

export const TestPlayground: React.FC = () => {
    return (
        <div>
            <h1>Test Playground</h1>
            <MyFirstWidget widgetId="test" label="Testing..." />
        </div>
    );
};
```

**Access:** http://localhost:3000/playground

---

### Debugging Tools

**Browser DevTools:**
- Console: Check for EventBus events
- React DevTools: Inspect component props/state
- Network: Check API calls (if applicable)

**VS Code Extensions:**
- ESLint (code quality)
- Prettier (code formatting)
- Jest (test runner)
- TypeScript (type checking)

---

## Submission Process

### GitHub Pull Request Workflow

**Step 1: Fork Repository**
```bash
# Fork on GitHub: https://github.com/gameforge-studio/gameforge-studio
# Clone your fork
git clone https://github.com/YOUR_USERNAME/gameforge-studio.git
cd gameforge-studio

# Add upstream remote
git remote add upstream https://github.com/gameforge-studio/gameforge-studio.git
```

---

**Step 2: Create Feature Branch**
```bash
git checkout -b feature/your-asset-name
```

**Branch Naming Convention:**
- `feature/widget-name` (for widgets)
- `feature/node-name` (for nodes)
- `feature/function-name` (for functions)
- `feature/asset-package-name` (for asset packages)

---

**Step 3: Implement & Test**
```bash
# Make changes
# Run tests
npm test

# Build
npm run build
```

---

**Step 4: Commit Changes**
```bash
git add .
git commit -m "Add [Asset Name] with [feature description]

- Feature 1
- Feature 2
- Tests added
- Documentation complete
"
```

**Commit Message Guidelines:**
- First line: Short summary (50 chars max)
- Body: Detailed description with bullet points
- Include test status ("All tests passing")

---

**Step 5: Push & Create PR**
```bash
git push origin feature/your-asset-name
```

**On GitHub:**
1. Navigate to your fork
2. Click "Compare & pull request"
3. Fill out PR template (description, screenshots, checklist)
4. Click "Create pull request"

---

**Step 6: Wait for Review**
- GitHub Actions will run automated tests
- Reviewer will leave feedback
- Address feedback and update PR

---

**Step 7: Merge & Deploy**
- Once approved, maintainer merges PR
- Asset auto-deploys to Marketplace
- Asset available for Template Admins within 24 hours

---

## Best Practices

### Code Quality

1. **TypeScript Strict Mode**
```typescript
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

2. **TSDoc Comments**
```typescript
/**
 * Calculates damage with weapon bonus and crit multiplier.
 * @param input - Input parameters
 * @param input.baseDamage - Character base damage
 * @param input.weaponDamage - Weapon damage bonus
 * @param input.critMultiplier - Critical hit multiplier
 * @returns Calculated damage value
 */
execute(input: DamageInput): DamageOutput {
    // ...
}
```

3. **Error Handling**
```typescript
execute(input: DamageInput): DamageOutput {
    try {
        if (input.baseDamage < 0) {
            throw new Error('baseDamage cannot be negative');
        }
        // ... calculation logic
        return { finalDamage: result };
    } catch (error) {
        console.error('[CalculateDamageNode] Error:', error);
        return { finalDamage: 0 }; // Safe default
    }
}
```

---

### Testing

1. **Unit Tests for All Logic**
```typescript
test('should calculate damage correctly', () => {
    const node = new CalculateDamageNode();
    const result = node.execute({ baseDamage: 10, weaponDamage: 5, critMultiplier: 2 });
    expect(result.finalDamage).toBe(30);
});
```

2. **Test Edge Cases**
```typescript
test('should handle negative values', () => {
    const node = new CalculateDamageNode();
    const result = node.execute({ baseDamage: -10, weaponDamage: 5, critMultiplier: 1 });
    expect(result.finalDamage).toBeGreaterThanOrEqual(0);
});
```

3. **Test EventBus Integration**
```typescript
test('should publish EventBus event on calculation', (done) => {
    const node = new CalculateDamageNode();
    const eventBus = EventBus.getInstance();
    
    eventBus.subscribe(`node:value:${node.nodeId}`, (data) => {
        expect(data.finalDamage).toBe(15);
        done();
    });
    
    node.execute({ baseDamage: 10, weaponDamage: 5, critMultiplier: 1 });
});
```

---

### Documentation

1. **README with Usage Examples**
```markdown
## Usage

### Basic Example
```typescript
import { CalculateDamageNode } from '@gameforge/rpg-combat-asset';

const node = new CalculateDamageNode();
const result = node.execute({ baseDamage: 10, weaponDamage: 5, critMultiplier: 2 });
console.log(result.finalDamage); // 30
```

### Integration with Widget
[Code example showing node → widget communication]
```

2. **API Reference**
```markdown
## API Reference

### CalculateDamageNode

#### Constructor
`new CalculateDamageNode(x?: number, y?: number)`

#### Methods
- `execute(input: DamageInput): DamageOutput`
  - Parameters:
    - `input.baseDamage` (number): Character base damage
    - `input.weaponDamage` (number): Weapon damage bonus
    - `input.critMultiplier` (number): Critical hit multiplier
  - Returns: `{ finalDamage: number }`
```

---

### Performance

1. **Avoid Memory Leaks**
```typescript
// Cleanup EventBus subscriptions
cleanup(): void {
    const eventBus = EventBus.getInstance();
    eventBus.unsubscribe(`node:calculate:${this.nodeId}`);
}
```

2. **Optimize Rendering (Widgets)**
```typescript
// Use React.memo for expensive components
export const HealthBarWidget = React.memo<HealthBarWidgetProps>(({ widgetId, health }) => {
    // ... render logic
});
```

3. **Debounce Expensive Operations**
```typescript
import { debounce } from 'lodash';

const debouncedCalculate = debounce(() => {
    // Expensive calculation
}, 300);
```

---

### Security

1. **Validate Inputs**
```typescript
execute(input: DamageInput): DamageOutput {
    if (typeof input.baseDamage !== 'number' || input.baseDamage < 0) {
        throw new Error('Invalid baseDamage');
    }
    // ... rest of logic
}
```

2. **Sanitize User Input (Widgets)**
```typescript
import DOMPurify from 'dompurify';

const sanitizedLabel = DOMPurify.sanitize(props.label);
```

3. **Avoid Direct Database Access**
```typescript
// ❌ BAD: Direct database access
const result = await appwrite.databases.getDocument(...);

// ✅ GOOD: Use EntityManager service
const result = await EntityManager.getInstance().getEntity(entityId);
```

---

## FAQ (Comprehensive)

### General

**Q1: Do I need to know React to create assets?**
**A:** Only for Widgets. Nodes and Functions are pure TypeScript (no React).

**Q2: Can I create assets in JavaScript instead of TypeScript?**
**A:** No. TypeScript is required for type safety and IntelliSense.

**Q3: How long does it take to create an asset?**
**A:** Simple Widget/Node: 1-2 days. Function: 2-5 days. Asset Package: 1-2 weeks.

**Q4: Can I sell my assets?**
**A:** Yes! Submit to GameForge Marketplace. You set the price, GameForge handles payments.

**Q5: What's the revenue split?**
**A:** 70% for developer, 30% for GameForge (covers hosting, payment processing, support).

---

### Development

**Q6: Can I use external libraries (lodash, moment, etc.)?**
**A:** Yes, but declare them as `peerDependencies` in `package.json`. Keep bundle size < 500 KB.

**Q7: Can I create assets that depend on other assets?**
**A:** Yes! Declare dependency in `peerDependencies`:
```json
{
  "peerDependencies": {
    "@gameforge/inventory-system": "^1.0.0"
  }
}
```

**Q8: How do I test my asset in a real Mod?**
**A:** Link your asset locally, create a test Mod in GameForge Studio, import your asset.

**Q9: Can I create assets with custom backends (Node.js servers)?**
**A:** No. Assets must be frontend-only (React + TypeScript). Use Appwrite for database operations.

**Q10: Can I access native APIs (filesystem, camera, etc.)?**
**A:** Only if running in Electron (Launcher). Web version has limited access due to browser security.

---

### Testing

**Q11: What test framework should I use?**
**A:** Jest (default in template). React Testing Library for widget tests.

**Q12: How do I test EventBus communication?**
**A:** Subscribe to events in test, assert on received data. See [Node Import Guidelines](./NODE_IMPORT_GUIDELINES.md) for examples.

**Q13: Do I need to write integration tests?**
**A:** Recommended for complex assets (Functions, Asset Packages). Not required for simple Widgets/Nodes.

**Q14: How do I test database operations?**
**A:** Use Appwrite test database or mock database responses.

**Q15: What's the minimum test coverage?**
**A:** > 80% for Nodes/Functions, > 70% for Widgets.

---

### Submission

**Q16: How long does PR review take?**
**A:** 1-3 days for simple assets, 3-7 days for complex assets.

**Q17: What if my PR is rejected?**
**A:** Reviewer provides feedback. Address feedback and re-submit.

**Q18: Can I submit multiple assets at once?**
**A:** Yes, but create separate PRs for each asset (easier to review).

**Q19: Can I update my asset after it's published?**
**A:** Yes! Create new PR with version bump (1.0.0 → 1.1.0).

**Q20: How do I handle breaking changes?**
**A:** Bump major version (1.x.x → 2.0.0). Provide migration guide in CHANGELOG.md.

---

## Community & Support

### Documentation Resources

- **Widget Import Guidelines:** [WIDGET_IMPORT_GUIDELINES.md](./WIDGET_IMPORT_GUIDELINES.md)
- **Node Import Guidelines:** [NODE_IMPORT_GUIDELINES.md](./NODE_IMPORT_GUIDELINES.md)
- **Function Import Guidelines:** [FUNCTION_IMPORT_GUIDELINES.md](./FUNCTION_IMPORT_GUIDELINES.md)
- **Asset Import Guidelines:** [ASSET_IMPORT_GUIDELINES.md](./ASSET_IMPORT_GUIDELINES.md)

### Community Channels

- **GitHub:** https://github.com/gameforge-studio/gameforge-studio
- **Discord:** https://discord.gg/gameforge-studio (Live chat, Q&A)
- **Forum:** https://forum.gameforge-studio.com (Discussions, feature requests)
- **Reddit:** https://reddit.com/r/gameforge_studio (Community discussions)
- **Twitter:** https://twitter.com/gameforge_studio (News, updates)

### API Reference

- **Core API:** https://docs.gameforge-studio.com/api/core
- **EventBus API:** https://docs.gameforge-studio.com/api/eventbus
- **Registry APIs:** https://docs.gameforge-studio.com/api/registries
- **Database API:** https://docs.gameforge-studio.com/api/database

### Support Channels

- **Email:** support@gameforge-studio.com (Technical support)
- **Discord Support Channel:** #dev-support (Community help)
- **Office Hours:** Every Friday 3-5 PM UTC on Discord (Live Q&A with core team)

---

## Troubleshooting

### Common Issues

#### Issue 1: Widget Not Appearing in Library

**Symptoms:** Widget code looks correct but doesn't show in Widget Library.

**Causes:**
- Manifest not exported
- WidgetRegistry.register() not called
- TypeScript compilation errors

**Solutions:**
```typescript
// 1. Ensure manifest is exported
export const WIDGET_MANIFEST: WidgetManifest = { /* ... */ };

// 2. Ensure auto-registration is called
WidgetRegistry.register(WIDGET_MANIFEST, MyWidget);

// 3. Check for TypeScript errors
npm run build
```

---

#### Issue 2: EventBus Events Not Received

**Symptoms:** Node publishes event, Widget doesn't receive it.

**Causes:**
- Incorrect event name
- Event published before subscription
- nodeId mismatch

**Solutions:**
```typescript
// Node: Publish with nodeId
EventBus.getInstance().publish(`node:value:${this.nodeId}`, { value: 10 });

// Widget: Subscribe with same nodeId
EventBus.getInstance().subscribe(`node:value:${nodeId}`, (data) => {
    console.log('Received:', data.value);
});

// Debug: Log event names
console.log(`Publishing to: node:value:${this.nodeId}`);
console.log(`Subscribing to: node:value:${nodeId}`);
```

---

#### Issue 3: TypeScript Compilation Errors

**Symptoms:** `npm run build` fails with type errors.

**Causes:**
- Missing type definitions
- Incorrect import paths
- Type mismatches

**Solutions:**
```bash
# 1. Install missing type definitions
npm install --save-dev @types/react @types/node

# 2. Check import paths
# ✅ CORRECT:
import { NodeBase } from '@gameforge/core/graph/NodeBase';

# ❌ INCORRECT:
import { NodeBase } from '../NodeBase'; // Relative paths don't work for external packages

# 3. Fix type mismatches
# Use explicit types instead of 'any'
function calculate(value: number): number { // Not: value: any
    return value * 2;
}
```

---

#### Issue 4: Tests Failing

**Symptoms:** `npm test` fails.

**Causes:**
- Missing test setup
- EventBus not cleaned up between tests
- Async issues

**Solutions:**
```typescript
// 1. Proper test setup
beforeEach(() => {
    // Reset EventBus
    EventBus.getInstance().clear();
});

afterEach(() => {
    // Cleanup
});

// 2. Async test handling
test('should publish event', (done) => {
    EventBus.getInstance().subscribe('test-event', (data) => {
        expect(data.value).toBe(10);
        done(); // Signal test completion
    });
    
    EventBus.getInstance().publish('test-event', { value: 10 });
});

// 3. Use async/await for async logic
test('should fetch data', async () => {
    const result = await fetchData();
    expect(result).toBeDefined();
});
```

---

#### Issue 5: Performance Issues (Slow Rendering)

**Symptoms:** Widget lags, high CPU usage.

**Causes:**
- Expensive calculations in render
- Missing React.memo
- Too many re-renders

**Solutions:**
```typescript
// 1. Use React.memo
export const MyWidget = React.memo<MyWidgetProps>(({ widgetId, data }) => {
    // ... render logic
});

// 2. Memoize expensive calculations
const expensiveValue = useMemo(() => {
    return calculateExpensiveValue(data);
}, [data]);

// 3. Debounce updates
const debouncedUpdate = useMemo(
    () => debounce((value) => setValue(value), 300),
    []
);
```

---

### Getting Help

**Before Asking:**
1. Check this guide (FAQ section)
2. Search GitHub Issues (https://github.com/gameforge-studio/gameforge-studio/issues)
3. Search Discord history (#dev-support channel)

**When Asking:**
1. Provide clear description of issue
2. Include code snippet (minimal reproducible example)
3. Include error messages (full stack trace)
4. Include environment info (Node version, OS, browser)
5. Include steps to reproduce

**Example Help Request (Good):**
```
**Issue:** Widget not appearing in Library

**Code:**
[Paste widget code snippet]

**Error:**
[Paste TypeScript error or console error]

**Environment:**
- Node: v18.12.0
- OS: Windows 10
- Browser: Chrome 120

**Steps to Reproduce:**
1. Created widget file at src/widgets/MyWidget.tsx
2. Ran npm run build (no errors)
3. Started dev server
4. Widget not visible in Library

**What I've Tried:**
- Checked manifest export
- Verified WidgetRegistry.register() is called
- Checked browser console (no errors)
```

---

## 🎉 Ready to Start?

**Next Steps:**

1. **Read Guidelines:**
   - [Widget Import Guidelines](./WIDGET_IMPORT_GUIDELINES.md)
   - [Node Import Guidelines](./NODE_IMPORT_GUIDELINES.md)
   - [Function Import Guidelines](./FUNCTION_IMPORT_GUIDELINES.md)
   - [Asset Import Guidelines](./ASSET_IMPORT_GUIDELINES.md)

2. **Clone Template:**
   ```bash
   git clone https://github.com/gameforge-studio/asset-template.git my-first-asset
   cd my-first-asset
   npm install
   npm run dev
   ```

3. **Join Community:**
   - Discord: https://discord.gg/gameforge-studio
   - Forum: https://forum.gameforge-studio.com

4. **Build Your First Asset:**
   - Start with a simple Widget
   - Follow Quick Start guide (above)
   - Submit to Marketplace

---

**Version History:**
- 1.0.0 (2025-11-18): Initial release

**License:** MIT

---

For questions or support, contact: support@gameforge-studio.com

**Welcome to the GameForge community! 🚀**
