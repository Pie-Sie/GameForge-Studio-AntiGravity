import React, { useState } from 'react';
import InspectorHelpTooltip from '../InspectorHelpTooltip';

interface SelectInputProps {
    label: string;
    value: string;
    options: string[];
    optionLabels?: string[];
    onChange: (newValue: string) => void;
    isHelpVisible?: boolean;
    helpText?: string;
    enableFontPreview?: boolean; // NEW: Enable font preview on hover
}

const SelectInput: React.FC<SelectInputProps> = ({ 
    label, 
    value, 
    options, 
    optionLabels, 
    onChange, 
    isHelpVisible, 
    helpText,
    enableFontPreview = false 
}) => {
    const [previewFont, setPreviewFont] = useState<string | null>(null);
    
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onChange(e.target.value);
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLSelectElement>) => {
        const currentIndex = options.indexOf(value);
        
        if (e.key === 'ArrowUp' && currentIndex > 0) {
            e.preventDefault();
            onChange(options[currentIndex - 1]);
        } else if (e.key === 'ArrowDown' && currentIndex < options.length - 1) {
            e.preventDefault();
            onChange(options[currentIndex + 1]);
        }
    };
    
    const handleMouseEnter = (font: string) => {
        if (enableFontPreview) {
            setPreviewFont(font);
        }
    };
    
    const handleMouseLeave = () => {
        setPreviewFont(null);
    };

    return (
        <div style={styles.container}>
            <div style={styles.labelContainer}>
                <label 
                    style={{
                        ...styles.label,
                        ...(enableFontPreview && previewFont ? { fontFamily: previewFont } : {})
                    }}
                >
                    {label} {previewFont && enableFontPreview ? `(${previewFont})` : ''}
                </label>
                {isHelpVisible && helpText && <InspectorHelpTooltip text={helpText} />}
            </div>
            <select
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                style={styles.select}
            >
                {options.map((option, index) => (
                    <option 
                        key={option} 
                        value={option}
                        onMouseEnter={() => handleMouseEnter(option)}
                        onMouseLeave={handleMouseLeave}
                        style={enableFontPreview ? { fontFamily: option } : {}}
                    >
                        {optionLabels && optionLabels[index] ? optionLabels[index] : option.charAt(0).toUpperCase() + option.slice(1)}
                    </option>
                ))}
            </select>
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
        flex: '0 0 auto',
        maxWidth: '40%',
        wordWrap: 'break-word',
    },
    select: {
        width: '100%',
        maxWidth: '100%',
        backgroundColor: '#2a2a2a',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '3px',
        padding: '0.3rem 0.5rem',
        fontFamily: 'inherit',
        fontSize: '0.75rem', // Reduced from 0.85rem
        boxSizing: 'border-box',
    }
};

export default SelectInput;