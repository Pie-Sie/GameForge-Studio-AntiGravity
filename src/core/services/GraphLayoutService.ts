/**
 * GraphLayoutService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_GRAPH_LAYOUT__?: boolean;
    __TRIGGER_GRAPH_LAYOUT__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_GRAPH_LAYOUT__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [User Clicks Layout Button / Auto-Layout]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyHierarchicalLayout │ → Top-down layer-based layout
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyGridLayout()       │ → 4-column grid arrangement
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyForceDirectedLayout│ → Spring model simulation (50 iterations)
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyCircularLayout()   │ → Nodes on circle perimeter
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyLeftToRightLayout  │ → Horizontal flow (LTR)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - 5 layout algorithms (Hierarchical, Grid, Force, Circular, LTR)
 * - Topological sorting for layer calculation
 * - Partial layout support (selected nodes only)
 * - Preserves original anchor position
 */

import { Graph } from '../graph/Graph';
import { NodeBase } from '../graph/NodeBase';
import { createNode } from '../graph/nodeFactory';
import { Connection } from '../graph/Connection';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('graph-layout', () => {
    console.log('[GraphLayoutService] 🎯 TRIGGERED - Static utility class with layout algorithms');
});

export class GraphLayoutService {
    private static readonly NODE_WIDTH = 200;
    private static readonly NODE_HEIGHT = 100;
    private static readonly HORIZONTAL_SPACING = 150;
    private static readonly VERTICAL_SPACING = 120;

    /**
     * Layout 1: Hierarchical Top-Down
     * Nodes werden in Schichten von oben nach unten angeordnet
     * Layer 0 = Nodes ohne Inputs, Layer N = max(parent layers) + 1
     */
    static applyHierarchicalLayout(graph: Graph): void {
        console.log('[GraphLayoutService] Applying Hierarchical Layout');
        
        const nodes = Array.from(graph.nodes.values());
        if (nodes.length === 0) return;

        // Calculate layers (topological sort)
        const layers = this.calculateNodeLayers(graph);
        const nodesByLayer: Map<number, NodeBase[]> = new Map();
        
        layers.forEach((layer, nodeId) => {
            const node = graph.nodes.get(nodeId);
            if (node) {
                if (!nodesByLayer.has(layer)) {
                    nodesByLayer.set(layer, []);
                }
                nodesByLayer.get(layer)!.push(node);
            }
        });

        // Position nodes layer by layer
        let currentY = 100;
        const sortedLayers = Array.from(nodesByLayer.keys()).sort((a, b) => a - b);
        
        sortedLayers.forEach(layerIndex => {
            const layerNodes = nodesByLayer.get(layerIndex)!;
            const totalWidth = layerNodes.length * (this.NODE_WIDTH + this.HORIZONTAL_SPACING);
            let currentX = (1200 - totalWidth) / 2; // Center horizontally
            
            layerNodes.forEach(node => {
                node.x = currentX;
                node.y = currentY;
                currentX += this.NODE_WIDTH + this.HORIZONTAL_SPACING;
            });
            
            currentY += this.NODE_HEIGHT + this.VERTICAL_SPACING;
        });

        console.log('[GraphLayoutService] Hierarchical Layout applied:', {
            layers: sortedLayers.length,
            nodesPositioned: nodes.length
        });
    }

    /**
     * Layout 2: Grid Layout
     * Nodes in gleichmäßigem Raster anordnen (4 Spalten)
     */
    static applyGridLayout(graph: Graph): void {
        console.log('[GraphLayoutService] Applying Grid Layout');
        
        const nodes = Array.from(graph.nodes.values());
        if (nodes.length === 0) return;

        const COLUMNS = 4;
        const START_X = 100;
        const START_Y = 100;

        nodes.forEach((node, index) => {
            const col = index % COLUMNS;
            const row = Math.floor(index / COLUMNS);
            
            node.x = START_X + col * (this.NODE_WIDTH + this.HORIZONTAL_SPACING);
            node.y = START_Y + row * (this.NODE_HEIGHT + this.VERTICAL_SPACING);
        });

        console.log('[GraphLayoutService] Grid Layout applied:', {
            columns: COLUMNS,
            rows: Math.ceil(nodes.length / COLUMNS),
            nodesPositioned: nodes.length
        });
    }

    /**
     * Layout 3: Force-Directed Layout (Spring Model)
     * Nodes repellieren sich, Connections ziehen sich an
     */
    static applyForceDirectedLayout(graph: Graph): void {
        console.log('[GraphLayoutService] Applying Force-Directed Layout');
        
        const nodes = Array.from(graph.nodes.values());
        if (nodes.length === 0) return;

        const ITERATIONS = 50;
        const REPULSION = 5000;
        const ATTRACTION = 0.1;
        const DAMPING = 0.5;

        // Initialize velocities
        const velocities = new Map<string, { vx: number, vy: number }>();
        nodes.forEach(node => {
            velocities.set(node.id, { vx: 0, vy: 0 });
        });

        // Simulation loop
        for (let iter = 0; iter < ITERATIONS; iter++) {
            // Reset forces
            nodes.forEach(node => {
                const vel = velocities.get(node.id)!;
                vel.vx = 0;
                vel.vy = 0;
            });

            // Repulsion between all nodes
            for (let i = 0; i < nodes.length; i++) {
                for (let j = i + 1; j < nodes.length; j++) {
                    const nodeA = nodes[i];
                    const nodeB = nodes[j];
                    const dx = nodeB.x - nodeA.x;
                    const dy = nodeB.y - nodeA.y;
                    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                    
                    const force = REPULSION / (distance * distance);
                    const fx = (dx / distance) * force;
                    const fy = (dy / distance) * force;

                    const velA = velocities.get(nodeA.id)!;
                    const velB = velocities.get(nodeB.id)!;
                    velA.vx -= fx;
                    velA.vy -= fy;
                    velB.vx += fx;
                    velB.vy += fy;
                }
            }

            // Attraction along connections
            graph.connections.forEach(connection => {
                const fromNode = graph.nodes.get(connection.fromNodeId);
                const toNode = graph.nodes.get(connection.toNodeId);
                
                if (fromNode && toNode) {
                    const dx = toNode.x - fromNode.x;
                    const dy = toNode.y - fromNode.y;
                    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                    
                    const force = distance * ATTRACTION;
                    const fx = (dx / distance) * force;
                    const fy = (dy / distance) * force;

                    const velFrom = velocities.get(fromNode.id)!;
                    const velTo = velocities.get(toNode.id)!;
                    velFrom.vx += fx;
                    velFrom.vy += fy;
                    velTo.vx -= fx;
                    velTo.vy -= fy;
                }
            });

            // Apply velocities with damping
            nodes.forEach(node => {
                const vel = velocities.get(node.id)!;
                node.x += vel.vx * DAMPING;
                node.y += vel.vy * DAMPING;
                
                // Keep in bounds
                node.x = Math.max(50, Math.min(1500, node.x));
                node.y = Math.max(50, Math.min(900, node.y));
            });
        }

        console.log('[GraphLayoutService] Force-Directed Layout applied:', {
            iterations: ITERATIONS,
            nodesPositioned: nodes.length
        });
    }

    /**
     * Layout 4: Circular Layout
     * Nodes in Kreisform anordnen
     */
    static applyCircularLayout(graph: Graph): void {
        console.log('[GraphLayoutService] Applying Circular Layout');
        
        const nodes = Array.from(graph.nodes.values());
        if (nodes.length === 0) return;

        const CENTER_X = 600;
        const CENTER_Y = 400;
        const RADIUS = 300;

        nodes.forEach((node, index) => {
            const angle = (index / nodes.length) * Math.PI * 2;
            node.x = CENTER_X + Math.cos(angle) * RADIUS;
            node.y = CENTER_Y + Math.sin(angle) * RADIUS;
        });

        console.log('[GraphLayoutService] Circular Layout applied:', {
            radius: RADIUS,
            nodesPositioned: nodes.length
        });
    }

    /**
     * Layout 5: Left-to-Right Flow (Connection-Based)
     * Nodes werden basierend auf Connections von links nach rechts angeordnet
     * Ähnlich wie Hierarchical aber horizontal
     */
    static applyLeftToRightLayout(graph: Graph): void {
        console.log('[GraphLayoutService] Applying Left-to-Right Layout');
        
        const nodes = Array.from(graph.nodes.values());
        if (nodes.length === 0) return;

        // Calculate layers (same as hierarchical but horizontal)
        const layers = this.calculateNodeLayers(graph);
        const nodesByLayer: Map<number, NodeBase[]> = new Map();
        
        layers.forEach((layer, nodeId) => {
            const node = graph.nodes.get(nodeId);
            if (node) {
                if (!nodesByLayer.has(layer)) {
                    nodesByLayer.set(layer, []);
                }
                nodesByLayer.get(layer)!.push(node);
            }
        });

        // Position nodes layer by layer (HORIZONTAL)
        let currentX = 100;
        const sortedLayers = Array.from(nodesByLayer.keys()).sort((a, b) => a - b);
        
        sortedLayers.forEach(layerIndex => {
            const layerNodes = nodesByLayer.get(layerIndex)!;
            const totalHeight = layerNodes.length * (this.NODE_HEIGHT + this.VERTICAL_SPACING);
            let currentY = (800 - totalHeight) / 2; // Center vertically
            
            layerNodes.forEach(node => {
                node.x = currentX;
                node.y = currentY;
                currentY += this.NODE_HEIGHT + this.VERTICAL_SPACING;
            });
            
            currentX += this.NODE_WIDTH + this.HORIZONTAL_SPACING;
        });

        console.log('[GraphLayoutService] Left-to-Right Layout applied:', {
            layers: sortedLayers.length,
            nodesPositioned: nodes.length
        });
    }

    /**
     * Helper: Calculate node layers (topological sort)
     * Returns Map<nodeId, layerIndex>
     */
    private static calculateNodeLayers(graph: Graph): Map<string, number> {
        const layers = new Map<string, number>();
        const inDegree = new Map<string, number>();
        
        // Initialize in-degree count
        graph.nodes.forEach((node) => {
            inDegree.set(node.id, 0);
        });
        
        // Count incoming connections
        graph.connections.forEach(conn => {
            const current = inDegree.get(conn.toNodeId) || 0;
            inDegree.set(conn.toNodeId, current + 1);
        });
        
        // Find nodes with no incoming connections (layer 0)
        const queue: string[] = [];
        inDegree.forEach((degree, nodeId) => {
            if (degree === 0) {
                layers.set(nodeId, 0);
                queue.push(nodeId);
            }
        });
        
        // Process queue (BFS)
        while (queue.length > 0) {
            const currentId = queue.shift()!;
            const currentLayer = layers.get(currentId)!;
            
            // Find all outgoing connections
            graph.connections.forEach(conn => {
                if (conn.fromNodeId === currentId) {
                    const targetId = conn.toNodeId;
                    const currentInDegree = inDegree.get(targetId)!;
                    inDegree.set(targetId, currentInDegree - 1);
                    
                    // Update layer (max of parent layers + 1)
                    const existingLayer = layers.get(targetId);
                    const newLayer = currentLayer + 1;
                    if (existingLayer === undefined || newLayer > existingLayer) {
                        layers.set(targetId, newLayer);
                    }
                    
                    if (inDegree.get(targetId) === 0) {
                        queue.push(targetId);
                    }
                }
            });
        }
        
        // Nodes without connections get layer 0
        graph.nodes.forEach(node => {
            if (!layers.has(node.id)) {
                layers.set(node.id, 0);
            }
        });
        
        return layers;
    }

    /**
     * Apply one of the supported layouts only to a subset of nodes in the same graph.
     * Implementation detail: builds a temporary subgraph containing only the selected nodes
     * (and internal connections), runs the layout there, then maps the new positions back
     * to the original graph, preserving the original top-left anchor of the selection.
     */
    static applyLayoutToNodes(graph: Graph, nodeIds: string[], mode: 'hierarchical' | 'grid' | 'force' | 'circular' | 'ltr'): void {
        if (!nodeIds || nodeIds.length === 0) return;

        // Build subgraph manually without dynamic require (ESM friendly)
        const sub = new Graph();

        // Clone selected nodes into subgraph (preserve IDs)
        nodeIds.forEach((id: string) => {
            const n = graph.nodes.get(id);
            if (!n) return;
            const s = n.serialize();
            // We can re-use existing instance type by constructor name via createNode
            // createNode may return null if type unsupported
            // Fallback: skip node if createNode fails
            const clone = createNode(s.type, s.x, s.y);
            if (!clone) return;
            clone.id = s.id;
            sub.addNode(clone);
        });

        // Add internal connections only
        graph.connections.forEach((conn) => {
            if (nodeIds.includes(conn.fromNodeId) && nodeIds.includes(conn.toNodeId)) {
                const c = new Connection(conn.fromNodeId, conn.fromPortId, conn.toNodeId, conn.toPortId);
                c.id = conn.id;
                sub.addConnection(c);
            }
        });

        // Compute original selection top-left anchor
        let origMinX = Infinity, origMinY = Infinity;
        nodeIds.forEach(id => {
            const n = graph.nodes.get(id);
            if (n) {
                origMinX = Math.min(origMinX, n.x);
                origMinY = Math.min(origMinY, n.y);
            }
        });
        if (!isFinite(origMinX) || !isFinite(origMinY)) return;

        // Run layout on subgraph
        switch (mode) {
            case 'hierarchical': this.applyHierarchicalLayout(sub); break;
            case 'grid': this.applyGridLayout(sub); break;
            case 'force': this.applyForceDirectedLayout(sub); break;
            case 'circular': this.applyCircularLayout(sub); break;
            case 'ltr': this.applyLeftToRightLayout(sub); break;
        }

        // Compute new min to align back to original anchor
        let newMinX = Infinity, newMinY = Infinity;
        nodeIds.forEach(id => {
            const n = sub.nodes.get(id);
            if (n) {
                newMinX = Math.min(newMinX, n.x);
                newMinY = Math.min(newMinY, n.y);
            }
        });
        if (!isFinite(newMinX) || !isFinite(newMinY)) return;
        const dx = origMinX - newMinX;
        const dy = origMinY - newMinY;

        // Map positions back to original graph
        nodeIds.forEach(id => {
            const src = sub.nodes.get(id);
            const dst = graph.nodes.get(id);
            if (src && dst) {
                dst.x = src.x + dx;
                dst.y = src.y + dy;
            }
        });
    }
}
