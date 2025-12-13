import React, { useState } from 'react';
import { SectionData, WidgetData } from './UIEditorPanel';
import NumberInput from './inputs/NumberInput';
import TextInput from './inputs/TextInput';
import UnitInput from './inputs/UnitInput';
import BooleanCheckbox from './inputs/BooleanCheckbox';
import ColorPicker from './inputs/ColorPicker';
import SelectInput from './inputs/SelectInput';
import NodeSelector from './inputs/NodeSelector';
import { TextStyleService } from '../services/TextStyleService';
import { EventBus } from '../ecs/EventBus';
import InspectorHelpTooltip from './InspectorHelpTooltip';
import { ExtendedPropertiesModal } from './modals/ExtendedPropertiesModal';

interface WidgetInspectorProps {
    widgetData: WidgetData;
    widgetDefinition: any;
    isHelpVisible: boolean;
    onSelectParentColumn: () => void;
    parentSectionData?: SectionData;
    columnId?: string; // FIX: columnId wird von RightSidebar bereitgestellt
}

const InspectorGroup: React.FC<{ title: string, children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(true);
    return (
        <div style={styles.groupContainer}>
            <button style={styles.groupHeaderButton} onClick={() => setIsOpen(!isOpen)}>
                <span style={{...styles.arrow, transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)'}}>►</span>
                {title}
            </button>
            {isOpen && <div style={styles.groupContent}>{children}</div>}
        </div>
    );
};

const WidgetInspector: React.FC<WidgetInspectorProps> = ({ widgetData, widgetDefinition, graph, isHelpVisible, onSelectParentColumn, parentSectionData, columnId }) => {
    const [isExtendedModalOpen, setIsExtendedModalOpen] = useState(false);

    const handlePropertyChange = (propName: string, value: any) => {
        const newProps = { ...widgetData.props, [propName]: value };
        EventBus.getInstance().publish('ui-widget:update-prop', {
            widgetId: widgetData.id, propName: 'props', value: newProps
        });
    };

    const handleStyleChange = (groupName: string, propName: string, propValue: any) => {
        const newGroupStyles = { ...(widgetData.styles?.[groupName] || {}), [propName]: propValue };
        let newStyles = { ...(widgetData.styles || {}), [groupName]: newGroupStyles };
        
        // PRESET AUTO-UPDATE: When textPreset changes, apply preset values to typography
        if (groupName === 'presets' && propName === 'textPreset' && propValue) {
            const preset = TextStyleService.findById(propValue);
            if (preset) {
                // Merge preset typography into styles (preset values override user values)
                newStyles = {
                    ...newStyles,
                    typography: {
                        ...(newStyles.typography || {}),
                        ...preset.typography
                    }
                };
            }
        }
        
        
        EventBus.getInstance().publish('ui-widget:update-prop', {
            widgetId: widgetData.id, propName: 'styles', value: newStyles
        });
    };
    


    const handleSelectParentSection = () => {
        if (parentSectionData) {
            EventBus.getInstance().publish('ui-element:selected', { type: 'section', data: parentSectionData });
        }
    };

    const handleSelectParentColumn = () => {
        // Column Selection mit columnId aus Props (von RightSidebar)
        if (columnId) {
            EventBus.getInstance().publish('ui-element:request-selection', { type: 'column', id: columnId });
        } else {
            // Fallback: onSelectParentColumn Callback verwenden
            onSelectParentColumn();
        }
    };


    const renderPropertyControl = (prop: any, isStyle: boolean = false, groupName: string = '') => {
        const key = prop.name;
        let value = isStyle 
            ? widgetData.styles?.[groupName]?.[key] ?? prop.defaultValue
            : widgetData.props[key] ?? prop.defaultValue;

        const onChange = isStyle 
            ? (newValue: any) => handleStyleChange(groupName, key, newValue)
            : (newValue: any) => handlePropertyChange(key, newValue);
        
        // GRADIENT STOP VISIBILITY: Hide stop3-5 properties wenn stopNEnabled = false
        if (groupName === 'textGradient' || groupName === 'backgroundGradient') {
            if (key === 'stop3Color' || key === 'stop3Position') {
                const enabledKey = 'stop3Enabled';
                const isEnabled = widgetData.styles?.[groupName]?.[enabledKey] ?? false;
                if (!isEnabled) return null; // Hide property
            }
            if (key === 'stop4Color' || key === 'stop4Position') {
                const enabledKey = 'stop4Enabled';
                const isEnabled = widgetData.styles?.[groupName]?.[enabledKey] ?? false;
                if (!isEnabled) return null;
            }
            if (key === 'stop5Color' || key === 'stop5Position') {
                const enabledKey = 'stop5Enabled';
                const isEnabled = widgetData.styles?.[groupName]?.[enabledKey] ?? false;
                if (!isEnabled) return null;
            }
        }
        
        let finalHelpText = prop.description;
        if (groupName === 'sizing' && key === 'height' && typeof value === 'string') {
            const widgetHeightPx = parseFloat(value);
            const sectionMaxHeightPx = parentSectionData?.maxHeight ? parseFloat(parentSectionData.maxHeight) : null;
            if (!isNaN(widgetHeightPx) && sectionMaxHeightPx && widgetHeightPx > sectionMaxHeightPx) {
                 finalHelpText += `\n\n⚠️ Warning: Widget height (${widgetHeightPx}px) exceeds section's max-height (${sectionMaxHeightPx}px).`;
            }
        }

        // Special handling for Node ID properties (dropdown selector with search)
        // Case-insensitive check: nodeId, nodeID, combinedNodeId, currentValueNodeId, etc.
        if (prop.type === 'string' && key.toLowerCase().endsWith('nodeid')) {
            // Get current nodeMode to determine visibility and filter
            const currentNodeMode = widgetData.props.nodeMode;
            
            // If widget has NO nodeMode property (simple node connection), always show NodeSelector
            if (!currentNodeMode) {
                return (
                    <NodeSelector
                        key={key}
                        label={prop.label || key}
                        value={value || ''}
                        onChange={onChange}
                        filterNodeTypes={undefined} // No filter for simple widgets
                        helpText={finalHelpText}
                        isHelpVisible={isHelpVisible}
                    />
                );
            }
            
            // For widgets WITH nodeMode (e.g., ProgressBar, PercentageDisplay):
            // Check if this property should be visible based on nodeMode
            const shouldShow = 
                (key === 'combinedNodeId' && currentNodeMode === 'combined') ||
                ((key === 'currentValueNodeId' || key === 'maxValueNodeId') && currentNodeMode === 'separate');
            
            // Don't render if not relevant for current mode
            if (!shouldShow) {
                return null;
            }

            // Filter nodes based on mode (optional, can be extended for type filtering)
            let filterNodeTypes: string[] | undefined;
            if (key === 'combinedNodeId') {
                // Combined mode expects CalculateStatNode
                filterNodeTypes = ['CalculateStatNode'];
            } else if (key === 'currentValueNodeId' || key === 'maxValueNodeId') {
                // Separate mode expects nodes that output numbers (could be any node with number output)
                // For now, no filter - user can select any node
                filterNodeTypes = undefined;
            }

            return (
                <NodeSelector
                    key={key}
                    label={prop.label || key}
                    value={value || ''}
                    onChange={onChange}
                    filterNodeTypes={filterNodeTypes}
                    helpText={finalHelpText}
                    isHelpVisible={isHelpVisible}
                />
            );
        }

        // READONLY CONDITIONAL EVALUATION
        let isReadOnly = false;
        let statusBadge: JSX.Element | null = null;
        if (prop.readonly) {
            const { when, equals, notEquals } = prop.readonly;
            const conditionValue = isStyle 
                ? widgetData.styles?.[groupName]?.[when]
                : widgetData.props[when];
            
            if (equals !== undefined) {
                isReadOnly = conditionValue === equals;
            } else if (notEquals !== undefined) {
                isReadOnly = conditionValue !== notEquals;
            }
            
            // Generate colored status badge
            if (isReadOnly) {
                statusBadge = <span style={{ color: '#f0ad4e', fontWeight: 'bold', marginLeft: '6px' }}>read-only</span>;
            } else {
                statusBadge = <span style={{ color: '#5cb85c', fontWeight: 'bold', marginLeft: '6px' }}>editable</span>;
            }
        }
        
        // DYNAMIC LABEL: Extract base label (remove conditional status text if present)
        let baseLabel = prop.label || key;
        if (baseLabel.includes('(✅ editable') || baseLabel.includes('(⚠️ read-only')) {
            baseLabel = baseLabel.split('(')[0].trim();
        }
        
        const commonProps = {
            label: baseLabel,
            value: value,
            onChange: onChange,
            isHelpVisible: isHelpVisible,
            helpText: finalHelpText,
            isReadOnly: isReadOnly,
            statusBadge: statusBadge, // NEW: Pass status badge as JSX element
        };
        
        // AUTO-DETECT Unit Properties: fontSize, padding, margin, width, height, etc.
        const unitPropertyNames = [
            'fontSize', 'lineHeight', 'letterSpacing', 'wordSpacing', 'textIndent',
            'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'padding',
            'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'margin',
            'borderWidth', 'borderRadius', 'textDecorationThickness',
            'boxShadowX', 'boxShadowY', 'boxShadowBlur', 'boxShadowSpread',
            'width', 'height', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight'
        ];
        
        switch (prop.type) {
            case 'number':
                return <NumberInput {...commonProps} disabled={isReadOnly} />;
            case 'string':
                // Wenn Property Name in unitPropertyNames → UnitInput verwenden
                if (unitPropertyNames.includes(key)) {
                    return <UnitInput {...commonProps} />;
                }
                return <TextInput {...commonProps} />;
            case 'boolean':
                return <BooleanCheckbox {...commonProps} />;
            case 'color':
                return <ColorPicker {...commonProps} />;
            case 'select':
                // Enable Font Preview für fontFamily Property
                const enableFontPreview = key === 'fontFamily';
                return <SelectInput {...commonProps} options={prop.options} optionLabels={prop.optionLabels} enableFontPreview={enableFontPreview} />;
            default:
                 return (
                    <div style={styles.readOnlyItem}>
                        <span>{prop.label}</span>
                        <span>Unsupported type: {prop.type}</span>
                    </div>
                 );
        }
    };
    
    const styleGroups = widgetDefinition.styles ? Object.entries(widgetDefinition.styles) : [];
    const sizingGroup = styleGroups.find(([groupName]) => groupName === 'sizing');
    
    // Extended Properties (werden im Modal angezeigt, NICHT hier!)
    const extendedCategories = ['textStyling', 'textTransform', 'textGradient', 'backgroundGradient', 'shadow'];
    const otherGroups = styleGroups.filter(([groupName]) => 
        groupName !== 'sizing' && !extendedCategories.includes(groupName)
    );


    return (
        <div>
            <div style={styles.header}>
                <div style={styles.headerTitle}>
                    <span style={styles.widgetName}>{widgetDefinition.name}</span>
                    <span style={styles.widgetId}>ID: {widgetData.id}</span>
                </div>

            </div>
            
             <div style={styles.columnEditContainer}>
                <button onClick={handleSelectParentSection} style={styles.columnEditButton}>
                    Edit Section Styles
                </button>
            </div>
            <div style={styles.columnEditContainer}>
                <button onClick={handleSelectParentColumn} style={styles.columnEditButton}>
                    Edit Column Styles
                </button>
            </div>

            {/* Extended Properties Modal Button */}
            <div style={styles.extendedButtonContainer}>
                <button 
                    onClick={() => setIsExtendedModalOpen(true)} 
                    style={styles.extendedButton}
                    title="Open Extended Properties (Text Shadow, Gradients, Box Shadow)"
                >
                    ⚙️ Extended (beta)
                </button>
            </div>

            {widgetDefinition.properties && widgetDefinition.properties.length > 0 && (
                 <InspectorGroup title="Properties">
                    {widgetDefinition.properties.map((prop: any) => (
                        <div key={prop.name} style={styles.propertyItem}>
                            {renderPropertyControl(prop)}
                        </div>
                    ))}
                </InspectorGroup>
            )}

            {sizingGroup && (
                <InspectorGroup key={sizingGroup[0]} title="Sizing">
                    {(sizingGroup[1] as any[]).map((prop: any) => (
                        <div key={prop.name} style={styles.propertyItem}>
                            {renderPropertyControl(prop, true, sizingGroup[0])}
                        </div>
                    ))}
                </InspectorGroup>
            )}

            {otherGroups.map(([groupName, props]: [string, any]) => (
                <InspectorGroup key={groupName} title={groupName.charAt(0).toUpperCase() + groupName.slice(1)}>
                     {props.map((prop: any) => (
                        <div key={prop.name} style={styles.propertyItem}>
                            {renderPropertyControl(prop, true, groupName)}
                        </div>
                    ))}
                </InspectorGroup>
            ))}

            {/* Extended Properties Modal */}
            <ExtendedPropertiesModal
                isOpen={isExtendedModalOpen}
                onClose={() => setIsExtendedModalOpen(false)}
                widgetId={widgetData.id}
                widgetStyles={widgetData.styles}
                onStyleChange={handleStyleChange}
            />


        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    header: {
        margin: '0 0 1rem 0',
        color: '#eee',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontSize: '1rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    deleteIcon: {
        background: '#7a2d2d',
        border: '1px solid #9e2b25',
        color: 'white',
        cursor: 'pointer',
        borderRadius: '50%',
        width: '24px',
        height: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '20px',
        lineHeight: '20px',
        padding: 0,
    },
    columnEditContainer: {
        marginBottom: '1rem',
    },
    columnEditButton: {
        width: '100%',
        backgroundColor: '#4a4a4a',
        color: '#eee',
        border: '1px solid #666',
        padding: '0.5rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.85rem',
        textAlign: 'center',
    },
    extendedButtonContainer: {
        marginBottom: '1rem',
    },
    extendedButton: {
        width: '100%',
        backgroundColor: '#2d4a7a',
        color: '#ffffff',
        border: '1px solid #3c5a8a',
        padding: '0.6rem',
        borderRadius: '4px',
        cursor: 'pointer',
        fontSize: '0.9rem',
        fontWeight: 'bold',
        textAlign: 'center',
        transition: 'background-color 0.2s',
    },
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
    propertyItem: {
        marginBottom: '0.5rem',
    },
    readOnlyItem: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: '#999',
    },
};

export default WidgetInspector;

