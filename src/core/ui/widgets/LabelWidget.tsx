import React, { useState, useRef, useEffect } from 'react';
import { EventBus } from '../../ecs/EventBus';
import { WidgetManifest } from '../../types/SelfManifest';
import { WidgetRegistry } from '../../services/WidgetRegistry';
import { FontPropertyService } from '../../services/FontPropertyService';
import { TextStyleService } from '../../services/TextStyleService';
import { TextMarkupParser } from '../../services/TextMarkupParser';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('label-widget', () => {
    console.log('[LabelWidget] 🎯 MODULE-LEVEL TRIGGERED');
});

interface LabelWidgetProps {
    text?: string;
    targetElement?: 'div' | 'span';
    styles?: {
        typography?: React.CSSProperties;
        alignment?: {
            textAlign?: React.CSSProperties['textAlign'];
            verticalAlign?: 'top' | 'center' | 'bottom';
        };
        spacing?: React.CSSProperties;
        sizing?: React.CSSProperties;
        border?: React.CSSProperties;
        shadow?: {
            boxShadowPreset?: string;
            boxShadowEnabled?: boolean;
            boxShadowColor?: string;
            boxShadowX?: string;
            boxShadowY?: string;
            boxShadowBlur?: string;
            boxShadowSpread?: string;
        };
        textStyling?: {
            textDecoration?: string;
            textDecorationColor?: string;
            textDecorationStyle?: string;
            textDecorationThickness?: string;
            textShadowPreset?: string;
            textShadowColor?: string; // NEW: Custom shadow color
            textShadowCustom?: string;
            backgroundColor?: string;
            verticalAlign?: 'baseline' | 'sub' | 'super' | 'top' | 'text-top' | 'middle' | 'bottom' | 'text-bottom'; // NEW: Sub/Superscript
        };
        textTransform?: React.CSSProperties;
        textGradient?: {
            enabled?: boolean;
            type?: 'linear' | 'radial';
            angle?: number;
            stop1Color?: string;
            stop1Position?: number;
            stop2Color?: string;
            stop2Position?: number;
            stop3Color?: string;
            stop3Position?: number;
            stop4Color?: string;
            stop4Position?: number;
            stop5Color?: string;
            stop5Position?: number;
        };
        backgroundGradient?: {
            enabled?: boolean;
            type?: 'linear' | 'radial';
            angle?: number;
            stop1Color?: string;
            stop1Position?: number;
            stop2Color?: string;
            stop2Position?: number;
            stop3Color?: string;
            stop3Position?: number;
            stop4Color?: string;
            stop4Position?: number;
            stop5Color?: string;
            stop5Position?: number;
        };
    };
    widgetId?: string;
}

/**
 * LabelWidget - Pure text display widget WITHOUT node connection
 * 
 * PURPOSE: Static text labels for UI (e.g., "Stärke:", "Leben:", "Verteidigung:")
 * DESIGN: 100% designable in Windows Editor
 * USE CASE: Template Admin creates labels (left) next to StatDisplay widgets (right)
 */
const LabelWidget: React.FC<LabelWidgetProps> = ({ 
    text = 'Label',
    targetElement = 'div',
    styles, 
    widgetId 
}) => {
    // Apply selected text preset (if any) to styles
    const widgetStyles = TextStyleService.applyPresetToStyles((styles as any)?.presets?.textPreset || '', styles as any || {});
    
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(text);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setEditValue(text);
    }, [text]);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    // PHASE 0.10.2: Dataflow Debug Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        DataflowServiceRegistry.registerTriggerCallback('label-widget', () => {
            console.log('[LabelWidget] 🎯 TRIGGERED - State:', {
                widgetId,
                text,
                isEditing,
                editValue,
                hasStyles: !!styles
            });
        });
    }, []);

    const handleDoubleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (widgetId) {
            setIsEditing(true);
        }
    };

    const handleBlur = () => {
        setIsEditing(false);
        if (widgetId && editValue !== text) {
            EventBus.getInstance().publish('ui-widget:update-prop', {
                widgetId,
                propName: 'props',
                value: { text: editValue }
            });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleBlur();
        } else if (e.key === 'Escape') {
            setEditValue(text);
            setIsEditing(false);
        }
    };

    // CONTAINER STYLE: Transparent positioning wrapper (NO VISUAL STYLES!)
    // CRITICAL: Container MUST NOT have ANY visual styles (border, width, shadow, background)
    const labelStyle: React.CSSProperties = {
        display: 'inline-flex',
        position: 'relative',
        // Text Selection
        userSelect: 'text',
        WebkitUserSelect: 'text',
        // Height REQUIRED for verticalAlign to work with alignItems
        height: widgetStyles?.dimensions?.height || 'auto',
        minHeight: widgetStyles?.dimensions?.minHeight || 'auto',
        width: widgetStyles?.dimensions?.width || 'auto',
        // Alignment
        justifyContent: widgetStyles?.alignment?.textAlign === 'center' 
            ? 'center' 
            : widgetStyles?.alignment?.textAlign === 'right' 
            ? 'flex-end' 
            : 'flex-start',
        alignItems: widgetStyles?.alignment?.verticalAlign === 'top' 
            ? 'flex-start' 
            : widgetStyles?.alignment?.verticalAlign === 'bottom' 
            ? 'flex-end' 
            : 'center',
    };

    // Text Shadow wird NACH spanStyle Definition auf span angewendet (ISOLATION)
    let tempTextShadow: string | undefined = undefined;
    if (widgetStyles?.textStyling) {
        const presetId = widgetStyles.textStyling.textShadowPreset;
        const customColor = widgetStyles.textStyling.textShadowColor || 'rgba(0,0,0,0.8)';
        
        if (presetId && presetId !== 'none') {
            if (presetId === 'custom' && widgetStyles.textStyling.textShadowCustom) {
                // Vollständig custom
                tempTextShadow = widgetStyles.textStyling.textShadowCustom;
            } else if (presetId !== 'custom') {
                // Preset verwenden, aber Color ersetzen
                const presetValue = FontPropertyService.getTextShadowValue(presetId);
                // Ersetze rgba(...) im Preset mit customColor
                tempTextShadow = presetValue.replace(/rgba?\([^)]+\)/g, customColor);
            }
        }
    }

    // Text Gradient (via background-clip) - FLACHE STRUKTUR
    let textGradientStyle: React.CSSProperties = {};
    if (widgetStyles?.textGradient?.enabled) {
        const stops: string[] = [];
        
        // Stop 1 (required)
        if (widgetStyles.textGradient.stop1Color) {
            stops.push(`${widgetStyles.textGradient.stop1Color} ${widgetStyles.textGradient.stop1Position ?? 0}%`);
        }
        // Stop 2 (required)
        if (widgetStyles.textGradient.stop2Color) {
            stops.push(`${widgetStyles.textGradient.stop2Color} ${widgetStyles.textGradient.stop2Position ?? 100}%`);
        }
        // Stop 3-5 (optional - nur wenn enabled)
        if (widgetStyles.textGradient.stop3Enabled && widgetStyles.textGradient.stop3Color) {
            stops.push(`${widgetStyles.textGradient.stop3Color} ${widgetStyles.textGradient.stop3Position ?? 50}%`);
        }
        if (widgetStyles.textGradient.stop4Enabled && widgetStyles.textGradient.stop4Color) {
            stops.push(`${widgetStyles.textGradient.stop4Color} ${widgetStyles.textGradient.stop4Position ?? 75}%`);
        }
        if (widgetStyles.textGradient.stop5Enabled && widgetStyles.textGradient.stop5Color) {
            stops.push(`${widgetStyles.textGradient.stop5Color} ${widgetStyles.textGradient.stop5Position ?? 90}%`);
        }
        
        if (stops.length >= 2) {
            const gradient = widgetStyles.textGradient.type === 'radial'
                ? `radial-gradient(circle, ${stops.join(', ')})`
                : `linear-gradient(${widgetStyles.textGradient.angle ?? 45}deg, ${stops.join(', ')})`;
            
            textGradientStyle = {
                background: gradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                color: 'transparent', // Fallback für Browser ohne background-clip
                // Force GPU rendering (verhindert Rechteck-Bug)
                transform: 'translateZ(0)',
                willChange: 'background'
            };
        }
    }

    // Background Gradient (für Highlight-Fläche) - FLACHE STRUKTUR
    if (widgetStyles?.backgroundGradient?.enabled) {
        const stops: string[] = [];
        
        // Stop 1 (required)
        if (widgetStyles.backgroundGradient.stop1Color) {
            stops.push(`${widgetStyles.backgroundGradient.stop1Color} ${widgetStyles.backgroundGradient.stop1Position ?? 0}%`);
        }
        // Stop 2 (required)
        if (widgetStyles.backgroundGradient.stop2Color) {
            stops.push(`${widgetStyles.backgroundGradient.stop2Color} ${widgetStyles.backgroundGradient.stop2Position ?? 100}%`);
        }
        // Stop 3-5 (optional - nur wenn enabled)
        if (widgetStyles.backgroundGradient.stop3Enabled && widgetStyles.backgroundGradient.stop3Color) {
            stops.push(`${widgetStyles.backgroundGradient.stop3Color} ${widgetStyles.backgroundGradient.stop3Position ?? 50}%`);
        }
        if (widgetStyles.backgroundGradient.stop4Enabled && widgetStyles.backgroundGradient.stop4Color) {
            stops.push(`${widgetStyles.backgroundGradient.stop4Color} ${widgetStyles.backgroundGradient.stop4Position ?? 75}%`);
        }
        if (widgetStyles.backgroundGradient.stop5Enabled && widgetStyles.backgroundGradient.stop5Color) {
            stops.push(`${widgetStyles.backgroundGradient.stop5Color} ${widgetStyles.backgroundGradient.stop5Position ?? 90}%`);
        }
        
        if (stops.length >= 2) {
            const gradient = widgetStyles.backgroundGradient.type === 'radial'
                ? `radial-gradient(circle, ${stops.join(', ')})`
                : `linear-gradient(${widgetStyles.backgroundGradient.angle ?? 45}deg, ${stops.join(', ')})`;
            
            labelStyle.background = gradient;
        }
    }

    const spanStyle: React.CSSProperties = {
        display: 'inline-block', // WICHTIG für Gradient!
        ...textGradientStyle,
        // Re-apply color wenn kein Gradient (verhindert Überblendung)
        ...(widgetStyles?.textGradient?.enabled ? {} : {
            color: widgetStyles?.typography?.color || labelStyle.color
        }),
        // SIZING: Width/Height Control NUR auf span (width-controlled element!)
        width: widgetStyles?.sizing?.width === 'auto' ? 'fit-content' : widgetStyles?.sizing?.width,
        height: widgetStyles?.sizing?.height,
        minWidth: widgetStyles?.sizing?.minWidth,
        minHeight: widgetStyles?.sizing?.minHeight,
        maxWidth: widgetStyles?.sizing?.maxWidth || '100%',
        maxHeight: widgetStyles?.sizing?.maxHeight,
        // SPACING: Padding/Margin auf span
        padding: widgetStyles?.spacing?.padding,
        margin: widgetStyles?.spacing?.margin,
        paddingTop: widgetStyles?.spacing?.paddingTop,
        paddingRight: widgetStyles?.spacing?.paddingRight,
        paddingBottom: widgetStyles?.spacing?.paddingBottom,
        paddingLeft: widgetStyles?.spacing?.paddingLeft,
        marginTop: widgetStyles?.spacing?.marginTop,
        marginRight: widgetStyles?.spacing?.marginRight,
        marginBottom: widgetStyles?.spacing?.marginBottom,
        marginLeft: widgetStyles?.spacing?.marginLeft,
        // BORDER: User-defined border auf width-controlled span!
        borderWidth: widgetStyles?.border?.borderWidth || '0px',
        borderStyle: widgetStyles?.border?.borderStyle || 'solid',
        borderColor: widgetStyles?.border?.borderColor || '#555555',
        borderRadius: widgetStyles?.border?.borderRadius || '0px',
        // BACKGROUND HIGHLIGHT: backgroundColor NUR auf span (nicht Container)
        backgroundColor: widgetStyles?.textStyling?.backgroundColor || 'transparent',
        // TYPOGRAPHY: Font-Styles auf span (mit sicheren Fallbacks)
        fontFamily: widgetStyles?.typography?.fontFamily || (styles as any)?.typography?.fontFamily,
        fontSize: widgetStyles?.typography?.fontSize || (styles as any)?.typography?.fontSize,
        fontWeight: widgetStyles?.typography?.fontWeight || (styles as any)?.typography?.fontWeight,
        fontStyle: widgetStyles?.typography?.fontStyle || (styles as any)?.typography?.fontStyle,
        lineHeight: widgetStyles?.typography?.lineHeight || (styles as any)?.typography?.lineHeight,
        letterSpacing: widgetStyles?.typography?.letterSpacing || (styles as any)?.typography?.letterSpacing,
        wordSpacing: widgetStyles?.typography?.wordSpacing || (styles as any)?.typography?.wordSpacing,
        textDecoration: widgetStyles?.textStyling?.textDecoration,
        textDecorationColor: widgetStyles?.textStyling?.textDecorationColor,
        textDecorationStyle: widgetStyles?.textStyling?.textDecorationStyle,
        textDecorationThickness: widgetStyles?.textStyling?.textDecorationThickness,
        textTransform: widgetStyles?.textTransform?.textTransform,
        verticalAlign: widgetStyles?.textStyling?.verticalAlign,
    };

    // BOX SHADOW ISOLATION: Box Shadow NUR auf span (nicht Container)
    if (widgetStyles?.shadow?.boxShadowEnabled) {
        const presetId = widgetStyles.shadow.boxShadowPreset;
        if (presetId && presetId !== 'custom' && presetId !== 'none') {
            spanStyle.boxShadow = FontPropertyService.getBoxShadowValue(presetId);
        } else if (presetId === 'custom') {
            // Custom Shadow - boxShadowColor OHNE Fallback (User-Wert verwenden!)
            const x = widgetStyles.shadow.boxShadowX || '0px';
            const y = widgetStyles.shadow.boxShadowY || '0px';
            const blur = widgetStyles.shadow.boxShadowBlur || '4px';
            const spread = widgetStyles.shadow.boxShadowSpread || '0px';
            const color = widgetStyles.shadow.boxShadowColor; // KEIN Fallback!
            if (color) {
                spanStyle.boxShadow = `${x} ${y} ${blur} ${spread} ${color}`;
            }
        }
    }

    // TEXT SHADOW ISOLATION: Text Shadow NUR auf span (nicht Container)
    // Wenn Gradient aktiv: drop-shadow (text-shadow funktioniert nicht mit transparent text)
    if (tempTextShadow) {
        if (widgetStyles?.textGradient?.enabled) {
            // Gradient aktiv → drop-shadow verwenden
            spanStyle.filter = `drop-shadow(${tempTextShadow})`;
        } else {
            // Kein Gradient → text-shadow verwenden
            spanStyle.textShadow = tempTextShadow;
        }
    }
    
    const inputStyle: React.CSSProperties = {
        ...spanStyle, // Input verwendet spanStyle (mit Border!)
        background: 'transparent',
        border: widgetStyles?.border?.borderWidth ? `${widgetStyles.border.borderWidth} ${widgetStyles.border.borderStyle || 'solid'} ${widgetStyles.border.borderColor || '#555555'}` : '1px dashed #555',
        outline: 'none',
        padding: '2px 4px',
    };

    // Dynamisches Element (div = block, span = inline-block)
    // WICHTIG: Inneres span IMMER für Text (Typography funktioniert nur auf inline-Elemente!)
    const ContentElement = targetElement === 'div' ? 'div' : 'span';
    
    // Container Style (NUR visuelle Styles: Border, Shadow, BG, Sizing, Spacing)
    // KEINE Typography hier - das übernimmt textSpanStyle!
    const containerStyle: React.CSSProperties = {
        display: targetElement === 'div' ? 'block' : 'inline-block',
        // SIZING: Width/Height Control
        width: spanStyle.width,
        height: spanStyle.height,
        minWidth: spanStyle.minWidth,
        minHeight: spanStyle.minHeight,
        maxWidth: spanStyle.maxWidth,
        maxHeight: spanStyle.maxHeight,
        // SPACING: Padding/Margin
        padding: spanStyle.padding,
        margin: spanStyle.margin,
        paddingTop: spanStyle.paddingTop,
        paddingRight: spanStyle.paddingRight,
        paddingBottom: spanStyle.paddingBottom,
        paddingLeft: spanStyle.paddingLeft,
        marginTop: spanStyle.marginTop,
        marginRight: spanStyle.marginRight,
        marginBottom: spanStyle.marginBottom,
        marginLeft: spanStyle.marginLeft,
        // BORDER: User-defined border NUR auf Container!
        borderWidth: spanStyle.borderWidth,
        borderStyle: spanStyle.borderStyle,
        borderColor: spanStyle.borderColor,
        borderRadius: spanStyle.borderRadius,
        // EDITOR VISUAL INDICATOR: Show element type difference
        // div = solid outline, span = dashed outline (subtle, only when no user border)
        outline: (!spanStyle.borderWidth || spanStyle.borderWidth === '0px') 
            ? (targetElement === 'div' ? '1px solid rgba(100, 150, 255, 0.3)' : '1px dashed rgba(100, 150, 255, 0.3)')
            : undefined,
        outlineOffset: '2px',
        // BACKGROUND: backgroundColor NUR auf Container
        backgroundColor: spanStyle.backgroundColor,
        // BOX SHADOW: NUR auf Container
        boxShadow: spanStyle.boxShadow
    };
    
    // Inner Span Style (NUR Typography + Text-Effekte)
    // KEINE Border/Shadow/BG hier - das übernimmt containerStyle!
    const textSpanStyle: React.CSSProperties = {
        display: 'inline', // WICHTIG: inline für korrekte Typography
        // TYPOGRAPHY: Font-Styles MUSS auf span sein - DIREKT aus spanStyle
        // CRITICAL FIX: Wenn spanStyle Properties undefined sind, verwende DEFAULT Werte
        fontFamily: spanStyle.fontFamily || widgetStyles?.typography?.fontFamily || 'Inter',
        fontSize: spanStyle.fontSize || widgetStyles?.typography?.fontSize || '14px',
        fontWeight: spanStyle.fontWeight || widgetStyles?.typography?.fontWeight || 'normal',
        fontStyle: spanStyle.fontStyle || widgetStyles?.typography?.fontStyle || 'normal',
        lineHeight: spanStyle.lineHeight || widgetStyles?.typography?.lineHeight || 'normal',
        letterSpacing: spanStyle.letterSpacing || widgetStyles?.typography?.letterSpacing || 'normal',
        wordSpacing: spanStyle.wordSpacing || widgetStyles?.typography?.wordSpacing || 'normal',
        color: spanStyle.color || widgetStyles?.typography?.color || '#aaaaaa',
        textDecoration: spanStyle.textDecoration,
        textDecorationColor: spanStyle.textDecorationColor,
        textDecorationStyle: spanStyle.textDecorationStyle,
        textDecorationThickness: spanStyle.textDecorationThickness,
        textTransform: spanStyle.textTransform,
        textShadow: spanStyle.textShadow,
        verticalAlign: spanStyle.verticalAlign,
        // TEXT GRADIENT: background-clip NUR auf Text-Span!
        background: spanStyle.background,
        WebkitBackgroundClip: spanStyle.WebkitBackgroundClip,
        WebkitTextFillColor: spanStyle.WebkitTextFillColor,
        backgroundClip: spanStyle.backgroundClip,
        filter: spanStyle.filter,
        transform: spanStyle.transform,
        willChange: spanStyle.willChange
    };

    return (
        <div style={labelStyle} onDoubleClick={handleDoubleClick} data-label-widget-id={widgetId || 'no-id'} data-widget-type="label">
            {isEditing ? (
                <input
                    ref={inputRef}
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    style={inputStyle}
                />
            ) : (
                <ContentElement style={containerStyle}>
                    <span 
                        style={textSpanStyle}
                        data-text-container="true"
                    >
                        {TextMarkupParser.parse(text)}
                    </span>
                    {/* Force Typography Inheritance für verschachtelte Markup-Elemente */}
                    <style>
                        {`
                            [data-text-container="true"] *,
                            [data-text-container="true"] strong,
                            [data-text-container="true"] em,
                            [data-text-container="true"] sup,
                            [data-text-container="true"] sub,
                            [data-text-container="true"] u,
                            [data-text-container="true"] s {
                                font-family: inherit !important;
                                font-size: inherit !important;
                                font-weight: inherit !important;
                                font-style: inherit !important;
                                color: inherit !important;
                                line-height: inherit !important;
                                letter-spacing: inherit !important;
                            }
                        `}
                    </style>
                </ContentElement>
            )}
        </div>
    );
};

const defaultStyles: { [key: string]: React.CSSProperties } = {
    label: {
        color: '#aaa',
        fontSize: '14px',
        fontWeight: 'normal',
        padding: '4px',
        margin: '0px',
    }
};

// Self-Manifest Registration
const manifest: WidgetManifest = {
    id: 'label',
    name: 'Label',
    category: 'Layout',
    description: 'Static text label with Mini-Markup support (x^2^, H~2~O, **bold**, *italic*)',
    properties: [
        {
            name: 'text',
            type: 'string',
            defaultValue: 'Label',
            label: 'Text',
            description: 'Text content (supports Mini-Markup: x^2^, H~2~O, **bold**, *italic*, __underline__, ~~strike~~)',
            helpText: TextMarkupParser.HELP_TEXT
        },
        {
            name: 'targetElement',
            type: 'select',
            defaultValue: 'div',
            label: '🎯 Element Type',
            options: ['div', 'span'],
            description: 'HTML Element: div (Block) | span (Inline)',
            helpText: 'div = Block-Level (Standard) | span = Inline (Text-Flow)'
        },
        {
            name: 'enableCollisionDetection',
            type: 'boolean',
            defaultValue: false,
            label: 'Collision Detection',
            category: 'Advanced',
            description: 'Verhindert Überlappung mit anderen Widgets beim Drag & Drop'
        }
    ],
    styles: {
        dimensions: [
            { name: 'width', type: 'string', defaultValue: 'auto', label: 'Width', description: 'auto=fit-content, 100%=full width' },
            { name: 'height', type: 'string', defaultValue: 'auto', label: 'Height', description: 'auto=fit-content' },
            { name: 'minHeight', type: 'string', defaultValue: 'auto', label: 'Min Height', description: 'Minimum height for vertical alignment' }
        ],
        // Presets: quick apply text presets
        presets: [
            { name: 'textPreset', type: 'select', defaultValue: 'body', label: 'Text Preset', options: TextStyleService.getPresetIds(), description: 'Quick typography presets' }
        ],
        alignment: [
            { name: 'textAlign', type: 'select', defaultValue: 'left', label: 'Text Align', options: ['left', 'center', 'right', 'justify'], description: 'Horizontal alignment' },
            { name: 'verticalAlign', type: 'select', defaultValue: 'center', label: 'Vertical Align', options: ['top', 'center', 'bottom'], description: 'Container vertical alignment' }
        ],
        typography: [
            { 
                name: 'fontFamily', 
                type: 'select', 
                defaultValue: 'Inter', 
                label: 'Font Family', 
                options: FontPropertyService.GOOGLE_FONTS, 
                description: 'Google Fonts + System Fonts' 
            },
            { name: 'fontSize', type: 'string', defaultValue: '14px', label: 'Font Size', description: 'e.g., 14px, 1.2em' },
            { name: 'fontWeight', type: 'select', defaultValue: 'normal', label: 'Font Weight', options: ['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'], description: 'Text thickness' },
            { name: 'fontStyle', type: 'select', defaultValue: 'normal', label: 'Font Style', options: ['normal', 'italic', 'oblique'], description: 'Italic/Oblique' },
            { name: 'fontStretch', type: 'select', defaultValue: 'normal', label: 'Font Stretch', options: ['normal', 'condensed', 'expanded', 'ultra-condensed', 'extra-condensed', 'semi-condensed', 'semi-expanded', 'extra-expanded', 'ultra-expanded'], description: 'Condensed/Expanded' },
            { name: 'color', type: 'color', defaultValue: '#aaaaaa', label: 'Text Color', description: 'Text color' },
            { name: 'lineHeight', type: 'string', defaultValue: 'normal', label: 'Line Height', description: 'e.g., normal, 1.5, 20px' },
            { name: 'letterSpacing', type: 'string', defaultValue: 'normal', label: 'Letter Spacing', description: 'e.g., normal, 1px' },
            { name: 'wordSpacing', type: 'string', defaultValue: 'normal', label: 'Word Spacing', description: 'e.g., normal, 4px' }
        ],
        textStyling: [
            { name: 'textDecoration', type: 'select', defaultValue: 'none', label: 'Text Decoration', options: ['none', 'underline', 'overline', 'line-through'], description: 'Underline/Overline/Strikethrough' },
            { name: 'textDecorationLine', type: 'string', defaultValue: 'none', label: 'Decoration Line (Multi)', description: 'Combine decorations: "underline overline", "underline line-through"' },
            { name: 'textDecorationColor', type: 'color', defaultValue: '#aaaaaa', label: 'Decoration Color', description: 'Line color' },
            { name: 'textDecorationStyle', type: 'select', defaultValue: 'solid', label: 'Decoration Style', options: ['solid', 'double', 'dotted', 'dashed', 'wavy'], description: 'Line style' },
            { name: 'textDecorationThickness', type: 'string', defaultValue: 'auto', label: 'Decoration Thickness', description: 'e.g., auto, 2px' },
            {
                name: 'textShadowPreset',
                type: 'select',
                defaultValue: 'none',
                label: 'Text Shadow Preset',
                options: ['none', 'custom', ...FontPropertyService.TEXT_SHADOW_PRESETS.filter(p => p.id !== 'none').map(p => p.id)],
                description: 'Quick shadow styles (None/Custom/Soft/Hard/Glow/Emboss/Neon)'
            },
            { name: 'textShadowColor', type: 'color', defaultValue: 'rgba(0,0,0,0.8)', label: 'Text Shadow Color', description: 'Shadow color (works with presets + custom)' },
            { name: 'textShadowCustom', type: 'string', defaultValue: 'none', label: 'Text Shadow Custom', description: 'Custom shadow (e.g., 1px 1px 2px #000)' },
            { name: 'verticalAlign', type: 'select', defaultValue: 'baseline', label: 'Vertical Position', options: ['baseline', 'sub', 'super', 'top', 'text-top', 'middle', 'bottom', 'text-bottom'], description: 'Sub/Superscript (Alternative: Use Mini-Markup x^2^ or H~2~O)' },
            { name: 'backgroundColor', type: 'color', defaultValue: 'transparent', label: 'Background Highlight', description: 'Text background color' }
        ],
        textTransform: [
            { name: 'textTransform', type: 'select', defaultValue: 'none', label: 'Text Transform', options: ['none', 'uppercase', 'lowercase', 'capitalize'], description: 'UPPERCASE/lowercase/Capitalize' },
            { name: 'textIndent', type: 'string', defaultValue: '0px', label: 'Text Indent', description: 'First line indent' }
        ],
        textGradient: [
            { name: 'enabled', type: 'boolean', defaultValue: false, label: 'Enable Text Gradient', description: 'Apply gradient to text (via background-clip)' },
            { name: 'type', type: 'select', defaultValue: 'linear', label: 'Gradient Type', options: ['linear', 'radial'], description: 'Linear or radial gradient' },
            { name: 'angle', type: 'number', defaultValue: 45, label: 'Gradient Angle (deg)', description: 'Angle for linear gradient (0-360)' },
            { name: 'stop1Color', type: 'color', defaultValue: '#ff6b6b', label: 'Stop 1 Color', description: 'First gradient color' },
            { name: 'stop1Position', type: 'number', defaultValue: 0, label: 'Stop 1 Position (%)', description: '0-100%' },
            { name: 'stop2Color', type: 'color', defaultValue: '#feca57', label: 'Stop 2 Color', description: 'Second gradient color' },
            { name: 'stop2Position', type: 'number', defaultValue: 100, label: 'Stop 2 Position (%)', description: '0-100%' },
            { name: 'stop3Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 3', description: 'Add third gradient stop' },
            { name: 'stop3Color', type: 'color', defaultValue: '#48dbfb', label: 'Stop 3 Color', description: 'Third gradient color' },
            { name: 'stop3Position', type: 'number', defaultValue: 50, label: 'Stop 3 Position (%)', description: '0-100%' },
            { name: 'stop4Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 4', description: 'Add fourth gradient stop' },
            { name: 'stop4Color', type: 'color', defaultValue: '#0abde3', label: 'Stop 4 Color', description: 'Fourth gradient color' },
            { name: 'stop4Position', type: 'number', defaultValue: 75, label: 'Stop 4 Position (%)', description: '0-100%' },
            { name: 'stop5Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 5', description: 'Add fifth gradient stop' },
            { name: 'stop5Color', type: 'color', defaultValue: '#00d2d3', label: 'Stop 5 Color', description: 'Fifth gradient color' },
            { name: 'stop5Position', type: 'number', defaultValue: 90, label: 'Stop 5 Position (%)', description: '0-100%' }
        ],
        backgroundGradient: [
            { name: 'enabled', type: 'boolean', defaultValue: false, label: 'Enable Background Gradient', description: 'Apply gradient to background' },
            { name: 'type', type: 'select', defaultValue: 'linear', label: 'Gradient Type', options: ['linear', 'radial'], description: 'Linear or radial gradient' },
            { name: 'angle', type: 'number', defaultValue: 45, label: 'Gradient Angle (deg)', description: 'Angle for linear gradient (0-360)' },
            { name: 'stop1Color', type: 'color', defaultValue: '#667eea', label: 'Stop 1 Color', description: 'First gradient color' },
            { name: 'stop1Position', type: 'number', defaultValue: 0, label: 'Stop 1 Position (%)', description: '0-100%' },
            { name: 'stop2Color', type: 'color', defaultValue: '#764ba2', label: 'Stop 2 Color', description: 'Second gradient color' },
            { name: 'stop2Position', type: 'number', defaultValue: 100, label: 'Stop 2 Position (%)', description: '0-100%' },
            { name: 'stop3Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 3', description: 'Add third gradient stop' },
            { name: 'stop3Color', type: 'color', defaultValue: '#5f27cd', label: 'Stop 3 Color', description: 'Third gradient color' },
            { name: 'stop3Position', type: 'number', defaultValue: 50, label: 'Stop 3 Position (%)', description: '0-100%' },
            { name: 'stop4Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 4', description: 'Add fourth gradient stop' },
            { name: 'stop4Color', type: 'color', defaultValue: '#341f97', label: 'Stop 4 Color', description: 'Fourth gradient color' },
            { name: 'stop4Position', type: 'number', defaultValue: 75, label: 'Stop 4 Position (%)', description: '0-100%' },
            { name: 'stop5Enabled', type: 'boolean', defaultValue: false, label: 'Enable Stop 5', description: 'Add fifth gradient stop' },
            { name: 'stop5Color', type: 'color', defaultValue: '#2c3e50', label: 'Stop 5 Color', description: 'Fifth gradient color' },
            { name: 'stop5Position', type: 'number', defaultValue: 90, label: 'Stop 5 Position (%)', description: '0-100%' }
        ],
        border: [
            { name: 'borderWidth', type: 'string', defaultValue: '0px', label: 'Border Width', description: 'e.g., 1px, 2px 0' },
            { name: 'borderStyle', type: 'select', defaultValue: 'solid', label: 'Border Style', options: ['none', 'solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'inset', 'outset'], description: 'Border style' },
            { name: 'borderColor', type: 'color', defaultValue: '#555555', label: 'Border Color', description: 'Border color' },
            { name: 'borderRadius', type: 'string', defaultValue: '0px', label: 'Border Radius', description: 'Rounded corners' }
        ],
        shadow: [
            { name: 'boxShadowEnabled', type: 'boolean', defaultValue: false, label: 'Enable Box Shadow', description: 'Toggle container shadow' },
            {
                name: 'boxShadowPreset',
                type: 'select',
                defaultValue: 'none',
                label: 'Box Shadow Preset',
                options: ['none', 'custom', ...FontPropertyService.BOX_SHADOW_PRESETS.filter(p => p.id !== 'none').map(p => p.id)],
                description: 'Quick shadow presets (None/Custom/Small/Medium/Large/XL/Inner/Glow)'
            },
            { name: 'boxShadowX', type: 'string', defaultValue: '0px', label: 'Shadow X Offset', description: 'Horizontal offset (e.g., 2px)' },
            { name: 'boxShadowY', type: 'string', defaultValue: '4px', label: 'Shadow Y Offset', description: 'Vertical offset (e.g., 4px)' },
            { name: 'boxShadowBlur', type: 'string', defaultValue: '6px', label: 'Shadow Blur', description: 'Blur radius (e.g., 6px)' },
            { name: 'boxShadowSpread', type: 'string', defaultValue: '0px', label: 'Shadow Spread', description: 'Spread radius (e.g., 2px)' },
            { name: 'boxShadowColor', type: 'color', defaultValue: 'rgba(0,0,0,0.1)', label: 'Shadow Color', description: 'Shadow color with opacity' }
        ],
        spacing: [
            { name: 'padding', type: 'string', defaultValue: '4px', label: 'Padding (All)', description: 'Shorthand: 4px (all) or 4px 8px (top/bottom left/right)' },
            { name: 'paddingTop', type: 'string', defaultValue: '4px', label: 'Padding Top', description: 'e.g., 4px' },
            { name: 'paddingRight', type: 'string', defaultValue: '4px', label: 'Padding Right', description: 'e.g., 4px' },
            { name: 'paddingBottom', type: 'string', defaultValue: '4px', label: 'Padding Bottom', description: 'e.g., 4px' },
            { name: 'paddingLeft', type: 'string', defaultValue: '4px', label: 'Padding Left', description: 'e.g., 4px' },
            { name: 'margin', type: 'string', defaultValue: '0px', label: 'Margin (All)', description: 'Shorthand: 0px (all) or 4px 8px (top/bottom left/right)' },
            { name: 'marginTop', type: 'string', defaultValue: '0px', label: 'Margin Top', description: 'e.g., 0px' },
            { name: 'marginRight', type: 'string', defaultValue: '0px', label: 'Margin Right', description: 'e.g., 0px' },
            { name: 'marginBottom', type: 'string', defaultValue: '0px', label: 'Margin Bottom', description: 'e.g., 0px' },
            { name: 'marginLeft', type: 'string', defaultValue: '0px', label: 'Margin Left', description: 'e.g., 0px' }
        ]
    }
};

// Self-register widget with WidgetRegistry
// FIX: Console Logs deaktiviert
// console.log('[LabelWidget] 🔧 Self-registering in WidgetRegistry...');
WidgetRegistry.register(manifest, LabelWidget);
// console.log('[LabelWidget] ✅ Registered successfully');

export default LabelWidget;
