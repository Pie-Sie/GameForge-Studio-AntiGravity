/**
 * LogicGraphConnectionService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_LG_CONNECTION__?: boolean;
    __TRIGGER_LG_CONNECTION__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_LG_CONNECTION__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User drags port connection]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ canConnect(from, to)    │ → Validates via Graph.canConnect()
 *   └──────────┬──────────────┘        → Returns { valid, error }
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createConnection()      │ → Creates Connection object
 *   └──────────┬──────────────┘        → Adds to Graph.connections
 *          │                            → Publishes 'logicgraph:connection:created'
 *          ▼
 *   ┌─────────────────────────┐
 *   │ removeConnection(id)    │ → Removes from Graph.connections
 *   └─────────────────────────┘        → Publishes 'logicgraph:connection:removed'
 * 
 * Key Features:
 * - Validation before creation
 * - EventBus integration
 * - Query helpers (listConnections, findByNode)
 */

import { EventBus } from "../../ecs/EventBus";
import { Graph } from "../../graph/Graph";
import { Connection } from "../../graph/Connection";
import { DataflowServiceRegistry } from "../../ui/admin/dataflow-debugging/DataflowServiceRegistry";
export class LogicGraphConnectionService {
  private static instance: LogicGraphConnectionService | null = null;
  private eventBus: EventBus;
  private graph: Graph | null = null;

  private constructor() {
    this.eventBus = EventBus.getInstance();
    
    // Dataflow Debug Callback
    DataflowServiceRegistry.registerTriggerCallback('lg-connection-service', () => {
      console.log('[LGConnectionService] 🎯 TRIGGERED - State:', {
        hasGraph: !!this.graph,
        connectionCount: this.graph?.connections.size ?? 0
      });
    });

    // Example Flow: Erstellt Mock-Nodes und Connection
    DataflowServiceRegistry.registerExampleCallback('lg-connection-service', async () => {
      console.log('[LGConnectionService] 🧪 EXAMPLE FLOW - Testing connection validation...');
      
      // Prüfe ob Graph gesetzt ist
      if (!this.graph) {
        console.log('[LGConnectionService] 🧪 No graph set - running in MOCK MODE');
        console.log('[LGConnectionService] 🧪 Mock Scenario:', {
          nodeA: { id: 'node-A', outputs: ['out'] },
          nodeB: { id: 'node-B', inputs: ['in'] },
          connection: { from: 'node-A.out', to: 'node-B.in' },
          note: 'Graph must be initialized for real connections'
        });
        await new Promise(resolve => setTimeout(resolve, 100));
        console.log('[LGConnectionService] ✅ EXAMPLE FLOW COMPLETE (mock mode - no cleanup needed)');
        return { success: true, mockMode: true, cleanedUp: true };
      }

      try {
        // Track initial state
        const initialConnectionCount = this.graph.connections.size;

        // Mit Graph: Echte Connection erstellen
        const result = this.createConnection('node-A', 'out', 'node-B', 'in');
        
        console.log('[LGConnectionService] 🧪 EXAMPLE FLOW - Connection result:', {
          success: result.ok,
          connectionId: result.connection?.id,
          error: result.error,
          totalConnections: this.graph?.connections.size ?? 0
        });
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // CLEANUP: Remove test connection if created
        let cleanedUp = false;
        if (result.ok && result.connection?.id) {
          this.removeConnection(result.connection.id);
          console.log('[LGConnectionService] 🧪 CLEANUP - Removed test connection:', result.connection.id);
          cleanedUp = true;
        }
        
        const finalConnectionCount = this.graph?.connections.size ?? 0;
        console.log('[LGConnectionService] ✅ EXAMPLE FLOW COMPLETE:', {
          initialCount: initialConnectionCount,
          finalCount: finalConnectionCount,
          cleanedUp
        });
        return { success: result.ok, connectionId: result.connection?.id, cleanedUp };
      } catch (error) {
        console.error('[LGConnectionService] ❌ EXAMPLE FLOW ERROR:', error);
        return { success: false, error: String(error), cleanedUp: false };
      }
    });
  }

  public static getInstance(): LogicGraphConnectionService {
    if (!LogicGraphConnectionService.instance) {
      LogicGraphConnectionService.instance = new LogicGraphConnectionService();
    }
    return LogicGraphConnectionService.instance;
  }

  public static resetInstance(): void {
    LogicGraphConnectionService.instance = null;
  }

  public setGraph(graph: Graph): void {
    this.graph = graph;
  }

  public canConnect(fromNodeId: string, fromPortId: string, toNodeId: string, toPortId: string): { valid: boolean; error?: string } {
    if (!this.graph) return { valid: false, error: 'Graph not set' };
    return this.graph.canConnect(fromNodeId, fromPortId, toNodeId, toPortId);
  }

  public createConnection(fromNodeId: string, fromPortId: string, toNodeId: string, toPortId: string): { ok: boolean; connection?: Connection; error?: string } {
    if (!this.graph) return { ok: false, error: 'Graph not set' };
    const validation = this.graph.canConnect(fromNodeId, fromPortId, toNodeId, toPortId);
    if (!validation.valid) return { ok: false, error: validation.error || 'Invalid connection' };
    const conn = new Connection(fromNodeId, fromPortId, toNodeId, toPortId);
    this.graph.addConnection(conn);
    this.eventBus.publish('logicgraph:connection:created', { connection: conn });
    return { ok: true, connection: conn };
  }

  public removeConnection(connectionId: string): boolean {
    if (!this.graph) return false;
    if (!this.graph.connections.has(connectionId)) return false;
    this.graph.removeConnection(connectionId);
    this.eventBus.publish('logicgraph:connection:removed', { connectionId });
    return true;
  }

  public listConnections(): Connection[] {
    if (!this.graph) return [];
    return Array.from(this.graph.connections.values());
  }

  public findConnectionsByNode(nodeId: string): Connection[] {
    if (!this.graph) return [];
    return Array.from(this.graph.connections.values()).filter(c => c.fromNodeId === nodeId || c.toNodeId === nodeId);
  }
}
