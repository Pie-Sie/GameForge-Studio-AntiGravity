import React, { useState, useEffect } from 'react';
import InspectorHelpTooltip from '../InspectorHelpTooltip';
import { FontPropertyService } from '../../services/FontPropertyService';

interface UnitInputProps {
    label: string;
    value: string; // e.g., "14px", "1.5em", "100%"
    onChange: (newValue: string) => void;
    disabled?: boolean;
    isHelpVisible?: boolean;
    helpText?: string;
}

/**
 * UnitInput - Number Input mit Unit Dropdown
 * 
 * Features:
 * - Parse: "14px" → {value: 14, unit: "px"}
 * - Format: {value: 14, unit: "px"} → "14px"
 * - Units: px, em, rem, %, vh, vw, pt, ch (from FontPropertyService.UNITS)
 * - Drag-to-Change: Label Drag für Number änderung (wie NumberInput)
 */
const UnitInput: React.FC<UnitInputProps> = ({ 
    label, 
    value, 
    onChange, 
    disabled = false, 
    isHelpVisible, 
    helpText 
}) => {
    // Special handling for 'auto', '100%', 'fit-content', 'inherit'
    const specialValues = ['auto', '100%', 'fit-content', 'inherit', 'none'];
    const isSpecialValue = specialValues.includes(value);
    
    const parsed = isSpecialValue ? { value: 0, unit: value } : FontPropertyService.parseUnitValue(value);
    const [numberValue, setNumberValue] = useState<string>(isSpecialValue ? '' : String(parsed.value));
    const [unit, setUnit] = useState<string>(parsed.unit);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);
    const [dragStartValue, setDragStartValue] = useState(0);

    useEffect(() => {
        const isNewSpecial = specialValues.includes(value);
        if (isNewSpecial) {
            setNumberValue('');
            setUnit(value);
        } else {
            const newParsed = FontPropertyService.parseUnitValue(value);
            if (parseFloat(numberValue) !== newParsed.value || unit !== newParsed.unit) {
                setNumberValue(String(newParsed.value));
                setUnit(newParsed.unit);
            }
        }
    }, [value]);

    const emitChange = (newNumber: number, newUnit: string) => {
        // If unit is special value (auto, 100%, fit-content), emit as-is
        const specialValues = ['auto', '100%', 'fit-content', 'inherit', 'none'];
        if (specialValues.includes(newUnit)) {
            onChange(newUnit);
        } else {
            const formatted = FontPropertyService.formatUnitValue(newNumber, newUnit);
            onChange(formatted);
        }
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setNumberValue(newValue);
        
        const parsedValue = parseFloat(newValue);
        if (!isNaN(parsedValue)) {
            emitChange(parsedValue, unit);
        }
    };

    const handleNumberBlur = () => {
        const parsedValue = parseFloat(numberValue);
        if (!isNaN(parsedValue)) {
            emitChange(parsedValue, unit);
        } else {
            // Revert to original value
            const original = FontPropertyService.parseUnitValue(value);
            setNumberValue(String(original.value));
        }
    };

    const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newUnit = e.target.value;
        setUnit(newUnit);
        
        const parsedValue = parseFloat(numberValue);
        if (!isNaN(parsedValue)) {
            emitChange(parsedValue, newUnit);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleNumberBlur();
            (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
            const original = FontPropertyService.parseUnitValue(value);
            setNumberValue(String(original.value));
            setUnit(original.unit);
            (e.target as HTMLInputElement).blur();
        }
    };

    // DRAG-TO-CHANGE FEATURE (wie NumberInput)
    const handleMouseDown = (e: React.MouseEvent) => {
        if (disabled) return;
        setIsDragging(true);
        setDragStartX(e.clientX);
        setDragStartValue(parseFloat(numberValue) || 0);
        e.preventDefault();
    };

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            const deltaX = e.clientX - dragStartX; // Right = Increase, Left = Decrease
            const sensitivity = e.shiftKey ? 0.1 : 1; // Shift = Fine-tune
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
    }, [isDragging, dragStartX, dragStartValue, unit]);

    return (
        <div style={styles.container}>
            <div style={styles.labelContainer}>
                <label 
                    style={{
                        ...styles.label,
                        cursor: disabled ? 'default' : 'ew-resize',
                        userSelect: 'none'
                    }}
                    onMouseDown={handleMouseDown}
                    title="Click + Drag to change value (Shift = Fine-tune)"
                >
                    {label}
                </label>
                {isHelpVisible && helpText && <InspectorHelpTooltip text={helpText} />}
            </div>
            <div style={styles.inputRow}>
                <input
                    type="number"
                    value={numberValue}
                    onChange={handleNumberChange}
                    onBlur={handleNumberBlur}
                    onKeyDown={handleKeyDown}
                    style={disabled || ['auto', '100%', 'fit-content', 'inherit', 'none'].includes(unit) 
                        ? { ...styles.numberInput, ...styles.disabledInput } 
                        : styles.numberInput}
                    disabled={disabled || ['auto', '100%', 'fit-content', 'inherit', 'none'].includes(unit)}
                    placeholder={['auto', '100%', 'fit-content', 'inherit', 'none'].includes(unit) ? unit : ''}
                />
                <select
                    value={unit}
                    onChange={handleUnitChange}
                    style={disabled ? { ...styles.unitSelect, ...styles.disabledInput } : styles.unitSelect}
                    disabled={disabled}
                >
                    <option value="auto">auto</option>
                    <option value="100%">100%</option>
                    <option value="fit-content">fit-content</option>
                    <option disabled>──────</option>
                    {FontPropertyService.UNITS.map(unitOption => (
                        <option key={unitOption.value} value={unitOption.value}>
                            {unitOption.label}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
        width: '100%',
    },
    labelContainer: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.25rem',
        justifyContent: 'space-between',
    },
    label: {
        fontSize: '0.75rem',
        color: '#aaa',
        fontWeight: '500',
    },
    inputRow: {
        display: 'flex',
        gap: '0.25rem',
        width: '100%',
    },
    numberInput: {
        flex: 1,
        minWidth: 0, // Allow shrinking
        padding: '0.25rem 0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.875rem',
        outline: 'none',
    },
    unitSelect: {
        width: '60px',
        padding: '0.25rem 0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.875rem',
        outline: 'none',
        cursor: 'pointer',
    },
    disabledInput: {
        opacity: 0.5,
        cursor: 'not-allowed',
    },
};

export default UnitInput;
