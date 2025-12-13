/**
 * CanvasSessionService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_CANVAS_SESSION__?: boolean;
    __TRIGGER_CANVAS_SESSION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_CANVAS_SESSION__ ?? false;
const TRIGGER = () => window.__TRIGGER_CANVAS_SESSION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Service Lifecycle Initialize]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ setGraph(graph)         │ → Binds Graph instance
 *   └──────────┬──────────────┘        → Enables canvas operations
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ loadItemToCanvas(item)  │ → Maps Layer ID → Canvas ID
 *   └──────────┬──────────────┘        → Creates node/group in Graph
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ unloadItemFromCanvas()  │ → Removes from Graph
 *   └──────────┬──────────────┘        → Clears mappings
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getCanvasId(layerId)    │ → Bidirectional lookup
 *   └─────────────────────────┘        → Returns Canvas ID or null
 * 
 * Key Features:
 * - Runtime-only (non-persistent)
 * - Bidirectional Layer ↔ Canvas mapping
 * - Synchronization with LayerLibraryService
 *
 * Microservice für Runtime Canvas Management (Non-Persistent).
 * 
 * DATAFLOW DEBUG: lg-canvas-session
 */

import { Graph } from '../../graph/Graph';
import { Connection } from '../../graph/Connection';
import { NodeBase } from '../../graph/NodeBase';
import { createNode } from '../../graph/nodeFactory';
import { LogicGraphGroupService, Group } from './LogicGraphGroupService';
import { LayerLibraryService } from './LayerLibraryService';
import { GroupBoundsService } from './GroupBoundsService';
import type { LayerItem, NodeMetadata, GroupMetadata } from './types/LayerLibrary.types';
import { isNodeMetadata, isGroupMetadata } from './types/LayerLibrary.types';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * Canvas Item - Mapping Entry
 */
interface CanvasItemMapping {
  layerItemId: string;
  canvasId: string;
  type: 'node' | 'group';
}

/**
 * CanvasSessionService - Singleton Service
 */
export class CanvasSessionService {
  private static instance: CanvasSessionService;

  private graph: Graph | null = null;
  private groupService: LogicGraphGroupService | null = null;
  private layerLibrary: LayerLibraryService;
  private eventBus: EventBus;

  // Bidirectional Mapping: Layer ID ↔ Canvas ID
  private layerToCanvasMap: Map<string, string> = new Map();
  private canvasToLayerMap: Map<string, string> = new Map();
  // Prevent parallel load operations for the same item
  private currentlyLoading: Set<string> = new Set();

  // PERSISTENT UNLOADED STATE REGISTRY (survives F5 reload)
  // INVERSE LOGIC: Tracks which items are UNLOADED (should NOT appear on canvas)
  // DEFAULT: All items are LOADED unless explicitly unloaded
  private unloadedItemsRegistry: Set<string> = new Set();
  private unloadedRegistryInitialized: boolean = false;
  private readonly STORAGE_KEY_UNLOADED_ITEMS = 'canvas-session-unloaded-items';

  private constructor() {
    this.layerLibrary = LayerLibraryService.getInstance();
    this.eventBus = EventBus.getInstance();

    // NOTE: restoreUnloadedItemsRegistry() is called LAZILY in ensureUnloadedRegistryInitialized()
    // INVERSE LOGIC: We store UNLOADED items, default is LOADED

    // Dataflow Debug: Trigger Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('lg-canvas-session', () => {
      if (DEBUG()) console.log('[CanvasSessionService] 🎯 TRIGGERED - State:', {
        timestamp: new Date().toISOString(),
        hasGraph: !!this.graph,
        hasGroupService: !!this.groupService,
        layerToCanvasMappings: this.layerToCanvasMap.size,
        canvasToLayerMappings: this.canvasToLayerMap.size
      });
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): CanvasSessionService {
    if (!CanvasSessionService.instance) {
      CanvasSessionService.instance = new CanvasSessionService();
    }
    return CanvasSessionService.instance;
  }

  // ==================== INITIALIZATION ====================

  /**
   * Initialisiert Service mit Graph und GroupService
   * 
   * @param graph - Graph Instance
   * @param groupService - LogicGraphGroupService Instance
   */
  public initialize(graph: Graph, groupService: LogicGraphGroupService): void {
    this.graph = graph;
    this.groupService = groupService;

    // BUGFIX LG-ARCH-4: Clear stale mappings on initialization
    // This ensures mappings are clean after F5/Hot-Reload
    const hadMappings = this.layerToCanvasMap.size > 0;
    this.clearMappings();

    if (hadMappings) {
    }

  }

  /**
   * PrÃ¼ft ob Service initialisiert ist
   */
  private ensureInitialized(): void {
    if (!this.graph || !this.groupService) {
      throw new Error('CanvasSessionService not initialized. Call initialize(graph, groupService) first.');
    }
  }

  // ==================== CANVAS ITEM MANAGEMENT ====================

  /**
   * LÃ¤dt Layer Item in Canvas
   * 
   * @param layerItemId - Layer Item ID
   * @returns Canvas Node/Group oder null bei Fehler
   */
  public loadItem(layerItemId: string): NodeBase | Group | null {
    this.ensureInitialized();

    // Guard: prevent concurrent loads of the same item
    if (this.currentlyLoading.has(layerItemId)) {
      return null;
    }
    this.currentlyLoading.add(layerItemId);

    // BUGFIX PHASE 4: Check entfernt - handleLoadToCanvas prÃ¼ft bereits Canvas-PrÃ¤senz
    // isLoaded() prÃ¼ft nur Mapping, nicht Canvas â†’ fÃ¼hrt zu false positives

    // Get Layer Item
    const layerItem = this.layerLibrary.getItem(layerItemId);
    if (!layerItem) {
      return null;
    }

    try {
      // If already loaded, reuse existing canvas item
      const existingCanvasId = this.getCanvasIdForLayerItem(layerItemId);
      if (existingCanvasId) {
        const mapping = this.getMappingByLayerId(layerItemId);
        let itemExists = false;

        if (mapping?.type === 'node') {
          const existingNode = this.graph!.nodes.get(existingCanvasId);
          if (existingNode) {
            return existingNode as NodeBase;
          }
        } else if (mapping?.type === 'group') {
          const existingGroup = this.groupService!.getGroup(existingCanvasId);
          if (existingGroup) {
            return existingGroup as Group;
          }
        }

        // BUGFIX: Stale mapping found (Item mapped but not in Runtime)
        // Clear mapping and proceed with fresh load
        console.warn('[CanvasSessionService] Found stale mapping for item. Clearing and reloading.', {
          layerItemId,
          staleCanvasId: existingCanvasId,
          type: mapping?.type
        });
        this.removeMapping(layerItemId, existingCanvasId);
      }

      // Load based on type
      if (layerItem.type === 'node') {
        return this.loadNodeItem(layerItem);
      } else if (layerItem.type === 'group') {
        return this.loadGroupItem(layerItem);
      }

      return null;
    } finally {
      this.currentlyLoading.delete(layerItemId);
    }
  }

  /**
   * LÃ¤dt Node Item in Canvas
   */
  private loadNodeItem(layerItem: LayerItem): NodeBase | null {
    if (!isNodeMetadata(layerItem.metadata)) {
      return null;
    }

    const metadata = layerItem.metadata;

    try {
      // Guard: nodeType muss existieren
      if (!metadata.nodeType) {
        return null;
      }

      // Create Node via nodeFactory (nutze persistierte Position falls vorhanden)
      const startX = (metadata as any).properties?.x || 0;
      const startY = (metadata as any).properties?.y || 0;


      const node = createNode(metadata.nodeType, startX, startY) as (NodeBase | undefined);

      if (!node) {
        return null;
      }


      // Restore properties (nur wenn Node existiert)
      if (metadata.properties) {
        Object.entries(metadata.properties).forEach(([key, value]) => {
          // Skip x and y properties - already set by createNode
          if (key === 'x' || key === 'y') {
            return;
          }

          try {
            (node as any)[key] = value;
          } catch (e) {
          }
        });
      }


      // Add to Graph (WICHTIG: Bypass LayerLibrary creation since item already exists)
      // We need to add directly to avoid duplicate LayerItem creation
      this.graph!.nodes.set(node.id, node);

      // Update Mapping
      this.addMapping(layerItem.id, node.id, 'node');

      // Update Layer Library Status
      this.layerLibrary.markAsLoaded(layerItem.id);

      // CRITICAL FIX: Mark as loaded in persistent registry (survives F5 reload)
      this.markAsLoaded(layerItem.id);

      // EventBus Notification - both for LayersPanel AND Canvas refresh
      this.notifyItemLoaded(layerItem.id, node.id);

      // BUGFIX: Fire nodes-updated event so Canvas re-renders
      this.eventBus.publish('logicgraph:nodes-updated', {
        nodeCount: this.graph!.nodes.size,
        action: 'load',
        nodeId: node.id
      });

      // BUGFIX BUG-002: Restore connections involving this node
      this.restoreConnectionsForNode(node.id, layerItem.id);

      return node;
    } catch (error) {
      return null;
    }
  }

  /**
   * BUGFIX BUG-002: Restore connections for a single node after it's loaded
   * Checks global connections in LayerLibrary and creates any that involve this node
   */
  private restoreConnectionsForNode(canvasNodeId: string, layerItemId: string): void {
    try {
      const savedConnections = this.layerLibrary.getConnections();
      if (!savedConnections || savedConnections.length === 0) return;

      let restoredCount = 0;

      for (const conn of savedConnections) {
        // Check if this connection involves our node (by Canvas ID or Layer ID)
        const isFromNode = conn.fromNodeId === canvasNodeId ||
          conn.fromLayerItemId === layerItemId ||
          this.getCanvasIdForLayerItem(conn.fromLayerItemId || '') === canvasNodeId;
        const isToNode = conn.toNodeId === canvasNodeId ||
          conn.toLayerItemId === layerItemId ||
          this.getCanvasIdForLayerItem(conn.toLayerItemId || '') === canvasNodeId;

        if (!isFromNode && !isToNode) continue;

        // Map to current Canvas IDs
        let fromCanvasId = conn.fromNodeId;
        let toCanvasId = conn.toNodeId;

        if (conn.fromLayerItemId) {
          const mappedId = this.getCanvasIdForLayerItem(conn.fromLayerItemId);
          if (mappedId) fromCanvasId = mappedId;
        }
        if (conn.toLayerItemId) {
          const mappedId = this.getCanvasIdForLayerItem(conn.toLayerItemId);
          if (mappedId) toCanvasId = mappedId;
        }

        // Check if BOTH nodes exist
        const fromExists = this.graph?.nodes.has(fromCanvasId);
        const toExists = this.graph?.nodes.has(toCanvasId);

        if (fromExists && toExists && this.graph) {
          // Check if connection already exists
          let connectionExists = false;
          this.graph.connections.forEach((existingConn: any) => {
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
            this.graph.connections.set(newConnection.id, newConnection);
            restoredCount++;
          }
        }
      }

      if (restoredCount > 0) {
        if (DEBUG()) console.log('[CanvasSessionService] 🔗 Restored connections for node:', {
          nodeId: canvasNodeId.substring(0, 8) + '...',
          restoredCount
        });

        // Fire event to trigger React re-render
        this.eventBus.publish('logicgraph:connections-updated', {
          connectionCount: this.graph?.connections.size || 0
        });
      }
    } catch (error) {
      console.warn('[CanvasSessionService] Failed to restore connections for node:', error);
    }
  }

  /**
   * LÃ¤dt Group Item in Canvas
   * BUGFIX: LÃ¤dt auch alle Nodes der Gruppe automatisch mit!
   */
  private loadGroupItem(layerItem: LayerItem): Group | null {
    if (!isGroupMetadata(layerItem.metadata)) {
      console.warn('[CanvasSessionService] loadGroupItem: Invalid metadata for group', { id: layerItem.id, name: layerItem.name });
      return null;
    }

    const groupData = layerItem.metadata.groupData;

    if (DEBUG()) console.log('[CanvasSessionService] 📦 Starting loadGroupItem:', {
      groupId: layerItem.id,
      groupName: layerItem.name,
      nodeCount: groupData.nodeIds?.length || 0,
      collapsed: groupData.collapsed
    });

    try {
      // BUGFIX LG-ARCH-4: First load all nodes that belong to this group
      // BUGFIX PHASE 5 (2025-11-27): Collapsed Groups LADEN Nodes (hidden=true) statt Skip
      const canvasNodeIds: string[] = [];
      const isCollapsed = groupData.collapsed || false;
      const nodeLoadResults: { layerNodeId: string; success: boolean; canvasId?: string; reason?: string }[] = [];

      for (const layerNodeId of (groupData.nodeIds || [])) {
        // Check if this node is already loaded on canvas
        let canvasId = this.getCanvasIdForLayerItem(layerNodeId);
        let loadReason = '';

        // BUGFIX: Check if node is ACTUALLY in the graph, not just mapped
        if (canvasId && this.graph && this.graph.nodes) {
          if (!this.graph.nodes.get(canvasId)) {
            canvasId = null;
          }
        }

        // FIX 52: PrÃ¼fe auch originalCanvasId BEVOR loadNodeItem() aufgerufen wird
        // Dies verhindert Node-Duplizierung beim Reload
        if (!canvasId) {
          const nodeLayerItem = this.layerLibrary.getItem(layerNodeId);
          const origCanvasId = (nodeLayerItem?.metadata as any)?.originalCanvasId;

          // PrÃ¼fe ob Node mit originalCanvasId bereits im Graph existiert
          if (origCanvasId && this.graph && this.graph.nodes.get(origCanvasId)) {
            canvasId = origCanvasId;
            // Update Mapping fÃ¼r diese existierende Node
            this.addMapping(layerNodeId, origCanvasId, 'node');
            if (DEBUG()) console.log('[CanvasSessionService] FIX 52: Reusing existing node', { layerNodeId, origCanvasId });
          } else if (nodeLayerItem && nodeLayerItem.type === 'node') {
            // Node not loaded - create new via loadNodeItem
            const loadedNode = this.loadNodeItem(nodeLayerItem);
            if (loadedNode) {
              canvasId = loadedNode.id;
            }
          } else if (origCanvasId) {
            // Fallback: use originalCanvasId even if not in graph
            canvasId = origCanvasId;
          }
        }

        if (canvasId) {
          canvasNodeIds.push(canvasId);
          nodeLoadResults.push({ layerNodeId, success: true, canvasId });

          // BUGFIX PHASE 5 (2025-11-27): Collapsed Groups - verstecke Nodes
          if (isCollapsed && this.graph && this.graph.nodes) {
            const node = this.graph.nodes.get(canvasId);
            if (node) {
              (node as any).hidden = true;
            }
          }
        } else {
          nodeLoadResults.push({
            layerNodeId,
            success: false,
            reason: 'loadNodeItem() returned null or mapping failed'
          });
        }
      }

      // FIX 55: DEAKTIVIERT - Ersetzt durch FIX 57
      // Problem: FIX 55 lÃ¤uft ZU FRÃœH (Nodes nicht vollstÃ¤ndig geladen/positioniert)
      // LÃ¶sung: FIX 57 korrigiert Bounds NACH kompletter Canvas-Wiederherstellung
      let finalBounds = {
        x: groupData.x || 0,
        y: groupData.y || 0,
        width: groupData.width,
        height: groupData.height
      };

      // DEBUG: Log node loading results
      const failedNodeLoads = nodeLoadResults.filter(r => !r.success);
      if (failedNodeLoads.length > 0) {
        console.warn('[CanvasSessionService] ⚠️  Group node loading had failures:', {
          groupId: layerItem.id,
          totalNodes: groupData.nodeIds?.length || 0,
          loadedNodes: canvasNodeIds.length,
          failedNodes: failedNodeLoads.length,
          failures: failedNodeLoads.map(f => ({ id: f.layerNodeId, reason: f.reason }))
        });
      }

      // Create Group via GroupService - MIT KORREKTEN BOUNDS VON ANFANG AN
      // BUGFIX LG-ARCH-4: Group wird mit den korrekten Canvas-IDs erstellt
      // Die nodeIds werden NICHT gelÃ¶scht (siehe LogicGraphGroupService.loadFromLocalStorage)
      // Suppress write-through sync: we are creating runtime group from LayerLibrary
      this.groupService!.setSuppressLibrarySync(true);

      // FIX BUG-004: Verwende originalCanvasId wenn vorhanden
      const originalCanvasId = (groupData as any).originalCanvasId;
      const group = this.groupService!.createGroup({
        id: originalCanvasId, // FIX BUG-004: Behalte originale Canvas-ID
        name: layerItem.name,
        x: finalBounds.x,
        y: finalBounds.y,
        width: finalBounds.width,
        height: finalBounds.height,
        collapsed: groupData.collapsed,
        // BUGFIX PHASE 5 (2025-11-27): Restore originalWidth/Height/Y/X fÃ¼r collapsed Groups
        originalWidth: (groupData as any).originalWidth,
        originalHeight: (groupData as any).originalHeight,
        originalY: (groupData as any).originalY,
        originalX: (groupData as any).originalX,
        nodeIds: canvasNodeIds, // Use loaded Canvas IDs (mapped from Layer-IDs)
      });
      this.groupService!.setSuppressLibrarySync(false);

      // FIX: Check if group creation was successful
      if (!group) {
        console.error('[CanvasSessionService] ❌ Group creation failed - createGroup returned null', {
          layerItemId: layerItem.id,
          layerItemName: layerItem.name,
          nodeCount: canvasNodeIds.length
        });
        return null;
      }

      // FIX BUG-004: Speichere originalCanvasId beim ersten Laden
      if (!originalCanvasId) {
        (groupData as any).originalCanvasId = group.id;
        this.layerLibrary.updateItem(layerItem.id, { metadata: layerItem.metadata });
      }

      // Update Mapping
      this.addMapping(layerItem.id, group.id, 'group');

      // Update Layer Library Status
      this.layerLibrary.markAsLoaded(layerItem.id);

      // CRITICAL FIX: Mark as loaded in persistent registry (survives F5 reload)
      this.markAsLoaded(layerItem.id);

      // EventBus Notification
      this.notifyItemLoaded(layerItem.id, group.id);

      // Fire groups-updated event so UI refreshes
      this.eventBus.publish('logicgraph:groups-updated', { groupCount: this.groupService!.getAllGroups().length });

      // Also fire nodes-updated if we loaded any nodes
      if (canvasNodeIds.length > 0) {
        this.eventBus.publish('logicgraph:nodes-updated', { nodeCount: this.graph?.nodes.size || 0 });
      }

      // BUGFIX BUG-009: Restore persisted connections after loading nodes
      const persistedConnections = (groupData as any).connections;
      if (persistedConnections && Array.isArray(persistedConnections) && persistedConnections.length > 0) {
        if (DEBUG()) console.log('[CanvasSessionService] 🔗 Restoring connections:', persistedConnections.length);

        // Build mapping from original Canvas IDs to new Canvas IDs
        const oldToNewNodeId = new Map<string, string>();
        const canvasNodeIdsArr = (groupData as any).canvasNodeIds || [];

        if (DEBUG()) console.log('[CanvasSessionService] 🔗 canvasNodeIds (current):', canvasNodeIds);
        if (DEBUG()) console.log('[CanvasSessionService] 🔗 canvasNodeIdsArr (saved):', canvasNodeIdsArr);

        for (let i = 0; i < canvasNodeIdsArr.length && i < canvasNodeIds.length; i++) {
          oldToNewNodeId.set(canvasNodeIdsArr[i], canvasNodeIds[i]);
        }

        if (DEBUG()) console.log('[CanvasSessionService] 🔗 Node ID Mapping:', {
          mappingSize: oldToNewNodeId.size,
          mappings: oldToNewNodeId.size > 0
            ? Array.from(oldToNewNodeId.entries()).map(([old, newId]) => `${old.substring(0, 8)}... → ${newId.substring(0, 8)}...`)
            : 'EMPTY - will use direct node IDs'
        });

        let restoredCount = 0;
        for (const conn of persistedConnections) {
          // Map old node IDs to new node IDs
          // BUGFIX: If mapping is empty (old IDs = new IDs), use original IDs directly
          let newFromNodeId = oldToNewNodeId.get(conn.fromNodeId) || conn.fromNodeId;
          let newToNodeId = oldToNewNodeId.get(conn.toNodeId) || conn.toNodeId;

          // BUGFIX v2: If nodes not found with mapped IDs, try the current canvas node IDs
          // This handles the case where originalCanvasId is used (same ID)
          if (!this.graph?.nodes.get(newFromNodeId) || !this.graph?.nodes.get(newToNodeId)) {
            // Try to find matching nodes by position in canvasNodeIds
            const fromIndex = canvasNodeIdsArr.indexOf(conn.fromNodeId);
            const toIndex = canvasNodeIdsArr.indexOf(conn.toNodeId);

            if (fromIndex >= 0 && fromIndex < canvasNodeIds.length) {
              newFromNodeId = canvasNodeIds[fromIndex];
            }
            if (toIndex >= 0 && toIndex < canvasNodeIds.length) {
              newToNodeId = canvasNodeIds[toIndex];
            }
          }

          if (DEBUG()) console.log('[CanvasSessionService] 🔗 Mapping connection:', {
            originalFrom: conn.fromNodeId.substring(0, 8) + '...',
            mappedFrom: newFromNodeId.substring(0, 8) + '...',
            originalTo: conn.toNodeId.substring(0, 8) + '...',
            mappedTo: newToNodeId.substring(0, 8) + '...',
            fromPort: conn.fromPortId,
            toPort: conn.toPortId,
            fromExists: this.graph?.nodes.get(newFromNodeId) !== undefined,
            toExists: this.graph?.nodes.get(newToNodeId) !== undefined
          });

          // Check if both nodes exist
          if (this.graph && this.graph.nodes.get(newFromNodeId) && this.graph.nodes.get(newToNodeId)) {
            // Check if connection already exists
            let connectionExists = false;
            this.graph.connections.forEach((existingConn: any) => {
              if (existingConn.fromNodeId === newFromNodeId &&
                existingConn.toNodeId === newToNodeId &&
                existingConn.fromPortId === conn.fromPortId &&
                existingConn.toPortId === conn.toPortId) {
                connectionExists = true;
              }
            });

            if (!connectionExists) {
              // Create new connection using Connection class
              const newConnection = new Connection(
                newFromNodeId,
                conn.fromPortId,
                newToNodeId,
                conn.toPortId
              );
              this.graph.connections.set(newConnection.id, newConnection);
              if (DEBUG()) console.log('[CanvasSessionService] ✅ Created connection:', newConnection.id);
              restoredCount++;
            }
          } else {
            console.warn('[CanvasSessionService] ⚠️ Cannot restore connection - nodes not found:', {
              fromNodeId: conn.fromNodeId,
              newFromNodeId,
              toNodeId: conn.toNodeId,
              newToNodeId,
              fromExists: this.graph?.nodes.get(newFromNodeId) !== undefined,
              toExists: this.graph?.nodes.get(newToNodeId) !== undefined
            });
          }
        }

        if (DEBUG()) console.log('[CanvasSessionService] ✅ Restored connections:', {
          attempted: persistedConnections.length,
          restored: restoredCount,
          totalConnectionsNow: this.graph?.connections.size
        });

        // CRITICAL: Fire event to trigger React re-render of connections
        this.eventBus.publish('logicgraph:connection:created', {
          connectionCount: this.graph?.connections.size || 0,
          source: 'restore'
        });

        // Fire connections-updated event
        this.eventBus.publish('logicgraph:connections-updated', { connectionCount: this.graph?.connections.size || 0 });

        // BUGFIX BUG-009: Fire delayed event to ensure React has time to re-render
        // Problem: Event fires before React processes previous updates
        setTimeout(() => {
          this.eventBus.publish('logicgraph:connections-updated', {
            connectionCount: this.graph?.connections.size || 0,
            source: 'delayed-restore'
          });
          if (DEBUG()) console.log('[CanvasSessionService] 🔄 Fired delayed connections-updated event');
        }, 100);
      }

      return group;
    } catch (error) {
      console.error('[CanvasSessionService] ❌ loadGroupItem FAILED:', {
        layerItemId: layerItem.id,
        layerItemName: layerItem.name,
        groupDataNodeCount: groupData.nodeIds?.length || 0,
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined
      });
      return null;
    }
  }

  /**
   * Entfernt Item aus Canvas (behÃ¤lt Layer Item)
   * 
   * @param canvasItemId - Canvas Node/Group ID
   * @returns true wenn erfolgreich, false wenn nicht gefunden
   */
  public unloadItem(canvasItemId: string): boolean {
    this.ensureInitialized();

    // Get Layer Item ID
    const layerItemId = this.canvasToLayerMap.get(canvasItemId);
    if (!layerItemId) {
      return false;
    }

    // Get Mapping
    const mapping = this.getMappingByCanvasId(canvasItemId);
    if (!mapping) {
      return false;
    }

    // PHASE LG-ARCH-4: Store original Canvas ID in LayerItem metadata for later lookup
    // This is critical for Groups that store Canvas IDs in their nodeIds array
    // BUGFIX LG-ARCH-4: Also update Node positions before unload
    const layerItem = this.layerLibrary.getItem(layerItemId);
    if (layerItem) {
      const metadata = layerItem.metadata as any;
      if (metadata) {
        metadata.originalCanvasId = canvasItemId;

        // BUGFIX: Update Node positions before unload so they persist correctly
        if (mapping.type === 'node' && isNodeMetadata(metadata)) {
          const node = this.graph!.nodes.get(canvasItemId);
          if (node) {
            // Sicherstellen nodeType vorhanden (Migration-Fallback)
            if (!metadata.nodeType) {
              metadata.nodeType = (node as any).type || node.constructor.name || 'UnknownNodeType';
            }
            if (!metadata.properties) metadata.properties = {};
            metadata.properties.x = (node as any).x ?? 0;
            metadata.properties.y = (node as any).y ?? 0;
          }
        }
        // BUGFIX: Update Group position & persist Layer node IDs before unload
        else if (mapping.type === 'group' && isGroupMetadata(metadata)) {
          const group = this.groupService!.getGroup(canvasItemId);
          if (group) {
            metadata.groupData.x = group.x;
            metadata.groupData.y = group.y;
            metadata.groupData.width = group.width;
            metadata.groupData.height = group.height;
            // Persist Layer Node IDs (Mapping zurÃ¼ck auf Layer IDs) + Canvas IDs
            const layerIds: string[] = [];
            const canvasIds: string[] = [];
            (group.nodeIds || []).forEach(cid => {
              canvasIds.push(cid);
              const layerId = this.getLayerIdForCanvasItem(cid);
              if (layerId) layerIds.push(layerId);
            });
            metadata.groupData.nodeIds = layerIds;
            (metadata.groupData as any).canvasNodeIds = canvasIds;
          }
        }

        this.layerLibrary.updateItem(layerItemId, { metadata });
      }
    }

    // Remove from Canvas
    if (mapping.type === 'node') {
      this.graph!.removeNode(canvasItemId);
    } else if (mapping.type === 'group') {
      // BUGFIX LG-ARCH-4: Use deleteGroup (NOT removeGroup) to properly remove runtime group
      // removeGroup() doesn't exist; deleteGroup() handles cleanup + events correctly
      this.groupService!.deleteGroup(canvasItemId, false);
    }

    // Remove Mapping
    this.removeMapping(layerItemId, canvasItemId);

    // Update Layer Library Status
    this.layerLibrary.markAsUnloaded(layerItemId);

    // CRITICAL FIX: Mark as unloaded in persistent registry (survives F5 reload)
    this.markAsUnloaded(layerItemId);

    // EventBus Notification
    this.notifyItemUnloaded(layerItemId);

    return true;
  }

  /**
   * Leert Canvas (alle Nodes + Groups)
   */
  public clearCanvas(): void {
    this.ensureInitialized();


    // Get all loaded items
    const loadedItems = Array.from(this.canvasToLayerMap.keys());

    // Unload all items
    loadedItems.forEach((canvasId) => {
      this.unloadItem(canvasId);
    });

    // EventBus Notification
    this.notifyCanvasCleared();

  }

  // ==================== QUERIES ====================

  /**
   * PrÃ¼ft ob Layer Item im Canvas geladen ist
   */
  /**
   * Check if item is marked as LOADED (persistent state, survives F5 reload)
   * INVERSE LOGIC: Item is loaded UNLESS it's in unloadedItemsRegistry
   * DEFAULT: All items are considered LOADED (empty registry = all loaded)
   */
  public isLoaded(layerItemId: string): boolean {
    this.ensureUnloadedRegistryInitialized();
    return !this.unloadedItemsRegistry.has(layerItemId);
  }

  /**
   * Holt alle geladenen Items
   */
  public getLoadedItems(): CanvasItemMapping[] {
    const items: CanvasItemMapping[] = [];

    this.layerToCanvasMap.forEach((canvasId, layerItemId) => {
      const mapping = this.getMappingByLayerId(layerItemId);
      if (mapping) {
        items.push(mapping);
      }
    });

    return items;
  }

  /**
   * Holt Canvas ID fÃ¼r Layer Item
   */
  public getCanvasIdForLayerItem(layerItemId: string): string | null {
    return this.layerToCanvasMap.get(layerItemId) || null;
  }

  /**
   * Holt Layer ID fÃ¼r Canvas Item
   */
  public getLayerIdForCanvasItem(canvasId: string): string | null {
    return this.canvasToLayerMap.get(canvasId) || null;
  }

  /**
   * Holt Mapping Entry by Layer ID
   */
  private getMappingByLayerId(layerItemId: string): CanvasItemMapping | null {
    const canvasId = this.layerToCanvasMap.get(layerItemId);
    if (!canvasId) return null;

    const layerItem = this.layerLibrary.getItem(layerItemId);
    if (!layerItem) return null;

    return {
      layerItemId,
      canvasId,
      type: layerItem.type,
    };
  }

  /**
   * Holt Mapping Entry by Canvas ID
   */
  private getMappingByCanvasId(canvasId: string): CanvasItemMapping | null {
    const layerItemId = this.canvasToLayerMap.get(canvasId);
    if (!layerItemId) return null;

    const layerItem = this.layerLibrary.getItem(layerItemId);
    if (!layerItem) return null;

    return {
      layerItemId,
      canvasId,
      type: layerItem.type,
    };
  }

  // ==================== MAPPING MANAGEMENT ====================

  /**
   * Registriert externes Mapping (fÃ¼r NodeCreationService)
   * 
   * VERWENDUNG: Wenn ein Node extern erstellt wird (nicht via loadItem),
   * muss das Mapping manuell registriert werden.
   */
  public registerMapping(layerItemId: string, canvasId: string, type: 'node' | 'group' = 'node'): void {
    this.addMapping(layerItemId, canvasId, type);
    this.layerLibrary.markAsLoaded(layerItemId);
    this.notifyItemLoaded(layerItemId, canvasId);
  }

  /**
   * FÃ¼gt Mapping hinzu (intern)
   */
  private addMapping(layerItemId: string, canvasId: string, type: 'node' | 'group'): void {
    this.layerToCanvasMap.set(layerItemId, canvasId);
    this.canvasToLayerMap.set(canvasId, layerItemId);
  }

  /**
   * Entfernt Mapping
   */
  private removeMapping(layerItemId: string, canvasId: string): void {
    this.layerToCanvasMap.delete(layerItemId);
    this.canvasToLayerMap.delete(canvasId);
  }

  /**
   * LÃ¶scht alle Mappings
   */
  public clearMappings(): void {
    this.layerToCanvasMap.clear();
    this.canvasToLayerMap.clear();
  }

  /**
   * Entfernt Mapping fÃ¼r ein spezifisches Item (public fÃ¼r externe Aufrufe)
   * 
   * @param layerItemId - Layer Item ID
   * @param canvasId - Canvas Item ID
   */
  public clearMappingForItem(layerItemId: string, canvasId: string): void {
    this.layerToCanvasMap.delete(layerItemId);
    this.canvasToLayerMap.delete(canvasId);
  }

  // ==================== POSITION SYNC ====================

  /**
   * Synchronisiert aktuelle Canvas-Positionen zurÃ¼ck zur LayerLibrary
   * 
   * VERWENDUNG:
   * - Bei Editor-Switch (UI/Windows)
   * - Bei Drag End
   * - Vor Save Operation
   * 
   * WICHTIG: Graph â†’ LayerLibrary (nicht umgekehrt!)
   */
  public syncPositionsToLayerLibrary(): void {
    this.ensureInitialized();


    let syncedCount = 0;

    this.layerToCanvasMap.forEach((canvasId, layerItemId) => {
      const layerItem = this.layerLibrary.getItem(layerItemId);
      if (!layerItem) return;

      if (layerItem.type === 'node' && isNodeMetadata(layerItem.metadata)) {
        const node = this.graph!.nodes.get(canvasId);
        if (node) {
          this.layerLibrary.updateItem(layerItemId, {
            metadata: {
              ...layerItem.metadata,
              properties: {
                ...layerItem.metadata.properties,
                x: node.x,
                y: node.y,
              }
            }
          });
          syncedCount++;
        }
      } else if (layerItem.type === 'group' && isGroupMetadata(layerItem.metadata)) {
        const group = this.groupService!.getGroup(canvasId);
        if (group) {
          this.layerLibrary.updateItem(layerItemId, {
            metadata: {
              ...layerItem.metadata,
              groupData: {
                ...layerItem.metadata.groupData,
                x: group.x,
                y: group.y,
                width: group.width,
                height: group.height,
              }
            }
          });
          syncedCount++;
        }
      }
    });

  }

  // ==================== EVENTBUS ====================

  /**
   * Notifiziert Ã¼ber geladenes Item
   */
  private notifyItemLoaded(layerItemId: string, canvasId: string): void {
    this.eventBus.publish('canvas:item-loaded', { layerItemId, canvasId });
  }

  /**
   * Notifiziert Ã¼ber entladenes Item
   */
  private notifyItemUnloaded(layerItemId: string): void {
    this.eventBus.publish('canvas:item-unloaded', { layerItemId });
  }

  /**
   * Notifiziert Ã¼ber geleerten Canvas
   */
  private notifyCanvasCleared(): void {
    this.eventBus.publish('canvas:cleared', {});
  }

  /**
   * FIX 57: Korrigiert Bounds fÃ¼r alle expanded Groups
   * MUSS NACH dem kompletten Laden aller Nodes+Groups aufgerufen werden!
   * Grund: Gespeicherte Groups haben falsches BOTTOM_PADDING (50px zu viel)
   */
  public correctAllExpandedGroupBounds(): void {
    if (!this.graph || !this.groupService) {
      console.warn('[FIX 57] correctAllExpandedGroupBounds: graph or groupService not initialized');
      return;
    }

    const boundsService = GroupBoundsService.getInstance();
    const allGroups = this.groupService.getAllGroups();
    const allNodes = Array.from(this.graph.nodes.values()) as NodeBase[];

    if (allGroups.length === 0) {
      if (DEBUG()) console.log('[FIX 57] No groups found, skipping correction.');
      return;
    }

    if (allNodes.length === 0) {
      if (DEBUG()) console.log('[FIX 57] No nodes found, skipping correction.');
      return;
    }

    let correctedCount = 0;
    allGroups.forEach(group => {
      const isCollapsed = (group as any).collapsed;
      const nodeIds = (group as any).nodeIds || [];

      if (!isCollapsed && nodeIds.length > 0) {
        const oldHeight = group.height;
        const oldBounds = { x: group.x, y: group.y, width: group.width, height: group.height };
        const recalculatedBounds = boundsService.calculateBoundsFromNodes(
          nodeIds,
          allNodes,
          30
        );

        if (recalculatedBounds) {
          // FORCE UPDATE: Immer updaten, auch bei kleiner Differenz!
          // Problem: Alte Groups haben falsches BOTTOM_PADDING gespeichert
          this.groupService.updateGroup(group.id, recalculatedBounds);
          correctedCount++;
        }
      }
    });
  }

  // ==================== PERSISTENT LOADED STATE MANAGEMENT ====================

  /**
   * Ensure unloadedItemsRegistry is initialized (lazy initialization)
   * Called BEFORE first access to unloadedItemsRegistry
   */
  private ensureUnloadedRegistryInitialized(): void {
    if (this.unloadedRegistryInitialized) return;
    this.restoreUnloadedItemsRegistry();
    this.unloadedRegistryInitialized = true;
  }

  /**
   * Restore unloadedItemsRegistry from localStorage
   * Called ONCE via ensureUnloadedRegistryInitialized()
   * INVERSE LOGIC: Empty registry = all items loaded
   */
  private restoreUnloadedItemsRegistry(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY_UNLOADED_ITEMS);
      if (stored) {
        const itemsArray = JSON.parse(stored) as string[];
        this.unloadedItemsRegistry = new Set(itemsArray);
        if (DEBUG()) {
          if (DEBUG()) console.log(`[CanvasSessionService] Restored ${this.unloadedItemsRegistry.size} UNLOADED items from localStorage`);
        }
      } else {
        // First time - empty registry means ALL items are loaded (default state)
        this.unloadedItemsRegistry = new Set();
        if (DEBUG()) {
          if (DEBUG()) console.log(`[CanvasSessionService] Initialized empty unloadedItemsRegistry (all items loaded by default)`);
        }
      }
    } catch (error) {
      console.error('[CanvasSessionService] Failed to restore unloadedItemsRegistry:', error);
      // Fallback: Empty registry (all loaded)
      this.unloadedItemsRegistry = new Set();
    }
  }

  /**
   * Save unloadedItemsRegistry to localStorage
   * Called after EVERY load/unload operation
   */
  private saveUnloadedItemsRegistry(): void {
    try {
      const itemsArray = Array.from(this.unloadedItemsRegistry);
      localStorage.setItem(this.STORAGE_KEY_UNLOADED_ITEMS, JSON.stringify(itemsArray));
      if (DEBUG()) {
        if (DEBUG()) console.log(`[CanvasSessionService] Saved ${itemsArray.length} UNLOADED items to localStorage`);
      }
    } catch (error) {
      console.error('[CanvasSessionService] Failed to save unloadedItemsRegistry:', error);
    }
  }

  /**
   * Mark item as LOADED (REMOVE from unloaded registry)
   * INVERSE LOGIC: Loaded = NOT in unloadedItemsRegistry
   */
  private markAsLoaded(layerItemId: string): void {
    this.unloadedItemsRegistry.delete(layerItemId);
    this.saveUnloadedItemsRegistry();
  }

  /**
   * Mark item as UNLOADED (ADD to unloaded registry)
   * INVERSE LOGIC: Unloaded = IN unloadedItemsRegistry
   */
  private markAsUnloaded(layerItemId: string): void {
    this.unloadedItemsRegistry.add(layerItemId);
    this.saveUnloadedItemsRegistry();
  }
}

/**
 * Singleton Export
 */
export const canvasSessionService = CanvasSessionService.getInstance();
