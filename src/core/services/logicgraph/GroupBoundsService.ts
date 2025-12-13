/**
 * GroupBoundsService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GROUP_BOUNDS__?: boolean;
    __TRIGGER_GROUP_BOUNDS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GROUP_BOUNDS__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Group Operation (Create, Expand, Node Drag)]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateBoundsFromNodes│ → Filter nodes by IDs
 *   └──────────┬──────────────┘        → Calculate min/max positions
 *          │                            → Apply padding
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getNodeDimensions()     │ → Accurate height (varies with port count)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Return { x, y, w, h }   │ → With title bar offset
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Single source of truth for bounds calculation
 * - Port count aware (node height varies)
 * - Consistent padding logic
 */

import { NodeBase } from '../../graph/NodeBase';
import { LogicGraphGroupService } from './LogicGraphGroupService';
import { getNodeDimensions, getNodeDimensionsByCounts } from '../../utils/nodeGeometry';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
export class GroupBoundsService {
    private static instance: GroupBoundsService;
    
    private constructor() {
        // PHASE 0.10.6: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-group-bounds', () => {
            console.log('[GroupBounds] 🎯 TRIGGERED - State:', {
                instanceExists: !!GroupBoundsService.instance
            });
        });
    }
    
    public static getInstance(): GroupBoundsService {
        if (!GroupBoundsService.instance) {
            GroupBoundsService.instance = new GroupBoundsService();
        }
        return GroupBoundsService.instance;
    }
    
    /**
     * Berechnet Group Bounds aus Node-Positionen (REFERENCE IMPLEMENTATION)
     * 
     * Diese Methode ist die EINZIGE Quelle der Wahrheit für Group-Bounds-Berechnung.
     * 
     * @param nodeIds - Canvas Node IDs die zur Gruppe gehören
     * @param allNodes - Alle Canvas Nodes (Graph.nodes.values())
     * @param padding - Seitlicher Padding (default: 30px)
     * @returns { x, y, width, height } oder null wenn keine Nodes gefunden
     */
    public calculateBoundsFromNodes(
        nodeIds: string[],
        allNodes: NodeBase[],
        padding: number = 30
    ): { x: number; y: number; width: number; height: number } | null {
        // Filter nodes that belong to this group
        const groupNodes = allNodes.filter(n => nodeIds.includes(n.id));
        
        if (groupNodes.length === 0) {
            console.warn('[GroupBoundsService] No nodes found for bounds calculation', {
                requestedNodeIds: nodeIds,
                availableNodeIds: allNodes.map(n => n.id)
            });
            return null; // No nodes → no bounds
        }
        
        // Calculate min/max positions using ACTUAL node dimensions
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        
        groupNodes.forEach(node => {
            // CRITICAL FIX: Use getNodeDimensions() for accurate height (varies with port count)
            const dims = getNodeDimensions(node);
            
            minX = Math.min(minX, node.x);
            minY = Math.min(minY, node.y);
            maxX = Math.max(maxX, node.x + dims.width);
            maxY = Math.max(maxY, node.y + dims.height);
        });
        
        // BUGFIX PHASE 5 (2025-11-27): Titelbar + Padding Logik FINAL
        // User Anforderung:
        // - Titelbar schließt DIREKT an Rahmen an (kein Abstand)
        // - Oben 10px Padding (zwischen Rahmen-Top und Nodes)
        // - Unten 30px Padding (zwischen Nodes und Rahmen-Bottom)
        //
        // LogicGraphGroups.tsx: Titelbar Center bei g.y - 20 (Rect: y=-12, height=22)
        // → Titelbar Top bei: (g.y - 20) - 12 = g.y - 32
        // → Titelbar Bottom bei: (g.y - 20) + 10 = g.y - 10
        // → Rahmen muss bei g.y - 10 beginnen (damit Titelbar direkt anschließt)
        // → Nodes bei minY, mit 10px Padding: g.y - 10 + 10 = g.y = minY
        // → g.y = minY → Rahmen beginnt bei minY - 10
        const TOP_PADDING = 10;      // Abstand zwischen Rahmen-Top und erster Node
        const BOTTOM_PADDING = 80;   // BUGFIX (2025-11-27): 80px unter letztem Out/Input (User-Anforderung)
        const TITLEBAR_HEIGHT = 22;  // Höhe der Titelbar (Rect: height=22)
        
        // CRITICAL FIX: Titelbar-Bottom bei (g.y - 20) + 10 = g.y - 10
        // Frame-Top muss bei g.y - 10 sein (direkt anschließend)
        // Mit Nodes bei minY und 10px Padding: Frame-Top = g.y - 10, Nodes bei g.y
        // Also: Frame-Top = minY - 10, damit g.y = minY
        // BUGFIX (2025-11-27): BOTTOM_PADDING 80px (User-Anforderung: 80px unter letztem Out/Input)
        return {
            x: minX - padding,
            y: minY - 10, // Frame-Top 10px über erster Node (Titelbar-Bottom auch bei minY - 10)
            width: (maxX - minX) + (padding * 2),
            height: (maxY - minY) + 10 + BOTTOM_PADDING // 10 (top space) + nodes + 80 (bottom)
        };
    }
    
    /**
     * Aktualisiert Group Bounds basierend auf aktuellen Node-Positionen
     * 
     * @param groupId - Group ID
     * @param allNodes - Alle Canvas Nodes
     * @param groupService - GroupService Instanz
     * @param padding - Seitlicher Padding (default: 30px)
     */
    public updateGroupBounds(
        groupId: string,
        allNodes: NodeBase[],
        groupService: LogicGraphGroupService,
        padding: number = 30
    ): void {
        const group = groupService.getGroup(groupId);
        if (!group) {
            console.warn(`[GroupBoundsService] Group ${groupId} not found`);
            return;
        }
        
        const bounds = this.calculateBoundsFromNodes(group.nodeIds || [], allNodes, padding);
        if (!bounds) {
            console.warn(`[GroupBoundsService] No nodes found for group ${groupId}`);
            return;
        }
        
        groupService.updateGroup(groupId, bounds);
    }
    
    /**
     * Aktualisiert Bounds für alle Gruppen die den dragged Node enthalten
     * 
     * @param draggedNodeId - Canvas Node ID
     * @param allNodes - Alle Canvas Nodes
     * @param groupService - GroupService Instanz
     */
    public updateAffectedGroupBounds(
        draggedNodeId: string,
        allNodes: NodeBase[],
        groupService: LogicGraphGroupService
    ): void {
        const allGroups = groupService.getAllGroups();
        const affectedGroups = allGroups.filter(g => g.nodeIds?.includes(draggedNodeId));
        
        affectedGroups.forEach(group => {
            this.updateGroupBounds(group.id, allNodes, groupService);
        });
    }

    /**
     * Bounds-Berechnung für vereinfachte Knoten-Deskriptoren (z.B. aus LocalStorage)
     * Quelle der Wahrheit bleibt dieselbe Formel via getNodeDimensionsByCounts().
     */
    public calculateBoundsFromDescriptors(
        descriptors: Array<{ id: string; x: number; y: number; inputsCount: number; outputsCount: number }>,
        padding: number = 30
    ): { x: number; y: number; width: number; height: number } | null {
        if (!descriptors || descriptors.length === 0) {
            return null;
        }

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        descriptors.forEach(d => {
            const dims = getNodeDimensionsByCounts(d.inputsCount, d.outputsCount);
            
            minX = Math.min(minX, d.x);
            minY = Math.min(minY, d.y);
            maxX = Math.max(maxX, d.x + dims.width);
            maxY = Math.max(maxY, d.y + dims.height);
        });

        return {
            x: minX - padding,
            y: minY - 10, // Titelbar-Anschluss wie in calculateBoundsFromNodes
            width: (maxX - minX) + (padding * 2),
            height: (maxY - minY) + 10 + 80 // BUGFIX (2025-11-27): 80px Bottom-Padding (konsistent mit calculateBoundsFromNodes)
        };
    }
}
