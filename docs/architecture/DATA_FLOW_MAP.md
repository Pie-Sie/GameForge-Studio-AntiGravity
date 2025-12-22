# Data Flow Map

> GameForge Studio - Kritische Pfade  
> Version: 2.10.0 | Generated: 2025-12-06  
> Format: Mermaid sequenceDiagram (LLM-optimiert)  
> Total Flows: 53 | EventBus Events: 40 | Debug Instrumentation Flows: 5 | Circular Dependencies: 16
> StatManager Orchestrator Pattern: Delegation to StatCalculator, StatCache, StatPersistenceService
> Asset Management System: AssetManagerService orchestrates load/unload/save with EventBus integration
> **NEW: Launcher-Only Enforcement Flow (Phase 1.5.11) - HYBRID Context Check + JWT Validation**

---

## Asset Manager Multi-DB Flow (Phase 1.5.9)

```mermaid
sequenceDiagram
    participant Admin as Template Admin
    participant UI as Asset Loader Dialog
    participant AssetManager
    participant DBContext as DatabaseContextManager
    participant Adapter as Active Adapter

    Admin->>UI: click "Load" / "Save as Asset"
    UI->>AssetManager: loadAsset(assetId) / saveAsAsset(manifest)
    AssetManager->>DBContext: getActiveConfig()
    DBContext-->>AssetManager: { databaseId, adapter?, isGameforge }
    alt GameForge Default
        AssetManager->>Adapter: dataService CRUD (databaseId=gameforge-db)
    else External DB
        AssetManager->>DBContext: getAdapter()
        AssetManager->>Adapter: create/getAll/getById/delete on assets
    end
    Adapter-->>AssetManager: asset document(s)
    AssetManager->>AssetManager: parse manifest (JSON in description)
    AssetManager->>EventBus: publish('asset:loaded' | 'asset:saved' | 'asset:unloaded')
```

**Expected Logs (DEBUG/Trigger):**
- `[AssetManager] loadAsset: <id>`
- `[AssetManager] ✅ Loaded asset from DB (full manifest): <name>`
- `[DatabaseContext] 🎯 TRIGGERED - Snapshot: { activeConfigId, databaseId, activeType }`

---

## Asset Instantiation Flow (Phase 1.5.12 - 2025-12-13)

> New: This flow handles the creation of database schema and initial seeding when a template admin loads an asset.

```mermaid
sequenceDiagram
    participant Admin as Template Admin
    participant UI as AssetLoaderDialog
    participant InstService as AssetInstantiationService
    participant SchemaService as DatabaseSchemaService
    participant ProjManager as ProjectManager
    participant EventBus as EventBus
    participant Adapter as Active Adapter

    Admin->>UI: close DatabaseWizard
    UI->>UI: isPresetPromptOpen = true (Modal)
    Admin->>UI: Enter Preset Name, Click "Save & Continue"
    UI->>InstService: createInstanceFromTemplate(assetId, projectName)
    
    Note over InstService: Progress Events (INIT → SCHEMA_CHECK → ...)
    InstService->>InstService: loadManifest(assetId)
    InstService->>InstService: ensureSchema(manifest)
    
    Note over InstService,SchemaService: SCHEMA CREATION (Fixed IDs)
    loop For each required collection (projects, tasks, etc.)
        InstService->>SchemaService: listCollections()
        SchemaService-->>InstService: existingCollections[]
        alt Collection Missing
            InstService->>SchemaService: createCollection(name, name)
            Note over SchemaService: Uses name as ID (fix for 404)
            SchemaService->>Adapter: POST /databases/{dbId}/collections
            Adapter-->>SchemaService: { $id: 'projects', name: 'projects' }
        end
    end
    
    Note over InstService: DATA SEEDING
    InstService->>Adapter: create('projects', projectMetadata)
    InstService->>Adapter: create('tasks', sampleTasks[])
    InstService->>EventBus: publish('instantiation:progress', { stage: 'COMPLETE', percent: 80 })
    
    InstService-->>UI: newProjectId
    
    Note over UI: BUGFIX 2025-12-17: UI Loading Phase added!
    UI->>EventBus: publish('instantiation:progress', { stage: 'UI_LOADING', percent: 85 })
    UI->>ProjManager: loadProject(newProjectId)
    ProjManager-->>UI: loaded project data
    UI->>EventBus: publish('project:loaded', projectData)
    UI->>EventBus: publish('instantiation:progress', { stage: 'FINAL_COMPLETE', percent: 100 })
    Note over UI: Modal closes after 1500ms (only on FINAL_COMPLETE/ERROR)
```

**Key Fix (2025-12-13):** `DatabaseSchemaService.createCollection()` now accepts an optional `customId` parameter. Collections are created with deterministic IDs (e.g., `'projects'`) matching `DataService.COLLECTIONS` constants, resolving "Collection not found" (404) errors during seeding.

**Key Fix (2025-12-17):** Progress Modal now correctly waits for UI loading completion. The modal closes only on `FINAL_COMPLETE` or `ERROR`, not on `COMPLETE`. New stages added: `UI_LOADING` (85%) and `FINAL_COMPLETE` (100%).

**Expected Logs:**
- `[AssetLoaderDialog] Preset saved successfully.`
- `[AssetInstantiationService] Creating instance of '<assetId>' as '<projectName>'...`
- `[AssetInstantiationService] Creating missing collection: 'projects'...`
- `[AssetInstantiationService] Project record created in DB.`
- `[AssetInstantiationService] Seeded N tasks.`
- `[AssetLoaderDialog] Progress update: { stage: 'UI_LOADING', message: '...', percent: 85 }`
- `[AssetLoaderDialog] Project loaded: <id>`
- `[AssetLoaderDialog] 📢 FINAL_COMPLETE Progress Event gesendet`

---

## Drop Roll Flow (Phase 2.1)

```mermaid
sequenceDiagram
    participant Node as RollDropNode / UI
    participant DropMgr as DropManager
    participant DB as Drop Tables (Appwrite)
    participant Bus as EventBus

    Node->>DropMgr: rollDrop(tableId)
    DropMgr->>Bus: publish drop:roll-requested { requestId, tableId }
    DropMgr->>DropMgr: getDropTable(tableId)
    alt Cache miss
        DropMgr->>DB: getDocument(drop_tables, tableId)
        DB-->>DropMgr: DropTableDocument
        DropMgr->>DropMgr: cache table
    else Cache hit
        DropMgr->>DropMgr: use cached table
    end
    DropMgr->>DropMgr: weightedRandomSelect(entries)
    DropMgr->>Bus: publish drop:roll-completed { requestId, result }
    DropMgr-->>Node: DropResult
```

**Expected Logs:**
- `[drop-manager] Rolling from table: <tableId>`
- `[drop-manager] ✓ Roll successful:` with DropResult snapshot
- `[drop-manager] 🎯 TRIGGERED - State Snapshot:` when trigger flag is set
- `EventBus publish -> drop:roll-requested`, `drop:roll-completed`

---

## Drop Table Schema Validation Flow (Phase 2.2.1)

> This flow handles runtime validation of drop table documents before DB write.

```mermaid
sequenceDiagram
    participant UI as UI/Node/Service
    participant Schema as DropTable Schema
    participant DB as Appwrite DB

    UI->>Schema: validateDropTableDocument(doc)
    
    alt Validation Passes
        Schema->>Schema: validateDropEntry(each entry)
        Schema->>Schema: JSON.parse(entries)
        Schema->>Schema: check triggerType, priority, required fields
        Schema-->>UI: true (validation passed)
        UI->>DB: create/update document
        DB-->>UI: DropTableDocument
    else Validation Fails
        Schema-->>UI: throw Error with detailed message
        UI->>UI: show error to user / log error
    end
```

**Key Validators:**
- `validateDropEntry`: Validates individual drop item (itemId, chance 0-1, quantity min/max)
- `validateDropTableDocument`: Validates full document (tableId, name, modId, triggerType, entries JSON)
- `validateLauncherDropRuleDocument`: Validates launcher drop rule (ruleId, sourceModId, targetModId, eventType)

**Expected Logs:**
- `[DropTableSchema] Invalid DropEntry: chance must be a number between 0 and 1`
- `[DropTableSchema] Invalid DropTableDocument: triggerType must be one of task_complete, achievement, manual, event`
- `[DropTableSchema] Invalid entries JSON: <error details>`

---

## Inhaltsverzeichnis

1. [Logic Graph Flows](#logic-graph-flows)
   - Node Creation Flow
   - Node Load to Canvas Flow
   - Group Creation Flow
   - Selection Flow (Canvas → LayersPanel)
   - Selection Flow (LayersPanel → Canvas)
   - Group Collapse/Expand Flow
   - Connection Creation Flow
   - Zoom/Pan Flow
   - Node Deletion Flow
   - Multi-Selection Drag Flow
2. [Service Lifecycle Flows](#service-lifecycle-flows)
   - Service Initialization Flow
   - Project Save Flow
   - Project Load Flow
   - Service Cleanup Flow
3. [UI Editor Flows](#ui-editor-flows)
   - Widget Drop Flow
   - Widget Selection Flow
   - Widget Property Update Flow
   - Window Definition Flow
4. [ECS Flows](#ecs-flows)
   - Entity Creation Flow (EntityManager)
   - Component Add Flow (ComponentManager)
   - System Update Loop (SystemManager + GameLoop)
   - Stat Calculation Flow (StatManager)
   - Template Instantiation Flow (TemplateManager)
   - Relation Management Flow (RelationManager)
   - Event Publish Flow (EventBus)
   - World State Flow (World)
5. [Graph Engine Flows](#graph-engine-flows)
   - Graph Node Addition Flow
   - Graph Connection Creation Flow
   - Graph Interpreter Execution Flow
   - Graph Validation Flow
   - Node Factory Creation Flow
   - Connection Lifecycle Flow
   - ExecutionContext Data Flow
6. [Auth & Data Flows](#auth--data-flows)
   - User Login Flow
   - Asset Registry Sync Flow
   - Server Request/Response Flow
   - Auth Flow (Client ↔ Server)
   - Database Configuration Flow (Phase 1.5.9)
   - Database Schema Analysis Flow (Phase 1.5.10)
   - Launcher-Only Enforcement Flow (Phase 1.5.11)
7. [Debug Instrumentation Flows](#debug-instrumentation-flows-phase-09)
   - Library Components Debug Trigger Flow
   - Utility Services Debug Trigger Flow
   - UI Components Debug Trigger Flow
8. [Asset Management Flows](#asset-management-flows-phase-156)
   - Asset Load Flow
   - Asset Save Flow (SuperAdmin)
   - Asset Unload Flow
   - Debug Services Debug Trigger Flow
   - React Hooks Debug Trigger Flow
8. [EventBus Event Catalog](#eventbus-event-catalog)
9. [Known Critical Paths with Bugs](#known-critical-paths-with-bugs)

---

# Editor Visibility Flows (Phase 1.5.10)

## MainViewTabs Editor Visibility Flow

```mermaid
sequenceDiagram
    participant User
    participant Browser as Browser (F5 Reload)
    participant AuthContext
    participant MainViewTabs
    participant EditorVisibilityService
    participant Appwrite as Appwrite DB
    participant EventBus
    participant DOM

    User->>Browser: F5 (Page Reload)
    Browser->>AuthContext: useAuth() → user laden
    AuthContext-->>MainViewTabs: user = {labels: ['template-admin']}
    
    MainViewTabs->>MainViewTabs: useState(['scene', 'ui-editor', ..., 'database'])
    Note over MainViewTabs: Initial State mit 'database'
    
    MainViewTabs->>MainViewTabs: useEffect TRIGGER (6s Auto-Debug)
    MainViewTabs->>MainViewTabs: Bestimme roleName aus user.labels
    Note over MainViewTabs: roleName = 'template-admin'
    
    MainViewTabs->>EditorVisibilityService: getInstance()
    MainViewTabs->>EditorVisibilityService: loadRoleVisibility('template-admin')
    
    EditorVisibilityService->>Appwrite: getAll('EDITOR_VISIBILITY_CONFIG')
    Appwrite-->>EditorVisibilityService: [{roleName: 'template-admin', visibleEditors: [..., 'database']}]
    
    EditorVisibilityService->>EditorVisibilityService: roleVisibility = [..., 'database']
    EditorVisibilityService->>EditorVisibilityService: recalculateAssetVisibility()
    EditorVisibilityService->>EditorVisibilityService: recalculateCombined()
    EditorVisibilityService->>EventBus: publish('editor:visibility:changed')
    EditorVisibilityService-->>MainViewTabs: getCombinedVisibility() → ['scene', ..., 'database']
    
    MainViewTabs->>MainViewTabs: setVisibleEditors(['scene', ..., 'database'])
    MainViewTabs->>MainViewTabs: Filter allTabs mit visibleEditors
    MainViewTabs->>DOM: Render Tabs → [UI Editor][Logic Graph][Windows][🗄️ Database]
    
    User->>DOM: Sieht Database Tab ✅
```

**Debug Logs (Expected):**
```
[MainViewTabs] 🔍 RENDER - v4.2.1 [CACHE-BUSTED] { visibleEditors: [..., 'database'], activeTab: '...', timestamp: ... }
[MainViewTabs] 🔍 useEffect TRIGGERED [v4.2.1] { userName: 'Admin', userLabels: ['template-admin'] }
[EditorVisibility] 🔍 loadRoleVisibility START [v4.2.1] { userRole: 'template-admin', timestamp: ... }
[EditorVisibility] 🔍 DB Response: { totalConfigs: 7, roles: ['superadmin', 'template-admin', ...] }
[EditorVisibility] 🔍 Found Config for template-admin : { roleName: '...', visibleEditors: [..., 'database'] }
[EditorVisibility] ✅ Using config from DB / Fallback visibility set: [...]
====================================
🎯 AUTO-TRIGGER (6s): MainViewTabs Debug
====================================
[MainViewTabs] User: Admin ['template-admin']
[MainViewTabs] Visible Editors: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
[MainViewTabs] Active Tab: ui-editor
====================================
```

---

# Logic Graph Flows

## Node Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant NodeFactory
    participant LayerLibrary as LayerLibraryService
    participant EventBus
    participant LayersPanel

    User->>LogicGraphCanvas: Drop Node from Library
    LogicGraphCanvas->>NodeFactory: createNode(type, x, y)
    NodeFactory->>LayerLibrary: addItem({type: 'node', ...})
    LayerLibrary->>LayerLibrary: save() → localStorage
    LayerLibrary->>EventBus: publish('layer:item-added', {item})
    EventBus->>LayersPanel: notify → refresh()
```

---

## Node Load to Canvas Flow

```mermaid
sequenceDiagram
    participant LayersPanel
    participant CanvasSession as CanvasSessionService
    participant LayerLibrary as LayerLibraryService
    participant Graph
    participant EventBus

    LayersPanel->>CanvasSession: loadItem(layerItemId)
    CanvasSession->>LayerLibrary: getItem(layerItemId)
    LayerLibrary-->>CanvasSession: LayerItem
    CanvasSession->>Graph: addNode(node)
    CanvasSession->>CanvasSession: registerMapping(layerId, canvasId)
    CanvasSession->>LayerLibrary: markAsLoaded(layerItemId)
    LayerLibrary->>EventBus: publish('canvas:item-loaded', {layerItemId, canvasId})
```

---

## Group Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant GroupService as LogicGraphGroupService
    participant LayerLibrary as LayerLibraryService
    participant EventBus
    participant LayersPanel

    User->>LogicGraphCanvas: Draw Group Frame
    LogicGraphCanvas->>GroupService: createGroup({name, x, y, width, height})
    GroupService->>GroupService: generateId(), validate()
    GroupService->>LayerLibrary: addItem({type: 'group', metadata: groupData})
    LayerLibrary->>EventBus: publish('layer:item-added', {item})
    GroupService->>EventBus: publish('logicgraph:group:created', {group})
    EventBus->>LayersPanel: notify → refresh()
```

---

## Selection Flow (Canvas → LayersPanel)

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant SelectionService as LogicGraphSelectionService
    participant EventBus
    participant LayersPanel

    User->>LogicGraphCanvas: Click Node
    LogicGraphCanvas->>SelectionService: selectNode(nodeId, clearPrevious)
    SelectionService->>SelectionService: updateSelectionState()
    SelectionService->>EventBus: publish('canvas:selection-changed', {nodes, groups})
    EventBus->>LayersPanel: highlight selected items
```

---

## Selection Flow (LayersPanel → Canvas)

```mermaid
sequenceDiagram
    participant User
    participant LayersPanel
    participant EventBus
    participant SelectionService as LogicGraphSelectionService
    participant LogicGraphCanvas

    User->>LayersPanel: Click Layer Item
    LayersPanel->>EventBus: publish('layer:node-selected', {nodeId, ctrlKey})
    EventBus->>SelectionService: handleLayerNodeSelected()
    SelectionService->>SelectionService: updateSelectionState()
    SelectionService->>EventBus: publish('canvas:selection-changed', {nodes, groups})
    EventBus->>LogicGraphCanvas: highlight selected nodes
```

---

## Group Collapse/Expand Flow

```mermaid
sequenceDiagram
    participant User
    participant LayersPanel
    participant GroupService as LogicGraphGroupService
    participant GroupBounds as GroupBoundsService
    participant EventBus
    participant LogicGraphCanvas

    User->>LayersPanel: Toggle Collapse Button
    LayersPanel->>GroupService: toggleCollapsed(groupId)
    GroupService->>GroupService: saveOriginalBounds()
    GroupService->>GroupBounds: getCollapsedBounds() / getExpandedBounds()
    GroupBounds-->>GroupService: newBounds
    GroupService->>GroupService: updateGroup(groupId, bounds)
    GroupService->>EventBus: publish('logicgraph:group:collapsed' / 'expanded', {groupId})
    EventBus->>LogicGraphCanvas: re-render group
```

---

## Connection Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant DragService as LogicGraphDragService
    participant ConnectionService as LogicGraphConnectionService
    participant Graph
    participant EventBus

    User->>LogicGraphCanvas: Drag from Output Port
    LogicGraphCanvas->>DragService: startConnectionDrag(nodeId, portName, isOutput)
    User->>LogicGraphCanvas: Drop on Input Port
    LogicGraphCanvas->>DragService: endConnectionDrag()
    DragService->>ConnectionService: canConnect(from, to)
    ConnectionService-->>DragService: {valid: true}
    DragService->>ConnectionService: createConnection(from, to)
    ConnectionService->>Graph: addConnection(connection)
    ConnectionService->>EventBus: publish('logicgraph:connection:created', {connection})
```

---

## Zoom/Pan Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant ZoomService as LogicGraphZoomService
    participant EventBus

    User->>LogicGraphCanvas: Mouse Wheel / Pan Drag
    LogicGraphCanvas->>ZoomService: zoomToPoint(x, y, delta) / updatePan(x, y)
    ZoomService->>ZoomService: calculateNewViewBox()
    ZoomService->>ZoomService: applyConstraints(min/max)
    ZoomService->>EventBus: publish('canvas:viewbox-changed', {viewBox})
    EventBus->>LogicGraphCanvas: update SVG viewBox
```

---

## Node Deletion Flow (Updated 2025-12-08 - Ghost-Node Fix)

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant SelectionService as LogicGraphSelectionService
    participant ConnectionService as LogicGraphConnectionService
    participant LayerLibrary as LayerLibraryService
    participant Graph
    participant AssetManager as AssetManagerService
    participant LocalStorage
    participant EventBus

    User->>LogicGraphCanvas: Press Delete Key OR LayersPanel Delete
    LogicGraphCanvas->>SelectionService: getSelectedNodes()
    SelectionService-->>LogicGraphCanvas: selectedNodeIds[]
    
    loop For each selectedNode
        LogicGraphCanvas->>ConnectionService: removeConnectionsForNode(nodeId)
        ConnectionService->>Graph: removeConnections()
        ConnectionService->>EventBus: publish('logicgraph:connection:removed', {connectionId})
        LogicGraphCanvas->>Graph: removeNode(nodeId)
        
        Note over LogicGraphCanvas,AssetManager: GHOST-NODE FIX (2025-12-08)
        LogicGraphCanvas->>Graph: serialize()
        Graph-->>LogicGraphCanvas: updatedGraphState
        LogicGraphCanvas->>AssetManager: getLoadedAssets()
        AssetManager-->>LogicGraphCanvas: [currentAsset]
        LogicGraphCanvas->>AssetManager: Update manifest.defaultTemplate.logicGraph
        AssetManager->>LocalStorage: saveLoadedAssetsToStorage()
        Note over AssetManager,LocalStorage: Persistiert Graph-State über Reload
        
        LogicGraphCanvas->>LayerLibrary: deleteItem(nodeId)
        LayerLibrary->>EventBus: publish('layer:item-removed', {itemId})
    end
    
    LogicGraphCanvas->>SelectionService: clearSelection()
```

**Expected Logs (DEBUG Mode):**
- `[useLogicGraphEvents] ✓ Permanently deleted node from Graph: <nodeId>`
- `[useLogicGraphEvents] ✅ Updated AssetManager manifest after node deletion: <nodeId>` (when DEBUG enabled)
- `[AssetManager] Restored 1 assets from localStorage` (on next reload, should NOT contain deleted nodes)

---

## Multi-Selection Drag Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraphCanvas
    participant DragService as LogicGraphDragService
    participant SelectionService as LogicGraphSelectionService
    participant GroupService as LogicGraphGroupService
    participant EventBus

    User->>LogicGraphCanvas: Mouse Down on Selected Node
    LogicGraphCanvas->>DragService: startDrag(nodeId, startPos)
    DragService->>SelectionService: getSelectedNodes()
    SelectionService-->>DragService: selectedNodeIds[]
    DragService->>DragService: captureInitialPositions()
    
    User->>LogicGraphCanvas: Mouse Move
    LogicGraphCanvas->>DragService: updateDrag(currentPos)
    DragService->>DragService: calculateDelta()
    
    loop For each selectedNode
        DragService->>DragService: updateNodePosition(nodeId, delta)
    end
    
    DragService->>GroupService: checkGroupMembership(nodes)
    DragService->>EventBus: publish('canvas:nodes-moved', {nodeIds, positions})
    
    User->>LogicGraphCanvas: Mouse Up
    LogicGraphCanvas->>DragService: endDrag()
    DragService->>EventBus: publish('canvas:drag-ended', {nodeIds})
```

---

# Service Lifecycle Flows

## Service Initialization Flow

```mermaid
sequenceDiagram
    participant App as index.tsx
    participant Lifecycle as ServiceLifecycleManager
    participant LayerLibrary as LayerLibraryService
    participant CanvasSession as CanvasSessionService
    participant GroupService as LogicGraphGroupService
    participant EventBus

    App->>Lifecycle: initializeForProject(projectId, graph, eventBus)
    Note over Lifecycle: Phase 1: Instantiate Services
    Lifecycle->>LayerLibrary: getInstance()
    Lifecycle->>CanvasSession: getInstance()
    Lifecycle->>GroupService: getInstance()
    
    Note over Lifecycle: Phase 2: Async Init
    Lifecycle->>LayerLibrary: initialize(projectId)
    LayerLibrary->>LayerLibrary: load() from localStorage
    
    Note over Lifecycle: Phase 3: Register Dependencies
    Lifecycle->>CanvasSession: initialize(graph, groupService)
    Lifecycle->>GroupService: setCurrentProject(projectId)
    
    Note over Lifecycle: Phase 4: Restore Canvas
    Lifecycle->>CanvasSession: restoreAllItems()
    
    Note over Lifecycle: Phase 5: UI State
    Lifecycle->>Lifecycle: restoreUIState()
    
    Lifecycle-->>App: ready
```

---

## Project Save Flow

```mermaid
sequenceDiagram
    participant User
    participant App as index.tsx
    participant ProjectManager
    participant LayerLibrary as LayerLibraryService
    participant PersistenceService as LogicGraphPersistenceService
    participant DataService

    User->>App: Click Save / Ctrl+S
    App->>ProjectManager: handleSave()
    ProjectManager->>LayerLibrary: save()
    LayerLibrary->>LayerLibrary: localStorage.setItem()
    ProjectManager->>PersistenceService: saveGraph()
    PersistenceService->>PersistenceService: serialize()
    PersistenceService->>DataService: persist to Appwrite/localStorage
    DataService-->>ProjectManager: success
    ProjectManager->>App: showToast('Saved')
```

---

## Project Load Flow

```mermaid
sequenceDiagram
    participant User
    participant App as index.tsx
    participant ProjectManager
    participant DataService
    participant Lifecycle as ServiceLifecycleManager
    participant Graph
    participant EventBus

    User->>App: Select Project from List
    App->>ProjectManager: loadProject(projectId)
    ProjectManager->>DataService: fetchProject(projectId)
    DataService-->>ProjectManager: ProjectData
    ProjectManager->>Graph: deserialize(projectData.graph)
    ProjectManager->>Lifecycle: initializeForProject(projectId, graph, eventBus)
    Lifecycle-->>ProjectManager: ready
    ProjectManager->>EventBus: publish('project:loaded', {projectId})
    EventBus->>App: refresh UI
```

---

## Service Cleanup Flow

```mermaid
sequenceDiagram
    participant App as index.tsx
    participant Lifecycle as ServiceLifecycleManager
    participant LayerLibrary as LayerLibraryService
    participant CanvasSession as CanvasSessionService
    participant GroupService as LogicGraphGroupService
    participant EventBus

    App->>Lifecycle: cleanup()
    Note over Lifecycle: Phase 1: Save State
    Lifecycle->>LayerLibrary: save()
    Lifecycle->>CanvasSession: saveUIState()
    
    Note over Lifecycle: Phase 2: Remove Listeners
    Lifecycle->>EventBus: unsubscribeAll()
    
    Note over Lifecycle: Phase 3: Clear Instances
    Lifecycle->>LayerLibrary: resetInstance()
    Lifecycle->>CanvasSession: resetInstance()
    Lifecycle->>GroupService: resetInstance()
    
    Note over Lifecycle: Phase 4: Clear Canvas
    Lifecycle->>Lifecycle: clearCanvasState()
    Lifecycle-->>App: cleanup complete
```

---

# UI Editor Flows

## Widget Drop Flow (UI Editor)

```mermaid
sequenceDiagram
    participant User
    participant WidgetPicker
    participant UIEditorPanel
    participant WidgetManifest as WidgetManifestService
    participant WidgetRegistry
    participant EventBus

    User->>WidgetPicker: Drag Widget
    WidgetPicker->>UIEditorPanel: onDrop(widgetId, position)
    UIEditorPanel->>WidgetManifest: getWidgetById(widgetId)
    WidgetManifest-->>UIEditorPanel: WidgetDefinition
    UIEditorPanel->>WidgetRegistry: getComponent(widgetId)
    WidgetRegistry-->>UIEditorPanel: ReactComponent
    UIEditorPanel->>UIEditorPanel: addToCanvas(component, position)
    UIEditorPanel->>EventBus: publish('ui:widget-added', {widgetId})
```

**Known Bug:** BUG-001 - Drop Handler broken after Self-Manifest Migration

---

## Widget Selection Flow

```mermaid
sequenceDiagram
    participant User
    participant UIEditorCanvas
    participant WidgetInspector as Inspector
    participant WidgetStyleService
    participant EventBus

    User->>UIEditorCanvas: Click Widget
    UIEditorCanvas->>UIEditorCanvas: setSelectedWidget(widgetId)
    UIEditorCanvas->>EventBus: publish('ui:widget-selected', {widgetId})
    EventBus->>WidgetInspector: loadWidgetProps(widgetId)
    WidgetInspector->>WidgetStyleService: getStyles(widgetId)
    WidgetStyleService-->>WidgetInspector: currentStyles
    WidgetInspector->>WidgetInspector: renderPropertyPanels()
```

---

## Widget Property Update Flow

```mermaid
sequenceDiagram
    participant User
    participant WidgetInspector as Inspector
    participant PropertyService as [Property]PropertyService
    participant WidgetStyleService
    participant EventBus
    participant UIEditorCanvas

    User->>WidgetInspector: Change Property Value
    WidgetInspector->>PropertyService: updateProperty(widgetId, prop, value)
    PropertyService->>PropertyService: validate(value)
    PropertyService->>WidgetStyleService: setStyle(widgetId, prop, value)
    WidgetStyleService->>EventBus: publish('ui:widget-style-changed', {widgetId, prop, value})
    EventBus->>UIEditorCanvas: re-render widget
```

---

## Window Definition Flow

```mermaid
sequenceDiagram
    participant User
    participant WindowsEditor
    participant WindowDefinitionService
    participant DataService
    participant EventBus

    User->>WindowsEditor: Create New Window
    WindowsEditor->>WindowDefinitionService: createWindow({name, type, dimensions})
    WindowDefinitionService->>WindowDefinitionService: generateId(), validate()
    WindowDefinitionService->>DataService: persist(windowDefinition)
    DataService-->>WindowDefinitionService: success
    WindowDefinitionService->>EventBus: publish('window:created', {windowId})
    EventBus->>WindowsEditor: refresh window list
```

---

# ECS Flows

## Entity Creation Flow (EntityManager)

```mermaid
sequenceDiagram
    participant User
    participant EntityManager
    participant EntityCache
    participant Appwrite
    participant EventBus

    User->>EntityManager: createEntity(input)
    EntityManager->>EntityManager: validate(input)
    EntityManager->>EntityManager: generateId()
    EntityManager->>Appwrite: createDocument(entities, entity)
    Appwrite-->>EntityManager: savedEntity
    EntityManager->>EntityCache: set(entityId, entity)
    EntityManager->>EventBus: publish('entity:created', {entity})
```

---

## Component Add Flow (ComponentManager)

```mermaid
sequenceDiagram
    participant System
    participant ComponentManager
    participant EntityManager

    System->>ComponentManager: addComponent(entityId, PositionComponent)
    ComponentManager->>ComponentManager: new PositionComponent()
    ComponentManager->>ComponentManager: componentStore.set('entityId:PositionComponent', instance)
    ComponentManager-->>System: component instance
    
    System->>ComponentManager: getComponent(entityId, PositionComponent)
    ComponentManager->>ComponentManager: componentStore.get('entityId:PositionComponent')
    ComponentManager-->>System: component or undefined
```

---

## System Update Loop (SystemManager + GameLoop)

```mermaid
sequenceDiagram
    participant GameLoop
    participant SystemManager
    participant MovementSystem
    participant RenderSystem
    participant EntityManager
    participant ComponentManager

    GameLoop->>GameLoop: requestAnimationFrame(update)
    GameLoop->>GameLoop: calculate deltaTime
    GameLoop->>SystemManager: updateAll(deltaTime)
    
    loop For each active system (sorted by priority)
        SystemManager->>MovementSystem: update(deltaTime, entityManager, componentManager)
        MovementSystem->>ComponentManager: getEntitiesWithComponents([Position, Velocity])
        ComponentManager-->>MovementSystem: [entity1, entity2, ...]
        MovementSystem->>MovementSystem: update positions
        
        alt System throws error
            MovementSystem-->>SystemManager: throw Error
            SystemManager->>SystemManager: incrementErrorCount(systemId)
            alt errorCount >= 10
                SystemManager->>SystemManager: setActive(system, false)
                SystemManager->>SystemManager: log('[SystemManager] System DISABLED')
            end
        end
    end
    
    GameLoop->>GameLoop: requestAnimationFrame(update)
```

---

## Stat Calculation Flow (StatManager Orchestrator Pattern)

```mermaid
sequenceDiagram
    participant StatSystem
    participant StatManager
    participant StatCache
    participant StatCalculator
    participant StatPersistence
    participant EventBus

    StatSystem->>StatManager: addModifier(entityId, 'health', {type: 'flat', value: 50})
    StatManager->>StatManager: stat.modifiers.push(modifier)
    StatManager->>StatManager: recalculateStat(entityId, 'health')
    
    Note over StatManager: Orchestrator delegates to StatCalculator
    StatManager->>StatCalculator: calculate(baseValue, modifiers, limits)
    
    Note over StatCalculator: Pure Function (Stateless)
    StatCalculator->>StatCalculator: Filter expired modifiers
    StatCalculator->>StatCalculator: Sort by priority
    StatCalculator->>StatCalculator: Apply FLAT modifiers
    StatCalculator->>StatCalculator: Apply PERCENTAGE modifiers
    StatCalculator->>StatCalculator: Apply MULTIPLICATIVE modifiers
    StatCalculator->>StatCalculator: Clamp to min/max
    StatCalculator-->>StatManager: {finalValue, calculationSteps}
    
    Note over StatManager: Update cache
    StatManager->>StatCache: set(cacheKey, stat)
    
    StatManager->>EventBus: publish('stat:recalculated', {entityId, statKey, finalValue})
    
    Note over StatManager: Derived Stats Update
    StatManager->>StatManager: updateDerivedStats(entityId, 'health')
    StatManager->>StatManager: recalculate 'maxHealth' (depends on 'health')
    StatManager->>EventBus: publish('stat:changed', {entityId, statKey: 'maxHealth'})
    
    Note over StatManager: Persistence (if remote DB enabled)
    alt persistence.isReady
        StatManager->>StatPersistence: writeStat(entityId, statKey, value)
        StatPersistence->>StatPersistence: Appwrite createDocument/updateDocument
    end
```

---

## Template Instantiation Flow (TemplateManager)

```mermaid
sequenceDiagram
    participant User
    participant TemplateManager
    participant TemplateCache
    participant Appwrite
    participant EntityManager
    participant EventBus

    User->>TemplateManager: createTemplate(input)
    TemplateManager->>TemplateManager: validate(template)
    TemplateManager->>Appwrite: createDocument(entity_templates, template)
    Appwrite-->>TemplateManager: savedTemplate
    TemplateManager->>TemplateCache: set(templateId, template)
    TemplateManager->>EventBus: publish('template:created', {template})
    
    Note over User: User instantiates template
    User->>TemplateManager: getTemplate(templateId)
    TemplateManager->>TemplateCache: get(templateId)
    alt Cache Hit
        TemplateCache-->>TemplateManager: template
    else Cache Miss
        TemplateManager->>Appwrite: getDocument(entity_templates, templateId)
        Appwrite-->>TemplateManager: template
        TemplateManager->>TemplateCache: set(templateId, template)
    end
    TemplateManager-->>User: template
```

---

## Relation Management Flow (RelationManager)

```mermaid
sequenceDiagram
    participant User
    participant RelationManager
    participant EntityManager
    participant EventBus

    User->>RelationManager: setParent(childId, parentId)
    RelationManager->>EntityManager: getEntity(childId)
    EntityManager-->>RelationManager: child
    RelationManager->>EntityManager: getEntity(parentId)
    EntityManager-->>RelationManager: parent
    
    RelationManager->>RelationManager: wouldCreateCycle(childId, parentId)?
    alt Circular Dependency Detected
        RelationManager-->>User: throw Error('Circular dependency')
    else No Cycle
        alt child has old parent
            RelationManager->>RelationManager: removeParent(childId)
        end
        
        RelationManager->>EntityManager: updateEntity(childId, {parentId})
        RelationManager->>EntityManager: updateEntity(parentId, {children: [...old, childId]})
        RelationManager->>EventBus: publish('relation:parent-set', {childId, parentId})
    end
    
    Note over User: Delete with cascade
    User->>RelationManager: deleteEntityWithCascade(entityId, 'cascade')
    RelationManager->>RelationManager: getChildren(entityId, recursive=true)
    
    loop For each descendant
        RelationManager->>RelationManager: deleteEntityWithCascade(childId, 'cascade')
    end
    
    RelationManager->>EntityManager: deleteEntity(entityId)
    RelationManager->>EventBus: publish('relation:cascade-delete', {deletedIds, updatedIds})
```

---

## Event Publish Flow (EventBus)

```mermaid
sequenceDiagram
    participant ServiceA
    participant EventBus
    participant ServiceB
    participant ServiceC

    Note over ServiceB,ServiceC: Subscribe to event
    ServiceB->>EventBus: subscribe('entity:created', callbackB)
    EventBus->>EventBus: listeners.get('entity:created').add(callbackB)
    ServiceC->>EventBus: subscribe('entity:created', callbackC)
    EventBus->>EventBus: listeners.get('entity:created').add(callbackC)
    
    Note over ServiceA: Publish event
    ServiceA->>EventBus: publish('entity:created', {entityId: '123'})
    
    alt loggingEnabled = true
        EventBus->>EventBus: console.log('[EventBus] 📢 Event: entity:created')
    end
    
    EventBus->>EventBus: listeners.get('entity:created')
    
    loop For each listener
        EventBus->>ServiceB: callbackB({entityId: '123'})
        alt Listener throws error
            ServiceB-->>EventBus: throw Error
            EventBus->>EventBus: console.error('[EventBus] Listener error')
            Note over EventBus: Continue to next listener
        end
        EventBus->>ServiceC: callbackC({entityId: '123'})
    end
```

---

## World State Flow (World)

```mermaid
sequenceDiagram
    participant User
    participant World
    participant EntityManager
    participant ComponentManager
    participant SystemManager
    participant EventBus

    User->>World: new World()
    World->>EntityManager: new EntityManager()
    World->>ComponentManager: new ComponentManager()
    World->>SystemManager: new SystemManager(entityManager, componentManager)
    
    Note over User: Select Entity
    User->>World: selectEntity(entityId)
    World->>World: selectedEntityId = entityId
    World->>EventBus: publish('world:entity-selected', {entityId})
    
    Note over User: Get Project State
    User->>World: getProjectState()
    World->>EntityManager: getAllEntities()
    EntityManager-->>World: entities[]
    World->>ComponentManager: getAllComponents()
    ComponentManager-->>World: components Map
    World->>World: serialize(entities, components)
    World-->>User: ProjectState JSON
    
    Note over User: Load Project
    User->>World: loadProjectState(state)
    loop For each entity in state
        World->>World: createEntityFromState(entityData)
        World->>EntityManager: createEntity(entityData)
        World->>ComponentManager: addComponent(entity, component)
    end
    World->>EventBus: publish('world:project-loaded', {state})
```

---

# Graph Engine Flows

## Graph Node Addition Flow

```mermaid
sequenceDiagram
    participant User
    participant Graph
    participant NodeBase
    participant LayerLibrary
    participant EventBus

    User->>Graph: addNode(node)
    Graph->>Graph: Check if node.id exists
    alt Node ID exists
        Graph-->>User: console.warn (duplicate)
    else Node is new
        Graph->>Graph: nodes.set(node.id, node)
        Graph->>LayerLibrary: addItem({type: 'node', ...})
        LayerLibrary->>LayerLibrary: Register Canvas Mapping
        LayerLibrary->>LayerLibrary: markAsLoaded(layerItemId)
        Graph->>EventBus: publish('logicgraph:node-added', {node})
        Graph-->>User: Node added successfully
    end
```

## Graph Connection Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant Graph
    participant Connection
    participant GroupService
    participant EventBus

    User->>Graph: addConnection(connection)
    Graph->>Graph: Validate nodes exist
    alt Nodes missing
        Graph-->>User: console.error (nodes missing)
    else Nodes exist
        Graph->>Graph: connections.set(connection.id)
        Graph->>GroupService: Auto-group management
        alt From-Node in group, To-Node not
            GroupService->>GroupService: addNodeToGroup(toNode, fromGroup)
        else To-Node in group, From-Node not
            GroupService->>GroupService: addNodeToGroup(fromNode, toGroup)
        else Both in different groups
            GroupService->>GroupService: Merge into From-Node's group
        end
        Graph->>EventBus: publish('logicgraph:connection:created', {connection})
        Graph-->>User: Connection added
    end
```

## Graph Interpreter Execution Flow

```mermaid
sequenceDiagram
    participant EventTrigger as Event (e.g., Collision)
    participant GraphInterpreter
    participant ExecutionContext
    participant NodeBase
    participant EventBus

    EventTrigger->>GraphInterpreter: executeEvent(eventName, payload)
    GraphInterpreter->>GraphInterpreter: Extract primaryEntity from payload
    alt Primary Entity found
        GraphInterpreter->>ExecutionContext: new ExecutionContext(entity)
        ExecutionContext->>ExecutionContext: Initialize data Map
        GraphInterpreter->>GraphInterpreter: Find event node in graph
        GraphInterpreter->>NodeBase: Traverse graph from event node
        loop For each connected node
            NodeBase->>ExecutionContext: getData(key) / setData(key, value)
            NodeBase->>NodeBase: execute(inputs, context)
            NodeBase->>EventBus: Publish node-specific events
        end
        GraphInterpreter-->>EventTrigger: Execution complete
    else No entity in payload
        GraphInterpreter-->>EventTrigger: console.warn (no entity)
    end
```

## Graph Validation Flow

```mermaid
sequenceDiagram
    participant User
    participant GraphValidator
    participant Graph
    participant NodeBase
    participant Connection

    User->>GraphValidator: validate(graph)
    GraphValidator->>Graph: Get all connections
    Graph-->>GraphValidator: connections.values()
    
    loop For each connection
        GraphValidator->>Graph: Get fromNode & toNode
        alt Node missing
            GraphValidator->>GraphValidator: errors.push('Node missing')
        else Nodes exist
            GraphValidator->>NodeBase: Get fromPort & toPort
            alt Port missing
                GraphValidator->>GraphValidator: errors.push('Port missing')
            else Ports exist
                GraphValidator->>GraphValidator: Check type compatibility
                alt Types incompatible
                    GraphValidator->>GraphValidator: errors.push('Type mismatch')
                else Types compatible
                    Note over GraphValidator: Validation passes
                end
            end
        end
    end
    
    GraphValidator-->>User: errors[] (empty = valid)
```

## Node Factory Creation Flow

```mermaid
sequenceDiagram
    participant User
    participant nodeFactory
    participant NodeRegistry
    participant NodeBase

    User->>nodeFactory: createNode(type, x, y)
    nodeFactory->>NodeRegistry: get(type)
    alt Node type not found
        NodeRegistry-->>nodeFactory: undefined
        nodeFactory-->>User: console.warn + return undefined
    else Node type found
        NodeRegistry-->>nodeFactory: NodeConstructor
        nodeFactory->>NodeBase: new NodeConstructor(x, y)
        NodeBase->>NodeBase: Generate UUID, initialize ports
        NodeBase-->>nodeFactory: Node instance
        nodeFactory-->>User: Node instance
    end
```

## Connection Lifecycle Flow

```mermaid
sequenceDiagram
    participant Graph
    participant Connection
    participant allConnections

    Graph->>Connection: new Connection(from, to, ports)
    Connection->>Connection: Generate UUID
    Connection->>allConnections: add(this)
    Connection-->>Graph: Connection instance
    
    Note over Graph: Later: Remove connection
    Graph->>Connection: removeConnection(connectionId)
    Graph->>Connection: destroy()
    Connection->>allConnections: delete(this)
    Graph->>Graph: connections.delete(connectionId)
```

## ExecutionContext Data Flow

```mermaid
sequenceDiagram
    participant Node1 as Node A (Producer)
    participant ExecutionContext
    participant Node2 as Node B (Consumer)

    Node1->>Node1: execute(inputs, context)
    Node1->>ExecutionContext: setData('result', value)
    ExecutionContext->>ExecutionContext: data.set('result', value)
    
    Note over ExecutionContext: Data flows to next node
    
    Node2->>Node2: execute(inputs, context)
    Node2->>ExecutionContext: getData('result')
    ExecutionContext->>ExecutionContext: data.get('result')
    ExecutionContext-->>Node2: value
    Node2->>Node2: Use value in computation
```

---

# Auth & Data Flows

## User Login Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginForm
    participant AuthService
    participant AppwriteClient
    participant ProjectManager
    participant EventBus

    User->>LoginForm: Enter Credentials
    LoginForm->>AuthService: login(email, password)
    AuthService->>AppwriteClient: createSession(email, password)
    AppwriteClient-->>AuthService: Session
    AuthService->>AuthService: storeSession()
    AuthService->>EventBus: publish('auth:login-success', {userId})
    EventBus->>ProjectManager: loadUserProjects(userId)
    ProjectManager-->>LoginForm: redirect to Dashboard
```

---

## Asset Registry Sync Flow

```mermaid
sequenceDiagram
    participant AssetImport
    participant AssetRegistryService
    participant DataService
    participant AppwriteClient
    participant EventBus

    AssetImport->>AssetRegistryService: registerAsset(assetData)
    AssetRegistryService->>AssetRegistryService: validate(assetData)
    AssetRegistryService->>AssetRegistryService: localStorage.setItem()
    
    alt Sync Enabled
        AssetRegistryService->>DataService: syncToCloud(assetData)
        DataService->>AppwriteClient: createDocument(ASSETS, assetData)
        AppwriteClient-->>DataService: Document
        DataService-->>AssetRegistryService: synced
    end
    
    AssetRegistryService->>EventBus: publish('asset:registered', {assetId})
```

**Known Bug:** BUG-002 - Cloud sync not implemented, assets only in localStorage

---

## Database Configuration Flow (Phase 1.5.9)

```mermaid
sequenceDiagram
    participant TemplateAdmin as Template Admin
    participant AssetCreationDialog
    participant DatabaseWizard
    participant DatabaseConfigService
    participant DatabaseAdapter
    participant localStorage
    participant ExternalDB as External DB (Appwrite/Firebase/etc.)

    Note over TemplateAdmin: User wants to save Asset with custom DB
    TemplateAdmin->>AssetCreationDialog: Click "Neue Datenbank einrichten"
    AssetCreationDialog->>DatabaseWizard: Open Modal

    Note over DatabaseWizard: Step 1: Select DB Type
    DatabaseWizard->>DatabaseWizard: Display 4 DB Type Cards
    TemplateAdmin->>DatabaseWizard: Select Type (e.g., Appwrite)

    Note over DatabaseWizard: Step 2: Enter Credentials
    DatabaseWizard->>DatabaseWizard: Show Credential Form (dynamic per type)
    TemplateAdmin->>DatabaseWizard: Enter endpoint, projectId, apiKey, etc.

    Note over DatabaseWizard: Step 3: Test Connection
    DatabaseWizard->>DatabaseConfigService: testConnection(config)
    DatabaseConfigService->>DatabaseAdapter: createAdapter(config)
    DatabaseAdapter->>DatabaseAdapter: connect()
    DatabaseAdapter->>ExternalDB: Verify Connection (SDK call)
    ExternalDB-->>DatabaseAdapter: Connection Success/Failed
    DatabaseAdapter-->>DatabaseConfigService: {success: boolean, message: string}
    DatabaseConfigService-->>DatabaseWizard: Test Result
    DatabaseWizard->>DatabaseWizard: Display Result (✅ Success / ❌ Failed)

    Note over DatabaseWizard: Step 4: Save Configuration
    TemplateAdmin->>DatabaseWizard: Click "Speichern"
    DatabaseWizard->>DatabaseConfigService: saveConfig(config)
    DatabaseConfigService->>DatabaseConfigService: Generate UUID
    DatabaseConfigService->>localStorage: setItem('database-configs', JSON)
    DatabaseConfigService-->>DatabaseWizard: config with ID
    DatabaseWizard-->>AssetCreationDialog: onSave(config)
    AssetCreationDialog->>AssetCreationDialog: Set metadata.databaseConfigId
    AssetCreationDialog->>AssetCreationDialog: Update Dropdown with new DB

    Note over TemplateAdmin: Later: Load/Edit/Delete Configs
    TemplateAdmin->>DatabaseConfigService: getAllConfigs()
    DatabaseConfigService->>localStorage: getItem('database-configs')
    localStorage-->>DatabaseConfigService: JSON Array
    DatabaseConfigService-->>TemplateAdmin: Array<DatabaseConfig>
```

**Debug Logs:**
```
[DatabaseWizard] 🔍 Step 1: DB Type Selection → User selects 'appwrite'
[DatabaseWizard] 🔍 Step 2: Credentials Entry → endpoint, projectId, apiKey entered
[DatabaseWizard] 🔍 Step 3: Testing Connection → testConnection() called
[DatabaseConfigService] 🔍 testConnection START for appwrite
[DatabaseConfigService] ✅ Connection successful
[DatabaseWizard] ✅ Connection Test Success
[DatabaseWizard] 🔍 Step 4: Save → saveConfig() called
[DatabaseConfigService] 🔍 saveConfig START
[DatabaseConfigService] 🔍 Saved config {id: 'abc-123'}
```

**Security Note:** Current implementation stores credentials in plain JSON (localStorage). **High Risk** - API Keys readable in browser. Production requirement: Web Crypto API encryption or server-side storage.

---

## Database Schema Analysis Flow (Phase 1.5.10)

```mermaid
sequenceDiagram
    participant TemplateAdmin as Template Admin
    participant MainViewTabs
    participant DatabaseEditor
    participant SchemaAnalyzerService
    participant LogicGraph
    participant EventBus

    Note over TemplateAdmin: User opens Database Editor
    TemplateAdmin->>MainViewTabs: Click "🗄️ Database" Tab
    MainViewTabs->>DatabaseEditor: Mount Component

    Note over DatabaseEditor: Step 1: Analyze Logic Graph
    DatabaseEditor->>LogicGraph: Hole aktuellen Graph State
    LogicGraph-->>DatabaseEditor: SerializedGraph {nodes, connections}
    DatabaseEditor->>SchemaAnalyzerService: analyzeNodeReferences(graph)

    Note over SchemaAnalyzerService: Scan all Nodes for DB Operations
    loop For each Node in Graph
        SchemaAnalyzerService->>SchemaAnalyzerService: detectOperationType(nodeType)
        Note over SchemaAnalyzerService: creates | reads | updates | deletes
        SchemaAnalyzerService->>SchemaAnalyzerService: extractCollection(node)
        SchemaAnalyzerService->>SchemaAnalyzerService: extractFields(node)
        SchemaAnalyzerService->>SchemaAnalyzerService: registerFieldUsage(collection, field, nodeRef, operation)
    end

    SchemaAnalyzerService-->>DatabaseEditor: Analysis Complete

    Note over DatabaseEditor: Step 2: Load Collections
    DatabaseEditor->>SchemaAnalyzerService: getCollections()
    SchemaAnalyzerService-->>DatabaseEditor: ['tasks', 'users', 'categories']
    DatabaseEditor->>DatabaseEditor: setCollections(collections)
    DatabaseEditor->>DatabaseEditor: Render Collection Panel (links)

    Note over TemplateAdmin: User selects Collection "tasks"
    TemplateAdmin->>DatabaseEditor: Click "tasks"
    DatabaseEditor->>SchemaAnalyzerService: getCollectionUsage('tasks')
    SchemaAnalyzerService-->>DatabaseEditor: CollectionUsage {fields: Map, totalNodes}
    DatabaseEditor->>DatabaseEditor: setSelectedCollection('tasks')
    DatabaseEditor->>DatabaseEditor: Render Schema Panel (mitte)

    Note over TemplateAdmin: User selects Field "title"
    TemplateAdmin->>DatabaseEditor: Click Field "title"
    DatabaseEditor->>SchemaAnalyzerService: getFieldUsage('tasks', 'title')
    SchemaAnalyzerService-->>DatabaseEditor: FieldUsage {creates: [], reads: [], updates: [], deletes: []}
    DatabaseEditor->>DatabaseEditor: setSelectedField('title')
    DatabaseEditor->>DatabaseEditor: Render Referenzen Panel (rechts)

    Note over DatabaseEditor: Referenzen Panel zeigt:
    DatabaseEditor->>DatabaseEditor: Group by Operation
    Note over DatabaseEditor: Erstellt von: [TaskCreateNode]<br/>Gelesen von: [TaskQueryNode, TaskListWidget]<br/>Geändert von: [TaskUpdateNode]

    Note over TemplateAdmin: User klickt auf Node-Referenz
    TemplateAdmin->>DatabaseEditor: Click "TaskQueryNode"
    DatabaseEditor->>EventBus: publish('logicgraph:navigate-to-node', {nodeId})
    EventBus->>LogicGraph: handleNavigateToNode(nodeId)
    LogicGraph->>LogicGraph: Zoom to Node + Select
    LogicGraph->>LogicGraph: Highlight Node

    Note over TemplateAdmin: User sees Node in Logic Graph
```

**Debug Logs:**
```
[SchemaAnalyzer] Starting analysis... {nodeCount: 45}
[SchemaAnalyzer] Analyzing node: {nodeId: 'n1', nodeType: 'TaskCreateNode', operation: 'creates', collection: 'tasks', fields: ['title', 'status']}
[SchemaAnalyzer] Registered field usage: {collection: 'tasks', field: 'title', operation: 'creates', nodeId: 'n1'}
[SchemaAnalyzer] ✅ Analysis complete: {collections: 3, nodeReferences: 45, timestamp: '2025-12-06T...'}
[DatabaseEditor] Collection selected: {collection: 'tasks'}
[DatabaseEditor] Loading schema for: {collection: 'tasks'}
[DatabaseEditor] Field selected: {field: 'title'}
[DatabaseEditor] 📊 CURRENT STATE: {collections: 3, selectedCollection: 'tasks', selectedField: 'title'}
```

**Implementation Note:** DB-Integration (Collection/Field CRUD) currently uses `alert()` placeholders. Real database operations via DatabaseConfigService + Adapters planned.

---

## Launcher-Only Enforcement Flow (Phase 1.5.11)

> **HYBRID Strategy:** Context Check (O(1)) + JWT Validation (Signed Token)

### Layer 1: Context Check (Direct Template Start Prevention)

```mermaid
sequenceDiagram
    participant User
    participant Browser as Browser Tab
    participant TemplateApp
    participant LauncherContextProvider

    Note over User: Scenario 1: DIRECT START (window.opener == null)
    User->>Browser: Type URL directly: https://localhost:3000/?templateId=X
    Browser->>TemplateApp: Load page
    TemplateApp->>LauncherContextProvider: Mount Component
    LauncherContextProvider->>LauncherContextProvider: isLauncherContext()
    LauncherContextProvider->>LauncherContextProvider: Check: window.opener !== null?
    LauncherContextProvider->>LauncherContextProvider: ❌ FAIL (opener == null)
    LauncherContextProvider->>TemplateApp: LauncherBlockedScreen

    Note over User: Scenario 2: LAUNCHED FROM LAUNCHER (window.opener !== null)
    User->>Browser: Click "Launch Template" in GameForge Launcher
    Browser->>Browser: window.open(templateUrl + '?launchToken=...')
    Browser->>TemplateApp: Load page
    TemplateApp->>LauncherContextProvider: Mount Component
    LauncherContextProvider->>LauncherContextProvider: isLauncherContext()
    LauncherContextProvider->>LauncherContextProvider: Check: window.opener !== null?
    LauncherContextProvider->>LauncherContextProvider: ✅ PASS (opener exists)
    LauncherContextProvider->>LauncherContextProvider: Check: launchToken in URL?
    LauncherContextProvider->>LauncherContextProvider: ✅ PASS (token exists)
    LauncherContextProvider->>LauncherContextProvider: Proceed to Layer 2
```

### Layer 2: JWT Token Validation (Server-Side Verification)

```mermaid
sequenceDiagram
    participant TemplateApp
    participant LauncherAuthService
    participant ServerAPI as Server API
    participant EventBus

    Note over TemplateApp: Extract Token from URL
    TemplateApp->>LauncherAuthService: validateLaunchToken(token)
    
    LauncherAuthService->>LauncherAuthService: Check: Token exists?
    alt Token Missing
        LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_MISSING')
        LauncherAuthService->>EventBus: publish('launcher:auth:failed', {code: 'TOKEN_MISSING'})
    else Token Exists
        LauncherAuthService->>LauncherAuthService: Extract JWT payload (NO verification yet)
        LauncherAuthService->>LauncherAuthService: Check: expiresAt > Date.now()?
        
        alt Token Expired
            LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_EXPIRED')
            LauncherAuthService->>EventBus: publish('launcher:auth:expired')
        else Token Not Expired
            LauncherAuthService->>ServerAPI: POST /api/validate-launch-token
            Note over ServerAPI: Server-Side Verification
            ServerAPI->>ServerAPI: Verify JWT Signature (with launcher secret key)
            ServerAPI->>ServerAPI: Check revocation blacklist
            
            alt Signature Invalid or Revoked
                ServerAPI-->>LauncherAuthService: {valid: false, error: 'TOKEN_INVALID'}
                LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_INVALID')
                LauncherAuthService->>EventBus: publish('launcher:auth:failed', {code: 'TOKEN_INVALID'})
            else Signature Valid and Not Revoked
                ServerAPI-->>LauncherAuthService: {valid: true, claims: {...}}
                LauncherAuthService->>LauncherAuthService: ✅ Set isAuthenticated = true
                LauncherAuthService->>EventBus: publish('launcher:auth:success', {userId, templateId})
            end
        end
    end
```

### Layer 3: Template Access (Premium Feature)

```mermaid
sequenceDiagram
    participant TemplateAdmin as Template Admin
    participant EditorUI
    participant LauncherAuthService
    participant TemplateSettings

    Note over TemplateAdmin: Template Settings: Enable "Launcher-Only" Mode
    TemplateAdmin->>EditorUI: Open Template Settings
    EditorUI->>TemplateSettings: Show "Launcher-Only Enforcement" Checkbox
    TemplateAdmin->>TemplateSettings: Toggle: ✅ "Require Launcher"
    
    Note over TemplateSettings: Store: launcherRequired = true, signingKey = auto-generated
    TemplateSettings->>TemplateSettings: Save to localStorage + Appwrite

    Note over TemplateAdmin: Test: Direct Access vs Launcher
    TemplateAdmin->>EditorUI: Click "Test Direct Access"
    EditorUI->>LauncherAuthService: Check isLauncherContext()
    alt Direct Access (no window.opener)
        LauncherAuthService->>EditorUI: ❌ BLOCKED - LauncherBlockedScreen
    else Launched from Launcher
        LauncherAuthService->>EditorUI: ✅ ALLOWED - Show Editor
    end
```

**Debug Logs:**
```
[LauncherContextProvider] 🚀 Mount: Checking launcher context...
[LauncherContextProvider] Layer 1 Check: window.opener = ${window.opener ? 'present' : 'null'}, launchToken = ${hasToken ? 'yes' : 'no'}
[LauncherAuthService] 🎯 TRIGGERED - Auth State Snapshot:
  {
    "isLauncherContext": true,
    "hasWindowOpener": true,
    "hasLaunchToken": true,
    "tokenExpired": false,
    "timestamp": "2025-12-06T10:30:45.123Z"
  }
[LauncherAuthService] Layer 2: Validating JWT signature...
[ServerAPI] POST /api/validate-launch-token
[ServerAPI] ✅ Signature valid, token not revoked
[LauncherContextProvider] ✅ Authentication Success: userId='user-123', templateId='template-456'
[EventBus] publish('launcher:auth:success', {userId, templateId})
```

---

## Launcher-Only Enforcement Flow (Phase 1.5.11)

> **HYBRID Strategy:** Context Check (O(1)) + JWT Validation (Signed Token)

### Layer 1: Context Check (Direct Template Start Prevention)

```mermaid
sequenceDiagram
    participant User
    participant Browser as Browser Tab
    participant TemplateApp
    participant LauncherContextProvider

    Note over User: Scenario 1: DIRECT START (window.opener == null)
    User->>Browser: Type URL directly: https://localhost:3000/?templateId=X
    Browser->>TemplateApp: Load page
    TemplateApp->>LauncherContextProvider: Mount Component
    LauncherContextProvider->>LauncherContextProvider: isLauncherContext()
    LauncherContextProvider->>LauncherContextProvider: Check: window.opener !== null?
    LauncherContextProvider->>LauncherContextProvider: ❌ FAIL (opener == null)
    LauncherContextProvider->>TemplateApp: LauncherBlockedScreen

    Note over User: Scenario 2: LAUNCHED FROM LAUNCHER (window.opener !== null)
    User->>Browser: Click "Launch Template" in GameForge Launcher
    Browser->>Browser: window.open(templateUrl + '?launchToken=...')
    Browser->>TemplateApp: Load page
    TemplateApp->>LauncherContextProvider: Mount Component
    LauncherContextProvider->>LauncherContextProvider: isLauncherContext()
    LauncherContextProvider->>LauncherContextProvider: Check: window.opener !== null?
    LauncherContextProvider->>LauncherContextProvider: ✅ PASS (opener exists)
    LauncherContextProvider->>LauncherContextProvider: Check: launchToken in URL?
    LauncherContextProvider->>LauncherContextProvider: ✅ PASS (token exists)
    LauncherContextProvider->>LauncherContextProvider: Proceed to Layer 2
```

### Layer 2: JWT Token Validation (Server-Side Verification)

```mermaid
sequenceDiagram
    participant TemplateApp
    participant LauncherAuthService
    participant ServerAPI as Server API
    participant EventBus

    Note over TemplateApp: Extract Token from URL
    TemplateApp->>LauncherAuthService: validateLaunchToken(token)
    
    LauncherAuthService->>LauncherAuthService: Check: Token exists?
    alt Token Missing
        LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_MISSING')
        LauncherAuthService->>EventBus: publish('launcher:auth:failed', {code: 'TOKEN_MISSING'})
    else Token Exists
        LauncherAuthService->>LauncherAuthService: Extract JWT payload (NO verification yet)
        LauncherAuthService->>LauncherAuthService: Check: expiresAt > Date.now()?
        
        alt Token Expired
            LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_EXPIRED')
            LauncherAuthService->>EventBus: publish('launcher:auth:expired')
        else Token Not Expired
            LauncherAuthService->>ServerAPI: POST /api/validate-launch-token
            Note over ServerAPI: Server-Side Verification
            ServerAPI->>ServerAPI: Verify JWT Signature (with launcher secret key)
            ServerAPI->>ServerAPI: Check revocation blacklist
            
            alt Signature Invalid or Revoked
                ServerAPI-->>LauncherAuthService: {valid: false, error: 'TOKEN_INVALID'}
                LauncherAuthService->>LauncherAuthService: ❌ Throw LauncherContextError('TOKEN_INVALID')
                LauncherAuthService->>EventBus: publish('launcher:auth:failed', {code: 'TOKEN_INVALID'})
            else Signature Valid and Not Revoked
                ServerAPI-->>LauncherAuthService: {valid: true, claims: {...}}
                LauncherAuthService->>LauncherAuthService: ✅ Set isAuthenticated = true
                LauncherAuthService->>EventBus: publish('launcher:auth:success', {userId, templateId})
            end
        end
    end
```

**Debug Logs:**
```
[LauncherContextProvider] 🚀 Mount: Checking launcher context...
[LauncherContextProvider] Layer 1 Check: window.opener = ${window.opener ? 'present' : 'null'}, launchToken = ${hasToken ? 'yes' : 'no'}
[LauncherAuthService] 🎯 TRIGGERED - Auth State Snapshot:
  {
    "isLauncherContext": true,
    "hasWindowOpener": true,
    "hasLaunchToken": true,
    "tokenExpired": false,
    "timestamp": "2025-12-06T10:30:45.123Z"
  }
[LauncherAuthService] Layer 2: Validating JWT signature...
[ServerAPI] POST /api/validate-launch-token
[ServerAPI] ✅ Signature valid, token not revoked
[LauncherContextProvider] ✅ Authentication Success: userId='user-123', templateId='template-456'
[EventBus] publish('launcher:auth:success', {userId, templateId})
```

---

# EventBus Event Catalog

## Logic Graph Events

| Event | Publisher | Subscriber(s) | Payload |
|-------|-----------|---------------|---------|
| `layer:item-added` | LayerLibraryService | LayersPanel | `{item: LayerItem}` |
| `layer:item-removed` | LayerLibraryService | LayersPanel | `{itemId: string}` |
| `layer:item-updated` | LayerLibraryService | LayersPanel, Canvas | `{item: LayerItem}` |
| `canvas:item-loaded` | CanvasSessionService | LayersPanel | `{layerItemId, canvasId}` |
| `canvas:selection-changed` | SelectionService | LayersPanel, Inspector | `{nodes: Set, groups: Set}` |
| `canvas:viewbox-changed` | ZoomService | LogicGraphCanvas | `{viewBox: ViewBox}` |
| `canvas:nodes-moved` | DragService | LayersPanel | `{nodeIds: string[], positions: Position[]}` |
| `canvas:drag-ended` | DragService | PersistenceService | `{nodeIds: string[]}` |
| `layer:node-selected` | LayersPanel | SelectionService | `{nodeId, ctrlKey}` |
| `layer:group-selected` | LayersPanel | SelectionService | `{groupId, ctrlKey}` |
| `layer:clear-selection` | LayersPanel | SelectionService | `void` |
| `logicgraph:group:created` | GroupService | LayersPanel | `{group: Group}` |
| `logicgraph:group:deleted` | GroupService | LayersPanel, Canvas | `{groupId: string}` |
| `logicgraph:group:collapsed` | GroupService | Canvas | `{groupId: string}` |
| `logicgraph:group:expanded` | GroupService | Canvas | `{groupId: string}` |
| `logicgraph:connection:created` | ConnectionService | Canvas | `{connection: Connection}` |
| `logicgraph:connection:removed` | ConnectionService | Canvas | `{connectionId: string}` |

## UI Editor Events

| Event | Publisher | Subscriber(s) | Payload |
|-------|-----------|---------------|---------|
| `ui:widget-added` | UIEditorPanel | WidgetInspector | `{widgetId: string}` |
| `ui:widget-selected` | UIEditorCanvas | WidgetInspector | `{widgetId: string}` |
| `ui:widget-style-changed` | WidgetStyleService | UIEditorCanvas | `{widgetId, prop, value}` |
| `window:created` | WindowDefinitionService | WindowsEditor | `{windowId: string}` |
| `window:updated` | WindowDefinitionService | WindowsEditor | `{windowId, changes}` |
| `window:deleted` | WindowDefinitionService | WindowsEditor | `{windowId: string}` |

## ECS Events

| Event | Publisher | Subscriber(s) | Payload |
|-------|-----------|---------------|---------|
| `entity:created` | EntityManager | World, UI | `{entity: Entity}` |
| `entity:updated` | EntityManager | World, UI | `{entity: Entity}` |
| `entity:deleted` | EntityManager | World, UI | `{entityId: string}` |
| `stat:changed` | StatManager | DerivedStatCalculator, UI | `{entityId, statKey, oldValue, newValue, source, timestamp}` |
| `stat:recalculated` | StatManager | UI | `{entityId, statKey, baseValue, finalValue, modifiers, calculationSteps}` |
| `stat:modifier-added` | StatManager | UI | `{entityId, statKey, modifier}` |
| `stat:modifier-removed` | StatManager | UI | `{entityId, statKey, modifierId}` |
| `stat:modifiers-removed-by-source` | StatManager | UI | `{entityId, source}` |
| `stat:deleted` | StatManager | UI | `{entityId, statKey}` |
| `stats:cleared` | StatManager | UI | `{entityId}` |
| `template:created` | TemplateManager | UI | `{template: EntityTemplate}` |
| `template:updated` | TemplateManager | UI | `{template: EntityTemplate}` |
| `template:deleted` | TemplateManager | UI | `{templateId: string}` |
| `relation:parent-set` | RelationManager | UI | `{childId, parentId, cascadeDelete}` |
| `relation:parent-removed` | RelationManager | UI | `{childId, parentId}` |
| `relation:cascade-delete` | RelationManager | UI | `{entityId, cascadeDelete, deletedIds, updatedIds}` |
| `relation:reference-added` | RelationManager | UI | `{sourceId, targetId, cascadeDelete}` |
| `relation:reference-removed` | RelationManager | UI | `{sourceId, targetId}` |
| `world:entity-selected` | World | UI, Inspector | `{entityId: string}` |
| `world:project-loaded` | World | UI | `{state: ProjectState}` |

## Project & Auth Events

| Event | Publisher | Subscriber(s) | Payload |
|-------|-----------|---------------|---------|
| `project:loaded` | ProjectManager | App, ServiceLifecycle | `{projectId: string}` |
| `project:saved` | ProjectManager | App | `{projectId: string}` |
| `project:closed` | ProjectManager | ServiceLifecycle | `{projectId: string}` |
| `auth:login-success` | AuthService | ProjectManager | `{userId: string}` |
| `auth:logout` | AuthService | App | `void` |
| `auth:session-expired` | AuthService | App | `void` |
| `asset:registered` | AssetRegistryService | AssetBrowser | `{assetId: string}` |
| `asset:deleted` | AssetRegistryService | AssetBrowser | `{assetId: string}` |

## Graph Execution Events

| Event | Publisher | Subscriber(s) | Payload |
|-------|-----------|---------------|---------|
| `graph:execution-started` | GraphInterpreter | DebugManager | `{graphId: string}` |
| `graph:execution-completed` | GraphInterpreter | DebugManager | `{graphId, result}` |
| `graph:node-executed` | GraphInterpreter | NodeExecutionMonitor | `{nodeId, inputs, outputs}` |
| `graph:execution-error` | GraphInterpreter | DebugManager | `{nodeId, error}` |

---

## Known Critical Paths with Bugs

### BUG-001: Widget Drop Flow
**Status:** ✅ FIXED  
**Path:** `WidgetPicker → UIEditorPanel → WidgetManifest → WidgetRegistry`  
**Symptom:** Drag & Drop von Widgets auf Canvas/Section passiert nichts

### BUG-002: Asset Registry Sync
**Status:** ✅ FIXED  
**Path:** `AssetRegistryService → DataService → Appwrite`  
**Symptom:** Assets nur in localStorage, nicht in Appwrite

### BUG-003: Editor Tab Switch
**Status:** 🔴 OPEN  
**Path:** `TabSystem → LogicGraphPanel → ServiceLifecycleManager → UIEditorPanel`  
**Symptom:** Canvas freeze nach Logic Graph → UI/Windows Editor switch

---

# Circular Dependency Analysis (Phase 0.8)

> Report: `docs/reports/ARCHITECTURE_CLEANUP_REPORT.md`  
> Tool: madge | Last Run: 2025-11-30 | Total: 16 Cycles

## Critical Cycles (6) - Refactoring Required

### ECS Core Cycles (3)
```
src/core/ecs/types.ts
       ↓
src/core/ecs/ISystem.ts
       ↓
src/core/ecs/ComponentManager.ts
       ↓ (back to types.ts)
```
**Impact:** ECS-Basistypen zirkulär verknüpft  
**Solution:** Types in separate `ecs-base-types.ts` extrahieren

### LogicGraph Service Cycles (3)
```
CanvasSessionService ←→ GroupBoundsService ←→ LogicGraphGroupService
```
**Impact:** Services rufen sich gegenseitig auf  
**Solution:** Event-basierte Kommunikation über EventBus

## Medium Cycles (5) - UI Editor Components
```
UIEditorPanel.tsx → Section.tsx → Column.tsx → WidgetWrapper.tsx
       ↑___________________________________________________|
```
**Impact:** Bidirektionale Props zwischen Komponenten  
**Solution:** Context API für shared state

## Low Cycles (5) - Barrel File Re-exports
```
types/index.ts → specific-type.ts → types/index.ts
```
**Impact:** Kein Runtime-Problem, nur Build-Zeit  
**Status:** ACCEPTED

---

# Flow Statistics

| Category | Count | Description |
|----------|-------|-------------|
| Logic Graph Flows | 10 | Node/Group/Connection/Selection/Zoom |
| Service Lifecycle Flows | 4 | Init/Save/Load/Cleanup |
| UI Editor Flows | 4 | Widget Drop/Select/Update, Window |
| ECS Flows | 8 | Entity/Component/System/Stat/Template/Relation/Event/World |
| Graph Engine Flows | 7 | Node Addition, Connection, Interpreter, Validator, Factory, Connection Lifecycle, ExecutionContext |
| Auth & Data Flows | 2 | Login, Asset Sync |
| **Total Flows** | **35** | |
| **Total Events** | **41** | EventBus Event Catalog |

---

# Quick Reference: Service → Events

| Service | Publishes | Subscribes To |
|---------|-----------|---------------|
| LayerLibraryService | `layer:item-added/removed/updated` | - |
| CanvasSessionService | `canvas:item-loaded` | `layer:*` |
| LogicGraphSelectionService | `canvas:selection-changed` | `layer:node/group-selected` |
| LogicGraphZoomService | `canvas:viewbox-changed` | - |
| LogicGraphDragService | `canvas:nodes-moved`, `canvas:drag-ended` | - |
| LogicGraphGroupService | `logicgraph:group:*` | `canvas:selection-changed` |
| LogicGraphConnectionService | `logicgraph:connection:*` | - |
| EntityManager | `ecs:entity-*` | - |
| ComponentManager | `ecs:component-*` | - |
| StatManager | `ecs:stat-*` | `ecs:component-updated` |
| AuthService | `auth:*` | - |
| ProjectManager | `project:*` | `auth:login-success` |
| WidgetStyleService | `ui:widget-style-changed` | - |
| WindowDefinitionService | `window:*` | - |
| GraphInterpreter | `graph:execution-*`, `graph:node-executed` | - |
| Graph | `logicgraph:node-added`, `logicgraph:connection:created` | - |
| NodeBase | Node-specific events | - |
| ExecutionContext | - | - |
| GraphValidator | - | - |
| Connection | - | - |
| nodeFactory | - | - |
| DataflowServiceRegistry | - | - |

---

# Dataflow Debugging System Flow

## Debug Flag Toggle Flow

```mermaid
sequenceDiagram
    participant AdminPanel as AdminDashboard
    participant SystemTest as SystemTestPanel
    participant DFPanel as DataflowDebuggingPanel
    participant DFRegistry as DataflowServiceRegistry
    participant localStorage
    participant Window

    AdminPanel->>SystemTest: Open "System Tests" Tab
    SystemTest->>DFPanel: Select "Dataflow Debug" SubTab
    DFPanel->>DFRegistry: getState()
    DFRegistry->>localStorage: load('gameforge_debug_flags')
    localStorage-->>DFRegistry: savedFlags
    DFRegistry-->>DFPanel: {services, categories}
    DFPanel->>DFPanel: Render Checkbox List
    
    Note over DFPanel: User clicks checkbox
    DFPanel->>DFRegistry: toggleService('service-id')
    DFRegistry->>Window: window.__DEBUG_XXX__ = true/false
    DFRegistry->>localStorage: save({flags})
    DFRegistry->>DFPanel: notify (subscription)
    DFPanel->>DFPanel: Re-render with new state
```

## Debug Log Output Flow

```mermaid
sequenceDiagram
    participant User
    participant Service as AnyService
    participant Window
    participant Console as Browser Console

    User->>Service: Trigger Action (e.g., drag node)
    Service->>Window: Check window.__DEBUG_XXX__
    alt Debug Flag = true
        Window-->>Service: true
        Service->>Console: console.log('[Service] Action: {data}')
    else Debug Flag = false
        Window-->>Service: false
        Note over Service: Skip console.log
    end
```

## Step Fetch Flow

```mermaid
sequenceDiagram
    participant AdminPanel as AdminDashboard
    participant SystemTest as SystemTestPanel
    participant DFPanel as DataflowDebuggingPanel
    participant DFRegistry as DataflowServiceRegistry
    participant Service as AnyService (C–J)

    AdminPanel->>SystemTest: Open "System Tests" Tab
    SystemTest->>DFPanel: Select "Dataflow Debug" SubTab
    Note over DFPanel: User opens Steps menu (…)
    DFPanel->>DFRegistry: getSteps(serviceId)
    alt Service has explicit steps
        DFRegistry-->>DFPanel: [{stepId, stepName}] list
    else No explicit steps
        DFRegistry-->>DFPanel: [Default] fallback step
    end
    DFPanel->>DFPanel: Render steps popover with ▶ per step and ▶▶ (all)
```

## Library Debug Trigger Flow (Core Library)

```mermaid
sequenceDiagram
    participant AdminPanel as AdminDashboard
    participant DFPanel as DataflowDebuggingPanel
    participant DFRegistry as DataflowServiceRegistry
    participant Library as Core Library Modules
    participant Console as Browser Console

    AdminPanel->>DFPanel: Open Dataflow Debug
    DFPanel->>DFRegistry: triggerService('movement-system')
    DFRegistry->>Library: invoke module-level callback
    Library->>Console: log("[MovementSystem] 🎯 TRIGGERED - Library definition available")

    Note over DFPanel: Repeat for physics-system, health-system, components, ...
```

## Step Trigger Flow

```mermaid
sequenceDiagram
    participant User
    participant DFPanel as DataflowDebuggingPanel
    participant DFRegistry as DataflowServiceRegistry
    participant Service as AnyService (C–J)
    participant Console as Browser Console

    Note over User: Click ▶ on a specific step
    User->>DFPanel: Trigger step(stepId)
    DFPanel->>DFRegistry: triggerStep(serviceId, stepId)
    DFRegistry->>Service: invoke registered step callback
    Service->>Console: log("[Service] ▶ step executed", payload)

    Note over User: Or click ▶▶ to run all steps
    User->>DFPanel: Trigger all steps
    DFPanel->>DFRegistry: triggerAllSteps(serviceId)
    loop For each step in order
        DFRegistry->>Service: invoke step callback
        Service->>Console: log("[Service] ▶ step executed", payload)
    end
```

## Utility Services Debug Trigger Flow (Phase 0.9.9)

```mermaid
sequenceDiagram
    participant AdminPanel as AdminDashboard
    participant DFPanel as DataflowDebuggingPanel
    participant DFRegistry as DataflowServiceRegistry
    participant Utilities as Utility Modules
    participant Console as Browser Console

    AdminPanel->>DFPanel: Open Dataflow Debug
    DFPanel->>DFRegistry: triggerService('style-manager')
    DFRegistry->>Utilities: invoke UtilityDebugTriggers callback
    Utilities->>Console: log("[styleManager] 🎯 MODULE-LEVEL TRIGGERED - Utility functions available")

    Note over DFPanel: Includes: googleFonts, RuntimeContext, DerivedStatCalculator, Renderer_fix
```

## Server Request/Response Flow (Phase 0.9.10)

```mermaid
sequenceDiagram
    participant Client as Browser (GameForge Studio)
    participant API as Server API (Node)
    participant Appwrite as Appwrite Backend
    participant Console as Server Logs

    Note over Client: UI Action (e.g., Login, Project Load)
    Client->>API: HTTP Request (JSON, requestId)
    API->>Console: [API] ▶ request start { requestId, route }
    API->>Appwrite: SDK call (databases / account)
    Appwrite-->>API: Response (status, data)
    alt success
        API->>Console: [API] ✅ success { requestId, ms }
        API-->>Client: 200 OK (payload)
    else error
        API->>Console: [API] ❌ error { requestId, code, message }
        API-->>Client: 4xx/5xx (error)
    end
```

## Auth Flow (Client ↔ Server) (Phase 0.9.10)

```mermaid
sequenceDiagram
    participant UI as Auth UI
    participant AuthClient as AuthService (Client)
    participant AuthServer as AuthService (Server)
    participant Appwrite as Appwrite Account
    participant Console as Server Logs

    UI->>AuthClient: login(email, password)
    AuthClient->>AuthServer: POST /auth/login { email, password, requestId }
    AuthServer->>Console: [Auth] ▶ login start { requestId }
    AuthServer->>Appwrite: account.createEmailSession()
    Appwrite-->>AuthServer: session | error
    alt session created
        AuthServer->>Console: [Auth] ✅ login { userId, requestId }
        AuthServer-->>AuthClient: 200 OK (token)
        AuthClient-->>UI: login success
    else failed
        AuthServer->>Console: [Auth] ❌ login { requestId, reason }
        AuthServer-->>AuthClient: 401 Unauthorized
        AuthClient-->>UI: show error
    end
```

---

# Debug Instrumentation Flows (Phase 0.9)

## Library Components Debug Trigger Flow (Phase 0.9.8)

```mermaid
sequenceDiagram
    participant DFPanel as DataflowDebugging Panel
    participant Registry as DataflowServiceRegistry
    participant Triggers as LibraryDebugTriggers
    participant Systems as Library Systems/Components
    participant Console as Browser Console

    Note over DFPanel: User clicks Trigger button for library service
    DFPanel->>Registry: triggerService('movement-system')
    Registry->>Registry: Set window.__TRIGGER_MOVEMENT_SYSTEM__ = true
    Registry->>Triggers: (Callback registered at init)
    Triggers->>Systems: Detect trigger flag
    Systems->>Console: log("[MovementSystem] 🎯 MODULE-LEVEL TRIGGERED - { registeredEntities: N, activeMovement: true }")
    Registry->>Registry: After 100ms: window.__TRIGGER_MOVEMENT_SYSTEM__ = false
    
    Note over Triggers: Includes 19 services:<br/>Systems: Movement, Physics, PlayerInput, Health, AIPatrol, Logic, Scoring<br/>Bases: ComponentBase, SystemBase<br/>Validator: ComponentValidator<br/>Components: Position, Velocity, Sprite, Health, PlayerInput, PhysicsBody, Collider, Score, AIPatrol
```

## Utility Services Debug Trigger Flow (Phase 0.9.9)

```mermaid
sequenceDiagram
    participant DFPanel as DataflowDebugging Panel
    participant Registry as DataflowServiceRegistry
    participant Triggers as UtilityDebugTriggers
    participant Utilities as Utility Modules
    participant Console as Browser Console

    Note over DFPanel: User triggers utility service
    DFPanel->>Registry: triggerService('style-manager')
    Registry->>Registry: Set window.__TRIGGER_STYLE_MANAGER__ = true
    Registry->>Triggers: (Callback registered at init)
    Triggers->>Utilities: Detect trigger flag
    Utilities->>Console: log("[styleManager] 🎯 MODULE-LEVEL TRIGGERED - { injectedStyles: N, registeredClasses: [...] }")
    Registry->>Registry: After 100ms: reset flag
    
    Note over Triggers: Includes 5 services:<br/>styleManager, googleFonts, RuntimeContext, DerivedStatCalculator, Renderer_fix
```

## UI Components Debug Trigger Flow (Phase 0.9.11)

```mermaid
sequenceDiagram
    participant DFPanel as DataflowDebugging Panel
    participant Registry as DataflowServiceRegistry
    participant Component as React Component/Service
    participant Console as Browser Console

    Note over DFPanel: User triggers UI component
    DFPanel->>Registry: triggerService('ui-editor-panel')
    Registry->>Registry: Set window.__TRIGGER_UI_EDITOR_PANEL__ = true
    Component->>Component: useEffect detects trigger flag
    Component->>Console: log("[UIEditorPanel] 🎯 One-shot triggered - { widgets: N, selectedWidget: 'X', mode: 'edit' }")
    Registry->>Registry: After 100ms: reset flag
    
    Note over Component: Includes 20 UI components:<br/>Panels: UIEditor, LogicGraph, Window, Library, LayersPanel, etc.<br/>Widgets: LabelWidget<br/>Modals: ExtendedPropertiesModal
```

## Debug Services Debug Trigger Flow (Phase 0.9.11)

```mermaid
sequenceDiagram
    participant DFPanel as DataflowDebugging Panel
    participant Registry as DataflowServiceRegistry
    participant DebugService as Debug Service
    participant Console as Browser Console

    Note over DFPanel: User triggers debug service
    DFPanel->>Registry: triggerService('execution-flow-tracker')
    Registry->>Registry: Set window.__TRIGGER_EXECUTION_FLOW__ = true
    DebugService->>DebugService: Detect trigger
    DebugService->>Console: log("[ExecutionFlow] 🎯 One-shot triggered - { activeFlows: N, trackedNodes: [...], performanceMetrics: {...} }")
    Registry->>Registry: After 100ms: reset flag
    
    Note over DebugService: Includes 11 debug services:<br/>ExecutionFlowTracker, NodeExecutionMonitor, EventBusLogger,<br/>DevTools, DebugManager, LogicGraphDebug, LocalStorageCleanup,<br/>HotReloadManager, WidgetStateManager, ViteHMRIntegration, TestLogger
```

## React Hooks Debug Trigger Flow (Phase 0.9.11)

```mermaid
sequenceDiagram
    participant DFPanel as DataflowDebugging Panel
    participant Registry as DataflowServiceRegistry
    participant Hook as Custom React Hook
    participant Console as Browser Console

    Note over DFPanel: User triggers React Hook
    DFPanel->>Registry: triggerService('hook-logic-graph-state')
    Registry->>Registry: Set window.__TRIGGER_HOOK_LOGIC_GRAPH_STATE__ = true
    Hook->>Hook: useEffect detects trigger (in host component)
    Hook->>Console: log("[useLogicGraphState] 🎯 One-shot triggered - { nodes: N, connections: M, selectedNodes: [...], viewport: {...} }")
    Registry->>Registry: After 100ms: reset flag
    
    Note over Hook: Includes 8 React Hooks:<br/>useTaskListStyles, useDynamicSpacer,<br/>useLayersPanelEvents/Handlers/Selection,<br/>useLogicGraphState/Handlers/Events
```

---

# Asset & Admin Management Flows (2025-12-03)

## Single Asset Mode Flow

```mermaid
sequenceDiagram
    participant User
    participant LibraryPanel
    participant AssetMgrSvc as AssetManagerService
    participant Storage as localStorage
    participant Console

    Note over User: User clicks on Project in Library
    User->>LibraryPanel: Click on Project Tile
    LibraryPanel->>AssetMgrSvc: loadAsset(projectId)
    AssetMgrSvc->>AssetMgrSvc: unloadAllAssets() // Single Asset Mode
    Note over AssetMgrSvc: Clears ALL loaded assets first
    AssetMgrSvc->>Storage: Remove old asset keys
    AssetMgrSvc->>AssetMgrSvc: Load new asset
    AssetMgrSvc->>Storage: Save new asset as only loaded
    AssetMgrSvc->>Console: log("[AssetManager] Single Asset Mode: Only 1 project active")
```

## Widget Category Change Flow (RMB Context Menu)

```mermaid
sequenceDiagram
    participant User
    participant LibraryPanel
    participant ContextMenu
    participant DataService as dataService
    participant Appwrite as Appwrite DB
    participant Console

    Note over User: User right-clicks widget (SuperAdmin only)
    User->>LibraryPanel: Right-click on Widget
    LibraryPanel->>LibraryPanel: Check isSuperAdmin()
    LibraryPanel->>ContextMenu: Show category options
    Note over ContextMenu: Logic Graph Design Style<br/>#3a3a3d background, 12px font
    User->>ContextMenu: Select new category
    ContextMenu->>LibraryPanel: handleChangeWidgetCategory(item, newCategory)
    LibraryPanel->>DataService: update('WIDGETS', dbId, { category })
    DataService->>Appwrite: updateDocument(widgets, id, { category })
    Appwrite-->>DataService: Success
    DataService-->>LibraryPanel: Updated
    LibraryPanel->>LibraryPanel: Update local state
    LibraryPanel->>Console: log("[LibraryPanel] ✅ Widget category changed")
```

---

# Persistence & Adapter Flows (2025-12-05)

## StatPersistenceService Database Flow

```mermaid
sequenceDiagram
    participant StatManager
    participant StatPersistence as StatPersistenceService
    participant Appwrite as Appwrite DB
    participant Console

    Note over StatManager: Load stat schema from template
    StatManager->>StatPersistence: loadSchema(templateId)
    StatPersistence->>Appwrite: listDocuments(STAT_SCHEMAS, [modId, templateId])
    Appwrite-->>StatPersistence: Schema documents
    StatPersistence->>StatPersistence: Map to StatDefinition[]
    StatPersistence-->>StatManager: StatDefinition[]
    StatPersistence->>Console: log("[StatPersistence] Loaded X schemas")

    Note over StatManager: Create entity stats
    StatManager->>StatPersistence: createEntityStats(entityId, definitions)
    loop For each definition
        StatPersistence->>StatPersistence: writeStat(entityId, key, defaultValue)
        StatPersistence->>Appwrite: createDocument(ENTITY_STATS, {...})
    end
    StatPersistence-->>StatManager: count
    StatPersistence->>Console: log("[StatPersistence] Created X entity stats")

    Note over StatManager: Read/Write stat values
    StatManager->>StatPersistence: readStat(entityId, statKey)
    StatPersistence->>Appwrite: listDocuments(ENTITY_STATS, [entityId, statKey])
    Appwrite-->>StatPersistence: Document with value
    StatPersistence-->>StatManager: value | null
```

## LocalFeatureAdapter Example Flow

```mermaid
sequenceDiagram
    participant Admin as Admin Panel
    participant Registry as DataflowServiceRegistry
    participant Adapter as LocalFeatureAdapter
    participant Data as In-Memory Map
    participant Console

    Note over Admin: Click Example Button
    Admin->>Registry: triggerExample('local-feature-adapter')
    Registry->>Adapter: exampleCallback()
    Adapter->>Console: log("🧪 EXAMPLE FLOW - Create Mock Feature Flow")
    
    Adapter->>Adapter: addFeature({title, description, priority})
    Adapter->>Data: Map.set(id, Feature)
    Adapter->>Console: log("🧪 Step 1: Created feature")
    
    Adapter->>Adapter: await 500ms
    Adapter->>Console: log("🧪 Step 2: Waited 500ms")
    
    Adapter->>Adapter: updateStatus(id, 'IN_REVIEW')
    Adapter->>Data: Map.set(id, updated)
    Adapter->>Console: log("🧪 Step 3: Updated status")
    
    Adapter->>Adapter: deleteFeature(id)
    Adapter->>Data: Map.delete(id)
    Adapter->>Console: log("🧪 Step 4: CLEANUP")
    Adapter->>Console: log("✅ EXAMPLE FLOW COMPLETE")
```

## LocalTicketAdapter Escalation Flow

```mermaid
sequenceDiagram
    participant Admin as Admin Panel
    participant Registry as DataflowServiceRegistry
    participant Adapter as LocalTicketAdapter
    participant Data as In-Memory Map
    participant Console

    Note over Admin: Click Example Button
    Admin->>Registry: triggerExample('local-ticket-adapter')
    Registry->>Adapter: exampleCallback()
    Adapter->>Console: log("🧪 EXAMPLE FLOW - Escalation Flow")
    
    Adapter->>Adapter: addTicket({title, type: 'BUG', priority: 'P1'})
    Adapter->>Data: Map.set(id, Ticket)
    Adapter->>Console: log("🧪 Step 1: Created ticket")
    
    Adapter->>Adapter: await 300ms
    Adapter->>Console: log("🧪 Step 2: Waited 300ms")
    
    Adapter->>Adapter: escalateTicket(id, 'Critical issue')
    Adapter->>Data: Map.set(id, {...ticket, status: 'ESCALATED'})
    Adapter->>Console: log("🧪 Step 3: Escalated ticket")
    
    Adapter->>Adapter: deleteTicket(id)
    Adapter->>Data: Map.delete(id)
    Adapter->>Console: log("🧪 Step 4: CLEANUP")
    Adapter->>Console: log("✅ EXAMPLE FLOW COMPLETE")
```

---

# Asset Management Flows (Phase 1.5.6)

> **Service**: AssetManagerService (Singleton)  
> **Debug Flags**: `window.__DEBUG_ASSET_MANAGER__`, `window.__TRIGGER_ASSET_MANAGER__`  
> **EventBus Events**: `asset:loaded`, `asset:saved`, `asset:unloaded`

## Asset Load Flow

```mermaid
sequenceDiagram
    participant User
    participant AssetLoaderDialog
    participant AssetManager as AssetManagerService
    participant Fetch as fetch()
    participant EventBus
    participant Services as LayerLibraryService/WidgetRegistryService/NodeRegistry

    Note over User: User opens Asset Loader Dialog
    User->>AssetLoaderDialog: Select Asset from List
    AssetLoaderDialog->>AssetManager: loadAsset(assetId)
    
    alt Asset already loaded
        AssetManager->>AssetManager: Check loadedAssets Map
        AssetManager-->>AssetLoaderDialog: return existing AssetManifest
    else Asset not loaded
        AssetManager->>Fetch: fetch(`/assets/${assetId}/manifest.json`)
        Fetch-->>AssetManager: manifest.json content
        AssetManager->>AssetManager: validateManifest(manifest)
        
        alt manifest.nodes exists
            loop Each node in manifest.nodes
                AssetManager->>Fetch: fetch(node.definitionFile)
                Fetch-->>AssetManager: node definition JSON
                AssetManager->>Services: NodeRegistry.register(nodeDefinition)
            end
        end
        
        alt manifest.widgets exists
            loop Each widget in manifest.widgets
                AssetManager->>Fetch: fetch(widget.definitionFile)
                Fetch-->>AssetManager: widget definition JSON
                AssetManager->>Services: WidgetRegistryService.registerWidget(widgetDef)
            end
        end
        
        alt manifest.functions exists
            loop Each function in manifest.functions
                AssetManager->>AssetManager: Store function reference
            end
        end
        
        AssetManager->>AssetManager: loadedAssets.set(assetId, manifest)
        AssetManager->>EventBus: publish('asset:loaded', {assetId, manifest})
        EventBus->>Services: Notify subscribers
        AssetManager-->>AssetLoaderDialog: return AssetManifest
    end
    
    AssetLoaderDialog->>User: Show "Asset loaded" confirmation
```

**Debug Trigger:**
```javascript
window.__DEBUG_ASSET_MANAGER__ = true;
window.DataflowRegistry.triggerService('asset-manager');
// Expected: [AssetManager] 🎯 TRIGGERED - State: {loadedCount, availableCount}
```

---

## Asset Save Flow (SuperAdmin)

```mermaid
sequenceDiagram
    participant SuperAdmin as SuperAdmin User
    participant AssetCreationDialog
    participant AssetManager as AssetManagerService
    participant LayerLibrary as LayerLibraryService
    participant NodeRegistry
    participant WidgetRegistry as WidgetRegistryService
    participant EventBus
    participant Storage as Server/DB

    Note over SuperAdmin: SuperAdmin clicks "Create Asset"
    SuperAdmin->>AssetCreationDialog: Open Dialog
    AssetCreationDialog->>SuperAdmin: Show form (name, description, items)
    
    SuperAdmin->>AssetCreationDialog: Select nodes/widgets/functions
    SuperAdmin->>AssetCreationDialog: Click "Save Asset"
    
    AssetCreationDialog->>AssetManager: saveAsset(assetData)
    
    AssetManager->>AssetManager: Generate assetId (UUID)
    AssetManager->>AssetManager: Build AssetManifest structure
    
    alt Include Nodes
        AssetManager->>NodeRegistry: getNodeDefinitions(selectedNodeIds)
        NodeRegistry-->>AssetManager: Node definitions
        AssetManager->>AssetManager: manifest.nodes = nodeRefs
    end
    
    alt Include Widgets
        AssetManager->>WidgetRegistry: getWidgetDefinitions(selectedWidgetIds)
        WidgetRegistry-->>AssetManager: Widget definitions
        AssetManager->>AssetManager: manifest.widgets = widgetRefs
    end
    
    alt Include Functions
        AssetManager->>AssetManager: manifest.functions = functionRefs
    end
    
    AssetManager->>Storage: POST /api/assets (manifest + files)
    Storage-->>AssetManager: {success: true, assetId}
    
    AssetManager->>AssetManager: loadedAssets.set(assetId, manifest)
    AssetManager->>EventBus: publish('asset:saved', {assetId, manifest, author})
    EventBus->>LayerLibrary: Notify → refresh available assets
    
    AssetManager-->>AssetCreationDialog: return {success, assetId}
    AssetCreationDialog->>SuperAdmin: Show "Asset saved" toast

```

**Required Role:** SuperAdmin only (checked via AuthService.hasRole('superadmin'))

---

## Asset Unload Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as UI Component
    participant AssetManager as AssetManagerService
    participant EventBus
    participant Services as LayerLibraryService/WidgetRegistryService/NodeRegistry

    User->>UI: Click "Unload Asset" button
    UI->>AssetManager: unloadAsset(assetId)
    
    alt Asset is loaded
        AssetManager->>AssetManager: Get manifest from loadedAssets
        
        alt manifest.nodes exists
            loop Each node in manifest.nodes
                AssetManager->>Services: NodeRegistry.unregister(nodeId)
            end
        end
        
        alt manifest.widgets exists
            loop Each widget in manifest.widgets
                AssetManager->>Services: WidgetRegistryService.unregisterWidget(widgetId)
            end
        end
        
        AssetManager->>AssetManager: loadedAssets.delete(assetId)
        AssetManager->>EventBus: publish('asset:unloaded', {assetId})
        EventBus->>Services: Notify subscribers → cleanup
        AssetManager-->>UI: return true
    else Asset not loaded
        AssetManager-->>UI: return false (no-op)
    end
    
    UI->>User: Update UI (remove from loaded list)
```

---

## Asset EventBus Events

| Event | Payload | Emitter | Subscribers |
|-------|---------|---------|-------------|
| `asset:loaded` | `{assetId: string, manifest: AssetManifest}` | AssetManagerService | LayerLibraryService, UI Components |
| `asset:saved` | `{assetId: string, manifest: AssetManifest, author: string}` | AssetManagerService | Admin Panel, LayerLibraryService |
| `asset:unloaded` | `{assetId: string}` | AssetManagerService | LayerLibraryService, WidgetRegistryService |

---

## Database Connection Flow (DB Editor)

```mermaid
sequenceDiagram
    participant User
    participant DBEditor as DatabaseEditor
    participant Dialog as DBConnectionDialog
    participant LocalStorage
    participant DataService
    participant Appwrite

    User->>DBEditor: Open DB Editor Tab
    DBEditor->>LocalStorage: getItem('db-editor-connection')
    
    alt Connection exists
        LocalStorage-->>DBEditor: Saved connection (JSON)
        DBEditor->>DBEditor: Parse & setConnectedDB(connection)
        Note over DBEditor: Connection Badge zeigt:<br/>📦 Asset Name oder 📋 Template Name
        DBEditor->>DataService: getAll(connection.collectionName)
        DataService->>Appwrite: Query collection
        Appwrite-->>DataService: Return documents
        DataService-->>DBEditor: Collections/Data
    else No connection
        DBEditor->>Dialog: setShowConnectionDialog(true)
        Dialog->>DataService: getAll('ASSETS')
        DataService->>Appwrite: Query ASSETS collection
        Appwrite-->>DataService: Asset docs
        Dialog->>DataService: getAll('PROJECTS')
        DataService->>Appwrite: Query PROJECTS collection
        Appwrite-->>DataService: Template docs
        
        Dialog->>User: Show Asset/Template List (Tabs)
        User->>Dialog: Select Asset/Template
        Dialog->>Dialog: setSelectedConnection({type, id, name, collectionName})
        User->>Dialog: Click "Verbinden"
        Dialog->>DBEditor: onConnect(connection)
        DBEditor->>LocalStorage: setItem('db-editor-connection', JSON.stringify(connection))
        DBEditor->>DBEditor: setConnectedDB(connection)
        Dialog->>Dialog: Close dialog
        DBEditor->>DataService: getAll(connection.collectionName)
        DataService->>Appwrite: Query collection
        Appwrite-->>DataService: Return documents
        DataService-->>DBEditor: Collections/Data
    end
    
    DBEditor->>User: Display Collections Panel
```

---

# Launcher Auth Flows (Phase 1.5.11)

## Template Launch Flow (Launcher-Only Enforcement)

```mermaid
sequenceDiagram
    participant Launcher as GameForge Launcher
    participant Browser
    participant LauncherGuard
    participant LauncherContext as LauncherContextProvider
    participant LauncherAuth as LauncherAuthService
    participant Server as API Server (/api/validate-launch)
    participant EventBus
    participant App

    Launcher->>Browser: window.open('http://template.local?launchToken=JWT...')
    Browser->>LauncherContext: Mount (useEffect)
    LauncherContext->>LauncherAuth: getInstance()
    
    Note over LauncherAuth: Layer 1: Context Check (O(1))
    LauncherAuth->>LauncherAuth: isLauncherContext()
    LauncherAuth->>LauncherAuth: Check window.opener
    LauncherAuth->>LauncherAuth: Check URL ?launchToken
    LauncherAuth-->>LauncherContext: { isLauncherContext: true }
    
    Note over LauncherContext: Layer 2: JWT Validation
    LauncherContext->>LauncherAuth: validateLaunchToken(token)
    LauncherAuth->>Server: POST /api/validate-launch
    
    alt Token Valid
        Server->>Server: JWT Signature Verify
        Server->>Server: Check Expiration
        Server->>Server: Check Blacklist
        Server-->>LauncherAuth: { valid: true, claims: {...} }
        LauncherAuth->>EventBus: publish('launcher:auth:success')
        LauncherAuth-->>LauncherContext: { valid: true, claims }
        LauncherContext->>LauncherContext: setIsAuthenticated(true)
        LauncherContext->>LauncherContext: setToken(claims)
        LauncherGuard->>LauncherGuard: Render children
        LauncherGuard->>App: Render <App />
    else Token Invalid
        Server-->>LauncherAuth: { valid: false, error: 'TOKEN_INVALID' }
        LauncherAuth->>EventBus: publish('launcher:auth:failed')
        LauncherAuth-->>LauncherContext: { valid: false, errorCode }
        LauncherContext->>LauncherContext: setError(LauncherContextError)
        LauncherGuard->>LauncherGuard: Render LauncherBlockedScreen
    end
```

**Debug Logs (Expected):**
```
[LauncherAuthService] 🏗️ Constructor called
[LauncherAuthService] 🚀 Initializing...
[LauncherAuthService] 📝 Launch Token extracted: { hasToken: true, tokenLength: 256 }
[LauncherContext] 🚀 useEffect: Initializing auth...
[LauncherAuthService] 🔍 Layer 1: Context Check...
[LauncherAuthService] ✅ Layer 1 Result: { hasWindowOpener: true, hasLaunchToken: true, isLauncherContext: true }
[LauncherAuthService] 🔍 Layer 2: JWT Validation...
[API] 🔐 Token validation requested (MOCK MODE)
[API] Token length: 256
[API] ✅ Token validated (MOCK): { userId: '...', templateId: '...', expiresAt: ... }
[LauncherAuthService] ✅ Validation Success: { valid: true, claims: {...} }
[LauncherContext] ✅ Auth SUCCESS
[LauncherGuard] 🔍 Render Check: { isAuthenticated: true, isLoading: false, hasError: false }
```

---

## Token Refresh Flow

```mermaid
sequenceDiagram
    participant LauncherAuth as LauncherAuthService
    participant Server as API Server
    participant EventBus
    participant LauncherContext

    Note over LauncherAuth: Setup Refresh Timer (5 min before expiry)
    LauncherAuth->>LauncherAuth: setupRefreshTimer(expiresAt)
    
    Note over LauncherAuth: Timer triggers 5 min before expiry
    LauncherAuth->>Server: POST /api/refresh-launch-token
    Server->>Server: Validate current token
    Server->>Server: Generate new token (+24h)
    Server-->>LauncherAuth: { token: 'new-jwt...', expiresAt: ... }
    
    LauncherAuth->>LauncherAuth: validateLaunchToken(newToken)
    LauncherAuth->>EventBus: publish('launcher:auth:success')
    LauncherAuth-->>LauncherContext: New token validated
```

---

## Direct Template Start Flow (Blocked)

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant LauncherGuard
    participant LauncherContext
    participant LauncherAuth
    participant LauncherBlockedScreen

    User->>Browser: Direct URL (http://template.local)
    Browser->>LauncherContext: Mount (useEffect)
    LauncherContext->>LauncherAuth: getInstance()
    
    LauncherAuth->>LauncherAuth: isLauncherContext()
    LauncherAuth->>LauncherAuth: Check window.opener → null
    LauncherAuth->>LauncherAuth: Check URL ?launchToken → null
    LauncherAuth-->>LauncherContext: { isLauncherContext: false }
    
    LauncherContext->>LauncherContext: setError(LauncherContextError('NOT_LAUNCHER'))
    LauncherContext->>LauncherContext: setIsAuthenticated(false)
    
    LauncherGuard->>LauncherGuard: Check isAuthenticated → false
    LauncherGuard->>LauncherBlockedScreen: Render error screen
    
    LauncherBlockedScreen->>User: Display: "🚫 Launcher Required"
    LauncherBlockedScreen->>User: Show Download Button
```

**Debug Logs (Expected):**
```
[LauncherAuthService] 🔍 Layer 1: Context Check...
[LauncherAuthService] ✅ Layer 1 Result: { hasWindowOpener: false, hasLaunchToken: false, isLauncherContext: false }
[LauncherContext] ❌ Layer 1 Failed: LauncherContextError: Template wurde direkt gestartet
[LauncherGuard] 🔍 Render Check: { isAuthenticated: false, isLoading: false, hasError: true }
[LauncherBlockedScreen] 🎨 Rendering with error: { code: 'NOT_LAUNCHER', message: '...' }
```

---

## DB Isolation Architecture (HYBRID Multi-Tenant)

**ENTSCHEIDUNG**: Statt separate Appwrite Databases pro Template/Asset → **1 zentrale DB mit Collection-based Isolation**

### Schema:

```
┌─────────────────────────────────────────────────────────┐
│ Appwrite Database: "gameforge-db"                      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Collection: ASSETS (Marketplace Defaults)             │
│  - $id: string (Asset ID)                              │
│  - name: string                                        │
│  - description: string (JSON manifest)                 │
│  - tags: string[] (categories)                         │
│  - ownerId: string (creator)                           │
│  - Permissions: Role.user(ownerId) + Role.any() (read) │
│                                                         │
│  Collection: PROJECTS (Template Instances)             │
│  - $id: string (Template ID)                           │
│  - name: string                                        │
│  - ownerId: string (user who instantiated)             │
│  - assetId?: string (source Asset for marketplace)     │
│  - isLive: boolean (published template)                │
│  - Permissions: Role.user(ownerId)                     │
│                                                         │
│  Collection: ASSET_DATA (Future: Per-Asset DB Values)  │
│  - $id: string                                         │
│  - assetId: string (FK → ASSETS.$id)                   │
│  - dataType: 'nodes'|'widgets'|'settings'              │
│  - data: JSON (actual values)                          │
│  - Permissions: Role.user(asset.ownerId)               │
│                                                         │
│  Collection: TEMPLATE_INSTANCES (Future: User Data)    │
│  - $id: string                                         │
│  - templateId: string (FK → PROJECTS.$id)              │
│  - sourceAssetId?: string (FK → ASSETS.$id)            │
│  - ownerId: string (user who cloned)                   │
│  - data: JSON (modified values)                        │
│  - Permissions: Role.user(ownerId)                     │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Vorteile HYBRID Approach:

1. **Skalierung**: 1000+ Templates ohne DB-Limit
2. **Marketplace Cloning**: `INSERT INTO TEMPLATE_INSTANCES SELECT * FROM ASSET_DATA WHERE assetId = 'X'`
3. **Isolation**: Appwrite Permissions pro Document (`Role.user(ownerId)`)
4. **Queries**: Effizient via `Query.equal('templateId', 'X')`
5. **Backup**: 1 DB → 1 Backup-Job

### Marketplace Asset Clone Flow:

```typescript
// User kauft Marketplace Asset "self-organisation" (ID: 693321170037fead02cd)
const sourceAsset = await dataService.getById('ASSETS', '693321170037fead02cd');

// Erstelle neue Template Instance
const newTemplate = await dataService.create('PROJECTS', {
  name: `${sourceAsset.name} (My Copy)`,
  ownerId: currentUserId,
  assetId: sourceAsset.$id,
  isLive: false
});

// Clone Asset Default Data → Template Instance Data
const assetData = await dataService.find('ASSET_DATA', [
  Query.equal('assetId', sourceAsset.$id)
]);

for (const item of assetData) {
  await dataService.create('TEMPLATE_INSTANCES', {
    templateId: newTemplate.$id,
    sourceAssetId: sourceAsset.$id,
    ownerId: currentUserId,
    data: item.data // Kopie der Default-Werte
  });
}
```

### Migration von existierenden 2 DBs:

```typescript
// PHASE 1: Asset-DB (693321170037fead02cd) → ASSET_DATA Collection
const oldAssetDB = new Databases(client).setDatabase('693321170037fead02cd');
const allData = await oldAssetDB.listCollections(); // Get all data

for (const collection of allData.collections) {
  const docs = await oldAssetDB.listDocuments(collection.id);
  for (const doc of docs.documents) {
    await dataService.create('ASSET_DATA', {
      assetId: '693321170037fead02cd',
      dataType: collection.id,
      data: doc
    });
  }
}

// PHASE 2: Template-DB (693329570025723c0d6c) → TEMPLATE_INSTANCES Collection
const oldTemplateDB = new Databases(client).setDatabase('693329570025723c0d6c');
const templateData = await oldTemplateDB.listCollections();

for (const collection of templateData.collections) {
  const docs = await oldTemplateDB.listDocuments(collection.id);
  for (const doc of docs.documents) {
    await dataService.create('TEMPLATE_INSTANCES', {
      templateId: '693329570025723c0d6c',
      sourceAssetId: '693321170037fead02cd',
      ownerId: '1',
      data: doc
    });
  }
}

// PHASE 3: Delete old databases (nach Backup!)
await client.databases.delete('693321170037fead02cd');
await client.databases.delete('693329570025723c0d6c');
```

---


## Drop System Flows (Phase 2.3)

### Create Drop Table Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraph
    participant CreateDropTableNode
    participant DataService
    participant EventBus

    User->>LogicGraph: Execute CreateDropTableNode
    LogicGraph->>CreateDropTableNode: execute(inputs, outputs, context)
    CreateDropTableNode->>CreateDropTableNode: Step 1: Validate inputs
    Note over CreateDropTableNode: itemIds[], weights[] arrays
    CreateDropTableNode->>CreateDropTableNode: Step 2: Create drop table
    CreateDropTableNode->>DataService: persist drop table (in-memory)
    CreateDropTableNode->>CreateDropTableNode: Step 3: Output tableId
    CreateDropTableNode->>EventBus: publish('node:executed', {nodeId, success})
    CreateDropTableNode-->>LogicGraph: outputs.tableId = <uuid>
```

**Expected Logs (DEBUG):**
- `[CreateDropTableNode] Step 1: Validating inputs`
- `[CreateDropTableNode] Step 2: Creating drop table with X items`
- `[CreateDropTableNode] Step 3: Outputting tableId=<uuid>`

**Trigger:**
```javascript
window.__DEBUG_NODE_DROP__ = true;
window.__TRIGGER_NODE_DROP__();
```

---

### Roll Drop Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraph
    participant RollDropNode
    participant DataService
    participant EventBus

    User->>LogicGraph: Execute RollDropNode
    LogicGraph->>RollDropNode: execute(inputs, outputs, context)
    RollDropNode->>RollDropNode: Step 1: Validate tableId
    RollDropNode->>DataService: retrieve drop table by tableId
    DataService-->>RollDropNode: {itemIds[], weights[]}
    RollDropNode->>RollDropNode: Step 2: Weighted random roll
    Note over RollDropNode: Calculate totalWeight, random selection
    RollDropNode->>RollDropNode: Step 3: Output selected itemId
    RollDropNode->>EventBus: publish('node:executed', {nodeId, success, itemId})
    RollDropNode-->>LogicGraph: outputs.itemId = <selectedId>
    RollDropNode-->>LogicGraph: outputs.success = true
```

**Expected Logs (DEBUG):**
- `[RollDropNode] Step 1: Validating tableId`
- `[RollDropNode] Step 2: Performing weighted roll (totalWeight=X)`
- `[RollDropNode] Step 3: Selected itemId=<id>`

**Trigger:**
```javascript
window.__DEBUG_NODE_DROP__ = true;
window.__TRIGGER_NODE_DROP__();
```

---

### Send Reward to Launcher Flow

```mermaid
sequenceDiagram
    participant User
    participant LogicGraph
    participant SendRewardNode as SendRewardToLauncherNode
    participant Launcher as GameForge Launcher
    participant EventBus

    User->>LogicGraph: Execute SendRewardToLauncherNode
    LogicGraph->>SendRewardNode: execute(inputs, outputs, context)
    SendRewardNode->>SendRewardNode: Step 1: Validate reward data
    Note over SendRewardNode: itemId, quantity, metadata
    SendRewardNode->>SendRewardNode: Step 2: Prepare payload
    Note over SendRewardNode: {type:'REWARD_EARNED', data:{...}}
    SendRewardNode->>SendRewardNode: Step 3: Check window.opener
    alt Launcher Available
        SendRewardNode->>Launcher: postMessage(rewardPayload, '*')
        Launcher-->>SendRewardNode: (message received)
        SendRewardNode->>EventBus: publish('node:executed', {success:true})
        SendRewardNode-->>LogicGraph: outputs.success = true
    else No Launcher
        SendRewardNode->>EventBus: publish('node:executed', {success:false})
        SendRewardNode-->>LogicGraph: outputs.success = false
        SendRewardNode-->>LogicGraph: outputs.errorMessage = 'No launcher detected'
    end
```

**Expected Logs (DEBUG):**
- `[SendRewardToLauncherNode] Step 1: Validating reward`
- `[SendRewardToLauncherNode] Step 2: Preparing launcher payload`
- `[SendRewardToLauncherNode] Step 3: Sending reward to launcher`
- `[SendRewardToLauncherNode] \u2705 Reward sent to launcher successfully` (if successful)

**Trigger:**
```javascript
window.__DEBUG_NODE_DROP__ = true;
window.__TRIGGER_NODE_DROP__();
```

---
