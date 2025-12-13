/**
 * LogicGraphConnectionDragService
 * 
 * Minimal service for managing connection drag state during visual connection drawing.
 * Extracted from LogicGraphDragService (which was deleted as part of BUG-LG-012 fix).
 * 
 * Purpose: Track state when user is dragging from a port to create/modify connections
 */

export interface ConnectionDragState {
    isDragging: boolean;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    fromNodeId: string | null;
    fromPortId: string | null;
    fromPortType: string | null;
    isOutput: boolean;
    hoveredNodeId: string | null;
    hoveredPortId: string | null;
    existingConnectionId: string | null;
    isValidConnection?: boolean;
}

export class LogicGraphConnectionDragService {
    private static instance: LogicGraphConnectionDragService | null = null;
    private dragState: ConnectionDragState = {
        isDragging: false,
        startX: 0,
        startY: 0,
        currentX: 0,
        currentY: 0,
        fromNodeId: null,
        fromPortId: null,
        fromPortType: null,
        isOutput: false,
        hoveredNodeId: null,
        hoveredPortId: null,
        existingConnectionId: null,
        isValidConnection: true,
    };

    private constructor() {}

    static getInstance(): LogicGraphConnectionDragService {
        if (!LogicGraphConnectionDragService.instance) {
            LogicGraphConnectionDragService.instance = new LogicGraphConnectionDragService();
        }
        return LogicGraphConnectionDragService.instance;
    }

    startConnectionDrag(
        nodeId: string,
        portId: string,
        portType: string,
        isOutput: boolean,
        x: number,
        y: number,
        existingConnectionId?: string
    ): void {
        this.dragState = {
            isDragging: true,
            startX: x,
            startY: y,
            currentX: x,
            currentY: y,
            fromNodeId: nodeId,
            fromPortId: portId,
            fromPortType: portType,
            isOutput,
            hoveredNodeId: null,
            hoveredPortId: null,
            existingConnectionId: existingConnectionId || null,
            isValidConnection: true,
        };
    }

    updateConnectionDrag(x: number, y: number, _nodes?: unknown[]): void {
        if (this.dragState.isDragging) {
            this.dragState.currentX = x;
            this.dragState.currentY = y;
        }
    }

    endConnectionDrag(): boolean {
        const wasDragging = this.dragState.isDragging;
        this.dragState = {
            isDragging: false,
            startX: 0,
            startY: 0,
            currentX: 0,
            currentY: 0,
            fromNodeId: null,
            fromPortId: null,
            fromPortType: null,
            isOutput: false,
            hoveredNodeId: null,
            hoveredPortId: null,
            existingConnectionId: null,
            isValidConnection: true,
        };
        return wasDragging ? false : false;
    }

    getConnectionDragState(): ConnectionDragState {
        return { ...this.dragState };
    }

    setHoveredPort(nodeId: string | null, portId: string | null, isValidConnection = true): void {
        if (this.dragState.isDragging) {
            this.dragState.hoveredNodeId = nodeId;
            this.dragState.hoveredPortId = portId;
            this.dragState.isValidConnection = isValidConnection;
        }
    }
}
