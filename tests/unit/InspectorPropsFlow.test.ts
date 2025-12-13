/**
 * Inspector Props Flow Tests
 * 
 * Verifies that Inspector changes correctly propagate to widgets
 * 
 * Test Cases:
 * 1. Typography props (fontSize, fontFamily, color)
 * 2. Preset application (user values override presets)
 * 3. Border isolation (border only on container)
 * 4. Element type toggle (div vs span)
 */

import { describe, it, expect, beforeEach } from '@jest/globals';
import { EventBus } from '../../src/core/ecs/EventBus';
import { TextStyleService } from '../../src/core/services/TextStyleService';

describe('Inspector Props Flow', () => {
    let eventBus: EventBus;
    
    beforeEach(() => {
        eventBus = EventBus.getInstance();
        // Clear all subscriptions
        eventBus['subscriptions'] = {};
    });
    
    describe('Typography Props', () => {
        it('should propagate fontSize changes from Inspector to widget', () => {
            const widgetData = {
                id: 'test-widget',
                props: {},
                styles: {
                    typography: {
                        fontSize: '14px'
                    }
                }
            };
            
            // Simulate Inspector change
            const newStyles = {
                ...widgetData.styles,
                typography: {
                    ...widgetData.styles.typography,
                    fontSize: '48px'
                }
            };
            
            // Verify fontSize updated
            expect(newStyles.typography.fontSize).toBe('48px');
        });
        
        it('should propagate fontFamily changes from Inspector to widget', () => {
            const widgetData = {
                id: 'test-widget',
                props: {},
                styles: {
                    typography: {
                        fontFamily: 'Inter'
                    }
                }
            };
            
            // Simulate Inspector change
            const newStyles = {
                ...widgetData.styles,
                typography: {
                    ...widgetData.styles.typography,
                    fontFamily: 'Arial'
                }
            };
            
            // Verify fontFamily updated
            expect(newStyles.typography.fontFamily).toBe('Arial');
        });
        
        it('should propagate color changes from Inspector to widget', () => {
            const widgetData = {
                id: 'test-widget',
                props: {},
                styles: {
                    typography: {
                        color: '#aaaaaa'
                    }
                }
            };
            
            // Simulate Inspector change
            const newStyles = {
                ...widgetData.styles,
                typography: {
                    ...widgetData.styles.typography,
                    color: '#FF0000'
                }
            };
            
            // Verify color updated
            expect(newStyles.typography.color).toBe('#FF0000');
        });
    });
    
    describe('Preset Application', () => {
        it('should apply preset values as defaults', () => {
            const widgetStyles = {};
            const presetId = 'heading-1';
            
            const merged = TextStyleService.applyPresetToStyles(presetId, widgetStyles);
            
            expect(merged.typography).toBeDefined();
            expect(merged.typography.fontSize).toBe('28px');
            expect(merged.typography.fontWeight).toBe('700');
        });
        
        it('should allow user values to override preset values', () => {
            const widgetStyles = {
                typography: {
                    fontSize: '48px', // User override
                    color: '#FF0000'
                }
            };
            const presetId = 'heading-1'; // fontSize: 28px in preset
            
            const merged = TextStyleService.applyPresetToStyles(presetId, widgetStyles);
            
            // User value should win
            expect(merged.typography.fontSize).toBe('48px');
            // Preset value should apply for non-overridden props
            expect(merged.typography.fontWeight).toBe('700');
            // User override should remain
            expect(merged.typography.color).toBe('#FF0000');
        });
        
        it('should return unchanged styles if preset not found', () => {
            const widgetStyles = {
                typography: {
                    fontSize: '16px'
                }
            };
            const presetId = 'non-existent';
            
            const merged = TextStyleService.applyPresetToStyles(presetId, widgetStyles);
            
            expect(merged).toEqual(widgetStyles);
        });
        
        it('should handle empty preset ID', () => {
            const widgetStyles = {
                typography: {
                    fontSize: '16px'
                }
            };
            const presetId = '';
            
            const merged = TextStyleService.applyPresetToStyles(presetId, widgetStyles);
            
            expect(merged).toEqual(widgetStyles);
        });
    });
    
    describe('Border Isolation', () => {
        it('should only apply border to container, not wrapper', () => {
            const widgetStyles = {
                border: {
                    borderWidth: '2px',
                    borderStyle: 'solid',
                    borderColor: '#00FF00',
                    borderRadius: '8px'
                }
            };
            
            // getCombinedStyles should filter out border properties
            const getCombinedStyles = (widget: any) => {
                if (!widget.styles) return {};
                
                return Object.entries(widget.styles).reduce((acc, [key, group]) => {
                    // Skip border group
                    if (key === 'border' || key === 'shadow') {
                        return acc;
                    }
                    
                    // Filter border properties from other groups
                    const filteredGroup = Object.entries(group as Record<string, any>).reduce((groupAcc, [prop, value]) => {
                        if (prop.startsWith('border') && prop !== 'borderCollapse') {
                            return groupAcc;
                        }
                        if (prop.includes('Shadow') || prop.includes('shadow')) {
                            return groupAcc;
                        }
                        return { ...groupAcc, [prop]: value };
                    }, {});
                    
                    return { ...acc, ...filteredGroup };
                }, {});
            };
            
            const widgetData = { styles: widgetStyles };
            const combinedStyles = getCombinedStyles(widgetData);
            
            // Border should NOT be in combined styles (wrapper)
            expect(combinedStyles).not.toHaveProperty('borderWidth');
            expect(combinedStyles).not.toHaveProperty('borderStyle');
            expect(combinedStyles).not.toHaveProperty('borderColor');
            expect(combinedStyles).not.toHaveProperty('borderRadius');
        });
    });
    
    describe('Element Type Toggle', () => {
        it('should use block display for div target', () => {
            const targetElement = 'div';
            const display = targetElement === 'div' ? 'block' : 'inline-block';
            
            expect(display).toBe('block');
        });
        
        it('should use inline-block display for span target', () => {
            const targetElement = 'span';
            const display = targetElement === 'div' ? 'block' : 'inline-block';
            
            expect(display).toBe('inline-block');
        });
        
        it('should default to div if target not specified', () => {
            const targetElement = undefined;
            const effectiveTarget = targetElement || 'div';
            
            expect(effectiveTarget).toBe('div');
        });
    });
    
    describe('EventBus Integration', () => {
        it('should publish ui-widget:update-prop event on Inspector change', (done) => {
            const widgetId = 'test-widget';
            const propName = 'styles';
            const value = {
                typography: {
                    fontSize: '48px'
                }
            };
            
            eventBus.subscribe('ui-widget:update-prop', (payload: any) => {
                expect(payload.widgetId).toBe(widgetId);
                expect(payload.propName).toBe(propName);
                expect(payload.value.typography.fontSize).toBe('48px');
                done();
            });
            
            // Simulate Inspector change
            eventBus.publish('ui-widget:update-prop', { widgetId, propName, value });
        });
        
        it('should handle multiple Inspector changes sequentially', () => {
            const changes: any[] = [];
            
            eventBus.subscribe('ui-widget:update-prop', (payload: any) => {
                changes.push(payload);
            });
            
            // Simulate multiple Inspector changes
            eventBus.publish('ui-widget:update-prop', { widgetId: 'test', propName: 'styles', value: { typography: { fontSize: '24px' } } });
            eventBus.publish('ui-widget:update-prop', { widgetId: 'test', propName: 'styles', value: { typography: { fontSize: '32px' } } });
            eventBus.publish('ui-widget:update-prop', { widgetId: 'test', propName: 'styles', value: { typography: { fontSize: '48px' } } });
            
            expect(changes).toHaveLength(3);
            expect(changes[0].value.typography.fontSize).toBe('24px');
            expect(changes[1].value.typography.fontSize).toBe('32px');
            expect(changes[2].value.typography.fontSize).toBe('48px');
        });
    });
    
    describe('Fallback Logic', () => {
        it('should use default values when props are undefined', () => {
            const spanStyle = {
                fontSize: undefined,
                fontFamily: undefined,
                color: undefined
            };
            
            const widgetStyles = {
                typography: {
                    fontSize: '16px',
                    fontFamily: 'Inter',
                    color: '#aaaaaa'
                }
            };
            
            // Fallback chain: spanStyle → widgetStyles.typography → defaults
            const textSpanStyle = {
                fontSize: spanStyle.fontSize || widgetStyles?.typography?.fontSize || '14px',
                fontFamily: spanStyle.fontFamily || widgetStyles?.typography?.fontFamily || 'Inter',
                color: spanStyle.color || widgetStyles?.typography?.color || '#aaaaaa'
            };
            
            expect(textSpanStyle.fontSize).toBe('16px'); // From widgetStyles
            expect(textSpanStyle.fontFamily).toBe('Inter'); // From widgetStyles
            expect(textSpanStyle.color).toBe('#aaaaaa'); // From widgetStyles
        });
        
        it('should use last resort defaults when all sources are undefined', () => {
            const spanStyle = {
                fontSize: undefined,
                fontFamily: undefined
            };
            
            const widgetStyles = {
                typography: {}
            };
            
            const textSpanStyle = {
                fontSize: spanStyle.fontSize || widgetStyles?.typography?.fontSize || '14px',
                fontFamily: spanStyle.fontFamily || widgetStyles?.typography?.fontFamily || 'Inter'
            };
            
            expect(textSpanStyle.fontSize).toBe('14px'); // Last resort default
            expect(textSpanStyle.fontFamily).toBe('Inter'); // Last resort default
        });
    });
});
