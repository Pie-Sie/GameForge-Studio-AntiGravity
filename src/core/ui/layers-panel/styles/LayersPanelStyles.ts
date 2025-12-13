/**
 * PHASE 1: STYLES EXTRAKTION (2025-11-29)
 * 
 * Extrahierte CSS-Properties für LayersPanel UI.
 * Vorher: 1980 Zeilen (LayersPanel.tsx Monolith)
 * Nachher: ~100 Zeilen hier + ~1880 Zeilen in LayersPanel.tsx
 * 
 * @module LayersPanelStyles
 * @phase 1
 * @risk LOW
 */

import React from 'react';

// PHASE 1: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('STYLES');
if (DEBUG) {
  console.log('[PHASE-1][STYLES] Loaded LayersPanelStyles');
}

/**
 * Complete style definitions for LayersPanel UI components
 */
export const layersPanelStyles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: '#252526',
  },
  header: {
    padding: '12px 16px',
    backgroundColor: '#2d2d30',
    borderBottom: '1px solid #3e3e42',
    color: '#ddd',
    fontWeight: 600,
    fontSize: '14px',
  },
  list: {
    flex: 1,
    overflow: 'auto',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  empty: {
    color: '#888',
    fontSize: '12px',
    padding: '8px',
  },
  groupItem: {
    border: '1px solid #3e3e42',
    borderRadius: '6px',
    padding: '10px',
    backgroundColor: '#2a2a2a',
  },
  groupHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  groupName: {
    fontWeight: 600,
    color: '#ddd',
    fontSize: '13px',
  },
  groupMeta: {
    color: '#bbb',
    fontSize: '11px',
    marginTop: 6,
  },
  groupNodes: {
    marginTop: 8,
    paddingLeft: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    color: '#ccc',
    fontSize: '11px',
  },
  nodeItem: {
    paddingTop: 2,
    paddingBottom: 2,
    paddingLeft: 0,
    paddingRight: 0,
  },
  nodeItemSelected: {
    backgroundColor: '#0e639c',
    paddingTop: 2,
    paddingBottom: 2,
    paddingLeft: 4,
    paddingRight: 4,
    borderRadius: 3,
  },
  groupItemSelected: {
    backgroundColor: '#1e3a5f',
    border: '1px solid #0e639c',
  },
  groupItemDropZone: {
    border: '1px dashed #4ade80',
  },
  footer: {
    padding: '12px 16px',
    backgroundColor: '#2d2d30',
    borderTop: '1px solid #3e3e42',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  grpButton: {
    backgroundColor: '#0e639c',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
  iconBtn: {
    backgroundColor: '#3a3a3d',
    color: '#fff',
    border: '1px solid #4a4a4e',
    borderRadius: 4,
    cursor: 'pointer',
    padding: '4px 6px',
    fontSize: 11,
  },
  deleteBtn: {
    backgroundColor: '#a10000',
    color: '#fff',
    border: '1px solid #6a0000',
    borderRadius: 4,
    cursor: 'pointer',
    padding: '4px 6px',
    fontSize: 11,
  },
  // PHASE LG-ARCH-3: Context Menu Styles
  contextMenuItem: {
    padding: '8px 16px',
    cursor: 'pointer',
    color: '#ddd',
    fontSize: 13,
    backgroundColor: 'transparent',
  },
  contextMenuItemHover: {
    backgroundColor: '#3a3a3d',
  },
};
