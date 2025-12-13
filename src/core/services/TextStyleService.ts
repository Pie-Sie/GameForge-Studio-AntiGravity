/**
 * TextStyleService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_TEXT_STYLE__?: boolean;
    __TRIGGER_TEXT_STYLE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_TEXT_STYLE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Style / Preset Selection]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getPresets()            │ → Returns all text presets
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ findById()              │ → Find preset by ID
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ applyPresetToStyles()   │ → Merge preset into widget styles
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Text presets (heading-1, heading-2, body, caption)
 * - Typography settings (fontFamily, fontSize, fontWeight)
 * - Preset overrides user values on selection
 * - Spacing integration
 */

export type TextPreset = {
    id: string;
    name: string;
    typography?: Record<string, any>;
    spacing?: Record<string, any>;
    sizing?: Record<string, any>;
    textStyling?: Record<string, any>;
};

const PRESETS: TextPreset[] = [
    {
        id: 'heading-1',
        name: 'Heading 1',
        typography: { fontFamily: 'Inter', fontSize: '28px', fontWeight: '700' },
        spacing: { padding: '8px 0' },
    },
    {
        id: 'heading-2',
        name: 'Heading 2',
        typography: { fontFamily: 'Inter', fontSize: '22px', fontWeight: '700' },
        spacing: { padding: '6px 0' },
    },
    {
        id: 'body',
        name: 'Body',
        typography: { fontFamily: 'Inter', fontSize: '14px', fontWeight: '400' },
        spacing: { padding: '4px 0' },
    },
    {
        id: 'caption',
        name: 'Caption',
        typography: { fontFamily: 'Inter', fontSize: '12px', fontWeight: '400' },
        spacing: { padding: '2px 0' },
    }
];

export const TextStyleService = {
    getPresets(): TextPreset[] {
        return PRESETS;
    },
    getPresetNames(): string[] {
        return PRESETS.map(p => p.name);
    },
    getPresetIds(): string[] {
        return PRESETS.map(p => p.id);
    },
    findById(id: string): TextPreset | undefined {
        return PRESETS.find(p => p.id === id);
    },
    // Merge preset into target widgetStyles (PRESET as DEFAULTS, User values take PRIORITY!)
    applyPresetToStyles(presetId: string, widgetStyles: Record<string, any> = {}): Record<string, any> {
        const preset = PRESETS.find(p => p.id === presetId);
        if (!preset) return widgetStyles;
        
        // PRESET VALUES OVERRIDE USER VALUES (when preset is selected)
        // Order: { ...userValue, ...preset } means preset wins
        // WHY: When user selects preset, they want THAT preset style, not mixed with old values
        const merged = { ...widgetStyles };
        if (preset.typography) merged.typography = { ...(merged.typography || {}), ...preset.typography };
        if (preset.spacing) merged.spacing = { ...(merged.spacing || {}), ...preset.spacing };
        if (preset.sizing) merged.sizing = { ...(merged.sizing || {}), ...preset.sizing };
        if (preset.textStyling) merged.textStyling = { ...(merged.textStyling || {}), ...preset.textStyling };
        return merged;
    }
};


