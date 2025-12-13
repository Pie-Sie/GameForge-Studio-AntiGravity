/**
 * NodeCreationService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_NODE_CREATION__?: boolean;
    __TRIGGER_NODE_CREATION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_CREATION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Creates Node (Menu / Drag)]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createNode(options)     │ → Creates NodeBase via nodeFactory
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ LayerLibraryService     │ → addItem() - PERSISTENT
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ CanvasSessionService    │ → loadItem() - NON-PERSISTENT
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Graph.addNode()         │ → Adds to graph.nodes Map
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - 2-Layer architecture (Library + Canvas)
 * - Synchronization guarantee
 * - nodeFactory integration
 */

import { NodeBase } from '../../graph/NodeBase';
import { Graph } from '../../graph/Graph';
import { createNode } from '../../graph/nodeFactory';
import { LayerLibraryService } from './LayerLibraryService';
import { CanvasSessionService } from './CanvasSessionService';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { LayerItem, NodeMetadata } from './types/LayerLibrary.types';

/**
 * Optionen für Node-Erstellung
 */
export interface CreateNodeOptions {
  /** Node Type (z.B. 'AddNode', 'CounterNode') */
  nodeType: string;
  /** X Position auf Canvas */
  x: number;
  /** Y Position auf Canvas */
  y: number;
  /** Optionaler Display Name (default: nodeType) */
  name?: string;
  /** Optionale Properties für den Node */
  properties?: Record<string, any>;
  /** Sofort in Canvas laden? (default: true) */
  loadToCanvas?: boolean;
}

/**
 * Ergebnis der Node-Erstellung
 */
export interface CreateNodeResult {
  /** Erstellter Node (oder null bei Fehler) */
  node: NodeBase | null;
  /** Layer Item ID */
  layerItemId: string | null;
  /** Canvas Item ID (gleich node.id wenn geladen) */
  canvasItemId: string | null;
  /** Erfolgreich? */
  success: boolean;
  /** Fehlermeldung */
  error?: string;
}

/**
 * NodeCreationService - Singleton Service
 */
export class NodeCreationService {
  private static instance: NodeCreationService;
  private layerLibrary: LayerLibraryService;
  private canvasSession: CanvasSessionService;
  private eventBus: EventBus;
  private graph: Graph | null = null;

  private constructor() {
    this.layerLibrary = LayerLibraryService.getInstance();
    this.canvasSession = CanvasSessionService.getInstance();
    this.eventBus = EventBus.getInstance();

    // PHASE 0.10.4: Dataflow Debug Callback Registration
    DataflowServiceRegistry.registerTriggerCallback('lg-node-creation', () => {
      if (DEBUG()) console.log('[NodeCreation] 🎯 TRIGGERED - State:', {
        hasGraph: !!this.graph,
        hasLayerLibrary: !!this.layerLibrary,
        hasCanvasSession: !!this.canvasSession
      });
    });
  }

  /**
   * Singleton Instance
   */
  public static getInstance(): NodeCreationService {
    if (!NodeCreationService.instance) {
      NodeCreationService.instance = new NodeCreationService();
    }
    return NodeCreationService.instance;
  }

  /**
   * Initialisiert Service mit Graph-Referenz
   */
  public initialize(graph: Graph): void {
    this.graph = graph;
  }

  /**
   * Erstellt Node mit 2-Layer-Integration
   * 
   * WORKFLOW:
   * 1. Node-Instanz via nodeFactory erstellen
   * 2. LayerItem in LayerLibraryService speichern
   * 3. Optional: In Canvas laden via CanvasSessionService
   * 
   * @param options - CreateNodeOptions
   * @returns CreateNodeResult
   */
  public createNode(options: CreateNodeOptions): CreateNodeResult {
    const { nodeType, x, y, name, properties, loadToCanvas = true } = options;

    // Validierung
    if (!this.graph) {
      return {
        node: null,
        layerItemId: null,
        canvasItemId: null,
        success: false,
        error: 'NodeCreationService not initialized. Call initialize(graph) first.'
      };
    }

    // 1. Node-Instanz erstellen via nodeFactory
    const node = createNode(nodeType, x, y);
    if (!node) {
      return {
        node: null,
        layerItemId: null,
        canvasItemId: null,
        success: false,
        error: `Unknown node type: ${nodeType}`
      };
    }

    // 2. Properties anwenden (falls vorhanden)
    if (properties) {
      Object.entries(properties).forEach(([key, value]) => {
        (node as any)[key] = value;
      });
    }

    // 3. LayerItem erstellen und speichern
    // BUGFIX BUG-DROP-002: Remove direct addItem() call - graph.addNode() will handle it
    // This prevents duplicate LayerItems (one from here, one from graph.addNode())
    const displayName = name || nodeType.replace('Node', '');

    try {
      // 4. In Canvas laden (falls gewünscht)
      if (loadToCanvas) {
        // Node zu Graph hinzufügen (this internally calls layerLibrary.addItem())
        this.graph.addNode(node);

        // Get LayerItem ID from CanvasSession mapping (created by graph.addNode())
        const layerItemId = this.canvasSession.getLayerIdForCanvasItem(node.id);
        
        if (!layerItemId) {
          throw new Error(`[NodeCreationService] LayerItem not created by graph.addNode() for node ${node.id}`);
        }

        if (DEBUG()) console.log(`[NodeCreationService] Created node: ${node.id} (Layer: ${layerItemId})`);

        return {
          node,
          layerItemId,
          canvasItemId: node.id,
          success: true
        };
      } else {
        // Nur in Library, nicht auf Canvas
        // In diesem Fall müssen wir das LayerItem manuell erstellen
        const layerItem = this.layerLibrary.addItem({
          type: 'node',
          name: displayName,
          metadata: {
            nodeType,
            properties: this.extractNodeProperties(node)
          } as NodeMetadata,
          canvasStatus: 'unloaded'
        });
        
        if (DEBUG()) console.log(`[NodeCreationService] Created layer item (unloaded): ${layerItem.id}`);

        return {
          node: null,
          layerItemId: layerItem.id,
          canvasItemId: null,
          success: true
        };
      }
    } catch (error) {
      console.error('[NodeCreationService] Error creating node:', error);
      return {
        node: null,
        layerItemId: null,
        canvasItemId: null,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Erstellt Node direkt auf Canvas (Legacy-Kompatibilität)
   * 
   * Wrapper für createNode() mit loadToCanvas=true
   */
  public createNodeOnCanvas(nodeType: string, x: number, y: number): NodeBase | null {
    const result = this.createNode({ nodeType, x, y, loadToCanvas: true });
    return result.node;
  }

  /**
   * Lädt bestehenden Layer Item in Canvas
   */
  public loadLayerItemToCanvas(layerItemId: string): NodeBase | null {
    const result = this.canvasSession.loadItem(layerItemId);
    if (result && 'id' in result && typeof (result as any).execute === 'function') {
      return result as NodeBase;
    }
    return null;
  }

  /**
   * Entfernt Node von Canvas (bleibt in Library)
   */
  public unloadNodeFromCanvas(canvasNodeId: string): boolean {
    const layerItemId = this.canvasSession.getLayerIdForCanvasItem(canvasNodeId);
    if (!layerItemId) {
      console.warn(`[NodeCreationService] No layer mapping for canvas node: ${canvasNodeId}`);
      return false;
    }

    // BUGFIX: unloadItem() erwartet canvasNodeId, nicht layerItemId!
    return this.canvasSession.unloadItem(canvasNodeId);
  }

  /**
   * Löscht Node komplett (aus Canvas UND Library)
   */
  public deleteNodeCompletely(layerItemId: string): boolean {
    // Erst aus Canvas entladen (falls geladen)
    this.canvasSession.unloadItem(layerItemId);

    // Dann aus Library löschen
    return this.layerLibrary.removeItem(layerItemId);
  }

  /**
   * Extrahiert persistierbare Properties aus Node
   */
  private extractNodeProperties(node: NodeBase): Record<string, any> {
    const properties: Record<string, any> = {
      x: node.x,
      y: node.y
    };

    // Standard-Properties die persistiert werden sollen
    const persistableKeys = ['hidden', 'locked', 'note', 'color'];

    persistableKeys.forEach(key => {
      if ((node as any)[key] !== undefined) {
        properties[key] = (node as any)[key];
      }
    });

    // Input-Werte persistieren (falls vorhanden)
    if (node.inputs) {
      const inputValues: Record<string, any> = {};
      node.inputs.forEach((port, name) => {
        if (port.value !== undefined && port.value !== null) {
          inputValues[name] = port.value;
        }
      });
      if (Object.keys(inputValues).length > 0) {
        properties.inputValues = inputValues;
      }
    }

    return properties;
  }

  /**
   * Migriert bestehende Nodes aus altem System (gfs-nodes:) zu LayerLibrary
   * 
   * EINMAL beim App-Start aufrufen für Migration
   * 
   * BUGFIX PHASE-4: Nodes ohne gültigen nodeType werden NICHT migriert
   */
  public migrateFromLegacyStorage(projectId: string): number {
    const legacyKey = `gfs-nodes:${projectId}`;
    const legacyData = localStorage.getItem(legacyKey);

    if (!legacyData) {
      return 0;
    }

    try {
      const legacyNodes: Array<{ id: string; x: number; y: number; hidden?: boolean }> = JSON.parse(legacyData);
      let migratedCount = 0;
      let skippedCount = 0;

      legacyNodes.forEach(legacyNode => {
        // Node-Type aus ID extrahieren (falls möglich)
        const nodeType = this.guessNodeTypeFromId(legacyNode.id);

        // KRITISCH: Nodes ohne gültigen Type NICHT migrieren
        if (!nodeType) {
          console.warn(`[NodeCreationService] Skipping legacy node ${legacyNode.id} - no valid type detected`);
          skippedCount++;
          return; // forEach continue
        }

        // Prüfen ob bereits in LayerLibrary
        const existingItems = this.layerLibrary.getAllItems();
        const alreadyExists = existingItems.some(item =>
          item.metadata &&
          (item.metadata as NodeMetadata).properties?.legacyId === legacyNode.id
        );

        if (!alreadyExists) {
          this.layerLibrary.addItem({
            type: 'node',
            name: `Migrated: ${nodeType}`,
            metadata: {
              nodeType, // ✅ Garantiert gültiger Type
              properties: {
                x: legacyNode.x,
                y: legacyNode.y,
                hidden: legacyNode.hidden || false,
                legacyId: legacyNode.id
              }
            } as NodeMetadata,
            canvasStatus: 'unloaded'
          });
          migratedCount++;
        }
      });

      if (DEBUG()) console.log(`[NodeCreationService] Migration complete: ${migratedCount} migrated, ${skippedCount} skipped`);

      // Optional: Legacy Storage löschen nach erfolgreicher Migration
      // localStorage.removeItem(legacyKey);

      return migratedCount;
    } catch (error) {
      console.error('[NodeCreationService] Migration failed:', error);
      return 0;
    }
  }

  /**
   * Versucht Node-Type aus ID zu erraten
   * 
   * WICHTIG: Gibt nur gültige Node-Types zurück (keine UUIDs)
   */
  private guessNodeTypeFromId(id: string): string | null {
    // Typische ID-Patterns: "AddNode-abc123", "counter-xyz789"
    const patterns = [
      /^(\w+Node)-/i, // Matches "AddNode-abc123" → "AddNode"
      /^(add|counter|display|multiply|divide)-/i // Fallback für lowercase variants
    ];

    for (const pattern of patterns) {
      const match = id.match(pattern);
      if (match) {
        const type = match[1];
        // Sicherstellen dass es ein echter Type ist (nicht nur UUID-Fragment)
        if (type.length > 4 && !type.match(/^[0-9a-f]{8}$/)) {
          return type;
        }
      }
    }

    return null; // ❌ Kein gültiger Type gefunden
  }
}
