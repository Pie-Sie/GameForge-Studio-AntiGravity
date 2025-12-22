import { NodeManifest, NodeRegistryEntry } from '../types/SelfManifest';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { visibilityService } from './VisibilityService';

/**
 * NodeRegistry
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_NODE_REGISTRY__?: boolean;
    __TRIGGER_NODE_REGISTRY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_NODE_REGISTRY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Node Definition Import / App Start]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ register()              │ → Registers node manifest + class
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ get() / getManifest()   │ → Retrieve node class or manifest by type
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAll() / getAllMani...│ → List all registered nodes
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ unregister() / clear()  │ → Remove nodes (hot-reload support)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Self-registration pattern (nodes register on import)
 * - Manifest + Class storage
 * - Category-based filtering
 * - Hot-reload support
 */

class NodeRegistryClass {
  private registry: Map<string, NodeRegistryEntry> = new Map();

  register(manifest: NodeManifest, nodeClass: any): void {
    if (this.registry.has(manifest.type)) {
      console.warn(`⚠️ Node '${manifest.type}' bereits registriert - wird überschrieben`);
    }
    if (DEBUG()) console.log(`[NodeRegistry] Registering node:`, { type: manifest.type, name: manifest.name, category: manifest.category });
    this.registry.set(manifest.type, { manifest, class: nodeClass });
  }

  get(type: string): any | undefined {
    return this.registry.get(type)?.class;
  }

  getManifest(type: string): NodeManifest | undefined {
    return this.registry.get(type)?.manifest;
  }

  getAll(): NodeRegistryEntry[] {
    return Array.from(this.registry.values());
  }

  getAllManifests(): NodeManifest[] {
    return this.getAll().map(entry => entry.manifest);
  }


  /**
   * Returns nodes filtered by the current VisibilityService context.
   * Used by NodeSelector and other UI components.
   */
  getAvailableNodes(): NodeRegistryEntry[] {
    return this.getAll().filter(entry => visibilityService.isNodeVisible(entry.manifest.type));
  }

  getAvailableManifests(): NodeManifest[] {
    return this.getAvailableNodes().map(e => e.manifest);
  }

  has(type: string): boolean {
    return this.registry.has(type);
  }

  unregister(type: string): void {
    this.registry.delete(type);
    console.log(`🗑️ Node entfernt: ${type}`);
  }

  clear(): void {
    this.registry.clear();
    console.log('🗑️ Node Registry geleert');
  }
}

export const NodeRegistry = new NodeRegistryClass();

// Register trigger callback for Dataflow Debug (use service ID from DataflowServiceRegistry)
DataflowServiceRegistry.registerTriggerCallback('node-registry', () => {
  const allNodes = NodeRegistry.getAllManifests();
  console.log('[NodeRegistry] 🎯 TRIGGERED - State:', {
    timestamp: new Date().toISOString(),
    totalNodes: allNodes.length,
    nodeTypes: allNodes.map(n => n.type),
    categories: Array.from(new Set(allNodes.map(n => n.category))),
  });
});

// Trigger callback wird bei App-Start über registerTriggerCallback() aktiviert
if (typeof window !== 'undefined') {
  (window as any).__TRIGGER_NODE_REGISTRY__ = false;
}
