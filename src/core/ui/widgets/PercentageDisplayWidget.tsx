import React, { useState, useEffect, useMemo } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface PercentageDisplayWidgetProps {
    // Node Integration
    nodeMode: 'manual' | 'combined' | 'separate';
    combinedNodeId?: string;
    currentValueNodeId?: string;
    maxValueNodeId?: string;
    calculationMethod: 'percentage' | 'division' | 'ratio';
    
    // Manual Mode Values
    currentValue: number;
    minValue: number;
    maxValue: number;
    
    // Display Options
    prefix: string;
    suffix: string;
    decimals: number;
    
    // Styles
    styles?: {
        sizing?: { width?: string; height?: string };
        typography?: { fontSize?: number; fontWeight?: string; color?: string };
        alignment?: { textAlign?: 'left' | 'center' | 'right' };
        spacing?: { padding?: string; margin?: string };
        background?: { backgroundColor?: string };
        borders?: { borderRadius?: string; border?: string };
    };
}

/**
 * PercentageDisplayWidget - Text-only percentage display without visual bar
 * 
 * Purpose: Flexible layout widget for displaying calculated percentages
 * Use Cases:
 * - HP/Mana text displays (e.g., "HP: 75%")
 * - Completion indicators (e.g., "Progress: 3/10" → "30%")
 * - Status displays in custom layouts
 * 
 * Node Categories Support:
 * - Combined Mode: DOUBLE_VALUE (CalculateStatNode)
 * - Separate Mode: 2x SINGLE_VALUE (GetCurrentHealthNode + GetMaxHealthNode)
 * - Manual Mode: Static values
 */
const PercentageDisplayWidget: React.FC<PercentageDisplayWidgetProps> = ({
    nodeMode,
    combinedNodeId,
    currentValueNodeId,
    maxValueNodeId,
    calculationMethod,
    currentValue,
    minValue,
    maxValue,
    prefix,
    suffix,
    decimals,
    styles
}) => {
    const [runtimeCurrentValue, setRuntimeCurrentValue] = useState(currentValue);
    const [runtimeMaxValue, setRuntimeMaxValue] = useState(maxValue);

    // Calculate percentage - useMemo recalculates when dependencies change
    const percentage = useMemo(() => {
        if (runtimeMaxValue === 0) return 0;
        
        // Clamp current value to [minValue, max] range
        const adjustedValue = Math.max(minValue, Math.min(runtimeCurrentValue, runtimeMaxValue));
        
        let result = 0;
        switch (calculationMethod) {
            case 'percentage':
                // Direct percentage: current is already 0-100
                result = adjustedValue;
                break;
            case 'division':
                // Division: (current / max) * 100
                result = (adjustedValue / runtimeMaxValue) * 100;
                break;
            case 'ratio':
                // Ratio: current / max (0-1), then scale to 0-100
                result = (adjustedValue / runtimeMaxValue) * 100;
                break;
        }
        
        // Clamp final result to 0-100
        return Math.max(0, Math.min(100, result));
    }, [runtimeCurrentValue, runtimeMaxValue, calculationMethod, minValue]);

    // Node Mode: Combined Node
    useEffect(() => {
        if (nodeMode === 'combined' && combinedNodeId) {
            const eventBus = EventBus.getInstance();
            
            const handleValue = (data: any) => {
                if (data && typeof data.current === 'number' && typeof data.max === 'number') {
                    setRuntimeCurrentValue(data.current);
                    setRuntimeMaxValue(data.max);
                }
            };
            
            eventBus.subscribe(`node:value:${combinedNodeId}`, handleValue);
            
            return () => {
                eventBus.unsubscribe(`node:value:${combinedNodeId}`, handleValue);
            };
        }
    }, [nodeMode, combinedNodeId]);

    // Node Mode: Separate Nodes
    useEffect(() => {
        if (nodeMode === 'separate') {
            const eventBus = EventBus.getInstance();
            const handlers: Array<{ event: string; handler: (data: any) => void }> = [];
            
            if (currentValueNodeId) {
                const handleCurrent = (data: any) => {
                    if (typeof data === 'number') {
                        setRuntimeCurrentValue(data);
                    } else if (data && typeof data.value === 'number') {
                        setRuntimeCurrentValue(data.value);
                    }
                };
                eventBus.subscribe(`node:value:${currentValueNodeId}`, handleCurrent);
                handlers.push({ event: `node:value:${currentValueNodeId}`, handler: handleCurrent });
            }
            
            if (maxValueNodeId) {
                const handleMax = (data: any) => {
                    if (typeof data === 'number') {
                        setRuntimeMaxValue(data);
                    } else if (data && typeof data.value === 'number') {
                        setRuntimeMaxValue(data.value);
                    }
                };
                eventBus.subscribe(`node:value:${maxValueNodeId}`, handleMax);
                handlers.push({ event: `node:value:${maxValueNodeId}`, handler: handleMax });
            }
            
            return () => {
                handlers.forEach(({ event, handler }) => {
                    eventBus.unsubscribe(event, handler);
                });
            };
        }
    }, [nodeMode, currentValueNodeId, maxValueNodeId]);

    // Node Mode: Manual (update runtime values from props)
    useEffect(() => {
        if (nodeMode === 'manual') {
            setRuntimeCurrentValue(currentValue);
            setRuntimeMaxValue(maxValue);
        }
    }, [nodeMode, currentValue, maxValue]);

    // Format percentage with specified decimals
    const formattedPercentage = percentage.toFixed(Math.max(0, Math.min(2, decimals)));

    // Merge styles with defaults
    const sizing = styles?.sizing || {};
    const typography = styles?.typography || {};
    const alignment = styles?.alignment || {};
    const spacing = styles?.spacing || {};
    const background = styles?.background || {};
    const borders = styles?.borders || {};
    
    const containerStyle: React.CSSProperties = {
        width: sizing.width || 'auto',
        height: sizing.height || 'auto',
        fontSize: `${typography.fontSize || 16}px`,
        fontWeight: typography.fontWeight || 'normal',
        color: typography.color || '#ffffff',
        textAlign: alignment.textAlign || 'left',
        padding: spacing.padding || '4px 8px',
        margin: spacing.margin || '0px',
        backgroundColor: background.backgroundColor || 'transparent',
        borderRadius: borders.borderRadius || '0px',
        border: borders.border || 'none',
        display: 'inline-block',
        whiteSpace: 'nowrap',
    };

    return (
        <div style={containerStyle}>
            {prefix}{formattedPercentage}{suffix}
        </div>
    );
};

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'percentage-display',
    name: 'Percentage Display',
    description: 'Displays a percentage value without the visual bar - perfect for flexible layouts.',
    category: 'Layout',
    properties: [
        { name: 'nodeMode', type: 'select', label: 'Node Mode', defaultValue: 'manual', options: ['manual', 'combined', 'separate'], description: 'How the percentage is calculated from nodes.' },
        { name: 'combinedNodeId', type: 'string', label: 'Combined Node ID', defaultValue: '', description: 'ID of a CalculateStatNode (DOUBLE_VALUE category).' },
        { name: 'currentValueNodeId', type: 'string', label: 'Current Value Node ID', defaultValue: '', description: 'ID of a SINGLE_VALUE node for current value.' },
        { name: 'maxValueNodeId', type: 'string', label: 'Max Value Node ID', defaultValue: '', description: 'ID of a SINGLE_VALUE node for max value.' },
        { name: 'calculationMethod', type: 'select', label: 'Calculation Method', defaultValue: 'percentage', options: ['percentage', 'division', 'ratio'], description: 'How to calculate the percentage.' },
        { name: 'currentValue', type: 'number', label: 'Current Value', defaultValue: 50, description: 'Static current value (manual mode).' },
        { name: 'minValue', type: 'number', label: 'Min Value', defaultValue: 0, description: 'Minimum value for range.' },
        { name: 'maxValue', type: 'number', label: 'Max Value', defaultValue: 100, description: 'Maximum value (manual mode).' },
        { name: 'prefix', type: 'string', label: 'Prefix', defaultValue: '', description: 'Text before the percentage (e.g., "HP: ").' },
        { name: 'suffix', type: 'string', label: 'Suffix', defaultValue: '%', description: 'Text after the percentage (e.g., "%").' },
        { name: 'decimals', type: 'number', label: 'Decimal Places', defaultValue: 0, description: 'Number of decimal places (0-2).' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'Container width.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'Container height.' }
        ],
        typography: [
            { name: 'fontSize', type: 'number', label: 'Font Size (px)', defaultValue: 16, description: 'Size of the percentage text.' },
            { name: 'fontWeight', type: 'select', label: 'Font Weight', defaultValue: 'normal', options: ['normal', 'bold', 'lighter'], description: 'Text thickness.' },
            { name: 'color', type: 'color', label: 'Text Color', defaultValue: '#ffffff', description: 'Color of the percentage text.' }
        ],
        alignment: [
            { name: 'textAlign', type: 'select', label: 'Alignment', defaultValue: 'left', options: ['left', 'center', 'right'], description: 'Horizontal text alignment.' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '4px 8px', description: 'Space inside the container.' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Space outside the container.' }
        ],
        background: [
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: 'transparent', description: 'Background color of the container.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '0px', description: 'Rounding of corners.' },
            { name: 'border', type: 'string', label: 'Border', defaultValue: 'none', description: 'Border style.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, PercentageDisplayWidget);

export default PercentageDisplayWidget;
