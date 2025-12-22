/**
 * DataflowServiceRegistry
 * 
 * Zentrale Registry für alle Debug-Flags im GameForge Studio.
 * Verwaltet die Aktivierung/Deaktivierung von Service-Debug-Ausgaben.
 * 
 * EXECUTION FLOW:
 * 
 *   [Admin Panel öffnen]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ loadFromStorage  │ → DEBUG: "[DataflowRegistry] Loading saved state..."
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ initializeFlags  │ → DEBUG: "[DataflowRegistry] Initializing X services"
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ toggleService    │ → DEBUG: "[DataflowRegistry] Toggle: SERVICE = ON/OFF"
 *   └──────┬───────────┘
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │ saveToStorage    │ → DEBUG: "[DataflowRegistry] Saved state"
 *   └──────────────────┘
 */

import { DebugServiceEntry, ServiceCategory, SERVICE_CATEGORIES, DataflowDebuggingState, ServiceCategoryGroup, AutoTriggerConfig, TriggerTestResult } from './types';

// Debug Flag für diese Datei selbst (Browser + Node.js kompatibel)
declare global {
  interface Window {
    __DEBUG_DATAFLOW_REGISTRY__?: boolean;
  }
}
const isBrowser = typeof window !== 'undefined';
const DEBUG = () => isBrowser ? (window.__DEBUG_DATAFLOW_REGISTRY__ ?? false) : false;

const STORAGE_KEY = 'gameforge_debug_flags';
const AUTO_TRIGGER_STORAGE_KEY = 'gameforge_auto_triggers';

/**
 * Alle registrierten Services mit Debug-Flags
 * Diese Liste wird automatisch aus ARCH_MANIFEST.json generiert
 * 
 * TRIGGER SYSTEM:
 * - triggerFlagName: window.__TRIGGER_XXX__ - wird auf TRUE gesetzt und nach 100ms zurück auf FALSE
 * - Services müssen auf diesen Trigger reagieren und einmalig ihren Debug-Output produzieren
 * - autoTriggerDelay: Sekunden bis Auto-Trigger (0 = disabled)
 */
const SERVICE_DEFINITIONS: DebugServiceEntry[] = [
  // === ECS Core ===
  { id: 'ecs-entity-manager', name: 'EntityManager', filePath: 'src/core/ecs/EntityManager.ts', category: 'ecs', lineCount: 374, debugFlagName: '__DEBUG_ENTITY_MANAGER__', triggerFlagName: '__TRIGGER_ENTITY_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[EntityManager]'] },
  { id: 'ecs-component-manager', name: 'ComponentManager', filePath: 'src/core/ecs/ComponentManager.ts', category: 'ecs', lineCount: 275, debugFlagName: '__DEBUG_COMPONENT_MANAGER__', triggerFlagName: '__TRIGGER_COMPONENT_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ComponentManager]'] },
  { id: 'ecs-stat-manager', name: 'StatManager', filePath: 'src/core/ecs/StatManager.ts', category: 'ecs', lineCount: 994, debugFlagName: '__DEBUG_STAT_MANAGER__', triggerFlagName: '__TRIGGER_STAT_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[StatManager]'] },
  { id: 'ecs-stat-persistence', name: 'StatPersistenceService', filePath: 'src/core/ecs/services/StatPersistenceService.ts', category: 'ecs', lineCount: 380, debugFlagName: '__DEBUG_STAT_PERSISTENCE__', triggerFlagName: '__TRIGGER_STAT_PERSISTENCE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[StatPersistence]'] },
  { id: 'ecs-stat-cache', name: 'StatCache', filePath: 'src/core/ecs/cache/StatCache.ts', category: 'ecs', lineCount: 230, debugFlagName: '__DEBUG_STAT_CACHE__', triggerFlagName: '__TRIGGER_STAT_CACHE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[StatCache]'] },
  { id: 'ecs-stat-calculator', name: 'StatCalculator', filePath: 'src/core/ecs/logic/StatCalculator.ts', category: 'ecs', lineCount: 280, debugFlagName: '__DEBUG_STAT_CALCULATOR__', triggerFlagName: '__TRIGGER_STAT_CALCULATOR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[StatCalculator]'] },
  { id: 'ecs-relation-manager', name: 'RelationManager', filePath: 'src/core/ecs/RelationManager.ts', category: 'ecs', lineCount: 522, debugFlagName: '__DEBUG_RELATION_MANAGER__', triggerFlagName: '__TRIGGER_RELATION_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[RelationManager]'] },
  { id: 'ecs-template-manager', name: 'TemplateManager', filePath: 'src/core/ecs/TemplateManager.ts', category: 'ecs', lineCount: 431, debugFlagName: '__DEBUG_TEMPLATE_MANAGER__', triggerFlagName: '__TRIGGER_TEMPLATE_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[TemplateManager]'] },
  { id: 'ecs-event-bus', name: 'EventBus', filePath: 'src/core/ecs/EventBus.ts', category: 'ecs', lineCount: 198, debugFlagName: '__DEBUG_EVENT_BUS__', triggerFlagName: '__TRIGGER_EVENT_BUS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[EventBus]'] },
  { id: 'ecs-world', name: 'World', filePath: 'src/core/ecs/World.ts', category: 'ecs', lineCount: 219, debugFlagName: '__DEBUG_WORLD__', triggerFlagName: '__TRIGGER_WORLD__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[World]'] },
  { id: 'ecs-system-manager', name: 'SystemManager', filePath: 'src/core/ecs/SystemManager.ts', category: 'ecs', lineCount: 124, debugFlagName: '__DEBUG_SYSTEM_MANAGER__', triggerFlagName: '__TRIGGER_SYSTEM_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SystemManager]'] },

  // === Logic Graph Services ===
  { id: 'lg-connection-service', name: 'LogicGraphConnectionService', filePath: 'src/core/services/logicgraph/LogicGraphConnectionService.ts', category: 'graph', lineCount: 109, debugFlagName: '__DEBUG_LG_CONNECTION__', triggerFlagName: '__TRIGGER_LG_CONNECTION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGConnectionService]'] },
  { id: 'lg-group-service', name: 'LogicGraphGroupService', filePath: 'src/core/services/logicgraph/LogicGraphGroupService.ts', category: 'graph', lineCount: 1403, debugFlagName: '__DEBUG_LG_GROUP_SERVICE__', triggerFlagName: '__TRIGGER_LG_GROUP_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGGroup]'] },
  { id: 'lg-connection-drag-service', name: 'LogicGraphConnectionDragService', filePath: 'src/core/services/logicgraph/LogicGraphConnectionDragService.ts', category: 'graph', lineCount: 120, debugFlagName: '__DEBUG_LG_CONNECTION_DRAG__', triggerFlagName: '__TRIGGER_LG_CONNECTION_DRAG__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGConnectionDrag]'] },
  { id: 'lg-lifecycle-manager', name: 'ServiceLifecycleManager', filePath: 'src/core/services/logicgraph/ServiceLifecycleManager.ts', category: 'graph', lineCount: 625, debugFlagName: '__DEBUG_LG_LIFECYCLE__', triggerFlagName: '__TRIGGER_LG_LIFECYCLE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGLifecycle]'] },
  { id: 'lg-canvas-session', name: 'CanvasSessionService', filePath: 'src/core/services/logicgraph/CanvasSessionService.ts', category: 'graph', lineCount: 606, debugFlagName: '__DEBUG_CANVAS_SESSION__', triggerFlagName: '__TRIGGER_CANVAS_SESSION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[CanvasSession]'] },
  { id: 'lg-persistence', name: 'LogicGraphPersistenceService', filePath: 'src/core/services/logicgraph/LogicGraphPersistenceService.ts', category: 'graph', lineCount: 510, debugFlagName: '__DEBUG_LG_PERSISTENCE__', triggerFlagName: '__TRIGGER_LG_PERSISTENCE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGPersistence]'] },
  { id: 'lg-connection-validator', name: 'LogicGraphConnectionValidator', filePath: 'src/core/services/logicgraph/LogicGraphConnectionValidator.ts', category: 'graph', lineCount: 490, debugFlagName: '__DEBUG_LG_CONNECTION_VALIDATOR__', triggerFlagName: '__TRIGGER_LG_CONNECTION_VALIDATOR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGConnectionValidator]'] },
  { id: 'lg-zoom-service', name: 'LogicGraphZoomService', filePath: 'src/core/services/logicgraph/LogicGraphZoomService.ts', category: 'graph', lineCount: 442, debugFlagName: '__DEBUG_LG_ZOOM__', triggerFlagName: '__TRIGGER_LG_ZOOM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGZoom]'] },
  { id: 'lg-selection-service', name: 'LogicGraphSelectionService', filePath: 'src/core/services/logicgraph/LogicGraphSelectionService.ts', category: 'graph', lineCount: 440, debugFlagName: '__DEBUG_LG_SELECTION__', triggerFlagName: '__TRIGGER_LG_SELECTION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGSelection]'] },
  { id: 'lg-node-creation', name: 'NodeCreationService', filePath: 'src/core/services/logicgraph/NodeCreationService.ts', category: 'graph', lineCount: 328, debugFlagName: '__DEBUG_NODE_CREATION__', triggerFlagName: '__TRIGGER_NODE_CREATION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[NodeCreation]'] },
  { id: 'lg-layer-library', name: 'LayerLibraryService', filePath: 'src/core/services/logicgraph/LayerLibraryService.ts', category: 'graph', lineCount: 313, debugFlagName: '__DEBUG_LAYER_LIBRARY__', triggerFlagName: '__TRIGGER_LAYER_LIBRARY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LayerLibrary]'] },
  { id: 'lg-collision-detection', name: 'CollisionDetectionService', filePath: 'src/core/services/logicgraph/CollisionDetectionService.ts', category: 'graph', lineCount: 196, debugFlagName: '__DEBUG_COLLISION_DETECTION__', triggerFlagName: '__TRIGGER_COLLISION_DETECTION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[CollisionDetection]'] },
  { id: 'lg-group-bounds', name: 'GroupBoundsService', filePath: 'src/core/services/logicgraph/GroupBoundsService.ts', category: 'graph', lineCount: 176, debugFlagName: '__DEBUG_GROUP_BOUNDS__', triggerFlagName: '__TRIGGER_GROUP_BOUNDS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[GroupBounds]'] },

  // === Core Services ===
  { id: 'launcher-auth-service', name: 'LauncherAuthService', filePath: 'src/core/services/LauncherAuthService.ts', category: 'services', lineCount: 450, debugFlagName: '__DEBUG_LAUNCHER_AUTH__', triggerFlagName: '__TRIGGER_LAUNCHER_AUTH__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LauncherAuthService]'] },
  { id: 'database-context-manager', name: 'DatabaseContextManager', filePath: 'src/core/services/DatabaseContextManager.ts', category: 'services', lineCount: 180, debugFlagName: '__DEBUG_DATABASE_CONTEXT__', triggerFlagName: '__TRIGGER_DATABASE_CONTEXT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DatabaseContext]'] },
  { id: 'asset-manager', name: 'AssetManagerService', filePath: 'src/core/services/AssetManagerService.ts', category: 'services', lineCount: 600, debugFlagName: '__DEBUG_ASSET_MANAGER__', triggerFlagName: '__TRIGGER_ASSET_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetManager]'] },
  { id: 'ui-asset-creation', name: 'AssetCreationDialog', filePath: 'src/core/ui/dialogs/AssetCreationDialog.tsx', category: 'ui', lineCount: 700, debugFlagName: '__DEBUG_UI_ASSET_CREATION__', triggerFlagName: '__TRIGGER_UI_ASSET_CREATION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetCreationDialog]'] },
  { id: 'ui-asset-loader', name: 'AssetLoaderDialog', filePath: 'src/core/ui/dialogs/AssetLoaderDialog.tsx', category: 'ui', lineCount: 800, debugFlagName: '__DEBUG_UI_ASSET_LOADER__', triggerFlagName: '__TRIGGER_UI_ASSET_LOADER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetLoaderDialog]'] },
  { id: 'asset-registry', name: 'AssetRegistryService', filePath: 'src/core/services/AssetRegistryService.ts', category: 'services', lineCount: 386, debugFlagName: '__DEBUG_ASSET_REGISTRY__', triggerFlagName: '__TRIGGER_ASSET_REGISTRY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetRegistry]'] },
  { id: 'graph-layout', name: 'GraphLayoutService', filePath: 'src/core/services/GraphLayoutService.ts', category: 'services', lineCount: 369, debugFlagName: '__DEBUG_GRAPH_LAYOUT__', triggerFlagName: '__TRIGGER_GRAPH_LAYOUT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[GraphLayout]'] },
  { id: 'widget-manifest', name: 'WidgetManifestService', filePath: 'src/core/services/WidgetManifestService.ts', category: 'services', lineCount: 300, debugFlagName: '__DEBUG_WIDGET_MANIFEST__', triggerFlagName: '__TRIGGER_WIDGET_MANIFEST__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WidgetManifest]'] },
  { id: 'animation-property', name: 'AnimationPropertyService', filePath: 'src/core/services/AnimationPropertyService.ts', category: 'services', lineCount: 273, debugFlagName: '__DEBUG_ANIMATION_PROPERTY__', triggerFlagName: '__TRIGGER_ANIMATION_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AnimationProperty]'] },
  { id: 'font-property', name: 'FontPropertyService', filePath: 'src/core/services/FontPropertyService.ts', category: 'services', lineCount: 261, debugFlagName: '__DEBUG_FONT_PROPERTY__', triggerFlagName: '__TRIGGER_FONT_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[FontProperty]'] },
  { id: 'connection-validator', name: 'ConnectionValidator', filePath: 'src/core/services/ConnectionValidator.ts', category: 'services', lineCount: 252, debugFlagName: '__DEBUG_CONNECTION_VALIDATOR__', triggerFlagName: '__TRIGGER_CONNECTION_VALIDATOR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ConnectionValidator]'] },
  { id: 'hover-property', name: 'HoverPropertyService', filePath: 'src/core/services/HoverPropertyService.ts', category: 'services', lineCount: 237, debugFlagName: '__DEBUG_HOVER_PROPERTY__', triggerFlagName: '__TRIGGER_HOVER_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[HoverProperty]'] },
  { id: 'widget-export', name: 'WidgetExportService', filePath: 'src/core/services/WidgetExportService.ts', category: 'services', lineCount: 171, debugFlagName: '__DEBUG_WIDGET_EXPORT__', triggerFlagName: '__TRIGGER_WIDGET_EXPORT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WidgetExport]'] },
  { id: 'spacing-property', name: 'SpacingPropertyService', filePath: 'src/core/services/SpacingPropertyService.ts', category: 'services', lineCount: 164, debugFlagName: '__DEBUG_SPACING_PROPERTY__', triggerFlagName: '__TRIGGER_SPACING_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SpacingProperty]'] },
  { id: 'node-property-template', name: 'NodePropertyTemplateService', filePath: 'src/core/services/NodePropertyTemplateService.ts', category: 'services', lineCount: 158, debugFlagName: '__DEBUG_NODE_PROPERTY_TEMPLATE__', triggerFlagName: '__TRIGGER_NODE_PROPERTY_TEMPLATE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[NodePropertyTemplate]'] },
  { id: 'widget-style', name: 'widgetStyleService', filePath: 'src/core/services/widgetStyleService.ts', category: 'services', lineCount: 155, debugFlagName: '__DEBUG_WIDGET_STYLE__', triggerFlagName: '__TRIGGER_WIDGET_STYLE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WidgetStyle]'] },
  { id: 'color-property', name: 'ColorPropertyService', filePath: 'src/core/services/ColorPropertyService.ts', category: 'services', lineCount: 136, debugFlagName: '__DEBUG_COLOR_PROPERTY__', triggerFlagName: '__TRIGGER_COLOR_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ColorProperty]'] },
  { id: 'asset-import', name: 'AssetImportService', filePath: 'src/core/services/AssetImportService.ts', category: 'services', lineCount: 124, debugFlagName: '__DEBUG_ASSET_IMPORT__', triggerFlagName: '__TRIGGER_ASSET_IMPORT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetImport]'] },
  { id: 'border-property', name: 'BorderPropertyService', filePath: 'src/core/services/BorderPropertyService.ts', category: 'services', lineCount: 123, debugFlagName: '__DEBUG_BORDER_PROPERTY__', triggerFlagName: '__TRIGGER_BORDER_PROPERTY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[BorderProperty]'] },
  { id: 'node-registry', name: 'NodeRegistry', filePath: 'src/core/services/NodeRegistry.ts', category: 'services', lineCount: 85, debugFlagName: '__DEBUG_NODE_REGISTRY__', triggerFlagName: '__TRIGGER_NODE_REGISTRY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[NodeRegistry]'] },
  { id: 'widget-registry', name: 'WidgetRegistry', filePath: 'src/core/services/WidgetRegistry.ts', category: 'services', lineCount: 115, debugFlagName: '__DEBUG_WIDGET_REGISTRY__', triggerFlagName: '__TRIGGER_WIDGET_REGISTRY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WidgetRegistry]'] },
  { id: 'window-definition', name: 'WindowDefinitionService', filePath: 'src/core/services/WindowDefinitionService.ts', category: 'services', lineCount: 79, debugFlagName: '__DEBUG_WINDOW_DEFINITION__', triggerFlagName: '__TRIGGER_WINDOW_DEFINITION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WindowDefinitionService]'] },

  // === Drop System (Phase 2) ===
  { id: 'drop-manager', name: 'DropManager', filePath: 'src/core/drop/DropManager.ts', category: 'services', lineCount: 415, debugFlagName: '__DEBUG_DROP_MANAGER__', triggerFlagName: '__TRIGGER_DROP_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DropManager]'] },

  // === UI Services ===
  { id: 'layers-panel-state', name: 'LayersPanelStateService', filePath: 'src/core/services/ui/LayersPanelStateService.ts', category: 'ui', lineCount: 203, debugFlagName: '__DEBUG_LAYERS_PANEL_STATE__', triggerFlagName: '__TRIGGER_LAYERS_PANEL_STATE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LayersPanelState]'] },
  { id: 'layers-panel-actions', name: 'LayersPanelActionsService', filePath: 'src/core/services/ui/LayersPanelActionsService.ts', category: 'ui', lineCount: 207, debugFlagName: '__DEBUG_LAYERS_PANEL_ACTIONS__', triggerFlagName: '__TRIGGER_LAYERS_PANEL_ACTIONS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LayersPanelActions]'] },
  { id: 'group-context-menu', name: 'GroupContextMenuService', filePath: 'src/core/services/ui/GroupContextMenuService.ts', category: 'ui', lineCount: 169, debugFlagName: '__DEBUG_GROUP_CONTEXT_MENU__', triggerFlagName: '__TRIGGER_GROUP_CONTEXT_MENU__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[GroupContextMenu]'] },
  { id: 'layers-panel-computation', name: 'LayersPanelComputationService', filePath: 'src/core/services/ui/LayersPanelComputationService.ts', category: 'ui', lineCount: 167, debugFlagName: '__DEBUG_LAYERS_PANEL_COMPUTATION__', triggerFlagName: '__TRIGGER_LAYERS_PANEL_COMPUTATION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LayersPanelComputation]'] },

  // === UI Panels (React Components - Trigger nur wenn Panel geöffnet) ===
  { id: 'system-debug-panel', name: 'SystemDebugPanel', filePath: 'src/core/ui/debug/SystemDebugPanel.tsx', category: 'ui', lineCount: 1367, debugFlagName: '__DEBUG_SYSTEM_DEBUG_PANEL__', triggerFlagName: '__TRIGGER_SYSTEM_DEBUG_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SystemDebugPanel]'] },
  { id: 'template-manager', name: 'TemplateManager', filePath: 'src/core/ui/admin/TemplateManager.tsx', category: 'ui', lineCount: 1256, debugFlagName: '__DEBUG_TEMPLATE_MANAGER__', triggerFlagName: '__TRIGGER_TEMPLATE_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[TemplateManager]'] },
  { id: 'ui-editor-panel', name: 'UIEditorPanel', filePath: 'src/core/ui/UIEditorPanel.tsx', category: 'ui', lineCount: 1172, debugFlagName: '__DEBUG_UI_EDITOR_PANEL__', triggerFlagName: '__TRIGGER_UI_EDITOR_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[UIEditorPanel]'] },
  { id: 'library-panel', name: 'LibraryPanel', filePath: 'src/core/ui/LibraryPanel.tsx', category: 'ui', lineCount: 913, debugFlagName: '__DEBUG_LIBRARY_PANEL__', triggerFlagName: '__TRIGGER_LIBRARY_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LibraryPanel]'] },
  { id: 'extended-properties-modal', name: 'ExtendedPropertiesModal', filePath: 'src/core/ui/modals/ExtendedPropertiesModal.tsx', category: 'ui', lineCount: 807, debugFlagName: '__DEBUG_EXTENDED_PROPERTIES__', triggerFlagName: '__TRIGGER_EXTENDED_PROPERTIES__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ExtendedProperties]'] },
  { id: 'logic-graph-lifecycle', name: 'useLogicGraphLifecycle', filePath: 'src/core/ui/logic-graph/hooks/useLogicGraphLifecycle.ts', category: 'ui', lineCount: 815, debugFlagName: '__DEBUG_LG_LIFECYCLE_HOOK__', triggerFlagName: '__TRIGGER_LG_LIFECYCLE_HOOK__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGLifecycleHook]'] },
  // Batch B UI Panels
  { id: 'logic-graph-panel', name: 'LogicGraphPanel', filePath: 'src/core/ui/LogicGraphPanel.tsx', category: 'ui', lineCount: 770, debugFlagName: '__DEBUG_LOGIC_GRAPH_PANEL__', triggerFlagName: '__TRIGGER_LOGIC_GRAPH_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LogicGraphPanel]'] },
  { id: 'window-editor-panel', name: 'WindowEditorPanel', filePath: 'src/core/ui/WindowEditorPanel.tsx', category: 'ui', lineCount: 680, debugFlagName: '__DEBUG_WINDOW_EDITOR_PANEL__', triggerFlagName: '__TRIGGER_WINDOW_EDITOR_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WindowEditorPanel]'] },
  { id: 'admin-widgets-panel', name: 'AdminWidgetsPanel', filePath: 'src/core/ui/admin/AdminWidgetsPanel.tsx', category: 'ui', lineCount: 645, debugFlagName: '__DEBUG_ADMIN_WIDGETS_PANEL__', triggerFlagName: '__TRIGGER_ADMIN_WIDGETS_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AdminWidgetsPanel]'] },
  { id: 'label-widget', name: 'LabelWidget', filePath: 'src/core/ui/widgets/LabelWidget.tsx', category: 'ui', lineCount: 615, debugFlagName: '__DEBUG_LABEL_WIDGET__', triggerFlagName: '__TRIGGER_LABEL_WIDGET__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LabelWidget]'] },
  { id: 'layers-panel', name: 'LayersPanel', filePath: 'src/core/ui/LayersPanel.tsx', category: 'ui', lineCount: 590, debugFlagName: '__DEBUG_LAYERS_PANEL__', triggerFlagName: '__TRIGGER_LAYERS_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LayersPanel]'] },
  { id: 'toolbar', name: 'Toolbar', filePath: 'src/core/ui/Toolbar.tsx', category: 'ui', lineCount: 578, debugFlagName: '__DEBUG_TOOLBAR__', triggerFlagName: '__TRIGGER_TOOLBAR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[Toolbar]'] },
  { id: 'lg-dialogs', name: 'LogicGraphDialogs', filePath: 'src/core/ui/logic-graph/components/LogicGraphDialogs.tsx', category: 'ui', lineCount: 573, debugFlagName: '__DEBUG_LG_DIALOGS__', triggerFlagName: '__TRIGGER_LG_DIALOGS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGDialogs]'] },
  { id: 'lg-canvas', name: 'LogicGraphCanvas', filePath: 'src/core/ui/logic-graph/LogicGraphCanvas.tsx', category: 'ui', lineCount: 526, debugFlagName: '__DEBUG_LG_CANVAS__', triggerFlagName: '__TRIGGER_LG_CANVAS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGCanvas]'] },
  { id: 'lg-groups', name: 'LogicGraphGroups', filePath: 'src/core/ui/logic-graph/LogicGraphGroups.tsx', category: 'ui', lineCount: 514, debugFlagName: '__DEBUG_LG_GROUPS__', triggerFlagName: '__TRIGGER_LG_GROUPS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGGroups]'] },
  { id: 'system-test-panel', name: 'SystemTestPanel', filePath: 'src/core/ui/admin/SystemTestPanel.tsx', category: 'ui', lineCount: 549, debugFlagName: '__DEBUG_SYSTEM_TEST_PANEL__', triggerFlagName: '__TRIGGER_SYSTEM_TEST_PANEL__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SystemTestPanel]'] },

  // === Debug Services ===
  { id: 'execution-flow-tracker', name: 'ExecutionFlowTracker', filePath: 'src/core/debug/ExecutionFlowTracker.ts', category: 'debug', lineCount: 453, debugFlagName: '__DEBUG_EXECUTION_FLOW__', triggerFlagName: '__TRIGGER_EXECUTION_FLOW__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ExecutionFlow]'] },
  { id: 'node-execution-monitor', name: 'NodeExecutionMonitor', filePath: 'src/core/debug/NodeExecutionMonitor.ts', category: 'debug', lineCount: 385, debugFlagName: '__DEBUG_NODE_EXECUTION__', triggerFlagName: '__TRIGGER_NODE_EXECUTION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[NodeExecution]'] },
  { id: 'event-bus-logger', name: 'EventBusLogger', filePath: 'src/core/debug/EventBusLogger.ts', category: 'debug', lineCount: 317, debugFlagName: '__DEBUG_EVENT_BUS_LOGGER__', triggerFlagName: '__TRIGGER_EVENT_BUS_LOGGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[EventBusLogger]'] },
  { id: 'devtools', name: 'devtools', filePath: 'src/core/debug/devtools.ts', category: 'debug', lineCount: 207, debugFlagName: '__DEBUG_DEVTOOLS__', triggerFlagName: '__TRIGGER_DEVTOOLS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DevTools]'] },
  { id: 'debug-manager', name: 'DebugManager', filePath: 'src/core/debug/DebugManager.ts', category: 'debug', lineCount: 201, debugFlagName: '__DEBUG_MANAGER__', triggerFlagName: '__TRIGGER_DEBUG_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DebugManager]'] },
  { id: 'logic-graph-debug', name: 'LogicGraphDebugService', filePath: 'src/core/services/debug/LogicGraphDebugService.ts', category: 'debug', lineCount: 306, debugFlagName: '__DEBUG_LG_DEBUG_SERVICE__', triggerFlagName: '__TRIGGER_LG_DEBUG_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LGDebug]'] },
  { id: 'local-storage-cleanup', name: 'LocalStorageCleanupService', filePath: 'src/core/services/debug/LocalStorageCleanupService.ts', category: 'debug', lineCount: 161, debugFlagName: '__DEBUG_LOCAL_STORAGE_CLEANUP__', triggerFlagName: '__TRIGGER_LOCAL_STORAGE_CLEANUP__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LocalStorageCleanup]'] },
  { id: 'hot-reload-manager', name: 'HotReloadManager', filePath: 'src/core/dev/HotReloadManager.ts', category: 'debug', lineCount: 368, debugFlagName: '__DEBUG_HOT_RELOAD__', triggerFlagName: '__TRIGGER_HOT_RELOAD__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[HotReloadManager]'] },
  { id: 'widget-state-manager', name: 'WidgetStateManager', filePath: 'src/core/dev/WidgetStateManager.ts', category: 'debug', lineCount: 195, debugFlagName: '__DEBUG_WIDGET_STATE__', triggerFlagName: '__TRIGGER_WIDGET_STATE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WidgetStateManager]'] },
  { id: 'vite-hmr-integration', name: 'ViteHMRIntegration', filePath: 'src/core/dev/ViteHMRIntegration.ts', category: 'debug', lineCount: 149, debugFlagName: '__DEBUG_VITE_HMR__', triggerFlagName: '__TRIGGER_VITE_HMR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ViteHMRIntegration]'] },
  { id: 'test-logger', name: 'TestLogger', filePath: 'src/core/dev/TestLogger.ts', category: 'debug', lineCount: 60, debugFlagName: '__DEBUG_TEST_LOGGER__', triggerFlagName: '__TRIGGER_TEST_LOGGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[TestLogger]'] },

  // === Data Layer ===
  { id: 'data-service', name: 'dataService', filePath: 'src/core/data/dataService.ts', category: 'data', lineCount: 235, debugFlagName: '__DEBUG_DATA_SERVICE__', triggerFlagName: '__TRIGGER_DATA_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DataService]'] },
  { id: 'inventory-manager', name: 'InventoryManager', filePath: 'src/core/inventory/InventoryManager.ts', category: 'data', lineCount: 821, debugFlagName: '__DEBUG_INVENTORY_MANAGER__', triggerFlagName: '__TRIGGER_INVENTORY_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[InventoryManager]'] },
  { id: 'equipment-manager', name: 'EquipmentManager', filePath: 'src/core/equipment/EquipmentManager.ts', category: 'data', lineCount: 450, debugFlagName: '__DEBUG_EQUIPMENT_MANAGER__', triggerFlagName: '__TRIGGER_EQUIPMENT_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[EquipmentManager]'] },
  { id: 'project-manager', name: 'ProjectManager', filePath: 'src/core/project/ProjectManager.ts', category: 'data', lineCount: 306, debugFlagName: '__DEBUG_PROJECT_MANAGER__', triggerFlagName: '__TRIGGER_PROJECT_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ProjectManager]'] },
  { id: 'local-feature-adapter', name: 'LocalFeatureAdapter', filePath: 'src/core/services/adapters/local/LocalFeatureAdapter.ts', category: 'data', lineCount: 240, debugFlagName: '__DEBUG_LOCAL_FEATURE_ADAPTER__', triggerFlagName: '__TRIGGER_LOCAL_FEATURE_ADAPTER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LocalFeatureAdapter]'] },
  { id: 'local-ticket-adapter', name: 'LocalTicketAdapter', filePath: 'src/core/services/adapters/local/LocalTicketAdapter.ts', category: 'data', lineCount: 290, debugFlagName: '__DEBUG_LOCAL_TICKET_ADAPTER__', triggerFlagName: '__TRIGGER_LOCAL_TICKET_ADAPTER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LocalTicketAdapter]'] },

  // === Instantiation ===
  { id: 'asset-instantiation-service', name: 'AssetInstantiationService', filePath: 'src/core/services/AssetInstantiationService.ts', category: 'data', lineCount: 350, debugFlagName: '__DEBUG_ASSET_INSTANTIATION__', triggerFlagName: '__TRIGGER_ASSET_INSTANTIATION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AssetInstantiationService]'] },
  { id: 'database-schema-service', name: 'DatabaseSchemaService', filePath: 'src/core/services/DatabaseSchemaService.ts', category: 'data', lineCount: 300, debugFlagName: '__DEBUG_DATABASE_SCHEMA_SERVICE__', triggerFlagName: '__TRIGGER_DATABASE_SCHEMA_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DatabaseSchemaService]'] },

  // === Drop System ===
  { id: 'drop-manager', name: 'DropManager', filePath: 'src/core/drop/DropManager.ts', category: 'data', lineCount: 500, debugFlagName: '__DEBUG_DROP_MANAGER__', triggerFlagName: '__TRIGGER_DROP_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[drop-manager]'] },

  // === Logic Services (Business Logic) ===
  { id: 'logic-chat', name: 'ChatService', filePath: 'src/core/services/ChatService.ts', category: 'logic', lineCount: 260, debugFlagName: '__DEBUG_CHAT_SERVICE__', triggerFlagName: '__TRIGGER_CHAT_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ChatService]'] },

  // === State Providers (React Context) ===
  { id: 'state-wallet', name: 'WalletContext', filePath: 'src/core/context/WalletContext.tsx', category: 'state', lineCount: 280, debugFlagName: '__DEBUG_WALLET_CONTEXT__', triggerFlagName: '__TRIGGER_WALLET_CONTEXT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[WalletContext]'] },

  // === Rendering ===
  { id: 'renderer', name: 'Renderer', filePath: 'src/core/rendering/Renderer.ts', category: 'rendering', lineCount: 394, debugFlagName: '__DEBUG_RENDERER__', triggerFlagName: '__TRIGGER_RENDERER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[Renderer]'] },
  { id: 'rendering-system', name: 'RenderingSystem', filePath: 'src/core/library/RenderingSystem.ts', category: 'rendering', lineCount: 195, debugFlagName: '__DEBUG_RENDERING_SYSTEM__', triggerFlagName: '__TRIGGER_RENDERING_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[RenderingSystem]'] },

  // === Library (Core Library Components & Systems) ===
  { id: 'movement-system', name: 'MovementSystem', filePath: 'src/core/library/MovementSystem.ts', category: 'library', lineCount: 120, debugFlagName: '__DEBUG_MOVEMENT_SYSTEM__', triggerFlagName: '__TRIGGER_MOVEMENT_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[MovementSystem]'] },
  { id: 'physics-system', name: 'PhysicsSystem', filePath: 'src/core/library/PhysicsSystem.ts', category: 'library', lineCount: 140, debugFlagName: '__DEBUG_PHYSICS_SYSTEM__', triggerFlagName: '__TRIGGER_PHYSICS_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PhysicsSystem]'] },
  { id: 'player-input-system', name: 'PlayerInputSystem', filePath: 'src/core/library/PlayerInputSystem.ts', category: 'library', lineCount: 110, debugFlagName: '__DEBUG_PLAYER_INPUT_SYSTEM__', triggerFlagName: '__TRIGGER_PLAYER_INPUT_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PlayerInputSystem]'] },
  { id: 'health-system', name: 'HealthSystem', filePath: 'src/core/library/HealthSystem.ts', category: 'library', lineCount: 100, debugFlagName: '__DEBUG_HEALTH_SYSTEM__', triggerFlagName: '__TRIGGER_HEALTH_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[HealthSystem]'] },
  { id: 'ai-patrol-system', name: 'AIPatrolSystem', filePath: 'src/core/library/AIPatrolSystem.ts', category: 'library', lineCount: 115, debugFlagName: '__DEBUG_AI_PATROL_SYSTEM__', triggerFlagName: '__TRIGGER_AI_PATROL_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AIPatrolSystem]'] },
  { id: 'logic-system', name: 'LogicSystem', filePath: 'src/core/library/LogicSystem.ts', category: 'library', lineCount: 90, debugFlagName: '__DEBUG_LOGIC_SYSTEM__', triggerFlagName: '__TRIGGER_LOGIC_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[LogicSystem]'] },
  { id: 'scoring-system', name: 'ScoringSystem', filePath: 'src/core/library/ScoringSystem.ts', category: 'library', lineCount: 95, debugFlagName: '__DEBUG_SCORING_SYSTEM__', triggerFlagName: '__TRIGGER_SCORING_SYSTEM__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ScoringSystem]'] },

  { id: 'component-base', name: 'ComponentBase', filePath: 'src/core/library/ComponentBase.ts', category: 'library', lineCount: 70, debugFlagName: '__DEBUG_COMPONENT_BASE__', triggerFlagName: '__TRIGGER_COMPONENT_BASE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ComponentBase]'] },
  { id: 'system-base', name: 'SystemBase', filePath: 'src/core/library/SystemBase.ts', category: 'library', lineCount: 60, debugFlagName: '__DEBUG_SYSTEM_BASE__', triggerFlagName: '__TRIGGER_SYSTEM_BASE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SystemBase]'] },
  { id: 'component-validator', name: 'ComponentValidator', filePath: 'src/core/library/ComponentValidator.ts', category: 'library', lineCount: 85, debugFlagName: '__DEBUG_COMPONENT_VALIDATOR__', triggerFlagName: '__TRIGGER_COMPONENT_VALIDATOR__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ComponentValidator]'] },

  { id: 'position-component', name: 'PositionComponent', filePath: 'src/core/library/PositionComponent.ts', category: 'library', lineCount: 45, debugFlagName: '__DEBUG_POSITION_COMPONENT__', triggerFlagName: '__TRIGGER_POSITION_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PositionComponent]'] },
  { id: 'velocity-component', name: 'VelocityComponent', filePath: 'src/core/library/VelocityComponent.ts', category: 'library', lineCount: 40, debugFlagName: '__DEBUG_VELOCITY_COMPONENT__', triggerFlagName: '__TRIGGER_VELOCITY_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[VelocityComponent]'] },
  { id: 'sprite-component', name: 'SpriteComponent', filePath: 'src/core/library/SpriteComponent.ts', category: 'library', lineCount: 55, debugFlagName: '__DEBUG_SPRITE_COMPONENT__', triggerFlagName: '__TRIGGER_SPRITE_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SpriteComponent]'] },
  { id: 'health-component', name: 'HealthComponent', filePath: 'src/core/library/HealthComponent.ts', category: 'library', lineCount: 50, debugFlagName: '__DEBUG_HEALTH_COMPONENT__', triggerFlagName: '__TRIGGER_HEALTH_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[HealthComponent]'] },
  { id: 'player-input-component', name: 'PlayerInputComponent', filePath: 'src/core/library/PlayerInputComponent.ts', category: 'library', lineCount: 60, debugFlagName: '__DEBUG_PLAYER_INPUT_COMPONENT__', triggerFlagName: '__TRIGGER_PLAYER_INPUT_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PlayerInputComponent]'] },
  { id: 'physics-body-component', name: 'PhysicsBodyComponent', filePath: 'src/core/library/PhysicsBodyComponent.ts', category: 'library', lineCount: 55, debugFlagName: '__DEBUG_PHYSICS_BODY_COMPONENT__', triggerFlagName: '__TRIGGER_PHYSICS_BODY_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PhysicsBodyComponent]'] },
  { id: 'collider-component', name: 'ColliderComponent', filePath: 'src/core/library/ColliderComponent.ts', category: 'library', lineCount: 55, debugFlagName: '__DEBUG_COLLIDER_COMPONENT__', triggerFlagName: '__TRIGGER_COLLIDER_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ColliderComponent]'] },
  { id: 'score-component', name: 'ScoreComponent', filePath: 'src/core/library/ScoreComponent.ts', category: 'library', lineCount: 45, debugFlagName: '__DEBUG_SCORE_COMPONENT__', triggerFlagName: '__TRIGGER_SCORE_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ScoreComponent]'] },
  { id: 'ai-patrol-component', name: 'AIPatrolComponent', filePath: 'src/core/library/AIPatrolComponent.ts', category: 'library', lineCount: 60, debugFlagName: '__DEBUG_AI_PATROL_COMPONENT__', triggerFlagName: '__TRIGGER_AI_PATROL_COMPONENT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AIPatrolComponent]'] },

  // === Server/Auth ===
  { id: 'user-service', name: 'userService', filePath: 'src/server/userService.ts', category: 'server', lineCount: 360, debugFlagName: '__DEBUG_USER_SERVICE__', triggerFlagName: '__TRIGGER_USER_SERVICE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[UserService]'] },
  { id: 'server-api', name: 'api', filePath: 'src/server/api.ts', category: 'server', lineCount: 307, debugFlagName: '__DEBUG_SERVER_API__', triggerFlagName: '__TRIGGER_SERVER_API__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ServerAPI]'] },
  { id: 'auth-context', name: 'AuthContext', filePath: 'src/core/auth/AuthContext.tsx', category: 'server', lineCount: 106, debugFlagName: '__DEBUG_AUTH_CONTEXT__', triggerFlagName: '__TRIGGER_AUTH_CONTEXT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[AuthContext]'] },

  // === React Hooks (Phase 0.9.6) ===
  { id: 'hook-task-list-styles', name: 'useTaskListStyles', filePath: 'src/core/ui/hooks/useTaskListStyles.ts', category: 'ui', lineCount: 117, debugFlagName: '__DEBUG_HOOK_TASK_LIST_STYLES__', triggerFlagName: '__TRIGGER_HOOK_TASK_LIST_STYLES__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useTaskListStyles]'] },
  { id: 'hook-dynamic-spacer', name: 'useDynamicSpacer', filePath: 'src/core/ui/hooks/useDynamicSpacer.ts', category: 'ui', lineCount: 75, debugFlagName: '__DEBUG_HOOK_DYNAMIC_SPACER__', triggerFlagName: '__TRIGGER_HOOK_DYNAMIC_SPACER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useDynamicSpacer]'] },
  { id: 'hook-layers-panel-events', name: 'useLayersPanelEvents', filePath: 'src/core/ui/layers-panel/hooks/useLayersPanelEvents.ts', category: 'ui', lineCount: 243, debugFlagName: '__DEBUG_HOOK_LAYERS_PANEL_EVENTS__', triggerFlagName: '__TRIGGER_HOOK_LAYERS_PANEL_EVENTS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLayersPanelEvents]'] },
  { id: 'hook-layers-panel-handlers', name: 'useLayersPanelHandlers', filePath: 'src/core/ui/layers-panel/hooks/useLayersPanelHandlers.ts', category: 'ui', lineCount: 496, debugFlagName: '__DEBUG_HOOK_LAYERS_PANEL_HANDLERS__', triggerFlagName: '__TRIGGER_HOOK_LAYERS_PANEL_HANDLERS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLayersPanelHandlers]'] },
  { id: 'hook-layers-panel-selection', name: 'useLayersPanelSelection', filePath: 'src/core/ui/layers-panel/hooks/useLayersPanelSelection.ts', category: 'ui', lineCount: 334, debugFlagName: '__DEBUG_HOOK_LAYERS_PANEL_SELECTION__', triggerFlagName: '__TRIGGER_HOOK_LAYERS_PANEL_SELECTION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLayersPanelSelection]'] },
  { id: 'hook-logic-graph-state', name: 'useLogicGraphState', filePath: 'src/core/ui/logic-graph/hooks/useLogicGraphState.ts', category: 'ui', lineCount: 287, debugFlagName: '__DEBUG_HOOK_LOGIC_GRAPH_STATE__', triggerFlagName: '__TRIGGER_HOOK_LOGIC_GRAPH_STATE__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLogicGraphState]'] },
  { id: 'hook-logic-graph-handlers', name: 'useLogicGraphHandlers', filePath: 'src/core/ui/logic-graph/hooks/useLogicGraphHandlers.ts', category: 'ui', lineCount: 323, debugFlagName: '__DEBUG_HOOK_LOGIC_GRAPH_HANDLERS__', triggerFlagName: '__TRIGGER_HOOK_LOGIC_GRAPH_HANDLERS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLogicGraphHandlers]'] },
  { id: 'hook-logic-graph-events', name: 'useLogicGraphEvents', filePath: 'src/core/ui/logic-graph/hooks/useLogicGraphEvents.ts', category: 'ui', lineCount: 548, debugFlagName: '__DEBUG_HOOK_LOGIC_GRAPH_EVENTS__', triggerFlagName: '__TRIGGER_HOOK_LOGIC_GRAPH_EVENTS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[useLogicGraphEvents]'] },

  // === Utilities ===
  { id: 'graph-validation', name: 'graphValidation', filePath: 'src/core/utils/graphValidation.ts', category: 'utils', lineCount: 364, debugFlagName: '__DEBUG_GRAPH_VALIDATION__', triggerFlagName: '__TRIGGER_GRAPH_VALIDATION__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[GraphValidation]'] },
  { id: 'port-positioning', name: 'portPositioning', filePath: 'src/core/utils/portPositioning.ts', category: 'utils', lineCount: 246, debugFlagName: '__DEBUG_PORT_POSITIONING__', triggerFlagName: '__TRIGGER_PORT_POSITIONING__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[PortPositioning]'] },
  { id: 'viewport-utils', name: 'viewportUtils', filePath: 'src/core/utils/viewportUtils.ts', category: 'utils', lineCount: 233, debugFlagName: '__DEBUG_VIEWPORT_UTILS__', triggerFlagName: '__TRIGGER_VIEWPORT_UTILS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ViewportUtils]'] },
  { id: 'selection-utils', name: 'selectionUtils', filePath: 'src/core/utils/selectionUtils.ts', category: 'utils', lineCount: 211, debugFlagName: '__DEBUG_SELECTION_UTILS__', triggerFlagName: '__TRIGGER_SELECTION_UTILS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[SelectionUtils]'] },
  { id: 'connection-paths', name: 'connectionPaths', filePath: 'src/core/utils/connectionPaths.ts', category: 'utils', lineCount: 165, debugFlagName: '__DEBUG_CONNECTION_PATHS__', triggerFlagName: '__TRIGGER_CONNECTION_PATHS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[ConnectionPaths]'] },
  { id: 'node-geometry', name: 'nodeGeometry', filePath: 'src/core/utils/nodeGeometry.ts', category: 'utils', lineCount: 126, debugFlagName: '__DEBUG_NODE_GEOMETRY__', triggerFlagName: '__TRIGGER_NODE_GEOMETRY__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[NodeGeometry]'] },
  { id: 'group-bounds-calculator', name: 'groupBoundsCalculator', filePath: 'src/core/utils/groupBoundsCalculator.ts', category: 'utils', lineCount: 75, debugFlagName: '__DEBUG_GROUP_BOUNDS_CALC__', triggerFlagName: '__TRIGGER_GROUP_BOUNDS_CALC__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[GroupBoundsCalc]'] },

  // === NEW Utilities (Phase 0.9.9) ===
  { id: 'style-manager', name: 'styleManager', filePath: 'src/core/utils/styleManager.ts', category: 'utils', lineCount: 43, debugFlagName: '__DEBUG_STYLE_MANAGER__', triggerFlagName: '__TRIGGER_STYLE_MANAGER__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[styleManager]'] },
  { id: 'google-fonts', name: 'googleFonts', filePath: 'src/core/utils/googleFonts.ts', category: 'utils', lineCount: 37, debugFlagName: '__DEBUG_GOOGLE_FONTS__', triggerFlagName: '__TRIGGER_GOOGLE_FONTS__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[googleFonts]'] },
  { id: 'runtime-context', name: 'RuntimeContext', filePath: 'src/core/runtime/RuntimeContext.ts', category: 'runtime', lineCount: 18, debugFlagName: '__DEBUG_RUNTIME_CONTEXT__', triggerFlagName: '__TRIGGER_RUNTIME_CONTEXT__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[RuntimeContext]'] },
  { id: 'derived-stat-calculator', name: 'DerivedStatCalculator', filePath: 'src/core/stats/DerivedStatCalculator.ts', category: 'data', lineCount: 310, debugFlagName: '__DEBUG_DERIVED_STAT_CALC__', triggerFlagName: '__TRIGGER_DERIVED_STAT_CALC__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[DerivedStatCalculator]'] },
  { id: 'renderer-fix', name: 'Renderer_fix', filePath: 'src/core/rendering/Renderer_fix.ts', category: 'rendering', lineCount: 382, debugFlagName: '__DEBUG_RENDERER_FIX__', triggerFlagName: '__TRIGGER_RENDERER_FIX__', autoTriggerDelay: 0, autoTriggerEnabled: false, isEnabled: false, logPrefixes: ['[Renderer_fix]'] },
];

/**
 * DataflowServiceRegistry
 * 
 * Singleton-Registry für alle Debug-Services.
 * 
 * TRIGGER SYSTEM:
 * - triggerService(id): Einmaliger Trigger - setzt __TRIGGER_XXX__ auf true für 100ms
 * - setAutoTrigger(id, seconds): Auto-Trigger nach X Sekunden
 * - Services müssen auf window.__TRIGGER_XXX__ === true reagieren
 */
class DataflowServiceRegistryClass {
  private services: Map<string, DebugServiceEntry> = new Map();
  private listeners: Set<() => void> = new Set();
  private autoTriggers: Map<string, AutoTriggerConfig> = new Map();

  /**
   * TRIGGER CALLBACK SYSTEM
   * Services registrieren hier Callbacks die bei Button-Klick ausgeführt werden.
   * Key = serviceId, Value = Array von Callback-Funktionen
   */
  private triggerCallbacks: Map<string, Set<() => void>> = new Map();

  /**
   * EXAMPLE FLOW SYSTEM
   * Services registrieren hier Callbacks für Mock-Daten/Beispiel-Szenarien.
   * Ermöglicht TDD im Browser ohne manuelles UI-Klicken.
   * Key = serviceId, Value = Async/Sync Setup-Funktion
   */
  private exampleCallbacks: Map<string, () => Promise<void> | void> = new Map();

  /**
   * STEP TRIGGER SYSTEM
   * Pro Service können optionale, benannte Steps registriert werden.
   * Diese erlauben das schrittweise Ausführen des Datenflusses.
   */
  private triggerStepCallbacks: Map<string, Array<{ id: string; name: string; cb: () => void }>> = new Map();

  constructor() {
    if (DEBUG()) console.log('[DataflowRegistry] Initializing...');
    this.initialize();
  }

  /**
   * Initialisiert die Registry mit allen Services
   */
  private initialize(): void {
    // Services aus Definitionen laden
    SERVICE_DEFINITIONS.forEach(service => {
      this.services.set(service.id, { ...service });
    });

    // Gespeicherten State laden
    this.loadFromStorage();

    if (DEBUG()) console.log(`[DataflowRegistry] Initialized with ${this.services.size} services`);
  }

  /**
   * Lädt gespeicherten State aus localStorage
   */
  private loadFromStorage(): void {
    if (!isBrowser) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const savedFlags: Record<string, boolean> = JSON.parse(saved);
        Object.entries(savedFlags).forEach(([id, enabled]) => {
          const service = this.services.get(id);
          if (service) {
            service.isEnabled = enabled;
            this.applyDebugFlag(service);
          }
        });
        if (DEBUG()) console.log('[DataflowRegistry] Loaded saved state', savedFlags);
      }
    } catch (e) {
      console.error('[DataflowRegistry] Failed to load saved state', e);
    }
  }

  /**
   * Speichert aktuellen State in localStorage
   */
  private saveToStorage(): void {
    if (!isBrowser) return;
    try {
      const flags: Record<string, boolean> = {};
      this.services.forEach((service, id) => {
        if (service.isEnabled) {
          flags[id] = true;
        }
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(flags));
      if (DEBUG()) console.log('[DataflowRegistry] Saved state');
    } catch (e) {
      console.error('[DataflowRegistry] Failed to save state', e);
    }
  }

  /**
   * Wendet Debug-Flag auf window an
   */
  private applyDebugFlag(service: DebugServiceEntry): void {
    if (isBrowser) {
      (window as any)[service.debugFlagName] = service.isEnabled;
    }
    if (DEBUG()) console.log(`[DataflowRegistry] Applied ${service.debugFlagName} = ${service.isEnabled}`);
  }

  /**
   * Toggle Debug-Flag für einen Service
   */
  toggleService(serviceId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) {
      console.warn(`[DataflowRegistry] Service not found: ${serviceId}`);
      return false;
    }

    service.isEnabled = !service.isEnabled;
    this.applyDebugFlag(service);
    this.saveToStorage();
    this.notifyListeners();

    if (DEBUG()) console.log(`[DataflowRegistry] Toggled ${serviceId} = ${service.isEnabled}`);
    return service.isEnabled;
  }

  /**
   * Setzt Debug-Flag für einen Service
   */
  setServiceEnabled(serviceId: string, enabled: boolean): void {
    const service = this.services.get(serviceId);
    if (!service) return;

    service.isEnabled = enabled;
    this.applyDebugFlag(service);
    this.saveToStorage();
    this.notifyListeners();
  }

  /**
   * Aktiviert alle Debug-Flags
   */
  enableAll(): void {
    this.services.forEach(service => {
      service.isEnabled = true;
      this.applyDebugFlag(service);
    });
    this.saveToStorage();
    this.notifyListeners();
    if (DEBUG()) console.log('[DataflowRegistry] Enabled ALL services');
  }

  /**
   * Deaktiviert alle Debug-Flags
   */
  disableAll(): void {
    this.services.forEach(service => {
      service.isEnabled = false;
      this.applyDebugFlag(service);
    });
    this.saveToStorage();
    this.notifyListeners();
    if (DEBUG()) console.log('[DataflowRegistry] Disabled ALL services');
  }

  /**
   * Aktiviert/Deaktiviert alle Services einer Kategorie
   */
  toggleCategory(category: ServiceCategory, enabled: boolean): void {
    this.services.forEach(service => {
      if (service.category === category) {
        service.isEnabled = enabled;
        this.applyDebugFlag(service);
      }
    });
    this.saveToStorage();
    this.notifyListeners();
    if (DEBUG()) console.log(`[DataflowRegistry] Category ${category} = ${enabled}`);
  }

  /**
   * Gibt alle Services zurück
   */
  getAllServices(): DebugServiceEntry[] {
    return Array.from(this.services.values());
  }

  /**
   * Gibt Services gruppiert nach Kategorien zurück
   */
  getServicesByCategory(): ServiceCategoryGroup[] {
    const categories = new Map<ServiceCategory, DebugServiceEntry[]>();

    this.services.forEach(service => {
      const list = categories.get(service.category) || [];
      list.push(service);
      categories.set(service.category, list);
    });

    return Array.from(categories.entries()).map(([id, services]) => ({
      id,
      name: SERVICE_CATEGORIES[id].name,
      icon: SERVICE_CATEGORIES[id].icon,
      services: services.sort((a, b) => b.lineCount - a.lineCount),
      isCollapsed: false
    }));
  }

  /**
   * Gibt den aktuellen State zurück
   */
  getState(): DataflowDebuggingState {
    // Map services with hasExampleFlow dynamically computed
    const servicesWithExampleFlow = this.getAllServices().map(service => ({
      ...service,
      hasExampleFlow: this.hasExampleCallback(service.id)
    }));

    return {
      services: servicesWithExampleFlow,
      categories: this.getServicesByCategory(),
      globalEnabled: Array.from(this.services.values()).every(s => s.isEnabled),
      lastUpdated: Date.now(),
      searchFilter: ''
    };
  }

  /**
   * Registriert einen Listener für State-Änderungen
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Benachrichtigt alle Listener
   */
  private notifyListeners(): void {
    this.listeners.forEach(listener => listener());
  }

  /**
   * Gibt Statistiken zurück
   */
  getStatistics(): { total: number; enabled: number; byCategory: Record<ServiceCategory, { total: number; enabled: number }> } {
    const stats = {
      total: this.services.size,
      enabled: 0,
      byCategory: {} as Record<ServiceCategory, { total: number; enabled: number }>
    };

    this.services.forEach(service => {
      if (service.isEnabled) stats.enabled++;

      if (!stats.byCategory[service.category]) {
        stats.byCategory[service.category] = { total: 0, enabled: 0 };
      }
      stats.byCategory[service.category].total++;
      if (service.isEnabled) stats.byCategory[service.category].enabled++;
    });

    return stats;
  }

  // ==========================================
  // TRIGGER SYSTEM
  // ==========================================

  /**
   * Einmaliger Trigger für einen Service
   * Setzt window.__TRIGGER_XXX__ auf true für 100ms, dann zurück auf false
   * UND führt alle registrierten Callbacks aus
   * Der Service muss auf diesen Trigger reagieren und seinen Debug-Output produzieren
   */
  triggerService(serviceId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) {
      console.warn(`[DataflowRegistry] Service not found for trigger: ${serviceId}`);
      return false;
    }

    // Trigger setzen
    if (isBrowser) {
      (window as any)[service.triggerFlagName] = true;
    }
    service.lastTriggered = Date.now();

    if (DEBUG()) console.log(`[DataflowRegistry] 🎯 TRIGGER: ${service.name} (${service.triggerFlagName})`);

    // CALLBACK SYSTEM: Alle registrierten Callbacks ausführen
    this.executeTriggerCallbacks(serviceId);

    // Nach 100ms zurücksetzen
    setTimeout(() => {
      if (isBrowser) {
        (window as any)[service.triggerFlagName] = false;
      }
      if (DEBUG()) console.log(`[DataflowRegistry] Trigger reset: ${service.triggerFlagName}`);
    }, 100);

    this.notifyListeners();
    return true;
  }

  /**
   * Trigger alle Services einer Kategorie
   */
  triggerCategory(category: ServiceCategory): void {
    this.services.forEach(service => {
      if (service.category === category) {
        this.triggerService(service.id);
      }
    });
    console.log(`[DataflowRegistry] 🎯 TRIGGER CATEGORY: ${category}`);
  }

  /**
   * Auto-Trigger aktivieren/deaktivieren
   * @param serviceId Service ID
   * @param delaySeconds Verzögerung in Sekunden (0 = deaktivieren)
   */
  setAutoTrigger(serviceId: string, delaySeconds: number): void {
    const service = this.services.get(serviceId);
    if (!service) return;

    // Bestehenden Timer löschen
    const existing = this.autoTriggers.get(serviceId);
    if (existing?.timerId) {
      clearTimeout(existing.timerId);
      this.autoTriggers.delete(serviceId);
    }

    if (delaySeconds <= 0) {
      service.autoTriggerEnabled = false;
      service.autoTriggerDelay = 0;
      console.log(`[DataflowRegistry] ⏹️ Auto-Trigger DISABLED: ${service.name}`);
    } else {
      service.autoTriggerEnabled = true;
      service.autoTriggerDelay = delaySeconds;

      const timerId = setTimeout(() => {
        this.triggerService(serviceId);
        service.autoTriggerEnabled = false;
        service.autoTriggerDelay = 0;
        this.autoTriggers.delete(serviceId);
        this.notifyListeners();
        console.log(`[DataflowRegistry] ⏰ Auto-Trigger FIRED: ${service.name}`);
      }, delaySeconds * 1000);

      this.autoTriggers.set(serviceId, {
        serviceId,
        delaySeconds,
        timerId,
        startedAt: Date.now()
      });

      console.log(`[DataflowRegistry] ⏱️ Auto-Trigger SET: ${service.name} in ${delaySeconds}s`);
    }

    this.saveAutoTriggersToStorage();
    this.notifyListeners();
  }

  /**
   * Gibt verbleibende Zeit für Auto-Trigger zurück (in Sekunden)
   */
  getAutoTriggerRemaining(serviceId: string): number {
    const config = this.autoTriggers.get(serviceId);
    if (!config) return 0;

    const elapsed = (Date.now() - config.startedAt) / 1000;
    const remaining = Math.max(0, config.delaySeconds - elapsed);
    return Math.round(remaining * 10) / 10; // 1 decimal
  }

  /**
   * Alle aktiven Auto-Trigger zurückgeben
   */
  getActiveAutoTriggers(): AutoTriggerConfig[] {
    return Array.from(this.autoTriggers.values());
  }

  /**
   * Speichert Auto-Trigger Konfiguration in localStorage
   */
  private saveAutoTriggersToStorage(): void {
    if (!isBrowser) return;
    try {
      const triggers: Record<string, number> = {};
      this.services.forEach((service, id) => {
        if (service.autoTriggerEnabled && service.autoTriggerDelay > 0) {
          triggers[id] = service.autoTriggerDelay;
        }
      });
      localStorage.setItem(AUTO_TRIGGER_STORAGE_KEY, JSON.stringify(triggers));
    } catch (e) {
      console.error('[DataflowRegistry] Failed to save auto-triggers', e);
    }
  }

  /**
   * Prüft ob ein Service einen aktiven Auto-Trigger hat
   */
  hasActiveAutoTrigger(serviceId: string): boolean {
    return this.autoTriggers.has(serviceId);
  }

  // ============================================
  // EXAMPLE FLOW SYSTEM
  // Services registrieren Mock-Daten/Beispiel-Szenarien für TDD im Browser
  // ============================================

  /**
   * Registriert einen Example-Flow Callback für einen Service
   * Der Callback wird aufgerufen um Mock-Daten zu initialisieren (für TDD im Browser)
   * 
   * @param serviceId - Die Service ID (z.B. 'ecs-stat-manager')
   * @param callback - Die Setup-Funktion (async für DB/API Calls, sync für lokale Daten)
   * @returns Cleanup-Funktion zum Entfernen des Callbacks (Hot-Reload Support)
   * 
   * @example
   * // Im Service:
   * const cleanup = DataflowServiceRegistry.registerExampleCallback('inventory-manager', async () => {
   *   await this.createTestInventory('player-1', [{ id: 'sword', quantity: 1 }]);
   *   console.log('[InventoryManager] 📦 Example data initialized');
   * });
   */
  registerExampleCallback(serviceId: string, callback: () => Promise<void> | void): () => void {
    this.exampleCallbacks.set(serviceId, callback);

    // Update service entry to reflect example flow availability
    const service = this.services.get(serviceId);
    if (service) {
      service.hasExampleFlow = true;
    }

    if (DEBUG()) console.log(`[DataflowRegistry] 📦 Registered example callback for: ${serviceId}`);

    // Return cleanup function for Hot-Reload support
    return () => {
      this.exampleCallbacks.delete(serviceId);
      const svc = this.services.get(serviceId);
      if (svc) {
        svc.hasExampleFlow = false;
      }
      if (DEBUG()) console.log(`[DataflowRegistry] 📦 Unregistered example callback for: ${serviceId}`);
    };
  }

  /**
   * Prüft ob ein Service einen Example-Flow Callback registriert hat
   * @param serviceId - Die Service ID
   * @returns true wenn ein Example-Flow verfügbar ist
   */
  hasExampleCallback(serviceId: string): boolean {
    return this.exampleCallbacks.has(serviceId);
  }

  /**
   * Führt den Example-Flow Callback für einen Service aus
   * @param serviceId - Die Service ID
   * @returns Promise das resolved wenn der Callback fertig ist
   */
  async executeExampleCallback(serviceId: string): Promise<boolean> {
    const callback = this.exampleCallbacks.get(serviceId);
    if (!callback) {
      console.warn(`[DataflowRegistry] No example callback registered for: ${serviceId}`);
      return false;
    }

    try {
      console.log(`[DataflowRegistry] 📦 Executing example flow for: ${serviceId}`);
      await callback();
      console.log(`[DataflowRegistry] 📦 Example flow completed for: ${serviceId}`);
      return true;
    } catch (e) {
      console.error(`[DataflowRegistry] 📦 Example flow error for ${serviceId}:`, e);
      return false;
    }
  }

  /**
   * Triggert einen Example-Flow für einen Service:
   * 1. Führt das Example-Setup aus (Mock-Daten initialisieren)
   * 2. Triggert danach automatisch den Service um den neuen Zustand zu loggen
   * 
   * @param serviceId - Die Service ID
   * @returns Promise<boolean> - true wenn erfolgreich
   * 
   * @example
   * // Im UI oder Test:
   * await DataflowServiceRegistry.triggerExample('inventory-manager');
   * // -> Mock-Daten werden erstellt
   * // -> Trigger zeigt den neuen Zustand in der Konsole
   */
  async triggerExample(serviceId: string): Promise<boolean> {
    const callback = this.exampleCallbacks.get(serviceId);
    if (!callback) {
      console.warn(`[DataflowRegistry] 📦 No example callback registered for: ${serviceId}`);
      return false;
    }

    const service = this.services.get(serviceId);
    const serviceName = service?.name ?? serviceId;

    try {
      console.log(`[DataflowRegistry] 📦 Starting example flow for: ${serviceName}`);

      // 1. Execute example setup (async-ready)
      await callback();
      console.log(`[DataflowRegistry] 📦 Example data initialized for: ${serviceName}`);

      // 2. Trigger the service to log the new state
      this.triggerService(serviceId);

      console.log(`[DataflowRegistry] 📦 Example flow completed for: ${serviceName}`);
      return true;
    } catch (e) {
      console.error(`[DataflowRegistry] 📦 Example flow error for ${serviceName}:`, e);
      return false;
    }
  }

  /**
   * Führt alle registrierten Example-Flows nacheinander aus (Smoke-Test)
   * @returns Promise mit Ergebnis-Array
   */
  async runAllExamples(): Promise<{ serviceId: string; serviceName: string; success: boolean; error?: string }[]> {
    const results: { serviceId: string; serviceName: string; success: boolean; error?: string }[] = [];
    const servicesWithExamples = this.getAllServices().filter(s => this.hasExampleCallback(s.id));

    console.log(`[DataflowRegistry] 📦 RUNNING ALL EXAMPLES (${servicesWithExamples.length} services)...`);

    for (const service of servicesWithExamples) {
      try {
        const success = await this.triggerExample(service.id);
        results.push({ serviceId: service.id, serviceName: service.name, success });
      } catch (e) {
        results.push({ serviceId: service.id, serviceName: service.name, success: false, error: String(e) });
      }
      // Kleine Pause zwischen Tests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const passed = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    console.log(`[DataflowRegistry] 📦 ALL EXAMPLES COMPLETE: ${passed} ✅ PASSED, ${failed} ❌ FAILED`);

    return results;
  }

  // ============================================
  // TRIGGER CALLBACK SYSTEM
  // Services registrieren sich hier um auf Button-Klicks zu reagieren
  // ============================================

  /**
   * Registriert einen Callback für einen Service-Trigger
   * Der Callback wird aufgerufen wenn der User den Trigger-Button klickt
   * 
   * @param serviceId - Die Service ID (z.B. 'ecs-stat-manager')
   * @param callback - Die Funktion die ausgeführt wird
   * @returns Cleanup-Funktion zum Entfernen des Callbacks
   * 
   * @example
   * // Im Service Constructor:
   * const cleanup = DataflowServiceRegistry.registerTriggerCallback('ecs-stat-manager', () => {
   *   console.log('[StatManager] 🎯 TRIGGERED - Status:', this.getStatus());
   * });
   */
  registerTriggerCallback(serviceId: string, callback: () => void): () => void {
    if (!this.triggerCallbacks.has(serviceId)) {
      this.triggerCallbacks.set(serviceId, new Set());
    }
    this.triggerCallbacks.get(serviceId)!.add(callback);

    if (DEBUG()) console.log(`[DataflowRegistry] Registered trigger callback for: ${serviceId}`);

    // Return cleanup function
    return () => this.unregisterTriggerCallback(serviceId, callback);
  }

  /**
   * Registriert einen benannten Step für einen Service
   * Steps werden in Registrierungsreihenfolge ausgeführt
   */
  registerTriggerStep(serviceId: string, stepId: string, stepName: string, cb: () => void): () => void {
    if (!this.triggerStepCallbacks.has(serviceId)) {
      this.triggerStepCallbacks.set(serviceId, []);
    }
    const list = this.triggerStepCallbacks.get(serviceId)!;
    // Ersetzen falls gleicher stepId bereits vorhanden ist
    const existingIndex = list.findIndex(s => s.id === stepId);
    const entry = { id: stepId, name: stepName, cb };
    if (existingIndex >= 0) {
      list[existingIndex] = entry;
    } else {
      list.push(entry);
    }
    if (DEBUG()) console.log(`[DataflowRegistry] Registered step '${stepId}' for: ${serviceId}`);
    return () => this.unregisterTriggerStep(serviceId, stepId, cb);
  }

  /** Entfernt einen registrierten Step */
  unregisterTriggerStep(serviceId: string, stepId: string, cb?: () => void): void {
    const list = this.triggerStepCallbacks.get(serviceId);
    if (!list) return;
    const idx = list.findIndex(s => s.id === stepId && (!cb || s.cb === cb));
    if (idx >= 0) {
      list.splice(idx, 1);
      if (DEBUG()) console.log(`[DataflowRegistry] Unregistered step '${stepId}' for: ${serviceId}`);
    }
  }

  /** Gibt definierte Steps (id, name) für einen Service zurück. */
  getSteps(serviceId: string): Array<{ id: string; name: string }> {
    const steps = this.triggerStepCallbacks.get(serviceId);
    if (steps && steps.length > 0) {
      return steps.map(s => ({ id: s.id, name: s.name }));
    }
    // Fallback: Wenn normale Callbacks existieren, expose einen Default-Step
    const count = this.getTriggerCallbackCount(serviceId);
    if (count > 0) {
      return [{ id: '__default__', name: 'Default' }];
    }
    return [];
  }

  /** Führt einen Step aus. Fällt auf Default-Callback zurück. */
  triggerStep(serviceId: string, stepId: string): boolean {
    const service = this.services.get(serviceId);
    if (!service) return false;

    const steps = this.triggerStepCallbacks.get(serviceId) || [];
    const step = steps.find(s => s.id === stepId);
    // Trigger-Flag setzen
    if (isBrowser) {
      (window as any)[service.triggerFlagName] = true;
    }
    service.lastTriggered = Date.now();
    console.log(`[DataflowRegistry] 🎯 TRIGGER STEP: ${service.name} -> ${stepId}`);

    if (step) {
      try { step.cb(); } catch (e) { console.error(`[DataflowRegistry] Step error for ${serviceId}/${stepId}:`, e); }
    } else if (stepId === '__default__') {
      this.executeTriggerCallbacks(serviceId);
    } else {
      console.warn(`[DataflowRegistry] No step '${stepId}' for service: ${serviceId}`);
    }

    setTimeout(() => {
      if (isBrowser) {
        (window as any)[service.triggerFlagName] = false;
      }
      if (DEBUG()) console.log(`[DataflowRegistry] Trigger reset: ${service.triggerFlagName}`);
    }, 100);
    this.notifyListeners();
    return true;
  }

  /** Führt alle Steps nacheinander aus (wenn vorhanden). */
  async triggerAllSteps(serviceId: string): Promise<void> {
    const steps = this.getSteps(serviceId);
    if (steps.length === 0) {
      this.triggerService(serviceId);
      return;
    }
    for (const s of steps) {
      this.triggerStep(serviceId, s.id);
      await new Promise(r => setTimeout(r, 50));
    }
  }

  /**
   * Entfernt einen registrierten Callback
   */
  unregisterTriggerCallback(serviceId: string, callback: () => void): void {
    const callbacks = this.triggerCallbacks.get(serviceId);
    if (callbacks) {
      callbacks.delete(callback);
      if (DEBUG()) console.log(`[DataflowRegistry] Unregistered trigger callback for: ${serviceId}`);
    }
  }

  /**
   * Führt alle registrierten Callbacks für einen Service aus
   * Wird intern von triggerService() aufgerufen
   */
  private executeTriggerCallbacks(serviceId: string): void {
    const callbacks = this.triggerCallbacks.get(serviceId);
    if (callbacks && callbacks.size > 0) {
      if (DEBUG()) console.log(`[DataflowRegistry] Executing ${callbacks.size} trigger callback(s) for: ${serviceId}`);
      callbacks.forEach(callback => {
        try {
          callback();
        } catch (e) {
          console.error(`[DataflowRegistry] Trigger callback error for ${serviceId}:`, e);
        }
      });
    } else {
      console.log(`[DataflowRegistry] ⚠️ No trigger callbacks registered for: ${serviceId} (Service needs registerTriggerCallback())`);
    }
  }

  /**
   * Gibt die Anzahl registrierter Callbacks für einen Service zurück
   */
  getTriggerCallbackCount(serviceId: string): number {
    return this.triggerCallbacks.get(serviceId)?.size ?? 0;
  }

  // ============================================
  // RUN ALL TESTS SYSTEM
  // ============================================

  /**
   * Triggert ALLE Services nacheinander und sammelt Ergebnisse
   * @returns Promise mit allen Test-Ergebnissen
   */
  async triggerAllWithResults(): Promise<TriggerTestResult[]> {
    const results: TriggerTestResult[] = [];
    const allServices = this.getAllServices();

    console.log(`[DataflowRegistry] 🧪 RUNNING ALL TESTS (${allServices.length} services)...`);

    for (const service of allServices) {
      const result = await this.triggerServiceWithResult(service.id);
      results.push(result);
      // Kleine Pause zwischen Tests für bessere Log-Lesbarkeit
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    const passed = results.filter(r => r.hasCallback).length;
    const failed = results.filter(r => !r.hasCallback).length;

    console.log(`[DataflowRegistry] 🧪 ALL TESTS COMPLETE: ${passed} ✅ PASSED, ${failed} ❌ MISSING CALLBACKS`);

    return results;
  }

  /**
   * Triggert einen einzelnen Service und gibt strukturiertes Ergebnis zurück
   */
  private async triggerServiceWithResult(serviceId: string): Promise<TriggerTestResult> {
    const service = this.services.get(serviceId);
    if (!service) {
      return {
        serviceId,
        serviceName: 'Unknown',
        category: 'utils',
        hasCallback: false,
        callbackCount: 0,
        hasExampleFlow: false,
        timestamp: Date.now(),
        error: 'Service not found'
      };
    }

    const callbackCount = this.getTriggerCallbackCount(serviceId);
    const hasCallback = callbackCount > 0;
    const hasExampleFlow = this.hasExampleCallback(serviceId);

    // Trigger ausführen
    try {
      if (isBrowser) {
        (window as any)[service.triggerFlagName] = true;
      }
      this.executeTriggerCallbacks(serviceId);
      setTimeout(() => {
        if (isBrowser) {
          (window as any)[service.triggerFlagName] = false;
        }
      }, 100);
    } catch (e) {
      return {
        serviceId,
        serviceName: service.name,
        category: service.category,
        hasCallback,
        callbackCount,
        hasExampleFlow,
        timestamp: Date.now(),
        error: String(e)
      };
    }

    return {
      serviceId,
      serviceName: service.name,
      category: service.category,
      hasCallback,
      callbackCount,
      hasExampleFlow,
      timestamp: Date.now()
    };
  }

  /**
   * Gibt alle Services zurück die KEINEN Callback registriert haben
   */
  getServicesWithoutCallbacks(): DebugServiceEntry[] {
    return this.getAllServices().filter(
      service => this.getTriggerCallbackCount(service.id) === 0
    );
  }

  /**
   * Gibt alle Services zurück die einen Callback registriert haben
   */
  getServicesWithCallbacks(): DebugServiceEntry[] {
    return this.getAllServices().filter(
      service => this.getTriggerCallbackCount(service.id) > 0
    );
  }
}

// Singleton Export
export const DataflowServiceRegistry = new DataflowServiceRegistryClass();

// Globale Registrierung
if (typeof window !== 'undefined') {
  (window as any).DataflowRegistry = DataflowServiceRegistry;
}
