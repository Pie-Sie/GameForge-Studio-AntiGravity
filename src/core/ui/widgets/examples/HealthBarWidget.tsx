import React, { useState, useEffect } from 'react';
import { EventBus } from '../../../ecs/EventBus';
import { WidgetManifest } from '../../../types/SelfManifest';
import { WidgetRegistry } from '../../../services/WidgetRegistry';
import { NodePropertyTemplateService } from '../../../services/NodePropertyTemplateService';
import { ColorPropertyService } from '../../../services/ColorPropertyService';
import { FontPropertyService } from '../../../services/FontPropertyService';

/**
 * HealthBarWidget - Simple Example Widget
 * 
 * Demonstrates:
 * - Node Integration (3-Mode System: manual/combined/separate)
 * - Self-Manifest Pattern (Auto-Registration)
 * - Minimal Widget Implementation
 * 
 * Complexity: LOW (Simple widget, ~60 lines core logic)
 * Use Case: RPG Character Screen - Health Display
 * 
 * @example
 * // Template Admin Usage:
 * // 1. Windows Editor → Design Health Bar (Colors, Font)
 * // 2. UI Editor → Place in Character Screen Layout
 * // 3. Inspector → Connect to CalculateStatNode (Combined Mode)
 */

type NodeMode = 'manual' | 'combined' | 'separate';

interface HealthBarWidgetProps {
    widgetId: string;
    
    // Node Integration (3-Mode System)
    nodeMode?: NodeMode;
    combinedNodeId?: string;
    currentHealthNodeId?: string;
    maxHealthNodeId?: string;
    
    // Manual Mode Values
    currentHealth?: number;
    maxHealth?: number;
    
    // Display Options
    label?: string;
    showPercentage?: boolean;
    
    // Styles (from Windows Editor)
    styles?: {
        colors?: Array<{name: string; value: any}>;
        sizing?: Array<{name: string; value: any}>;
        typography?: Array<{name: string; value: any}>;
    };
}

const HealthBarWidget: React.FC<HealthBarWidgetProps> = ({
    widgetId,
    nodeMode = 'manual',
    combinedNodeId = '',
    currentHealthNodeId = '',
    maxHealthNodeId = '',
    currentHealth = 50,
    maxHealth = 100,
    label = 'Health',
    showPercentage = true,
    styles = {}
}) => {
    const [currentVal, setCurrentVal] = useState(currentHealth);
    const [maxVal, setMaxVal] = useState(maxHealth);

    // Sync state with props when in MANUAL mode
    useEffect(() => {
        if (nodeMode === 'manual') {
            setCurrentVal(currentHealth);
            setMaxVal(maxHealth);
        }
    }, [nodeMode, currentHealth, maxHealth]);

    // Node Integration (3-Mode System)
    useEffect(() => {
        if (nodeMode === 'manual') return;

        const eventBus = EventBus.getInstance();
        const callbacks: Array<{ event: string; callback: any }> = [];

        if (nodeMode === 'combined' && combinedNodeId) {
            // COMBINED MODE: Single node provides both current and max
            const callback = (data: any) => {
                setCurrentVal(data.current || data.value || 0);
                setMaxVal(data.max || 100);
            };
            const eventName = `node:state:${combinedNodeId}`;
            eventBus.subscribe(eventName, callback);
            callbacks.push({ event: eventName, callback });
        } else if (nodeMode === 'separate') {
            // SEPARATE MODE: Two separate nodes
            if (currentHealthNodeId) {
                const callback = (data: any) => {
                    setCurrentVal(data.value || 0);
                };
                const eventName = `node:state:${currentHealthNodeId}`;
                eventBus.subscribe(eventName, callback);
                callbacks.push({ event: eventName, callback });
            }
            if (maxHealthNodeId) {
                const callback = (data: any) => {
                    setMaxVal(data.value || 100);
                };
                const eventName = `node:state:${maxHealthNodeId}`;
                eventBus.subscribe(eventName, callback);
                callbacks.push({ event: eventName, callback });
            }
        }

        return () => {
            callbacks.forEach(({ event, callback }) => {
                eventBus.unsubscribe(event, callback);
            });
        };
    }, [nodeMode, combinedNodeId, currentHealthNodeId, maxHealthNodeId]);

    // Calculate percentage
    const percentage = maxVal > 0 ? (currentVal / maxVal) * 100 : 0;
    const clampedPercentage = Math.max(0, Math.min(100, percentage));

    // Extract styles (with defaults) - helper function
    const getStyleValue = (category: 'colors' | 'sizing' | 'typography', name: string, defaultValue: any) => {
        const styleArray = styles?.[category];
        if (!styleArray) return defaultValue;
        const prop = styleArray.find((s: any) => s.name === name);
        return prop?.value ?? defaultValue;
    };

    const barColor = getStyleValue('colors', 'barColor', '#28a745');
    const bgColor = getStyleValue('colors', 'bgColor', '#2a2a2a');
    const borderRadius = getStyleValue('colors', 'borderRadius', '4px');
    const width = getStyleValue('sizing', 'width', '200px');
    const height = getStyleValue('sizing', 'height', '24px');
    const fontSize = getStyleValue('typography', 'fontSize', '12px');
    const fontWeight = getStyleValue('typography', 'fontWeight', 'normal');
    const textColor = getStyleValue('typography', 'textColor', '#e0e0e0');

    return (
        <div style={{ width }}>
            {/* Label + Percentage */}
            {(label || showPercentage) && (
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginBottom: '4px',
                    color: textColor, 
                    fontSize, 
                    fontWeight 
                }}>
                    {label && <span>{label}</span>}
                    {showPercentage && <span>{Math.round(clampedPercentage)}%</span>}
                </div>
            )}

            {/* Health Bar Container */}
            <div 
                style={{
                    backgroundColor: bgColor,
                    height,
                    borderRadius,
                    overflow: 'hidden',
                    border: '1px solid #444',
                    position: 'relative',
                }}
            >
                {/* Health Bar Fill */}
                <div 
                    style={{
                        width: `${clampedPercentage}%`,
                        height: '100%',
                        backgroundColor: barColor,
                        transition: 'width 0.3s ease',
                    }}
                />
            </div>
        </div>
    );
};

// Widget Manifest (Self-Manifest Pattern)
export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'health-bar-example',
    name: 'Health Bar (Example)',
    description: 'Simple health bar widget demonstrating Property-Template-Services and Node Integration (3-Mode System).',
    category: 'Functional',
    properties: [
        // Node Integration Properties
        NodePropertyTemplateService.getNodeModePropertyTemplate(),
        NodePropertyTemplateService.getCombinedNodeIdPropertyTemplate(),
        ...NodePropertyTemplateService.getSeparateNodeIdPropertyTemplates(['currentHealth', 'maxHealth']),
        
        // Widget-Specific Properties
        { name: 'currentHealth', type: 'number', label: 'Current Health', defaultValue: 50, description: 'Current health value. Editable when nodeMode = manual.' },
        { name: 'maxHealth', type: 'number', label: 'Max Health', defaultValue: 100, description: 'Maximum health value. Editable when nodeMode = manual.' },
        { name: 'label', type: 'string', label: 'Label Text', defaultValue: 'Health:' },
        { name: 'showPercentage', type: 'boolean', label: 'Show Percentage', defaultValue: true },
    ],
    styles: {
        colors: [
            { name: 'barColor', type: 'color', label: 'Bar Color', defaultValue: '#28a745', description: 'Color of the health bar fill.' },
            { name: 'bgColor', type: 'color', label: 'Background Color', defaultValue: '#2a2a2a', description: 'Background color of the bar container.' },
            { name: 'borderRadius', type: 'string', label: 'Border Radius', defaultValue: '4px', description: 'Border radius of the bar.' },
        ],
        typography: [
            { name: 'fontSize', type: 'string', label: 'Font Size', defaultValue: '12px', description: 'Font size for label text.' },
            { name: 'fontWeight', type: 'string', label: 'Font Weight', defaultValue: 'normal', description: 'Font weight (normal, bold, etc.).' },
            { name: 'textColor', type: 'color', label: 'Text Color', defaultValue: '#e0e0e0', description: 'Color of label text.' },
        ],
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: '200px', description: 'Width of the health bar.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: '24px', description: 'Height of the health bar.' },
        ],
    },
    version: '1.0.0',
    author: 'GameForge Studio Examples',
};

// Auto-Register Widget (Self-Manifest Pattern)
WidgetRegistry.register(WIDGET_MANIFEST, HealthBarWidget);

export default HealthBarWidget;
