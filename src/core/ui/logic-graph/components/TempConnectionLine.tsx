import React from 'react';
import type { ConnectionDragState } from '../../../services/logicgraph/LogicGraphConnectionDragService';
import type { NodeBase } from '../../../graph/NodeBase';

interface TempConnectionLineProps {
    nodes: NodeBase[]; // PHASE 6.3.3: Changed from Graph to nodes array (Context API)
    dragState: ConnectionDragState;
}

/**
 * TempConnectionLine - Phase 6.3.3 (Bug Fix)
 * Renders temporary connection line during port-to-port drag operation
 * Shows visual feedback for connection validity (green/red)
 * 
 * BUG FIX: Changed from Graph object to nodes array (Context migration)
 */
export const TempConnectionLine: React.FC<TempConnectionLineProps> = ({ nodes, dragState }) => {
    if (!dragState.isDragging || !dragState.fromNodeId) {
        return null;
    }

    // Find source node (FIXED: nodes is array, not graph.nodes Map)
    const sourceNode = nodes.find(n => n.id === dragState.fromNodeId);
    if (!sourceNode) return null;

    // Calculate source port position
    const sourceY = sourceNode.y;
    const sourceX = dragState.isOutput 
        ? sourceNode.x + 160 // Right side for output ports
        : sourceNode.x;       // Left side for input ports

    // Target is current mouse position
    const targetX = dragState.currentX;
    const targetY = dragState.currentY;

    // Color based on validation
    const strokeColor = dragState.hoveredNodeId 
        ? (dragState.isValidConnection !== false ? '#4ade80' : '#ef4444') // Green if valid, red if invalid
        : '#6b7280'; // Gray if no target

    const strokeWidth = dragState.targetNodeId ? 2.5 : 2;
    const opacity = dragState.targetNodeId ? 0.8 : 0.5;

    return (
        <g className="temp-connection-line">
            <line
                x1={sourceX}
                y1={sourceY}
                x2={targetX}
                y2={targetY}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray="5,5"
                strokeLinecap="round"
                opacity={opacity}
                pointerEvents="none"
            />
            {/* Connection endpoint circle */}
            <circle
                cx={targetX}
                cy={targetY}
                r={4}
                fill={strokeColor}
                opacity={opacity}
                pointerEvents="none"
            />
        </g>
    );
};

export default TempConnectionLine;
