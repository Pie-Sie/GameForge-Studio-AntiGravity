/**
 * AnimationPropertyService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
  interface Window {
    __DEBUG_ANIMATION_PROPERTY__?: boolean;
    __TRIGGER_ANIMATION_PROPERTY__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_ANIMATION_PROPERTY__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Widget Manifest Creation]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAnimationPreset...() │ → Returns animation preset property template
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getDurationProperty...()│ → Returns duration options template
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getEasingProperty...()  │ → Returns easing function template
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ generateKeyframes()     │ → Returns CSS @keyframes string
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Static class with animation presets (fade, slide, bounce, etc.)
 * - Easing functions (linear, ease, cubic-bezier)
 * - Duration options for transitions
 * - CSS keyframes generation
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Dataflow Debug Trigger Callback (Module-Level)
DataflowServiceRegistry.registerTriggerCallback('animation-property', () => {
    console.log('[AnimationPropertyService] 🎯 TRIGGERED - Static service with animation presets:', {
        easingOptionsCount: AnimationPropertyService.EASING_OPTIONS.length,
        durationOptionsCount: AnimationPropertyService.DURATION_OPTIONS.length
    });
});

export interface AnimationPreset {
    id: string;
    name: string;
    keyframes: string; // CSS @keyframes name
    duration: string;
    timingFunction: string;
}

export interface EasingOption {
    value: string;
    label: string;
}

export interface DurationOption {
    value: string;
    label: string;
}

export class AnimationPropertyService {
    /**
     * Easing/Timing Functions
     */
    static readonly EASING_OPTIONS: EasingOption[] = [
        { value: 'linear', label: 'Linear' },
        { value: 'ease', label: 'Ease (Default)' },
        { value: 'ease-in', label: 'Ease In' },
        { value: 'ease-out', label: 'Ease Out' },
        { value: 'ease-in-out', label: 'Ease In Out' },
        { value: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)', label: 'Back' },
        { value: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)', label: 'Anticipate' },
        { value: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)', label: 'Bounce In' },
        { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'Bounce Out' }
    ];

    /**
     * Duration Options
     */
    static readonly DURATION_OPTIONS: DurationOption[] = [
        { value: '100ms', label: 'Instant (100ms)' },
        { value: '200ms', label: 'Fast (200ms)' },
        { value: '300ms', label: 'Normal (300ms)' },
        { value: '500ms', label: 'Slow (500ms)' },
        { value: '1s', label: 'Very Slow (1s)' },
        { value: '2s', label: 'Extra Slow (2s)' }
    ];

    /**
     * Animation Presets (Gamification-Ready!)
     */
    static readonly ANIMATION_PRESETS: AnimationPreset[] = [
        {
            id: 'fade-in',
            name: 'Fade In',
            keyframes: 'fadeIn',
            duration: '300ms',
            timingFunction: 'ease-in'
        },
        {
            id: 'fade-out',
            name: 'Fade Out',
            keyframes: 'fadeOut',
            duration: '300ms',
            timingFunction: 'ease-out'
        },
        {
            id: 'slide-in-left',
            name: 'Slide In (Left)',
            keyframes: 'slideInLeft',
            duration: '500ms',
            timingFunction: 'ease-out'
        },
        {
            id: 'slide-in-right',
            name: 'Slide In (Right)',
            keyframes: 'slideInRight',
            duration: '500ms',
            timingFunction: 'ease-out'
        },
        {
            id: 'bounce',
            name: 'Bounce',
            keyframes: 'bounce',
            duration: '1s',
            timingFunction: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
        },
        {
            id: 'pulse',
            name: 'Pulse (Glow)',
            keyframes: 'pulse',
            duration: '2s',
            timingFunction: 'ease-in-out'
        },
        {
            id: 'shake',
            name: 'Shake (Error)',
            keyframes: 'shake',
            duration: '500ms',
            timingFunction: 'ease-in-out'
        },
        {
            id: 'scale-up',
            name: 'Scale Up (Zoom In)',
            keyframes: 'scaleUp',
            duration: '300ms',
            timingFunction: 'ease-out'
        },
        {
            id: 'rotate-360',
            name: 'Rotate 360°',
            keyframes: 'rotate360',
            duration: '1s',
            timingFunction: 'linear'
        },
        {
            id: 'level-up',
            name: 'Level Up (Celebration)',
            keyframes: 'levelUp',
            duration: '1s',
            timingFunction: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
        }
    ];

    /**
     * Get Animation Preset Property Template for Manifests
     */
    static getAnimationPresetPropertyTemplate(propertyName: string = 'animation', defaultValue: string = 'fade-in'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Animation',
            defaultValue: defaultValue,
            options: [
                { value: 'none', label: 'None' },
                ...this.ANIMATION_PRESETS.map(a => ({ value: a.id, label: a.name }))
            ]
        };
    }

    /**
     * Get Duration Property Template for Manifests
     */
    static getDurationPropertyTemplate(propertyName: string = 'animationDuration', defaultValue: string = '300ms'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Animation Duration',
            defaultValue: defaultValue,
            options: this.DURATION_OPTIONS.map(d => ({ value: d.value, label: d.label }))
        };
    }

    /**
     * Get Easing Property Template for Manifests
     */
    static getEasingPropertyTemplate(propertyName: string = 'animationEasing', defaultValue: string = 'ease'): any {
        return {
            name: propertyName,
            type: 'select',
            label: 'Animation Easing',
            defaultValue: defaultValue,
            options: this.EASING_OPTIONS.map(e => ({ value: e.value, label: e.label }))
        };
    }

    /**
     * Get Complete Animation Property Set
     * For widgets that need full animation control
     */
    static getCompleteAnimationProperties(prefix: string = 'animation'): any[] {
        return [
            this.getAnimationPresetPropertyTemplate(`${prefix}Preset`, 'fade-in'),
            this.getDurationPropertyTemplate(`${prefix}Duration`, '300ms'),
            this.getEasingPropertyTemplate(`${prefix}Easing`, 'ease'),
            {
                name: `${prefix}Delay`,
                type: 'select',
                label: 'Animation Delay',
                defaultValue: '0ms',
                options: [
                    { value: '0ms', label: 'None (0ms)' },
                    { value: '100ms', label: '100ms' },
                    { value: '200ms', label: '200ms' },
                    { value: '500ms', label: '500ms' },
                    { value: '1s', label: '1s' }
                ]
            },
            {
                name: `${prefix}Loop`,
                type: 'boolean',
                label: 'Loop Animation',
                defaultValue: false
            }
        ];
    }

    /**
     * Find Animation Preset by ID
     */
    static findPresetById(id: string): AnimationPreset | undefined {
        return this.ANIMATION_PRESETS.find(p => p.id === id);
    }

    /**
     * Generate CSS Keyframes String
     * Returns @keyframes CSS for given animation preset
     */
    static generateKeyframes(presetId: string): string {
        const keyframesMap: Record<string, string> = {
            'fadeIn': `
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
            `,
            'fadeOut': `
                @keyframes fadeOut {
                    from { opacity: 1; }
                    to { opacity: 0; }
                }
            `,
            'slideInLeft': `
                @keyframes slideInLeft {
                    from { transform: translateX(-100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `,
            'slideInRight': `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `,
            'bounce': `
                @keyframes bounce {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-20px); }
                }
            `,
            'pulse': `
                @keyframes pulse {
                    0%, 100% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.05); opacity: 0.8; }
                }
            `,
            'shake': `
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-10px); }
                    75% { transform: translateX(10px); }
                }
            `,
            'scaleUp': `
                @keyframes scaleUp {
                    from { transform: scale(0); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
            `,
            'rotate360': `
                @keyframes rotate360 {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `,
            'levelUp': `
                @keyframes levelUp {
                    0% { transform: scale(0) rotate(-180deg); opacity: 0; }
                    50% { transform: scale(1.2) rotate(10deg); }
                    100% { transform: scale(1) rotate(0deg); opacity: 1; }
                }
            `
        };

        return keyframesMap[presetId] || '';
    }
}
