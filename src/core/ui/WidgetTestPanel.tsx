/**
 * Widget Test Panel
 * 
 * Dedicated UI for testing widgets in isolation with:
 * - Live prop editor
 * - State inspector
 * - EventBus monitor
 * - Visual preview
 * 
 * Access via: Main Menu → Windows → Widget Test Panel
 */

import React, { useState } from 'react';
import { WidgetRegistry } from '../services/WidgetRegistry';

interface WidgetTestPanelProps {}

const WidgetTestPanel: React.FC<WidgetTestPanelProps> = () => {
    const [selectedWidgetId, setSelectedWidgetId] = useState<string>('percentage-display');
    const [testProps, setTestProps] = useState<any>({
        nodeMode: 'manual',
        currentValue: 75,
        minValue: 0,
        maxValue: 100,
        prefix: 'HP: ',
        suffix: '%',
        decimals: 1
    });
    const [testStyles, setTestStyles] = useState<any>({
        sizing: { width: 'auto', height: 'auto' },
        typography: { fontSize: 16, fontWeight: 'normal', color: '#ffffff' },
        alignment: { textAlign: 'left' },
        spacing: { padding: '4px 8px', margin: '0px' },
        background: { backgroundColor: 'transparent' },
        borders: { borderRadius: '0px', border: 'none' }
    });

    const manifests = WidgetRegistry.getAllManifests();
    const WidgetComponent = WidgetRegistry.get(selectedWidgetId);
    const widgetDef = manifests.find(w => w.id === selectedWidgetId);

    const handlePropChange = (propName: string, value: any) => {
        setTestProps({ ...testProps, [propName]: value });
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.title}>Widget Test Panel</h2>
                <select 
                    value={selectedWidgetId} 
                    onChange={(e) => setSelectedWidgetId(e.target.value)}
                    style={styles.select}
                >
                    {manifests
                        .filter(w => WidgetRegistry.has(w.id))
                        .map(w => (
                            <option key={w.id} value={w.id}>{w.name}</option>
                        ))
                    }
                </select>
            </div>

            <div style={styles.content}>
                {/* Left: Props Editor */}
                <div style={styles.propsPanel}>
                    <h3 style={styles.sectionTitle}>Properties</h3>
                    <div style={styles.propsGrid}>
                        {widgetDef?.properties.map(prop => (
                            <div key={prop.name} style={styles.propRow}>
                                <label style={styles.label}>{prop.label || prop.name}</label>
                                {renderPropInput(prop, testProps[prop.name], (val) => handlePropChange(prop.name, val))}
                            </div>
                        ))}
                    </div>

                    <h3 style={styles.sectionTitle}>Current State</h3>
                    <pre style={styles.stateDisplay}>
                        {JSON.stringify({ props: testProps, styles: testStyles }, null, 2)}
                    </pre>
                </div>

                {/* Right: Visual Preview */}
                <div style={styles.previewPanel}>
                    <h3 style={styles.sectionTitle}>Live Preview</h3>
                    <div style={styles.previewArea}>
                        {WidgetComponent ? (
                            <WidgetComponent 
                                id={`test-${selectedWidgetId}`}
                                {...testProps}
                                styles={testStyles}
                            />
                        ) : (
                            <div style={styles.error}>Widget component not found in registry</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

function renderPropInput(prop: any, value: any, onChange: (val: any) => void) {
    switch (prop.type) {
        case 'string':
            return <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} style={styles.input} />;
        case 'number':
            return <input type="number" value={value || 0} onChange={(e) => onChange(Number(e.target.value))} style={styles.input} />;
        case 'boolean':
            return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} style={styles.checkbox} />;
        case 'select':
            return (
                <select value={value || prop.defaultValue} onChange={(e) => onChange(e.target.value)} style={styles.select}>
                    {prop.options?.map((opt: string, idx: number) => (
                        <option key={opt} value={opt}>{prop.optionLabels?.[idx] || opt}</option>
                    ))}
                </select>
            );
        case 'color':
            return <input type="color" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} style={styles.colorInput} />;
        default:
            return <input type="text" value={String(value || '')} onChange={(e) => onChange(e.target.value)} style={styles.input} />;
    }
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#1e1e1e',
        color: '#e0e0e0',
        overflow: 'hidden'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        borderBottom: '1px solid #444',
        backgroundColor: '#252526'
    },
    title: {
        margin: 0,
        fontSize: '1.2rem',
        fontWeight: 'bold'
    },
    content: {
        display: 'flex',
        flex: 1,
        overflow: 'hidden'
    },
    propsPanel: {
        flex: 1,
        padding: '1rem',
        borderRight: '1px solid #444',
        overflowY: 'auto'
    },
    previewPanel: {
        flex: 1,
        padding: '1rem',
        overflowY: 'auto'
    },
    sectionTitle: {
        fontSize: '1rem',
        fontWeight: 'bold',
        marginBottom: '0.75rem',
        color: '#4ec9b0'
    },
    propsGrid: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        marginBottom: '1.5rem'
    },
    propRow: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem'
    },
    label: {
        fontSize: '0.85rem',
        color: '#9cdcfe'
    },
    input: {
        padding: '0.5rem',
        backgroundColor: '#3c3c3c',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '0.9rem'
    },
    select: {
        padding: '0.5rem',
        backgroundColor: '#3c3c3c',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '0.9rem'
    },
    checkbox: {
        width: '20px',
        height: '20px'
    },
    colorInput: {
        padding: '0.25rem',
        backgroundColor: '#3c3c3c',
        border: '1px solid #555',
        borderRadius: '4px',
        width: '60px',
        height: '40px'
    },
    stateDisplay: {
        backgroundColor: '#0e0e0e',
        padding: '1rem',
        borderRadius: '4px',
        fontSize: '0.85rem',
        color: '#ce9178',
        overflowX: 'auto',
        border: '1px solid #444'
    },
    previewArea: {
        backgroundColor: '#2d2d30',
        padding: '2rem',
        borderRadius: '4px',
        minHeight: '300px',
        border: '1px solid #444'
    },
    error: {
        color: '#f48771',
        fontSize: '0.9rem'
    }
};

export default WidgetTestPanel;
