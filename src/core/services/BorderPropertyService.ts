/**
 * BorderPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_BORDER_PROPERTY__?: boolean;
    __TRIGGER_BORDER_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_BORDER_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getBorderStyleProperty()│ → Returns border style options
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getBorderWidthProperty()│ → Returns border width options
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getBorderRadiusProperty │ → Returns radius presets
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getCompleteBorderProps()│ → Full border property set
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Border styles (solid, dashed, dotted, 3D effects)
 * - Radius presets (none, sm, md, lg, full/pill)
 * - Width options (0-5px)
 * - Complete property sets for manifests
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('border-property', () => {
    console.log('[BorderPropertyService] 🎯 TRIGGERED - Static service with border presets:', {
        borderStylesCount: BorderPropertyService.BORDER_STYLES.length,
        borderRadiusPresetsCount: BorderPropertyService.BORDER_RADIUS_PRESETS.length
    });
});

export interface BorderStyleOption {
    value: string;
    label: string;
}

export interface BorderRadiusPreset {
    id: string;
    name: string;
    value: string; // CSS border-radius value
}

export interface BorderWidthOption {
    value: string;
    label: string;
}

export class BorderPropertyService {
    /**
     * Border Style Options (CSS border-style values)
     */
    static readonly BORDER_STYLES: BorderStyleOption[] = [
        { value: 'none', label: 'None' },
        { value: 'solid', label: 'Solid' },
        { value: 'dashed', label: 'Dashed' },
        { value: 'dotted', label: 'Dotted' },
        { value: 'double', label: 'Double' },
        { value: 'groove', label: 'Groove (3D)' },
        { value: 'ridge', label: 'Ridge (3D)' },
        { value: 'inset', label: 'Inset (3D)' },
        { value: 'outset', label: 'Outset (3D)' }
    ];

    /**
     * Border Radius Presets
     */
    static readonly BORDER_RADIUS_PRESETS: BorderRadiusPreset[] = [
        { id: 'none', name: 'None (Square)', value: '0' },
        { id: 'sm', name: 'Small', value: '4px' },
        { id: 'md', name: 'Medium', value: '8px' },
        { id: 'lg', name: 'Large', value: '12px' },
        { id: 'xl', name: 'Extra Large', value: '16px' },
        { id: 'full', name: 'Full (Circle/Pill)', value: '9999px' },
        { id: 'custom-top', name: 'Top Only', value: '8px 8px 0 0' },
        { id: 'custom-bottom', name: 'Bottom Only', value: '0 0 8px 8px' }
    ];

    /**
     * Border Width Options
     */
    static readonly BORDER_WIDTH_OPTIONS: BorderWidthOption[] = [
        { value: '0', label: 'None (0px)' },
        { value: '1px', label: 'Thin (1px)' },
        { value: '2px', label: 'Medium (2px)' },
        { value: '3px', label: 'Thick (3px)' },
        { value: '4px', label: 'Extra Thick (4px)' },
        { value: '5px', label: 'Heavy (5px)' }
    ];

    /**
     * Get Border Style Property Template for Manifests
     */
    static getBorderStylePropertyTemplate(propertyName: string = 'borderStyle', defaultValue: string = 'solid'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Border Style',
            defaultValue: defaultValue,
            options: this.BORDER_STYLES.map(s => ({ value: s.value, label: s.label }))
        };
    }

    /**
     * Get Border Width Property Template for Manifests
     */
    static getBorderWidthPropertyTemplate(propertyName: string = 'borderWidth', defaultValue: string = '1px'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Border Width',
            defaultValue: defaultValue,
            options: this.BORDER_WIDTH_OPTIONS.map(w => ({ value: w.value, label: w.label }))
        };
    }

    /**
     * Get Border Radius Property Template for Manifests
     */
    static getBorderRadiusPropertyTemplate(propertyName: string = 'borderRadius', defaultValue: string = '0'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Border Radius',
            defaultValue: defaultValue,
            options: this.BORDER_RADIUS_PRESETS.map(r => ({ value: r.value, label: r.name }))
        };
    }

    /**
     * Get Complete Border Property Set (Style + Width + Radius + Color)
     * For widgets that need full border control
     */
    static getCompleteBorderProperties(prefix: string = 'border'): any[] {
        return [
            this.getBorderStylePropertyTemplate(`${prefix}Style`, 'solid'),
            this.getBorderWidthPropertyTemplate(`${prefix}Width`, '1px'),
            this.getBorderRadiusPropertyTemplate(`${prefix}Radius`, '0'),
            // Color is handled by ColorPropertyService
            {
                name: `${prefix}Color`,
                type: 'color',
                label: 'Border Color',
                defaultValue: '#000000'
            }
        ];
    }

    /**
     * Find Border Radius Preset by ID
     */
    static findRadiusPresetById(id: string): BorderRadiusPreset | undefined {
        return this.BORDER_RADIUS_PRESETS.find(p => p.id === id);
    }
}
