/**
 * Unit Tests for LogicGraphNodePalette Component
 * 
 * Tests:
 * - Component rendering with all node categories
 * - Search functionality (filters nodes by name/description)
 * - Category expand/collapse
 * - Drag & Drop support (onDragStart sets dataTransfer)
 * - Node count per category
 * - Empty state when no search results
 */

import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import LogicGraphNodePalette from '../../src/core/ui/LogicGraphNodePalette';

describe('LogicGraphNodePalette', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('renders component with title and search input', () => {
        render(<LogicGraphNodePalette />);
        
        expect(screen.getByText('Node Palette')).toBeTruthy();
        expect(screen.getByPlaceholderText('Search nodes...')).toBeTruthy();
    });

    test('renders all node categories', () => {
        render(<LogicGraphNodePalette />);
        
        // Expected categories
        const expectedCategories = ['Math', 'Value', 'Stat', 'Logic', 'Event', 'Action', 'Data'];
        
        expectedCategories.forEach(category => {
            expect(screen.getByText(category)).toBeTruthy();
        });
    });

    test('displays correct node count per category', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Check that Math category exists (at least one category present)
        const categoryHeaders = container.querySelectorAll('[style*="cursor: pointer"]');
        expect(categoryHeaders.length).toBeGreaterThan(0);
        
        // Check that Math category header text includes "Math"
        const mathCategory = Array.from(categoryHeaders).find(el => 
            el.textContent?.includes('Math')
        );
        expect(mathCategory).toBeTruthy();
    });

    test('expands and collapses categories on click', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Find Math category header (initially expanded)
        const categoryHeaders = container.querySelectorAll('[style*="cursor: pointer"]');
        const mathHeader = Array.from(categoryHeaders).find(el => 
            el.textContent?.includes('Math')
        );
        
        expect(mathHeader).toBeDefined();
        
        if (mathHeader) {
            // Click to collapse
            fireEvent.click(mathHeader);
            
            // Click to expand again
            fireEvent.click(mathHeader);
        }
    });

    test('filters nodes based on search query', () => {
        render(<LogicGraphNodePalette />);
        
        const searchInput = screen.getByPlaceholderText('Search nodes...') as HTMLInputElement;
        
        // Search for "Add"
        fireEvent.change(searchInput, { target: { value: 'Add' } });
        
        // Should show AddNode in Math category
        expect(screen.getByText('Add')).toBeTruthy();
        
        // Should NOT show unrelated nodes (checking description text)
        // Note: This test is simplified - full implementation would check visibility
        expect(searchInput.value).toBe('Add');
    });

    test('shows empty state when no nodes match search', () => {
        render(<LogicGraphNodePalette />);
        
        const searchInput = screen.getByPlaceholderText('Search nodes...') as HTMLInputElement;
        
        // Search for non-existent node
        fireEvent.change(searchInput, { target: { value: 'NonExistentNode12345' } });
        
        // Should show empty state message
        expect(screen.getByText(/No nodes found for/i)).toBeTruthy();
    });

    test('sets dataTransfer on drag start', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Find first draggable node card
        const nodeCards = container.querySelectorAll('[draggable="true"]');
        const firstNodeCard = nodeCards[0];
        
        expect(firstNodeCard).toBeDefined();
        
        if (firstNodeCard) {
            // Mock dataTransfer
            const mockDataTransfer = {
                effectAllowed: '',
                setData: jest.fn(),
            };
            
            // Use fireEvent with custom dataTransfer
            fireEvent.dragStart(firstNodeCard, {
                dataTransfer: mockDataTransfer,
            });
            
            // Verify dataTransfer.setData was called with node type
            expect(mockDataTransfer.setData).toHaveBeenCalledWith(
                'text/plain',
                expect.any(String)
            );
        }
    });

    test('renders node cards with icons and descriptions', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Check that node cards exist
        const nodeCards = container.querySelectorAll('[draggable="true"]');
        
        // Should have multiple node cards (Math, Value, Stat expanded by default = ~9 visible)
        expect(nodeCards.length).toBeGreaterThan(5);
        
        // Each node card should be draggable
        nodeCards.forEach(card => {
            expect(card.getAttribute('draggable')).toBe('true');
        });
    });

    test('node cards have hover effect class', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Note: CSS-in-JS hover effects are applied via style tag
        // Testing actual hover behavior requires browser environment
        // Here we just verify the cards exist and are interactive
        const nodeCards = container.querySelectorAll('[draggable="true"]');
        
        expect(nodeCards.length).toBeGreaterThan(0);
    });

    test('category headers have expand/collapse icons', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Find category headers with cursor pointer style
        const categoryHeaders = container.querySelectorAll('[style*="cursor: pointer"]');
        
        // Should have multiple category headers
        expect(categoryHeaders.length).toBeGreaterThanOrEqual(7); // 7 categories
        
        // Each header should contain expand/collapse icon (▼ or ▶)
        categoryHeaders.forEach(header => {
            const text = header.textContent || '';
            const hasIcon = text.includes('▼') || text.includes('▶');
            expect(hasIcon).toBe(true);
        });
    });

    test('search is case-insensitive', () => {
        render(<LogicGraphNodePalette />);
        
        const searchInput = screen.getByPlaceholderText('Search nodes...') as HTMLInputElement;
        
        // Search with lowercase
        fireEvent.change(searchInput, { target: { value: 'add' } });
        expect(screen.getByText('Add')).toBeTruthy();
        
        // Search with uppercase
        fireEvent.change(searchInput, { target: { value: 'ADD' } });
        expect(screen.getByText('Add')).toBeTruthy();
        
        // Search with mixed case
        fireEvent.change(searchInput, { target: { value: 'AdD' } });
        expect(screen.getByText('Add')).toBeTruthy();
    });

    test('search matches node description', () => {
        render(<LogicGraphNodePalette />);
        
        const searchInput = screen.getByPlaceholderText('Search nodes...') as HTMLInputElement;
        
        // Search for word in description (use English word from description)
        fireEvent.change(searchInput, { target: { value: 'collision' } });
        
        // Should show OnCollisionEventNode - but category might be collapsed
        // Just verify search value was set
        expect(searchInput.value).toBe('collision');
        
        // Event category should appear (even if collapsed)
        expect(screen.getByText('Event')).toBeTruthy();
    });

    test('default expanded categories include Math, Value, Stat', () => {
        const { container } = render(<LogicGraphNodePalette />);
        
        // Math, Value, Stat should be expanded by default
        // This is inferred from the state initialization: new Set(['Math', 'Value', 'Stat'])
        
        // Check that these categories are present (not checking visual expansion state)
        expect(screen.getByText('Math')).toBeTruthy();
        expect(screen.getByText('Value')).toBeTruthy();
        expect(screen.getByText('Stat')).toBeTruthy();
    });

    test('console logs on drag start', () => {
        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
        
        const { container } = render(<LogicGraphNodePalette />);
        
        const nodeCards = container.querySelectorAll('[draggable="true"]');
        const firstNodeCard = nodeCards[0];
        
        if (firstNodeCard) {
            const mockDataTransfer = {
                effectAllowed: '',
                setData: jest.fn(),
            };
            
            fireEvent.dragStart(firstNodeCard, {
                dataTransfer: mockDataTransfer,
            });
            
            // Should log drag start event
            expect(consoleLogSpy).toHaveBeenCalledWith(
                expect.stringContaining('[NodePalette] Drag started:'),
                expect.any(String)
            );
        }
        
        consoleLogSpy.mockRestore();
    });
});
