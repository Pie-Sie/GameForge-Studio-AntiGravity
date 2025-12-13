import React, { useState, useEffect, useMemo } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

type NodeMode = 'combined' | 'separate' | 'manual';
type CalculationMethod = 'percentage' | 'division' | 'ratio';

interface ProgressBarWidgetProps {
    widgetId: string;
    
    // NODE INTEGRATION (3 Modi)
    nodeMode?: NodeMode;
    
    // MODUS 1: Kombinationsnode (z.B. CalculateStatNode)
    combinedNodeId?: string;
    
    // MODUS 2: Separate Nodes + Calculation
    currentValueNodeId?: string;
    maxValueNodeId?: string;
    calculationMethod?: CalculationMethod;
    
    // MODUS 3: Manual (Fallback)
    currentValue?: number;
    
    // Display Options
    label?: string;
    showPercentage?: boolean;
    minValue?: number;
    maxValue?: number;
    barHeight?: string; // NEW: Separate bar height from container height
    
    // Styles (Windows Editor)
    styles?: {
        appearance?: {
            barColor?: string;
            bgColor?: string;
            borderRadius?: string;
            borderWidth?: string;
            borderColor?: string;
        };
        sizing?: {
            width?: string;
            height?: string;
        };
        typography?: {
            fontSize?: number;
            fontWeight?: string;
            textColor?: string;
        };
        spacing?: {
            padding?: string;
            margin?: string;
        };
    };
}

/**
 * ProgressBarWidget - LAYOUT-WIDGET für Fortschrittsbalken
 * 
 * Zweck: Visueller Fortschrittsbalken (HP, XP, Loading, etc.)
 * Design: 100% im Windows Editor konfigurierbar
 * Inspector: nodeMode, nodeIds, calculationMethod
 * 
 * Node-Integration (3 Modi):
 * 1. COMBINED: 1 Kombinationsnode (CalculateStatNode) mit currentValue + maxValue Outputs
 * 2. SEPARATE: 2 separate Nodes + Template Admin wählt Calculation Method
 * 3. MANUAL: Keine Nodes, statische Werte (Fallback/Testing)
 */
const ProgressBarWidget: React.FC<ProgressBarWidgetProps> = ({
    widgetId,
    nodeMode = 'manual',
    combinedNodeId = '',
    currentValueNodeId = '',
    maxValueNodeId = '',
    calculationMethod = 'percentage',
    label = 'Progress',
    showPercentage = true,
    minValue = 0,
    maxValue = 100,
    currentValue = 0,
    barHeight = '20px', // NEW: Default bar height
    styles = {}
}) => {
    const [currentVal, setCurrentVal] = useState(currentValue);
    const [maxVal, setMaxVal] = useState(maxValue);
    const [min, setMin] = useState(minValue);

    // Sync state with props when in MANUAL mode (props can change from Inspector)
    useEffect(() => {
        if (nodeMode === 'manual') {
            setCurrentVal(currentValue);
            setMaxVal(maxValue);
            setMin(minValue);
        }
    }, [nodeMode, currentValue, maxValue, minValue]);

    useEffect(() => {
        const eventBus = EventBus.getInstance();
        
        // MODUS 1: Combined Node (z.B. CalculateStatNode)
        if (nodeMode === 'combined' && combinedNodeId) {
            const handleCombinedUpdate = (payload: any) => {
                if (payload.currentValue !== undefined) setCurrentVal(payload.currentValue);
                if (payload.maxValue !== undefined) setMaxVal(payload.maxValue);
                if (payload.min !== undefined) setMin(payload.min);
            };
            
            eventBus.subscribe(`node:state:${combinedNodeId}`, handleCombinedUpdate);
            return () => eventBus.unsubscribe(`node:state:${combinedNodeId}`, handleCombinedUpdate);
        }
        
        // MODUS 2: Separate Nodes
        if (nodeMode === 'separate' && currentValueNodeId && maxValueNodeId) {
            const handleCurrentUpdate = (payload: any) => {
                if (payload.value !== undefined) setCurrentVal(payload.value);
            };
            
            const handleMaxUpdate = (payload: any) => {
                if (payload.value !== undefined) setMaxVal(payload.value);
            };
            
            eventBus.subscribe(`node:state:${currentValueNodeId}`, handleCurrentUpdate);
            eventBus.subscribe(`node:state:${maxValueNodeId}`, handleMaxUpdate);
            
            return () => {
                eventBus.unsubscribe(`node:state:${currentValueNodeId}`, handleCurrentUpdate);
                eventBus.unsubscribe(`node:state:${maxValueNodeId}`, handleMaxUpdate);
            };
        }
        
        // MODUS 3: Manual (keine Subscription nötig)
    }, [nodeMode, combinedNodeId, currentValueNodeId, maxValueNodeId]);

    // Calculate percentage - useMemo ensures recalculation when dependencies change
    const percentage = useMemo(() => {
        const range = maxVal - min;
        const adjustedValue = Math.max(min, Math.min(maxVal, currentVal));
        
        let result = 0;
        switch (calculationMethod) {
            case 'percentage':
                // (current - min) / (max - min) * 100
                result = range > 0 ? ((adjustedValue - min) / range) * 100 : 0;
                break;
            case 'division':
                // current / max * 100 (but respecting adjusted boundaries)
                result = maxVal > 0 ? (adjustedValue / maxVal) * 100 : 0;
                break;
            case 'ratio':
                // current / max * 100 (same as division, respecting boundaries)
                result = maxVal > 0 ? (adjustedValue / maxVal) * 100 : 0;
                break;
            default:
                result = range > 0 ? ((adjustedValue - min) / range) * 100 : 0;
        }
        
        return result;
    }, [currentVal, maxVal, min, calculationMethod]);

    // Merge styles with defaults (correct style group names from manifest)
    const colors = (styles as any).colors || {};
    const sizing = (styles as any).sizing || {};
    const typography = (styles as any).typography || {};
    const spacing = (styles as any).spacing || {};
    const borders = (styles as any).borders || {};

    const containerStyle: React.CSSProperties = {
        width: sizing.width || '100%',
        padding: spacing.padding || '8px',
        margin: spacing.margin || '0',
        boxSizing: 'border-box',
        backgroundColor: 'transparent',
    };

    const labelStyle: React.CSSProperties = {
        fontSize: typography.fontSize || 14,
        fontWeight: typography.fontWeight || 'normal',
        color: colors.textColor || '#e0e0e0',
        marginBottom: '4px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    };

    const barContainerStyle: React.CSSProperties = {
        width: '100%',
        height: barHeight, // Use barHeight prop instead of sizing.height
        backgroundColor: colors.backgroundColor || '#2a2a2a', // EMPTY BAR background
        borderRadius: borders.borderRadius || '4px',
        border: borders.border || '1px solid #444',
        overflow: 'hidden',
        position: 'relative',
    };

    const barFillStyle: React.CSSProperties = {
        height: '100%',
        width: `${percentage}%`,
        backgroundColor: colors.barColor || '#007acc', // FILLED BAR color
        transition: 'width 0.3s ease',
        position: 'absolute', // Make sure it's positioned correctly
        top: 0,
        left: 0,
    };

    const percentageTextStyle: React.CSSProperties = {
        fontSize: typography.fontSize || 14,
        fontWeight: typography.fontWeight || 'normal',
        color: colors.textColor || '#e0e0e0',
    };

    return (
        <div style={containerStyle}>
            <div style={labelStyle}>
                <span>{label}</span>
                {showPercentage && (
                    <span style={percentageTextStyle}>
                        {Math.round(percentage)}%
                    </span>
                )}
            </div>
            <div style={barContainerStyle}>
                <div style={barFillStyle} />
            </div>
            {nodeMode === 'manual' && (
                <div style={{ 
                    marginTop: '4px', 
                    fontSize: '0.75rem', 
                    color: '#ff9800',
                    fontStyle: 'italic' 
                }}>
                    ⚠️ No Node connected (Manual Mode)
                </div>
            )}
            {nodeMode === 'combined' && !combinedNodeId && (
                <div style={{ 
                    marginTop: '4px', 
                    fontSize: '0.75rem', 
                    color: '#f44336',
                    fontStyle: 'italic' 
                }}>
                    ❌ Combined Node ID missing
                </div>
            )}
            {nodeMode === 'separate' && (!currentValueNodeId || !maxValueNodeId) && (
                <div style={{ 
                    marginTop: '4px', 
                    fontSize: '0.75rem', 
                    color: '#f44336',
                    fontStyle: 'italic' 
                }}>
                    ❌ Node IDs missing (current: {currentValueNodeId || 'none'}, max: {maxValueNodeId || 'none'})
                </div>
            )}
        </div>
    );
};

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'progress-bar',
    name: 'Progress Bar',
    description: 'Visual progress bar for HP, XP, Loading, etc. Supports 3 modes: No Database (static values), Combined Node (single stat node), Separate Nodes (current + max).',
    category: 'Layout',
    properties: [
        { name: 'nodeMode', type: 'select', label: 'Node Mode', defaultValue: 'manual', options: ['manual', 'combined', 'separate'], optionLabels: ['No Database', 'Combined Node', 'Separate Nodes'], description: 'How the progress bar connects to Logic Graph nodes.', category: 'Node Integration' },
        { name: 'combinedNodeId', type: 'string', label: 'Combined Node ID', defaultValue: '', description: 'ID of the node providing both current and max (e.g., CalculateStatNode). Only used in Combined mode.', category: 'Node Integration' },
        { name: 'currentValueNodeId', type: 'string', label: 'Current Value Node ID', defaultValue: '', description: 'ID of the node providing current value (e.g., GetCurrentHealthNode). Only used in Separate mode.', category: 'Node Integration' },
        { name: 'maxValueNodeId', type: 'string', label: 'Max Value Node ID', defaultValue: '', description: 'ID of the node providing max value (e.g., GetMaxHealthNode). Only used in Separate mode.', category: 'Node Integration' },
        { name: 'calculationMethod', type: 'select', label: 'Calculation Method', defaultValue: 'percentage', options: ['percentage', 'division', 'ratio'], description: 'How to calculate the progress from current and max values (separate mode only).', category: 'Node Integration' },
        { name: 'currentValue', type: 'number', label: 'Current Value', defaultValue: 50, description: 'Current value. Editable when nodeMode = No Database. Node-controlled in Combined/Separate modes.', category: 'Werte', readonly: { when: 'nodeMode', notEquals: 'manual' } },
        { name: 'minValue', type: 'number', label: 'Min Value', defaultValue: 0, description: 'Minimum value. Editable in all modes.', category: 'Werte' },
        { name: 'maxValue', type: 'number', label: 'Max Value', defaultValue: 100, description: 'Maximum value. Editable when nodeMode = No Database. Node-controlled in Combined/Separate modes.', category: 'Werte', readonly: { when: 'nodeMode', notEquals: 'manual' } },
        { name: 'label', type: 'string', label: 'Label Text', defaultValue: '', description: 'Label displayed above the progress bar (optional).', category: 'Display' },
        { name: 'showPercentage', type: 'boolean', label: 'Show Percentage', defaultValue: true, description: 'Display percentage value next to label.', category: 'Display' },
        { name: 'barHeight', type: 'string', label: 'Bar Height', defaultValue: '20px', description: 'Height of the progress bar fill (e.g., "20px", "30px"). Container auto-adjusts to content.', category: 'Display' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        colors: [
            { name: 'barColor', type: 'color', label: 'Bar Color', defaultValue: '#007acc', description: 'Color of the progress bar fill.' },
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: '#2a2a2a', description: 'Background color of the bar container.' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#e0e0e0', description: 'Color of label/percentage text.' }
        ],
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: '100%', description: 'Width of the progress bar container (e.g., "100%", "200px").' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '8px', description: 'Padding around the widget (e.g., "8px", "12px").' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0', description: 'Margin outside the widget (e.g., "0", "8px").' }
        ],
        borders: [
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '4px', description: 'Border radius (e.g., "4px", "8px").' },
            { name: 'border', type: 'string', label: 'Border', defaultValue: '1px solid #444', description: 'Border style (e.g., "1px solid #444", "2px dashed #666").' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, ProgressBarWidget);

export default ProgressBarWidget;
