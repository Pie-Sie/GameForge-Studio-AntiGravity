/**
 * PHASE 3: BADGE COMPONENTS EXTRAKTION (2025-11-29)
 * 
 * Status Badge für Gruppen.
 * Zeigt Member-Node Load Count (X/Y) und ermöglicht Group Load/Unload via Click.
 * 
 * @module GroupStatusBadge
 * @phase 3
 * @risk LOW
 */

import React from 'react';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';
import { isGroupMetadata } from '../../../services/logicgraph/types/LayerLibrary.types';

// PHASE 3: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('BADGES');

/**
 * Props for GroupStatusBadge component
 */
export interface GroupStatusBadgeProps {
  /** Group ID (can be Canvas ID or Layer Item ID) */
  groupId: string;
  /** All layer items (for LayerLibrary lookup) */
  layerItems: LayerItem[];
  /** Load callback for group */
  onLoad: (layerItemId: string) => void;
  /** Unload callback for group */
  onUnload: (layerItemId: string) => void;
}

/**
 * Status Badge Component for Groups
 * 
 * **Features:**
 * - Shows "ON" (green) when all members are loaded
 * - Shows "LIB" (gray) when group is in library (unloaded)
 * - Clickable to toggle group load/unload state
 * - Uses LayerLibrary as Source of Truth for nodeIds (PHASE 4 Strategy)
 * 
 * **Logic:**
 * 1. Strategy 1: LayerLibrary lookup for nodeIds (persistent)
 * 2. Strategy 2: Fallback to GroupService (canvas-loaded groups)
 * 3. Count loaded nodes via CanvasSessionService.isLoaded()
 * 
 * **ADP-v2.1 Compliance:**
 * - Debug-Logging: `window.LayersPanelDebug.isEnabled('BADGES')`
 * - data-testid attributes for E2E testing
 */
export const GroupStatusBadge: React.FC<GroupStatusBadgeProps> = ({
  groupId,
  layerItems,
  onLoad,
  onUnload
}) => {
  const canvasSession = CanvasSessionService.getInstance();
  const groupService = LogicGraphGroupService.getInstance();

  // BUGFIX LG-ARCH-4: Suche Gruppe in LayerLibrary ODER GroupService
  // BUGFIX PHASE 4: Nutze IMMER LayerLibrary als Source of Truth für nodeIds
  let nodeIds: string[] = [];
  let layerItem: LayerItem | undefined;

  // Strategy 1: LayerLibrary (persistente Gruppe - ALWAYS check first!)
  layerItem = layerItems.find(item => {
    if (item.type !== 'group') return false;
    // Match by direct ID
    if (item.id === groupId) return true;
    // Match by Canvas ID mapping
    const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
    if (canvasId === groupId) return true;
    // Match by original Canvas ID in metadata
    const origId = (item.metadata as any)?.originalCanvasId;
    if (origId === groupId) return true;
    return false;
  });

  if (layerItem && isGroupMetadata(layerItem.metadata)) {
    nodeIds = layerItem.metadata.groupData?.nodeIds || [];
  } else {
    // Strategy 2: Fallback to GroupService (Canvas-geladene Gruppe)
    const canvasGroup = groupService.getGroup(groupId);
    if (canvasGroup && canvasGroup.nodeIds && canvasGroup.nodeIds.length > 0) {
      nodeIds = canvasGroup.nodeIds;
    }
  }

  if (nodeIds.length === 0) {
    // Leere Gruppe - kein Badge
    return null;
  }

  // CRITICAL FIX: Count ONLY nodes that are BOTH marked as loaded AND have canvas mapping
  const loadedCount = nodeIds.filter(nodeId => {
    // nodeId can be Layer ID or Canvas ID
    // Try direct lookup first
    const hasDirectMapping = canvasSession.getCanvasIdForLayerItem(nodeId) !== null;
    if (canvasSession.isLoaded(nodeId) && hasDirectMapping) {
      return true;
    }

    // If not found, nodeId might be Canvas ID - reverse lookup Layer ID
    const layerIdForCanvas = canvasSession.getLayerIdForCanvasItem(nodeId);
    if (layerIdForCanvas) {
      const hasMapping = canvasSession.getCanvasIdForLayerItem(layerIdForCanvas) !== null;
      return canvasSession.isLoaded(layerIdForCanvas) && hasMapping;
    }

    return false;
  }).length;

  const totalCount = nodeIds.length;
  const allLoaded = loadedCount === totalCount;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (DEBUG) {
      console.log('[PHASE-3][BADGE] Group Toggle:', groupId, 'allLoaded:', allLoaded, 'count:', `${loadedCount}/${totalCount}`);
    }

    // PHASE 5 FIX: Badge click handler für Load/Unload Gruppe
    // CRITICAL: groupId kann Canvas ID oder Layer ID sein!
    if (allLoaded) {
      // Unload: Gruppe ist auf Canvas
      if (layerItem) {
        onUnload(layerItem.id);
      } else {
        // Fallback: groupId ist Canvas ID, finde Layer ID
        const layerId = canvasSession.getLayerIdForCanvasItem(groupId);
        if (layerId) {
          onUnload(layerId);
        }
      }
    } else {
      // Load: Gruppe ist in Library
      if (layerItem) {
        onLoad(layerItem.id);
      }
    }
  };

  return (
    <span
      data-testid="group-status-badge"
      data-group-id={groupId}
      data-loaded-count={loadedCount}
      data-total-count={totalCount}
      style={{
        fontSize: 9,
        padding: '2px 5px',
        borderRadius: 3,
        fontWeight: '600',
        backgroundColor: allLoaded ? '#4caf50' : '#555',
        color: '#fff',
        marginLeft: 6,
        boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
        display: 'inline-block',
        textTransform: 'uppercase',
        letterSpacing: '0.3px',
        cursor: 'pointer'
      }}
      title={allLoaded ? 'Click to unload group from Canvas' : 'Click to load group to Canvas'}
      onClick={handleToggle}
    >
      {allLoaded ? 'ON' : 'LIB'}
    </span>
  );
};

export default GroupStatusBadge;
