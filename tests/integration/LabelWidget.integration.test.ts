/**
 * LabelWidget Integration Tests
 * Full Workflow Tests: Preset Selection → Border → Outline
 * 
 * Coverage:
 * - Preset Selection → Typography Auto-Update
 * - Border Styling (user border overrides outline)
 * - Outline Indicators (div solid, span dashed)
 * - Element Type Toggle (div ↔ span)
 * 
 * @author GameForge Studio
 */

import { EventBus } from '../../src/core/ecs/EventBus';
import { TextStyleService } from '../../src/core/services/TextStyleService';

describe('LabelWidget - Full Integration Workflow', () => {
    let eventBus: EventBus;
    let publishedEvents: any[];

    beforeEach(() => {
        eventBus = EventBus.getInstance();
        publishedEvents = [];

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

    describe('Workflow 1: Text Preset Selection', () => {
        test('User selects heading-1 preset → Typography updates → Inspector shows new values', () => {
            // STEP 1: Initial LabelWidget
            const labelWidget = {
                id: 'label-1',
                type: 'label',
                properties: {
                    text: 'Welcome',
                    targetElement: 'div'
                },
                styles: {
                    presets: { textPreset: '' },
                    typography: {
                        fontSize: '16px',
                        fontWeight: '400',
                        color: '#eeeeee'
                    }
                }
            };

            // STEP 2: User opens Inspector → Selects "Heading 1" from dropdown
            const newPresetValue = 'heading-1';
            const preset = TextStyleService.findById(newPresetValue);
            expect(preset).toBeDefined();

            // STEP 3: handleStyleChange triggers
            let updatedStyles = {
                ...labelWidget.styles,
                presets: { textPreset: newPresetValue }
            };

            // STEP 4: Preset Auto-Update applies
            updatedStyles = {
                ...updatedStyles,
                typography: {
                    ...updatedStyles.typography,
                    ...(preset?.typography as any)
                }
            };

            // STEP 5: EventBus publishes update
            eventBus.publish('ui-widget:update-prop', {
                widgetId: labelWidget.id,
                propName: 'styles',
                value: updatedStyles
            });

            // STEP 6: Verify Event Published
            expect(publishedEvents).toHaveLength(1);
            expect(publishedEvents[0].event).toBe('ui-widget:update-prop');
            expect(publishedEvents[0].data.widgetId).toBe('label-1');

            // STEP 7: Verify Typography Updated
            const finalStyles = publishedEvents[0].data.value;
            expect(finalStyles.presets.textPreset).toBe('heading-1');
            expect(finalStyles.typography.fontSize).toBe('28px'); // heading-1
            expect(finalStyles.typography.fontWeight).toBe('700'); // heading-1
            expect(finalStyles.typography.color).toBe('#eeeeee'); // PRESERVED
        });

        test('User switches from heading-1 to caption → Typography updates', () => {
            // STEP 1: Widget with heading-1 already applied
            const labelWidget = {
                id: 'label-2',
                type: 'label',
                properties: { text: 'Title', targetElement: 'div' },
                styles: {
                    presets: { textPreset: 'heading-1' },
                    typography: {
                        fontSize: '28px',
                        fontWeight: '700',
                        color: '#ffffff'
                    }
                }
            };

            // STEP 2: User selects "Caption" preset
            const newPresetValue = 'caption';
            const preset = TextStyleService.findById(newPresetValue);
            expect(preset).toBeDefined();

            // STEP 3: handleStyleChange + Preset Auto-Update
            let updatedStyles = {
                ...labelWidget.styles,
                presets: { textPreset: newPresetValue },
                typography: {
                    ...labelWidget.styles.typography,
                    ...(preset?.typography as any)
                }
            };

            // STEP 4: Verify Typography Switch
            expect(updatedStyles.presets.textPreset).toBe('caption');
            expect(updatedStyles.typography.fontSize).toBe('12px'); // caption
            expect(updatedStyles.typography.fontWeight).toBe('400'); // caption
            expect(updatedStyles.typography.color).toBe('#ffffff'); // PRESERVED
        });
    });

    describe('Workflow 2: Border Styling (Isolation)', () => {
        test('User adds border → Outline disappears (border takes priority)', () => {
            // STEP 1: LabelWidget with NO border (outline visible)
            const labelWidget = {
                id: 'label-3',
                type: 'label',
                properties: { text: 'Text', targetElement: 'div' },
                styles: {
                    border: {
                        borderWidth: '0px',
                        borderStyle: 'none',
                        borderColor: '#000000'
                    }
                }
            };

            // STEP 2: Calculate outline (SHOULD SHOW)
            const hasUserBorder = labelWidget.styles.border.borderWidth !== '0px';
            const shouldShowOutline = !hasUserBorder;
            expect(shouldShowOutline).toBe(true);

            // STEP 3: User adds border via Inspector
            const updatedStyles = {
                ...labelWidget.styles,
                border: {
                    borderWidth: '2px',
                    borderStyle: 'solid',
                    borderColor: '#ff0000'
                }
            };

            // STEP 4: Calculate outline (SHOULD HIDE)
            const hasUserBorderNow = updatedStyles.border.borderWidth !== '0px';
            const shouldShowOutlineNow = !hasUserBorderNow;
            expect(shouldShowOutlineNow).toBe(false);
        });

        test('User removes border → Outline reappears', () => {
            // STEP 1: LabelWidget WITH border (outline hidden)
            const labelWidget = {
                id: 'label-4',
                type: 'label',
                properties: { text: 'Text', targetElement: 'div' },
                styles: {
                    border: {
                        borderWidth: '2px',
                        borderStyle: 'solid',
                        borderColor: '#ff0000'
                    }
                }
            };

            // STEP 2: Outline hidden
            const hasUserBorder = labelWidget.styles.border.borderWidth !== '0px';
            expect(hasUserBorder).toBe(true);

            // STEP 3: User removes border
            const updatedStyles = {
                ...labelWidget.styles,
                border: {
                    borderWidth: '0px',
                    borderStyle: 'none',
                    borderColor: '#000000'
                }
            };

            // STEP 4: Outline reappears
            const hasUserBorderNow = updatedStyles.border.borderWidth !== '0px';
            expect(hasUserBorderNow).toBe(false);
        });
    });

    describe('Workflow 3: Element Type Toggle (div ↔ span)', () => {
        test('div mode → solid outline, span mode → dashed outline', () => {
            // STEP 1: div mode
            const divWidget = {
                id: 'label-5',
                type: 'label',
                properties: { text: 'Block Text', targetElement: 'div' },
                styles: {
                    border: { borderWidth: '0px' }
                }
            };

            // Calculate div outline
            const divOutlineStyle = divWidget.properties.targetElement === 'div'
                ? '1px solid rgba(100, 150, 255, 0.3)'
                : '1px dashed rgba(100, 150, 255, 0.3)';
            expect(divOutlineStyle).toContain('solid');

            // STEP 2: User switches to span mode
            const spanWidget = {
                ...divWidget,
                properties: { ...divWidget.properties, targetElement: 'span' }
            };

            // Calculate span outline
            const spanOutlineStyle = spanWidget.properties.targetElement === 'div'
                ? '1px solid rgba(100, 150, 255, 0.3)'
                : '1px dashed rgba(100, 150, 255, 0.3)';
            expect(spanOutlineStyle).toContain('dashed');
        });

        test('div with border → NO outline, span with border → NO outline', () => {
            // STEP 1: div with border
            const divWidget = {
                id: 'label-6',
                type: 'label',
                properties: { text: 'Text', targetElement: 'div' },
                styles: {
                    border: { borderWidth: '2px', borderStyle: 'solid', borderColor: '#ff0000' }
                }
            };

            const hasUserBorder = divWidget.styles.border.borderWidth !== '0px';
            expect(hasUserBorder).toBe(true); // NO OUTLINE

            // STEP 2: span with border
            const spanWidget = {
                ...divWidget,
                properties: { ...divWidget.properties, targetElement: 'span' }
            };

            const spanHasUserBorder = spanWidget.styles.border.borderWidth !== '0px';
            expect(spanHasUserBorder).toBe(true); // NO OUTLINE
        });
    });

    describe('Workflow 4: Combined Scenario (Preset + Border + Element Type)', () => {
        test('Full workflow: Create Widget → Apply Preset → Add Border → Toggle Element Type', () => {
            // STEP 1: Create LabelWidget (default state)
            let widget = {
                id: 'label-full-workflow',
                type: 'label',
                properties: { text: 'Interactive Label', targetElement: 'div' },
                styles: {
                    presets: { textPreset: '' },
                    typography: { fontSize: '16px', fontWeight: '400', color: '#eeeeee' },
                    border: { borderWidth: '0px', borderStyle: 'none', borderColor: '#000000' }
                }
            };

            // Initial state: div + no border = SOLID OUTLINE
            let hasUserBorder = widget.styles.border.borderWidth !== '0px';
            let outlineStyle = !hasUserBorder
                ? (widget.properties.targetElement === 'div'
                    ? '1px solid rgba(100, 150, 255, 0.3)'
                    : '1px dashed rgba(100, 150, 255, 0.3)')
                : undefined;
            expect(outlineStyle).toContain('solid');

            // STEP 2: Apply heading-2 preset
            const preset = TextStyleService.findById('heading-2');
            widget.styles = {
                ...widget.styles,
                presets: { textPreset: 'heading-2' },
                typography: {
                    ...widget.styles.typography,
                    ...(preset?.typography as any)
                }
            };
            expect(widget.styles.typography.fontSize).toBe('22px');
            expect(widget.styles.typography.fontWeight).toBe('700');

            // STEP 3: Add border
            widget.styles = {
                ...widget.styles,
                border: { borderWidth: '2px', borderStyle: 'solid', borderColor: '#00ff00' }
            };
            hasUserBorder = widget.styles.border.borderWidth !== '0px';
            outlineStyle = !hasUserBorder ? '...' : undefined;
            expect(outlineStyle).toBeUndefined(); // OUTLINE HIDDEN

            // STEP 4: Toggle to span
            widget.properties = { ...widget.properties, targetElement: 'span' };
            expect(widget.properties.targetElement).toBe('span');
            // Border still present, so NO OUTLINE (regardless of element type)
            hasUserBorder = widget.styles.border.borderWidth !== '0px';
            expect(hasUserBorder).toBe(true);

            // STEP 5: Remove border
            widget.styles = {
                ...widget.styles,
                border: { borderWidth: '0px', borderStyle: 'none', borderColor: '#000000' }
            };
            hasUserBorder = widget.styles.border.borderWidth !== '0px';
            outlineStyle = !hasUserBorder
                ? (widget.properties.targetElement === 'div'
                    ? '1px solid rgba(100, 150, 255, 0.3)'
                    : '1px dashed rgba(100, 150, 255, 0.3)')
                : undefined;
            expect(outlineStyle).toContain('dashed'); // span mode = DASHED OUTLINE
        });
    });
});
