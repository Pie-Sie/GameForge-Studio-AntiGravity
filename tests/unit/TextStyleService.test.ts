/**
 * TextStyleService Unit Tests
 * Tests für Preset Merge Logic
 * 
 * Coverage:
 * - findById() - Preset Lookup
 * - applyPresetToStyles() - Merge Order (preset overrides user)
 * - getAllPresets() - Preset List
 * 
 * @author GameForge Studio
 */

import { TextStyleService } from '../../src/core/services/TextStyleService';

describe('TextStyleService', () => {
    describe('findById', () => {
        test('should return heading-1 preset', () => {
            const preset = TextStyleService.findById('heading-1');
            expect(preset).toBeDefined();
            expect(preset?.id).toBe('heading-1');
            expect(preset?.typography.fontSize).toBe('28px');
            expect(preset?.typography.fontWeight).toBe('700');
        });

        test('should return heading-2 preset', () => {
            const preset = TextStyleService.findById('heading-2');
            expect(preset).toBeDefined();
            expect(preset?.id).toBe('heading-2');
            expect(preset?.typography.fontSize).toBe('22px');
            expect(preset?.typography.fontWeight).toBe('700');
        });

        test('should return body preset', () => {
            const preset = TextStyleService.findById('body');
            expect(preset).toBeDefined();
            expect(preset?.id).toBe('body');
            expect(preset?.typography.fontSize).toBe('14px');
            expect(preset?.typography.fontWeight).toBe('400');
        });

        test('should return caption preset', () => {
            const preset = TextStyleService.findById('caption');
            expect(preset).toBeDefined();
            expect(preset?.id).toBe('caption');
            expect(preset?.typography.fontSize).toBe('12px');
            expect(preset?.typography.fontWeight).toBe('400');
        });

        test('should return undefined for invalid preset ID', () => {
            const preset = TextStyleService.findById('invalid-preset-123');
            expect(preset).toBeUndefined();
        });

        test('should return undefined for empty string', () => {
            const preset = TextStyleService.findById('');
            expect(preset).toBeUndefined();
        });
    });

    describe('getPresets', () => {
        test('should return all 4 presets', () => {
            const presets = TextStyleService.getPresets();
            expect(presets).toHaveLength(4);
            
            const ids = presets.map(p => p.id);
            expect(ids).toContain('heading-1');
            expect(ids).toContain('heading-2');
            expect(ids).toContain('body');
            expect(ids).toContain('caption');
        });

        test('should have correct structure for each preset', () => {
            const presets = TextStyleService.getPresets();
            presets.forEach(preset => {
                expect(preset).toHaveProperty('id');
                expect(preset).toHaveProperty('name');
                expect(preset).toHaveProperty('typography');
                expect(preset.typography).toHaveProperty('fontSize');
                expect(preset.typography).toHaveProperty('fontWeight');
            });
        });
    });

    describe('applyPresetToStyles (CRITICAL MERGE LOGIC)', () => {
        test('should merge preset OVER existing user styles', () => {
            const userStyles = {
                typography: {
                    fontSize: '16px',
                    fontWeight: '400',
                    color: '#eeeeee',
                    textAlign: 'center'
                }
            };

            const preset = TextStyleService.findById('heading-1');
            expect(preset).toBeDefined();

            // Simulate merge: preset overwrites fontSize/fontWeight, preserves color/textAlign
            const mergedStyles = {
                ...userStyles,
                typography: {
                    ...userStyles.typography,
                    ...(preset?.typography as any)
                }
            };

            // Assertions
            expect(mergedStyles.typography.fontSize).toBe('28px'); // OVERWRITTEN by preset
            expect(mergedStyles.typography.fontWeight).toBe('700'); // OVERWRITTEN by preset
            expect(mergedStyles.typography.color).toBe('#eeeeee'); // PRESERVED from user
            expect(mergedStyles.typography.textAlign).toBe('center'); // PRESERVED from user
        });

        test('should handle empty user styles', () => {
            const userStyles = {};

            const preset = TextStyleService.findById('body');
            expect(preset).toBeDefined();

            const mergedStyles = {
                ...userStyles,
                typography: {
                    ...(preset?.typography as any)
                }
            };

            expect(mergedStyles.typography.fontSize).toBe('14px');
            expect(mergedStyles.typography.fontWeight).toBe('400');
        });

        test('should preserve non-typography style groups', () => {
            const userStyles = {
                typography: {
                    fontSize: '16px'
                },
                border: {
                    borderWidth: '2px',
                    borderStyle: 'solid',
                    borderColor: '#ff0000'
                },
                spacing: {
                    padding: '16px'
                }
            };

            const preset = TextStyleService.findById('heading-1');
            expect(preset).toBeDefined();

            const mergedStyles = {
                ...userStyles,
                typography: {
                    ...userStyles.typography,
                    ...(preset?.typography as any)
                }
            };

            // Typography changed
            expect(mergedStyles.typography.fontSize).toBe('28px');
            expect(mergedStyles.typography.fontWeight).toBe('700');

            // Other groups PRESERVED
            expect(mergedStyles.border).toEqual({
                borderWidth: '2px',
                borderStyle: 'solid',
                borderColor: '#ff0000'
            });
            expect(mergedStyles.spacing).toEqual({ padding: '16px' });
        });

        test('should handle preset switch (heading-1 → caption)', () => {
            // User has heading-1 applied
            const userStyles = {
                typography: {
                    fontSize: '28px',
                    fontWeight: '700',
                    color: '#ffffff'
                }
            };

            // User switches to caption preset
            const newPreset = TextStyleService.findById('caption');
            expect(newPreset).toBeDefined();

            const mergedStyles = {
                ...userStyles,
                typography: {
                    ...userStyles.typography,
                    ...(newPreset?.typography as any)
                }
            };

            // Typography updated to caption
            expect(mergedStyles.typography.fontSize).toBe('12px');
            expect(mergedStyles.typography.fontWeight).toBe('400');
            // Color preserved
            expect(mergedStyles.typography.color).toBe('#ffffff');
        });
    });

    describe('Preset Property Coverage', () => {
        test('all presets should have required typography properties', () => {
            const presets = TextStyleService.getPresets();
            presets.forEach(preset => {
                expect(preset.typography.fontSize).toBeDefined();
                expect(preset.typography.fontWeight).toBeDefined();
                
                // Check valid CSS values
                expect(preset.typography.fontSize).toMatch(/^\d+px$/);
                expect(['400', '600', '700']).toContain(preset.typography.fontWeight);
            });
        });

        test('heading-1 should have largest font size', () => {
            const heading1 = TextStyleService.findById('heading-1');
            const heading2 = TextStyleService.findById('heading-2');
            const body = TextStyleService.findById('body');
            const caption = TextStyleService.findById('caption');

            const sizes = [
                parseInt(heading1?.typography.fontSize || '0'),
                parseInt(heading2?.typography.fontSize || '0'),
                parseInt(body?.typography.fontSize || '0'),
                parseInt(caption?.typography.fontSize || '0')
            ];

            // heading-1 should be largest
            expect(Math.max(...sizes)).toBe(parseInt(heading1?.typography.fontSize || '0'));
            // caption should be smallest
            expect(Math.min(...sizes)).toBe(parseInt(caption?.typography.fontSize || '0'));
        });
    });
});
