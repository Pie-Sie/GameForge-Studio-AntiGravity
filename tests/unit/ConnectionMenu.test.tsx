/**
 * Unit Tests for ConnectionMenu Component
 * 
 * Tests:
 * - Component renders + symbol at connection midpoint
 * - Click opens context menu with node categories
 * - Node selection inserts node into connection
 * - Old connection removed, two new connections created
 * - Menu closes after selection
 * - Backdrop closes menu
 */

import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConnectionMenu from '../../src/core/ui/graph/ConnectionMenu';
import { Graph } from '../../src/core/graph/Graph';
import { Connection } from '../../src/core/graph/Connection';
import { AddNode } from '../../src/core/graph/nodes/AddNode';

describe('ConnectionMenu', () => {
    let graph: Graph;
    let connection: Connection;
    let mockOnNodeInserted: jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();
        
        // Create graph with two nodes and one connection
        graph = new Graph();
        
        const node1 = new AddNode(100, 100);
        const node2 = new AddNode(300, 100);
        
        graph.addNode(node1);
        graph.addNode(node2);
        
        // Get output port from node1 and input port from node2
        const node1Outputs = Array.from(node1.outputs.values());
        const node2Inputs = Array.from(node2.inputs.values());
        
        connection = new Connection(
            node1.id,
            node1Outputs[0].id,
            node2.id,
            node2Inputs[0].id
        );
        
        graph.addConnection(connection);
        
        mockOnNodeInserted = jest.fn();
    });

    test('renders + symbol at connection midpoint', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Check that circle (+ symbol) is rendered
        const circles = container.querySelectorAll('circle');
        expect(circles.length).toBeGreaterThan(0);
        
        // Check that + text is present
        const plusText = container.querySelector('text');
        expect(plusText?.textContent).toBe('+');
    });

    test('click opens context menu with node categories', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Find + symbol circle
        const circles = container.querySelectorAll('circle');
        const plusCircle = Array.from(circles).find(c => 
            c.getAttribute('fill') === '#0e639c'
        );
        
        expect(plusCircle).toBeTruthy();
        
        if (plusCircle) {
            // Click + symbol
            fireEvent.click(plusCircle);
            
            // Check that menu opened
            expect(screen.getByText('Insert Node')).toBeTruthy();
            
            // Check that categories are present
            expect(screen.getByText('Math')).toBeTruthy();
            expect(screen.getByText('Stat')).toBeTruthy();
            expect(screen.getByText('Logic')).toBeTruthy();
            expect(screen.getByText('Value')).toBeTruthy();
        }
    });

    test('node selection inserts node into connection', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        const initialNodeCount = graph.nodes.size;
        const initialConnectionCount = graph.connections.size;
        
        // Click + symbol
        const circles = container.querySelectorAll('circle');
        const plusCircle = Array.from(circles).find(c => 
            c.getAttribute('fill') === '#0e639c'
        );
        
        if (plusCircle) {
            fireEvent.click(plusCircle);
            
            // Select AddNode from menu
            const addNodeOption = screen.getByText('Add');
            fireEvent.click(addNodeOption);
            
            // Check that new node was added
            expect(graph.nodes.size).toBe(initialNodeCount + 1);
            
            // Check that old connection was removed and two new connections created
            // Old connection removed: -1
            // Two new connections created: +2
            // Net change: +1
            expect(graph.connections.size).toBe(initialConnectionCount + 1);
            
            // Check that callback was called
            expect(mockOnNodeInserted).toHaveBeenCalledTimes(1);
        }
    });

    test('menu closes after node selection', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Click + symbol
        const circles = container.querySelectorAll('circle');
        const plusCircle = Array.from(circles).find(c => 
            c.getAttribute('fill') === '#0e639c'
        );
        
        if (plusCircle) {
            fireEvent.click(plusCircle);
            
            // Menu should be open
            expect(screen.getByText('Insert Node')).toBeTruthy();
            
            // Select node
            const addNodeOption = screen.getByText('Add');
            fireEvent.click(addNodeOption);
            
            // Menu should be closed
            expect(screen.queryByText('Insert Node')).toBeNull();
        }
    });

    test('backdrop click closes menu', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Click + symbol
        const circles = container.querySelectorAll('circle');
        const plusCircle = Array.from(circles).find(c => 
            c.getAttribute('fill') === '#0e639c'
        );
        
        if (plusCircle) {
            fireEvent.click(plusCircle);
            
            // Menu should be open
            expect(screen.getByText('Insert Node')).toBeTruthy();
            
            // Find backdrop (fixed position div with zIndex 9998)
            const backdrop = document.querySelector('div[style*="position: fixed"]');
            expect(backdrop).toBeTruthy();
            
            if (backdrop) {
                // Click backdrop
                fireEvent.click(backdrop);
                
                // Menu should be closed
                expect(screen.queryByText('Insert Node')).toBeNull();
            }
        }
    });

    test('calculates correct midpoint for + symbol placement', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Get nodes
        const node1 = graph.nodes.get(connection.fromNodeId);
        const node2 = graph.nodes.get(connection.toNodeId);
        
        expect(node1).toBeTruthy();
        expect(node2).toBeTruthy();
        
        if (node1 && node2) {
            const expectedMidX = (node1.x + node2.x) / 2;
            const expectedMidY = (node1.y + node2.y) / 2;
            
            // Check that g element has correct transform
            const gElement = container.querySelector(`g[transform*="${expectedMidX}"]`);
            expect(gElement).toBeTruthy();
        }
    });

    test('handles missing nodes gracefully', () => {
        // Create connection with invalid node IDs
        const invalidConnection = new Connection(
            'invalid-node-1',
            'port1',
            'invalid-node-2',
            'port2'
        );
        
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={invalidConnection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Should render nothing (null)
        const gElements = container.querySelectorAll('g');
        expect(gElements.length).toBe(0);
    });

    test('node options include all categories', () => {
        const { container } = render(
            <svg>
                <ConnectionMenu
                    connection={connection}
                    graph={graph}
                    onNodeInserted={mockOnNodeInserted}
                />
            </svg>
        );
        
        // Click + symbol
        const circles = container.querySelectorAll('circle');
        const plusCircle = Array.from(circles).find(c => 
            c.getAttribute('fill') === '#0e639c'
        );
        
        if (plusCircle) {
            fireEvent.click(plusCircle);
            
            // Check all expected categories
            expect(screen.getByText('Math')).toBeTruthy();
            expect(screen.getByText('Stat')).toBeTruthy();
            expect(screen.getByText('Logic')).toBeTruthy();
            expect(screen.getByText('Value')).toBeTruthy();
            
            // Check some expected nodes
            expect(screen.getByText('Add')).toBeTruthy();
            expect(screen.getByText('Subtract')).toBeTruthy();
            expect(screen.getByText('Get Stat')).toBeTruthy();
            expect(screen.getByText('If/Else')).toBeTruthy();
        }
    });
});
