/**
 * FontPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_FONT_PROPERTY__?: boolean;
    __TRIGGER_FONT_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_FONT_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest / Text Style Request]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ GOOGLE_FONTS            │ → Top 20 Google Fonts + System Fonts
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ TEXT_SHADOW_PRESETS     │ → Soft, Hard, Glow, Neon, etc.
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ GRADIENT_PRESETS        │ → Sunset, Ocean, Fire, Rainbow
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ generateGradientCSS()   │ → Creates CSS gradient string
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ parseUnitValue()        │ → Parse "14px" to {value, unit}
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Google Fonts integration (Top 20)
 * - CSS units (px, em, rem, %, vh, vw)
 * - Text/Box shadow presets
 * - Gradient presets (linear/radial)
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('font-property', () => {
    console.log('[FontPropertyService] 🎯 TRIGGERED - Static service with font presets:', {
        googleFontsCount: FontPropertyService.GOOGLE_FONTS.length,
        shadowPresetsCount: FontPropertyService.SHADOW_PRESETS?.length || 0
    });
});

export interface UnitOption {
    value: string;
    label: string;
}

export interface ShadowPreset {
    id: string;
    name: string;
    value: string; // CSS box-shadow oder text-shadow Wert
}

export interface GradientStop {
    color: string;
    position: number; // 0-100%
}

export interface GradientPreset {
    id: string;
    name: string;
    type: 'linear' | 'radial';
    angle?: number; // für linear
    stops: GradientStop[];
}

export class FontPropertyService {
    /**
     * Google Fonts Top 20 (Most Popular 2024/2025)
     */
    static readonly GOOGLE_FONTS = [
        'Inter',
        'Roboto',
        'Open Sans',
        'Lato',
        'Montserrat',
        'Oswald',
        'Source Sans Pro',
        'Raleway',
        'PT Sans',
        'Merriweather',
        'Nunito',
        'Poppins',
        'Playfair Display',
        'Ubuntu',
        'Rubik',
        'Work Sans',
        'Noto Sans',
        'Fira Sans',
        'Quicksand',
        'Mulish',
        // System Fonts als Fallback
        'Arial',
        'Helvetica',
        'Times New Roman',
        'Georgia',
        'Courier New',
        'Consolas',
        'Verdana',
        'Trebuchet MS',
        'Comic Sans MS',
        'Impact'
    ];

    /**
     * CSS Unit Options (für unit-Type Properties)
     */
    static readonly UNITS: UnitOption[] = [
        { value: 'px', label: 'px (Pixel)' },
        { value: 'em', label: 'em (Relative to parent)' },
        { value: 'rem', label: 'rem (Relative to root)' },
        { value: '%', label: '% (Percentage)' },
        { value: 'vh', label: 'vh (Viewport height)' },
        { value: 'vw', label: 'vw (Viewport width)' },
        { value: 'pt', label: 'pt (Points)' },
        { value: 'ch', label: 'ch (Character width)' }
    ];

    /**
     * Text Shadow Presets
     */
    static readonly TEXT_SHADOW_PRESETS: ShadowPreset[] = [
        { id: 'none', name: 'None', value: 'none' },
        { id: 'soft', name: 'Soft', value: '1px 1px 2px rgba(0,0,0,0.3)' },
        { id: 'hard', name: 'Hard', value: '2px 2px 0px rgba(0,0,0,0.8)' },
        { id: 'glow', name: 'Glow', value: '0 0 10px rgba(255,255,255,0.6)' },
        { id: 'emboss', name: 'Emboss', value: '1px 1px 0px rgba(255,255,255,0.4), -1px -1px 0px rgba(0,0,0,0.4)' },
        { id: 'neon', name: 'Neon', value: '0 0 5px #fff, 0 0 10px #fff, 0 0 15px #0073e6' }
    ];

    /**
     * Box Shadow Presets
     */
    static readonly BOX_SHADOW_PRESETS: ShadowPreset[] = [
        { id: 'none', name: 'None', value: 'none' },
        { id: 'sm', name: 'Small', value: '0 1px 2px 0 rgba(0,0,0,0.05)' },
        { id: 'md', name: 'Medium', value: '0 4px 6px -1px rgba(0,0,0,0.1)' },
        { id: 'lg', name: 'Large', value: '0 10px 15px -3px rgba(0,0,0,0.1)' },
        { id: 'xl', name: 'Extra Large', value: '0 20px 25px -5px rgba(0,0,0,0.1)' },
        { id: 'inner', name: 'Inner', value: 'inset 0 2px 4px 0 rgba(0,0,0,0.06)' },
        { id: 'glow', name: 'Glow', value: '0 0 20px rgba(59,130,246,0.5)' }
    ];

    /**
     * Gradient Presets (für Text und Background)
     */
    static readonly GRADIENT_PRESETS: GradientPreset[] = [
        {
            id: 'sunset',
            name: 'Sunset',
            type: 'linear',
            angle: 45,
            stops: [
                { color: '#ff6b6b', position: 0 },
                { color: '#feca57', position: 100 }
            ]
        },
        {
            id: 'ocean',
            name: 'Ocean',
            type: 'linear',
            angle: 135,
            stops: [
                { color: '#00c6ff', position: 0 },
                { color: '#0072ff', position: 100 }
            ]
        },
        {
            id: 'purple-haze',
            name: 'Purple Haze',
            type: 'linear',
            angle: 90,
            stops: [
                { color: '#a855f7', position: 0 },
                { color: '#ec4899', position: 100 }
            ]
        },
        {
            id: 'emerald',
            name: 'Emerald',
            type: 'linear',
            angle: 180,
            stops: [
                { color: '#10b981', position: 0 },
                { color: '#34d399', position: 100 }
            ]
        },
        {
            id: 'fire',
            name: 'Fire',
            type: 'linear',
            angle: 0,
            stops: [
                { color: '#ff0080', position: 0 },
                { color: '#ff8c00', position: 50 },
                { color: '#ffed4e', position: 100 }
            ]
        },
        {
            id: 'rainbow',
            name: 'Rainbow',
            type: 'linear',
            angle: 90,
            stops: [
                { color: '#ff0000', position: 0 },
                { color: '#ffa500', position: 20 },
                { color: '#ffff00', position: 40 },
                { color: '#00ff00', position: 60 },
                { color: '#0000ff', position: 80 },
                { color: '#9400d3', position: 100 }
            ]
        }
    ];

    /**
     * Generiere CSS Gradient String aus Preset
     */
    static generateGradientCSS(preset: GradientPreset): string {
        const stops = preset.stops
            .map(stop => `${stop.color} ${stop.position}%`)
            .join(', ');

        if (preset.type === 'linear') {
            return `linear-gradient(${preset.angle || 0}deg, ${stops})`;
        } else {
            return `radial-gradient(circle, ${stops})`;
        }
    }

    /**
     * Parse Unit Value (z.B. "14px" -> {value: 14, unit: "px"})
     */
    static parseUnitValue(input: string): { value: number; unit: string } {
        const match = input.match(/^(-?\d+(?:\.\d+)?)\s*([a-z%]+)$/i);
        if (match) {
            return { value: parseFloat(match[1]), unit: match[2] };
        }
        // Fallback: nur Zahl -> px
        const num = parseFloat(input);
        if (!isNaN(num)) {
            return { value: num, unit: 'px' };
        }
        return { value: 0, unit: 'px' };
    }

    /**
     * Format Unit Value (z.B. {value: 14, unit: "px"} -> "14px")
     */
    static formatUnitValue(value: number, unit: string): string {
        return `${value}${unit}`;
    }

    /**
     * Generiere Font Family Manifest Properties
     */
    static getFontFamilyProperty() {
        return {
            name: 'fontFamily',
            type: 'select',
            defaultValue: 'Inter',
            label: 'Font Family',
            options: this.GOOGLE_FONTS,
            description: 'Google Fonts + System Fonts'
        };
    }

    /**
     * Generiere Text Shadow Preset Property
     */
    static getTextShadowPresetProperty() {
        return {
            name: 'textShadowPreset',
            type: 'select',
            defaultValue: 'none',
            label: 'Text Shadow Preset',
            options: this.TEXT_SHADOW_PRESETS.map(p => p.id),
            optionsLabels: this.TEXT_SHADOW_PRESETS.map(p => p.name),
            description: 'Quick shadow styles'
        };
    }

    /**
     * Generiere Box Shadow Preset Property
     */
    static getBoxShadowPresetProperty() {
        return {
            name: 'boxShadowPreset',
            type: 'select',
            defaultValue: 'none',
            label: 'Box Shadow Preset',
            options: this.BOX_SHADOW_PRESETS.map(p => p.id),
            optionsLabels: this.BOX_SHADOW_PRESETS.map(p => p.name),
            description: 'Quick shadow styles'
        };
    }

    /**
     * Resolve Shadow Value from Preset ID
     */
    static getTextShadowValue(presetId: string): string {
        const preset = this.TEXT_SHADOW_PRESETS.find(p => p.id === presetId);
        return preset?.value || 'none';
    }

    static getBoxShadowValue(presetId: string): string {
        const preset = this.BOX_SHADOW_PRESETS.find(p => p.id === presetId);
        return preset?.value || 'none';
    }
}
