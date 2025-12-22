/**
 * WidgetManifestService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_WIDGET_MANIFEST__?: boolean;
        __TRIGGER_WIDGET_MANIFEST__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_WIDGET_MANIFEST__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [App Start / Editor Load]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getInstance()           │ → Singleton initialization
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ createManifest()        │ → Builds complete widget definitions
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getManifest()           │ → Returns all widget definitions
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getWidgetDefinition()   │ → Get single widget by ID
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getWidgetsByCategory()  │ → Filter by category
 *   └─────────────────────────┘
 * 
 * Key Features:
 * - Central source for all widget definitions
 * - Used by UI Editor and Windows Editor
 * - Categories: Layout, Content, Forms, Windows, System
 * - Properties and Styles definition
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { visibilityService } from './VisibilityService';

export interface WidgetProperty {
    name: string;
    type: 'string' | 'number' | 'boolean' | 'color' | 'select' | 'template-selector';
    defaultValue: any;
    options?: string[];
    optionLabels?: string[];
    description: string;
    label?: string;
}

export interface WidgetStyleGroup {
    [groupName: string]: WidgetProperty[];
}

export interface WidgetDefinition {
    id: string;
    name: string;
    category: 'text' | 'widgets' | 'layout' | 'media' | 'Windows' | 'Content' | 'Forms' | 'Layout' | 'System';
    description?: string;
    asset?: string;
    properties: WidgetProperty[];
    styles: WidgetStyleGroup;
}

export interface WidgetManifest {
    widgets: WidgetDefinition[];
}

class WidgetManifestService {
    private static instance: WidgetManifestService;
    private manifest: WidgetManifest;

    private constructor() {
        this.manifest = this.createManifest();

        // PHASE 0.10.4: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('widget-manifest', () => {
            console.log('[WidgetManifest] 🎯 TRIGGERED - State:', {
                widgetCount: this.manifest.widgets.length,
                categories: [...new Set(this.manifest.widgets.map(w => w.category))]
            });
        });
    }

    public static getInstance(): WidgetManifestService {
        if (!WidgetManifestService.instance) {
            WidgetManifestService.instance = new WidgetManifestService();
        }
        return WidgetManifestService.instance;
    }

    private createManifest(): WidgetManifest {
        return {
            widgets: [
                // Layout Widgets
                {
                    id: 'layout-section',
                    name: 'Section',
                    description: 'A layout container for columns.',
                    category: 'Layout',
                    properties: [],
                    styles: {}
                },
                {
                    id: 'spacer',
                    name: 'Spacer',
                    description: 'Adds vertical space.',
                    category: 'Layout',
                    properties: [
                        { name: 'height', type: 'number', label: 'Height (px)', defaultValue: 20, description: 'The vertical height of the spacer in pixels.' }
                    ],
                    styles: {}
                },
                // Content Widgets
                {
                    id: 'heading',
                    name: 'Heading',
                    description: 'A text heading (h1, h2, etc.).',
                    category: 'Content',
                    properties: [
                        { name: 'text', type: 'string', label: 'Text', defaultValue: 'Hello World', description: 'The content of the heading.' },
                        { name: 'level', type: 'number', label: 'Level (1-6)', defaultValue: 1, description: 'The HTML heading level (e.g., 1 for <h1>, 2 for <h2>).' }
                    ],
                    styles: {
                        sizing: [
                            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the widget container. Use CSS units (e.g., \'100%\', \'150px\', \'auto\').' },
                            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'The explicit height of the widget container. Use CSS units like \'150px\', \'50%\', or \'auto\'.' }
                        ],
                        alignment: [
                            { name: 'textAlign', type: 'select', label: 'Horizontal', defaultValue: 'left', options: ['left', 'center', 'right', 'justify'], description: 'The horizontal alignment of the text.' },
                            { name: 'justifyContent', type: 'select', label: 'Vertical', defaultValue: 'center', options: ['flex-start', 'center', 'flex-end'], optionLabels: ['Top', 'Center', 'Bottom'], description: 'Aligns content vertically. Requires the widget to have a height taller than the text.' }
                        ],
                        typography: [
                            { name: 'color', type: 'color', label: 'Color', defaultValue: '#eeeeee', description: 'The text color of the heading.' },
                            { name: 'fontSize', type: 'number', label: 'Font Size (px)', defaultValue: 24, description: 'The size of the font in pixels.' },
                            { name: 'fontWeight', type: 'select', label: 'Font Weight', defaultValue: 'bold', options: ['normal', 'bold', 'lighter', '100', '200', '300', '400', '500', '600', '700', '800', '900'], description: 'The thickness of the font characters.' }
                        ],
                        spacing: [
                            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0px', description: 'Space inside the element\'s border. Units are required (e.g., \'10px\' or \'10px 20px\').' },
                            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Space outside the element\'s border. Units are required (e.g., \'10px\' or \'0 auto\').' }
                        ],
                        background: [
                            { name: 'backgroundColor', type: 'color', label: 'Background Color', defaultValue: 'transparent', description: 'The background color of the heading\'s container.' }
                        ],
                        border: [
                            { name: 'borderWidth', type: 'number', label: 'Border Width (px)', defaultValue: 0, description: 'The width of the border in pixels.' },
                            { name: 'borderStyle', type: 'select', label: 'Border Style', defaultValue: 'solid', options: ['none', 'solid', 'dashed', 'dotted'], description: 'The style of the border line.' },
                            { name: 'borderColor', type: 'color', label: 'Border Color', defaultValue: '#ffffff', description: 'The color of the border.' },
                            { name: 'borderRadius', type: 'number', label: 'Border Radius (px)', defaultValue: 0, description: 'Rounds the corners of the border in pixels.' }
                        ]
                    }
                },
                {
                    id: 'image',
                    name: 'Image',
                    description: 'Displays an image from a URL.',
                    category: 'Content',
                    properties: [
                        { name: 'src', type: 'string', label: 'Image URL (src)', defaultValue: 'https://picsum.photos/200/300', description: 'The web address (URL) of the image to display.' },
                        { name: 'alt', type: 'string', label: 'Alt Text', defaultValue: 'Placeholder image', description: 'Descriptive text for screen readers if the image cannot be loaded.' },
                        { name: 'objectFit', type: 'select', label: 'Fit', defaultValue: 'cover', options: ['fill', 'contain', 'cover', 'none', 'scale-down'], description: 'How the image should be resized to fit its container.' }
                    ],
                    styles: {
                        sizing: [
                            { name: 'width', type: 'string', label: 'Width', defaultValue: '100%', description: 'The width of the image container. Use CSS units (e.g., \'100%\', \'150px\', \'auto\').' },
                            { name: 'height', type: 'string', label: 'Height', defaultValue: '150px', description: 'The explicit height of the image container. Use CSS units like \'150px\' or \'auto\'.' }
                        ],
                        spacing: [
                            { name: 'padding', type: 'string', label: 'Padding', defaultValue: '0px', description: 'Space inside the element\'s border. Units are required (e.g., \'10px\' or \'10px 20px\').' },
                            { name: 'margin', type: 'string', label: 'Margin', defaultValue: '0px', description: 'Space outside the element\'s border. Units are required (e.g., \'10px\' or \'0 auto\').' }
                        ],
                        border: [
                            { name: 'borderWidth', type: 'number', label: 'Border Width (px)', defaultValue: 0, description: 'The width of the border in pixels.' },
                            { name: 'borderStyle', type: 'select', label: 'Border Style', defaultValue: 'solid', options: ['none', 'solid', 'dashed', 'dotted'], description: 'The style of the border line.' },
                            { name: 'borderColor', type: 'color', label: 'Border Color', defaultValue: '#ffffff', description: 'The color of the border.' },
                            { name: 'borderRadius', type: 'number', label: 'Border Radius (px)', defaultValue: 0, description: 'Rounds the corners of the border and clips the image in pixels.' }
                        ]
                    }
                },
                // Forms
                {
                    id: 'task-list',
                    name: 'Task List',
                    description: 'Displays a table of all tasks.',
                    category: 'Forms',
                    asset: 'Selforganisation',
                    properties: [
                        { name: 'title', type: 'string', label: 'Title', defaultValue: 'Task List', description: 'Title of the task list' }
                    ],
                    styles: {
                        sizing: [
                            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the widget container. Use CSS units (e.g., \'100%\', \'150px\', \'auto\').' },
                            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'The explicit height of the widget container. Use CSS units like \'150px\', \'50%\', or \'auto\'.' }
                        ],
                        typography: [
                            { name: 'color', type: 'color', label: 'Title Color', defaultValue: '#eeeeee', description: 'Text color of the title' },
                            { name: 'fontSize', type: 'number', label: 'Title Size (px)', defaultValue: 18, description: 'Font size of the title' },
                            { name: 'fontWeight', type: 'select', label: 'Title Weight', defaultValue: 'bold', options: ['normal', 'bold'], description: 'Font weight of the title' }
                        ]
                    }
                },
                {
                    id: 'create-task-form',
                    name: 'Create Task Form',
                    description: 'A form to add new tasks.',
                    category: 'Forms',
                    asset: 'Selforganisation',
                    properties: [
                        { name: 'buttonText', type: 'string', label: 'Button Label', defaultValue: 'Create Task', description: 'Text on the submit button' }
                    ],
                    styles: {
                        sizing: [
                            { name: 'width', type: 'string', label: 'Width', defaultValue: 'auto', description: 'The width of the widget container. Use CSS units (e.g., \'100%\', \'150px\', \'auto\').' },
                            { name: 'height', type: 'string', label: 'Height', defaultValue: 'auto', description: 'The explicit height of the widget container. Use CSS units like \'150px\', \'50%\', or \'auto\'.' }
                        ]
                    }
                },
                // Windows
                {
                    id: 'info-popup',
                    name: 'Info Popup',
                    description: 'A non-interactive tooltip that appears on hover.',
                    category: 'Windows',
                    properties: [],
                    styles: {}
                },
                {
                    id: 'modal-window',
                    name: 'Modal Window',
                    description: 'A draggable dialog window with a title and content area.',
                    category: 'Windows',
                    properties: [],
                    styles: {}
                },
                {
                    id: 'context-popup',
                    name: 'Context Popup',
                    description: 'An interactive popover that appears at the click position.',
                    category: 'Windows',
                    properties: [],
                    styles: {}
                },
                // System UI building blocks (for Superadmin)
                {
                    id: 'system-window-frame',
                    name: 'System Window Frame',
                    description: 'Base window skeleton (header/content/footer) using system-ui.css.',
                    category: 'System',
                    properties: [],
                    styles: {}
                },
                {
                    id: 'system-modal',
                    name: 'System Modal',
                    description: 'Full-screen modal overlay + centered panel using system-ui.css.',
                    category: 'System',
                    properties: [],
                    styles: {}
                },
                {
                    id: 'system-tabs',
                    name: 'System Tabs',
                    description: 'Tab bar + content panes using system-ui.css.',
                    category: 'System',
                    properties: [],
                    styles: {}
                },
                // Generic Button Widget (NEW: replaces Login/Logout buttons)
                {
                    id: 'button',
                    name: 'Button',
                    description: 'Generic customizable button widget with image/CSS styling and target support (Node/Window/Popup).',
                    category: 'widgets',
                    properties: [
                        { name: 'label', type: 'string', label: 'Label', defaultValue: 'Button', description: 'Button text label.' },
                        { name: 'imageUrl', type: 'string', label: 'Image URL', defaultValue: '', description: 'Optional image URL for button icon.' },
                        { name: 'imagePosition', type: 'select', label: 'Image Position', defaultValue: 'left', options: ['left', 'right', 'top', 'bottom'], optionLabels: ['Left', 'Right', 'Top', 'Bottom'], description: 'Position of image relative to label.' },
                        { name: 'buttonStyle', type: 'select', label: 'Button Style', defaultValue: 'primary', options: ['primary', 'secondary', 'success', 'danger', 'warning'], optionLabels: ['Primary (Blue)', 'Secondary (Gray)', 'Success (Green)', 'Danger (Red)', 'Warning (Yellow)'], description: 'Visual style variant of the button.' },
                        { name: 'size', type: 'select', label: 'Size', defaultValue: 'medium', options: ['small', 'medium', 'large'], optionLabels: ['Small', 'Medium', 'Large'], description: 'Size of the button.' },
                        { name: 'disabled', type: 'boolean', label: 'Disabled', defaultValue: false, description: 'Disable button interactions.' },
                        { name: 'targetType', type: 'select', label: 'Ansteuern (Target Type)', defaultValue: 'none', options: ['none', 'node', 'window', 'popup'], optionLabels: ['None', 'Node', 'Window', 'Popup'], description: 'What the button triggers when clicked.' },
                        { name: 'targetId', type: 'string', label: 'Target ID', defaultValue: '', description: 'ID of the target Node/Window/Popup. Use + button to select from database.' }
                    ],
                    styles: {
                        appearance: [
                            { name: 'backgroundColor', type: 'color', defaultValue: '#007acc', description: 'Button background color.' },
                            { name: 'hoverColor', type: 'color', defaultValue: '#005a9e', description: 'Button background color on hover.' },
                            { name: 'textColor', type: 'color', defaultValue: '#ffffff', description: 'Button text color.' },
                            { name: 'borderRadius', type: 'number', defaultValue: 4, description: 'Border radius in pixels.' },
                            { name: 'borderWidth', type: 'number', defaultValue: 1, description: 'Border width in pixels.' },
                            { name: 'borderColor', type: 'color', defaultValue: 'transparent', description: 'Border color.' }
                        ],
                        typography: [
                            { name: 'fontSize', type: 'number', defaultValue: 14, description: 'Font size in pixels.' },
                            { name: 'fontWeight', type: 'number', defaultValue: 500, description: 'Font weight (100-900).' }
                        ],
                        sizing: [
                            { name: 'imageSize', type: 'number', defaultValue: 18, description: 'Image size in pixels.' }
                        ]
                    }
                },

                // Label Widget (Pure Text Display)
                {
                    id: 'label',
                    name: 'Label',
                    description: 'Pure text display widget with text presets, mini-markup support, and element type toggle.',
                    category: 'widgets',
                    properties: [
                        { name: 'text', type: 'string', label: 'Text', defaultValue: 'Label', description: 'Text content. Supports mini-markup: **bold**, *italic*, x^2^, H~2~O.' },
                        {
                            name: 'targetElement',
                            type: 'select',
                            label: 'Element Type',
                            defaultValue: 'div',
                            options: ['div', 'span'],
                            optionLabels: ['Block Mode (div - solid outline)', 'Inline Mode (span - dashed outline)'],
                            description: 'Rendering mode. Block (div) = full width, Inline (span) = text width. Visual indicator: solid outline = block, dashed outline = inline.'
                        }
                    ],
                    styles: {
                        presets: [
                            { name: 'textPreset', type: 'select', label: 'Text Preset', defaultValue: '', options: ['', 'heading-1', 'heading-2', 'body', 'caption'], optionLabels: ['None (Custom)', 'Heading 1 (28px/700)', 'Heading 2 (22px/600)', 'Body (14px/400)', 'Caption (12px/400)'], description: 'Quick text style presets. Overrides typography settings when selected.' }
                        ],
                        typography: [
                            { name: 'fontSize', type: 'string', label: 'Font Size', defaultValue: '16px', description: 'Font size with unit (e.g., 16px, 1.2rem).' },
                            { name: 'fontFamily', type: 'select', label: 'Font Family', defaultValue: 'Inter', options: ['Inter', 'Arial', 'Courier New', 'Georgia', 'Times New Roman', 'Verdana'], description: 'Font typeface.' },
                            { name: 'fontWeight', type: 'select', label: 'Font Weight', defaultValue: '400', options: ['100', '200', '300', '400', '500', '600', '700', '800', '900'], optionLabels: ['Thin (100)', 'Extra Light (200)', 'Light (300)', 'Normal (400)', 'Medium (500)', 'Semi Bold (600)', 'Bold (700)', 'Extra Bold (800)', 'Black (900)'], description: 'Font thickness.' },
                            { name: 'color', type: 'color', label: 'Text Color', defaultValue: '#eeeeee', description: 'Text color.' }
                        ],
                        border: [
                            { name: 'borderWidth', type: 'string', label: 'Border Width', defaultValue: '0px', description: 'Border thickness with unit (e.g., 1px, 2px).' },
                            { name: 'borderStyle', type: 'select', label: 'Border Style', defaultValue: 'solid', options: ['none', 'solid', 'dashed', 'dotted', 'double'], description: 'Border line style.' },
                            { name: 'borderColor', type: 'color', label: 'Border Color', defaultValue: '#ffffff', description: 'Border color.' }
                        ]
                    }
                },
            ]
        };
    }

    public getManifest(): WidgetManifest {
        return this.manifest;
    }

    public getWidgetDefinition(widgetId: string): WidgetDefinition | undefined {
        return this.manifest.widgets.find(w => w.id === widgetId);
    }

    public getWidgetsByCategory(category: string): WidgetDefinition[] {
        return this.getAvailableWidgets().filter(w => w.category === category);
    }

    /**
     * Returns all widgets filtered by the current VisibilityService context.
     */
    public getAvailableWidgets(): WidgetDefinition[] {
        // Import locally to avoid circular dependency issues if any (though Service pattern usually handles this)
        // const { visibilityService } = require('./VisibilityService');
        return this.manifest.widgets.filter(w => visibilityService.isWidgetVisible(w.id));
    }
}

export default WidgetManifestService;

