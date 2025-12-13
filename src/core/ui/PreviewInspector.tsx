import React from 'react';
import DatabaseFieldsPanel from './database/DatabaseFieldsPanel';

interface PreviewInspectorProps {
    item: any;
    type: 'template' | 'node' | 'library-widget' | 'custom-design';
}

// Readonly Preview Inspector (Superadmin edit section removed and migrated to Admin Widgets Panel)
const PreviewInspector: React.FC<PreviewInspectorProps> = ({ item, type }) => {
    if (!item) return null;

    let headerText = '';
    if (type === 'template') headerText = 'Template Preview';
    else if (type === 'node') headerText = 'Node Preview';
    else if (type === 'custom-design') headerText = 'Custom Design Preview';
    else headerText = 'Widget Preview';

    return (
        <div style={styles.container}>
            <h5 style={styles.header}>{headerText}: {item.name}</h5>
            <div style={styles.content}>
                {item.description && <p style={styles.description}>{item.description}</p>}

                {(type === 'node' || type === 'library-widget') && item.category && (
                    <div style={styles.propertyItem}>
                        <span style={styles.propertyName}>Category:</span>
                        <span style={styles.propertyValue}>{item.category}</span>
                    </div>
                )}

                {type === 'library-widget' && item.type && (
                    <div style={styles.propertyItem}>
                        <span style={styles.propertyName}>Type:</span>
                        <span style={styles.propertyValue}>{item.type}</span>
                    </div>
                )}

                {item.id && (
                    <div style={styles.propertyItem}>
                        <span style={styles.propertyName}>ID:</span>
                        <span style={styles.propertyValue}>{item.id}</span>
                    </div>
                )}

                {/* Database Fields Section for Nodes (Phase 1.5.10.5) */}
                {type === 'node' && item.id && (
                    <DatabaseFieldsPanel nodeId={item.id} nodeName={item.name} />
                )}

                {/* Custom Design specific metadata */}
                {type === 'custom-design' && (
                    <>
                        {item.displayMode && (
                            <div style={styles.propertyItem}>
                                <span style={styles.propertyName}>Display Mode:</span>
                                <span style={styles.propertyValue}>{item.displayMode}</span>
                            </div>
                        )}
                        {item.metadata?.targetDevices && (
                            <div style={styles.propertyItem}>
                                <span style={styles.propertyName}>Devices:</span>
                                <span style={styles.propertyValue}>{item.metadata.targetDevices.join(', ')}</span>
                            </div>
                        )}
                        {item.metadata?.orientation && (
                            <div style={styles.propertyItem}>
                                <span style={styles.propertyName}>Orientation:</span>
                                <span style={styles.propertyValue}>{item.metadata.orientation}</span>
                            </div>
                        )}
                        {item.previewImageUrl && (
                            <div style={styles.imagePreviewContainer}>
                                <img
                                    src={item.previewImageUrl}
                                    alt="Preview"
                                    style={styles.imagePreview}
                                    onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.style.display = 'none';
                                        const parent = target.parentElement;
                                        if (parent && !parent.querySelector('.error-msg')) {
                                            const msg = document.createElement('div');
                                            msg.className = 'error-msg';
                                            msg.textContent = '⚠️ Bild konnte nicht geladen werden';
                                            msg.style.cssText = 'color: #ff9800; font-size: 0.75rem; padding: 0.5rem; text-align: center;';
                                            parent.appendChild(msg);
                                        }
                                    }}
                                />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        color: '#ccc',
    },
    header: {
        margin: '0 0 1rem 0',
        color: '#eee',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
        fontSize: '1rem'
    },
    content: {
        backgroundColor: '#3a3a3a',
        borderRadius: '4px',
        padding: '1rem',
        border: '1px solid #4a4a4a',
    },
    description: {
        margin: '0 0 1rem 0',
        fontSize: '0.9rem',
        color: '#bbb',
        fontStyle: 'italic',
    },
    propertyItem: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.85rem',
        backgroundColor: '#4a4a4a',
        padding: '0.5rem',
        borderRadius: '3px',
        marginBottom: '0.5rem'
    },
    propertyName: {
        color: '#ccc',
        fontWeight: 'bold',
    },
    propertyValue: {
        color: '#eee',
        fontFamily: 'monospace',
    },
    imagePreviewContainer: {
        marginTop: '0.5rem',
        background: '#1e1e1e',
        padding: '0.5rem',
        border: '1px solid #444',
        borderRadius: '4px',
        textAlign: 'center' as const,
        maxHeight: '160px',
        overflow: 'auto'
    },
    imagePreview: {
        maxWidth: '100%',
        maxHeight: '140px',
        objectFit: 'contain' as const,
        borderRadius: '3px'
    }
};

export default PreviewInspector;
