import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface DisplayNodeValueWidgetProps {
    widgetId?: string;
    // Node Connection
    nodeId?: string;
    // Display Options
    label?: string;
    unit?: string; // e.g., "HP", "%", "Gold"
    showLabel?: boolean;
    showUnit?: boolean;
    // Formatting
    decimalPlaces?: number;
    styles?: {
        colors?: {
            backgroundColor?: string;
            textColor?: string;
            labelColor?: string;
        };
        typography?: {
            fontSize?: number;
            fontWeight?: string;
            labelFontSize?: number;
        };
        sizing?: {
            width?: string;
            minWidth?: string;
        };
        spacing?: {
            padding?: string;
            margin?: string;
            gap?: string;
        };
        borders?: {
            borderRadius?: string;
            border?: string;
        };
    };
}

/**
 * DisplayNodeValueWidget - LAYOUT-WIDGET for displaying ANY node value
 * 
 * Purpose: Generic value display for any Logic Graph node output
 * Design: 100% customizable in Windows Editor
 * Inspector: nodeId, label, unit, formatting options only
 * 
 * All visual properties (colors, sizes, etc.) are configured via Windows Editor styles
 * 
 * Use Cases:
 * - Display single stat values (HP, Attack, Defense)
 * - Display calculated values (DPS, Total Gold)
 * - Display node outputs (Quest Progress, Timer values)
 * - Display ANY numeric or string value from nodes
 */
const DisplayNodeValueWidget: React.FC<DisplayNodeValueWidgetProps> = ({
    widgetId,
    nodeId,
    label = 'Value',
    unit = '',
    showLabel = true,
    showUnit = false,
    decimalPlaces = 0,
    styles = {}
}) => {
    const [value, setValue] = useState<number | string | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        if (!nodeId) {
            console.warn('[DisplayNodeValueWidget] No nodeId provided');
            setIsConnected(false);
            setValue(null);
            return;
        }

        const eventBus = EventBus.getInstance();
        setIsConnected(true);

        const handleValueUpdate = (payload: any) => {
            console.log(`[DisplayNodeValueWidget] Received value from node ${nodeId}:`, payload);
            
            // Extract value from different node output formats
            let extractedValue: number | string | null = null;
            
            if (typeof payload === 'object' && payload !== null) {
                // Try common value keys
                extractedValue = payload.value ?? payload.current ?? payload.output ?? payload.result ?? null;
            } else {
                // Direct value
                extractedValue = payload;
            }
            
            setValue(extractedValue);
        };

        console.log(`[DisplayNodeValueWidget] Subscribing to node: ${nodeId}`);
        eventBus.subscribe(`node:value:${nodeId}`, handleValueUpdate);
        eventBus.subscribe(`node:output:${nodeId}`, handleValueUpdate); // Alternative event name
        
        // Request initial value
        eventBus.publish(`node:get-value:${nodeId}`, {});

        return () => {
            eventBus.unsubscribe(`node:value:${nodeId}`, handleValueUpdate);
            eventBus.unsubscribe(`node:output:${nodeId}`, handleValueUpdate);
        };
    }, [nodeId]);

    // Extract styles with defaults
    const stylesAny = styles as any;
    const containerBg = stylesAny.colors?.backgroundColor || '#252526';
    const valueColor = stylesAny.colors?.textColor || '#eeeeee';
    const labelColor = stylesAny.colors?.labelColor || '#aaaaaa';

    const valueFontSize = stylesAny.typography?.fontSize || 24;
    const valueFontWeight = stylesAny.typography?.fontWeight || 'bold';
    const labelFontSize = stylesAny.typography?.labelFontSize || 14;

    const containerWidth = stylesAny.sizing?.width || 'auto';
    const containerMinWidth = stylesAny.sizing?.minWidth || '120px';

    const containerPadding = stylesAny.spacing?.padding || '0.75rem';
    const containerMargin = stylesAny.spacing?.margin || '0px';
    const gap = stylesAny.spacing?.gap || '0.5rem';

    const borderRadius = stylesAny.borders?.borderRadius || '4px';
    const border = stylesAny.borders?.border || '1px solid #444';

    // Format value
    const formatValue = (val: number | string | null): string => {
        if (val === null) return '-';
        if (typeof val === 'string') return val;
        if (typeof val === 'number') {
            return decimalPlaces > 0 ? val.toFixed(decimalPlaces) : Math.round(val).toString();
        }
        return String(val);
    };

    const displayValue = formatValue(value);

    return (
        <div 
            style={{
                backgroundColor: containerBg,
                padding: containerPadding,
                margin: containerMargin,
                borderRadius: borderRadius,
                border: border,
                display: 'flex',
                flexDirection: 'column',
                gap: gap,
                width: containerWidth,
                minWidth: containerMinWidth
            }} 
            data-widget-id={widgetId}
        >
            {showLabel && (
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center' 
                }}>
                    <span style={{ 
                        fontSize: `${labelFontSize}px`, 
                        color: labelColor,
                        fontWeight: '500'
                    }}>
                        {label}:
                    </span>
                </div>
            )}
            <div style={{ 
                display: 'flex', 
                alignItems: 'baseline', 
                gap: '0.5rem' 
            }}>
                <span style={{
                    fontSize: `${valueFontSize}px`,
                    fontWeight: valueFontWeight,
                    color: valueColor
                }}>
                    {displayValue}
                </span>
                {showUnit && unit && (
                    <span style={{
                        fontSize: `${labelFontSize}px`,
                        fontWeight: '500',
                        color: labelColor
                    }}>
                        {unit}
                    </span>
                )}
            </div>
            {!isConnected && (
                <p style={{ 
                    color: '#ff6b6b', 
                    fontSize: '0.7rem', 
                    margin: 0 
                }}>
                    ⚠️ No Node connected
                </p>
            )}
        </div>
    );
};

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'display-node-value',
    name: 'Display Node Value',
    description: 'Generic widget to display ANY numeric or string value from Logic Graph nodes. Use for stats, calculations, timers, quest progress, or any node output.',
    category: 'Layout',
    properties: [
        { name: 'nodeId', type: 'string', label: 'Node ID', defaultValue: '', description: 'ID of the Logic Graph node providing the value to display.' },
        { name: 'label', type: 'string', label: 'Label', defaultValue: 'Value', description: 'Label text displayed above the value (e.g., "Health", "Gold", "Progress").' },
        { name: 'unit', type: 'string', label: 'Unit', defaultValue: '', description: 'Unit displayed after the value (e.g., "HP", "%", "Gold", "sec").' },
        { name: 'showLabel', type: 'boolean', label: 'Show Label', defaultValue: true, description: 'Display the label text above the value.' },
        { name: 'showUnit', type: 'boolean', label: 'Show Unit', defaultValue: false, description: 'Display the unit text after the value.' },
        { name: 'decimalPlaces', type: 'number', label: 'Decimal Places', defaultValue: 0, description: 'Number of decimal places for numeric values (0 = integers only).' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the display container.' },
            { name: 'minWidth', type: 'string', label: 'Min Width', defaultValue: '120px', description: 'Minimum width of the container.' }
        ],
        colors: [
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#252526', description: 'Background color of the container.' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#eeeeee', description: 'Color of the value text.' },
            { name: 'labelColor', type: 'color', label: 'Label Color', defaultValue: '#aaaaaa', description: 'Color of the label text.' }
        ],
        typography: [
            { name: 'fontSize', type: 'number', label: 'Value Font Size (px)', defaultValue: 24, description: 'Font size of the value.' },
            { name: 'fontWeight', type: 'select', label: 'Value Font Weight', defaultValue: 'bold', options: ['normal', 'bold', '600', '700', '800'], description: 'Font weight of the value.' },
            { name: 'labelFontSize', type: 'number', label: 'Label Font Size (px)', defaultValue: 14, description: 'Font size of the label.' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0.75rem', description: 'Inner spacing of the container.' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Outer spacing of the container.' },
            { name: 'gap', type: 'string', label: 'Gap', defaultValue: '0.5rem', description: 'Space between label and value.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '4px', description: 'Rounding of the corners.' },
            { name: 'border', type: 'string', label: 'Border', defaultValue: '1px solid #444', description: 'Border style of the container.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, DisplayNodeValueWidget);

export default DisplayNodeValueWidget;
