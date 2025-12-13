﻿/**
 * LayersPanel
 * DATAFLOW DEBUG: layers-panel
 */
import React, { useRef, useEffect } from 'react';
import { DataflowServiceRegistry } from './admin/dataflow-debugging/DataflowServiceRegistry';
import { NodeBase } from '../graph/NodeBase';
import { LogicGraphGroupService } from '../services/logicgraph/LogicGraphGroupService';
import { EventBus } from '../ecs/EventBus';
import { LayerLibraryService } from '../services/logicgraph/LayerLibraryService';
import { CanvasSessionService } from '../services/logicgraph/CanvasSessionService';
import { LogicGraphSelectionService } from '../services/logicgraph/LogicGraphSelectionService';
import type { LayerItem, NodeMetadata, GroupMetadata } from '../services/logicgraph/types/LayerLibrary.types';
import { isNodeMetadata, isGroupMetadata } from '../services/logicgraph/types/LayerLibrary.types';
// PHASE 0: Debug Infrastructure (2025-11-29)
import './layers-panel/debug/LayersPanelDebugRegistry'; // Side-Effect Import fÃ¼r globale Registrierung
// PHASE 5: Event Hooks Extraction (2025-11-21)
import { useLayersPanelEvents } from './layers-panel/hooks/useLayersPanelEvents';
// PHASE 6: Selection Hook Extraction (2025-11-29)
import { useLayersPanelSelection } from './layers-panel/hooks/useLayersPanelSelection';
// PHASE 7: Handler Extraction (2025-11-29)
import { useLayersPanelHandlers } from './layers-panel/hooks/useLayersPanelHandlers';
import { ghostGroupProbe } from '../debug/GhostGroupProbe';
// PHASE 8: Context Provider (2025-11-29)
import { LayersPanelProvider, useLayersPanelContext } from './layers-panel/context';
// PHASE 1: Styles Extraktion (2025-11-29)
import { layersPanelStyles as styles } from './layers-panel/styles/LayersPanelStyles';
// PHASE 2: Context Menu Extraktion (2025-11-29)
import { LayerContextMenu } from './layers-panel/components';
// PHASE 3: Badge Components Extraktion (2025-11-29)
import { LayerStatusBadge, GroupStatusBadge } from './layers-panel/components';
// User Session Service for user-specific project IDs
import { userSessionService } from '../services/UserSessionService';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('layers-panel', () => {
    console.log('[LayersPanel] 🎯 MODULE-LEVEL TRIGGERED');
});
// PHASE 4: Section Components Extraktion (2025-11-29)
import { SectionErrorBoundary, UnloadedGroupsSection, UngroupedNodesSection } from './layers-panel/components';
// PHASE 9: Group Rendering Component (2025-11-29)
import { LayerGroupSection } from './layers-panel/components';

interface Group {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
    note?: string;
    hidden?: boolean;
    parentId?: string;
    nodeIds?: string[]; // Static Container Model: Node membership array
}

interface LayersPanelProps {
    groups: Group[];
    nodes: NodeBase[];
    onDeleteGroup: (groupId: string) => void;
    onShowGroup: (groupId: string) => void;
    onHideGroup: (groupId: string) => void;
    projectId: string | null;
}

// PHASE LG-ARCH-3: Context Menu State
interface ContextMenuState {
    visible: boolean;
    x: number;
    y: number;
    itemId: string | null;
    itemType: 'node' | 'group' | null;
    isLoaded: boolean;
}

const LayersPanel: React.FC<LayersPanelProps> = ({ groups, nodes, onDeleteGroup, onShowGroup, onHideGroup, projectId }) => {

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;

        DataflowServiceRegistry.registerTriggerCallback('layers-panel', () => {
            console.log('[LayersPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                projectId,
                groupCount: groups.length,
                nodeCount: nodes.length
            });
        });
    }, []);

    // PHASE LG-ARCH-3: Services initialisieren
    const layerLibrary = LayerLibraryService.getInstance();
    const canvasSession = CanvasSessionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();
    const eventBus = EventBus.getInstance(); // BUG-LG-022 FIX: Declare once at component level

    // CRITICAL FIX: Initialize LayerLibraryService before using it
    // Force re-render trigger state
    const [, forceUpdate] = React.useReducer(x => x + 1, 0);

    // PHASE LG-ARCH-3: Layer Library Items State (PrimÃ¤re Datenquelle)
    const [layerItems, setLayerItems] = React.useState<LayerItem[]>([]);

    // PHASE LG-ARCH-3: Context Menu State
    const [contextMenu, setContextMenu] = React.useState<ContextMenuState>({
        visible: false,
        x: 0,
        y: 0,
        itemId: null,
        itemType: null,
        isLoaded: false
    });

    // PHASE 5: Inline Name Edit State
    const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
    const [editedName, setEditedName] = React.useState<string>(''); // BUGFIX (2025-11-27): Default '' verhindert uncontrolled â†’ controlled Warning

    // BUG-LG-022 FIX: Use LogicGraphSelectionService instead of local state!
    // CRITICAL: Must be declared BEFORE useEffect that references it!
    const selectionService = LogicGraphSelectionService.getInstance();
    const [selectionRevision, setSelectionRevision] = React.useState(0); // Trigger re-render on selection change
    const [draggedNodeId, setDraggedNodeId] = React.useState<string | null>(null);
    const [draggedGroupId, setDraggedGroupId] = React.useState<string | null>(null);

    // AUTO-QA Tests fÃ¼r Phase 0-9 deaktiviert (2025-11-29)
    // Alle Phasen erfolgreich validiert - Tests nicht mehr benÃ¶tigt

    React.useEffect(() => {
        const projectId = userSessionService.getLogicGraphProjectId();

        layerLibrary.initialize(projectId).then(() => {
            // PHASE LG-ARCH-3: Load Layer Items as primary data source
            const items = layerLibrary.getAllItems();
            setLayerItems(items);

            // DEBUG_PROBE: Vollständig deaktiviert - verursacht Ghost-Nodes beim Editor-Wechsel
            // ghostGroupProbe.logGroups(items, canvasSession);
            // ghostGroupProbe.startAutoSwitch();

            // DEBUG: Console output for validation
            items.forEach(item => {
                const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
            });

            forceUpdate(); // Trigger re-render after initialization
        }).catch(err => {
        });

        // PHASE 5: Event Hooks Extraction - Replaced with useLayersPanelEvents() call below
        // Original lines: 270-380 (canvas:selection-changed + layer/canvas events + logicgraph:nodes-updated)
    }, []);

    // BUG FIX: Re-render when nodes prop changes (demo nodes added after mount)
    React.useEffect(() => {
        forceUpdate();
    }, [nodes.length]);

    // FEATURE 5 (2025-11-20): Groups collapsed by default
    // User: "im layer sind die Gruppen standart zugeklappt"
    const [collapsedGroups, setCollapsedGroups] = React.useState<Set<string>>(new Set());

    // BUG 3 FIX: Force update when lock state changes
    const [lockRevision, setLockRevision] = React.useState(0);

    // PHASE 5: Centralized Event Subscriptions (EventBus + Window Events)
    // Replaces 4x useEffect blocks (canvas:selection-changed, layer/canvas events, logicgraph:nodes-updated, window events)
    // BUGFIX: Removed duplicate logicgraph:groups-updated listener (was subscribed twice â†’ memory leak risk)
    useLayersPanelEvents({
        eventBus: EventBus.getInstance(),
        layerLibrary,
        canvasSession,
        onLayerItemsChange: setLayerItems,
        onSelectionChange: setSelectionRevision,
        onLockRevisionChange: setLockRevision,
        forceUpdate
    });

    // Auto-collapse new groups when they are created
    React.useEffect(() => {
        // BUGFIX (2025-12-10): Filter out temp selection group from auto-collapse logic
        const currentGroupIds = new Set(groups.filter(g => g.id !== '__temp_selection_group__').map(g => g.id));
        const newGroupIds = Array.from(currentGroupIds).filter(id => !collapsedGroups.has(id));

        if (newGroupIds.length > 0) {
            setCollapsedGroups(prev => {
                const updated = new Set(prev);
                newGroupIds.forEach(id => updated.add(id));
                return updated;
            });
        }
    }, [groups]);

    const [lockDragActive, setLockDragActive] = React.useState(false);
    const containerRef = React.useRef<HTMLDivElement>(null);

    // Click outside to deselect
    React.useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                selectionService.clearSelection();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // PHASE 5: Lock/Groups window events moved to useLayersPanelEvents hook
    // (logicgraph:group-locked, logicgraph:groups-updated)

    // PHASE 6: handleItemClick moved to useLayersPanelSelection hook (below, after unloadedGroups/ungroupedNodeIds)
    // OLD handleItemClick function (Lines 354-512) REMOVED - now in useLayersPanelSelection.ts (240 lines)
    // Includes: buildSelectableIdsList, Ctrl/Shift/Normal Click logic, EventBus notifications

    // Handle grouping selected groups (create parent group)
    const handleGroupSelected = () => {
        const selectedGroupIds = getSelectedItems().filter(id => groups.some(g => g.id === id));
        if (selectedGroupIds.length < 2) return;
        window.dispatchEvent(new CustomEvent('layer:group-groups', { detail: { groupIds: selectedGroupIds } }));
        selectionService.clearSelection();
    };

    // Toggle group collapse
    const handleToggleCollapse = (groupId: string, e: React.MouseEvent) => {
        e.stopPropagation();

        // LayersPanel tree collapse/expand (UI only, NOT logic graph collapse!)
        setCollapsedGroups(prev => {
            const newSet = new Set(prev);
            if (newSet.has(groupId)) {
                newSet.delete(groupId);
            } else {
                newSet.add(groupId);
            }
            return newSet;
        });
    };

    // Lock drag handlers (paint-style toggle)
    const handleLockMouseDown = (groupId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setLockDragActive(true);
        window.dispatchEvent(new CustomEvent('layer:toggle-lock', { detail: { groupId } }));
    };

    const handleLockMouseEnter = (groupId: string) => {
        if (lockDragActive) {
            window.dispatchEvent(new CustomEvent('layer:toggle-lock', { detail: { groupId } }));
        }
    };

    React.useEffect(() => {
        const handleMouseUp = () => setLockDragActive(false);
        document.addEventListener('mouseup', handleMouseUp);
        return () => document.removeEventListener('mouseup', handleMouseUp);
    }, []);

    // Drag & Drop handlers
    const handleNodeDragStart = (nodeId: string, e: React.DragEvent) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('layer:node', nodeId);
        setDraggedNodeId(nodeId);
    };

    const handleGroupDragStart = (groupId: string, e: React.DragEvent) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('layer:group', groupId);
        setDraggedGroupId(groupId);
    };

    const handleGroupDragOver = (groupId: string, e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleGroupDrop = (targetGroupId: string, e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const nodeId = e.dataTransfer.getData('layer:node');
        const groupId = e.dataTransfer.getData('layer:group');

        if (nodeId && nodeId !== targetGroupId) {
            window.dispatchEvent(new CustomEvent('layer:node-dropped-to-group', { detail: { nodeId, groupId: targetGroupId } }));
        } else if (groupId && groupId !== targetGroupId) {
            // Group dropped into another group -> set parentId
            window.dispatchEvent(new CustomEvent('layer:group-dropped-to-group', { detail: { childGroupId: groupId, parentGroupId: targetGroupId } }));
        }

        setDraggedNodeId(null);
        setDraggedGroupId(null);
    };

    const handleDragEnd = () => {
        setDraggedNodeId(null);
        setDraggedGroupId(null);
    };

    const handleCanvasDrop = (e: React.DragEvent) => {
        const groupId = e.dataTransfer.getData('layer:group');
        if (groupId) {
            // Group dropped to canvas -> remove parentId
            window.dispatchEvent(new CustomEvent('layer:group-dropped-to-canvas', { detail: { groupId } }));
        }
    };

    // PHASE LG-ARCH-3: Context Menu Handler (remains inline - depends on setContextMenu)
    const handleContextMenu = (e: React.MouseEvent, itemId: string, itemType: 'node' | 'group') => {
        e.preventDefault();
        e.stopPropagation();

        // BUG #1 FIX: Wenn Item NICHT selektiert ist, füge es zur Selektion hinzu
        // Verhindert: RMB auf nicht-selektiertem Item ignoriert die aktuelle Multi-Selektion
        if (!isItemSelected(itemId)) {
            // KRITISCHER FIX: Nicht handleItemClick mit fake event aufrufen!
            // Das event hätte keine stopPropagation() Methode.
            // Stattdessen: Direct manipulation der Selection über SelectionService
            const isGroup = itemType === 'group';
            if (isGroup) {
                selectionService.selectGroup(itemId);
            } else {
                selectionService.selectNode(itemId);
            }
            forceUpdate();
        }

        // Check if it's a Layer Item ID or Canvas Node ID
        const layerItemId = canvasSession.getLayerIdForCanvasItem(itemId);
        // BUG-CM-001 FIX: Fallback zu itemId wenn kein Mapping existiert (für unloaded items)
        const isLoaded = layerItemId ? canvasSession.isLoaded(layerItemId) : canvasSession.isLoaded(itemId);

        setContextMenu({
            visible: true,
            x: e.clientX,
            y: e.clientY,
            itemId,
            itemType,
            isLoaded
        });
    };

    const handleCloseContextMenu = () => {
        setContextMenu(prev => ({ ...prev, visible: false }));
    };

    // Close context menu on click outside
    React.useEffect(() => {
        const handleClick = () => handleCloseContextMenu();
        if (contextMenu.visible) {
            document.addEventListener('click', handleClick);
            return () => document.removeEventListener('click', handleClick);
        }
    }, [contextMenu.visible]);



    const getNodeBounds = (node: NodeBase) => {
        const PORT_RADIUS = 8;
        const PORT_MARGIN_Y = 20;
        const HEADER_HEIGHT = 30;
        const nodeWidth = 200;
        // CRITICAL FIX: Safe access - inputs/outputs might be undefined
        const inputsCount = node.inputs?.size || 0;
        const outputsCount = node.outputs?.size || 0;
        const rows = Math.max(inputsCount, outputsCount);
        const nodeHeight = HEADER_HEIGHT + rows * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
        return { x: node.x || 0, y: node.y || 0, width: nodeWidth, height: nodeHeight };
    };

    // PHASE 6: Centralized Selection Logic (Multi-Select, Range-Select, Single-Select)
    // CRITICAL: Hook MUST be called BEFORE useMemo blocks to avoid React Hook order violation!
    // Replaces handleItemClick function + helper functions (getSelectedItems, isItemSelected, getSelectionCount)
    // NOTE: Hook calculates unloadedGroups/ungroupedNodeIds internally to avoid circular dependency
    const {
        handleItemClick,
        getSelectedItems,
        isItemSelected,
        getSelectionCount,
        lastSelectedId
    } = useLayersPanelSelection({
        groups,
        nodes,
        layerItems,
        canvasSession,
        layerLibrary,
        eventBus: EventBus.getInstance()
    });

    // PHASE 7: Handler Extraction (2025-11-29)
    // CRITICAL: Hook MUST be called AFTER useLayersPanelSelection to access getSelectedItems, isItemSelected, getSelectionCount
    // Alle Action Handlers extrahiert in useLayersPanelHandlers Hook (~320 lines extracted)
    const {
        handleLoadToCanvas,
        handleUnloadFromCanvas,
        handleContextMenuAction,
        handleNameSave: handleNameSaveFromHook,
        handleNameCancel: handleNameCancelFromHook
    } = useLayersPanelHandlers({
        layerLibrary,
        canvasSession,
        groupService,
        selectionService,
        eventBus: EventBus.getInstance(),
        layerItems,
        nodes,
        contextMenu,
        setEditingItemId,
        setEditedName,
        onCloseContextMenu: handleCloseContextMenu,
        getSelectedItems,
        getSelectionCount,
        isItemSelected,
        forceUpdate
    });

    // Wrapper fÃ¼r handleNameSave (Hook erwartet 4 Parameter)
    const handleNameSave = () => {
        handleNameSaveFromHook(editingItemId, editedName, setEditingItemId, setEditedName);
    };

    const handleNameCancel = () => {
        handleNameCancelFromHook(setEditingItemId, setEditedName);
    };

    // PHASE LG-ARCH-4 FIX: Compute ungrouped nodes from BOTH canvas AND layer library
    // Use useMemo to avoid recalculating on every render
    // BUGFIX: Also check LayerLibrary groups (not just loaded Canvas groups) to prevent
    // nodes showing as "ungrouped" after F5 when their parent group is not yet loaded
    const ungroupedNodeIds = React.useMemo(() => {
        // Step 1: Collect all node IDs that are in any group (Canvas OR LayerLibrary)
        const groupedNodeIds = new Set<string>();

        // 1a: From loaded Canvas groups
        groups.forEach(g => {
            if (g.id === '__temp_selection_group__') return; // BUGFIX (2025-12-10): Ignore temp group
            const nodeIds = (g as any).nodeIds || [];
            nodeIds.forEach((id: string) => groupedNodeIds.add(id));
        });

        // 1b: From LayerLibrary groups (including unloaded groups!)
        // This ensures nodes don't show as "ungrouped" when their parent group is not loaded yet
        layerItems.filter(item => item.type === 'group').forEach(item => {
            if (isGroupMetadata(item.metadata)) {
                const groupData = item.metadata.groupData;
                // Add both LayerItem IDs and Canvas IDs
                (groupData.nodeIds || []).forEach((nodeId: string) => groupedNodeIds.add(nodeId));
                (groupData.canvasNodeIds || []).forEach((nodeId: string) => groupedNodeIds.add(nodeId));
            }
        });

        // Step 2: Build unified list of ungrouped nodes (Canvas + LayerLibrary)
        const result: string[] = [];
        const seenIds = new Set<string>();

        // 2a: Canvas nodes that are not in any group
        // FIX 52: PrÃ¼fe BEIDE IDs - Canvas-ID UND Layer-ID
        nodes.forEach(n => {
            const layerId = canvasSession.getLayerIdForCanvasItem(n.id);
            // Node ist "grouped" wenn Canvas-ID ODER Layer-ID in groupedNodeIds ist
            const isGrouped = groupedNodeIds.has(n.id) || (layerId && groupedNodeIds.has(layerId));

            if (!isGrouped) {
                result.push(n.id);
                seenIds.add(n.id);
                // GHOST-NODE FIX: Track BOTH IDs to prevent duplicates in Step 2b
                if (layerId) seenIds.add(layerId);
            }
        });

        // 2b: LayerLibrary items that are NOT on canvas and not in any group
        layerItems.filter(item => item.type === 'node').forEach(item => {
            // GHOST-NODE FIX: Skip if this LayerItem is already represented on canvas
            // Check BOTH Layer-ID and Canvas-ID in seenIds
            if (seenIds.has(item.id)) return;

            const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
            if (canvasId && seenIds.has(canvasId)) return;

            // Skip if already added or in a group
            if (groupedNodeIds.has(item.id) || (canvasId && groupedNodeIds.has(canvasId))) return;

            // BUGFIX LG-ARCH-4: Skip legacy/migrated nodes (they have legacyId property or name starts with "Migrated:")
            // These are old nodes from deprecated storage and should not appear in the UI
            if (item.name && item.name.startsWith('Migrated:')) return;
            if (item.metadata && 'properties' in item.metadata) {
                const properties = (item.metadata as any).properties;
                if (properties && properties.legacyId) return;
            }

            result.push(item.id);
            seenIds.add(item.id);
        });

        return result;
    }, [groups, nodes, layerItems, canvasSession]);

    // PHASE LG-ARCH-4: Compute unloaded groups from LayerLibrary
    const unloadedGroups = React.useMemo(() => {
        const loadedGroupIds = new Set(groups.map(g => g.id));

        // Get all group LayerItems that are NOT currently loaded on canvas
        return layerItems
            .filter(item => item.type === 'group')
            .filter(item => {
                // Check if this group is already on canvas
                const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
                if (canvasId && loadedGroupIds.has(canvasId)) return false;

                // Also check by LayerItem ID directly
                if (loadedGroupIds.has(item.id)) return false;

                return true;
            });
    }, [groups, layerItems, canvasSession]);

    // State for collapsing sections
    const [ungroupedCollapsed, setUngroupedCollapsed] = React.useState(true);
    const [unloadedGroupsCollapsed, setUnloadedGroupsCollapsed] = React.useState(true); // FEATURE: Unloaded Groups collapsible

    return (
        <div
            ref={containerRef}
            style={styles.container}
            data-testid="layers-panel-container"
            data-selection-count={getSelectionCount()}
            data-last-selected={lastSelectedId || 'none'}
        >
            <div style={styles.header}>Layers (Gruppen)</div>
            <div style={styles.list}>
                {/* PHASE 4: Unloaded Groups Section Component */}
                <SectionErrorBoundary sectionName="Unloaded Groups">
                    <UnloadedGroupsSection
                        unloadedGroups={unloadedGroups}
                        collapsed={unloadedGroupsCollapsed}
                        onToggleCollapse={() => setUnloadedGroupsCollapsed(!unloadedGroupsCollapsed)}
                        editingItemId={editingItemId}
                        editedName={editedName}
                        onNameChange={setEditedName}
                        onNameSave={handleNameSave}
                        onNameCancel={handleNameCancel}
                        onItemClick={handleItemClick}
                        onContextMenu={handleContextMenu}
                        onLoadToCanvas={handleLoadToCanvas}
                        isItemSelected={isItemSelected}
                    />
                </SectionErrorBoundary>

                {/* PHASE 4: Ungrouped Nodes Section Component */}
                <SectionErrorBoundary sectionName="Ungrouped Nodes">
                    <UngroupedNodesSection
                        ungroupedNodeIds={ungroupedNodeIds}
                        nodes={nodes}
                        layerItems={layerItems}
                        collapsed={ungroupedCollapsed}
                        onToggleCollapse={() => setUngroupedCollapsed(!ungroupedCollapsed)}
                        onItemClick={handleItemClick}
                        onContextMenu={handleContextMenu}
                        onLoadToCanvas={handleLoadToCanvas}
                        onUnloadFromCanvas={handleUnloadFromCanvas}
                        isItemSelected={isItemSelected}
                        onNodeDragStart={handleNodeDragStart}
                        onDragEnd={handleDragEnd}
                        forceUpdate={forceUpdate}
                    />
                </SectionErrorBoundary>

                {groups.length === 0 && nodes.length === 0 && unloadedGroups.length === 0 && (
                    <div style={styles.empty}>Keine Gruppen vorhanden</div>
                )}
                {/* PHASE 9: Group Rendering via LayerGroupSection Component */}
                {groups.filter(g => !g.parentId && g.id !== '__temp_selection_group__').map(g => (
                    <React.Fragment key={g.id}>
                        <SectionErrorBoundary sectionName={`Group: ${g.name}`}>
                            <LayerGroupSection
                                group={g}
                                depth={0}
                                childGroups={groups.filter(c => c.parentId === g.id)}
                                allGroups={groups}
                                nodes={nodes}
                                layerItems={layerItems}
                                groupService={groupService}
                                canvasSession={canvasSession}
                                layerLibrary={layerLibrary}
                                eventBus={EventBus.getInstance()}
                                collapsedGroups={collapsedGroups}
                                draggedNodeId={draggedNodeId}
                                draggedGroupId={draggedGroupId}
                                editingItemId={editingItemId}
                                editedName={editedName}
                                isItemSelected={isItemSelected}
                                selectionService={selectionService}
                                handleItemClick={handleItemClick}
                                handleToggleCollapse={handleToggleCollapse}
                                handleContextMenu={handleContextMenu}
                                handleGroupDragStart={handleGroupDragStart}
                                handleGroupDragOver={handleGroupDragOver}
                                handleGroupDrop={handleGroupDrop}
                                handleNodeDragStart={handleNodeDragStart}
                                handleDragEnd={handleDragEnd}
                                handleLockMouseDown={handleLockMouseDown}
                                handleLockMouseEnter={handleLockMouseEnter}
                                onShowGroup={onShowGroup}
                                onHideGroup={onHideGroup}
                                handleLoadToCanvas={handleLoadToCanvas}
                                handleUnloadFromCanvas={handleUnloadFromCanvas}
                                setEditedName={setEditedName}
                                handleNameSave={handleNameSave}
                                handleNameCancel={handleNameCancel}
                                forceUpdate={forceUpdate}
                                setLockRevision={setLockRevision}
                            />
                        </SectionErrorBoundary>
                    </React.Fragment>
                ))}
            </div>

            {/* Footer with GRP button - only for 2+ selected GROUPS */}
            {(() => {
                const selectedGroupIds = getSelectedItems().filter(id => groups.some(g => g.id === id));
                return selectedGroupIds.length >= 2 && (
                    <div style={styles.footer}>
                        <button
                            style={styles.grpButton as any}
                            onClick={handleGroupSelected}
                            title="Erstelle Parent-Gruppe fÃ¼r ausgewÃ¤hlte Gruppen"
                        >
                            ðŸ“¦ GRP ({selectedGroupIds.length} Groups)
                        </button>
                    </div>
                );
            })()}

            {/* PHASE 2: Context Menu Component (2025-11-29) */}
            <LayerContextMenu
                visible={contextMenu.visible}
                x={contextMenu.x}
                y={contextMenu.y}
                itemId={contextMenu.itemId}
                itemType={contextMenu.itemType}
                isLoaded={contextMenu.isLoaded}
                onAction={handleContextMenuAction}
                onClose={handleCloseContextMenu}
                forceUpdate={forceUpdate}
            />
        </div>
    );
};

export default LayersPanel;
