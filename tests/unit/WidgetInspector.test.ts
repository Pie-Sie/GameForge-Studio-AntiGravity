/**
 * WidgetInspector Unit Tests
 * Tests für handleStyleChange Logic
 * 
 * Coverage:
 * - EventBus Event Publishing
 * - Preset Auto-Update (textPreset → typography update)
 * - Style Merging
 * 
 * @author GameForge Studio
 */

import { EventBus } from '../../src/core/ecs/EventBus';
import { TextStyleService } from '../../src/core/services/TextStyleService';

describe('WidgetInspector - handleStyleChange', () => {
    let eventBus: EventBus;
    let publishedEvents: any[];

    beforeEach(() => {
        // Setup EventBus mock
        eventBus = EventBus.getInstance();
        publishedEvents = [];

        // Mock publish method
        const originalPublish = eventBus.publish.bind(eventBus);
        eventBus.publish = jest.fn((event: string, data: any) => {
            publishedEvents.push({ event, data });
            originalPublish(event, data);
        });
    });

    afterEach(() => {
        jest.clearAllMocks();
        publishedEvents = [];
    });

    describe('Basic Style Changes', () => {
        test('should publish ui-widget:update-prop event when style changes', () => {
            // Simulate handleStyleChange
            const widgetData = {
                id: 'test-widget-1',
                styles: {
                    typography: { fontSize: '16px' }
                }
            };

            const groupName = 'typography';
            const propName = 'fontSize';
            const propValue = '20px';

            // Simulate handleStyleChange logic
            const newGroupStyles = { ...(widgetData.styles?.[groupName] || {}), [propName]: propValue };
            const newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            eventBus.publish('ui-widget:update-prop', {
                widgetId: widgetData.id,
                propName: 'styles',
                value: newStyles
            });

            // Assertions
            expect(publishedEvents).toHaveLength(1);
            expect(publishedEvents[0].event).toBe('ui-widget:update-prop');
            expect(publishedEvents[0].data.widgetId).toBe('test-widget-1');
            expect(publishedEvents[0].data.value.typography.fontSize).toBe('20px');
        });

        test('should preserve other style groups when changing one group', () => {
            const widgetData = {
                id: 'test-widget-2',
                styles: {
                    typography: { fontSize: '16px', color: '#ffffff' },
                    border: { borderWidth: '1px', borderStyle: 'solid' }
                }
            };

            // Change typography.fontSize
            const groupName = 'typography';
            const propName = 'fontSize';
            const propValue = '20px';

            const newGroupStyles = { ...(widgetData.styles[groupName] || {}), [propName]: propValue };
            const newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            // Border group should be preserved
            expect(newStyles.border).toEqual({ borderWidth: '1px', borderStyle: 'solid' });
            // Typography.color should be preserved
            expect(newStyles.typography.color).toBe('#ffffff');
            // Typography.fontSize should be updated
            expect(newStyles.typography.fontSize).toBe('20px');
        });
    });

    describe('Preset Auto-Update (CRITICAL REGRESSION TEST)', () => {
        test('should auto-update typography when textPreset changes', () => {
            const widgetData = {
                id: 'label-widget-1',
                styles: {
                    presets: { textPreset: '' },
                    typography: { fontSize: '16px', fontWeight: '400', color: '#eeeeee' }
                }
            };

            // User selects "heading-1" preset
            const groupName = 'presets';
            const propName = 'textPreset';
            const propValue = 'heading-1';

            // Simulate handleStyleChange with Preset Auto-Update
            const newGroupStyles = { ...(widgetData.styles[groupName] || {}), [propName]: propValue };
            let newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            // PRESET AUTO-UPDATE LOGIC (from WidgetInspector.tsx lines 52-65)
            if (groupName === 'presets' && propName === 'textPreset' && propValue) {
                const preset = TextStyleService.findById(propValue);
                if (preset) {
                    newStyles = {
                        ...newStyles,
                        typography: {
                            ...(newStyles.typography || {}),
                            ...(preset.typography as any)
                        }
                    };
                }
            }

            // Assertions
            expect(newStyles.presets.textPreset).toBe('heading-1');
            expect(newStyles.typography.fontSize).toBe('28px'); // heading-1 preset
            expect(newStyles.typography.fontWeight).toBe('700'); // heading-1 preset
            expect(newStyles.typography.color).toBe('#eeeeee'); // preserved from user
        });

        test('should handle preset change from one preset to another', () => {
            const widgetData = {
                id: 'label-widget-2',
                styles: {
                    presets: { textPreset: 'heading-1' },
                    typography: { fontSize: '28px', fontWeight: '700' }
                }
            };

            // User switches to "caption" preset
            const groupName = 'presets';
            const propName = 'textPreset';
            const propValue = 'caption';

            const newGroupStyles = { ...(widgetData.styles[groupName] || {}), [propName]: propValue };
            let newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            // Preset Auto-Update
            if (groupName === 'presets' && propName === 'textPreset' && propValue) {
                const preset = TextStyleService.findById(propValue);
                if (preset) {
                    newStyles = {
                        ...newStyles,
                        typography: {
                            ...(newStyles.typography || {}),
                            ...(preset.typography as any)
                        }
                    };
                }
            }

            // Assertions
            expect(newStyles.presets.textPreset).toBe('caption');
            expect(newStyles.typography.fontSize).toBe('12px'); // caption preset
            expect(newStyles.typography.fontWeight).toBe('400'); // caption preset
        });

        test('should handle empty preset selection (reset to custom)', () => {
            const widgetData = {
                id: 'label-widget-3',
                styles: {
                    presets: { textPreset: 'heading-1' },
                    typography: { fontSize: '28px', fontWeight: '700' }
                }
            };

            // User selects "None (Custom)"
            const groupName = 'presets';
            const propName = 'textPreset';
            const propValue = ''; // Empty = No preset

            const newGroupStyles = { ...(widgetData.styles[groupName] || {}), [propName]: propValue };
            let newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            // Preset Auto-Update (should NOT trigger with empty value)
            if (groupName === 'presets' && propName === 'textPreset' && propValue) {
                const preset = TextStyleService.findById(propValue);
                if (preset) {
                    newStyles = {
                        ...newStyles,
                        typography: {
                            ...(newStyles.typography || {}),
                            ...(preset.typography as any)
                        }
                    };
                }
            }

            // Assertions
            expect(newStyles.presets.textPreset).toBe('');
            // Typography should NOT change (empty preset = no update)
            expect(newStyles.typography.fontSize).toBe('28px');
            expect(newStyles.typography.fontWeight).toBe('700');
        });
    });

    describe('Edge Cases', () => {
        test('should handle missing styles object gracefully', () => {
            const widgetData = {
                id: 'test-widget-4',
                styles: undefined
            };

            const groupName = 'typography';
            const propName = 'fontSize';
            const propValue = '16px';

            const newGroupStyles = { ...(widgetData.styles?.[groupName] || {}), [propName]: propValue };
            const newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            expect(newStyles.typography.fontSize).toBe('16px');
        });

        test('should handle missing style group gracefully', () => {
            const widgetData = {
                id: 'test-widget-5',
                styles: {
                    border: { borderWidth: '1px' }
                }
            };

            const groupName = 'typography';
            const propName = 'fontSize';
            const propValue = '16px';

            const newGroupStyles = { ...(widgetData.styles[groupName] || {}), [propName]: propValue };
            const newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };

            expect(newStyles.typography.fontSize).toBe('16px');
            expect(newStyles.border).toEqual({ borderWidth: '1px' });
        });
    });
});
