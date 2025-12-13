/**
 * LayerGroupSection.tsx
 * 
 * Phase 9: Extrahierte Komponente für rekursive Gruppen-Hierarchie Rendering.
 * Ersetzt die inline renderGroup Funktion in LayersPanel.tsx.
 * 
 * Features:
 * - Lock/Unlock Icon (paint-style drag)
 * - Show/Hide Icon
 * - Inline Name Edit
 * - Status Badge
 * - Collapse/Expand Arrow
 * - Ungroup Button
 * - Nested Child Groups (recursive)
 * - Direct Nodes List (loaded + unloaded)
 * 
 * @created 2025-11-29
 * @phase 9
 */

import React from 'react';
import { Group } from '../../logic-graph/types';
import { NodeBase } from '../../logic-graph/types';
import { LayerItem } from '../../types/LayerItem';
import { GroupStatusBadge } from './GroupStatusBadge';
import { layersPanelStyles as styles } from '../styles/LayersPanelStyles';

// Debug flag - enable via window.LayersPanelDebug.enable('GROUPS')
const DEBUG = typeof window !== 'undefined' && (window as any).LayersPanelDebug?.isEnabled?.('GROUPS');

/**
 * Props interface for LayerGroupSection component
 */
export interface LayerGroupSectionProps {
    // Group data
    group: Group;
    depth: number;
    childGroups: Group[];
    allGroups: Group[];  // For recursive rendering
    
    // Nodes data
    nodes: NodeBase[];
    layerItems: LayerItem[];
    
    // Services
    groupService: any;
    canvasSession: any;
    layerLibrary: any;
    eventBus: any;
    
    // State
    collapsedGroups: Set<string>;
    draggedNodeId: string | null;
    draggedGroupId: string | null;
    editingItemId: string | null;
    editedName: string;
    
    // Selection
    isItemSelected: (id: string) => boolean;
    selectionService: any;
    
    // Handlers
    handleItemClick: (id: string, isGroup: boolean, e: React.MouseEvent) => void;
    handleToggleCollapse: (groupId: string, e: React.MouseEvent) => void;
    handleContextMenu: (e: React.MouseEvent, id: string, type: 'group' | 'node') => void;
    handleGroupDragStart: (groupId: string, e: React.DragEvent) => void;
    handleGroupDragOver: (groupId: string, e: React.DragEvent) => void;
    handleGroupDrop: (groupId: string, e: React.DragEvent) => void;
    handleNodeDragStart: (nodeId: string, e: React.DragEvent) => void;
    handleDragEnd: () => void;
    handleLockMouseDown: (groupId: string, e: React.MouseEvent) => void;
    handleLockMouseEnter: (groupId: string) => void;
    onShowGroup: (groupId: string) => void;
    onHideGroup: (groupId: string) => void;
    handleLoadToCanvas: (layerItemId: string) => void;
    handleUnloadFromCanvas: (layerItemId: string) => void;
    setEditedName: (name: string) => void;
    handleNameSave: () => void;
    handleNameCancel: () => void;
    forceUpdate: () => void;
    setLockRevision: React.Dispatch<React.SetStateAction<number>>;
}

/**
 * LayerGroupSection - Rekursive Komponente für Gruppen-Hierarchie
 */
export const LayerGroupSection: React.FC<LayerGroupSectionProps> = ({
    group: g,
    depth,
    childGroups,
    allGroups,
    nodes,
    layerItems,
    groupService,
    canvasSession,
    layerLibrary,
    eventBus,
    collapsedGroups,
    draggedNodeId,
    draggedGroupId,
    editingItemId,
    editedName,
    isItemSelected,
    selectionService,
    handleItemClick,
    handleToggleCollapse,
    handleContextMenu,
    handleGroupDragStart,
    handleGroupDragOver,
    handleGroupDrop,
    handleNodeDragStart,
    handleDragEnd,
    handleLockMouseDown,
    handleLockMouseEnter,
    onShowGroup,
    onHideGroup,
    handleLoadToCanvas,
    handleUnloadFromCanvas,
    setEditedName,
    handleNameSave,
    handleNameCancel,
    forceUpdate,
    setLockRevision
}) => {
    // Get child groups for this group
    const children = childGroups;
    
    // CRITICAL FIX: Use g.nodeIds array (Static Container Model!)
    const groupNodeIds = (g as any).nodeIds || [];
    
    // Filter out nodes that belong to child groups
    const childNodeIds = new Set<string>();
    children.forEach(child => {
        const childIds = (child as any).nodeIds || [];
        childIds.forEach((id: string) => childNodeIds.add(id));
    });
    
    const directNodes = groupNodeIds.filter((id: string) => !childNodeIds.has(id));
    
    const isGroupSelected = isItemSelected(g.id);
    const isDragTarget = draggedNodeId !== null || draggedGroupId !== null;
    const isCollapsed = collapsedGroups.has(g.id);
    const isHidden = groupService.getGroup(g.id)?.hidden || false;
    
    // PHASE 5: Get LayerItem ID for inline edit
    const groupLayerItemId = canvasSession.getLayerIdForCanvasItem(g.id);
    const isEditingThisGroup = groupLayerItemId && editingItemId === groupLayerItemId;
    
    // Debug logging
    if (DEBUG) {
        console.log('[PHASE-9][GROUPS] Render:', {
            groupId: g.id,
            groupName: g.name,
            depth,
            childCount: children.length,
            nodeCount: directNodes.length,
            isCollapsed,
            isSelected: isGroupSelected
        });
    }
    
    return (
        <div 
            key={g.id}
            data-testid="layer-group-section"
            data-group-id={g.id}
            data-depth={depth}
            data-collapsed={isCollapsed}
            data-selected={isGroupSelected}
        >
            <div 
                style={{
                    ...styles.groupItem, 
                    marginLeft: depth * 16,
                    ...(isGroupSelected ? styles.groupItemSelected : {}),
                    ...(isDragTarget ? styles.groupItemDropZone : {}),
                    ...(isHidden ? { opacity: 0.5, fontStyle: 'italic', border: '1px solid #666' } : {})
                }}
                draggable
                onClick={(e) => handleItemClick(g.id, true, e)}
                onDragStart={(e) => handleGroupDragStart(g.id, e)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleGroupDragOver(g.id, e)}
                onDrop={(e) => handleGroupDrop(g.id, e)}
                onContextMenu={(e) => handleContextMenu(e, g.id, 'group')}
                title={isHidden ? 'Hidden Group - Drag & Drop to restore or click eye icon' : 'Right-click for options'}
            >
                <div style={styles.groupHeader}>
                    <div style={{display:'flex', alignItems:'center', gap:6, flex:1}}>
                        {/* Lock Icon */}
                        <span 
                            data-testid="lock-icon"
                            data-locked={(() => {
                                const liveGroup = groupService.getGroup(g.id);
                                return (liveGroup as any)?.locked || false;
                            })()}
                            onMouseDown={(e) => handleLockMouseDown(g.id, e)}
                            onMouseEnter={() => handleLockMouseEnter(g.id)}
                            style={{cursor: 'pointer', fontSize: 12, userSelect: 'none'}}
                            title="Lock/Unlock (LMB+Drag)"
                        >
                            {(() => {
                                const liveGroup = groupService.getGroup(g.id);
                                return (liveGroup as any)?.locked ? '🔒' : '🔓';
                            })()}
                        </span>
                        
                        {/* Show/Hide Icon */}
                        <span 
                            style={{cursor: 'pointer', fontSize: 10}}
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                const liveGroup = groupService.getGroup(g.id);
                                const isCurrentlyHidden = liveGroup?.hidden || false;
                                
                                if (isCurrentlyHidden) {
                                    onShowGroup(g.id);
                                } else {
                                    onHideGroup(g.id);
                                }
                                
                                setTimeout(() => setLockRevision(prev => prev + 1), 50);
                            }}
                            title={(() => {
                                const liveGroup = groupService.getGroup(g.id);
                                return liveGroup?.hidden ? 'Einblenden' : 'Ausblenden';
                            })()}
                        >
                            {(() => {
                                const liveGroup = groupService.getGroup(g.id);
                                return liveGroup?.hidden ? '👁‍🗨' : '👁';
                            })()}
                        </span>
                        
                        {/* Group Name (inline edit or display) */}
                        {isEditingThisGroup ? (
                            <input 
                                type="text"
                                value={editedName}
                                onChange={(e) => setEditedName(e.target.value)}
                                onBlur={handleNameSave}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleNameSave();
                                    if (e.key === 'Escape') handleNameCancel();
                                }}
                                autoFocus
                                style={{
                                    ...styles.groupName,
                                    flex: 1,
                                    border: '1px solid #0e639c',
                                    borderRadius: 3,
                                    padding: '2px 4px',
                                    backgroundColor: '#1e1e1e',
                                    outline: 'none'
                                }}
                                onClick={(e) => e.stopPropagation()}
                            />
                        ) : (
                            <span 
                                data-testid="group-name"
                                style={{...styles.groupName, cursor: 'grab', flex: 1}} 
                                onClick={(e) => handleItemClick(g.id, true, e)}
                                title={g.name}
                            >
                                {depth > 0 && '↳ '}{g.name.length > 15 ? g.name.substring(0, 15) + '...' : g.name}
                            </span>
                        )}
                        
                        {/* Status Badge */}
                        <GroupStatusBadge
                            groupId={g.id}
                            layerItems={layerItems}
                            onLoad={handleLoadToCanvas}
                            onUnload={handleUnloadFromCanvas}
                        />
                        
                        {/* Collapse Arrow */}
                        <span 
                            data-testid="collapse-arrow"
                            data-collapsed={isCollapsed}
                            onClick={(e) => { e.stopPropagation(); handleToggleCollapse(g.id, e); }} 
                            style={{cursor: 'pointer', fontSize: 10}}
                        >
                            {isCollapsed ? '▶' : '▼'}
                        </span>
                    </div>
                    
                    {/* Ungroup Button */}
                    <div style={{display:'flex', gap:2}}>
                        <button 
                            style={{...styles.deleteBtn as any, fontSize: 9, padding: '2px 4px'}} 
                            onClick={(e) => { 
                                e.stopPropagation();
                                
                                // BUG-LG-021 FIX: Execute ungroup logic DIRECTLY
                                const canvasId = g.id;
                                const layerItemId = canvasSession.getLayerIdForCanvasItem(canvasId);
                                
                                if (layerItemId) {
                                    const groupToUngroup = groupService.getGroup(canvasId);
                                    
                                    if (groupToUngroup) {
                                        if (DEBUG) {
                                            console.log(`[PHASE-9][GROUPS] Ungrouping "${groupToUngroup.name}":`, {
                                                groupId: canvasId,
                                                layerItemId,
                                                nodeCount: groupToUngroup.nodeIds?.length || 0
                                            });
                                        }
                                        
                                        const nodeIds = groupService.getNodeIdsInGroup(canvasId);
                                        
                                        nodeIds.forEach((nodeId: string) => {
                                            groupService.removeNodeFromGroup(nodeId, canvasId);
                                        });
                                        
                                        groupService.deleteGroup(canvasId, true);
                                        layerLibrary.removeItem(layerItemId);
                                        
                                        eventBus.publish('logicgraph:groups-updated', { 
                                            groups: groupService.getAllGroups() 
                                        });
                                        
                                        forceUpdate();
                                    }
                                }
                            }}
                            title="Gruppe auflösen (Nodes bleiben)"
                        >
                            🗑️
                        </button>
                    </div>
                </div>
                
                {/* Group Meta Info */}
                <div style={styles.groupMeta}>Direct Nodes: {directNodes.length} | Children: {children.length}</div>
                
                {/* Direct Nodes List */}
                {!isCollapsed && directNodes.length > 0 && (
                    <div style={styles.groupNodes}>
                        {directNodes.map(nodeIdInGroup => {
                            const canvasNode = nodes.find(node => node.id === nodeIdInGroup);
                            
                            let layerItem = layerItems.find(item => {
                                const canvasId = canvasSession.getCanvasIdForLayerItem(item.id);
                                if (canvasId === nodeIdInGroup) return true;
                                
                                const metadata = item.metadata as any;
                                if (metadata?.originalCanvasId === nodeIdInGroup) return true;
                                if (metadata?.properties?.originalId === nodeIdInGroup) return true;
                                if (item.id === nodeIdInGroup) return true;
                                
                                return false;
                            });
                            
                            let displayName: string;
                            let isLoaded: boolean;
                            let layerItemId: string | null = null;
                            
                            if (canvasNode) {
                                displayName = canvasNode.constructor?.name?.replace('Node', '') || (canvasNode as any).type || nodeIdInGroup.substring(0, 8);
                                isLoaded = true;
                                layerItemId = canvasSession.getLayerIdForCanvasItem(nodeIdInGroup);
                            } else if (layerItem) {
                                displayName = layerItem.name || (layerItem.metadata as any)?.nodeType?.replace('Node', '') || nodeIdInGroup.substring(0, 8);
                                isLoaded = false;
                                layerItemId = layerItem.id;
                            } else {
                                displayName = `⚠️ ${nodeIdInGroup.substring(0, 8)}`;
                                isLoaded = false;
                            }
                            
                            const isSelected = isItemSelected(nodeIdInGroup);
                            const isEditingThisNode = layerItemId && editingItemId === layerItemId;
                            
                            return (
                                <div 
                                    key={nodeIdInGroup}
                                    data-layer-item
                                    data-type="node"
                                    style={{
                                        ...styles.nodeItem, 
                                        ...(isSelected ? styles.nodeItemSelected : {}), 
                                        cursor: 'pointer',
                                        opacity: isLoaded ? 1 : 0.6,
                                        fontStyle: isLoaded ? 'normal' : 'italic',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 4
                                    }}
                                    onClick={(e) => handleItemClick(layerItemId || nodeIdInGroup, false, e)}
                                    onContextMenu={(e) => handleContextMenu(e, layerItemId || nodeIdInGroup, 'node')}
                                    draggable={isLoaded}
                                    onDragStart={isLoaded ? (e) => handleNodeDragStart(nodeIdInGroup, e) : undefined}
                                    onDragEnd={handleDragEnd}
                                    title={isLoaded ? 'On Canvas' : 'In Library (not loaded) - Right-click to load'}
                                >
                                    {isEditingThisNode ? (
                                        <>
                                            <span style={{ color: isLoaded ? '#4caf50' : '#888' }}>
                                                {isLoaded ? '●' : '○'}
                                            </span>
                                            <input 
                                                type="text"
                                                value={editedName}
                                                onChange={(e) => setEditedName(e.target.value)}
                                                onBlur={handleNameSave}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleNameSave();
                                                    if (e.key === 'Escape') handleNameCancel();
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
                                        </>
                                    ) : (
                                        <span style={{ color: isLoaded ? '#4caf50' : '#888', flex: 1 }}>
                                            {isLoaded ? '●' : '○'} {displayName}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            
            {/* Render child groups (recursive) */}
            {!isCollapsed && children.map(child => {
                const grandChildren = allGroups.filter(g => g.parentId === child.id);
                return (
                    <LayerGroupSection
                        key={child.id}
                        group={child}
                        depth={depth + 1}
                        childGroups={grandChildren}
                        allGroups={allGroups}
                        nodes={nodes}
                        layerItems={layerItems}
                        groupService={groupService}
                        canvasSession={canvasSession}
                        layerLibrary={layerLibrary}
                        eventBus={eventBus}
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
                );
            })}
        </div>
    );
};

export default LayerGroupSection;
