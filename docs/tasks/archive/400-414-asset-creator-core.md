# Tasks 400-414: Asset Creator Core (Kompakt-Format)

## Task 400: AssetCreatorApp - Main Application
**Zeit:** 16-18h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** Phase 1 Complete

### Features:
- Main UI Framework (Asset Creator Studio)
- Project Management (New, Load, Save)
- Asset Type Selection (Node, Widget, Template, Schema)
- Preview Panel (Live Preview)
- Asset Validation (completeness check)
- Export to ZIP (Package Asset)
- Import from ZIP (Load Asset)
- EventBus Integration

### UI Layout:
- **Left:** Asset Tree (all assets in project)
- **Center:** Editor Panel (Node/Widget/Template Editor)
- **Right:** Preview Panel + Properties
- **Bottom:** Validation Errors + Export Options

### Types:
```typescript
interface AssetProject {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  assets: Asset[];
  dependencies: string[]; // Other asset project IDs
  metadata?: Record<string, any>;
}

interface Asset {
  id: string;
  type: 'node' | 'widget' | 'template' | 'schema';
  name: string;
  definition: any; // NodeDefinition | WidgetDefinition | etc.
  validated: boolean;
  errors: string[];
}
```

### Tests: 22 Tests

---

## Task 401: AssetCreatorApp Tests
**Zeit:** 7-8h | **Abhängigkeiten:** 400
- 22 Integration Tests (Project CRUD, Asset Management, Validation, Export/Import)

---

## Task 402: AssetCreatorApp Documentation
**Zeit:** 5-6h | **Abhängigkeiten:** 400, 401
- Tutorial: Getting Started with Asset Creator
- UI Overview
- Examples: Creating First Asset
- Troubleshooting

---

## Task 403: NodeCreator Component
**Zeit:** 14-16h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** 400

### Features:
- Node Property Editor (inputs, outputs, config)
- Node Logic Editor (Code Editor with TypeScript)
- EventBus Mapping (which events to emit/listen)
- Node Icon Upload
- Node Category Selection
- Node Testing Tool (test in isolation)

### UI:
```typescript
<NodeCreator 
  node={nodeDefinition}
  onChange={handleChange}
  onTest={handleTest}
/>
```

### Node Definition:
```typescript
interface NodeDefinition {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: string;
  icon?: string;
  inputs: NodePort[];
  outputs: NodePort[];
  config: NodeConfig[];
  logic: string; // TypeScript code
  events: { emit: string[]; listen: string[] };
}

interface NodePort {
  id: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'any';
  required: boolean;
  defaultValue?: any;
}

interface NodeConfig {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  label: string;
  defaultValue: any;
  options?: any[]; // for select type
}
```

### Tests: 18 Tests

---

## Task 404: NodeCreator Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 403
- 18 Unit Tests (Property Editor, Logic Editor, EventBus Mapping, Testing)

---

## Task 405: WidgetCreator Component
**Zeit:** 14-16h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** 400

### Features:
- Widget Property Editor (props, features, config)
- Widget UI Editor (Visual Builder + Code Editor)
- Widget Manifest Editor (manifest.json)
- Widget Icon Upload
- Widget Category Selection
- Widget Testing Tool (test in isolation)

### Widget Definition:
```typescript
interface WidgetDefinition {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: string;
  icon?: string;
  props: WidgetProp[];
  features: WidgetFeature[];
  component: string; // React component code
  manifest: WidgetManifest;
}

interface WidgetProp {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'object';
  label: string;
  defaultValue: any;
  required: boolean;
}

interface WidgetFeature {
  id: string;
  name: string;
  enabled: boolean;
  config?: Record<string, any>;
}
```

### Tests: 18 Tests

---

## Task 406: WidgetCreator Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 405
- 18 Unit Tests (Property Editor, UI Editor, Manifest, Testing)

---

## Task 407: TemplateCreator Component
**Zeit:** 12-14h | **Priorität:** 🔴 CRITICAL | **Abhängigkeiten:** 400

### Features:
- Template Property Schema Editor (define properties)
- Template Stat Schema Editor (define stats)
- Template Default Values Editor
- Template Validation Rules Editor
- Template Preview

### Template Definition:
```typescript
interface TemplateDefinition {
  id: string;
  name: string;
  displayName: string;
  description: string;
  category: string;
  propertySchema: PropertySchema[];
  statSchema: StatSchema[];
  defaultValues: Record<string, any>;
  validationRules: ValidationRule[];
}

interface PropertySchema {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'object';
  label: string;
  required: boolean;
  defaultValue?: any;
}

interface StatSchema {
  key: string;
  displayName: string;
  defaultValue: number;
  min?: number;
  max?: number;
  isDerived: boolean;
  derivedFormula?: string;
}

interface ValidationRule {
  field: string;
  rule: 'required' | 'min' | 'max' | 'regex' | 'custom';
  value: any;
  message: string;
}
```

### Tests: 16 Tests

---

## Task 408: TemplateCreator Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 407
- 16 Unit Tests (Schema Editors, Validation Rules, Preview)

---

## Task 409: SchemaCreator Component
**Zeit:** 10-12h | **Abhängigkeiten:** 400

### Features:
- Database Schema Editor (Appwrite Collections)
- Field Definitions (types, indexes, relationships)
- Schema Validation
- Schema Migration Generator

### Schema Definition:
```typescript
interface SchemaDefinition {
  id: string;
  collectionName: string;
  fields: FieldDefinition[];
  indexes: IndexDefinition[];
  relationships: RelationshipDefinition[];
}

interface FieldDefinition {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'datetime' | 'json';
  required: boolean;
  unique: boolean;
  defaultValue?: any;
  size?: number; // for string
}

interface IndexDefinition {
  name: string;
  fields: string[];
  unique: boolean;
}

interface RelationshipDefinition {
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  relatedCollection: string;
  foreignKey: string;
}
```

### Tests: 14 Tests

---

## Task 410: SchemaCreator Tests
**Zeit:** 5-6h | **Abhängigkeiten:** 409
- 14 Unit Tests (Field Editor, Indexes, Relationships, Validation)

---

## Task 411: AssetPreview Component
**Zeit:** 10-12h | **Abhängigkeiten:** 403, 405, 407

### Features:
- Live Preview for Nodes (execute test inputs)
- Live Preview for Widgets (render component)
- Live Preview for Templates (show entity with template)
- Preview Error Handling
- Preview Refresh

### Tests: 12 Tests

---

## Task 412: AssetPreview Tests
**Zeit:** 5-6h | **Abhängigkeiten:** 411
- 12 Unit Tests (Node Preview, Widget Preview, Template Preview, Errors)

---

## Task 413: AssetValidation System
**Zeit:** 8-10h | **Abhängigkeiten:** 400, 403, 405, 407

### Features:
- Validate Node Definition (required fields, logic syntax)
- Validate Widget Definition (component code, manifest)
- Validate Template Definition (schema, validation rules)
- Validation Error Display
- Auto-Fix Suggestions

### Validation Rules:
- Node: `inputs/outputs defined`, `logic compiles`, `EventBus events valid`
- Widget: `component renders`, `props valid`, `manifest complete`
- Template: `propertySchema valid`, `statSchema valid`, `validation rules correct`

### Tests: 14 Tests

---

## Task 414: AssetValidation Tests
**Zeit:** 6-7h | **Abhängigkeiten:** 413
- 14 Unit Tests (Node Validation, Widget Validation, Template Validation, Auto-Fix)

---

## ✅ Tasks 400-414 Summary
**Total:** 15 Tasks
**Estimated Time:** ~135-160 Stunden
**Components:** AssetCreatorApp, NodeCreator, WidgetCreator, TemplateCreator, SchemaCreator, Preview, Validation
