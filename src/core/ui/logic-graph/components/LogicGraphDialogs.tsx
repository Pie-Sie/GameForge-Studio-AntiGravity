/**
 * LogicGraphDialogs
 * DATAFLOW DEBUG: lg-dialogs
 */
import React, { useRef, useEffect } from 'react';
import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================================
// MODULE-LEVEL: DataflowServiceRegistry Callback
// Wird beim Import ausgeführt, NICHT in useEffect (das wäre zu spät)!
// ============================================================
DataflowServiceRegistry.registerTriggerCallback('lg-dialogs', () => {
    console.log('[LogicGraphDialogs] 🎯 MODULE-LEVEL TRIGGERED');
});

import {
    CreateGroupDialog,
    RenameGroupDialog,
    SaveDialog,
    LoadDialog,
    DeleteConfirmDialog,
    type Group,
    type SavedFunction
} from '../dialogs';
import type { SaveFunctionOptions } from '../dialogs/SaveDialog';
import { useLogicGraph } from '../context/LogicGraphContext';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { LogicGraphSelectionService } from '../../../services/logicgraph/LogicGraphSelectionService';
import { GroupBoundsService } from '../../../services/logicgraph/GroupBoundsService';
import { createNode } from '../../../graph/nodeFactory';
import { Connection } from '../../../graph/Connection';
import { NodeBase } from '../../../graph/NodeBase';
import AssetRegistryService from '../../../services/AssetRegistryService';
import type { 
    FunctionManifest, 
    FunctionInterface, 
    FunctionPort,
    SerializedNode,
    SerializedConnection,
    IdMapping 
} from '../../../types/FunctionManifest';

/**
 * LogicGraphDialogs - Phase 7.3.1
 * 
 * Consolidates ALL dialog components from LogicGraphPanel.tsx:
 * - CreateGroupDialog (Context Menu → Create Group)
 * - RenameGroupDialog (LayersPanel → Rename Icon)
 * - SaveDialog (Toolbar → Save Button - Group → Function)
 * - LoadDialog (Toolbar → Load Button - Stored Functions)
 * - DeleteConfirmDialog (Load Dialog → Delete Function)
 * 
 * Uses Context API (useLogicGraph) for all state/setters.
 * No props - fully self-contained with Context.
 * 
 * @author AI Assistant (Phase 7.3.1 Implementation - 2025-11-22)
 */
export const LogicGraphDialogs: React.FC = () => {
    const {
        // Dialog States
        showCreateGroupDialog,
        setShowCreateGroupDialog,
        showRenameGroupDialog,
        setShowRenameGroupDialog,
        showSaveDialog,
        setShowSaveDialog,
        showLoadDialog,
        setShowLoadDialog,
        showDeleteConfirm,
        setShowDeleteConfirm,
        
        // Dialog Data
        newGroupName,
        setNewGroupName,
        createGroupNodeIds,
        setCreateGroupNodeIds,
        renameGroupId,
        setRenameGroupId,
        renameGroupName,
        setRenameGroupName,
        saveName,
        setSaveName,
        saveDescription,
        setSaveDescription,
        selectedGroupId,
        setSelectedGroupId,
        
        // Graph State
        graph,
        nodes,
        setNodeCount,
        setConnectionCount,
        setLayoutRevision,
        setShowSuccessToast,
    } = useLogicGraph();
    
    // Dataflow Debug: Registration moved to module-level for AUTO-QA compatibility
    
    // Services
    const groupService = LogicGraphGroupService.getInstance();
    const selectionService = LogicGraphSelectionService.getInstance();
    const assetRegistryService = AssetRegistryService.getInstance();
    
    // State für Asset Dropdown (SaveDialog)
    const [selectedAsset, setSelectedAsset] = React.useState<string>('Default');
    const [availableAssets, setAvailableAssets] = React.useState<string[]>(['Default']);
    
    // Load Assets für SaveDialog Dropdown
    useEffect(() => {
        if (showSaveDialog) {
            const registry = assetRegistryService.getRegistry();
            const assetNames = [...new Set([
                ...registry.widgets.map(w => w.category),
                ...registry.nodes.map(n => n.category),
                ...registry.functions.map(f => f.category)
            ])].filter(Boolean);
            setAvailableAssets(['Default', ...assetNames]);
        }
    }, [showSaveDialog]);
    
    return (
        <>
            {/* Create Group Dialog (Context Menu → Create Group) */}
            {showCreateGroupDialog && (
                <CreateGroupDialog
                    newGroupName={newGroupName}
                    setNewGroupName={setNewGroupName}
                    createGroupNodeIds={createGroupNodeIds}
                    onClose={() => {
                        setShowCreateGroupDialog(false);
                        setCreateGroupNodeIds([]);
                        setNewGroupName('');
                    }}
                    onCreate={() => {
                        if (!newGroupName.trim()) {
                            setShowSuccessToast({show: true, message: '❌ Group name is required!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        
                        // CRITICAL FIX: Check if nodes already in groups (prevent duplicate group membership)
                        const existingGroups = groupService.getAllGroups();
                        const nodesAlreadyGrouped = createGroupNodeIds.filter(nodeId => 
                            existingGroups.some(g => g.nodeIds?.includes(nodeId))
                        );
                        if (nodesAlreadyGrouped.length > 0) {
                            setShowSuccessToast({show: true, message: `❌ ${nodesAlreadyGrouped.length} node(s) already in group! Remove from existing group first.`});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        
                        // Calculate group bounds from selected nodes (FIX: Use actual node dimensions)
                        const selectedNodes = nodes.filter(n => createGroupNodeIds.includes(n.id));
                        if (selectedNodes.length === 0) {
                            setShowSuccessToast({show: true, message: '❌ No nodes selected!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            setShowCreateGroupDialog(false);
                            return;
                        }
                        
                        // BUGFIX (2025-11-27): Nutze GroupBoundsService (zentrale Bounds-Berechnung)
                        const boundsService = GroupBoundsService.getInstance();
                        const bounds = boundsService.calculateBoundsFromNodes(
                            createGroupNodeIds, 
                            Array.from(graph.nodes.values()), 
                            30
                        );
                        
                        if (!bounds) {
                            setShowSuccessToast({show: true, message: '❌ Could not calculate bounds!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            setShowCreateGroupDialog(false);
                            return;
                        }
                        
                        // Create group with selected nodes
                        const group = groupService.createGroup({
                            id: `group-${Date.now()}`,
                            name: newGroupName.trim(),
                            x: bounds.x,
                            y: bounds.y,
                            width: bounds.width,
                            height: bounds.height,
                            nodeIds: createGroupNodeIds,
                        });
                        
                        
                        selectionService.clearSelection();
                        setLayoutRevision(prev => prev + 1);
                        setShowCreateGroupDialog(false);
                        setCreateGroupNodeIds([]);
                        setNewGroupName('');
                        
                        // CRITICAL FIX: Update LayersPanel
                        window.dispatchEvent(new CustomEvent('logicgraph:groups-updated', { 
                            detail: { groups: groupService.getAllGroups(), nodes } 
                        }));
                        
                        // SUCCESS TOAST
                        setShowSuccessToast({show: true, message: `✅ Group created: ${newGroupName.trim()}`});
                        setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                    }}
                />
            )}
            
            {/* Rename Group Dialog */}
            {showRenameGroupDialog && (
                <RenameGroupDialog
                    renameGroupName={renameGroupName}
                    setRenameGroupName={setRenameGroupName}
                    renameGroupId={renameGroupId}
                    onClose={() => {
                        setShowRenameGroupDialog(false);
                        setRenameGroupId(null);
                        setRenameGroupName('');
                    }}
                    onRename={() => {
                        if (!renameGroupName.trim()) {
                            setShowSuccessToast({show: true, message: '❌ Group name is required!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        
                        if (renameGroupId) {
                            groupService.updateGroup(renameGroupId, { name: renameGroupName.trim() });
                            setLayoutRevision(prev => prev + 1);
                            setShowRenameGroupDialog(false);
                            setRenameGroupId(null);
                            setRenameGroupName('');
                            
                            // SUCCESS TOAST
                            setShowSuccessToast({show: true, message: `✅ Group renamed: ${renameGroupName.trim()}`});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                        }
                    }}
                />
            )}
            
            {/* Save Dialog (SA/External Dev Workflow - GRUPPE als Funktion speichern!) */}
            {showSaveDialog && (
                <SaveDialog
                    saveName={saveName}
                    setSaveName={setSaveName}
                    saveDescription={saveDescription}
                    setSaveDescription={setSaveDescription}
                    selectedGroupId={selectedGroupId}
                    setSelectedGroupId={(id) => {
                        setSelectedGroupId(id);
                        // Auto-fill name with group name
                        const group = groupService.getAllGroups().find(g => g.id === id);
                        if (group && !saveName) {
                            setSaveName(group.name || 'Untitled Function');
                        }
                    }}
                    groups={groupService.getAllGroups() as Group[]}
                    selectedAsset={selectedAsset}
                    setSelectedAsset={setSelectedAsset}
                    availableAssets={availableAssets}
                    // NEW: Pass window designs for widget capture (TODO: wire from parent context)
                    windowDesigns={undefined} // Will be wired when WindowEditor context is available
                    activeWindowId={undefined}
                    onClose={() => {
                        setShowSaveDialog(false);
                        setSaveName('');
                        setSaveDescription('');
                        setSelectedGroupId(null);
                    }}
                    onSave={(options: SaveFunctionOptions) => {
                        console.log('[LogicGraphDialogs][SAVE_START] Options:', options);
                        
                        if (!selectedGroupId) {
                            setShowSuccessToast({show: true, message: '❌ Please select a group!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        if (!saveName.trim()) {
                            setShowSuccessToast({show: true, message: '❌ Function name is required!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        
                        // Get selected group + all nodes in group
                        const group = groupService.getAllGroups().find(g => g.id === selectedGroupId);
                        if (!group || !(group as any).nodeIds || (group as any).nodeIds.length === 0) {
                            setShowSuccessToast({show: true, message: '❌ Group has no nodes!'});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                            return;
                        }
                        
                        const nodeIds = (group as any).nodeIds as string[];
                        const nodeIdsSet = new Set(nodeIds);
                        const groupNodes = Array.from(graph.nodes.values()).filter((n: NodeBase) => nodeIds.includes(n.id));
                        
                        // Get connections ONLY between nodes in this group
                        const groupConnections = Array.from(graph.connections.values()).filter((c: Connection) => 
                            nodeIds.includes(c.fromNodeId) && nodeIds.includes(c.toNodeId)
                        );
                        
                        // AUTO-DETECT FUNCTION INTERFACE
                        console.log('[LogicGraphDialogs][INTERFACE_DETECT] Analyzing function interface...');
                        const functionInterface: FunctionInterface = {
                            inputs: [],
                            outputs: []
                        };
                        
                        for (const node of groupNodes) {
                            // Find unconnected input ports (these become function inputs)
                            for (const [portId, port] of node.inputs) {
                                const hasInternalConnection = groupConnections.some(
                                    c => c.toNodeId === node.id && c.toPortId === portId
                                );
                                if (!hasInternalConnection) {
                                    functionInterface.inputs.push({
                                        nodeId: node.id,
                                        portId: portId,
                                        portName: (port as any).name || portId,
                                        portType: (port as any).type || 'any',
                                        description: `Input for ${node.constructor.name}`
                                    });
                                }
                            }
                            
                            // Find output ports not connected to other internal nodes (these become function outputs)
                            for (const [portId, port] of node.outputs) {
                                const hasInternalConnection = groupConnections.some(
                                    c => c.fromNodeId === node.id && c.fromPortId === portId
                                );
                                if (!hasInternalConnection) {
                                    functionInterface.outputs.push({
                                        nodeId: node.id,
                                        portId: portId,
                                        portName: (port as any).name || portId,
                                        portType: (port as any).type || 'any',
                                        description: `Output from ${node.constructor.name}`
                                    });
                                }
                            }
                        }
                        
                        console.log('[LogicGraphDialogs][INTERFACE_DETECT] Found:', {
                            inputs: functionInterface.inputs.length,
                            outputs: functionInterface.outputs.length
                        });
                        
                        // Build FunctionManifest (new format)
                        const functionManifest: FunctionManifest = {
                            id: `func-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            metadata: {
                                name: saveName,
                                description: saveDescription,
                                asset: selectedAsset,
                                version: '1.0.0',
                                isFunction: true,
                                createdAt: new Date().toISOString(),
                                updatedAt: new Date().toISOString(),
                            },
                            group: {
                                id: group.id,
                                name: group.name,
                                x: group.x,
                                y: group.y,
                                width: group.width,
                                height: group.height,
                                nodeIds,
                            },
                            nodes: groupNodes.map((n: NodeBase): SerializedNode => {
                                const nodeAny = n as any;
                                return {
                                    id: n.id,
                                    type: n.constructor.name,
                                    x: n.x,
                                    y: n.y,
                                    inputs: Array.from(n.inputs.values()).map((port: any) => ({
                                        id: port.id,
                                        name: port.name,
                                        type: port.type,
                                        value: port.value,
                                    })),
                                    outputs: Array.from(n.outputs.values()).map((port: any) => ({
                                        id: port.id,
                                        name: port.name,
                                        type: port.type,
                                        value: port.value,
                                    })),
                                    config: nodeAny.config || {},
                                    operation: nodeAny.operation,
                                    initialValue: nodeAny.initialValue,
                                    label: nodeAny.label,
                                };
                            }),
                            connections: groupConnections.map((c: Connection): SerializedConnection => ({
                                fromNodeId: c.fromNodeId,
                                fromPortId: c.fromPortId,
                                toNodeId: c.toNodeId,
                                toPortId: c.toPortId,
                            })),
                            interface: functionInterface,
                            // NEW: Include captured widgets if option enabled
                            widgets: options.includeWidgets ? options.capturedWidgets : undefined,
                        };
                        
                        // Save to localStorage
                        const projectId = 'default-project';
                        const storageKey = `gfs-function:${projectId}:${saveName.toLowerCase().replace(/\s+/g, '-')}`;
                        localStorage.setItem(storageKey, JSON.stringify(functionManifest));
                        
                        console.log(`[LogicGraphDialogs][SAVE_COMPLETE] Saved function: ${storageKey}`, {
                            nodes: functionManifest.nodes.length,
                            connections: functionManifest.connections.length,
                            widgets: functionManifest.widgets?.length || 0,
                            interface: {
                                inputs: functionManifest.interface.inputs.length,
                                outputs: functionManifest.interface.outputs.length
                            }
                        });
                        
                        setShowSaveDialog(false);
                        setSaveName('');
                        setSaveDescription('');
                        setSelectedGroupId(null);
                        
                        // SUCCESS TOAST with widget count
                        const widgetInfo = options.includeWidgets && options.capturedWidgets.length > 0 
                            ? ` + ${options.capturedWidgets.length} widget(s)`
                            : '';
                        setShowSuccessToast({show: true, message: `✅ Function saved: ${saveName}${widgetInfo}`});
                        setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                    }}
                />
            )}
            
            {/* Load Dialog (SA/External Dev Workflow) */}
            {showLoadDialog && (() => {
                const projectId = 'default-project';
                const prefix = `gfs-function:${projectId}:`;
                const keys = Object.keys(localStorage).filter(k => k.startsWith(prefix));
                
                const savedFunctions: SavedFunction[] = keys.map(key => {
                    const data = JSON.parse(localStorage.getItem(key)!);
                    // Include widget count in saved function info
                    const widgetCount = data.widgets?.length || 0;
                    return {
                        key,
                        name: data.metadata?.name || key.replace(prefix, ''),
                        description: data.metadata?.description || '',
                        timestamp: data.metadata?.timestamp || data.metadata?.createdAt ? new Date(data.metadata.createdAt).getTime() : Date.now(),
                        isFunction: data.metadata?.isFunction || false,
                        isAsset: data.metadata?.isAsset || false,
                        // NEW: Widget info for display
                        widgetCount,
                    };
                });
                
                return (
                    <LoadDialog
                        savedFunctions={savedFunctions}
                        onClose={() => setShowLoadDialog(false)}
                        onLoad={(key) => {
                            const data = JSON.parse(localStorage.getItem(key)!) as FunctionManifest;
                            const name = data.metadata?.name || key.replace(prefix, '');
                            
                            console.log('[LogicGraphDialogs][LOAD_START] Loading function:', name);
                            
                            // ID MAPPING: Track old → new IDs for remapping
                            const idMapping: IdMapping = {
                                nodes: new Map<string, string>(),
                                groups: new Map<string, string>(),
                            };
                            
                            // Load nodes from function with ID remapping
                            if (data.nodes && Array.isArray(data.nodes)) {
                                data.nodes.forEach((n: any) => {
                                    const node = createNode(n.type, n.x, n.y);
                                    if (node) {
                                        const oldId = n.id;
                                        const newId = node.id; // Keep auto-generated new ID
                                        idMapping.nodes.set(oldId, newId);
                                        
                                        console.log(`[LogicGraphDialogs][ID_MAPPING] Node: ${oldId} → ${newId}`);
                                        
                                        const nodeAny = node as any;
                                        // DON'T overwrite ID: nodeAny.id = n.id;
                                        if (n.inputs) n.inputs.forEach((sp: any) => {
                                            const port = node.inputs.get(sp.id);
                                            if (port && sp.value !== undefined) (port as any).value = sp.value;
                                        });
                                        if (n.outputs) n.outputs.forEach((sp: any) => {
                                            const port = node.outputs.get(sp.id);
                                            if (port && sp.value !== undefined) (port as any).value = sp.value;
                                        });
                                        if (n.config) nodeAny.config = n.config;
                                        if (n.operation !== undefined) nodeAny.operation = n.operation;
                                        if (n.initialValue !== undefined) nodeAny.initialValue = n.initialValue;
                                        if (n.label !== undefined) nodeAny.label = n.label;
                                        graph.addNode(node);
                                    }
                                });
                            }
                            
                            // Load connections with remapped IDs
                            if (data.connections && Array.isArray(data.connections)) {
                                data.connections.forEach((c: any) => {
                                    const fromNodeId = idMapping.nodes.get(c.fromNodeId) || c.fromNodeId;
                                    const toNodeId = idMapping.nodes.get(c.toNodeId) || c.toNodeId;
                                    
                                    console.log(`[LogicGraphDialogs][CONNECTION] ${c.fromNodeId}→${fromNodeId} : ${c.toNodeId}→${toNodeId}`);
                                    
                                    graph.addConnection(new Connection(fromNodeId, c.fromPortId, toNodeId, c.toPortId));
                                });
                            }
                            
                            // Load group with remapped nodeIds
                            if (data.group) {
                                const oldGroupId = data.group.id;
                                const newGroupId = `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                                idMapping.groups.set(oldGroupId, newGroupId);
                                
                                const mappedNodeIds = (data.group.nodeIds || []).map(
                                    (oldId: string) => idMapping.nodes.get(oldId) || oldId
                                );
                                
                                console.log(`[LogicGraphDialogs][GROUP] ${oldGroupId} → ${newGroupId}, nodeIds mapped:`, mappedNodeIds);
                                
                                groupService.createGroup({
                                    ...data.group,
                                    id: newGroupId,
                                    nodeIds: mappedNodeIds,
                                });
                            }
                            
                            // WIDGET IMPORT (if function has widgets)
                            const hasWidgets = data.widgets && data.widgets.length > 0;
                            if (hasWidgets) {
                                console.log(`[LogicGraphDialogs][WIDGET_IMPORT] Function has ${data.widgets!.length} widgets`);
                                
                                // Show confirmation dialog for widget import
                                // For now, just log - actual import requires WindowEditor context
                                console.log('[LogicGraphDialogs][WIDGET_IMPORT] Widget import would require WindowEditor context');
                                console.log('[LogicGraphDialogs][WIDGET_IMPORT] Widgets with remapped IDs:');
                                data.widgets!.forEach((w, i) => {
                                    const remappedBindings = w.nodeBindings.map(b => ({
                                        ...b,
                                        nodeId: idMapping.nodes.get(b.nodeId) || b.nodeId
                                    }));
                                    console.log(`  Widget ${i}: ${w.widgetType}`, remappedBindings);
                                });
                                
                                // TODO: Emit event for WindowEditor to handle widget import
                                // EventBus.getInstance().publish('function:widgets-available', {
                                //     functionName: name,
                                //     widgets: data.widgets,
                                //     idMapping,
                                // });
                            }
                            
                            setNodeCount(graph.nodes.size);
                            setConnectionCount(graph.connections.size);
                            setLayoutRevision(prev => prev + 1);
                            setShowLoadDialog(false);
                            
                            // Success message with widget info
                            const widgetInfo = hasWidgets ? ` (${data.widgets!.length} widgets available)` : '';
                            setShowSuccessToast({show: true, message: `✅ Function loaded: ${name}${widgetInfo}`});
                            setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                        }}
                        onDelete={(key, name) => {
                            setShowDeleteConfirm({show: true, key, name});
                        }}
                    />
                );
            })()}

            {/* Delete Confirmation Modal (Custom Dialog - NO window.confirm!) */}
            {showDeleteConfirm.show && (
                <DeleteConfirmDialog
                    title="🗑️ Delete Function?"
                    message={`Delete function "${showDeleteConfirm.name}"? This cannot be undone.`}
                    onConfirm={() => {
                        localStorage.removeItem(showDeleteConfirm.key);
                        setShowDeleteConfirm({show: false, key: '', name: ''});
                        setShowLoadDialog(false);
                        setTimeout(() => setShowLoadDialog(true), 10); // Re-render Load Dialog
                        setShowSuccessToast({show: true, message: `✅ Function deleted: ${showDeleteConfirm.name}`});
                        setTimeout(() => setShowSuccessToast({show: false, message: ''}), 3000);
                    }}
                    onCancel={() => setShowDeleteConfirm({show: false, key: '', name: ''})}
                />
            )}
        </>
    );
};
