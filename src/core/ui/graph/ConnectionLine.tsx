import React, { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Connection } from '../../graph/Connection';
import { Graph } from '../../graph/Graph';

/**
 * Connection Line Component
 * 
 * Renders a connection line with:
 * - Right-click context menu (Disconnect option)
 * - Visual feedback on hover
 * - Drag-to-disconnect feature (optional for Superadmin)
 * 
 * Use Case:
 * - Template Admin: Right-click → Disconnect
 * - Superadmin: Can enable drag-to-disconnect in settings
 * 
 * @component
 */

interface ConnectionLineProps {
    connection: Connection;
    graph: Graph;
    onDisconnect: () => void; // Callback to trigger re-render after disconnect
    superadminMode?: boolean; // Enable drag-to-disconnect feature
    selected?: boolean;
    onSelect?: (id: string) => void;
    rmbEnabled?: boolean;
}

const ConnectionLine: React.FC<ConnectionLineProps> = ({ 
    connection, 
    graph, 
    onDisconnect,
    superadminMode = false,
    selected = false,
    onSelect,
    rmbEnabled = true
}) => {
    const [contextMenuOpen, setContextMenuOpen] = useState(false);
    const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
    const [isHovered, setIsHovered] = useState(false);

    // Get from/to nodes
    const fromNode = graph.nodes.get(connection.fromNodeId);
    const toNode = graph.nodes.get(connection.toNodeId);

    if (!fromNode || !toNode) return null;

    // Calculate connection line path (Bezier curve)
    const fromPort = fromNode.outputs.get(connection.fromPortId);
    const toPort = toNode.inputs.get(connection.toPortId);

    if (!fromPort || !toPort) return null;

    // Port positions (approximate - should match Node.tsx calculations)
    const PORT_RADIUS = 8;
    const PORT_MARGIN_Y = 20;
    const HEADER_HEIGHT = 30;
    const nodeWidth = 200;

    // Find port indices for Y calculation
    const fromPortIndex = Array.from(fromNode.outputs.keys()).findIndex(id => id === connection.fromPortId);
    const toPortIndex = Array.from(toNode.inputs.keys()).findIndex(id => id === connection.toPortId);

    const fromX = fromNode.x + nodeWidth; // Output port on right
    const fromY = fromNode.y + HEADER_HEIGHT + PORT_MARGIN_Y + fromPortIndex * (PORT_RADIUS * 2 + PORT_MARGIN_Y);
    const toX = toNode.x; // Input port on left
    const toY = toNode.y + HEADER_HEIGHT + PORT_MARGIN_Y + toPortIndex * (PORT_RADIUS * 2 + PORT_MARGIN_Y);

    // Bezier curve control points
    const controlOffset = Math.abs(toX - fromX) * 0.5;
    const controlX1 = fromX + controlOffset;
    const controlY1 = fromY;
    const controlX2 = toX - controlOffset;
    const controlY2 = toY;

    const path = `M ${fromX} ${fromY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${toX} ${toY}`;

    /**
     * Handle right-click on connection line
     */
    const handleContextMenu = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!rmbEnabled) return;
        setContextMenuPosition({ x: e.clientX, y: e.clientY });
        setContextMenuOpen(true);
    }, [connection.id, rmbEnabled]);

    /**
     * Handle disconnect action
     */
    const handleDisconnect = useCallback(() => {
        // Remove connection from graph
        graph.removeConnection(connection.id);
        
        // Close menu
        setContextMenuOpen(false);
        
        // Notify parent to re-render
        onDisconnect();
    }, [connection, graph, onDisconnect]);

    /**
     * Close context menu when clicking outside
     */
    useEffect(() => {
        if (!contextMenuOpen) return;

        const handleClickOutside = () => {
            setContextMenuOpen(false);
        };

        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, [contextMenuOpen]);

    return (
        <>
            {/* Invisible Wide Hit Area for easier clicking */}
            <path
                d={path}
                fill="none"
                stroke="transparent"
                strokeWidth={20}
                style={{ cursor: 'pointer' }}
                onContextMenu={handleContextMenu}
                onClick={(e) => { e.stopPropagation(); onSelect && onSelect(connection.id); }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            />
            
            {/* Visible Connection Line */}
            <path
                d={path}
                fill="none"
                stroke={selected ? '#4da3ff' : (isHovered ? '#888' : '#555')}
                strokeWidth={selected ? 4 : (isHovered ? 3 : 2)}
                opacity={0.8}
                style={{ pointerEvents: 'none' }}
            />

            {/* Context Menu (rendered in document.body via portal) */}
            {contextMenuOpen && createPortal(
                <div
                    style={{
                        position: 'fixed',
                        left: contextMenuPosition.x,
                        top: contextMenuPosition.y,
                        zIndex: 10000,
                        backgroundColor: '#2d2d2d',
                        border: '1px solid #555',
                        borderRadius: '4px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                        minWidth: '150px',
                    }}
                >
                    <div
                        style={{
                            padding: '10px 16px',
                            cursor: 'pointer',
                            color: '#ff6b6b',
                            fontSize: '13px',
                            fontWeight: 500,
                        }}
                        onClick={handleDisconnect}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#3a3a3a')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                        🔌 Disconnect
                    </div>

                    {superadminMode && (
                        <div
                            style={{
                                padding: '8px 16px',
                                fontSize: '11px',
                                color: '#888',
                                borderTop: '1px solid #444',
                            }}
                        >
                            ℹ️ Superadmin: Drag to disconnect
                        </div>
                    )}
                </div>,
                document.body
            )}
        </>
    );
};

export default ConnectionLine;
