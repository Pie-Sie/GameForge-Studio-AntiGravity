import React from 'react';
import ConnectionLine from '../../graph/ConnectionLine';
import ConnectionMenu from '../../graph/ConnectionMenu';
import { LogicGraphGroupService } from '../../../services/logicgraph/LogicGraphGroupService';
import { useLogicGraph } from '../context/LogicGraphContext';

/**
 * Renders all visible connections in the Logic Graph - Phase 6: NO PROPS, uses Context API
 * 
 * Responsibilities:
 * - Renders ConnectionLine components (bezier curves)
 * - Renders ConnectionMenu components (+ symbols for node insertion)
 * - Filters hidden connections (based on node visibility)
 * - Handles connection selection and deletion
 * 
 * Features:
 * - Selection highlight (blue stroke via ConnectionLine)
 * - Right-click disconnect (via ConnectionLine rmbEnabled)
 * - Node insertion menus (via ConnectionMenu)
 * - Visibility filtering (hidden/collapsed groups)
 * 
 * @component
 */
export const LogicGraphConnections: React.FC = React.memo(() => {
    // PHASE 6: Get all state from Context instead of props
    const { graph, connections, nodes, selectedConnectionId, setSelectedConnectionId, setNodeCount, setConnectionCount, forceUpdate } = useLogicGraph();
    const groupService = LogicGraphGroupService.getInstance();

    // CRITICAL FIX (2025-11-22): Trigger re-render on group collapse to hide/show connections
    // FIX (2025-12-11): Also subscribe to nodes-updated for live connection line updates during drag
    const [renderRevision, setRenderRevision] = React.useState(0);
    React.useEffect(() => {
        const eventBus = (window as any).GameForge?.eventBus;

        // Handler for both eventBus and native window events
        const handleNodesUpdated = () => setRenderRevision(r => r + 1);

        // EventBus subscriptions
        const unsubGroups = eventBus?.subscribe('logicgraph:groups-updated', handleNodesUpdated);
        const unsubCollapse = eventBus?.subscribe('logicgraph:group-collapsed', handleNodesUpdated);
        const unsubNodes = eventBus?.subscribe('logicgraph:nodes-updated', handleNodesUpdated);

        // FIX (2025-12-11): ALSO listen to native window events (Node.tsx uses window.dispatchEvent!)
        window.addEventListener('logicgraph:nodes-updated', handleNodesUpdated);

        return () => {
            if (unsubGroups) unsubGroups();
            if (unsubCollapse) unsubCollapse();
            if (unsubNodes) unsubNodes();
            window.removeEventListener('logicgraph:nodes-updated', handleNodesUpdated);
        };
    }, []);

    // handleNodeInserted callback (was passed as prop, now internal)
    const handleNodeInserted = () => {
        setNodeCount(graph.nodes.size);
        setConnectionCount(graph.connections.size);
        forceUpdate();
    };
    // Calculate hidden node IDs (shared logic for both renderings)
    const hiddenNodeIds = React.useMemo(() => {
        const hidden = new Set<string>();
        const hiddenGroups = groupService.getAllGroups().filter(g => g.hidden);
        const collapsedGroups = groupService.getAllGroups().filter(g => (g as any).collapsed);

        // VISIBILITY LOGIC (2025-11-20):
        // 1. Group.hidden = true → Hide ALL nodes in group (highest priority)
        // 2. Node.hidden = true → Hide individual node (for ungrouped nodes)
        nodes.forEach(n => {
            // Check if node is in any group
            const inAnyGroup = groupService.getAllGroups().some(g => g.nodeIds?.includes(n.id));

            if (inAnyGroup) {
                // Node in group: ONLY Group.hidden matters
                if (hiddenGroups.some(g => g.nodeIds?.includes(n.id))) {
                    hidden.add(n.id);
                }
                // Hidden by collapsed group?
                if (collapsedGroups.some(g => g.nodeIds?.includes(n.id))) {
                    hidden.add(n.id);
                }
            } else {
                // Node is ungrouped: Check individual Node.hidden
                if ((n as any).hidden) {
                    hidden.add(n.id);
                }
            }
        });

        return hidden;
    }, [nodes, groupService, renderRevision]);

    // Filter visible connections
    const visibleConnections = React.useMemo(() =>
        connections.filter(c => !hiddenNodeIds.has(c.fromNodeId) && !hiddenNodeIds.has(c.toNodeId)),
        [connections, hiddenNodeIds]
    );

    return (
        <>
            {/* Render connection lines with right-click disconnect */}
            {visibleConnections.map((connection) => (
                <ConnectionLine
                    key={`${connection.id}-${renderRevision}`}
                    connection={connection}
                    graph={graph}
                    onDisconnect={() => {
                        setConnectionCount(graph.connections.size);
                        setSelectedConnectionId(null);
                    }}
                    superadminMode={false}
                    selected={selectedConnectionId === connection.id}
                    onSelect={(connId) => {
                        setSelectedConnectionId(connId);
                    }}
                    rmbEnabled={true}
                />
            ))}

            {/* Render connection menus (+ symbols) only for visible connections */}
            {visibleConnections.map((connection) => (
                <ConnectionMenu
                    key={`menu-${connection.id}`}
                    connection={connection}
                    graph={graph}
                    onNodeInserted={handleNodeInserted}
                />
            ))}
        </>
    );
});

LogicGraphConnections.displayName = 'LogicGraphConnections';
