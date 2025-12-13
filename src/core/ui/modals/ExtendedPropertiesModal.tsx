/**
 * ExtendedPropertiesModal
 * DATAFLOW DEBUG: extended-properties-modal
 */
import React, { useState, useEffect, useRef } from 'react';
import { DataflowServiceRegistry } from '../admin/dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('extended-properties-modal', () => {
    console.log('[ExtendedPropertiesModal] 🎯 MODULE-LEVEL TRIGGERED');
});

// Debug Flags für Dataflow Debugging
declare global {
  interface Window {
    __DEBUG_EXTENDED_PROPERTIES__?: boolean;
    __TRIGGER_EXTENDED_PROPERTIES__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_EXTENDED_PROPERTIES__ ?? false;
const TRIGGER = () => window.__TRIGGER_EXTENDED_PROPERTIES__ ?? false;

// @ts-ignore - react-draggable hat keine Types
import Draggable from 'react-draggable';
import { FontPropertyService } from '../../services/FontPropertyService';
import ColorPicker from '../inputs/ColorPicker';

interface ExtendedPropertiesModalProps {
    isOpen: boolean;
    onClose: () => void;
    widgetId: string;
    widgetStyles: any;
    onStyleChange: (category: string, property: string, value: any) => void;
}

/**
 * DraggableNumberInput - Number Input mit Drag-to-Change (für Modal)
 */
interface DraggableNumberInputProps {
    value: number;
    onChange: (val: number) => void;
    min?: number;
    max?: number;
    step?: number;
}

const DraggableNumberInput: React.FC<DraggableNumberInputProps> = ({ value, onChange, min, max, step = 1 }) => {
    const [internalValue, setInternalValue] = useState<string>(String(value.toFixed(2)));
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);
    const [dragStartValue, setDragStartValue] = useState(0);

    useEffect(() => {
        if (parseFloat(internalValue) !== value) {
            setInternalValue(String(value.toFixed(2)));
        }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setInternalValue(newValue);
        const parsed = parseFloat(newValue);
        if (!isNaN(parsed)) {
            onChange(Math.max(min ?? -Infinity, Math.min(max ?? Infinity, parsed)));
        }
    };

    const handleBlur = () => {
        const parsed = parseFloat(internalValue);
        if (!isNaN(parsed)) {
            onChange(Math.max(min ?? -Infinity, Math.min(max ?? Infinity, parsed)));
        } else {
            setInternalValue(String(value.toFixed(2)));
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStartX(e.clientX);
        setDragStartValue(parseFloat(internalValue) || 0);
        e.preventDefault();
    };

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            const deltaX = e.clientX - dragStartX; // Right = +, Left = -
            const sensitivity = e.shiftKey ? (step * 0.1) : step;
            const newValue = dragStartValue + (deltaX * sensitivity);
            const clamped = Math.max(min ?? -Infinity, Math.min(max ?? Infinity, newValue));
            setInternalValue(String(clamped.toFixed(2)));
            onChange(clamped);
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragStartX, dragStartValue, min, max, step, onChange]);

    return (
        <input
            type="text"
            value={internalValue}
            onChange={handleChange}
            onBlur={handleBlur}
            onMouseDown={handleMouseDown}
            style={{ 
                ...styles.input, 
                cursor: isDragging ? 'ew-resize' : 'text',
                userSelect: isDragging ? 'none' : 'auto'
            }}
        />
    );
};

/**
 * DraggableUnitInput - Unit Input mit Drag-to-Change (für Modal)
 */
interface DraggableUnitInputProps {
    value: string; // "14px"
    onChange: (val: string) => void;
}

const DraggableUnitInput: React.FC<DraggableUnitInputProps> = ({ value, onChange }) => {
    const parsed = FontPropertyService.parseUnitValue(value);
    const [numberValue, setNumberValue] = useState<string>(String(parsed.value));
    const [unit, setUnit] = useState<string>(parsed.unit);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);
    const [dragStartValue, setDragStartValue] = useState(0);

    useEffect(() => {
        const newParsed = FontPropertyService.parseUnitValue(value);
        if (parseFloat(numberValue) !== newParsed.value || unit !== newParsed.unit) {
            setNumberValue(String(newParsed.value));
            setUnit(newParsed.unit);
        }
    }, [value]);

    const emitChange = (newNumber: number, newUnit: string) => {
        const formatted = FontPropertyService.formatUnitValue(newNumber, newUnit);
        onChange(formatted);
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setNumberValue(newValue);
        const parsed = parseFloat(newValue);
        if (!isNaN(parsed)) {
            emitChange(parsed, unit);
        }
    };

    const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newUnit = e.target.value;
        setUnit(newUnit);
        emitChange(parseFloat(numberValue) || 0, newUnit);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStartX(e.clientX);
        setDragStartValue(parseFloat(numberValue) || 0);
        e.preventDefault();
    };

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            const deltaX = e.clientX - dragStartX; // Right = +, Left = -
            const sensitivity = e.shiftKey ? 0.1 : 1;
            const newValue = dragStartValue + (deltaX * sensitivity);
            setNumberValue(String(newValue));
            emitChange(newValue, unit);
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, dragStartX, dragStartValue, unit, onChange]);

    return (
        <div style={{ display: 'flex', gap: '4px' }}>
            <input
                type="text"
                value={numberValue}
                onChange={handleNumberChange}
                onMouseDown={handleMouseDown}
                style={{ 
                    ...styles.input, 
                    flex: 1,
                    cursor: isDragging ? 'ew-resize' : 'text',
                    userSelect: isDragging ? 'none' : 'auto'
                }}
            />
            <select
                value={unit}
                onChange={handleUnitChange}
                style={{ ...styles.select, width: '60px' }}
            >
                <option value="px">px</option>
                <option value="em">em</option>
                <option value="rem">rem</option>
                <option value="%">%</option>
                <option value="vh">vh</option>
                <option value="vw">vw</option>
                <option value="pt">pt</option>
                <option value="ch">ch</option>
            </select>
        </div>
    );
};

/**
 * Extended Properties Modal (Beta)
 * 
 * Verschiebbares & Skalierbares Fenster für erweiterte Widget-Properties.
 * 
 * FIXES:
 * 1. ✅ Overlay entfernt (kein abgedunkelter Background)
 * 2. ✅ Kategorien klappbar (standardmäßig geschlossen)
 * 3. ✅ Gradient Auto-Expand entfernt
 * 4. ✅ Shadow Color wie Text Color (Color + Alpha getrennt)
 * 5. ✅ Drag-to-Change für alle Number/Unit Inputs
 * 6. ✅ Unit Dropdown für Offset/Blur/Spread
 * 
 * KATEGORIEN (5):
 * 1. Text Styling (Shadow)
 * 2. Text Transform
 * 3. Text Gradient
 * 4. Background Gradient
 * 5. Shadow (Box Shadow)
 */
export const ExtendedPropertiesModal: React.FC<ExtendedPropertiesModalProps> = ({
    isOpen,
    onClose,
    widgetId,
    widgetStyles,
    onStyleChange
}) => {
    const [size, setSize] = useState({ width: 600, height: 700 });
    const [isResizing, setIsResizing] = useState(false);
    
    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        
        DataflowServiceRegistry.registerTriggerCallback('extended-properties-modal', () => {
            console.log('[ExtendedPropertiesModal] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                isOpen,
                widgetId,
                hasStyles: !!widgetStyles,
                modalSize: size
            });
        });
        
        // Kein cleanup return - Callback bleibt registriert
    }, []);

    if (!isOpen) return null;

    // Resize Handler
    const handleMouseDown = (e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);

        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = size.width;
        const startHeight = size.height;

        const handleMouseMove = (moveEvent: MouseEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            setSize({
                width: Math.max(400, startWidth + deltaX),
                height: Math.max(500, startHeight + deltaY)
            });
        };

        const handleMouseUp = () => {
            setIsResizing(false);
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    };

    return (
        <Draggable handle=".modal-header">
            <div style={{ ...styles.modal, width: size.width, height: size.height, top: '10%', left: '25%' }}>
                {/* Header (Draggable) */}
                <div className="modal-header" style={styles.header}>
                    <h3 style={styles.title}>Extended Properties (Beta)</h3>
                    <button onClick={onClose} style={styles.closeButton}>✕</button>
                </div>

                {/* Content (Scrollable) */}
                <div style={styles.content}>
                    {/* 1. TEXT STYLING (Shadow) */}
                    <CollapsibleCategory title="Text Styling">
                        <div style={styles.property}>
                            <label>Text Shadow Preset</label>
                            <select
                                value={widgetStyles?.textStyling?.textShadowPreset || 'none'}
                                onChange={(e) => onStyleChange('textStyling', 'textShadowPreset', e.target.value)}
                                style={styles.select}
                            >
                                <option value="none">None</option>
                                <option value="soft">Soft Shadow</option>
                                <option value="hard">Hard Shadow</option>
                                <option value="long">Long Shadow</option>
                                <option value="glow">Glow</option>
                                <option value="outline">Outline</option>
                                <option value="custom">Custom</option>
                            </select>
                        </div>
                        <ColorPicker
                            label="Text Shadow Color"
                            value={widgetStyles?.textStyling?.textShadowColor || '#000000'}
                            onChange={(val) => onStyleChange('textStyling', 'textShadowColor', val)}
                        />
                        {widgetStyles?.textStyling?.textShadowPreset === 'custom' && (
                            <div style={styles.property}>
                                <label>Custom Shadow CSS</label>
                                <input
                                    type="text"
                                    value={widgetStyles?.textStyling?.textShadowCustom || ''}
                                    onChange={(e) => onStyleChange('textStyling', 'textShadowCustom', e.target.value)}
                                    placeholder="2px 2px 4px rgba(0,0,0,0.5)"
                                    style={styles.input}
                                />
                            </div>
                        )}
                        <div style={styles.property}>
                            <label>Vertical Align</label>
                            <select
                                value={widgetStyles?.alignment?.verticalAlign || 'middle'}
                                onChange={(e) => onStyleChange('alignment', 'verticalAlign', e.target.value)}
                                style={styles.select}
                            >
                                <option value="top">Top</option>
                                <option value="middle">Middle</option>
                                <option value="bottom">Bottom</option>
                            </select>
                        </div>
                        <ColorPicker
                            label="Background Highlight"
                            value={widgetStyles?.textStyling?.backgroundColor || 'transparent'}
                            onChange={(val) => onStyleChange('textStyling', 'backgroundColor', val)}
                        />
                    </CollapsibleCategory>

                    {/* 2. TEXT TRANSFORM */}
                    <CollapsibleCategory title="Text Transform">
                        <div style={styles.property}>
                            <label>Text Transform</label>
                            <select
                                value={widgetStyles?.textTransform?.textTransform || 'none'}
                                onChange={(e) => onStyleChange('textTransform', 'textTransform', e.target.value)}
                                style={styles.select}
                            >
                                <option value="none">None</option>
                                <option value="uppercase">Uppercase</option>
                                <option value="lowercase">Lowercase</option>
                                <option value="capitalize">Capitalize</option>
                            </select>
                        </div>
                        <div style={styles.property}>
                            <label>Text Decoration Line</label>
                            <select
                                value={widgetStyles?.textTransform?.textDecorationLine || 'none'}
                                onChange={(e) => onStyleChange('textTransform', 'textDecorationLine', e.target.value)}
                                style={styles.select}
                            >
                                <option value="none">None</option>
                                <option value="underline">Underline</option>
                                <option value="overline">Overline</option>
                                <option value="line-through">Line Through</option>
                            </select>
                        </div>
                        <div style={styles.property}>
                            <label>Text Decoration Style</label>
                            <select
                                value={widgetStyles?.textTransform?.textDecorationStyle || 'solid'}
                                onChange={(e) => onStyleChange('textTransform', 'textDecorationStyle', e.target.value)}
                                style={styles.select}
                            >
                                <option value="solid">Solid</option>
                                <option value="double">Double</option>
                                <option value="dotted">Dotted</option>
                                <option value="dashed">Dashed</option>
                                <option value="wavy">Wavy</option>
                            </select>
                        </div>
                        <ColorPicker
                            label="Decoration Color"
                            value={widgetStyles?.textTransform?.textDecorationColor || '#000000'}
                            onChange={(val) => onStyleChange('textTransform', 'textDecorationColor', val)}
                        />
                    </CollapsibleCategory>

                    {/* 3. TEXT GRADIENT */}
                    <CollapsibleCategory title="Text Gradient">
                        <div style={styles.property}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={widgetStyles?.textGradient?.enabled || false}
                                    onChange={(e) => onStyleChange('textGradient', 'enabled', e.target.checked)}
                                />
                                {' '}Enable Text Gradient
                            </label>
                        </div>
                        <div style={styles.property}>
                            <label>Gradient Type</label>
                            <select
                                value={widgetStyles?.textGradient?.type || 'linear'}
                                onChange={(e) => onStyleChange('textGradient', 'type', e.target.value)}
                                style={styles.select}
                            >
                                <option value="linear">Linear</option>
                                <option value="radial">Radial</option>
                            </select>
                        </div>
                        <div style={styles.property}>
                            <label>Angle (deg)</label>
                            <input
                                type="number"
                                value={widgetStyles?.textGradient?.angle || 45}
                                onChange={(e) => onStyleChange('textGradient', 'angle', parseInt(e.target.value))}
                                style={styles.input}
                            />
                        </div>
                        {/* Gradient Stops */}
                        <GradientStops
                            category="textGradient"
                            gradientData={widgetStyles?.textGradient}
                            onStyleChange={onStyleChange}
                        />
                    </CollapsibleCategory>

                    {/* 4. BACKGROUND GRADIENT */}
                    <CollapsibleCategory title="Background Gradient">
                        <div style={styles.property}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={widgetStyles?.backgroundGradient?.enabled || false}
                                    onChange={(e) => onStyleChange('backgroundGradient', 'enabled', e.target.checked)}
                                />
                                {' '}Enable Background Gradient
                            </label>
                        </div>
                        <div style={styles.property}>
                            <label>Gradient Type</label>
                            <select
                                value={widgetStyles?.backgroundGradient?.type || 'linear'}
                                onChange={(e) => onStyleChange('backgroundGradient', 'type', e.target.value)}
                                style={styles.select}
                            >
                                <option value="linear">Linear</option>
                                <option value="radial">Radial</option>
                            </select>
                        </div>
                        <div style={styles.property}>
                            <label>Angle (deg)</label>
                            <input
                                type="number"
                                value={widgetStyles?.backgroundGradient?.angle || 45}
                                onChange={(e) => onStyleChange('backgroundGradient', 'angle', parseInt(e.target.value))}
                                style={styles.input}
                            />
                        </div>
                        {/* Gradient Stops */}
                        <GradientStops
                            category="backgroundGradient"
                            gradientData={widgetStyles?.backgroundGradient}
                            onStyleChange={onStyleChange}
                        />
                    </CollapsibleCategory>

                    {/* 5. SHADOW (Box Shadow) */}
                    <CollapsibleCategory title="Box Shadow">
                        <div style={styles.property}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={widgetStyles?.shadow?.boxShadowEnabled || false}
                                    onChange={(e) => onStyleChange('shadow', 'boxShadowEnabled', e.target.checked)}
                                />
                                {' '}Enable Box Shadow
                            </label>
                        </div>
                        <div style={styles.property}>
                            <label>Box Shadow Preset</label>
                            <select
                                value={widgetStyles?.shadow?.boxShadowPreset || 'none'}
                                onChange={(e) => onStyleChange('shadow', 'boxShadowPreset', e.target.value)}
                                style={styles.select}
                            >
                                <option value="none">None</option>
                                <option value="soft">Soft</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                                <option value="inner">Inner</option>
                                <option value="glow">Glow</option>
                                <option value="custom">Custom</option>
                            </select>
                        </div>
                        <ColorPicker
                            label="Shadow Color"
                            value={widgetStyles?.shadow?.boxShadowColor || 'rgba(0,0,0,0.5)'}
                            onChange={(val) => onStyleChange('shadow', 'boxShadowColor', val)}
                        />
                        <div style={styles.property}>
                            <label>Shadow Position</label>
                            <select
                                value={widgetStyles?.shadow?.boxShadowInset || 'outset'}
                                onChange={(e) => onStyleChange('shadow', 'boxShadowInset', e.target.value)}
                                style={styles.select}
                            >
                                <option value="outset">Outset (Outside)</option>
                                <option value="inset">Inset (Inside)</option>
                            </select>
                        </div>
                        {/* Shadow Offset/Blur/Spread - IMMER sichtbar mit UnitInput + Drag */}
                        <div style={styles.property}>
                            <label>X Offset</label>
                            <DraggableUnitInput
                                value={widgetStyles?.shadow?.boxShadowX || '0px'}
                                onChange={(val) => onStyleChange('shadow', 'boxShadowX', val)}
                            />
                        </div>
                        <div style={styles.property}>
                            <label>Y Offset</label>
                            <DraggableUnitInput
                                value={widgetStyles?.shadow?.boxShadowY || '0px'}
                                onChange={(val) => onStyleChange('shadow', 'boxShadowY', val)}
                            />
                        </div>
                        <div style={styles.property}>
                            <label>Blur Radius</label>
                            <DraggableUnitInput
                                value={widgetStyles?.shadow?.boxShadowBlur || '4px'}
                                onChange={(val) => onStyleChange('shadow', 'boxShadowBlur', val)}
                            />
                        </div>
                        <div style={styles.property}>
                            <label>Spread Radius</label>
                            <DraggableUnitInput
                                value={widgetStyles?.shadow?.boxShadowSpread || '0px'}
                                onChange={(val) => onStyleChange('shadow', 'boxShadowSpread', val)}
                            />
                        </div>
                        {widgetStyles?.shadow?.boxShadowPreset === 'custom' && (
                            <div style={styles.property}>
                                <label>Custom Shadow CSS</label>
                                <input
                                    type="text"
                                    value={widgetStyles?.shadow?.boxShadowCustom || ''}
                                    onChange={(e) => onStyleChange('shadow', 'boxShadowCustom', e.target.value)}
                                    placeholder="0px 4px 8px rgba(0,0,0,0.3)"
                                    style={styles.input}
                                />
                            </div>
                        )}
                    </CollapsibleCategory>
                </div>

                {/* Resize Handle */}
                <div
                    style={styles.resizeHandle}
                    onMouseDown={handleMouseDown}
                >
                    ↘
                </div>
            </div>
        </Draggable>
    );
};

// Collapsible Category Component
const CollapsibleCategory: React.FC<{
    title: string;
    children: React.ReactNode;
    defaultOpen?: boolean;
}> = ({ title, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div style={styles.category}>
            <button 
                onClick={() => setIsOpen(!isOpen)} 
                style={styles.categoryHeader}
            >
                <span style={{...styles.arrow, transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)'}}>►</span>
                <h4 style={styles.categoryTitle}>{title}</h4>
            </button>
            {isOpen && <div style={styles.categoryContent}>{children}</div>}
        </div>
    );
};

// Gradient Stops Sub-Component
const GradientStops: React.FC<{
    category: string;
    gradientData: any;
    onStyleChange: (category: string, property: string, value: any) => void;
}> = ({ category, gradientData, onStyleChange }) => {
    return (
        <>
            {/* Stop 1 & 2 (Required) */}
            <ColorPicker
                label="Stop 1 Color"
                value={gradientData?.stop1Color || '#ff0000'}
                onChange={(val) => onStyleChange(category, 'stop1Color', val)}
            />
            <div style={styles.property}>
                <label>Stop 1 Position (%)</label>
                <input
                    type="number"
                    value={gradientData?.stop1Position || 0}
                    onChange={(e) => onStyleChange(category, 'stop1Position', parseInt(e.target.value))}
                    style={styles.input}
                />
            </div>
            <ColorPicker
                label="Stop 2 Color"
                value={gradientData?.stop2Color || '#0000ff'}
                onChange={(val) => onStyleChange(category, 'stop2Color', val)}
            />
            <div style={styles.property}>
                <label>Stop 2 Position (%)</label>
                <input
                    type="number"
                    value={gradientData?.stop2Position || 100}
                    onChange={(e) => onStyleChange(category, 'stop2Position', parseInt(e.target.value))}
                    style={styles.input}
                />
            </div>

            {/* Stop 3-5 (Optional) */}
            {[3, 4, 5].map(stopNum => (
                <React.Fragment key={stopNum}>
                    <div style={styles.property}>
                        <label>
                            <input
                                type="checkbox"
                                checked={gradientData?.[`stop${stopNum}Enabled`] || false}
                                onChange={(e) => onStyleChange(category, `stop${stopNum}Enabled`, e.target.checked)}
                            />
                            {' '}Stop {stopNum}
                        </label>
                    </div>
                    {gradientData?.[`stop${stopNum}Enabled`] && (
                        <>
                            <ColorPicker
                                label={`Stop ${stopNum} Color`}
                                value={gradientData?.[`stop${stopNum}Color`] || '#00ff00'}
                                onChange={(val) => onStyleChange(category, `stop${stopNum}Color`, val)}
                            />
                            <div style={styles.property}>
                                <label>Stop {stopNum} Position (%)</label>
                                <input
                                    type="number"
                                    value={gradientData?.[`stop${stopNum}Position`] || 50}
                                    onChange={(e) => onStyleChange(category, `stop${stopNum}Position`, parseInt(e.target.value))}
                                    style={styles.input}
                                />
                            </div>
                        </>
                    )}
                </React.Fragment>
            ))}
        </>
    );
};

// Styles
const styles: { [key: string]: React.CSSProperties } = {
    modal: {
        position: 'fixed',
        backgroundColor: '#1e1e1e',
        border: '1px solid #3c3c3c',
        borderRadius: '8px',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.8)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 9999,
    },
    header: {
        backgroundColor: '#2d2d2d',
        padding: '12px 16px',
        borderBottom: '1px solid #3c3c3c',
        cursor: 'move',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        margin: 0,
        fontSize: '16px',
        fontWeight: 'bold',
        color: '#ffffff',
    },
    closeButton: {
        background: 'transparent',
        border: 'none',
        color: '#ffffff',
        fontSize: '20px',
        cursor: 'pointer',
        padding: '0 8px',
    },
    content: {
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
    },
    category: {
        marginBottom: '16px',
        backgroundColor: '#2a2a2a',
        borderRadius: '4px',
        border: '1px solid #3c3c3c',
        overflow: 'hidden',
    },
    categoryHeader: {
        width: '100%',
        padding: '12px',
        backgroundColor: '#2d2d2d',
        border: 'none',
        borderBottom: '1px solid #3c3c3c',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        textAlign: 'left',
    },
    categoryTitle: {
        margin: 0,
        fontSize: '14px',
        fontWeight: 'bold',
        color: '#4fc3f7',
    },
    categoryContent: {
        padding: '12px',
    },
    arrow: {
        display: 'inline-block',
        fontSize: '12px',
        color: '#4fc3f7',
        transition: 'transform 0.2s',
    },
    property: {
        marginBottom: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    propertyRow: {
        display: 'flex',
        gap: '12px',
        marginBottom: '12px',
    },
    select: {
        padding: '6px 8px',
        backgroundColor: '#1e1e1e',
        color: '#ffffff',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '13px',
    },
    input: {
        padding: '6px 8px',
        backgroundColor: '#1e1e1e',
        color: '#ffffff',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '13px',
    },
    colorInputContainer: {
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
    },
    colorInput: {
        width: '100px',
        height: '32px',
        padding: '2px',
        backgroundColor: '#1e1e1e',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        cursor: 'pointer',
    },
    slider: {
        width: '100%',
        height: '6px',
        cursor: 'pointer',
    },
    sliderValue: {
        display: 'inline-block',
        minWidth: '40px',
        textAlign: 'right',
        color: '#aaaaaa',
        fontSize: '12px',
        marginLeft: '8px',
    },
    resizeHandle: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        width: '20px',
        height: '20px',
        cursor: 'nwse-resize',
        backgroundColor: '#3c3c3c',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '12px',
        borderTopLeftRadius: '4px',
    },
};
