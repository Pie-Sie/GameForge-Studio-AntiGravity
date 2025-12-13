/**
 * useLayersPanelEvents - Event Subscriptions Manager für LayersPanel
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_HOOK_LAYERS_PANEL_EVENTS__?: boolean;
    __TRIGGER_HOOK_LAYERS_PANEL_EVENTS__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOOK_LAYERS_PANEL_EVENTS__ ?? (window as any).LayersPanelDebug?.isEnabled?.('EVENTS') ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Component Mount]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ useEffect() x5          │ → Subscribe to EventBus + Window events
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus Subscribe      │ → canvas:selection-changed, layer:item-*
 *   │                         │ → canvas:item-loaded/unloaded
 *   │                         │ → logicgraph:nodes-updated (debounced)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Window Subscribe        │ → logicgraph:group-locked
 *   │                         │ → logicgraph:groups-updated
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ Cleanup                 │ → Unsubscribe all, clear debounce timers
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Memory-Leak Prevention (subscriptionCount tracking)
 * - Debounced logicgraph:nodes-updated (100ms)
 * - Debug-Logging für EVERY subscription (ADP-v2.1)
 * 
 * Events Handled:
 * 1. canvas:selection-changed → trigger re-render
 * 2. layer:item-added → refresh layerItems state
 * 3. layer:item-removed → refresh layerItems state
 * 4. layer:item-updated → refresh + forceUpdate for badge
 * 5. canvas:item-loaded → refresh + forceUpdate
 * 6. canvas:item-unloaded → refresh + forceUpdate
 * 7. logicgraph:nodes-updated → debounced handler (100ms delay)
 * 8. logicgraph:groups-updated → window event for lock/hide icon sync
 * 9. logicgraph:group-locked → window event for lock icon state
 * 
 * @version 1.0.0 (2025-11-21)
 * @author GameForge Studio AI Architect
 */

import React from 'react';
import { EventBus } from '../../../ecs/EventBus';
import { LayerLibraryService } from '../../../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../../../services/logicgraph/CanvasSessionService';
import type { LayerItem } from '../../../services/logicgraph/types/LayerLibrary.types';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

// Register trigger callback
if (typeof window !== 'undefined') {
  DataflowServiceRegistry.registerTriggerCallback('hook-layers-panel-events', () => {
    console.log('[useLayersPanelEvents] 🎯 TRIGGERED - React Hook for event subscriptions');
  });
}

interface UseLayersPanelEventsProps {
    eventBus: EventBus;
    layerLibrary: LayerLibraryService;
    canvasSession: CanvasSessionService;
    onLayerItemsChange: (items: LayerItem[]) => void;
    onSelectionChange: (revision: number) => void;
    onLockRevisionChange: (revision: number) => void;
    forceUpdate: () => void;
}

/**
 * Custom Hook: Manages all event subscriptions for LayersPanel component.
 * 
 * Memory-Leak Prevention:
 * - Tracks subscription count via ref
 * - Logs cleanup on unmount
 * - Clears debounce timers in cleanup
 * 
 * @param props - Configuration for event handlers
 */
export function useLayersPanelEvents(props: UseLayersPanelEventsProps): void {
    const {
        eventBus,
        layerLibrary,
        canvasSession,
        onLayerItemsChange,
        onSelectionChange,
        onLockRevisionChange,
        forceUpdate
    } = props;

    // Memory-Leak Prevention: Track subscription count
    const subscriptionCountRef = React.useRef(0);

    // =========================================================================
    // EVENTBUS SUBSCRIPTIONS
    // =========================================================================

    // 1. canvas:selection-changed → Trigger re-render
    React.useEffect(() => {
        const handleSelectionChanged = () => {
            // Event log deaktiviert - Feature stabil
            onSelectionChange(Date.now()); // Trigger re-render via revision bump
        };

        eventBus.subscribe('canvas:selection-changed', handleSelectionChanged);
        subscriptionCountRef.current++;

        return () => {
            eventBus.unsubscribe('canvas:selection-changed', handleSelectionChanged);
            subscriptionCountRef.current--;
        };
    }, [eventBus, onSelectionChange]);

    // 2-6. layer:item-* and canvas:item-* events → Refresh layerItems state
    React.useEffect(() => {
        const handleLayerItemAdded = (payload: { item: LayerItem }) => {
            // Event log removed - feature stable
            onLayerItemsChange(layerLibrary.getAllItems());
        };

        const handleLayerItemRemoved = (payload: { itemId: string }) => {
            // Event log removed - feature stable
            onLayerItemsChange(layerLibrary.getAllItems());
        };

        const handleLayerItemUpdated = (payload: { item: LayerItem }) => {
            // Event log removed - feature stable
            onLayerItemsChange(layerLibrary.getAllItems());
            forceUpdate(); // PHASE 5 FIX: Force re-render to update badge status
        };

        const handleCanvasItemLoaded = (payload?: { layerItemId?: string, canvasId?: string }) => {
            // Event log removed - feature stable
            onLayerItemsChange(layerLibrary.getAllItems());
            forceUpdate(); // BUGFIX: Force re-render to update badges and node status
        };

        const handleCanvasItemUnloaded = (payload?: { layerItemId?: string }) => {
            // Event log removed - feature stable
            const items = layerLibrary.getAllItems();
            onLayerItemsChange(items);

            // PHASE 5 FIX: Rely on setLayerItems() + parent re-render with updated nodes prop
            // forceUpdate() intentionally NOT called here (comment from original code)
        };

        eventBus.subscribe('layer:item-added', handleLayerItemAdded);
        eventBus.subscribe('layer:item-removed', handleLayerItemRemoved);
        eventBus.subscribe('layer:item-updated', handleLayerItemUpdated);
        eventBus.subscribe('canvas:item-loaded', handleCanvasItemLoaded);
        eventBus.subscribe('canvas:item-unloaded', handleCanvasItemUnloaded);
        subscriptionCountRef.current += 5;

        return () => {
            eventBus.unsubscribe('layer:item-added', handleLayerItemAdded);
            eventBus.unsubscribe('layer:item-removed', handleLayerItemRemoved);
            eventBus.unsubscribe('layer:item-updated', handleLayerItemUpdated);
            eventBus.unsubscribe('canvas:item-loaded', handleCanvasItemLoaded);
            eventBus.unsubscribe('canvas:item-unloaded', handleCanvasItemUnloaded);
            subscriptionCountRef.current -= 5;
        };
    }, [eventBus, layerLibrary, canvasSession, onLayerItemsChange, forceUpdate]);

    // 7. logicgraph:nodes-updated → Debounced handler (100ms delay)
    React.useEffect(() => {
        let debounceTimer: NodeJS.Timeout | null = null;

        const handleNodesUpdated = () => {
            // Event log removed - feature stable
            // Debounce: Max 1 update per 100ms (prevents infinite loop)
            if (debounceTimer) {
                clearTimeout(debounceTimer);
            }
            debounceTimer = setTimeout(() => {
                forceUpdate();
                debounceTimer = null;
            }, 100);
        };

        eventBus.subscribe('logicgraph:nodes-updated', handleNodesUpdated);
        subscriptionCountRef.current++;

        return () => {
            if (debounceTimer) clearTimeout(debounceTimer);
            eventBus.unsubscribe('logicgraph:nodes-updated', handleNodesUpdated);
            subscriptionCountRef.current--;
        };
    }, [eventBus, forceUpdate]);

    // =========================================================================
    // WINDOW EVENT SUBSCRIPTIONS
    // =========================================================================

    // 8. logicgraph:group-locked → Window event for lock icon state
    React.useEffect(() => {
        const handleLockChange = () => {
            // Event log removed - feature stable
            onLockRevisionChange(Date.now()); // Trigger re-render to update lock icons
        };

        window.addEventListener('logicgraph:group-locked', handleLockChange);
        subscriptionCountRef.current++;

        return () => {
            window.removeEventListener('logicgraph:group-locked', handleLockChange);
            subscriptionCountRef.current--;
        };
    }, [onLockRevisionChange]);

    // 9. logicgraph:groups-updated → Window event for hide/show icon sync
    // BUGFIX: Removed duplicate listener (lines 418-425 in LayersPanel.tsx)
    // KEPT: First occurrence (lines 407-415) with correct comment
    React.useEffect(() => {
        const handleGroupsUpdated = () => {
            // Event log removed - feature stable (prevents 40+ logs per action)
            onLockRevisionChange(Date.now()); // Trigger re-render to update icons
        };

        window.addEventListener('logicgraph:groups-updated', handleGroupsUpdated);
        subscriptionCountRef.current++;

        return () => {
            window.removeEventListener('logicgraph:groups-updated', handleGroupsUpdated);
            subscriptionCountRef.current--;
        };
    }, [onLockRevisionChange]);

    // =========================================================================
    // CLEANUP LOGGING (Memory-Leak Prevention)
    // =========================================================================

    React.useEffect(() => {
        return () => {
            if (DEBUG && subscriptionCountRef.current !== 0) {
                console.warn('[LayersPanelEvents] ⚠️ Memory Leak Warning: subscriptionCount not zero on unmount!', subscriptionCountRef.current);
            }
        };
    }, []);
}
