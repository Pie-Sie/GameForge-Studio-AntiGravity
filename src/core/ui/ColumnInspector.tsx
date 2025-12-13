import React from 'react';
import { ColumnData } from './UIEditorPanel';
import ColorPicker from './inputs/ColorPicker';
import TextInput from './inputs/TextInput';
import NumberInput from './inputs/NumberInput';
import SelectInput from './inputs/SelectInput';
import { EventBus } from '../ecs/EventBus';
import BooleanCheckbox from './inputs/BooleanCheckbox';

interface ColumnInspectorProps {
    columnData: ColumnData;
    isHelpVisible: boolean;
}

const ColumnInspector: React.FC<ColumnInspectorProps> = ({ columnData, isHelpVisible }) => {

    const handleStyleChange = (propName: string, value: any) => {
        EventBus.getInstance().publish('ui-column:update-prop', { columnId: columnData.id, propName, value });
    };

    return (
        <div>
            <h5 style={styles.header}>Column Properties</h5>
            <div style={styles.propertyList}>
                <div style={styles.propertyItem}>
                    <ColorPicker
                        label="Background Color"
                        value={columnData.styles?.backgroundColor ?? 'transparent'}
                        onChange={(value) => handleStyleChange('backgroundColor', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The background color of this specific column."
                    />
                </div>
                            <h5 style={styles.subHeader}>Advanced</h5>
                            <div style={styles.propertyList}>
                                <div style={styles.propertyItem}>
                                    <BooleanCheckbox
                                        label="Collision Detection"
                                        value={columnData.enableCollisionDetection ?? false}
                                        onChange={(value) => handleStyleChange('enableCollisionDetection', value)}
                                        isHelpVisible={isHelpVisible}
                                        helpText="Verhindert Überlappung mit anderen Widgets beim Drag & Drop"
                                    />
                                </div>
                            </div>
                 <div style={styles.propertyItem}>
                    <TextInput
                        label="Padding"
                        value={columnData.styles?.padding ?? '0px'}
                        onChange={(value) => handleStyleChange('padding', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The inner space of the column. Use CSS format (e.g., '10px')."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <NumberInput
                        label="Widget Gap (px)"
                        value={columnData.styles?.rowGap ?? 0}
                        onChange={(value) => handleStyleChange('rowGap', value)}
                        isHelpVisible={isHelpVisible}
                        helpText="The vertical space between widgets inside this column."
                    />
                </div>
                 <div style={styles.propertyItem}>
                    <SelectInput
                        label="Horizontal Align"
                        value={columnData.styles?.alignItems ?? 'stretch'}
                        onChange={(value) => handleStyleChange('alignItems', value)}
                        options={['stretch', 'flex-start', 'center', 'flex-end']}
                        isHelpVisible={isHelpVisible}
                        helpText="Horizontally align widgets in this column. 'Stretch' makes them fill the width."
                    />
                </div>
                <div style={styles.propertyItem}>
                    <SelectInput
                        label="Vertical Align"
                        value={(columnData.styles as any)?.justifyContent ?? 'flex-start'}
                        onChange={(value) => handleStyleChange('justifyContent', value)}
                        options={['flex-start', 'center', 'flex-end', 'space-between', 'space-around']}
                        isHelpVisible={isHelpVisible}
                        helpText="Vertically align and distribute widgets within the column."
                    />
                </div>
            </div>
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
        subHeader: {
            margin: '1rem 0 0.5rem 0',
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

export default ColumnInspector;
