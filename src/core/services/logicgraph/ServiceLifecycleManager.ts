/**
 * ServiceLifecycleManager
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_LIFECYCLE__?: boolean;
    __TRIGGER_LG_LIFECYCLE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_LIFECYCLE__ ?? false;
const TRIGGER = () => window.__TRIGGER_LG_LIFECYCLE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [LogicGraphPanel Mount]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 1: Singletons     │ → LayerLibrary, CanvasSession, GroupService
 *   └──────────┬──────────────┘        → NodeCreation, Persistence
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 2: Async Init     │ → AWAIT LayerLibrary.initialize()
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 3: Dependencies   │ → Register Graph, EventBus
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 4: Canvas Restore │ → Hierarchical (Root → Child Groups)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 5: UI State       │ → Collapsed Groups, ViewBox
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Phase 6: Events         │ → EventBus subscriptions
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Phase-based initialization (1-6)
 * - State machine: idle → loading → ready → error
 * - Eliminates race conditions
 *
 * DATAFLOW DEBUG: lg-lifecycle-manager
 */

import { Graph } from '../../graph/Graph';
import { EventBus } from '../../ecs/EventBus';
import { LayerLibraryService } from './LayerLibraryService';
import { CanvasSessionService } from './CanvasSessionService';
import { LogicGraphGroupService } from './LogicGraphGroupService';
import { NodeCreationService } from './NodeCreationService';
import { LogicGraphPersistenceService } from './LogicGraphPersistenceService';
import { getNodeBounds } from '../../utils/nodeGeometry';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { LayerItem } from './types/LayerLibrary.types';

/**
 * Initialization State
 */
type InitializationState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Service Collection
 */
interface Services {
  layerLibrary: LayerLibraryService;
  canvasSession: CanvasSessionService;
  groupService: LogicGraphGroupService;
  nodeCreation: NodeCreationService;
  persistence: LogicGraphPersistenceService;
}

/**
 * ServiceLifecycleManager
 * Orchestriert die sequenzielle Initialisierung aller Logic Graph Services
 */
export class ServiceLifecycleManager {
  private static instance: ServiceLifecycleManager;
  private initializationState: InitializationState = 'idle';
  private services: Services | null = null;

  private constructor() {
    // Dataflow Debug: Trigger Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('lg-lifecycle-manager', () => {
      if (DEBUG()) console.log('[ServiceLifecycleManager] 🎯 TRIGGERED - State:', {
        timestamp: new Date().toISOString(),
        initializationState: this.initializationState,
        hasServices: !!this.services,
        serviceStatus: this.services ? {
          layerLibrary: !!this.services.layerLibrary,
          canvasSession: !!this.services.canvasSession,
          groupService: !!this.services.groupService,
          nodeCreation: !!this.services.nodeCreation,
          persistence: !!this.services.persistence
        } : null
      });
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): ServiceLifecycleManager {
    if (!ServiceLifecycleManager.instance) {
      ServiceLifecycleManager.instance = new ServiceLifecycleManager();
    }
    return ServiceLifecycleManager.instance;
  }

  // ==================== INITIALIZATION ====================

  /**
   * Initialisiert alle Services für ein Projekt (Phase 1-6)
   * 
   * @param projectId - Project ID
   * @param graph - Graph Instance
   * @param eventBus - EventBus Instance
   */
  public async initializeForProject(
    projectId: string,
    graph: Graph,
    eventBus: EventBus
  ): Promise<void> {
    // Guard: Prevent double initialization
    if (this.initializationState === 'loading') {
      throw new Error('[ServiceLifecycleManager] Initialization already in progress');
    }

    if (this.initializationState === 'ready') {
      return;
    }

    this.initializationState = 'loading';

    try {
      // ==================== PHASE 1: Service-Singleton-Instanzierung ====================
      this.services = this.instantiateServices();

      // ==================== PHASE 2: Async Daten-Initialisierung ====================
      await this.services.layerLibrary.initialize(projectId);

      // ==================== PHASE 3: Service-Abhängigkeiten Registrieren ====================
      this.registerDependencies(graph, eventBus, projectId);

      // ==================== PHASE 4: Canvas-Wiederherstellung ====================
      await this.restoreCanvas();

      // ==================== FIX 57: Bounds-Korrektur für expanded Groups NACH Laden ====================
      // Problem: Groups wurden mit alter BOTTOM_PADDING = 30 gespeichert, neu ist = 80 (50px Differenz)
      // Lösung: Alle expanded Groups neu berechnen NACHDEM alle Nodes geladen sind
      this.services.canvasSession.correctAllExpandedGroupBounds();

      // ==================== PHASE 5: UI-State-Wiederherstellung ====================
      this.restoreUIState(graph);

      // ==================== PHASE 6: Event-Subscriptions ====================

      // Mark as ready
      this.initializationState = 'ready';

      // ==================== AUTO-TEST (Debug) ====================
      // DEAKTIVIERT - HMR verursacht Graph-Instanz-Missmatch
      // Manuell testen: window.GameForge.testCollapsedGroupDuplicate()
      // Manuell testen: window.GameForge.testExpandBounds()
    } catch (error) {
      this.initializationState = 'error';
      throw error;
    }
  }

  // ==================== PHASE 1: INSTANTIATION ====================

  /**
   * Phase 1: Instanziert alle Services (Singleton Pattern)
   */
  private instantiateServices(): Services {
    return {
      layerLibrary: LayerLibraryService.getInstance(),
      canvasSession: CanvasSessionService.getInstance(),
      groupService: LogicGraphGroupService.getInstance(),
      nodeCreation: NodeCreationService.getInstance(),
      persistence: LogicGraphPersistenceService.getInstance(),
    };
  }

  // ==================== PHASE 3: DEPENDENCIES ====================

  /**
   * Phase 3: Registriert Dependencies zwischen Services
   */
  private registerDependencies(
    graph: Graph,
    eventBus: EventBus,
    projectId: string
  ): void {
    if (!this.services) {
      throw new Error('[ServiceLifecycleManager] Services not instantiated');
    }

    // CanvasSessionService benötigt Graph + GroupService
    this.services.canvasSession.initialize(graph, this.services.groupService);

    // GroupService benötigt ProjectId
    this.services.groupService.setProjectId(projectId);

    // NodeCreationService benötigt Graph
    this.services.nodeCreation.initialize(graph);

    // PersistenceService benötigt Graph + EventBus + ProjectId
    this.services.persistence.initialize(graph, eventBus, projectId);

    // CRITICAL FIX (FIX 48): Register getNodeBounds on window.GameForge (für STRG+G & Collapse)
    if (typeof window !== 'undefined') {
      if (!window.GameForge) window.GameForge = {};
      window.GameForge.getNodeBounds = getNodeBounds;
      window.GameForge.groupService = this.services.groupService;
      window.GameForge.graph = graph;
      window.GameForge.eventBus = eventBus;

      // BUG-002 TEST: AssetRegistry Test-Funktionen für manuelle Validierung
      // Usage: window.GameForge.testAssetSync() in Browser-Console
      window.GameForge.testAssetSync = async () => {
        const { AssetRegistryService } = await import('../AssetRegistryService');
        const registry = AssetRegistryService.getInstance();
        if (DEBUG()) console.log('[TEST] AssetRegistry Sync starten...');
        const result = await registry.syncToDatabase();
        if (DEBUG()) console.log('[TEST] Sync Ergebnis:', result);
        if (DEBUG()) console.log('[TEST] Registrierte Assets:', registry.getAllAssets());
        return result;
      };

      // Usage: window.GameForge.addTestAsset() in Browser-Console
      window.GameForge.addTestAsset = async () => {
        const { AssetRegistryService } = await import('../AssetRegistryService');
        const registry = AssetRegistryService.getInstance();
        const testId = `test-asset-${Date.now()}`;

        if (DEBUG()) console.log('[TEST] Füge Test-Asset hinzu:', testId);
        registry.registerAsset(testId, {
          id: testId,
          name: 'Test Widget für BUG-002',
          type: 'widget',
          version: '1.0.0',
          source: 'manual-test'
        });

        if (DEBUG()) console.log('[TEST] Asset registriert. Starte Sync...');
        const result = await registry.syncToDatabase();
        if (DEBUG()) console.log('[TEST] Sync abgeschlossen:', result);
        return { testId, syncResult: result };
      };

      // DEBUG (2025-11-28): Auto-Test für CTRL+D Collapsed Group Duplication
      // Usage: window.GameForge.testCollapsedGroupDuplicate() in Console
      window.GameForge.testCollapsedGroupDuplicate = () => {
        const gs = window.GameForge?.groupService;
        const gr = window.GameForge?.graph;
        const eb = window.GameForge?.eventBus;
        if (!gs || !gr) {
          console.error('[AUTO-QA] groupService or graph not available!');
          return;
        }

        if (DEBUG()) console.log('[AUTO-QA] === testCollapsedGroupDuplicate START ===');

        // 1. Find an EXISTING group OR create one using existing nodes
        let allGroups = gs.getAllGroups();
        if (DEBUG()) console.log('[AUTO-QA] Found existing groups:', allGroups.length);

        let testGroup: any;

        if (allGroups.length === 0) {
          // No groups - try to create one from existing nodes
          if (DEBUG()) console.log('[AUTO-QA] No groups found - creating one from existing nodes...');
          const existingNodes = Array.from(gr.nodes.values());
          if (DEBUG()) console.log('[AUTO-QA] Found existing nodes:', existingNodes.length);

          if (existingNodes.length === 0) {
            console.error('[AUTO-QA] ❌ No nodes found! Add some nodes to the canvas first.');
            return;
          }

          // Use first 2 nodes (or 1 if only 1 exists)
          const nodesToGroup = existingNodes.slice(0, Math.min(2, existingNodes.length));
          const nodeIds = nodesToGroup.map((n: any) => n.id);

          // Calculate bounding box
          const minX = Math.min(...nodesToGroup.map((n: any) => n.x || 0)) - 20;
          const minY = Math.min(...nodesToGroup.map((n: any) => n.y || 0)) - 40;
          const maxX = Math.max(...nodesToGroup.map((n: any) => (n.x || 0) + (n.width || 180)));
          const maxY = Math.max(...nodesToGroup.map((n: any) => (n.y || 0) + (n.height || 100)));

          testGroup = gs.createGroup({
            name: 'AUTO-TEST-Group',
            x: minX,
            y: minY,
            width: maxX - minX + 40,
            height: maxY - minY + 60,
            nodeIds: nodeIds
          });

          if (DEBUG()) console.log('[AUTO-QA] ✅ Created test group:', testGroup.id, 'with', nodeIds.length, 'nodes');
          if (DEBUG()) console.log('[AUTO-QA] Group bounds:', { x: testGroup.x, y: testGroup.y, w: testGroup.width, h: testGroup.height });
        } else {
          // Use existing group
          testGroup = allGroups.find((g: any) => g.nodeIds && g.nodeIds.length > 0) || allGroups[0];
          if (DEBUG()) console.log('[AUTO-QA] Using existing group:', testGroup.name, 'ID:', testGroup.id);
        }

        if (DEBUG()) console.log('[AUTO-QA] Test group nodeIds:', testGroup.nodeIds);
        if (DEBUG()) console.log('[AUTO-QA] Group isCollapsed BEFORE:', testGroup.isCollapsed);
        if (DEBUG()) console.log('[AUTO-QA] Group bounds BEFORE:', { x: testGroup.x, y: testGroup.y, w: testGroup.width, h: testGroup.height });

        // 2. If not collapsed, collapse it first
        if (!testGroup.isCollapsed) {
          if (DEBUG()) console.log('[AUTO-QA] Collapsing group in 1 second...');
          setTimeout(() => {
            if (DEBUG()) console.log('[AUTO-QA] Collapsing NOW...');
            gs.toggleCollapse(testGroup.id);

            const collapsedGroup = gs.getGroup(testGroup.id);
            if (DEBUG()) console.log('[AUTO-QA] Group bounds AFTER collapse:', {
              x: collapsedGroup?.x,
              y: collapsedGroup?.y,
              w: collapsedGroup?.width,
              h: collapsedGroup?.height,
              originalWidth: collapsedGroup?.originalWidth,
              originalHeight: collapsedGroup?.originalHeight,
              nodeOffsets: collapsedGroup?.nodeOffsets
            });

            // 3. Duplicate after 3 more seconds
            if (DEBUG()) console.log('[AUTO-QA] Will duplicate in 3 seconds...');
            setTimeout(() => {
              doDuplication(testGroup.id);
            }, 3000);
          }, 1000);
        } else {
          // Already collapsed - duplicate directly after 1 second
          if (DEBUG()) console.log('[AUTO-QA] Group already collapsed, duplicating in 1 second...');
          setTimeout(() => {
            doDuplication(testGroup.id);
          }, 1000);
        }

        function doDuplication(groupId: string) {
          if (DEBUG()) console.log('[AUTO-QA] === DUPLICATION STARTING ===');
          const sourceGroup = gs.getGroup(groupId);
          if (DEBUG()) console.log('[AUTO-QA] Source group state:', {
            id: sourceGroup?.id,
            name: sourceGroup?.name,
            isCollapsed: sourceGroup?.isCollapsed,
            x: sourceGroup?.x,
            y: sourceGroup?.y,
            w: sourceGroup?.width,
            h: sourceGroup?.height,
            originalWidth: sourceGroup?.originalWidth,
            originalHeight: sourceGroup?.originalHeight
          });

          const result = gs.duplicateGroupWithNodes(gr, groupId, 50, ' Copy');

          if (result) {
            if (DEBUG()) console.log('[AUTO-QA] ✅ Duplication SUCCESS!');
            if (DEBUG()) console.log('[AUTO-QA] New group:', result.newGroup.id, result.newGroup.name);
            if (DEBUG()) console.log('[AUTO-QA] New group bounds:', {
              x: result.newGroup.x,
              y: result.newGroup.y,
              w: result.newGroup.width,
              h: result.newGroup.height,
              isCollapsed: result.newGroup.isCollapsed
            });

            // Check node positions
            if (DEBUG()) console.log('[AUTO-QA] === NODE POSITION VALIDATION ===');
            let allNodesInside = true;
            result.nodeIdMap.forEach((newId: string, oldId: string) => {
              const newNode = gr.nodes.get(newId);
              if (newNode) {
                const frameLeft = result.newGroup.x;
                const frameRight = result.newGroup.x + result.newGroup.width;
                const frameTop = result.newGroup.y;
                const frameBottom = result.newGroup.y + result.newGroup.height;

                const isInsideX = newNode.x >= frameLeft && newNode.x <= frameRight;
                const isInsideY = newNode.y >= frameTop && newNode.y <= frameBottom;
                const isInside = isInsideX && isInsideY;

                if (!isInside) allNodesInside = false;

                if (DEBUG()) console.log(`[AUTO-QA] Node ${newId.substring(0, 12)}:`, {
                  nodePos: { x: newNode.x, y: newNode.y },
                  frameX: `${frameLeft} - ${frameRight}`,
                  frameY: `${frameTop} - ${frameBottom}`,
                  hidden: newNode.hidden,
                  result: isInside ? '✅ INSIDE' : '❌ OUTSIDE'
                });
              }
            });

            if (DEBUG()) console.log('[AUTO-QA] === FINAL RESULT ===');
            if (DEBUG()) console.log('[AUTO-QA]', allNodesInside ? '✅ ALL NODES INSIDE FRAME' : '❌ SOME NODES OUTSIDE FRAME - BUG!');

            // Trigger UI refresh
            eb?.publish('logicgraph:groups-updated', { groups: gs.getAllGroups() });
            eb?.publish('logicgraph:nodes-updated', { nodeCount: gr.nodes.size });
          } else {
            console.error('[AUTO-QA] ❌ Duplication FAILED!');
          }

          if (DEBUG()) console.log('[AUTO-QA] === testCollapsedGroupDuplicate END ===');
        }
      };

      // TEST für FIX 49: Expand Bounds nach Reload
      window.GameForge.testExpandBounds = () => {
        const gs = window.GameForge?.groupService;
        const gr = window.GameForge?.graph;
        const getNodeBounds = window.GameForge?.getNodeBounds;

        if (!gs || !gr || !getNodeBounds) {
          console.error('[TEST] Services not available!');
          return;
        }

        if (DEBUG()) console.log('[TEST] === testExpandBounds START ===');

        // Finde erste expanded Gruppe
        const allGroups = gs.getAllGroups();
        const expandedGroup = allGroups.find((g: any) => !g.collapsed && g.nodeIds?.length > 0);

        if (!expandedGroup) {
          console.error('[TEST] Keine expanded Gruppe mit Nodes gefunden!');
          return;
        }

        if (DEBUG()) console.log('[TEST] Gruppe gefunden:', expandedGroup.name);
        if (DEBUG()) console.log('[TEST] Aktuelle Bounds:', {
          x: expandedGroup.x,
          y: expandedGroup.y,
          width: expandedGroup.width,
          height: expandedGroup.height
        });

        // Berechne erwartete Bounds aus Nodes
        const nodeIds = expandedGroup.nodeIds || [];
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        nodeIds.forEach((nodeId: string) => {
          const node = gr.nodes.get(nodeId);
          if (node) {
            const bounds = getNodeBounds(node);
            if (DEBUG()) console.log('[TEST] Node:', nodeId.substring(0, 8), 'Pos:', bounds.x, bounds.y, 'Size:', bounds.width, 'x', bounds.height);
            minX = Math.min(minX, bounds.x);
            minY = Math.min(minY, bounds.y);
            maxX = Math.max(maxX, bounds.x + bounds.width);
            maxY = Math.max(maxY, bounds.y + bounds.height);
          }
        });

        const padding = 30;
        const bottomPadding = 80; // FIX 57: MUSS mit GroupBoundsService übereinstimmen!
        const expectedBounds = {
          x: minX - padding,
          y: minY - 10,
          width: (maxX - minX) + (padding * 2),
          height: (maxY - minY) + 10 + bottomPadding  // 10 top + 80 bottom
        };

        if (DEBUG()) console.log('[TEST] Erwartete Bounds (berechnet):', expectedBounds);
        if (DEBUG()) console.log('[TEST] DIFF Height:', expandedGroup.height, 'vs', expectedBounds.height, '=', expandedGroup.height - expectedBounds.height);

        if (Math.abs(expandedGroup.height - expectedBounds.height) > 5) {
          console.error('[TEST] ❌ HEIGHT MISMATCH! Gruppe hat falsche Höhe!');
        } else {
          if (DEBUG()) console.log('[TEST] ✅ Height korrekt!');
        }

        if (DEBUG()) console.log('[TEST] === testExpandBounds END ===');
      };

      // AUTO-TEST DEAKTIVIERT: Manuell testen mit window.GameForge.testExpandBounds()
      // setTimeout(() => {
      //   console.log('[AUTO-TEST] Running testExpandBounds in 3 seconds...');
      //   if (window.GameForge?.testExpandBounds) {
      //     window.GameForge.testExpandBounds();
      //   }
      // }, 3000);

      // AUTO-START wird jetzt am Ende von initializeForProject() gestartet
      // (nach restoreCanvas, damit Nodes verfügbar sind)
    }
  }

  // ==================== PHASE 4: CANVAS RESTORE ====================

  /**
   * Phase 4: Stellt Canvas-State wieder her (Hierarchisch)
   */
  private async restoreCanvas(): Promise<void> {
    if (!this.services) {
      throw new Error('[ServiceLifecycleManager] Services not instantiated');
    }

    const { layerLibrary, canvasSession } = this.services;

    // BUGFIX BUG-DROP-002: CRITICAL FIX - Clear mappings FIRST, then clear graph
    // This prevents stale mappings from causing duplicate node loads
    if (DEBUG()) console.log('[ServiceLifecycleManager] Clearing mappings BEFORE clearing Graph...');
    canvasSession.clearMappings();

    // BUGFIX #1: CLEAR Graph before restoration to prevent duplicate nodes
    // The AssetManagerService may have populated the graph with stale data from localStorage.
    // We must clear it BEFORE LayerLibrary loads, or we'll have duplicates.
    if (canvasSession && (canvasSession as any).graph) {
      const graph = (canvasSession as any).graph;
      if (DEBUG()) console.log('[ServiceLifecycleManager] Clearing Graph before restore...', {
        currentNodes: graph.nodes.size,
        currentConnections: graph.connections.size
      });
      graph.nodes.clear();
      graph.connections.clear();
      
      if (DEBUG()) console.log('[ServiceLifecycleManager] Graph cleared. Nodes:', graph.nodes.size, 'Connections:', graph.connections.size);
    }

    // 4.1: Hierarchische Gruppen-Ladung (root → child)
    // BUGFIX: Only load groups that are marked as "loaded" in LayerLibrary
    // This respects the user's previous unload actions during F5 reload
    const rootGroups = this.getRootGroups(layerLibrary);

    for (const group of rootGroups) {
      // BUGFIX: Check if group was marked as loaded before F5 reload
      const isGroupLoaded = canvasSession.isLoaded(group.id);
      if (!isGroupLoaded) {
        if (DEBUG()) console.log('[ServiceLifecycleManager] Skipping unloaded root group:', group.name);
        continue;
      }
      await this.loadGroupHierarchy(group.id, canvasSession, layerLibrary);
    }

    // 4.2: Standalone Nodes (mit Validierung - nur gültige nodeTypes!)
    const validStandaloneNodes = this.getValidStandaloneNodes(layerLibrary);

    for (const node of validStandaloneNodes) {
      // BUGFIX: Check if node was marked as loaded before F5 reload
      const isNodeLoaded = canvasSession.isLoaded(node.id);
      if (!isNodeLoaded) {
        if (DEBUG()) console.log('[ServiceLifecycleManager] Skipping unloaded standalone node:', node.name);
        continue;
      }

      // CRITICAL FIX: Skip if ALREADY on canvas (has canvas mapping)
      // NOT "if marked as loaded" - that's redundant with check above!
      if (canvasSession.getCanvasIdForLayerItem(node.id) !== null) {
        continue; // Already loaded by group or previous iteration
      }

      canvasSession.loadItem(node.id);
    }

    // 4.3 BUGFIX BUG-002: Restore global connections from LayerLibrary
    await this.restoreConnections(canvasSession, layerLibrary);

  }

  /**
   * BUGFIX BUG-002: Stellt globale Connections wieder her nach F5 Reload
   */
  private async restoreConnections(
    canvasSession: CanvasSessionService,
    layerLibrary: LayerLibraryService
  ): Promise<void> {
    const savedConnections = layerLibrary.getConnections();

    if (!savedConnections || savedConnections.length === 0) {
      if (DEBUG()) console.log('[ServiceLifecycleManager] No saved connections to restore');
      return;
    }

    if (DEBUG()) console.log('[ServiceLifecycleManager] 🔗 Restoring connections:', savedConnections.length);

    const graph = (canvasSession as any).graph as Graph;
    if (!graph) {
      console.error('[ServiceLifecycleManager] Graph not available for connection restoration');
      return;
    }

    // Import Connection class
    const { Connection } = await import('../../graph/Connection');

    let restoredCount = 0;
    for (const conn of savedConnections) {
      // Map Layer IDs to current Canvas IDs
      let fromCanvasId = conn.fromNodeId;
      let toCanvasId = conn.toNodeId;

      // If we have Layer IDs, try to map them to current Canvas IDs
      if (conn.fromLayerItemId) {
        const mappedId = canvasSession.getCanvasIdForLayerItem(conn.fromLayerItemId);
        if (mappedId) fromCanvasId = mappedId;
      }
      if (conn.toLayerItemId) {
        const mappedId = canvasSession.getCanvasIdForLayerItem(conn.toLayerItemId);
        if (mappedId) toCanvasId = mappedId;
      }

      // Check if nodes exist
      const fromExists = graph.nodes.has(fromCanvasId);
      const toExists = graph.nodes.has(toCanvasId);

      if (fromExists && toExists) {
        // Check if connection already exists
        let connectionExists = false;
        graph.connections.forEach((existingConn: any) => {
          if (existingConn.fromNodeId === fromCanvasId &&
            existingConn.toNodeId === toCanvasId &&
            existingConn.fromPortId === conn.fromPortId &&
            existingConn.toPortId === conn.toPortId) {
            connectionExists = true;
          }
        });

        if (!connectionExists) {
          const newConnection = new Connection(
            fromCanvasId,
            conn.fromPortId,
            toCanvasId,
            conn.toPortId
          );
          // Set directly without triggering persistence (avoid infinite loop)
          graph.connections.set(newConnection.id, newConnection);
          restoredCount++;
        }
      } else {
        if (DEBUG()) console.log('[ServiceLifecycleManager] Cannot restore connection - nodes not found:', {
          fromNodeId: conn.fromNodeId,
          toNodeId: conn.toNodeId,
          fromExists,
          toExists
        });
      }
    }

    if (DEBUG()) console.log('[ServiceLifecycleManager] ✅ Restored connections:', {
      attempted: savedConnections.length,
      restored: restoredCount,
      totalConnectionsNow: graph.connections.size
    });

    // Fire event to trigger React re-render
    if (restoredCount > 0) {
      EventBus.getInstance().publish('logicgraph:connections-updated', {
        connectionCount: graph.connections.size
      });
    }
  }

  /**
   * Holt Root-Groups (keine Parent-ID)
   */
  private getRootGroups(layerLibrary: LayerLibraryService): LayerItem[] {
    return layerLibrary.getGroupItems().filter((g) => {
      const parentId = (g.metadata as any)?.groupData?.parentId;
      return !parentId; // Keine Parent-ID = Root Group
    });
  }

  /**
   * Lädt Gruppe und alle Child-Groups rekursiv
   */
  private async loadGroupHierarchy(
    groupId: string,
    canvasSession: CanvasSessionService,
    layerLibrary: LayerLibraryService
  ): Promise<void> {
    // Respect persistent unload state (inverse registry) but don't block default-loaded groups
    if (!canvasSession.isLoaded(groupId)) {
      if (DEBUG()) console.log('[ServiceLifecycleManager] Skipping child group marked unloaded:', groupId);
      return;
    }

    // Skip if already present on canvas (mapping exists)
    const existingCanvasId = canvasSession.getCanvasIdForLayerItem(groupId);
    if (existingCanvasId) {
      return;
    }

    // Gruppe laden (lädt automatisch Member-Nodes)
    const group = canvasSession.loadItem(groupId);
    if (!group) {
      return;
    }

    // Child-Groups rekursiv laden
    const groupItem = layerLibrary.getItem(groupId);
    if (!groupItem) return;

    const childGroupIds = this.getChildGroupIds(groupItem, layerLibrary);

    for (const childId of childGroupIds) {
      await this.loadGroupHierarchy(childId, canvasSession, layerLibrary);
    }
  }

  /**
   * Holt Child-Group-IDs einer Parent-Group
   */
  private getChildGroupIds(
    parentGroupItem: LayerItem,
    layerLibrary: LayerLibraryService
  ): string[] {
    // Finde alle Gruppen die diese Gruppe als Parent haben
    return layerLibrary
      .getGroupItems()
      .filter((g) => {
        const parentId = (g.metadata as any)?.groupData?.parentId;
        return parentId === parentGroupItem.id;
      })
      .map((g) => g.id);
  }

  /**
   * Holt gültige Standalone Nodes (nicht in Gruppe + gültiger nodeType)
   */
  private getValidStandaloneNodes(layerLibrary: LayerLibraryService): LayerItem[] {
    const allNodes = layerLibrary.getNodeItems();
    const allGroups = layerLibrary.getGroupItems();

    // Sammle alle Node-IDs die in Gruppen sind
    const nodeIdsInGroups = new Set<string>();
    allGroups.forEach((g) => {
      const nodeIds = (g.metadata as any)?.groupData?.nodeIds || [];
      nodeIds.forEach((id: string) => nodeIdsInGroups.add(id));
    });

    // Filtere Standalone Nodes + validiere nodeType
    return allNodes.filter((n) => {
      // 1. Nicht in Gruppe
      if (nodeIdsInGroups.has(n.id)) return false;

      // 2. Gültiger nodeType (KEIN UUID-Prefix!)
      const nodeType = (n.metadata as any)?.nodeType;
      if (!nodeType) {
        return false;
      }

      // KRITISCH: Filtere korrupte "Migrated" Nodes
      if (nodeType.match(/^[0-9a-f]{8}$/)) {
        return false;
      }

      return true;
    });
  }

  // ==================== PHASE 5: UI STATE RESTORE ====================

  /**
   * Phase 5: Stellt UI-State wieder her (Collapsed Groups, ViewBox)
   */
  private restoreUIState(graph: Graph): void {
    if (!this.services) {
      throw new Error('[ServiceLifecycleManager] Services not instantiated');
    }

    const { groupService } = this.services;

    // Task 5.1: Collapsed Groups → berechne versteckte Node-IDs und informiere UI
    const collapsedNodeIds = new Set<string>();
    const groups = groupService.getAllGroups();
    for (const g of groups) {
      if (g.collapsed && g.nodeIds && g.nodeIds.length) {
        for (const nid of g.nodeIds) collapsedNodeIds.add(nid);
      }
    }

    // Publish Visibility-Event, damit UI (Canvas/Panel) korrekt reagiert
    EventBus.getInstance().publish('logicgraph:group-visibility-changed', {
      collapsedNodeIds: Array.from(collapsedNodeIds)
    });

    // Task 5.2 (optional): ViewBox Restore – erfolgt über Persistence/Zoom-Service, falls vorhanden
    // Aktuell kein dedizierter Zoom/ViewBox-Service gefunden → kein Restore hier
  }

  // ==================== STATE QUERIES ====================

  /**
   * Gibt aktuellen Initialization-State zurück
   */
  public getInitializationState(): InitializationState {
    return this.initializationState;
  }

  /**
   * Prüft ob Services bereit sind
   */
  public isReady(): boolean {
    return this.initializationState === 'ready';
  }

  /**
   * Prüft ob Initialisierung läuft
   */
  public isLoading(): boolean {
    return this.initializationState === 'loading';
  }

  /**
   * Prüft ob Fehler aufgetreten ist
   */
  public hasError(): boolean {
    return this.initializationState === 'error';
  }

  /**
   * Holt Service-Referenzen (nur wenn ready)
   */
  public getServices(): Services | null {
    if (!this.isReady()) {
      return null;
    }
    return this.services;
  }

  /**
   * Reset für Testing UND Editor-Wechsel
   * 
   * CRITICAL: Muss Runtime-State clearen, aber NICHT persistierte Daten löschen!
   * 
   * Ablauf beim Editor-Wechsel:
   * 1. LogicGraphPanel unmount → useEffect cleanup → manager.reset()
   * 2. LogicGraphPanel remount → new Graph() → manager.initializeForProject()
   * 
   * WICHTIG: 
   * - Groups/Nodes in localStorage bleiben (Persistenz!)
   * - Runtime Maps clearen (verhindert Duplikation beim Reload)
   */
  public reset(): void {
    if (DEBUG()) console.log('[ServiceLifecycleManager] reset() - Resetting runtime state (preserving localStorage)');

    // 1. Clear GroupService Runtime Map (NICHT localStorage!)
    if (this.services?.groupService) {
      // Direkter Zugriff auf interne groups Map - clearAll() würde localStorage löschen!
      (this.services.groupService as any).groups?.clear();
      if (DEBUG()) console.log('[ServiceLifecycleManager] Cleared GroupService runtime groups');
    }

    // 2. Clear CanvasSessionService Mappings
    if (this.services?.canvasSession) {
      this.services.canvasSession.clearMappings();
      if (DEBUG()) console.log('[ServiceLifecycleManager] Cleared CanvasSessionService mappings');
    }

    // 3. Reset state
    this.initializationState = 'idle';
    this.services = null;
  }
}

/**
 * Singleton Export
 */
export const serviceLifecycleManager = ServiceLifecycleManager.getInstance();
