import React, { useState, useEffect } from 'react';
import { LogicGraphPersistenceService } from '../../../services/logicgraph/LogicGraphPersistenceService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { GroupBoundsService } from '../../../services/logicgraph/GroupBoundsService'; // FIX 54
import { GraphLayoutService } from '../../../services/GraphLayoutService';
import { LogicGraphStyles } from '../LogicGraphStyles';
import { useLogicGraph } from '../context/LogicGraphContext';
import { LocalStorageCleanupService } from '../../../services/debug/LocalStorageCleanupService';

/**
 * LogicGraphToolbar - Phase 6: NO PROPS, uses Context API
 * Toolbar for Logic Graph Editor
 * 
 * Contains:
 * - Auto-Layout dropdown (Grid/Force/LTR)
 * - Save/Load buttons (SA/External Dev workflow)
 * - Undo/Redo buttons (PersistenceService)
 * - Clear button (hides all nodes/groups)
 * - UI Options dropdown (future: Grid/Snap settings)
 * 
 * Extracted from LogicGraphPanel.tsx (Phase 4.2)
 */
const LogicGraphToolbar: React.FC = () => {
    // PHASE 6: Get all state from Context instead of props
    const { 
        graph, 
        nodes, 
        showConfirmClear, 
        setShowSaveDialog, 
        setShowLoadDialog, 
        setShowConfirmClear,
        setLayoutRevision,
        forceUpdate,
        eventBus
    } = useLogicGraph();
    
    // Callbacks that were previously passed as props (now internal)
    const onSave = () => setShowSaveDialog(true);
    const onLoad = () => setShowLoadDialog(true);
    const onClear = () => {
        if (showConfirmClear) {
            setShowConfirmClear(true);
        } else {
            // BUG-2 FIX: Hide all groups and nodes (NOT delete)
            const groupService = LogicGraphGroupService.getInstance();
            
            // Hide ALL groups
            groupService.getAllGroups().forEach(g => groupService.updateGroup(g.id, { hidden: true }));
            
            // Hide all ungrouped nodes
            nodes.forEach(n => {
                const inAnyGroup = groupService.getAllGroups().some(g => (g as any).nodeIds?.includes(n.id));
                if (!inAnyGroup) {
                    (n as any).hidden = true;
                }
            });
            
            selectionService.clearSelection();
            setLayoutRevision(prev => prev + 1);
            
            // Notify LayersPanel
            window.dispatchEvent(new CustomEvent('logicgraph:canvas-cleared'));
        }
    };
    // NEW: Manual Refresh Button – resynchronisiert alle Layer/Canvas States & Verbindungen
    const onRefresh = () => {
        const groupService = LogicGraphGroupService.getInstance();
        const currentNodes = Array.from(graph.nodes.values());
        
        // FIX 54: Recalculate bounds for all expanded groups via GroupBoundsService
        const boundsService = GroupBoundsService.getInstance();
        const groups = groupService.getAllGroups();
        groups.forEach(g => {
            // Nur für expanded groups die Bounds neu berechnen
            if (!(g as any).collapsed && (g as any).nodeIds && (g as any).nodeIds.length > 0) {
                const recalculatedBounds = boundsService.calculateBoundsFromNodes(
                    (g as any).nodeIds,
                    currentNodes,
                    30
                );
                if (recalculatedBounds) {
                    groupService.updateGroup(g.id, {
                        x: recalculatedBounds.x,
                        y: recalculatedBounds.y,
                        width: recalculatedBounds.width,
                        height: recalculatedBounds.height
                    });
                    // FIX 54 Log deaktiviert - Feature getestet
                }
            }
        });
        
        // Publish authoritative updates
        eventBus.publish('logicgraph:nodes-updated', { nodeCount: graph.nodes.size });
        eventBus.publish('logicgraph:connections-updated', { connectionCount: graph.connections.size });
        // Re-use groups variable from above (already declared at line 73)
        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', { detail: { groups, nodes: currentNodes } }));
        // Force rerender
        setLayoutRevision(r => r + 1);
        forceUpdate();
    };
    const onLayoutChange = () => {
        setLayoutRevision(prev => prev + 1);
    };
    const [showLayoutDropdown, setShowLayoutDropdown] = useState(false);
    const [showUIOptions, setShowUIOptions] = useState(false);
    const persistenceService = LogicGraphPersistenceService.getInstance();
    const selectionService = LogicGraphSelectionService.getInstance();
    const groupService = LogicGraphGroupService.getInstance();

    // Close layout dropdown on outside click
    useEffect(() => {
        if (!showLayoutDropdown) return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-layout-dropdown]')) {
                setShowLayoutDropdown(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showLayoutDropdown]);

    // Close UI options dropdown on outside click
    useEffect(() => {
        if (!showUIOptions) return;
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-ui-options]')) {
                setShowUIOptions(false);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [showUIOptions]);

    const applyLayout = (layoutKey: string) => {
        const selectedIds = Array.from(selectionService.getSelectedNodes()) as string[];
        if (selectedIds.length > 0) {
            GraphLayoutService.applyLayoutToNodes(graph, selectedIds, layoutKey as any);
        } else {
            switch(layoutKey){
                case 'grid': GraphLayoutService.applyGridLayout(graph); break;
                case 'force': GraphLayoutService.applyForceDirectedLayout(graph); break;
                case 'ltr': GraphLayoutService.applyLeftToRightLayout(graph); break;
            }
        }
        onLayoutChange();
        setShowLayoutDropdown(false);
    };

    const handleUndo = () => {
        const previousState = persistenceService.undo();
        if (previousState) {
            // Restore graph state
            graph.nodes.clear();
            graph.connections.clear();
            previousState.graph.nodes.forEach((n: any) => graph.addNode(n));
            previousState.graph.connections.forEach((c: any) => graph.addConnection(c));
            groupService.getAllGroups().forEach(g => groupService.deleteGroup(g.id));
            previousState.groups.forEach(g => groupService.createGroup(g));
            onLayoutChange();
        }
    };

    const handleRedo = () => {
        const nextState = persistenceService.redo();
        if (nextState) {
            // Restore graph state
            graph.nodes.clear();
            graph.connections.clear();
            nextState.graph.nodes.forEach((n: any) => graph.addNode(n));
            nextState.graph.connections.forEach((c: any) => graph.addConnection(c));
            groupService.getAllGroups().forEach(g => groupService.deleteGroup(g.id));
            nextState.groups.forEach(g => groupService.createGroup(g));
            onLayoutChange();
        }
    };

    return (
        <div style={LogicGraphStyles.toolbar}>
            {/* Auto-Layout Dropdown */}
            <div style={{position:'relative'}} data-layout-dropdown>
                <button 
                    style={LogicGraphStyles.layoutApplyButton} 
                    onClick={() => setShowLayoutDropdown(v => !v)}
                >
                    Auto-Layout ▾
                </button>
                {showLayoutDropdown && (
                    <div style={LogicGraphStyles.layoutDropdown as any}>
                        {[
                            {key:'grid', label:'⊞ Grid'},
                            {key:'force', label:'⚡ Force-Directed'},
                            {key:'ltr', label:'→ Left-to-Right'}
                        ].map(o => (
                            <div 
                                key={o.key} 
                                style={LogicGraphStyles.layoutDropdownItem as any}
                                onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#3a3a3d'}
                                onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#2d2d30'}
                                onClick={() => applyLayout(o.key)}
                            >
                                {o.label}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Save/Load Buttons */}
            <button 
                style={LogicGraphStyles.layoutApplyButton} 
                onClick={onSave} 
                title="Save Logic Graph (Function/Asset)"
            >
                💾 Save
            </button>
            <button 
                style={LogicGraphStyles.layoutApplyButton} 
                onClick={onLoad} 
                title="Load Logic Graph"
            >
                📂 Load
            </button>

            {/* Undo/Redo Buttons */}
            <button 
                style={{
                    ...LogicGraphStyles.layoutApplyButton, 
                    opacity: persistenceService.canUndo() ? 1 : 0.5
                }} 
                onClick={handleUndo}
                disabled={!persistenceService.canUndo()}
                title="Undo last action"
            >
                ↶ Undo
            </button>
            <button 
                style={{
                    ...LogicGraphStyles.layoutApplyButton, 
                    opacity: persistenceService.canRedo() ? 1 : 0.5
                }} 
                onClick={handleRedo}
                disabled={!persistenceService.canRedo()}
                title="Redo last undone action"
            >
                ↷ Redo
            </button>

            {/* Clear Button */}
            <button 
                style={LogicGraphStyles.clearButton} 
                onClick={onClear}
                title="Canvas aufräumen (blendet alles aus, Restore via LayersPanel)"
            >
                🧽 Clear
            </button>
            {/* Refresh Button */}
            <button 
                style={LogicGraphStyles.layoutApplyButton}
                onClick={onRefresh}
                title="Manuell neu synchronisieren (Nodes + Connections + Groups)"
            >
                🔄 Refresh
            </button>

            {/* UI Options Dropdown (future feature) */}
            <div style={{position:'relative'}} data-ui-options>
                <button 
                    style={LogicGraphStyles.layoutApplyButton} 
                    onClick={() => setShowUIOptions(v => !v)}
                    title="UI Options (Grid/Snap settings)"
                >
                    ⚙️ Options ▾
                </button>
                {showUIOptions && (
                    <div style={LogicGraphStyles.layoutDropdown as any}>
                        <div 
                            style={LogicGraphStyles.layoutDropdownItem as any}
                            onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#3a3a3d'}
                            onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#2d2d30'}
                            onClick={() => {
                                // Execute all entry-point nodes (nodes with exec_in input)
                                const allNodes = Array.from(graph.nodes.values());
                                const entryNodes = allNodes.filter((n: any) => 
                                    n.inputs && Array.from(n.inputs.values()).some((input: any) => 
                                        input.dataType === 'flow' && input.id === 'exec_in'
                                    )
                                );
                                
                                if (entryNodes.length === 0) {
                                    console.warn('[LogicGraphToolbar] No entry-point nodes found (nodes with exec_in)');
                                    alert('No executable nodes found. Add nodes with "Execute" input.');
                                    setShowUIOptions(false);
                                    return;
                                }
                                
                                console.log(`[LogicGraphToolbar] ▶️ Executing ${entryNodes.length} entry-point nodes...`);
                                entryNodes.forEach((node: any) => {
                                    eventBus.publish(`node:execute:${node.id}`, {
                                        timestamp: Date.now(),
                                        triggeredBy: 'toolbar-execute-button'
                                    });
                                });
                                
                                setShowUIOptions(false);
                            }}
                        >
                            ▶️ Execute Graph
                        </div>
                        <div 
                            style={LogicGraphStyles.layoutDropdownItem as any}
                            onMouseEnter={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#3a3a3d'}
                            onMouseLeave={(e) => (e.currentTarget as HTMLElement).style.backgroundColor = '#2d2d30'}
                            onClick={() => {
                                LocalStorageCleanupService.getInstance().cleanupUI('default-project');
                                setShowUIOptions(false);
                            }}
                        >
                            🧹 Cleanup Corrupted Nodes
                        </div>
                        <div style={LogicGraphStyles.layoutDropdownItem as any}>
                            🔲 Grid (Coming Soon)
                        </div>
                        <div style={LogicGraphStyles.layoutDropdownItem as any}>
                            🧲 Snap (Coming Soon)
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default React.memo(LogicGraphToolbar);
