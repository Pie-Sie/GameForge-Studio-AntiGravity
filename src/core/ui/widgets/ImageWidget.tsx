import React from 'react';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface ImageWidgetProps {
    src?: string;
    alt?: string;
    objectFit?: React.CSSProperties['objectFit'];
    styles?: {
        spacing?: {
            padding?: string;
            margin?: string;
        };
        border?: {
            borderRadius?: number;
        };
        dimensions?: {
            width?: string;
            height?: string;
        };
    };
}

const ImageWidget: React.FC<ImageWidgetProps> = ({ 
    src = "https://picsum.photos/200/300", 
    alt = "Placeholder image",
    objectFit = 'cover',
    styles
}) => {
    
    // The wrapper div in Column.tsx handles the sizing via the 'dimensions' style group.
    // This widget's internal container should fill that wrapper.
    const containerStyle: React.CSSProperties = {
        width: '100%',
        height: '100%',
        display: 'flex',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden',
        // borderRadius removed - now applied directly to img element
    };
    
    const imageStyle: React.CSSProperties = {
        width: '100%',
        height: '100%',
        objectFit: objectFit,
        minHeight: 0,
        borderRadius: styles?.border?.borderRadius ? `${styles.border.borderRadius}px` : undefined,
        // Ensure border-radius works with all object-fit modes, especially scale-down
        ...(styles?.border?.borderRadius && styles.border.borderRadius > 0 && {
            clipPath: `inset(0 round ${styles.border.borderRadius}px)`
        }),
    };

    return (
        <div style={containerStyle}>
            <img 
                src={src} 
                alt={alt} 
                style={imageStyle} 
                onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/200x300?text=Invalid+Image'; }}
            />
        </div>
    );
};

export default ImageWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'image',
    name: 'Image',
    description: 'Displays an image from a URL.',
    category: 'Layout',
    properties: [
        { name: 'src', type: 'string', label: 'Image URL (src)', defaultValue: 'https://picsum.photos/200/300', description: 'The web address (URL) of the image to display.' },
        { name: 'alt', type: 'string', label: 'Alt Text', defaultValue: 'Placeholder image', description: 'Descriptive text for screen readers if the image cannot be loaded.' },
        { name: 'objectFit', type: 'select', label: 'Fit', defaultValue: 'cover', options: ['fill', 'contain', 'cover', 'none', 'scale-down'], description: 'How the image should be resized to fit its container.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {
        sizing: [
            { name: 'width', type: 'string', label: 'Width', defaultValue: '100%', description: 'The width of the image container.' },
            { name: 'height', type: 'string', label: 'Height', defaultValue: '150px', description: 'The explicit height of the image container.' }
        ],
        spacing: [
            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0px', description: 'Space inside the element\'s border.' },
            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Space outside the element\'s border.' }
        ],
        borders: [
            { name: 'borderRadius', type: 'number', label: 'Border Radius (px)', defaultValue: 0, description: 'Rounds the corners of the border and clips the image in pixels.' }
        ]
    },
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, ImageWidget);