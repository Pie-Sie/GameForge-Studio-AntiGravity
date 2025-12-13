import React, { useState } from 'react';
import { SectionData } from './UIEditorPanel';
import NumberInput from './inputs/NumberInput';
import TextInput from './inputs/TextInput';
import ColorPicker from './inputs/ColorPicker';
import SelectInput from './inputs/SelectInput';
import { EventBus } from '../ecs/EventBus';
import BooleanCheckbox from './inputs/BooleanCheckbox';

// Helper component for collapsible groups
const groupStyles: { [key: string]: React.CSSProperties } = {
    groupContainer: {
        backgroundColor: '#3a3a3a',
        borderRadius: '4px',
        marginBottom: '1rem',
        border: '1px solid #4a4a4a',
    },
    groupHeaderButton: {
        backgroundColor: '#4a4a4a',
        padding: '0.5rem 0.75rem',
        margin: 0,
        fontSize: '0.9rem',
        color: '#eee',
        border: 'none',
        borderBottom: '1px solid #333',
        width: '100%',
        textAlign: 'left',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
    },
    arrow: {
        display: 'inline-block',
        marginRight: '0.5rem',
        transition: 'transform 0.2s',
    },
    groupContent: {
        padding: '0.75rem',
    },
};

const InspectorGroup: React.FC<{ title: string, children: React.ReactNode, defaultOpen?: boolean }> = ({ title, children, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div style={groupStyles.groupContainer}>
            <button style={groupStyles.groupHeaderButton} onClick={() => setIsOpen(!isOpen)}>
                <span style={{...groupStyles.arrow, transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)'}}>►</span>
                {title}
            </button>
            {isOpen && <div style={groupStyles.groupContent}>{children}</div>}
        </div>
    );
};


interface SectionInspectorProps {
    sectionData: SectionData;
    isHelpVisible: boolean;
}

const SectionInspector: React.FC<SectionInspectorProps> = ({ sectionData, isHelpVisible }) => {

    const handlePropChange = (propName: string, value: any) => {
        EventBus.getInstance().publish('ui-section:update-prop', { sectionId: sectionData.id, propName, value });
    };

    const handleColumnChange = (value: number) => {
        const count = Math.max(1, Math.min(12, value)); // Clamp between 1 and 12
        EventBus.getInstance().publish('ui-section:column-count-change', { sectionId: sectionData.id, count });
    };

    return (
        <div>
            <h5 style={styles.header}>Section Properties</h5>
            
            <InspectorGroup title="Layout">
                <div style={styles.propertyItem}>
                    <NumberInput
                        label="Columns"
                        value={sectionData.columnLayout}
                        onChange={handleColumnChange}
                        isHelpVisible={isHelpVisible}
                        helpText="The number of columns in this section (1-12)."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <NumberInput
                        label="Column Gap (px)"
                        value={sectionData.columnGap ?? 0}
                        onChange={(value) => handlePropChange('columnGap', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The horizontal space between columns inside this section."
                    />
                </div>
                 <div style={styles.propertyItem}>
                    <SelectInput
                        label="Vertical Align"
                        value={sectionData.alignItems ?? 'stretch'}
                        onChange={(value) => handlePropChange('alignItems', value)}
                        options={['stretch', 'flex-start', 'center', 'flex-end']}
                        isHelpVisible={isHelpVisible}
                        helpText="Vertically align the columns. 'Stretch' makes them equal height."
                    />
                </div>
            </InspectorGroup>

            <InspectorGroup title="Sizing & Spacing">
                 <div style={styles.propertyItem}>
                    <TextInput
                        label="Height"
                        value={sectionData.height ?? 'auto'}
                        onChange={(value) => handlePropChange('height', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The fixed height of the section. Use CSS units (e.g., '300px' or '50vh'). 'auto' is default."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <TextInput
                        label="Min Height"
                        value={sectionData.minHeight ?? '100px'}
                        onChange={(value) => handlePropChange('minHeight', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The minimum height of the section. Use CSS units (e.g., '100px')."
                    />
                </div>
                 <div style={styles.propertyItem}>
                    <TextInput
                        label="Max Height"
                        value={sectionData.maxHeight ?? ''}
                        onChange={(value) => handlePropChange('maxHeight', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The maximum height of the section. Use CSS units (e.g., '300px'). Leave empty for no limit."
                        disabled={sectionData.autoMaxHeight}
                    />
                </div>
                <div style={styles.propertyItem}>
                    <TextInput
                        label="Padding"
                        value={sectionData.padding ?? '0px'}
                        onChange={(value) => handlePropChange('padding', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The inner space of the section. Use CSS format (e.g., '10px' or '10px 20px')."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <TextInput
                        label="Margin"
                        value={sectionData.margin ?? '0'}
                        onChange={(value) => handlePropChange('margin', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The outer space of the section, for spacing between sections."
                    />
                </div>
            </InspectorGroup>

            <InspectorGroup title="Widget Sizing (Auto Height)">
                <div style={styles.propertyItem}>
                    <BooleanCheckbox
                        label="Auto Max Height"
                        value={sectionData.autoMaxHeight ?? false}
                        onChange={(value) => handlePropChange('autoMaxHeight', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="Automatically calculate Max Height based on the number of widgets in the tallest column and the 'Height per Widget' value below."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <NumberInput
                        label="Height per Widget (px)"
                        value={sectionData.widgetHeight ?? 50}
                        onChange={(value) => handlePropChange('widgetHeight', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The base height for each widget used in the 'Auto Max Height' calculation."
                        disabled={!sectionData.autoMaxHeight}
                    />
                </div>
            </InspectorGroup>

            <InspectorGroup title="Background">
                <div style={styles.propertyItem}>
                    <ColorPicker
                        label="Background Color"
                        value={sectionData.backgroundColor ?? 'transparent'}
                        onChange={(value) => handlePropChange('backgroundColor', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The background color for the entire section."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <TextInput
                        label="Image URL"
                        value={sectionData.backgroundImage ?? ''}
                        onChange={(value) => handlePropChange('backgroundImage', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="Set a background image from a URL. Example: https://picsum.photos/800/600"
                    />
                </div>
                <div style={styles.propertyItem}>
                    <SelectInput
                        label="Image Size"
                        value={sectionData.backgroundSize ?? 'cover'}
                        onChange={(value) => handlePropChange('backgroundSize', value)}
                        options={['cover', 'contain', 'auto']}
                        isHelpVisible={isHelpVisible}
                        helpText="How the background image should fit within the section."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <TextInput
                        label="Image Position"
                        value={sectionData.backgroundPosition ?? 'center'}
                        onChange={(value) => handlePropChange('backgroundPosition', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="Position of the background image (e.g., 'center', 'top right')."
                    />
                </div>
                 <div style={styles.propertyItem}>
                    <SelectInput
                        label="Image Repeat"
                        value={sectionData.backgroundRepeat ?? 'no-repeat'}
                        onChange={(value) => handlePropChange('backgroundRepeat', value)}
                        options={['no-repeat', 'repeat', 'repeat-x', 'repeat-y']}
                        isHelpVisible={isHelpVisible}
                        helpText="How the background image should repeat."
                    />
                </div>
            </InspectorGroup>

            <InspectorGroup title="Advanced">
                <div style={styles.propertyItem}>
                    <BooleanCheckbox
                        label="Collision Detection"
                        value={sectionData.enableCollisionDetection ?? false}
                        onChange={(value) => handlePropChange('enableCollisionDetection', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="Verhindert Überlappung mit anderen Widgets beim Drag & Drop"
                    />
                </div>
            </InspectorGroup>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    header: {
        margin: '0 0 1rem 0',
        color: '#eee',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontSize: '1rem'
    },
    propertyList: {
        backgroundColor: '#3a3a3a',
        borderRadius: '4px',
        padding: '0.75rem',
        border: '1px solid #4a4a4a',
    },
    propertyItem: {
        marginBottom: '0.5rem',
    },
};

export default SectionInspector;
