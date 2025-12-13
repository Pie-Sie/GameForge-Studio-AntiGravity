/**
 * PHASE 3: BADGE COMPONENTS EXTRAKTION (2025-11-29)
 * 
 * Clickable Status Badge für Layer Items (Nodes).
 * Zeigt Load-Status (ON/LIB) und ermöglicht Toggle via Click.
 * 
 * @module LayerStatusBadge
 * @phase 3
 * @risk LOW
 */

import React from 'react';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';

// PHASE 3: Debug-Logging (ADP-v2.1 konform)
const DEBUG = typeof window !== 'undefined' && window.LayersPanelDebug?.isEnabled('BADGES');

/**
 * Props for LayerStatusBadge component
 */
export interface LayerStatusBadgeProps {
  /** Layer Item ID (persistent ID from LayerLibrary) */
  layerItemId: string;
  /** Toggle callback for Load/Unload action */
  onToggle: (layerItemId: string, isLoaded: boolean) => void;
}

/**
 * Status Badge Component for Layer Items (Nodes)
 * 
 * **Features:**
 * - Shows "✓ ON" (green) when loaded on canvas
 * - Shows "○ LIB" (gray) when only in library
 * - Clickable to toggle load/unload state
 * 
 * **ADP-v2.1 Compliance:**
 * - Debug-Logging: `window.LayersPanelDebug.isEnabled('BADGES')`
 * - data-testid attributes for E2E testing
 */
export const LayerStatusBadge: React.FC<LayerStatusBadgeProps> = ({
  layerItemId,
  onToggle
}) => {
  const canvasSession = CanvasSessionService.getInstance();
  
  // CRITICAL FIX: Badge should show "ON" ONLY if item is BOTH:
  // 1. Marked as loaded (not in unloadedRegistry) AND
  // 2. Actually on canvas (has canvas mapping)
  const hasCanvasMapping = canvasSession.getCanvasIdForLayerItem(layerItemId) !== null;
  const isMarkedAsLoaded = canvasSession.isLoaded(layerItemId);
  const isLoaded = isMarkedAsLoaded && hasCanvasMapping;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (DEBUG) {
      console.log('[PHASE-3][BADGE] Toggle:', layerItemId, 'current:', isLoaded, '→ new:', !isLoaded);
    }
    
    onToggle(layerItemId, isLoaded);
  };

  return (
    <span
      data-testid="layer-status-badge"
      data-status={isLoaded ? 'loaded' : 'unloaded'}
      data-item-id={layerItemId}
      data-clickable="true"
      style={{
        fontSize: 10,
        padding: '2px 6px',
        borderRadius: 3,
        fontWeight: '600',
        backgroundColor: isLoaded ? '#4caf50' : '#555',
        color: '#fff',
        marginLeft: 8,
        boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
        display: 'inline-block',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        cursor: 'pointer'
      }}
      title={isLoaded ? 'Click to unload from Canvas' : 'Click to load to Canvas'}
      onClick={handleToggle}
    >
      {isLoaded ? '✓ ON' : '○ LIB'}
    </span>
  );
};

export default LayerStatusBadge;
