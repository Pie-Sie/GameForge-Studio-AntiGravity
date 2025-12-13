/**
 * ServiceInitializer
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_SERVICE_INITIALIZER__?: boolean;
    __TRIGGER_SERVICE_INITIALIZER__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SERVICE_INITIALIZER__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [App Start / index.tsx]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ initializeAll()         │ → Main entry point
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Module-Level Imports    │ → Registers callbacks on import
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Singleton getInstance() │ → Instantiates all singleton services
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ runAutoQATest()         │ → Dataflow test after 3s delay
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Initializes all services at app start
 * - Ensures Dataflow Debug callbacks are registered
 * - AUTO-QA test after component mounting
 * - Module-level + Singleton service imports
 */

// ============================================
// MODULE-LEVEL IMPORTS (Register callbacks on import)
// ============================================

// Property Services (Module-Level Callbacks)
import '../services/AnimationPropertyService';
import '../services/BorderPropertyService';
import '../services/ColorPropertyService';
import '../services/HoverPropertyService';
import '../services/SpacingPropertyService';
import '../services/NodePropertyTemplateService';

// Registry Services (Module-Level Callbacks) - ADDED 2025-12-02 (Task 0.9.5)
import '../services/NodeRegistry'; // NodeRegistry.ts - module-level callback
import '../services/WidgetRegistry'; // WidgetRegistry.ts - module-level callback

// React Hooks (Module-Level Callbacks) - ADDED 2025-12-02 (Task 0.9.6)
import '../ui/hooks/useTaskListStyles'; // useTaskListStyles.ts - module-level callback
import '../ui/hooks/useDynamicSpacer'; // useDynamicSpacer.ts - module-level callback
import '../ui/layers-panel/hooks/useLayersPanelEvents'; // useLayersPanelEvents.ts
import '../ui/layers-panel/hooks/useLayersPanelHandlers'; // useLayersPanelHandlers.ts
import '../ui/layers-panel/hooks/useLayersPanelSelection'; // useLayersPanelSelection.ts
import '../ui/logic-graph/hooks/useLogicGraphState'; // useLogicGraphState.ts
import '../ui/logic-graph/hooks/useLogicGraphHandlers'; // useLogicGraphHandlers.ts
import '../ui/logic-graph/hooks/useLogicGraphEvents'; // useLogicGraphEvents.ts

// Dev Tools (Module-Level Callbacks) - ADDED 2025-12-02 (Task 0.9.7)
import '../dev/TestLogger'; // TestLogger.ts
import '../dev/ViteHMRIntegration'; // ViteHMRIntegration.ts

// Utils (Module-Level Callbacks)
import '../utils/graphValidation';
import '../utils/viewportUtils';
import '../utils/groupBoundsCalculator';
import '../utils/UtilityDebugTriggers'; // styleManager, googleFonts, RuntimeContext, DerivedStatCalculator, Renderer_fix - ADDED Phase 0.9.9

// UI Components (Module-Level Callbacks) - ADDED 2025-12-02
// These components register callbacks at module-level, not in useEffect
import '../ui/LayersPanel';
import '../ui/UIEditorPanel';
import '../ui/LibraryPanel';
import '../ui/WindowEditorPanel';
import '../ui/LogicGraphPanel'; // ADDED: logic-graph-panel
import '../ui/Toolbar'; // ADDED: toolbar
import '../ui/modals/ExtendedPropertiesModal';
import '../ui/admin/AdminWidgetsPanel';
import '../ui/debug/SystemDebugPanel';
import '../ui/admin/SystemTestPanel'; // ADDED: system-test-panel
import '../ui/widgets/LabelWidget';

// Logic Graph UI Components (Module-Level Callbacks) - ADDED 2025-12-02
import '../ui/logic-graph/LogicGraphCanvas'; // ADDED: lg-canvas
import '../ui/logic-graph/LogicGraphGroups'; // ADDED: lg-groups
import '../ui/logic-graph/components/LogicGraphDialogs'; // ADDED: lg-dialogs

// Library Module (Module-Level Callback) - ADDED 2025-12-02
import '../library/TemplateManager';
import '../library/LibraryDebugTriggers'; // Registers callbacks for core library systems/components

// Business Logic Services (Module-Level Callbacks) - ADDED 2025-12-05
import './ChatService'; // ChatService.ts - logic-chat

// Context Providers (Module-Level Callbacks) - ADDED 2025-12-05
import '../context/WalletContext'; // WalletContext.tsx - state-wallet

// Database Context (Module-Level Callback) - ADDED 2025-12-06 (Phase 1.5.9)
import { databaseContextManager } from './DatabaseContextManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// NOTE: Server Services (user-service, server-api) are NOT imported here
// because they use Node.js APIs (process.cwd) that don't work in browser.
// These services should register their callbacks on the server-side.
// See: https://vite.dev/guide/troubleshooting.html#module-externalized-for-browser-compatibility

// ============================================
// SINGLETON SERVICES (Need getInstance() call)
// ============================================

import { LogicGraphConnectionValidator } from '../services/logicgraph/LogicGraphConnectionValidator';
import { LogicGraphConnectionDragService } from '../services/logicgraph/LogicGraphConnectionDragService'; // ADDED 2025-12-10: Minimal service for connection drag (replaces LogicGraphDragService)
import { LogicGraphPersistenceService } from '../services/logicgraph/LogicGraphPersistenceService'; // ADDED: lg-persistence
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService'; // ADDED: lg-canvas-session
import { ServiceLifecycleManager } from '../services/logicgraph/ServiceLifecycleManager'; // ADDED: service-lifecycle-manager
import { CollisionDetectionService } from '../services/logicgraph/CollisionDetectionService';
import { LayersPanelStateService } from '../services/ui/LayersPanelStateService';
import { LayersPanelActionsService } from '../services/ui/LayersPanelActionsService';
import { LayersPanelComputationService } from '../services/ui/LayersPanelComputationService';
import { GroupContextMenuService } from '../services/ui/GroupContextMenuService';
import { LogicGraphDebugService } from '../services/debug/LogicGraphDebugService';
import { LocalStorageCleanupService } from '../services/debug/LocalStorageCleanupService';
import { EquipmentManager } from '../equipment/EquipmentManager';
import { AssetManagerService } from './AssetManagerService';

// Core Services (Singletons) - ADDED 2025-12-02 (Task 0.9.5)
import { WindowDefinitionService } from '../services/WindowDefinitionService';

// Launcher Auth Service (Phase 1.5.11) - ADDED 2025-12-06
import { LauncherAuthService } from '../services/LauncherAuthService';

// Drop System Services (Phase 2.0) - ADDED 2025-12-06
import { DropManager } from '../drop/DropManager';

// ECS Services (Singletons) - ADDED 2025-12-02
import { RelationManager } from '../ecs/RelationManager';
import { TemplateManager } from '../ecs/TemplateManager';
import { EntityManager } from '../ecs/EntityManager';
import { StatManager } from '../ecs/StatManager';
import { EventBus } from '../ecs/EventBus';

// ECS Core (Module-Level Callbacks) - ADDED 2025-12-02 (Task 0.9.1)
// These modules register callbacks at module-level (outside classes)
import '../ecs/World'; // World.ts - lastWorldInstance callback
import '../ecs/ComponentManager'; // ComponentManager.ts - lastComponentManagerInstance callback
import '../ecs/SystemManager'; // SystemManager.ts - lastSystemManagerInstance callback
import '../ecs/GameLoop'; // GameLoop.ts - lastGameLoopInstance callback

// ECS Persistence Services (Module-Level Callbacks) - ADDED 2025-12-05
import '../ecs/services/StatPersistenceService'; // StatPersistenceService.ts - ecs-stat-persistence

// ECS Cache & Logic (Module-Level Callbacks) - ADDED 2025-12-05
import '../ecs/cache/StatCache'; // StatCache.ts - ecs-stat-cache
import '../ecs/logic/StatCalculator'; // StatCalculator.ts - ecs-stat-calculator

// Local Adapters (Module-Level Callbacks) - ADDED 2025-12-05
import './adapters/local/LocalFeatureAdapter'; // LocalFeatureAdapter.ts - local-feature-adapter
import './adapters/local/LocalTicketAdapter'; // LocalTicketAdapter.ts - local-ticket-adapter

// Graph Engine (Module-Level Callbacks) - ADDED 2025-12-02 (Task 0.9.2)
import '../graph/Graph'; // Graph.ts - lastGraphInstance callback
import '../graph/GraphInterpreter'; // GraphInterpreter.ts - lastInterpreterInstance callback
import '../graph/ExecutionContext'; // ExecutionContext.ts - lastContextInstance callback
import '../graph/GraphValidator'; // GraphValidator.ts - stateless, trigger only
import '../graph/Connection'; // Connection.ts - allConnections tracking
import '../graph/NodeBase'; // NodeBase.ts - allNodeInstances tracking
import '../graph/nodeFactory'; // nodeFactory.ts - node registry (includes Drop Nodes)
import '../graph/types'; // types.ts - type definitions only, no callbacks

// Drop Nodes bereits via nodeFactory.ts importiert - KEINE doppelte Registrierung!
// import '../graph/nodes/drop/CreateDropTableNode'; // ENTFERNT - verhindert Duplizierung
// import '../graph/nodes/drop/RollDropNode'; // ENTFERNT - verhindert Duplizierung
// import '../graph/nodes/drop/SendRewardToLauncherNode'; // ENTFERNT - verhindert Duplizierung

export class ServiceInitializer {
  private static initialized = false;
  private static autoTriggerScheduled = false;

  /**
   * Initialisiert alle Services für Dataflow Debug Callbacks
   * Muss in index.tsx VOR dem App-Render aufgerufen werden!
   */
  public static initializeAll(): void {
    if (this.initialized) {
      console.log('[ServiceInitializer] Already initialized, skipping...');
      return;
    }

    if (DEBUG()) console.log('[ServiceInitializer] 🚀 Initializing all services for Dataflow Debug...');

    try {
      // Logic Graph Services (Singletons)
      LogicGraphConnectionValidator.getInstance();
      LogicGraphConnectionDragService.getInstance(); // ADDED 2025-12-10: Minimal service for connection drag
      LogicGraphPersistenceService.getInstance(); // ADDED: lg-persistence
      CanvasSessionService.getInstance(); // ADDED: lg-canvas-session
      ServiceLifecycleManager.getInstance(); // ADDED: service-lifecycle-manager
      DropManager.getInstance(); // Ensure DropManager registers Dataflow callbacks before triggers
      CollisionDetectionService.getInstance();

      // UI Services (Singletons)
      LayersPanelStateService.getInstance();
      LayersPanelActionsService.getInstance();
      LayersPanelComputationService.getInstance();
      GroupContextMenuService.getInstance();

      // Debug Services (Singletons)
      LogicGraphDebugService.getInstance();
      LocalStorageCleanupService.getInstance();

      // Data Services (Singletons)
      EquipmentManager.getInstance();
      AssetManagerService.getInstance(); // asset-manager
      // Database context (multi-DB adapter selection) - registers Dataflow trigger
      databaseContextManager.getActiveConfig();

      // Core Services (Singletons) - ADDED 2025-12-02 (Task 0.9.5)
      WindowDefinitionService.getInstance(); // window-definition

      // Launcher Auth Service (Phase 1.5.11) - ADDED 2025-12-06
      LauncherAuthService.getInstance(); // launcher-auth-service

      // ECS Services (Singletons) - ADDED 2025-12-02
      RelationManager.getInstance();
      TemplateManager.getInstance();
      EntityManager.getInstance();
      StatManager.getInstance();
      EventBus.getInstance();

      // ECS Core (Module-Level Callbacks) already registered via import above
      // World, ComponentManager, SystemManager, GameLoop - no getInstance() needed

      this.initialized = true;
      if (DEBUG()) console.log('[ServiceInitializer] ✅ All services initialized!');

      // Einmaliger Auto-Trigger nach App-Start (3s) für Logging/Validation
      if (!this.autoTriggerScheduled) {
        this.autoTriggerScheduled = true;
        setTimeout(() => {
          try {
            DataflowServiceRegistry.triggerService('database-context-manager');
            DataflowServiceRegistry.triggerService('asset-manager');
            if (DEBUG()) console.log('[ServiceInitializer] 🎯 Auto-Trigger executed (database-context-manager, asset-manager)');
          } catch (err) {
            console.error('[ServiceInitializer] ❌ Auto-Trigger failed:', err);
          }
        }, 3000);
      }
    } catch (e) {
      console.error('[ServiceInitializer] ❌ Error during initialization:', e);
    }
  }

  /**
   * AUTO-QA: Führt automatisch Dataflow Tests aus und loggt Ergebnisse
   */
  private static async runAutoQATest(): Promise<void> {
    try {
      // Import dynamically to avoid circular dependency
      const { DataflowServiceRegistry } = await import('../ui/admin/dataflow-debugging/DataflowServiceRegistry');

      console.log('[AUTO-QA] 🧪 Running Dataflow Tests...');
      const results = await DataflowServiceRegistry.triggerAllWithResults();

      const passed = results.filter(r => r.hasCallback);
      const failed = results.filter(r => !r.hasCallback);

      console.log(`[AUTO-QA] 📊 RESULTS: ${passed.length}/${results.length} PASSED (${failed.length} MISSING)`);

      if (failed.length > 0) {
        console.warn('[AUTO-QA] ❌ MISSING CALLBACKS:');
        failed.forEach(r => {
          console.warn(`  - ${r.serviceName} (${r.serviceId})`);
        });
      } else {
        console.log('[AUTO-QA] ✅ ALL SERVICES HAVE CALLBACKS!');
      }
    } catch (e) {
      console.error('[AUTO-QA] ❌ Test failed:', e);
    }
  }

  /**
   * Gibt zurück ob die Services bereits initialisiert wurden
   */
  public static isInitialized(): boolean {
    return this.initialized;
  }
}