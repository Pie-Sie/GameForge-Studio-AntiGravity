import React, { useState, useRef, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface HeadingWidgetProps {
    text?: string;
    level?: number;
    styles?: {
        typography?: React.CSSProperties;
        alignment?: {
            textAlign?: React.CSSProperties['textAlign'];
            justifyContent?: React.CSSProperties['justifyContent'];
        }
    };
    widgetId?: string; // Added to enable inline editing
}

const HeadingWidget: React.FC<HeadingWidgetProps> = ({ text = 'Default Heading', level = 1, styles: widgetStyles, widgetId }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(text);
    const inputRef = useRef<HTMLInputElement>(null);
    const Tag = `h${level > 0 && level < 7 ? level : 1}` as React.ElementType;

    useEffect(() => {
        setEditValue(text);
    }, [text]);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const handleDoubleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (widgetId) {
            setIsEditing(true);
        }
    };

    const handleBlur = () => {
        setIsEditing(false);
        if (widgetId && editValue !== text) {
            EventBus.getInstance().publish('ui-widget:update-prop', {
                widgetId,
                propName: 'props',
                value: { text: editValue }
            });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleBlur();
        } else if (e.key === 'Escape') {
            setEditValue(text);
            setIsEditing(false);
        }
    };

    // The heading tag itself is now a flex container to align its content (the text wrapped in a span).
    const headingStyle: React.CSSProperties = {
        ...defaultStyles.heading,
        ...(widgetStyles?.typography || {}),
        
        // --- Sizing & Flex Container Setup ---
        display: 'flex',
        width: '100%',
        height: '100%', // Fill the parent wrapper from Column.tsx

        // --- Alignment ---
        // Use alignItems for vertical alignment (since flex-direction is 'row' by default)
        // We map the manifest's 'justifyContent' values ('flex-start', 'center', 'flex-end') to alignItems.
        alignItems: widgetStyles?.alignment?.justifyContent,
        
        // Horizontal alignment is still controlled by textAlign.
        textAlign: widgetStyles?.alignment?.textAlign,
    };

    const inputStyle: React.CSSProperties = {
        ...headingStyle,
        background: 'rgba(255, 255, 255, 0.1)',
        border: '1px solid #007acc',
        outline: 'none',
        padding: '2px 4px',
    };

    if (isEditing) {
        return (
            <Tag style={headingStyle}>
                <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    style={inputStyle}
                />
            </Tag>
        );
    }

    return (
        // The Tag (e.g., h1) is the flex container.
        <Tag style={headingStyle} onDoubleClick={handleDoubleClick}>
            {/* The span becomes the flex item, allowing it to be aligned. */}
            {/* It takes full width to respect the textAlign property. */}
            <span style={{ width: '100%' }}>{text}</span>
        </Tag>
    );
};

const defaultStyles: { [key: string]: React.CSSProperties } = {
    heading: {
        margin: 0, // Remove default heading margin for precise alignment.
        padding: 0, // Ensure no extra space inside.
        color: '#eee',
        // Font size and weight are applied via typography styles from the manifest.
        fontWeight: 'normal', // Set a baseline to be overridden.
    }
};

export default HeadingWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'heading',
    name: 'Heading',
    description: 'A text heading (h1, h2, etc.).',
    category: 'Layout',
    properties: [
        { name: 'text', type: 'string', label: 'Text', defaultValue: 'Hello World', description: 'The content of the heading.' },
        { name: 'level', type: 'number', label: 'Level (1-6)', defaultValue: 1, description: 'The HTML heading level (e.g., 1 for <h1>, 2 for <h2>).' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the widget container.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'The explicit height of the widget container.' }
        ],
        alignment: [
            { name: 'textAlign', type: 'select', label: 'Horizontal', defaultValue: 'left', options: ['left', 'center', 'right', 'justify'], description: 'The horizontal alignment of the text.' },
            { name: 'justifyContent', type: 'select', label: 'Vertical', defaultValue: 'center', options: ['flex-start', 'center', 'flex-end'], description: 'Aligns content vertically.' }
        ],
        typography: [
            { name: 'color', type: 'color', label: 'Color', defaultValue: '#eeeeee', description: 'The text color of the heading.' },
            { name: 'fontSize', type: 'number', label: 'Font Size (px)', defaultValue: 24, description: 'The size of the font in pixels.' },
            { name: 'fontWeight', type: 'select', label: 'Font Weight', defaultValue: 'bold', options: ['normal', 'bold', 'lighter', '100', '200', '300', '400', '500', '600', '700', '800', '900'], description: 'The thickness of the font characters.' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0px', description: 'Space inside the element\'s border.' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Space outside the element\'s border.' }
        ],
        background: [
            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: 'transparent', description: 'Background color of the heading\'s container.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'number', label: 'Border Radius (px)', defaultValue: 0, description: 'Rounds the corners of the border in pixels.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, HeadingWidget);
