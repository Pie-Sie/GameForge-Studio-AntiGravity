# Anwendungsarchitektur.json - Update FIX 48

## Änderungen für LogicGraphGroupService.ts

**Zeile 419-437 ersetzen:**

```json
{
  "component_name": "LogicGraphGroupService.ts",
  "type": "Business Logic/Singleton Service",
  "lines_of_code": 1339,
  "internal_structure": "Singleton pattern. Manages group lifecycle (create/update/delete), hierarchy, node membership, collapse/expand state with absolute positioning (FIX 48). localStorage persistence per project.",
  "dependencies_out": [
    { "target_module": "ECS-Core", "dependency_type": "Import", "criticality_level": "HIGH", "reasoning": "Uses EventBus for 'logicgraph:groups-updated' events." },
    { "target_module": "window.GameForge.getNodeBounds", "dependency_type": "Global Function Access", "criticality_level": "HIGH", "reasoning": "FIX 48: Uses getNodeBounds() for accurate dimension calculation during collapse/expand." }
  ],
  "dependencies_in": [
    { "source_module": "UI-Core (LogicGraphPanel)", "dependency_type": "Service Consumer", "criticality_level": "HIGH", "reasoning": "Panel renders groups and fires CRUD operations via service." },
    { "source_module": "UI-Core (LeftSidebar/LayersPanel)", "dependency_type": "Service Consumer", "criticality_level": "MEDIUM", "reasoning": "LayersPanel displays groups and triggers hide/show/delete actions." },
    { "source_module": "ServiceLifecycleManager", "dependency_type": "Initialization", "criticality_level": "HIGH", "reasoning": "Registered during Phase 3 (Dependencies) for global access." }
  ],
  "key_methods": ["createGroup()", "updateGroup()", "deleteGroup()", "toggleCollapse()", "checkOverlap()", "setProjectId()", "setStorage()"],
  "test_coverage": "56/56 tests passing (100%)",
  "storage_pattern": "Storage injection for testability (setStorage() method)",
  "collapse_expand_logic": {
    "description": "FIX 48 v3: Stores absolute node positions (absX/absY) + actual dimensions (width/height from getNodeBounds) during collapse. On expand, restores nodes to absolute positions. Collapsed drag updates absX/absY in nodeOffsets to maintain sync.",
    "data_structure": "nodeOffsets: Record<string, {dx, dy, absX, absY, width, height}>",
    "frame_calculation": "Uses stored dimensions + 30px padding. Bottom padding: 30px below lowest node."
  }
}
```

## Neuer Eintrag: ServiceLifecycleManager.ts

**Nach LogicGraphGroupService.ts einfügen (vor GroupBoundsService.ts):**

```json
{
  "component_name": "ServiceLifecycleManager.ts",
  "type": "Business Logic/Orchestration Service",
  "lines_of_code": 240,
  "internal_structure": "Manages sequential initialization of Logic Graph services (Phase 1-6). Registers global window.GameForge dependencies (getNodeBounds, groupService, graph, eventBus).",
  "dependencies_out": [
    { "target_module": "LogicGraphGroupService", "dependency_type": "Instantiation", "criticality_level": "HIGH", "reasoning": "Phase 2: Creates and registers groupService instance." },
    { "target_module": "nodeGeometry.ts", "dependency_type": "Import", "criticality_level": "HIGH", "reasoning": "Imports getNodeBounds for window.GameForge registration." }
  ],
  "dependencies_in": [
    { "source_module": "LogicGraphPanel", "dependency_type": "Initialization Call", "criticality_level": "HIGH", "reasoning": "Panel calls initializeServices() during mount." }
  ],
  "key_methods": ["initializeServices()", "registerDependencies()", "cleanup()"],
  "initialization_phases": [
    "Phase 1: Core (NodeCreationService)",
    "Phase 2: Groups (LogicGraphGroupService)",
    "Phase 3: Dependencies (window.GameForge registration)",
    "Phase 4: Canvas Restore (loadCanvasState)",
    "Phase 5: UI (LogicGraphUIOrchestrationService)",
    "Phase 6: Connections (restoreStoredConnections)"
  ],
  "window_gameforge_registration": {
    "getNodeBounds": "From nodeGeometry.ts - calculates node dimensions",
    "groupService": "LogicGraphGroupService instance",
    "graph": "Graph instance passed during init",
    "eventBus": "EventBus instance passed during init"
  }
}
```

---

## Manuelle Anpassung:

1. Öffne `Anwendungsarchitektur.json`
2. Suche nach `"component_name": "LogicGraphGroupService.ts"`
3. Ersetze die Zeilen 417-437 mit dem obigen Block
4. Füge den ServiceLifecycleManager-Block danach ein (vor GroupBoundsService)
5. Validiere die JSON-Syntax
