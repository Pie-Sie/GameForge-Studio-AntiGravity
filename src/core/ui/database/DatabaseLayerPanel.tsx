// --- GRAVITY DEBUG HEADER ---
declare global {
    interface Window {
        __DEBUG_DB_LAYER_PANEL__?: boolean;
        __TRIGGER_DB_LAYER_PANEL__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_DB_LAYER_PANEL__ ?? false;
const TRIGGER = () => window.__TRIGGER_DB_LAYER_PANEL__ ?? false;

import React, { useState, useEffect } from 'react';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';
import { layerLibraryService } from '../../services/logicgraph/LayerLibraryService';
import { LayerItem } from '../../services/logicgraph/types/LayerLibrary.types';
import { EventBus } from '../../ecs/EventBus';
import { LogicGraphSelectionService } from '../../services/logicgraph/LogicGraphSelectionService';
import { AssetCreationService } from '../../services/AssetCreationService';

export const DatabaseLayerPanel: React.FC = () => {
    const [items, setItems] = useState<LayerItem[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

    const SERVICE_ID = 'database-layer-panel';

    useEffect(() => {
        // 1. REGISTER DEBUG TRIGGER
        DataflowServiceRegistry.registerTriggerCallback(SERVICE_ID, () => {
            if (TRIGGER()) {
                console.log(`[${SERVICE_ID}] 🎯 TRIGGERED - Items:`, items.length, 'Selection:', Array.from(selectedIds));
            }
        });

        // 2. REGISTER EXAMPLE FLOW (UI SMOKE TEST)
        const cleanupExample = DataflowServiceRegistry.registerExampleCallback(SERVICE_ID, async () => {
            console.log(`[${SERVICE_ID}] 🧪 Mocking State Update...`);
            setItems([
                { id: 'mock-1', type: 'node', name: 'Mock Node 1', createdAt: Date.now(), canvasStatus: 'loaded', metadata: { nodeType: 'Mock', properties: {} } },
                { id: 'mock-2', type: 'group', name: 'Mock Group', createdAt: Date.now(), canvasStatus: 'loaded', metadata: { groupData: { nodeIds: [], width: 100, height: 100 } } }
            ]);
            setSelectedIds(new Set(['mock-1']));
        });

        // 3. INITIAL LOAD
        loadItems();

        // 4. EVENT SUBSCRIPTIONS
        const eventBus = EventBus.getInstance();

        // Sync: Data Changes
        eventBus.subscribe('layer:item-added', handleItemChanged);
        eventBus.subscribe('layer:item-removed', handleItemChanged);
        eventBus.subscribe('layer:item-updated', handleItemChanged);

        // Sync: Selection FROM Graph
        eventBus.subscribe('logicgraph:selection-changed', handleGraphSelectionChanged);

        return () => {
            cleanupExample();
            eventBus.unsubscribe('layer:item-added', handleItemChanged);
            eventBus.unsubscribe('layer:item-removed', handleItemChanged);
            eventBus.unsubscribe('layer:item-updated', handleItemChanged);
            eventBus.unsubscribe('logicgraph:selection-changed', handleGraphSelectionChanged);
        };
    }, []); // Empty dependency array -> mount only

    const loadItems = async () => {
        try {
            // Try explicit check first to avoid try-catch flow control if possible, 
            // but the service throws accessors, so try-catch is safest.
            const allItems = layerLibraryService.getAllItems();
            setItems(allItems);
        } catch (e) {
            console.warn(`[${SERVICE_ID}] LayerLibraryService not ready. Attempting fallback init...`);

            // Fallback: Try to find global Project ID
            const fallbackId = (window as any).currentProjectId || (window as any).project?.id;

            if (fallbackId) {
                console.log(`[${SERVICE_ID}] Found Project ID: ${fallbackId}. Initializing Service...`);
                await layerLibraryService.initialize(fallbackId);
                // Retry load
                const allItems = layerLibraryService.getAllItems();
                setItems(allItems);
            } else {
                console.error(`[${SERVICE_ID}] FATAL: No Project ID found. Canvas/Layers may be unavailable.`);
            }
        }
    };

    const handleItemChanged = () => {
        if (DEBUG()) console.log(`[${SERVICE_ID}] Data changed, reloading...`);
        loadItems();
    };

    const handleGraphSelectionChanged = (payload: any) => {
        if (DEBUG()) console.log(`[${SERVICE_ID}] Graph Selection Sync:`, payload);
        // Payload has selectedNodes: string[], selectedGroups: string[]
        const newSelection = new Set<string>();
        if (payload.selectedNodes) payload.selectedNodes.forEach((id: string) => newSelection.add(id));
        if (payload.selectedGroups) payload.selectedGroups.forEach((id: string) => newSelection.add(id));
        setSelectedIds(newSelection);
    };

    const handleItemClick = (id: string, type: 'node' | 'group') => {
        // UI Update
        setSelectedIds(new Set([id]));

        // Sync TO Graph
        const selectionService = LogicGraphSelectionService.getInstance();
        selectionService.clearSelection();

        if (type === 'node') {
            selectionService.selectNode(id, false); // false = don't toggle, just select
            // Function to focus/jump to node could be added here if available
            EventBus.getInstance().publish('navigate:node', id);
        } else {
            selectionService.selectGroup(id, false);
        }
    };

    const handleCreateAsset = async (type: 'date' | 'time' | 'variable') => {
        await AssetCreationService.getInstance().createAsset(type);
        // Data update is handled via event subscription
    };

    // --- TREE BUILDER ---
    const buildTree = () => {
        const groupItems = items.filter(i => i.type === 'group');
        const nodeItems = items.filter(i => i.type === 'node');

        // Map of groupID -> Set of NodeIDs
        const groupContents = new Map<string, Set<string>>();
        groupItems.forEach(g => {
            const nodeIds = (g.metadata as any)?.groupData?.nodeIds || [];
            // Handle both array of strings or mapping if it exists differently
            const idSet = new Set<string>(Array.isArray(nodeIds) ? nodeIds : []);
            groupContents.set(g.id, idSet);
        });

        // Identify nodes that are inside groups
        const nodesInGroups = new Set<string>();
        groupContents.forEach(ids => ids.forEach(id => nodesInGroups.add(id)));

        // 1. Root Groups
        const roots = groupItems.map(g => ({
            item: g,
            children: nodeItems.filter(n => groupContents.get(g.id)?.has(n.id))
        }));

        // 2. Orphan Nodes (not in any group)
        const orphans = nodeItems.filter(n => !nodesInGroups.has(n.id));

        return { roots, orphans };
    };

    const { roots, orphans } = buildTree();

    const toggleGroup = (groupId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newExpanded = new Set(expandedGroups);
        if (newExpanded.has(groupId)) {
            newExpanded.delete(groupId);
        } else {
            newExpanded.add(groupId);
        }
        setExpandedGroups(newExpanded);
    };

    const NodeItem: React.FC<{ item: LayerItem, level: number }> = ({ item, level }) => {
        const isSelected = selectedIds.has(item.id);
        return (
            <div
                style={{
                    padding: `4px 8px 4px ${8 + level * 16}px`,
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#3700b3' : 'transparent',
                    color: isSelected ? 'white' : '#ccc',
                    borderBottom: '1px solid #333',
                    display: 'flex',
                    alignItems: 'center'
                }}
                onClick={() => handleItemClick(item.id, 'node')}
            >
                <span style={{ marginRight: '6px' }}>📄</span>
                {item.name}
            </div>
        );
    };

    const GroupItem: React.FC<{ group: { item: LayerItem, children: LayerItem[] }, level: number }> = ({ group, level }) => {
        const isExpanded = expandedGroups.has(group.item.id);
        const isSelected = selectedIds.has(group.item.id);

        return (
            <div>
                <div
                    style={{
                        padding: `4px 8px 4px ${8 + level * 16}px`,
                        cursor: 'pointer',
                        backgroundColor: isSelected ? '#3700b3' : 'transparent',
                        color: isSelected ? 'white' : '#e0e0e0',
                        fontWeight: 'bold',
                        borderBottom: '1px solid #333',
                        display: 'flex',
                        alignItems: 'center'
                    }}
                    onClick={() => handleItemClick(group.item.id, 'group')}
                >
                    <span
                        onClick={(e) => toggleGroup(group.item.id, e)}
                        style={{ marginRight: '6px', cursor: 'pointer', width: '16px', display: 'inline-block' }}
                    >
                        {isExpanded ? '▼' : '▶'}
                    </span>
                    <span>📁 {group.item.name}</span>
                </div>
                {isExpanded && (
                    <div>
                        {group.children.map(child => (
                            <NodeItem key={child.id} item={child} level={level + 1} />
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="database-layer-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#e0e0e0' }}>
            {/* HEADER */}
            <div style={{ padding: '8px', borderBottom: '1px solid #444', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '14px' }}>LAYERS</h3>
                <div>
                    <button onClick={() => handleCreateAsset('variable')} title="New Variable" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>+</button>
                </div>
            </div>

            {/* TREE LIST */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
                {roots.map(g => <GroupItem key={g.item.id} group={g} level={0} />)}
                {orphans.map(n => <NodeItem key={n.id} item={n} level={0} />)}

                {items.length === 0 && <div style={{ padding: '10px', color: '#666', fontStyle: 'italic' }}>No items. Create one!</div>}
            </div>
        </div>
    );
};
