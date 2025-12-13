/**
 * PHASE 2: CONTEXT MENU EXTRAKTION (2025-11-29)
 * 
 * Fixed-Position Context Menu für LayersPanel.
 * Zeigt Load/Unload/Rename/Delete/Ungroup Optionen je nach Item-Typ und Status.
 * 
 * @module LayerContextMenu
 * @phase 2
 * @risk LOW
 */

import React from 'react';
import { layersPanelStyles as styles } from '../styles/LayersPanelStyles';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';

// PHASE 2: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('CONTEXT_MENU');

/**
 * Props for LayerContextMenu component
 */
export interface LayerContextMenuProps {
  /** Visibility state of context menu */
  visible: boolean;
  /** X coordinate for menu positioning */
  x: number;
  /** Y coordinate for menu positioning */
  y: number;
  /** ID of the item the menu is opened for */
  itemId: string | null;
  /** Type of item (node or group) */
  itemType: 'node' | 'group' | null;
  /** Whether the item is currently loaded on canvas */
  isLoaded: boolean;
  /** Action handler callback */
  onAction: (action: 'load' | 'unload' | 'rename' | 'delete' | 'ungroup-dissolve') => void;
  /** Close menu callback */
  onClose: () => void;
  /** Force update callback for parent re-render */
  forceUpdate: () => void;
}

/**
 * Context Menu Component for LayersPanel
 * 
 * **Features:**
 * - Load/Unload toggle based on item status
 * - Rename option (always available)
 * - Ungroup from parent (for nodes in groups)
 * - Ungroup & dissolve (for groups)
 * - Delete option (danger style)
 * 
 * **ADP-v2.1 Compliance:**
 * - Debug-Logging: `window.LayersPanelDebug.isEnabled('CONTEXT_MENU')`
 * - data-testid attributes for E2E testing
 * - Error-Boundary ready (no state, pure render)
 */
export const LayerContextMenu: React.FC<LayerContextMenuProps> = ({
  visible,
  x,
  y,
  itemId,
  itemType,
  isLoaded,
  onAction,
  onClose,
  forceUpdate
}) => {
  if (!visible || !itemId) return null;

  const groupService = LogicGraphGroupService.getInstance();
  const canvasSession = CanvasSessionService.getInstance();

  const handleAction = (action: 'load' | 'unload' | 'rename' | 'delete' | 'ungroup-dissolve') => {
    if (DEBUG) {
      console.log('[PHASE-2][CONTEXT_MENU] Action triggered:', action, 'itemId:', itemId, 'itemType:', itemType);
    }
    onAction(action);
  };

  // Calculate parent group for "Ungroup from" option (nodes only)
  let parentGroup: { id: string; name: string } | null = null;
  if (itemType === 'node' && isLoaded) {
    const canvasId = canvasSession.getCanvasIdForLayerItem(itemId) || itemId;
    const parentGroupData = groupService.getAllGroups().find(g => g.nodeIds?.includes(canvasId));
    if (parentGroupData) {
      parentGroup = { id: parentGroupData.id, name: parentGroupData.name };
    }
  }

  return (
    <div
      data-testid="layer-context-menu"
      style={{
        position: 'fixed',
        left: x,
        top: Math.min(y, window.innerHeight - 180), // BUGFIX: Prevent menu from being cut off at bottom
        backgroundColor: '#2d2d30',
        border: '1px solid #3e3e42',
        borderRadius: 6,
        boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
        zIndex: 9999,
        minWidth: 160,
        padding: '4px 0',
        paddingBottom: '8px' // BUGFIX: Extra padding for last item
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Load/Unload Toggle */}
      {!isLoaded && (
        <div
          data-testid="context-menu-item-load"
          style={{ ...styles.contextMenuItem as any, cursor: 'pointer' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          onClick={() => handleAction('load')}
        >
          ▶ Add to Canvas
        </div>
      )}
      {isLoaded && (
        <div
          data-testid="context-menu-item-unload"
          style={{ ...styles.contextMenuItem as any, cursor: 'pointer' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          onClick={() => handleAction('unload')}
        >
          ⏏ Remove from Canvas
        </div>
      )}

      <div style={{ borderBottom: '1px solid #3e3e42', margin: '4px 0' }} />

      {/* Rename - Only for Groups, NOT for ungrouped nodes */}
      {itemType === 'group' && (
        <div
          data-testid="context-menu-item-rename"
          style={{ ...styles.contextMenuItem as any, cursor: 'pointer' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          onClick={() => handleAction('rename')}
        >
          ✏️ Rename
        </div>
      )}

      {/* Ungroup from Parent (Nodes in Groups only) */}
      {parentGroup && (
        <div
          data-testid="context-menu-item-ungroup-from-parent"
          style={{ ...styles.contextMenuItem as any, cursor: 'pointer' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          onClick={() => {
            if (DEBUG) {
              console.log('[PHASE-2][CONTEXT_MENU] Ungroup from parent:', parentGroup.name);
            }
            const canvasId = canvasSession.getCanvasIdForLayerItem(itemId) || itemId;
            groupService.removeNodeFromGroup(canvasId, parentGroup.id);
            onClose();
            forceUpdate();
          }}
        >
          📤 Ungroup from "{parentGroup.name}"
        </div>
      )}

      {/* Ungroup & Dissolve (Groups only) */}
      {itemType === 'group' && (
        <div
          data-testid="context-menu-item-ungroup-dissolve"
          style={{ ...styles.contextMenuItem as any, cursor: 'pointer' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          onClick={() => handleAction('ungroup-dissolve')}
        >
          📤 Ungroup (keep Nodes)
        </div>
      )}

      <div style={{ borderBottom: '1px solid #3e3e42', margin: '4px 0' }} />

      {/* Delete (Danger) */}
      <div
        data-testid="context-menu-item-delete"
        style={{ ...styles.contextMenuItem as any, color: '#f44336', cursor: 'pointer' }}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3d')}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        onClick={() => handleAction('delete')}
      >
        🗑️ PERMANENT Delete {itemType === 'group' ? '(+Child Nodes)' : '(Panel)'}
      </div>
    </div>
  );
};

export default LayerContextMenu;
