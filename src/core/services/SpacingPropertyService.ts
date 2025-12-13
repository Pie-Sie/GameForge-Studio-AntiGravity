/**
 * SpacingPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_SPACING_PROPERTY__?: boolean;
    __TRIGGER_SPACING_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_SPACING_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest / Layout Request]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getPaddingPropertyTpl() │ → Returns padding select template
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getMarginPropertyTpl()  │ → Returns margin select template
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getGapPropertyTemplate()│ → For Flexbox/Grid gap
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getDirectionalProps()   │ → Per-side spacing (TRBL)
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - 8px base grid system
 * - Spacing scale (xs to 4xl)
 * - Directional options (all, horizontal, vertical)
 * - Preset lookup by ID
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('spacing-property', () => {
    console.log('[SpacingPropertyService] 🎯 TRIGGERED - Static service with spacing presets:', {
        spacingPresetsCount: SpacingPropertyService.SPACING_PRESETS.length,
        directionalOptionsCount: SpacingPropertyService.DIRECTIONAL_OPTIONS.length
    });
});

export interface SpacingPreset {
    id: string;
    name: string;
    value: string; // CSS spacing value
}

export class SpacingPropertyService {
    /**
     * Spacing Scale (8px Base Grid System)
     * Follows common design system patterns (4, 8, 12, 16, 24, 32, 48, 64)
     */
    static readonly SPACING_PRESETS: SpacingPreset[] = [
        { id: 'none', name: 'None (0)', value: '0' },
        { id: 'xs', name: 'Extra Small (4px)', value: '4px' },
        { id: 'sm', name: 'Small (8px)', value: '8px' },
        { id: 'md', name: 'Medium (12px)', value: '12px' },
        { id: 'lg', name: 'Large (16px)', value: '16px' },
        { id: 'xl', name: 'Extra Large (24px)', value: '24px' },
        { id: '2xl', name: '2X Large (32px)', value: '32px' },
        { id: '3xl', name: '3X Large (48px)', value: '48px' },
        { id: '4xl', name: '4X Large (64px)', value: '64px' }
    ];

    /**
     * Directional Spacing (für top, right, bottom, left)
     */
    static readonly DIRECTIONAL_OPTIONS = [
        { value: 'all', label: 'All Sides' },
        { value: 'top', label: 'Top Only' },
        { value: 'right', label: 'Right Only' },
        { value: 'bottom', label: 'Bottom Only' },
        { value: 'left', label: 'Left Only' },
        { value: 'horizontal', label: 'Horizontal (Left + Right)' },
        { value: 'vertical', label: 'Vertical (Top + Bottom)' }
    ];

    /**
     * Get Padding Property Template for Manifests
     */
    static getPaddingPropertyTemplate(propertyName: string = 'padding', defaultValue: string = '0'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Padding',
            defaultValue: defaultValue,
            options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
        };
    }

    /**
     * Get Margin Property Template for Manifests
     */
    static getMarginPropertyTemplate(propertyName: string = 'margin', defaultValue: string = '0'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Margin',
            defaultValue: defaultValue,
            options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
        };
    }

    /**
     * Get Gap Property Template for Manifests (Flexbox/Grid)
     */
    static getGapPropertyTemplate(propertyName: string = 'gap', defaultValue: string = '8px'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Gap',
            defaultValue: defaultValue,
            options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
        };
    }

    /**
     * Get Directional Padding Properties (Top, Right, Bottom, Left)
     * For advanced widgets that need per-side control
     */
    static getDirectionalPaddingProperties(prefix: string = 'padding'): any[] {
        return [
            {
                name: `${prefix}Top`,
                type: 'select',
                label: 'Padding Top',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Right`,
                type: 'select',
                label: 'Padding Right',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Bottom`,
                type: 'select',
                label: 'Padding Bottom',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Left`,
                type: 'select',
                label: 'Padding Left',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            }
        ];
    }

    /**
     * Get Directional Margin Properties (Top, Right, Bottom, Left)
     */
    static getDirectionalMarginProperties(prefix: string = 'margin'): any[] {
        return [
            {
                name: `${prefix}Top`,
                type: 'select',
                label: 'Margin Top',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Right`,
                type: 'select',
                label: 'Margin Right',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Bottom`,
                type: 'select',
                label: 'Margin Bottom',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            },
            {
                name: `${prefix}Left`,
                type: 'select',
                label: 'Margin Left',
                defaultValue: '0',
                options: this.SPACING_PRESETS.map(p => ({ value: p.value, label: p.name }))
            }
        ];
    }

    /**
     * Find Spacing Preset by ID
     */
    static findPresetById(id: string): SpacingPreset | undefined {
        return this.SPACING_PRESETS.find(p => p.id === id);
    }

    /**
     * Convert preset ID to CSS value
     */
    static getValueById(id: string): string {
        const preset = this.findPresetById(id);
        return preset ? preset.value : '0';
    }
}
