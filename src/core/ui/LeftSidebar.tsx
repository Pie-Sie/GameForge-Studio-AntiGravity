import React, { useState, useEffect } from 'react';
import TabSystem, { Tab } from './TabSystem';
import LibraryPanel from './LibraryPanel';
import AssetPanel from './AssetPanel';
import LogicGraphNodePalette from './LogicGraphNodePalette';
import LayersPanel from './LayersPanel';
import { DatabaseLayerPanel } from './database/DatabaseLayerPanel';
import { NodeBase } from '../graph/NodeBase';

type MainView = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows' | 'database';

interface LeftSidebarProps {
    activeMainView: MainView;
    projectId: string | null;
}

interface Group {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
    note?: string;
    hidden?: boolean;
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({ activeMainView, projectId }) => {
    const [groups, setGroups] = useState<Group[]>([]);
    const [nodes, setNodes] = useState<NodeBase[]>([]);

    // Listen for groups updates from LogicGraphPanel
    useEffect(() => {
        const handleGroupsUpdate = (e: CustomEvent) => {
            setGroups(e.detail.groups || []);
            if (e.detail.nodes) {
                setNodes(e.detail.nodes);
            }
        };
        window.addEventListener('logicgraph:groups-updated' as any, handleGroupsUpdate);
        return () => window.removeEventListener('logicgraph:groups-updated' as any, handleGroupsUpdate);
    }, []);

    // Build tabs based on active view
    // Logic Graph: Show Nodes + Layers tabs
    // Database: Show Layers tab (New Refactor)
    // Other views: Show Library tab
    let tabs: Tab[] = [];

    if (activeMainView === 'logic-graph') {
        tabs = [
            {
                label: 'Nodes',
                content: <LogicGraphNodePalette />
            },
            {
                label: 'Layers',
                content: <LayersPanel
                    groups={groups}
                    nodes={nodes}
                    projectId={projectId}
                    onDeleteGroup={(id) => {
                        window.dispatchEvent(new CustomEvent('logicgraph:delete-group', { detail: { groupId: id } }));
                    }}
                    onShowGroup={(id) => {
                        window.dispatchEvent(new CustomEvent('logicgraph:show-group', { detail: { groupId: id } }));
                    }}
                    onHideGroup={(id) => {
                        window.dispatchEvent(new CustomEvent('logicgraph:hide-group', { detail: { groupId: id } }));
                    }}
                />
            }
        ];
    } else if (activeMainView === 'database') {
        // NEW: Database Layer Panel in Sidebar
        tabs = [
            {
                label: 'Layers',
                content: <DatabaseLayerPanel />
            }
        ];
    } else {
        // Default: Library
        tabs = [
            {
                label: 'Library',
                content: <LibraryPanel activeMainView={activeMainView} projectId={projectId} />
            }
        ];
    }

    return (
        <div id="left-sidebar" style={styles.sidebarContainer}>
            <TabSystem tabs={tabs} contentId="library-tabs-content" enableScrollbar={false} />
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    sidebarContainer: {
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0, // CRITICAL FIX (2025-11-18): Flex-Child collapse fix!
        backgroundColor: '#252526',
    },
    panelContent: {
        padding: '1rem',
        fontSize: '0.9rem',
        color: '#999',
        height: '100%',
        overflowY: 'auto'
    },
};

export default LeftSidebar;
