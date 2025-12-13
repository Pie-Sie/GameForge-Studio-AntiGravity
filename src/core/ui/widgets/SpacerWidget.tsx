import React from 'react';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';

interface SpacerWidgetProps {
    height?: number;
}

const SpacerWidget: React.FC<SpacerWidgetProps> = ({ height = 20 }) => {
    return (
        <div style={{ height: `${height}px`, width: '100%', flexShrink: 0 }} />
    );
};

export default SpacerWidget;

// ============================================================================
// WIDGET MANIFEST (Self-Manifest System)
// ============================================================================

export const WIDGET_MANIFEST: WidgetManifest = {
    id: 'spacer',
    name: 'Spacer',
    description: 'Adds vertical space.',
    category: 'Layout',
    properties: [
        { name: 'height', type: 'number', label: 'Height (px)', defaultValue: 20, description: 'The vertical height of the spacer in pixels.' },
        { name: 'enableCollisionDetection', type: 'boolean', label: 'Collision Detection', category: 'Advanced', defaultValue: false, description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop' }
    ],
    styles: {},
    version: '1.0.0',
    author: 'GameForge Studio'
};

// Auto-Register Widget
WidgetRegistry.register(WIDGET_MANIFEST, SpacerWidget);
