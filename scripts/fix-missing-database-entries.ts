import { dataService } from '../src/core/data/dataService';

/**
 * Browser-based workaround to create missing database entries
 * Run this via SystemTestPanel button: "Fix Missing Nodes/Widgets"
 */

export async function fixMissingDatabaseEntries() {
    const results: string[] = [];
    
    try {
        // 1. Create CalculateStatNode
        results.push('--- Creating CalculateStatNode ---');
        const calculateStatNode: any = {
            id: 'CalculateStatNode', // Fixed ID to match node type
            type: 'CalculateStatNode',
            name: 'Calculate Stat',
            category: 'Game Logic',
            description: 'Calculates stat values with base + max + modifier for StatDisplayWidget integration.',
            config: JSON.stringify({
                ports: {
                    inputs: [
                        { id: 'entityId', name: 'Entity ID', dataType: 'string' },
                        { id: 'statName', name: 'Stat Name', dataType: 'string' },
                        { id: 'baseValue', name: 'Base Value', dataType: 'number' },
                        { id: 'modifiers', name: 'Modifiers', dataType: 'array' }
                    ],
                    outputs: [
                        { id: 'currentValue', name: 'Current Value', dataType: 'number' },
                        { id: 'maxValue', name: 'Max Value', dataType: 'number' },
                        { id: 'percentage', name: 'Percentage', dataType: 'number' }
                    ]
                }
            })
        };
        
        await dataService.create('NODES', calculateStatNode);
        results.push('✅ CalculateStatNode created successfully');
        
        // 2. Create ProgressBarWidget
        results.push('--- Creating ProgressBarWidget ---');
        const progressBarWidget: any = {
            id: 'progress-bar', // Fixed ID
            name: 'Progress Bar',
            description: 'Visual progress bar for displaying stat values (HP, XP, Loading) connected to nodes.',
            category: 'layout', // Layout category (lowercase to match database convention)
            config: JSON.stringify({
                properties: [
                    { name: 'nodeId', type: 'string', label: 'Progress Node ID', defaultValue: '', description: 'ID of the Node to connect for progress updates.' },
                    { name: 'label', type: 'string', label: 'Label', defaultValue: 'Progress', description: 'Label text displayed above the progress bar.' },
                    { name: 'showPercentage', type: 'boolean', label: 'Show Percentage', defaultValue: true, description: 'Whether to display percentage value.' },
                    { name: 'minValue', type: 'number', label: 'Min Value', defaultValue: 0, description: 'Minimum value (fallback if not provided by node).' },
                    { name: 'maxValue', type: 'number', label: 'Max Value', defaultValue: 100, description: 'Maximum value (fallback if not provided by node).' }
                ],
                styles: {
                    appearance: [
                        { name: 'barColor', type: 'color', label: 'Bar Color', defaultValue: '#4caf50', group: 'appearance' },
                        { name: 'bgColor', type: 'color', label: 'Background Color', defaultValue: '#2a2a2a', group: 'appearance' },
                        { name: 'borderRadius', type: 'number', label: 'Border Radius', defaultValue: 8, group: 'appearance' },
                        { name: 'borderWidth', type: 'number', label: 'Border Width', defaultValue: 1, group: 'appearance' },
                        { name: 'borderColor', type: 'color', label: 'Border Color', defaultValue: '#555555', group: 'appearance' }
                    ],
                    sizing: [
                        { name: 'width', type: 'string', label: 'Width', defaultValue: '100%', group: 'sizing' },
                        { name: 'height', type: 'number', label: 'Height', defaultValue: 24, group: 'sizing' }
                    ],
                    typography: [
                        { name: 'fontSize', type: 'number', label: 'Font Size', defaultValue: 12, group: 'typography' },
                        { name: 'fontWeight', type: 'string', label: 'Font Weight', defaultValue: 'bold', group: 'typography' },
                        { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#ffffff', group: 'typography' }
                    ],
                    spacing: [
                        { name: 'padding', type: 'number', label: 'Padding', defaultValue: 4, group: 'spacing' },
                        { name: 'margin', type: 'number', label: 'Margin', defaultValue: 8, group: 'spacing' }
                    ]
                }
            })
        };
        
        await dataService.create('WIDGETS', progressBarWidget);
        results.push('✅ ProgressBarWidget created successfully');
        
        results.push('--- Database Fix Complete ---');
        results.push('Please refresh the browser to see changes in LibraryPanel');
        
    } catch (err: any) {
        results.push(`❌ Error: ${err.message}`);
        console.error('Database fix error:', err);
    }
    
    return results.join('\n');
}
