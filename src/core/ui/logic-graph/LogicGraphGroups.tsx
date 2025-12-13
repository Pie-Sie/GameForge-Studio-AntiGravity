import React from 'react';
import { LogicGraphGroupService } from '../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphSelectionService } from '../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphConnectionDragService } from '../../services/logicgraph/LogicGraphConnectionDragService';
import { Graph } from '../../graph/Graph';
import { calculateGroupBounds } from '../../utils/nodeGeometry';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================================
// MODULE-LEVEL: DataflowServiceRegistry Callback
// Wird beim Import ausgeführt, NICHT in useEffect (das wäre zu spät)!
// ============================================================
DataflowServiceRegistry.registerTriggerCallback('lg-groups', () => {
    console.log('[LogicGraphGroups] 🎯 MODULE-LEVEL TRIGGERED');
});

interface LogicGraphGroupsProps {
    graph: Graph;
    svgRef: React.RefObject<SVGSVGElement>;
    forceUpdate: () => void;
    groupService: LogicGraphGroupService;
    selectionService: LogicGraphSelectionService;
    dragService: LogicGraphConnectionDragService;
    nodes: any[]; // NodeBase[] aber hier vereinfacht (keine strukturelle Änderung)
    setOverlapMessage: (msg: { show: boolean; text: string }) => void;
}

/**
 * LogicGraphGroups
 * Renders groups (frames, handles, icons, drag logic) extracted from LogicGraphPanel.
 * Keeps original logic intact; only wrapped in a component for separation of concerns.
 */
export const LogicGraphGroups: React.FC<LogicGraphGroupsProps> = ({
    graph,
    svgRef,
    forceUpdate,
    groupService,
    selectionService,
    dragService,
    nodes,
    setOverlapMessage
}) => {
    // Local state to trigger re-render on group changes
    const [renderRevision, setRenderRevision] = React.useState(0);
    // Drag-Aktiv Flag zur Unterdrückung von Klick-Selektion am Ende des Drags (Flicker-Fix)
    const dragActiveRef = React.useRef<boolean>(false);
    const dragJustEndedRef = React.useRef<number | null>(null);
    
    // BUGFIX PHASE 5 (2025-11-27): Inline-Rename State für Canvas-Titelbar
    const [editingGroupId, setEditingGroupId] = React.useState<string | null>(null);
    const [editingName, setEditingName] = React.useState<string>('');
    const editInputRef = React.useRef<HTMLInputElement | null>(null);

    // Dataflow Debug: Registration moved to module-level for AUTO-QA compatibility
    
    // Subscribe to EventBus for group changes
    React.useEffect(() => {
        const eventBus = (window as any).GameForge?.eventBus;
        if (!eventBus) return;
        
        // PERFORMANCE: Batch multiple rapid events with debounce (prevent FIX 53 spam)
        let debounceTimer: NodeJS.Timeout | null = null;
        const triggerUpdate = () => {
            if (debounceTimer) clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => setRenderRevision(r => r + 1), 16); // ~1 frame delay
        };
        
        const unsubGroups = eventBus.subscribe('logicgraph:groups-updated', triggerUpdate);
        const unsubCollapse = eventBus.subscribe('logicgraph:group-collapsed', triggerUpdate);
        const unsubSelection = eventBus.subscribe('canvas:selection-changed', triggerUpdate);
        
        // BUGFIX PHASE 5 (2025-11-27): Subscribe to Rename Event from Context Menu
        const unsubRename = eventBus.subscribe('logicgraph:group-start-rename', (payload: { groupId: string }) => {
            const group = groupService.getGroup(payload.groupId);
            if (group) {
                setEditingGroupId(payload.groupId);
                setEditingName(group.name);
                // Focus Input nach Render
                setTimeout(() => {
                    if (editInputRef.current) {
                        editInputRef.current.focus();
                        editInputRef.current.select();
                    }
                }, 10);
            }
        });
        
        return () => {
            if (debounceTimer) clearTimeout(debounceTimer);
            if (unsubGroups) unsubGroups();
            if (unsubCollapse) unsubCollapse();
            if (unsubSelection) unsubSelection();
            if (unsubRename) unsubRename();
        };
    }, []);
    
    // FIX 53: Wrap allGroups in useMemo with renderRevision as dependency
    // This ensures groups are re-fetched from groupService after every event update
    // BUGFIX: Filter noFrame groups (temp selection groups) so they don't render frames
    const allGroups = React.useMemo(() => {
        return groupService.getAllGroups().filter(g => !g.hidden && !g.noFrame);
    }, [groupService, renderRevision]);
    
    return (
        <>
            {allGroups.map(g => {
                const isCollapsed = (g as any).collapsed;
                return (
                    <g key={g.id} data-group-id={g.id}>
                        {(() => {
                            const isGroupSelected = selectionService.getSelectedGroups().has(g.id);
                            // STABILITY FIX (2025-11-22): Remove node-based highlight to prevent flicker after drag.
                            const highlighted = isGroupSelected; // Only frame selection drives highlight
                            const handleGroupClick = (e: React.MouseEvent | React.PointerEvent) => {
                                e.stopPropagation();
                                e.preventDefault(); // BUGFIX: Verhindere Default-Verhalten
                                
                                // Unterdrücke Selektion während Drag oder direkt danach (Debounce gegen Flicker)
                                if (dragActiveRef.current) return;
                                if (dragJustEndedRef.current && Date.now() - dragJustEndedRef.current < 120) return;
                                
                                // DEBUG: Log click event
                                console.log('[CANVAS-GROUP] Click:', { groupId: g.id, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey });
                                
                                // BUGFIX (2025-11-26): Use EVENT-DRIVEN selection instead of direct call
                                // Problem: Direct selectGroup() call triggered node loading → overrode group selection
                                // Solution: Publish 'canvas:group-selected' event - SelectionService handles it
                                const eventBus = (window as any).GameForge?.eventBus;
                                if (eventBus) {
                                    eventBus.publish('canvas:group-selected', { 
                                        groupId: g.id, 
                                        ctrlKey: e.ctrlKey, 
                                        shiftKey: e.shiftKey 
                                    });
                                }
                                setRenderRevision(r => r + 1);
                                forceUpdate();
                            };
                            // BUGFIX PHASE 4 (2025-11-26): Collapsed frame OHNE Offset rendern
                            // Grund: LayerLibrary speichert y ohne Offset → Nach F5 wäre Rahmen versetzt
                            // Collapsed Group nutzt g.width (200px) und g.height (40px) direkt
                            return isCollapsed ? (
                                <rect x={g.x} y={g.y} width={g.width} height={g.height}
                                      fill={highlighted ? '#4da3ff40' : '#ffffff20'}
                                      stroke={highlighted ? '#4da3ff' : '#ffffff80'}
                                      strokeWidth={highlighted ? 3 : 1} rx={6} ry={6}
                                      style={{ cursor: 'pointer' }}
                                      // Pointer handler handles selection; avoid duplicate onClick to prevent toggle twice
                                      onPointerDown={handleGroupClick}
                                      onContextMenu={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          import('../../services/ui/GroupContextMenuService').then(({ GroupContextMenuService }) => {
                                              const contextMenu = GroupContextMenuService.getInstance();
                                              contextMenu.show(e.clientX, e.clientY, g.id, true);
                                          });
                                      }} />
                            ) : (
                                <rect x={g.x} y={g.y} width={g.width} height={g.height}
                                      fill={highlighted ? '#4da3ff40' : '#ffffff20'}
                                      stroke={highlighted ? '#4da3ff' : '#ffffff80'}
                                      strokeWidth={highlighted ? 3 : 1} rx={6} ry={6}
                                      style={{ cursor: 'pointer' }}
                                      // Pointer handler handles selection; avoid duplicate onClick to prevent toggle twice
                                      onPointerDown={handleGroupClick}
                                      onContextMenu={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          import('../../services/ui/GroupContextMenuService').then(({ GroupContextMenuService }) => {
                                              const contextMenu = GroupContextMenuService.getInstance();
                                              contextMenu.show(e.clientX, e.clientY, g.id, true);
                                          });
                                      }} />
                            );
                        })()}
                        {!(g as any).locked && !isCollapsed && (
                            <g transform={`translate(${g.x + g.width - 8}, ${g.y + 8})`}>
                                <rect x={-22} y={-10} width={20} height={18} fill='#a10000' stroke='#6a0000' strokeWidth={1} rx={3} ry={3}
                                      style={{ cursor: 'pointer' }}
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          // FIX (2025-11-28): X-Button löscht Gruppe + Nodes komplett aus dem Graph
                                          // Problem VORHER: unloadNodeFromCanvas entfernte nur Canvas-Referenz, Node blieb im Graph
                                          // Lösung: Nodes aus graph.nodes löschen + Gruppe löschen
                                          
                                          console.log(`[LogicGraphGroups] X-Button: Deleting group "${g.name}" with ${g.nodeIds?.length || 0} nodes`);
                                          
                                          // 1. Alle Nodes der Gruppe aus dem Graph löschen
                                          if (g.nodeIds && g.nodeIds.length > 0) {
                                              const graph = (window as any).GameForge?.graph;
                                              if (graph) {
                                                  g.nodeIds.forEach((nodeId: string) => {
                                                      // Lösche alle Connections zu/von diesem Node
                                                      const connectionsToDelete: string[] = [];
                                                      graph.connections.forEach((conn: any, connId: string) => {
                                                          if (conn.sourceNodeId === nodeId || conn.targetNodeId === nodeId) {
                                                              connectionsToDelete.push(connId);
                                                          }
                                                      });
                                                      connectionsToDelete.forEach(connId => graph.connections.delete(connId));
                                                      
                                                      // Lösche Node aus Graph
                                                      graph.nodes.delete(nodeId);
                                                      console.log(`[LogicGraphGroups]   → Deleted node: ${nodeId}`);
                                                  });
                                              }
                                          }
                                          
                                          // 2. Gruppe löschen
                                          groupService.deleteGroup(g.id, false);
                                          
                                          // 3. UI aktualisieren
                                          forceUpdate();
                                          const eventBus = (window as any).GameForge?.eventBus;
                                          if (eventBus) {
                                              eventBus.publish('logicgraph:nodes-updated', { nodeCount: (window as any).GameForge?.graph?.nodes?.size || 0 });
                                              eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                          }
                                          window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                                              detail: { groups: groupService.getAllGroups(), nodes }
                                          }));
                                      }} />
                                <text x={-12} y={3} fontSize={12} fill='#fff' textAnchor='middle' style={{ userSelect: 'none', pointerEvents: 'none' }}>✖</text>
                            </g>
                        )}
                        {!(g as any).locked && !isCollapsed && (
                            <g transform={`translate(${g.x + 4}, ${g.y + g.height - 24})`}>
                                <rect x={0} y={0} width={20} height={20} fill='#ffffffaa' stroke='#333' strokeWidth={1} rx={3} ry={3}
                                      style={{ cursor: 'nwse-resize' }}
                                      onMouseDown={(e) => {
                                          e.stopPropagation();
                                          const startWidth = g.width;
                                          const startHeight = g.height;
                                          const startMouseX = e.clientX;
                                          const startMouseY = e.clientY;
                                          const handleMouseMove = (moveEvent: MouseEvent) => {
                                              const deltaX = moveEvent.clientX - startMouseX;
                                              const deltaY = moveEvent.clientY - startMouseY;
                                              groupService.updateGroup(g.id, {
                                                  width: Math.max(100, startWidth + deltaX),
                                                  height: Math.max(60, startHeight + deltaY)
                                              });
                                              // CRITICAL FIX (2025-11-22): Trigger re-render during resize
                                              const eventBus = (window as any).GameForge?.eventBus;
                                              if (eventBus) {
                                                  eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                              }
                                          };
                                          const handleMouseUp = () => {
                                              document.removeEventListener('mousemove', handleMouseMove);
                                              document.removeEventListener('mouseup', handleMouseUp);
                                              const updatedGroup = groupService.getGroup(g.id);
                                              if (updatedGroup) {
                                                  const hasOverlap = groupService.checkOverlap({
                                                      x: updatedGroup.x,
                                                      y: updatedGroup.y,
                                                      width: updatedGroup.width,
                                                      height: updatedGroup.height
                                                  }, g.id);
                                                  if (hasOverlap) {
                                                      groupService.updateGroup(g.id, { width: startWidth, height: startHeight });
                                                      setOverlapMessage({ show: true, text: '⚠️ Überschneidung nicht möglich - Gruppen dürfen sich nicht überlappen' });
                                                      setTimeout(() => { setOverlapMessage({ show: false, text: '' }); }, 3000);
                                                  }
                                              }
                                          };
                                          document.addEventListener('mousemove', handleMouseMove);
                                          document.addEventListener('mouseup', handleMouseUp);
                                      }} />
                                <path d='M 5 11 h 5 v 5 M 4 16 l 5.5 -5.5 M 15 9 h -5 V 4 M 16 4 l -5.5 5.5' fill='none' stroke='#222' strokeWidth={1.5} strokeLinecap='round' strokeLinejoin='round' style={{ pointerEvents: 'none' }} />
                            </g>
                        )}
                        {/* BUGFIX (2025-11-27): Titelbar-Position für Collapsed */}
                        {/* Expanded: g.x + g.width/2, g.y - 20 (oberhalb Rahmen, zentriert) */}
                        {/* Collapsed: originalX, g.y + 20 (konstante X-Position, zentriert im 40px Rahmen) */}
                        {/* CRITICAL: originalX ist bereits CENTER-Position (x + width/2) */}
                        <g transform={`translate(${isCollapsed ? ((g as any).originalX || (g.x + g.width / 2)) : g.x + g.width / 2}, ${isCollapsed ? g.y + 20 : g.y - 20})`}>
                            <rect x={-90} y={-12} width={180} height={22} fill={(g as any).locked ? '#ffcccc' : '#ffffffcc'} rx={4} ry={4} style={{ cursor: (g as any).locked ? 'not-allowed' : 'grab' }}
                                  onContextMenu={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      // Use GroupContextMenuService for unified menu
                                      import('../../services/ui/GroupContextMenuService').then(({ GroupContextMenuService }) => {
                                          const contextMenu = GroupContextMenuService.getInstance();
                                          contextMenu.show(e.clientX, e.clientY, g.id, true);
                                      });
                                  }}
                                  onMouseDown={(e) => {
                                      e.stopPropagation();
                                      if ((g as any).locked) return;
                                      if (!svgRef.current) return;
                                      
                                      // MULTI-DRAG FIX (BUG-LG-019): Check if clicked group is already selected
                                      const selectedGroups = selectionService.getSelectedGroups();
                                      const isAlreadySelected = selectedGroups.has(g.id);
                                      const multiSelectMode = e.ctrlKey || e.metaKey || e.shiftKey;
                                      
                                      // Selektion nur wenn kein Drag unmittelbar zuvor endete
                                      if (!(dragJustEndedRef.current && Date.now() - dragJustEndedRef.current < 120)) {
                                          if (multiSelectMode) {
                                              // CTRL/SHIFT: Toggle selection (add/remove from multi-select)
                                              if (isAlreadySelected) {
                                                  selectionService.deselectGroup(g.id);
                                                  return; // Don't start drag when deselecting
                                              } else {
                                                  selectionService.selectGroup(g.id, false); // false = don't clear previous
                                              }
                                          } else if (!isAlreadySelected) {
                                              // Not selected yet AND no modifier - clear and select this group only
                                              selectionService.clearSelection();
                                              selectionService.selectGroup(g.id);
                                          }
                                          // If already selected without modifier, KEEP selection (enables multi-group drag)
                                      }
                                      
                                      const svgPoint = svgRef.current.createSVGPoint();
                                      svgPoint.x = e.clientX;
                                      svgPoint.y = e.clientY;
                                      let transformedPoint = svgPoint.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
                                      dragActiveRef.current = true;
                                      // NOTE: Group drag is now handled directly in Node.tsx via GroupService delegation
                                      
                                      // MULTI-DRAG FIX: Collect ALL selected groups and their nodes
                                      const groupsToMove = Array.from(selectionService.getSelectedGroups());
                                      const allNodesToMove: any[] = [];
                                      
                                      groupsToMove.forEach(groupId => {
                                          const grp = groupService.getGroup(groupId);
                                          if (grp && grp.nodeIds && graph?.nodes) {
                                              grp.nodeIds.forEach((nodeId: string) => {
                                                  const node = graph.nodes.get(nodeId);
                                                  if (node && !allNodesToMove.some(n => n.id === node.id)) {
                                                      allNodesToMove.push(node);
                                                  }
                                              });
                                          }
                                      });
                                      
                                      const handleMouseMove = (moveEvent: MouseEvent) => {
                                          if (!svgRef.current) return;
                                          const svgPointMove = svgRef.current.createSVGPoint();
                                          svgPointMove.x = moveEvent.clientX;
                                          svgPointMove.y = moveEvent.clientY;
                                          const transformedPointMove = svgPointMove.matrixTransform(svgRef.current.getScreenCTM()?.inverse());
                                          const deltaX = transformedPointMove.x - transformedPoint.x;
                                          const deltaY = transformedPointMove.y - transformedPoint.y;
                                          // NOTE: Group drag state no longer tracked in separate service
                                          
                                          // MULTI-DRAG FIX: Move ALL selected groups
                                          groupsToMove.forEach(groupId => {
                                              const currentGroup = groupService.getGroup(groupId);
                                              if (currentGroup) {
                                                  // FIX 22 (2025-11-27): Bei collapsed Gruppe muss originalX mit-aktualisiert werden
                                                  const updates: Partial<typeof currentGroup> = { 
                                                      x: currentGroup.x + deltaX, 
                                                      y: currentGroup.y + deltaY 
                                                  };
                                                  if ((currentGroup as any).collapsed && (currentGroup as any).originalX !== undefined) {
                                                      updates.originalX = (currentGroup as any).originalX + deltaX;
                                                  }
                                                  groupService.updateGroup(groupId, updates);
                                              }
                                          });
                                          
                                          // MULTI-DRAG FIX: Move ALL nodes from selected groups
                                          allNodesToMove.forEach(node => { 
                                              node.x += deltaX; 
                                              node.y += deltaY; 
                                          });
                                          
                                          transformedPoint.x = transformedPointMove.x;
                                          transformedPoint.y = transformedPointMove.y;
                                          
                                          // BUG-LG-020 FIX: IMMEDIATE re-render during drag (bypass debounce)
                                          // Problem: 16ms debounce in EventBus subscription causes laggy group frame
                                          // Solution: Direct setRenderRevision + forceUpdate for instant visual feedback
                                          setRenderRevision(r => r + 1);
                                          forceUpdate();
                                          
                                          // CRITICAL FIX (2025-11-22): Publish event to update connections during drag
                                          const eventBus = (window as any).GameForge?.eventBus;
                                          if (eventBus) {
                                              eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                                          }
                                      };
                                      const handleMouseUp = () => {
                                          // NOTE: Group drag state cleanup handled in Node.tsx
                                          document.removeEventListener('mousemove', handleMouseMove);
                                          document.removeEventListener('mouseup', handleMouseUp);
                                          dragActiveRef.current = false;
                                          dragJustEndedRef.current = Date.now();
                                          // CRITICAL FIX (2025-11-22): Publish event to trigger Context re-render
                                          const eventBus = (window as any).GameForge?.eventBus;
                                          if (eventBus) {
                                              eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
                                              eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                          }
                                          // PHASE 4 TASK 4.3: Sync positions to LayerLibrary after group drag
                                          import('@/core/services/logicgraph/CanvasSessionService').then(({ CanvasSessionService }) => {
                                              CanvasSessionService.getInstance().syncPositionsToLayerLibrary();
                                          });
                                      };
                                      document.addEventListener('mousemove', handleMouseMove);
                                      document.addEventListener('mouseup', handleMouseUp);
                                  }} />
                            <g transform='translate(-82, -8)'>
                                <rect x={0} y={0} width={18} height={18} fill='transparent' style={{ cursor: 'pointer' }}
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          groupService.toggleLock(g.id);
                                          forceUpdate();
                                          window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                                              detail: { groups: groupService.getAllGroups(), nodes }
                                          }));
                                      }} />
                                <text x={9} y={10} fill={(g as any).locked ? '#d00' : '#888'} fontSize={11} textAnchor='middle' style={{ userSelect: 'none', pointerEvents: 'none' }}>
                                    {(g as any).locked ? '🔒' : '🔓'}
                                </text>
                            </g>
                            <g transform='translate(-60, -8)'>
                                <rect x={0} y={0} width={18} height={18} fill='transparent' style={{ cursor: 'pointer' }}
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          groupService.toggleCollapse(g.id);
                                          // BUGFIX PHASE 5 (2025-11-27): Event NACH toggleCollapse → neuen State holen
                                          const eventBus = (window as any).GameForge?.eventBus;
                                          if (eventBus) {
                                              const updatedGroup = groupService.getGroup(g.id);
                                              const newCollapsedState = updatedGroup ? updatedGroup.collapsed : false;
                                              eventBus.publish('logicgraph:group-collapsed', { groupId: g.id, collapsed: newCollapsedState });
                                              eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                          }
                                          forceUpdate();
                                      }} />
                                <text x={9} y={10} fill='#555' fontSize={11} textAnchor='middle' style={{ userSelect: 'none', pointerEvents: 'none' }}>
                                    {(g as any).collapsed ? '▶' : '▼'}
                                </text>
                            </g>
                            <g transform='translate(70, -8)'>
                                <rect x={0} y={0} width={18} height={18} fill='transparent' style={{ cursor: 'pointer' }}
                                      onClick={(e) => {
                                          e.stopPropagation();
                                          groupService.updateGroup(g.id, { hidden: !g.hidden });
                                          forceUpdate();
                                          window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', {
                                              detail: { groups: groupService.getAllGroups(), nodes }
                                          }));
                                      }} />
                                <text x={9} y={10} fill={g.hidden ? '#666' : '#888'} fontSize={11} textAnchor='middle' style={{ userSelect: 'none', pointerEvents: 'none' }}>
                                    {g.hidden ? '👁‍🗨' : '👁'}
                                </text>
                            </g>
                            {/* BUGFIX PHASE 5 (2025-11-27): Inline-Rename + Ellipsis + Tooltip */}
                            {editingGroupId === g.id ? (
                                <foreignObject x={-90} y={-10} width={180} height={24}>
                                    <input
                                        ref={editInputRef}
                                        type="text"
                                        value={editingName}
                                        onChange={(e) => setEditingName(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                if (editingName.trim()) {
                                                    groupService.updateGroup(g.id, { name: editingName.trim() });
                                                    const eventBus = (window as any).GameForge?.eventBus;
                                                    if (eventBus) {
                                                        eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                                    }
                                                }
                                                setEditingGroupId(null);
                                                setEditingName('');
                                            } else if (e.key === 'Escape') {
                                                setEditingGroupId(null);
                                                setEditingName('');
                                            }
                                        }}
                                        onBlur={() => {
                                            if (editingName.trim()) {
                                                groupService.updateGroup(g.id, { name: editingName.trim() });
                                                const eventBus = (window as any).GameForge?.eventBus;
                                                if (eventBus) {
                                                    eventBus.publish('logicgraph:groups-updated', { groups: groupService.getAllGroups() });
                                                }
                                            }
                                            setEditingGroupId(null);
                                            setEditingName('');
                                        }}
                                        autoFocus
                                        style={{
                                            width: '100%',
                                            height: '22px',
                                            background: '#fff',
                                            border: '1px solid #3b82f6',
                                            borderRadius: '3px',
                                            padding: '0 4px',
                                            fontSize: '12px',
                                            textAlign: 'center',
                                            color: '#222',
                                            outline: 'none'
                                        }}
                                    />
                                </foreignObject>
                            ) : (
                                <>
                                    <title>{g.name}</title>
                                    <text
                                        x={0}
                                        y={2}
                                        fill='#222'
                                        fontSize={12}
                                        textAnchor='middle'
                                        style={{
                                            userSelect: 'none',
                                            pointerEvents: 'none',
                                            maxWidth: '160px',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        {g.name.length > 10 ? g.name.substring(0, 10) + '...' : g.name}
                                    </text>
                                </>
                            )}
                        </g>
                    </g>
                );
            })}
        </>
    );
};

export default LogicGraphGroups;
