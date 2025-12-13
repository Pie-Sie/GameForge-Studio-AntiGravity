/**
 * PHASE 4: SECTION COMPONENTS EXTRAKTION (2025-11-29)
 * 
 * Collapsible Section für Unloaded Groups (nur in LayerLibrary, nicht auf Canvas).
 * Zeigt Gruppen die noch nicht geladen sind mit Load-Button.
 * 
 * @module UnloadedGroupsSection
 * @phase 4
 * @risk LOW
 */

import React from 'react';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';
import { layersPanelStyles as styles } from '../styles/LayersPanelStyles';

// PHASE 4: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('SECTIONS');

/**
 * Props for UnloadedGroupsSection component
 */
export interface UnloadedGroupsSectionProps {
  /** Unloaded groups from LayerLibrary */
  unloadedGroups: LayerItem[];
  /** Collapsed state */
  collapsed: boolean;
  /** Toggle collapse callback */
  onToggleCollapse: () => void;
  /** Currently editing item ID */
  editingItemId: string | null;
  /** Current edited name value */
  editedName: string;
  /** Name change callback */
  onNameChange: (name: string) => void;
  /** Name save callback */
  onNameSave: () => void;
  /** Name cancel callback */
  onNameCancel: () => void;
  /** Item click callback */
  onItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
  /** Context menu callback */
  onContextMenu: (e: React.MouseEvent, id: string, type: 'group') => void;
  /** Load to canvas callback */
  onLoadToCanvas: (id: string) => void;
  /** Check if item is selected */
  isItemSelected: (id: string) => boolean;
}

/**
 * Unloaded Groups Section Component
 * 
 * **Features:**
 * - Collapsible section (▶/▼ toggle)
 * - Shows groups from LayerLibrary not on Canvas
 * - Inline name editing
 * - Load button (○ LIB)
 * - Selection support
 * - Context menu support
 * 
 * **ADP-v2.1 Compliance:**
 * - Debug-Logging: `window.LayersPanelDebug.isEnabled('SECTIONS')`
 * - data-testid attributes for E2E testing
 */
export const UnloadedGroupsSection: React.FC<UnloadedGroupsSectionProps> = ({
  unloadedGroups,
  collapsed,
  onToggleCollapse,
  editingItemId,
  editedName,
  onNameChange,
  onNameSave,
  onNameCancel,
  onItemClick,
  onContextMenu,
  onLoadToCanvas,
  isItemSelected
}) => {
  if (unloadedGroups.length === 0) {
    return null;
  }

  if (DEBUG) {
    console.log('[PHASE-4][SECTIONS] Unloaded Groups:', unloadedGroups.length, 'collapsed:', collapsed);
  }

  return (
    <div
      data-testid="unloaded-groups-section"
      style={{
        ...styles.groupItem,
        marginBottom: 8,
        backgroundColor: '#2a2a2d',
        borderColor: '#555'
      }}
    >
      <div
        data-testid="unloaded-groups-header"
        style={{ ...styles.groupHeader, cursor: 'pointer' }}
        onClick={onToggleCollapse}
      >
        <div style={{ ...styles.groupName, color: '#888' }}>
          <span style={{ marginRight: 6 }}>{collapsed ? '▶' : '▼'}</span>
          📁 Unloaded Groups ({unloadedGroups.length})
        </div>
      </div>
      {!collapsed && (
        <div style={styles.groupNodes}>
          {unloadedGroups.map(item => {
            const groupData = (item.metadata as any)?.groupData;
            const nodeCount = groupData?.nodeIds?.length || 0;
            const isSelected = isItemSelected(item.id);
            const isEditingThisGroup = editingItemId === item.id;

            return (
              <div
                key={item.id}
                data-testid="unloaded-group-item"
                data-group-id={item.id}
                style={{
                  ...styles.nodeItem,
                  ...(isSelected ? styles.nodeItemSelected : {}),
                  opacity: 0.7,
                  fontStyle: 'italic',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  gap: 8
                }}
                onClick={(e) => onItemClick(item.id, true, e)}
                onContextMenu={(e) => onContextMenu(e, item.id, 'group')}
              >
                {isEditingThisGroup ? (
                  <>
                    <span style={{ color: isSelected ? '#4caf50' : '#888' }}>
                      {isSelected ? '●' : '○'}
                    </span>
                    <input
                      type="text"
                      value={editedName}
                      onChange={(e) => onNameChange(e.target.value)}
                      onBlur={onNameSave}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onNameSave();
                        if (e.key === 'Escape') onNameCancel();
                      }}
                      autoFocus
                      style={{
                        flex: 1,
                        border: '1px solid #0e639c',
                        borderRadius: 3,
                        padding: '2px 4px',
                        backgroundColor: '#1e1e1e',
                        color: '#ddd',
                        fontSize: 11,
                        outline: 'none'
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <span style={{ fontSize: 10, color: '#888' }}>({nodeCount} nodes)</span>
                  </>
                ) : (
                  <span style={{ color: isSelected ? '#4caf50' : '#888', flex: 1 }} title={item.name}>
                    {isSelected ? '●' : '○'}{' '}
                    {item.name.length > 15 ? item.name.substring(0, 15) + '...' : item.name} ({nodeCount} nodes)
                  </span>
                )}
                <span
                  data-testid="unloaded-group-load-button"
                  style={{
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 3,
                    fontWeight: '600',
                    backgroundColor: '#555',
                    color: '#fff',
                    cursor: 'pointer'
                  }}
                  title="Click to load group to Canvas"
                  onClick={(e) => {
                    e.stopPropagation();
                    onLoadToCanvas(item.id);
                  }}
                >
                  ○ LIB
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UnloadedGroupsSection;
