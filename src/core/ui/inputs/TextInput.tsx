import React, { useState, useEffect } from 'react';
import InspectorHelpTooltip from '../InspectorHelpTooltip';

interface TextInputProps {
    label: string;
    value: string;
    onChange: (newValue: string) => void;
    isHelpVisible?: boolean;
    helpText?: string;
    disabled?: boolean;
}

const TextInput: React.FC<TextInputProps> = ({ label, value, onChange, isHelpVisible, helpText, disabled = false }) => {
    const [internalValue, setInternalValue] = useState(value);

    useEffect(() => {
        // This effect should only run when the component receives a new 'value' prop from its parent
        // that is different from its internal state. This happens when selecting a new element.
        // It avoids resetting the input while typing.
        if (internalValue !== value) {
            setInternalValue(value);
        }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setInternalValue(e.target.value);
    };

    const handleBlur = () => {
        if (internalValue !== value) {
            onChange(internalValue);
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleBlur();
            (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
            setInternalValue(value);
             (e.target as HTMLInputElement).blur();
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.labelContainer}>
                <label style={styles.label}>{label}</label>
                {isHelpVisible && helpText && <InspectorHelpTooltip text={helpText} />}
            </div>
            <input
                type="text"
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
        fontSize: '0.75rem', // Reduced from 0.95rem
        textTransform: 'capitalize',
        flex: '0 0 auto', // Don't grow/shrink
        maxWidth: '40%', // Prevent overflow
        wordWrap: 'break-word',
    },
    input: {
        width: '100%',
        maxWidth: '100%', // Respect container width
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.3rem 0.5rem',
        fontFamily: 'monospace',
        fontSize: '0.75rem', // Reduced from 0.85rem
        boxSizing: 'border-box', // Include padding in width calculation
    },
    disabledInput: {
        backgroundColor: '#222',
        color: '#888',
        cursor: 'not-allowed',
    }
};

export default TextInput;