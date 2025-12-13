/**
 * PHASE 4: SECTION COMPONENTS EXTRAKTION (2025-11-29)
 * 
 * Collapsible Section für Ungrouped Nodes (Nodes die zu keiner Gruppe gehören).
 * Zeigt Nodes mit Load/Unload Status + Load ALL / Unload ALL Button.
 * 
 * @module UngroupedNodesSection
 * @phase 4
 * @risk LOW
 */

import React from 'react';
import { NodeBase } from '../../../graph/NodeBase';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';
import { layersPanelStyles as styles } from '../styles/LayersPanelStyles';
import { LayerStatusBadge } from './LayerStatusBadge';

// PHASE 4: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('SECTIONS');

/**
 * Props for UngroupedNodesSection component
 */
export interface UngroupedNodesSectionProps {
  /** Ungrouped node IDs (Canvas IDs or Layer IDs) */
  ungroupedNodeIds: string[];
  /** All nodes from Canvas */
  nodes: NodeBase[];
  /** All layer items from LayerLibrary */
  layerItems: LayerItem[];
  /** Collapsed state */
  collapsed: boolean;
  /** Toggle collapse callback */
  onToggleCollapse: () => void;
  /** Item click callback */
  onItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
  /** Context menu callback */
  onContextMenu: (e: React.MouseEvent, id: string, type: 'node') => void;
  /** Load to canvas callback */
  onLoadToCanvas: (id: string) => void;
  /** Unload from canvas callback */
  onUnloadFromCanvas: (id: string) => void;
  /** Check if item is selected */
  isItemSelected: (id: string) => boolean;
  /** Node drag start callback */
  onNodeDragStart: (id: string, e: React.DragEvent) => void;
  /** Drag end callback */
  onDragEnd: () => void;
  /** Force update callback for parent re-render */
  forceUpdate: () => void;
  
  // Future: Virtualization support (TODO für später - nicht jetzt implementieren)
  /** Threshold for enabling virtualization (default: 100) */
  virtualizeThreshold?: number;
  /** Item height for virtualization (default: 32px) */
  itemHeight?: number;
}

/**
 * Ungrouped Nodes Section Component
 * 
 * **Features:**
 * - Collapsible section (▶/▼ toggle)
 * - Shows ungrouped nodes (not in any group)
 * - Load/Unload status badges
 * - LOAD ALL / UNLOAD ALL button
 * - Selection support
 * - Drag & Drop support (loaded nodes only)
 * - Context menu support
 * 
 * **PHASE 5 FIX:**
 * - Uses CanvasSessionService.isLoaded() for accurate load state
 * - Supports both Canvas IDs and Layer IDs
 * 
 * **Future Enhancement (TODO):**
 * - Virtualization mit react-window (bei > 100 Nodes)
 * - itemHeight prop für feste Höhe (32px default)
 * 
 * **ADP-v2.1 Compliance:**
 * - Debug-Logging: `window.LayersPanelDebug.isEnabled('SECTIONS')`
 * - data-testid attributes for E2E testing
 */
export const UngroupedNodesSection: React.FC<UngroupedNodesSectionProps> = ({
  ungroupedNodeIds,
  nodes,
  layerItems,
  collapsed,
  onToggleCollapse,
  onItemClick,
  onContextMenu,
  onLoadToCanvas,
  onUnloadFromCanvas,
  isItemSelected,
  onNodeDragStart,
  onDragEnd,
  forceUpdate,
  virtualizeThreshold = 100,
  itemHeight = 32
}) => {
  const canvasSession = CanvasSessionService.getInstance();

  if (ungroupedNodeIds.length === 0) {
    return null;
  }

  // CRITICAL FIX: Count ONLY nodes that are BOTH marked as loaded AND on canvas
  const loadedCount = ungroupedNodeIds.filter(id => {
    const layerId = canvasSession.getLayerIdForCanvasItem(id) || id;
    const hasMapping = canvasSession.getCanvasIdForLayerItem(layerId) !== null;
    return canvasSession.isLoaded(layerId) && hasMapping;
  }).length;
  const allLoaded = loadedCount === ungroupedNodeIds.length;

  if (DEBUG) {
    console.log('[PHASE-4][SECTIONS] Ungrouped Nodes:', ungroupedNodeIds.length, 'loaded:', loadedCount, 'collapsed:', collapsed);
  }

  const handleLoadAll = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (allLoaded) {
      // UNLOAD ALL: Remove all ungrouped nodes from canvas
      ungroupedNodeIds.forEach(id => {
        // id kann Canvas-ID oder Layer-ID sein
        let layerItemId = canvasSession.getLayerIdForCanvasItem(id);

        // Fallback: Suche direkt nach Layer Item
        if (!layerItemId) {
          const layerItem = layerItems.find(item => {
            if (item.id === id) return true;
            const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
            return canvasId === id;
          });
          if (layerItem) {
            layerItemId = layerItem.id;
          }
        }

        if (layerItemId) {
          onUnloadFromCanvas(layerItemId);
        }
      });
      forceUpdate();
    } else {
      // LOAD ALL: Load all unloaded ungrouped nodes
      const unloadedNodeIds = ungroupedNodeIds.filter(id => {
        const layerId = canvasSession.getLayerIdForCanvasItem(id) || id;
        return !canvasSession.isLoaded(layerId);
      });
      unloadedNodeIds.forEach(id => {
        const layerItem = layerItems.find(item => {
          if (item.id === id) return true;
          const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
          return canvasId === id;
        });
        if (layerItem) {
          onLoadToCanvas(layerItem.id);
        }
      });
    }
  };

  return (
    <div
      data-testid="ungrouped-nodes-section"
      style={{ ...styles.groupItem, marginBottom: 8 }}
    >
      <div
        data-testid="ungrouped-nodes-header"
        style={{ ...styles.groupHeader, cursor: 'pointer' }}
        onClick={onToggleCollapse}
      >
        <div style={styles.groupName}>
          <span style={{ marginRight: 6 }}>{collapsed ? '▶' : '▼'}</span>
          📦 Ungrouped Nodes
        </div>
      </div>
      <div style={styles.groupMeta}>
        Nodes: {ungroupedNodeIds.length} (Loaded: {loadedCount})
        <button
          data-testid="ungrouped-nodes-load-all-button"
          onClick={handleLoadAll}
          style={{
            marginLeft: 8,
            padding: '2px 6px',
            fontSize: 9,
            backgroundColor: allLoaded ? '#f44336' : '#4caf50',
            color: '#fff',
            border: 'none',
            borderRadius: 3,
            cursor: 'pointer',
            fontWeight: '600'
          }}
          title={allLoaded ? 'Alle ungrouped Nodes vom Canvas entfernen' : 'Alle ungrouped Nodes auf Canvas laden'}
        >
          {allLoaded ? 'UNLOAD ALL' : 'LOAD ALL'}
        </button>
      </div>
      {!collapsed && (
        <div style={styles.groupNodes}>
          {ungroupedNodeIds.map(id => {
            // PHASE LG-ARCH-4: Support both Canvas nodes and Layer-only items
            const canvasNode = nodes.find(node => node.id === id);
            const layerItem = layerItems.find(item => {
              // Match by direct ID or by canvas mapping
              if (item.id === id) return true;
              const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
              return canvasId === id;
            });

            // Determine display properties
            let displayName: string;
            let isLoaded: boolean;
            let layerItemId: string | null;
            let isHidden = false;

            if (canvasNode) {
              // Node is on Canvas
              // Preference order: name > type > constructor name > id
              displayName =
                (canvasNode as any).name ||
                (canvasNode as any).type ||
                canvasNode.constructor?.name?.replace('Node', '') ||
                `Node ${id.substring(0, 6)}`;
              layerItemId = canvasSession.getLayerIdForCanvasItem(id);
              // CRITICAL FIX: isLoaded = marked as loaded AND has canvas mapping
              const hasMapping = canvasSession.getCanvasIdForLayerItem(layerItemId || id) !== null;
              isLoaded = layerItemId ? (canvasSession.isLoaded(layerItemId) && hasMapping) : false;
              isHidden = (canvasNode as any)?.hidden || false;
            } else if (layerItem) {
              // Node is only in LayerLibrary (not on canvas)
              // Preference order: name > metadata.nodeType > id
              displayName =
                layerItem.name ||
                (layerItem.metadata as any)?.nodeType?.replace('Node', '') ||
                `Unloaded ${id.substring(0, 6)}`;
              layerItemId = layerItem.id;
              // CRITICAL FIX: Library-only nodes are NOT loaded (no canvas mapping)
              const hasMapping = canvasSession.getCanvasIdForLayerItem(layerItem.id) !== null;
              isLoaded = canvasSession.isLoaded(layerItem.id) && hasMapping;
            } else {
              // Fallback - should not happen
              return null;
            }

            // BUGFIX PHASE 4: Use consistent ID for selection (Canvas ID wenn geladen, sonst Layer ID)
            const selectionId = isLoaded && canvasNode ? canvasNode.id : layerItemId || id;
            const isSelected = isItemSelected(selectionId);

            return (
              <div
                key={id}
                data-testid="ungrouped-node-item"
                data-node-id={id}
                style={{
                  ...styles.nodeItem,
                  ...(isSelected ? styles.nodeItemSelected : {}),
                  opacity: isLoaded ? 1 : 0.6,
                  fontStyle: isLoaded ? 'normal' : 'italic',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  height: itemHeight // Future: Für Virtualisierung
                }}
                onClick={(e) => onItemClick(selectionId, false, e)}
                onContextMenu={(e) => onContextMenu(e, layerItemId || id, 'node')}
                draggable={isLoaded}
                onDragStart={isLoaded ? (e) => onNodeDragStart(id, e) : undefined}
                onDragEnd={onDragEnd}
                title={isLoaded ? 'On Canvas - Right-click for options' : 'In Library (unloaded) - Right-click to load'}
              >
                <span style={{ color: isLoaded ? '#4caf50' : '#888' }}>
                  {isLoaded ? '●' : '○'} {displayName}
                </span>
                {/* PHASE 3: Status Badge Component */}
                {layerItemId && (
                  <LayerStatusBadge
                    layerItemId={layerItemId}
                    onToggle={(id, currentlyLoaded) => {
                      if (currentlyLoaded) {
                        onUnloadFromCanvas(id);
                      } else {
                        onLoadToCanvas(id);
                      }
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UngroupedNodesSection;
