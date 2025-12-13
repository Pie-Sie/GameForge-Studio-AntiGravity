/**
 * ColorPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_COLOR_PROPERTY__?: boolean;
    __TRIGGER_COLOR_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_COLOR_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest / Style Request]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAllColors()          │ → Returns all color presets combined
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getColorsByCategory()   │ → Filter by brand/status/neutral
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ hexToRgba()             │ → Convert HEX to RGBA with opacity
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getColorPropertyTemplate│ → Returns property template for manifests
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Brand colors (primary, secondary, accent)
 * - Status colors (success, warning, error, info)
 * - Neutral/grayscale palette
 * - Opacity options (0-100%)
 * - HEX to RGBA conversion
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('color-property', () => {
    console.log('[ColorPropertyService] 🎯 TRIGGERED - Static service with color presets:', {
        brandColorsCount: ColorPropertyService.BRAND_COLORS.length,
        statusColorsCount: ColorPropertyService.STATUS_COLORS.length,
        neutralColorsCount: ColorPropertyService.NEUTRAL_COLORS.length
    });
});

export interface ColorPreset {
    id: string;
    name: string;
    value: string; // HEX, RGB, RGBA
    category: 'brand' | 'status' | 'neutral' | 'accent';
}

export interface OpacityOption {
    value: number; // 0-1
    label: string;
}

export class ColorPropertyService {
    /**
     * Brand Color Presets (GameForge Theme)
     */
    static readonly BRAND_COLORS: ColorPreset[] = [
        { id: 'primary', name: 'Primary', value: '#0073e6', category: 'brand' },
        { id: 'secondary', name: 'Secondary', value: '#6c757d', category: 'brand' },
        { id: 'accent', name: 'Accent', value: '#ff6b6b', category: 'accent' },
        { id: 'dark', name: 'Dark', value: '#1a1a1a', category: 'brand' },
        { id: 'light', name: 'Light', value: '#f8f9fa', category: 'brand' }
    ];

    /**
     * Status Color Presets (Gamification)
     */
    static readonly STATUS_COLORS: ColorPreset[] = [
        { id: 'success', name: 'Success', value: '#28a745', category: 'status' },
        { id: 'warning', name: 'Warning', value: '#ffc107', category: 'status' },
        { id: 'error', name: 'Error', value: '#dc3545', category: 'status' },
        { id: 'info', name: 'Info', value: '#17a2b8', category: 'status' }
    ];

    /**
     * Neutral/Grayscale Presets
     */
    static readonly NEUTRAL_COLORS: ColorPreset[] = [
        { id: 'white', name: 'White', value: '#ffffff', category: 'neutral' },
        { id: 'gray-100', name: 'Gray 100', value: '#f8f9fa', category: 'neutral' },
        { id: 'gray-200', name: 'Gray 200', value: '#e9ecef', category: 'neutral' },
        { id: 'gray-300', name: 'Gray 300', value: '#dee2e6', category: 'neutral' },
        { id: 'gray-400', name: 'Gray 400', value: '#ced4da', category: 'neutral' },
        { id: 'gray-500', name: 'Gray 500', value: '#adb5bd', category: 'neutral' },
        { id: 'gray-600', name: 'Gray 600', value: '#6c757d', category: 'neutral' },
        { id: 'gray-700', name: 'Gray 700', value: '#495057', category: 'neutral' },
        { id: 'gray-800', name: 'Gray 800', value: '#343a40', category: 'neutral' },
        { id: 'gray-900', name: 'Gray 900', value: '#212529', category: 'neutral' },
        { id: 'black', name: 'Black', value: '#000000', category: 'neutral' }
    ];

    /**
     * Opacity/Alpha Options
     */
    static readonly OPACITY_OPTIONS: OpacityOption[] = [
        { value: 1.0, label: '100% (Opaque)' },
        { value: 0.9, label: '90%' },
        { value: 0.8, label: '80%' },
        { value: 0.7, label: '70%' },
        { value: 0.6, label: '60%' },
        { value: 0.5, label: '50%' },
        { value: 0.4, label: '40%' },
        { value: 0.3, label: '30%' },
        { value: 0.2, label: '20%' },
        { value: 0.1, label: '10%' },
        { value: 0.0, label: '0% (Transparent)' }
    ];

    /**
     * Get all color presets (all categories combined)
     */
    static getAllColors(): ColorPreset[] {
        return [
            ...this.BRAND_COLORS,
            ...this.STATUS_COLORS,
            ...this.NEUTRAL_COLORS
        ];
    }

    /**
     * Get colors by category
     */
    static getColorsByCategory(category: ColorPreset['category']): ColorPreset[] {
        return this.getAllColors().filter(c => c.category === category);
    }

    /**
     * Find color preset by ID
     */
    static findColorById(id: string): ColorPreset | undefined {
        return this.getAllColors().find(c => c.id === id);
    }

    /**
     * Convert HEX to RGBA with opacity
     */
    static hexToRgba(hex: string, opacity: number = 1.0): string {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (!result) return hex;
        
        const r = parseInt(result[1], 16);
        const g = parseInt(result[2], 16);
        const b = parseInt(result[3], 16);
        
        return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }

    /**
     * Get Property Template for Manifests
     * Returns standardized color property definition
     */
    static getColorPropertyTemplate(propertyName: string = 'color', defaultValue: string = '#000000'): any {
        return {
            name: propertyName,
            type: 'color',
            label: propertyName.charAt(0).toUpperCase() + propertyName.slice(1),
            defaultValue: defaultValue,
            presets: this.getAllColors().map(c => ({ id: c.id, name: c.name, value: c.value }))
        };
    }

    /**
     * Get Opacity Property Template for Manifests
     */
    static getOpacityPropertyTemplate(propertyName: string = 'opacity', defaultValue: number = 1.0): any {
        return {
            name: propertyName,
            type: 'range',
            label: propertyName.charAt(0).toUpperCase() + propertyName.slice(1),
            defaultValue: defaultValue,
            min: 0,
            max: 1,
            step: 0.1,
            options: this.OPACITY_OPTIONS.map(o => ({ value: o.value, label: o.label }))
        };
    }
}
