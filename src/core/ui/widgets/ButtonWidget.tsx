import React from 'react';
import { EventBus } from '../../ecs/EventBus';
import styles from './ButtonWidget.module.css';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

export interface IButtonWidgetProps {
    /** Button label text */
    label?: string;
    /** Image URL (optional, can be used instead of or with text) */
    imageUrl?: string;
    /** Image position relative to text */
    imagePosition?: 'left' | 'right' | 'top' | 'bottom';
    /** Target type: node, window, or popup */
    targetType?: 'node' | 'window' | 'popup' | 'none';
    /** Target ID (nodeId, windowId, or popupId) */
    targetId?: string;
    /** Button style variant */
    buttonStyle?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning';
    /** Button size */
    size?: 'small' | 'medium' | 'large';
    /** Disabled state */
    disabled?: boolean;
    /** CSS custom properties from Inspector */
    styles?: Record<string, any>;
    /** Widget ID for identification */
    widgetId?: string;
}

const ButtonWidget: React.FC<IButtonWidgetProps> = ({
    label = 'Button',
    imageUrl,
    imagePosition = 'left',
    targetType = 'none',
    targetId,
    buttonStyle = 'primary',
    size = 'medium',
    disabled = false,
    styles: customStyles,
    widgetId
}) => {
    const handleClick = () => {
        if (disabled) return;

        const eventBus = EventBus.getInstance();

        switch (targetType) {
            case 'node':
                if (targetId) {
                    console.log(`[ButtonWidget] Triggering node: ${targetId}`);
                    eventBus.publish(`node:trigger:${targetId}`, { buttonId: widgetId });
                } else {
                    console.warn('[ButtonWidget] Node target selected but no targetId specified.');
                }
                break;
            
            case 'window':
                if (targetId) {
                    console.log(`[ButtonWidget] Opening window: ${targetId}`);
                    eventBus.publish('window:open', { windowId: targetId, triggeredBy: widgetId });
                } else {
                    console.warn('[ButtonWidget] Window target selected but no targetId specified.');
                }
                break;
            
            case 'popup':
                if (targetId) {
                    console.log(`[ButtonWidget] Opening popup: ${targetId}`);
                    eventBus.publish('popup:open', { popupId: targetId, triggeredBy: widgetId });
                } else {
                    console.warn('[ButtonWidget] Popup target selected but no targetId specified.');
                }
                break;
            
            case 'none':
            default:
                console.log('[ButtonWidget] Button clicked (no target configured).');
                break;
        }
    };

    const buttonClasses = [
        styles.button,
        styles[`button--${buttonStyle}`],
        styles[`button--${size}`],
        disabled ? styles['button--disabled'] : '',
        imageUrl ? styles['button--with-image'] : ''
    ].filter(Boolean).join(' ');

    const renderContent = () => {
        const hasImage = !!imageUrl;
        const hasLabel = !!label;

        if (!hasImage) {
            return <span className={styles.label}>{label}</span>;
        }

        const imageElement = (
            <img
                src={imageUrl}
                alt={label || 'Button icon'}
                className={styles.image}
            />
        );

        const labelElement = hasLabel ? (
            <span className={styles.label}>{label}</span>
        ) : null;

        switch (imagePosition) {
            case 'right':
                return (
                    <>
                        {labelElement}
                        {imageElement}
                    </>
                );
            case 'top':
                return (
                    <div className={styles.vertical}>
                        {imageElement}
                        {labelElement}
                    </div>
                );
            case 'bottom':
                return (
                    <div className={styles.vertical}>
                        {labelElement}
                        {imageElement}
                    </div>
                );
            case 'left':
            default:
                return (
                    <>
                        {imageElement}
                        {labelElement}
                    </>
                );
        }
    };

    return (
        <button
            className={buttonClasses}
            onClick={handleClick}
            disabled={disabled}
            style={customStyles as React.CSSProperties}
            data-widget-id={widgetId}
            data-target-type={targetType}
            data-target-id={targetId}
        >
            {renderContent()}
        </button>
    );
};

export default ButtonWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'button',
    name: 'Button',
    description: 'Generic customizable button widget with image/CSS styling and target support (Node/Window/Popup).',
    category: 'Functional',
    properties: [
        { name: 'label', type: 'string', label: 'Label', defaultValue: 'Button', description: 'Button text label.' },
        { name: 'imageUrl', type: 'string', label: 'Image URL', defaultValue: '', description: 'Optional image URL for button icon.' },
        { name: 'imagePosition', type: 'select', label: 'Image Position', defaultValue: 'left', options: ['left', 'right', 'top', 'bottom'], description: 'Position of image relative to label.' },
        { name: 'buttonStyle', type: 'select', label: 'Button Style', defaultValue: 'primary', options: ['primary', 'secondary', 'success', 'danger', 'warning'], description: 'Visual style variant of the button.' },
        { name: 'size', type: 'select', label: 'Size', defaultValue: 'medium', options: ['small', 'medium', 'large'], description: 'Size of the button.' },
        { name: 'disabled', type: 'boolean', label: 'Disabled', defaultValue: false, description: 'Disable button interactions.' },
        { name: 'targetType', type: 'select', label: 'Ansteuern (Target Type)', defaultValue: 'none', options: ['none', 'node', 'window', 'popup'], description: 'What the button triggers when clicked.' },
        { name: 'targetId', type: 'string', label: 'Target ID', defaultValue: '', description: 'ID of the target Node/Window/Popup.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        colors: [
            { name: 'backgroundColor', type: 'color', defaultValue: '#007acc', description: 'Button background color.' },
            { name: 'textColor', type: 'color', defaultValue: '#ffffff', description: 'Button text color.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'number', defaultValue: 4, description: 'Border radius in pixels.' }
        ],
        typography: [
            { name: 'fontSize', type: 'number', defaultValue: 14, description: 'Font size in pixels.' },
            { name: 'fontWeight', type: 'number', defaultValue: 500, description: 'Font weight (100-900).' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, ButtonWidget);
