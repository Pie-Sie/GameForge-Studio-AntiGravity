/**
 * groupBoundsCalculator.ts - Group Bounding Box Berechnung
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GROUP_BOUNDS_CALCULATOR__?: boolean;
    __TRIGGER_GROUP_BOUNDS_CALCULATOR__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GROUP_BOUNDS_CALCULATOR__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Node Drag End / Group Update]
 *          │
 *          ▼
 *   ┌─────────────────────────────────┐
 *   │ recalculateAffectedGroupBounds()│ → nodeId → findet alle betroffenen Gruppen
 *   └──────────┬──────────────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ recalculateGroupBounds()│ → groupId, nodes → berechnet min/max → updateGroup()
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Berechnet Bounding Box aus Member-Node Positionen
 * - Konsistentes Padding (30px) matching Ctrl+G
 * - Titlebar-Gap-Fix für direkten Anschluss
 */

import { LogicGraphGroupService } from '../services/logicgraph/LogicGraphGroupService';
import { NodeBase } from '../graph/NodeBase';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('group-bounds-calculator', () => {
    console.log('[groupBoundsCalculator] 🎯 TRIGGERED - Utility module loaded, constants:', { NODE_WIDTH, NODE_HEIGHT });
});

const NODE_WIDTH = 200;
const NODE_HEIGHT = 80; // Approximation

export function recalculateGroupBounds(
    groupId: string,
    nodes: NodeBase[],
    groupService: LogicGraphGroupService,
    padding: number = 30 // FIX BUG (2025-11-20): Match Ctrl+G padding (was 20, now 30 for consistency)
): void {
    const group = groupService.getGroup(groupId);
    if (!group || !group.nodeIds || group.nodeIds.length === 0) {
        return; // Keine Nodes in Gruppe → kein Update
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let foundAny = false;

    group.nodeIds.forEach(nodeId => {
        const node = nodes.find(n => n.id === nodeId);
        if (node) {
            foundAny = true;
            minX = Math.min(minX, node.x);
            minY = Math.min(minY, node.y);
            maxX = Math.max(maxX, node.x + NODE_WIDTH);
            maxY = Math.max(maxY, node.y + NODE_HEIGHT);
        }
    });

    if (!foundAny) {
        // Alle Nodes entfernt oder nicht gefunden → Gruppe bleibt bestehen aber leer
        return;
    }

    // BUGFIX PHASE 5 (2025-11-27): Titelbar + Padding Logik FINAL
    // User Anforderung:
    // - Titelbar schließt DIREKT an Rahmen an (kein Abstand)
    // - Oben 10px Padding (zwischen Rahmen-Top und Nodes)
    // - Unten 30px Padding (zwischen Nodes und Rahmen-Bottom)
    //
    // LogicGraphGroups.tsx Line 229: Titelbar Center bei g.y - 20 (Rect: y=-12, height=22)
    // → Titelbar Top bei: (g.y - 20) - 12 = g.y - 32
    // → Titelbar Bottom bei: (g.y - 20) + 10 = g.y - 10
    // → Rahmen muss bei g.y - 10 beginnen (damit Titelbar direkt anschließt)
    // → Nodes bei minY, mit 10px Padding: g.y - 10 + 10 = g.y = minY
    // → g.y = minY → Rahmen beginnt bei minY - 10
    const TOP_PADDING = 10;      // Abstand zwischen Rahmen-Top und erster Node
    const BOTTOM_PADDING = 30;   // Abstand zwischen letzter Node und Rahmen-Bottom
    const TITLEBAR_GAP_FIX = 10; // Rahmen muss 10px höher beginnen damit Titelbar anschließt
    
    // Update group bounds
    groupService.updateGroup(groupId, {
        x: minX - padding,
        y: minY - TOP_PADDING - TITLEBAR_GAP_FIX, // Rahmen bei minY - 20 (Titelbar-Bottom bei minY - 10)
        width: (maxX - minX) + (padding * 2),
        height: (maxY - minY) + TOP_PADDING + BOTTOM_PADDING + TITLEBAR_GAP_FIX, // 10+nodes+30+10
    });
}

/**
 * Recalculate bounds for all groups that contain the dragged node.
 * Wird aufgerufen nach jedem Node-Drag-Ende, um alle betroffenen Gruppen zu aktualisieren.
 */
export function recalculateAffectedGroupBounds(
    draggedNodeId: string,
    nodes: NodeBase[],
    groupService: LogicGraphGroupService
): void {
    const allGroups = groupService.getAllGroups();
    const affectedGroups = allGroups.filter(g => g.nodeIds?.includes(draggedNodeId));

    affectedGroups.forEach(group => {
        recalculateGroupBounds(group.id, nodes, groupService);
    });
}
