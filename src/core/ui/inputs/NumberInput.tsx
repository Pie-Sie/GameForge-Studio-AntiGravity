import React, { useState, useEffect } from 'react';
import InspectorHelpTooltip from '../InspectorHelpTooltip';

interface NumberInputProps {
    label: string;
    value: number;
    onChange: (newValue: number) => void;
    disabled?: boolean;
    isHelpVisible?: boolean;
    helpText?: string;
    statusBadge?: JSX.Element | null; // NEW: Colored status badge (editable/read-only)
}

const NumberInput: React.FC<NumberInputProps> = ({ label, value, onChange, disabled = false, isHelpVisible, helpText, statusBadge }) => {
    const [internalValue, setInternalValue] = useState<string>(String(value));
    const [isDragging, setIsDragging] = useState(false);
    const [dragStartX, setDragStartX] = useState(0);
    const [dragStartValue, setDragStartValue] = useState(0);

    useEffect(() => {
        // This effect should only run when the component receives a new 'value' prop from its parent
        // that is different from its internal state. This happens when selecting a new element.
        // It avoids resetting the input while typing.
        if (parseFloat(internalValue) !== value) {
            setInternalValue(String(value));
        }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setInternalValue(newValue);
        
        // Immediately update on arrow key changes (increment/decrement)
        const parsedValue = parseFloat(newValue);
        if (!isNaN(parsedValue)) {
            onChange(parsedValue);
        }
    };

    const handleBlur = () => {
        const parsedValue = parseFloat(internalValue);
        if (!isNaN(parsedValue) && parsedValue !== value) {
            onChange(parsedValue);
        } else {
            // If input is invalid or unchanged, revert to the original value from props
            setInternalValue(String(value));
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleBlur();
            (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
            setInternalValue(String(value));
            (e.target as HTMLInputElement).blur();
        }
    };

    // DRAG-TO-CHANGE FEATURE (HORIZONTAL: Right = Increase, Left = Decrease)
    const handleMouseDown = (e: React.MouseEvent) => {
        if (disabled) return;
        setIsDragging(true);
        setDragStartX(e.clientX);
        setDragStartValue(parseFloat(internalValue) || 0);
        e.preventDefault(); // Verhindert Text-Selection während Drag
    };

    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            const deltaX = e.clientX - dragStartX; // Right = Increase, Left = Decrease
            const sensitivity = e.shiftKey ? 0.1 : 1; // Shift = Fine-tune
            const newValue = dragStartValue + (deltaX * sensitivity);
            
            setInternalValue(String(newValue));
            onChange(newValue);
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
    }, [isDragging, dragStartX, dragStartValue, onChange]);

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
                    {statusBadge}
                </label>
                {isHelpVisible && helpText && <InspectorHelpTooltip text={helpText} />}
            </div>
            <input
                type="number"
                value={internalValue}
                onChange={handleChange}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                style={disabled ? { ...styles.input, ...styles.disabledInput } : styles.input}
                disabled={disabled}
            />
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
        gap: '0.5rem',
    },
    label: {
        color: '#ccc',
        fontSize: '0.75rem', // Reduced for better Inspector fit
        textTransform: 'capitalize',
        flex: '0 0 auto',
        maxWidth: '40%',
        wordWrap: 'break-word',
    },
    input: {
        width: '100%',
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.3rem 0.5rem',
        fontFamily: 'monospace',
        boxSizing: 'border-box',
        fontSize: '0.85rem',
        textAlign: 'left',
    },
    disabledInput: {
        backgroundColor: '#222',
        color: '#888',
        cursor: 'not-allowed',
    }
};

export default NumberInput;