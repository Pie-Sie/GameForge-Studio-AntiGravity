/**
 * NodeService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_NODE_SERVICE__?: boolean;
        __TRIGGER_NODE_SERVICE__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_NODE_SERVICE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [NodeSelector / Connection Menu]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAvailableNodeTypes() │ → Loads node types from NODES collection
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ filterByType()          │ → Filter by specific type names
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ searchNodes()           │ → Search by name/type/category
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getDisplayName()        │ → Formatted name for UI display
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Abstracts node data access from Library (Database)
 * - Deduplication by node type
 * - Search/filter utilities
 * - Singleton pattern
 */

import { dataService } from '../data/dataService';
import { visibilityService } from './VisibilityService';
import { NodeBase } from '../graph/NodeBase';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

/**
 * NodeManifest from Library (Database)
 * Represents a Node Type definition, not an instance
 */
export interface NodeManifest {
    type: string;      // e.g., "CalculateStatNode"
    name: string;      // e.g., "Calculate Stat"
    category: string;  // e.g., "Math", "Logic"
    description: string;
}

/**
 * NodeService - Centralized service for Node management
 * 
 * Purpose: Abstract Node data access from Library (Database) and Graph (Runtime instances)
 * 
 * Why this service?
 * - NodeSelector needs available Node Types from Library (not graph.nodes instances)
 * - Makes debugging easier (single point for console logs)
 * - Future extensibility (filtering, caching, validation)
 * - Separation of concerns: UI components shouldn't directly access dataService
 */
export class NodeService {
    private static instance: NodeService;

    private constructor() {
        if (NodeService.instance) {
            throw new Error("Use NodeService.getInstance() instead of new.");
        }

        // Dataflow Debug Callback
        DataflowServiceRegistry.registerTriggerCallback('node-service', () => {
            console.log('[NodeService] 🎯 TRIGGERED - Node type service ready');
        });
    }

    public static getInstance(): NodeService {
        if (!NodeService.instance) {
            NodeService.instance = new NodeService();
        }
        return NodeService.instance;
    }

    /**
     * Get all available Node Types from Library (Database)
     * @returns Array of NodeManifest definitions
     */
    /**
     * Get all available Node Types from Library (Database)
     * FILTERED by VisibilityService.
     * @returns Array of NodeManifest definitions
     */
    public async getAvailableNodeTypes(): Promise<NodeManifest[]> {
        // const { visibilityService } = require('./VisibilityService'); // Lazy import
        try {
            const nodeData = await dataService.getAll<NodeManifest>('NODES');

            // Deduplicate by type (database may contain duplicate entries)
            const uniqueNodesMap = new Map<string, NodeManifest>();
            for (const node of nodeData) {
                if (!uniqueNodesMap.has(node.type)) {
                    uniqueNodesMap.set(node.type, node);
                }
            }

            let uniqueNodes = Array.from(uniqueNodesMap.values());

            // APPLY VISIBILITY FILTER
            uniqueNodes = uniqueNodes.filter(node => visibilityService.isNodeVisible(node.type));

            console.log(`[NodeService] Loaded ${uniqueNodes.length} unique node types from Library (Filtered)`);

            return uniqueNodes;
        } catch (error) {
            console.error('[NodeService] Failed to load node types from Library:', error);
            return [];
        }
    }

    /**
     * Filter Node Types by specific type names
     * @param nodeTypes - Array of all available node types
     * @param filterTypes - Array of type names to filter (e.g., ["CalculateStatNode"])
     * @returns Filtered NodeManifest array
     */
    public filterByType(nodeTypes: NodeManifest[], filterTypes: string[]): NodeManifest[] {
        if (!filterTypes || filterTypes.length === 0) {
            return nodeTypes;
        }
        return nodeTypes.filter(node => filterTypes.includes(node.type));
    }

    /**
     * Search Node Types by search term (name or type)
     * @param nodeTypes - Array of node types to search
     * @param searchTerm - Search string
     * @returns Filtered NodeManifest array matching search
     */
    public searchNodes(nodeTypes: NodeManifest[], searchTerm: string): NodeManifest[] {
        if (!searchTerm || searchTerm.trim() === '') {
            return nodeTypes;
        }

        const searchLower = searchTerm.toLowerCase();
        return nodeTypes.filter(node => {
            const nameMatch = node.name.toLowerCase().includes(searchLower);
            const typeMatch = node.type.toLowerCase().includes(searchLower);
            const categoryMatch = node.category.toLowerCase().includes(searchLower);
            return nameMatch || typeMatch || categoryMatch;
        });
    }

    /**
     * Get Node display name for UI
     * @param node - NodeManifest
     * @returns Formatted display string
     */
    public getDisplayName(node: NodeManifest): string {
        return `${node.name} (${node.type})`;
    }
}

export const nodeService = NodeService.getInstance();
