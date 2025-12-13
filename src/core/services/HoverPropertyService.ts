/**
 * HoverPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_HOVER_PROPERTY__?: boolean;
    __TRIGGER_HOVER_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_HOVER_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest / Hover Design Request]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getHoverDesignIdProp()  │ → Links widget to hover design
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getHoverPositionProp()  │ → Top/Bottom/Left/Right/Center
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ calculateHoverPosition()│ → CSS position calculation
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ isHoverEnabled()        │ → Check if widget type supports hover
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Hover design linking (Windows Editor integration)
 * - Position options (9 positions)
 * - Delay/offset/animation options
 * - Widget type filtering (no Functions)
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('hover-property', () => {
    console.log('[HoverPropertyService] 🎯 TRIGGERED - Static service with hover presets:', {
        positionOptionsCount: HoverPropertyService.POSITION_OPTIONS.length,
        offsetOptionsCount: HoverPropertyService.OFFSET_OPTIONS.length
    });
});

export interface HoverPosition {
    value: string;
    label: string;
}

export interface HoverOffsetOption {
    value: string;
    label: string;
}

export class HoverPropertyService {
    /**
     * Hover Position Options (wo Hover-Design erscheint relativ zum Widget)
     */
    static readonly POSITION_OPTIONS: HoverPosition[] = [
        { value: 'top', label: 'Top' },
        { value: 'top-left', label: 'Top Left' },
        { value: 'top-right', label: 'Top Right' },
        { value: 'bottom', label: 'Bottom' },
        { value: 'bottom-left', label: 'Bottom Left' },
        { value: 'bottom-right', label: 'Bottom Right' },
        { value: 'left', label: 'Left' },
        { value: 'right', label: 'Right' },
        { value: 'center', label: 'Center (Overlay)' }
    ];

    /**
     * Hover Offset Options (Abstand zwischen Widget und Hover-Design)
     */
    static readonly OFFSET_OPTIONS: HoverOffsetOption[] = [
        { value: '0px', label: 'No Offset (0px)' },
        { value: '4px', label: 'Tiny (4px)' },
        { value: '8px', label: 'Small (8px)' },
        { value: '12px', label: 'Medium (12px)' },
        { value: '16px', label: 'Large (16px)' },
        { value: '24px', label: 'Extra Large (24px)' }
    ];

    /**
     * Hover Delay Options (Zeit bis Hover-Design erscheint)
     */
    static readonly DELAY_OPTIONS = [
        { value: '0ms', label: 'Instant (0ms)' },
        { value: '100ms', label: 'Fast (100ms)' },
        { value: '300ms', label: 'Normal (300ms)' },
        { value: '500ms', label: 'Slow (500ms)' },
        { value: '1000ms', label: 'Very Slow (1s)' }
    ];

    /**
     * Get Hover Design ID Property Template
     * Links widget to a saved Hover-Design (created in Windows Editor)
     */
    static getHoverDesignIdPropertyTemplate(): any {
        return {
            name: 'hoverDesignId',
            type: 'select',
            label: 'Hover Design',
            defaultValue: '',
            options: [
                { value: '', label: '-- No Hover --' }
                // Dynamic options loaded from WindowDefinitionService (displayMode: 'hover')
            ],
            description: 'Select a Hover-Design created in Windows Editor'
        };
    }

    /**
     * Get Hover Position Property Template
     */
    static getHoverPositionPropertyTemplate(): any {
        return {
            name: 'hoverPosition',
            type: 'select',
            label: 'Hover Position',
            defaultValue: 'top',
            options: this.POSITION_OPTIONS.map(p => ({ value: p.value, label: p.label })),
            description: 'Where the hover appears relative to the widget'
        };
    }

    /**
     * Get Hover Offset Property Template
     */
    static getHoverOffsetPropertyTemplate(): any {
        return {
            name: 'hoverOffset',
            type: 'select',
            label: 'Hover Offset',
            defaultValue: '8px',
            options: this.OFFSET_OPTIONS.map(o => ({ value: o.value, label: o.label })),
            description: 'Distance between widget and hover-design'
        };
    }

    /**
     * Get Hover Delay Property Template
     */
    static getHoverDelayPropertyTemplate(): any {
        return {
            name: 'hoverDelay',
            type: 'select',
            label: 'Hover Delay',
            defaultValue: '300ms',
            options: this.DELAY_OPTIONS.map(d => ({ value: d.value, label: d.label })),
            description: 'Time before hover appears after mouse enters'
        };
    }

    /**
     * Get Hover Animation Property Template
     */
    static getHoverAnimationPropertyTemplate(): any {
        return {
            name: 'hoverAnimation',
            type: 'select',
            label: 'Hover Animation',
            defaultValue: 'fade-in',
            options: [
                { value: 'none', label: 'None (Instant)' },
                { value: 'fade-in', label: 'Fade In' },
                { value: 'slide-in', label: 'Slide In' },
                { value: 'scale-up', label: 'Scale Up' },
                { value: 'bounce', label: 'Bounce' }
            ],
            description: 'Animation when hover appears'
        };
    }

    /**
     * Get Complete Hover Property Set
     * For widgets that support hover-designs
     */
    static getCompleteHoverProperties(): any[] {
        return [
            this.getHoverDesignIdPropertyTemplate(),
            this.getHoverPositionPropertyTemplate(),
            this.getHoverOffsetPropertyTemplate(),
            this.getHoverDelayPropertyTemplate(),
            this.getHoverAnimationPropertyTemplate(),
            {
                name: 'hoverCloseOnMouseLeave',
                type: 'boolean',
                label: 'Close on Mouse Leave',
                defaultValue: true,
                description: 'Auto-close hover when mouse leaves widget'
            },
            {
                name: 'hoverPersistent',
                type: 'boolean',
                label: 'Persistent (Click to Close)',
                defaultValue: false,
                description: 'Hover stays open until user clicks close button'
            }
        ];
    }

    /**
     * Calculate Hover Position (CSS position values)
     * Returns { top, left, right, bottom } based on position setting
     */
    static calculateHoverPosition(
        widgetRect: DOMRect,
        hoverSize: { width: number; height: number },
        position: string,
        offset: string
    ): { top?: string; left?: string; right?: string; bottom?: string } {
        const offsetPx = parseInt(offset);

        const positions: Record<string, any> = {
            'top': {
                bottom: `${widgetRect.height + offsetPx}px`,
                left: `${widgetRect.width / 2 - hoverSize.width / 2}px`
            },
            'top-left': {
                bottom: `${widgetRect.height + offsetPx}px`,
                left: '0'
            },
            'top-right': {
                bottom: `${widgetRect.height + offsetPx}px`,
                right: '0'
            },
            'bottom': {
                top: `${widgetRect.height + offsetPx}px`,
                left: `${widgetRect.width / 2 - hoverSize.width / 2}px`
            },
            'bottom-left': {
                top: `${widgetRect.height + offsetPx}px`,
                left: '0'
            },
            'bottom-right': {
                top: `${widgetRect.height + offsetPx}px`,
                right: '0'
            },
            'left': {
                top: `${widgetRect.height / 2 - hoverSize.height / 2}px`,
                right: `${widgetRect.width + offsetPx}px`
            },
            'right': {
                top: `${widgetRect.height / 2 - hoverSize.height / 2}px`,
                left: `${widgetRect.width + offsetPx}px`
            },
            'center': {
                top: `${widgetRect.height / 2 - hoverSize.height / 2}px`,
                left: `${widgetRect.width / 2 - hoverSize.width / 2}px`
            }
        };

        return positions[position] || positions['top'];
    }

    /**
     * Get Hover-Enabled Widget Types
     * Returns list of widget types that can have hover-designs
     * (NICHT: Windows, Functions)
     */
    static getHoverEnabledWidgetTypes(): string[] {
        return [
            'label',
            'button',
            'image',
            'stat-display',
            'progress-bar',
            'percentage-display',
            'click-counter',
            'display-node-value',
            'task-list',
            'create-task-form',
            'spacer',
            'heading'
            // NICHT: empty-function (kann KEINE Hover-Designs haben!)
        ];
    }

    /**
     * Check if widget type supports hover-designs
     */
    static isHoverEnabled(widgetType: string): boolean {
        return this.getHoverEnabledWidgetTypes().includes(widgetType);
    }
}
