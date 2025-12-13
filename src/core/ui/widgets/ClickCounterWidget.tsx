import React, { useState, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import styles from './ClickCounterWidget.module.css';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

export interface IClickCounterWidgetProps {
    /** Node ID to connect to CounterNode */
    nodeId?: string;
    /** Display label for the counter */
    label?: string;
    /** Show decrement button */
    showDecrement?: boolean;
    /** Show reset button */
    showReset?: boolean;
    /** Custom button text for increment */
    incrementText?: string;
    /** Custom button text for decrement */
    decrementText?: string;
    /** Custom button text for reset */
    resetText?: string;
    /** Widget size */
    size?: 'small' | 'medium' | 'large';
    /** CSS custom properties from Inspector */
    customStyles?: Record<string, any>;
    /** Widget ID for identification */
    widgetId?: string;
}

/**
 * ClickCounterWidget - Displays a counter with increment/decrement/reset buttons
 * Connected to CounterNode via EventBus for state management
 * 
 * @example
 * <ClickCounterWidget 
 *   nodeId="counter-1"
 *   label="Clicks"
 *   showDecrement={true}
 *   showReset={true}
 * />
 * 
 * @category Widgets
 * @subcategory Interactive
 */
const ClickCounterWidget: React.FC<IClickCounterWidgetProps> = ({
    nodeId,
    label = 'Count',
    showDecrement = false,
    showReset = false,
    incrementText = '+',
    decrementText = '-',
    resetText = '🔄',
    size = 'medium',
    customStyles = {},
    widgetId
}) => {
    const [count, setCount] = useState<number>(0);
    const [isConnected, setIsConnected] = useState<boolean>(false);

    useEffect(() => {
        if (!nodeId) {
            setIsConnected(false);
            return;
        }

        const eventBus = EventBus.getInstance();

        // Subscribe to value updates from CounterNode
        const handleValue = (payload: { value: number; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                setCount(payload.value);
                setIsConnected(true);
            }
        };

        // Subscribe to error events
        const handleError = (payload: { error: string; nodeId: string }) => {
            if (payload.nodeId === nodeId) {
                console.error(`[ClickCounterWidget] Node error: ${payload.error}`);
            }
        };

        eventBus.subscribe(`node:value:${nodeId}`, handleValue);
        eventBus.subscribe(`node:error:${nodeId}`, handleError);

        // Request initial value from connected node
        eventBus.publish(`node:get-value:${nodeId}`);

        return () => {
            eventBus.unsubscribe(`node:value:${nodeId}`, handleValue);
            eventBus.unsubscribe(`node:error:${nodeId}`, handleError);
        };
    }, [nodeId]);

    const handleIncrement = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:increment:${nodeId}`);
    };

    const handleDecrement = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:decrement:${nodeId}`);
    };

    const handleReset = () => {
        if (!nodeId) return;
        EventBus.getInstance().publish(`node:reset:${nodeId}`);
    };

    // Apply CSS custom properties
    const containerStyle = {
        ...customStyles,
        '--widget-id': widgetId
    };

    return (
        <div 
            className={`${styles.container} ${styles[size]}`}
            style={containerStyle}
        >
            {/* Warning if no node connected */}
            {!nodeId && (
                <div className={styles.warning}>
                    ⚠️ No CounterNode connected
                </div>
            )}

            {nodeId && (
                <>
                    <div className={styles.label}>{label}</div>
                    <div className={styles.countDisplay}>{count}</div>
                    
                    <div className={styles.buttonGroup}>
                        <button 
                            className={`${styles.button} ${styles.incrementButton}`}
                            onClick={handleIncrement}
                            type="button"
                        >
                            {incrementText}
                        </button>
                        
                        {showDecrement && (
                            <button 
                                className={`${styles.button} ${styles.decrementButton}`}
                                onClick={handleDecrement}
                                type="button"
                            >
                                {decrementText}
                            </button>
                        )}
                        
                        {showReset && (
                            <button 
                                className={`${styles.button} ${styles.resetButton}`}
                                onClick={handleReset}
                                type="button"
                            >
                                {resetText}
                            </button>
                        )}
                    </div>

                    {/* Connection status indicator */}
                    <div className={`${styles.status} ${isConnected ? styles.connected : styles.disconnected}`}>
                        {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
                    </div>
                </>
            )}
        </div>
    );
};

export default ClickCounterWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'click-counter',
    name: 'Click Counter',
    description: 'Interactive counter widget that communicates with CounterNode via EventBus.',
    category: 'Functional',
    properties: [
        { name: 'nodeId', type: 'string', label: 'Counter Node ID', defaultValue: '', description: 'ID of the CounterNode to connect to for state management.' },
        { name: 'label', type: 'string', label: 'Counter Label', defaultValue: 'Counter', description: 'Label text displayed above the counter value.' },
        { name: 'showDecrement', type: 'boolean', label: 'Show Decrement Button', defaultValue: true, description: 'Whether to show the minus (-) button.' },
        { name: 'showReset', type: 'boolean', label: 'Show Reset Button', defaultValue: true, description: 'Whether to show the reset button.' },
        { name: 'incrementText', type: 'string', label: 'Increment Button Text', defaultValue: '+', description: 'Text for increment button.' },
        { name: 'decrementText', type: 'string', label: 'Decrement Button Text', defaultValue: '-', description: 'Text for decrement button.' },
        { name: 'resetText', type: 'string', label: 'Reset Button Text', defaultValue: '🔄', description: 'Text for reset button.' },
        { name: 'size', type: 'select', label: 'Size', defaultValue: 'medium', options: ['small', 'medium', 'large'], description: 'Size variant of the counter widget.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        colors: [
            { name: 'backgroundColor', type: 'color', defaultValue: '#2a2a2a', description: 'Background color of the counter widget.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'number', defaultValue: 8, description: 'Border radius in pixels.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, ClickCounterWidget);