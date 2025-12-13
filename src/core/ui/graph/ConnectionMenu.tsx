import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { createNode } from '../../graph/nodeFactory';
import { Graph } from '../../graph/Graph';
import { Connection } from '../../graph/Connection';
import { ConnectionValidator, PortType } from '../../services/ConnectionValidator';
import { NodeCreationService } from '../../services/logicgraph/NodeCreationService';
import { LogicGraphGroupService } from '../../services/logicgraph/LogicGraphGroupService';
import { GroupBoundsService } from '../../services/logicgraph/GroupBoundsService';
import { EventBus } from '../../ecs/EventBus';

/**
 * Connection Menu Component
 * 
 * Zeigt + Symbol zwischen zwei Nodes. Wenn geklickt, öffnet sich ein Context Menu
 * mit verfügbaren Nodes. Template Admin kann Node auswählen → Node wird automatisch
 * in die Connection eingefügt (alte Connection gelöscht, zwei neue Connections erstellt).
 * 
 * Use Case:
 * Node A ----[+]---- Node B
 *   →
 * Node A → Node C → Node B
 * 
 * @component
 */

interface ConnectionMenuProps {
    connection: Connection;
    graph: Graph;
    onNodeInserted: () => void; // Callback to trigger re-render
}

interface NodeOption {
    type: string;
    displayName: string;
    category: string;
}

// Available nodes for insertion
// ⚠️ IMPORTANT: Only nodes that are registered in nodeFactory.ts can be used!
const NODE_OPTIONS: NodeOption[] = [
    // Math Nodes
    { type: 'AddNode', displayName: 'Add', category: 'Math' },

    // Stat Nodes
    { type: 'CalculateStatNode', displayName: 'Calculate Stat', category: 'Stat' },

    // Logic Nodes
    { type: 'IfElseNode', displayName: 'If/Else', category: 'Logic' },

    // Data Nodes
    { type: 'CounterNode', displayName: 'Counter', category: 'Data' },
    { type: 'GetComponentValueNode', displayName: 'Get Component', category: 'Data' },
    { type: 'SetComponentValueNode', displayName: 'Set Component', category: 'Data' },

    // Event Nodes
    { type: 'OnCollisionEventNode', displayName: 'On Collision', category: 'Event' },
    { type: 'OnKeyPressEventNode', displayName: 'On Key Press', category: 'Event' },

    // Action Nodes
    { type: 'ModifyHealthActionNode', displayName: 'Modify Health', category: 'Action' },
    { type: 'CreateEntityActionNode', displayName: 'Create Entity', category: 'Action' },
    { type: 'DestroyEntityActionNode', displayName: 'Destroy Entity', category: 'Action' },
];

// TODO (Future Tasks): Implement these missing nodes:
// - SubtractNode, MultiplyNode, DivideNode (Math)
// - GetStatNode, SetStatNode (Stat)
// - CompareNode (Logic)
// - SingleValueNode, MultiValueNode (Value/Data)

const ConnectionMenu: React.FC<ConnectionMenuProps> = ({ connection, graph, onNodeInserted }) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });
    const validator = ConnectionValidator.getInstance();

    // Calculate midpoint of connection for + symbol placement
    const fromNode = graph.nodes.get(connection.fromNodeId);
    const toNode = graph.nodes.get(connection.toNodeId);

    // Get port types for validation (only if nodes exist)
    const fromPort = fromNode?.outputs.get(connection.fromPortId);
    const toPort = toNode?.inputs.get(connection.toPortId);

    const fromPortType = (fromPort?.dataType as PortType) ?? 'any';
    const toPortType = (toPort?.dataType as PortType) ?? 'any';

    // CRITICAL FIX: useMemo MUST be called BEFORE any early returns (React Hooks Rule)
    // Filter compatible nodes based on PRIMARY port type
    // RULE: Nodes are categorized as FLOW nodes or DATA nodes based on their PRIMARY ports
    // - FLOW nodes: Have flow input/output as PRIMARY execution path
    // - DATA nodes: Process data (number/string/boolean) without flow control
    const compatibleNodes = useMemo(() => {
        // If nodes/ports don't exist, return empty array
        if (!fromNode || !toNode || !fromPort || !toPort) {
            return [];
        }

        // Determine if this is a flow connection or data connection
        const isFlowConnection = fromPortType === 'flow' || toPortType === 'flow';

        return NODE_OPTIONS.filter(option => {
            // Create temporary node to check its ports
            const tempNode = createNode(option.type, 0, 0);
            if (!tempNode) {
                console.warn(`[ConnectionMenu] Could not create temp node for type: ${option.type}`);
                return false;
            }

            const inputs = Array.from(tempNode.inputs.values());
            const outputs = Array.from(tempNode.outputs.values());

            // Count flow vs data ports to determine node type
            const flowInputs = inputs.filter(i => i.dataType === 'flow').length;
            const flowOutputs = outputs.filter(o => o.dataType === 'flow').length;
            const dataInputs = inputs.filter(i => i.dataType !== 'flow').length;
            const dataOutputs = outputs.filter(o => o.dataType !== 'flow').length;

            // Node is FLOW-based if it has ANY flow ports
            const isFlowNode = flowInputs > 0 || flowOutputs > 0;

            // CONNECTION TYPE MISMATCH CHECK
            if (isFlowConnection && !isFlowNode) {
                // Flow connection requires flow node
                return false;
            }

            if (!isFlowConnection && isFlowNode) {
                // Data connection should NOT use flow nodes
                return false;
            }

            // PORT AVAILABILITY CHECK
            // Check if node has required port types
            const hasMatchingInput = inputs.some(input => {
                const inputType = input.dataType as PortType;
                return inputType === fromPortType || inputType === 'any' || fromPortType === 'any';
            });

            const hasMatchingOutput = outputs.some(output => {
                const outputType = output.dataType as PortType;
                return outputType === toPortType || outputType === 'any' || toPortType === 'any';
            });

            const isCompatible = hasMatchingInput && hasMatchingOutput;

            return isCompatible;
        });
    }, [fromNode, toNode, fromPort, toPort, fromPortType, toPortType]);

    // EARLY RETURN: Now AFTER all hooks have been called (React Hooks Rule compliant)
    // NOTE: Missing nodes is EXPECTED during unload/load cycles - not an error
    if (!fromNode || !toNode) {
        // Silent return - this happens naturally during group unload when connections
        // are being processed but React hasn't updated yet
        return null;
    }

    if (!fromPort || !toPort) {
        console.error('[ConnectionMenu] Ports not found:', {
            fromPortId: connection.fromPortId,
            toPortId: connection.toPortId,
            fromPortExists: !!fromPort,
            toPortExists: !!toPort
        });
        return null;
    }



    // Calculate midpoint between nodes (accounting for node width)
    const fromX = fromNode.x + 200; // Output port is at right edge (node width = 200)
    const toX = toNode.x; // Input port is at left edge
    const fromY = fromNode.y + 50; // Approximate port Y position
    const toY = toNode.y + 50;

    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;

    const handlePlusClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        const pos = { x: e.clientX, y: e.clientY };
        setMenuPosition(pos);
        setMenuOpen(true);
    };

    const handleNodeSelect = (nodeType: string) => {
        try {
            // Auto-Layout Strategy: Find collision-free position
            // 1. Start at midpoint between fromNode and toNode
            // 2. Check for collisions with existing nodes
            // 3. If collision: Try spiral pattern (down → right → up → left)
            // 4. Ensure minimum 80px spacing between nodes

            const NODE_WIDTH = 200;
            const NODE_HEIGHT = 100;
            const MIN_SPACING = 80;

            // Check if position collides with existing nodes
            const hasCollision = (x: number, y: number): boolean => {
                for (const [nodeId, node] of graph.nodes) {
                    // Skip the two nodes we're connecting between
                    if (nodeId === fromNode.id || nodeId === toNode.id) continue;

                    const dx = Math.abs(node.x - x);
                    const dy = Math.abs(node.y - y);

                    // Collision if nodes are too close
                    if (dx < NODE_WIDTH + MIN_SPACING && dy < NODE_HEIGHT + MIN_SPACING) {
                        return true;
                    }
                }
                return false;
            };

            // Start position: Below the connection midpoint
            let layoutX = midX;
            let layoutY = (fromNode.y + toNode.y) / 2 + 120; // 120px below midpoint

            // Spiral search pattern if collision detected
            const spiralOffsets = [
                { x: 0, y: 120 },      // Down
                { x: 150, y: 120 },    // Down-Right
                { x: 150, y: 0 },      // Right
                { x: 150, y: -120 },   // Up-Right
                { x: 0, y: -120 },     // Up
                { x: -150, y: -120 },  // Up-Left
                { x: -150, y: 0 },     // Left
                { x: -150, y: 120 },   // Down-Left
            ];

            let bestPosition = { x: layoutX, y: layoutY };
            let foundFreeSpace = !hasCollision(layoutX, layoutY);

            if (!foundFreeSpace) {
                // Try spiral positions
                for (const offset of spiralOffsets) {
                    const testX = midX + offset.x;
                    const testY = (fromNode.y + toNode.y) / 2 + offset.y;

                    if (!hasCollision(testX, testY)) {
                        bestPosition = { x: testX, y: testY };
                        foundFreeSpace = true;

                        break;
                    }
                }
            }

            layoutX = bestPosition.x;
            layoutY = bestPosition.y;

            // PHASE LG-ARCH-4: Create new node via NodeCreationService for 2-Layer Integration
            const nodeCreationService = NodeCreationService.getInstance();
            const result = nodeCreationService.createNode({
                nodeType,
                x: layoutX,
                y: layoutY,
                name: `${nodeType.replace('Node', '')} (inserted)`
            });

            if (!result.success || !result.node) {
                console.error(`[ConnectionMenu] Failed to create node type: ${nodeType}`, result.error);
                return;
            }

            const newNode = result.node;

            // Get first output port of fromNode
            const fromNodeOutputs = Array.from(fromNode.outputs.values());
            const fromOutputPort = fromNodeOutputs.find(p => p.id === connection.fromPortId);

            // Get first input port of toNode
            const toNodeInputs = Array.from(toNode.inputs.values());
            const toInputPort = toNodeInputs.find(p => p.id === connection.toPortId);

            // Get first input/output of new node
            const newNodeInputs = Array.from(newNode.inputs.values());
            const newNodeOutputs = Array.from(newNode.outputs.values());

            if (newNodeInputs.length === 0 || newNodeOutputs.length === 0) {
                console.error(`[ConnectionMenu] New node ${nodeType} has no input/output ports`);
                // PHASE LG-ARCH-4: Use NodeCreationService to delete completely
                if (result.layerItemId) {
                    nodeCreationService.deleteNodeCompletely(result.layerItemId);
                }
                return;
            }

            const newNodeInput = newNodeInputs[0];
            const newNodeOutput = newNodeOutputs[0];

            // Remove old connection
            graph.removeConnection(connection.id);

            // Create two new connections:
            // fromNode → newNode
            // newNode → toNode
            const connection1 = new Connection(
                fromNode.id,
                connection.fromPortId,
                newNode.id,
                newNodeInput.id
            );

            const connection2 = new Connection(
                newNode.id,
                newNodeOutput.id,
                toNode.id,
                connection.toPortId
            );

            graph.addConnection(connection1);
            graph.addConnection(connection2);

            // BUGFIX BUG-011: Add new node to group if fromNode or toNode is in a group
            try {
                const groupService = LogicGraphGroupService.getInstance();
                const allGroups = groupService.getAllGroups();

                // Find group containing fromNode or toNode (exclude temp selection group)
                const TEMP_GROUP_ID = '__temp_selection_group__';
                const parentGroup = allGroups.find(g =>
                    g.id !== TEMP_GROUP_ID &&
                    (g.nodeIds?.includes(fromNode.id) || g.nodeIds?.includes(toNode.id))
                );

                if (parentGroup) {
                    groupService.addNodeToGroup(newNode.id, parentGroup.id);
                    console.log(`[ConnectionMenu] ✅ Added inserted node to group: ${parentGroup.name}`);

                    // BUGFIX BUG-011 Part 2: Update group bounds to include new node
                    const boundsService = GroupBoundsService.getInstance();
                    const allNodes = Array.from(graph.nodes.values()) as any[];
                    boundsService.updateGroupBounds(parentGroup.id, allNodes, groupService);

                    // BUGFIX BUG-011 Part 3: Fire event to update Layers Panel
                    EventBus.getInstance().publish('logicgraph:groups-updated', {
                        groups: groupService.getAllGroups()
                    });
                }
            } catch (err) {
                console.warn('[ConnectionMenu] Failed to add node to group:', err);
            }

            // Trigger re-render
            onNodeInserted();

        } catch (error) {
            console.error('[ConnectionMenu] Error inserting node:', error);
        } finally {
            setMenuOpen(false);
        }
    };

    const handleCloseMenu = () => {
        setMenuOpen(false);
    };

    // Group nodes by category (use filtered compatibleNodes instead of all NODE_OPTIONS)
    const nodesByCategory = compatibleNodes.reduce((acc, node) => {
        if (!acc[node.category]) {
            acc[node.category] = [];
        }
        acc[node.category].push(node);
        return acc;
    }, {} as Record<string, NodeOption[]>);

    // Check if there are any compatible nodes
    const hasCompatibleNodes = compatibleNodes.length > 0;

    return (
        <>
            {/* + Symbol Button */}
            <g transform={`translate(${midX}, ${midY})`}>
                {/* Larger invisible click area (solves Node overlap issue) */}
                <circle
                    cx={0}
                    cy={0}
                    r={20}
                    fill="transparent"
                    style={{ cursor: 'pointer' }}
                    onClick={handlePlusClick}
                />
                {/* Visible + symbol */}
                <circle
                    cx={0}
                    cy={0}
                    r={12}
                    fill="#0e639c"
                    stroke="#fff"
                    strokeWidth="2"
                    style={{ pointerEvents: 'none' }}
                />
                <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#fff"
                    style={{ fontSize: '16px', fontWeight: 'bold', pointerEvents: 'none' }}
                >
                    +
                </text>
            </g>

            {/* Context Menu - Rendered via Portal outside SVG */}
            {menuOpen && createPortal(
                <>
                    {/* Backdrop */}
                    <div
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            zIndex: 9998,
                        }}
                        onClick={handleCloseMenu}
                    />

                    {/* Menu */}
                    <div
                        style={{
                            position: 'fixed',
                            left: menuPosition.x,
                            top: menuPosition.y,
                            zIndex: 9999,
                            backgroundColor: '#2d2d2d',
                            border: '1px solid #555',
                            borderRadius: '4px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                            minWidth: '200px',
                            maxHeight: '400px',
                            overflowY: 'auto',
                        }}
                    >
                        <div style={{ padding: '8px 12px', borderBottom: '1px solid #444', fontWeight: 600, color: '#ccc' }}>
                            Insert Node
                        </div>

                        {!hasCompatibleNodes && (
                            <div style={{ padding: '12px', color: '#888', fontSize: '12px', textAlign: 'center' }}>
                                No compatible nodes available<br />
                                <span style={{ fontSize: '11px', color: '#666' }}>
                                    Port types: {String(fromPortType)} → {String(toPortType)}
                                </span>
                            </div>
                        )}

                        {hasCompatibleNodes && Object.entries(nodesByCategory).map(([category, nodes]) => (
                            <div key={category}>
                                <div style={{ padding: '6px 12px', fontSize: '11px', color: '#888', textTransform: 'uppercase' }}>
                                    {category}
                                </div>
                                {nodes.map(node => (
                                    <div
                                        key={node.type}
                                        style={{
                                            padding: '8px 16px',
                                            cursor: 'pointer',
                                            color: '#ccc',
                                            fontSize: '13px',
                                        }}
                                        onClick={() => handleNodeSelect(node.type)}
                                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3a')}
                                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                                    >
                                        {node.displayName}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </>,
                document.body // Render menu outside SVG in document body
            )}
        </>
    );
};

export default ConnectionMenu;
