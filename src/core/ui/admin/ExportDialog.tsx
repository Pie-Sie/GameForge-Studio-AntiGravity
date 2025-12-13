import React, { useState, useEffect } from 'react';
import { WidgetExportService, WidgetExportMeta } from '../../services/WidgetExportService';
import type { WindowDesign } from '../../project/IProject';

interface ExportDialogProps {
    isOpen: boolean;
    onClose: () => void;
    design: WindowDesign | null;
    defaultName?: string;
    defaultAuthor?: string;
}

const styles: { [k: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10050
    },
    modal: {
        backgroundColor: '#2b2b2b', color: '#eee', border: '1px solid #444', borderRadius: 6, padding: '1rem', width: 420
    },
    label: { display: 'block', fontSize: '0.85rem', color: '#ccc', marginTop: '0.5rem', marginBottom: '0.25rem' },
    input: { 
        width: '100%', 
        background: '#1e1e1e', 
        border: '1px solid #444', 
        color: '#eee', 
        padding: '0.5rem', 
        borderRadius: 4,
        fontSize: '0.9rem',
        outline: 'none',
        transition: 'border-color 0.2s'
    },
    select: { 
        width: '100%', 
        background: '#1e1e1e', 
        border: '1px solid #444', 
        color: '#eee', 
        padding: '0.5rem', 
        borderRadius: 4,
        fontSize: '0.9rem',
        outline: 'none',
        cursor: 'pointer'
    },
    textarea: { 
        width: '100%', 
        height: 120, 
        background: '#1e1e1e', 
        border: '1px solid #444', 
        color: '#eee', 
        padding: '0.5rem', 
        borderRadius: 4,
        fontSize: '0.9rem',
        fontFamily: 'inherit',
        resize: 'vertical',
        outline: 'none',
        lineHeight: '1.5'
    },
    actions: { marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' },
    btn: { background: '#4a4a4a', border: '1px solid #666', color: '#eee', padding: '0.35rem 0.8rem', borderRadius: 3, cursor: 'pointer' },
    btnPrimary: { background: '#2d5b8a', border: '1px solid #336b9f', color: '#fff' }
};

const ExportDialog: React.FC<ExportDialogProps> = ({ isOpen, onClose, design, defaultName = 'CustomWidget', defaultAuthor = 'TemplateAdmin' }) => {
    const [name, setName] = useState(defaultName);
    const [version, setVersion] = useState('1.0.0');
    const [author, setAuthor] = useState(defaultAuthor);
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('UI Elements');
    const [displayMode, setDisplayMode] = useState<'window' | 'popup-hover' | 'inline'>('window');

    useEffect(() => {
        if (isOpen) {
            setName(defaultName);
        }
    }, [isOpen, defaultName]);

    if (!isOpen) return null;

    const handleExport = async () => {
        if (!design) return;
        const meta: WidgetExportMeta = {
            type: 'custom-widget',
            name: name || defaultName,
            version,
            author,
            description,
            category,
            displayMode,
            dependencies: [],
            createdAt: new Date().toISOString()
        };
        WidgetExportService.getInstance().exportDesignZip({ design, meta, readme: `# ${name}\n\n${description}\n` });
        onClose();
    };

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                <h4 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#fff' }}>Export Custom Widget</h4>
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Name</span>
                    <span style={{ color: '#888', fontSize: '0.75rem', marginLeft: '0.5rem' }}>(Widget identifier)</span>
                </label>
                <input 
                    style={{...styles.input, marginBottom: '0.75rem'}} 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. CharacterStatsPanel" 
                />
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Version</span>
                </label>
                <input 
                    style={{...styles.input, marginBottom: '0.75rem'}} 
                    value={version} 
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.0.0" 
                />
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Author</span>
                </label>
                <input 
                    style={{...styles.input, marginBottom: '0.75rem'}} 
                    value={author} 
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Your name or username" 
                />
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Category</span>
                    <span style={{ color: '#888', fontSize: '0.75rem', marginLeft: '0.5rem' }}>(for organization)</span>
                </label>
                <input 
                    style={{...styles.input, marginBottom: '0.75rem'}} 
                    value={category} 
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. UI Elements, Layout, Custom" 
                />
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Display Mode</span>
                    <span style={{ color: '#888', fontSize: '0.75rem', marginLeft: '0.5rem', fontStyle: 'italic' }}>
                        (window = standalone | popup-hover = on-demand | inline = embedded)
                    </span>
                </label>
                <select 
                    style={{...styles.select, marginBottom: '0.75rem'}} 
                    value={displayMode} 
                    onChange={(e) => setDisplayMode(e.target.value as any)}
                >
                    <option value="window">Window (Standalone Window)</option>
                    <option value="popup-hover">Popup-Hover (On-Demand Overlay)</option>
                    <option value="inline">Inline (Embedded Component)</option>
                </select>
                
                <label style={styles.label}>
                    <span style={{ fontWeight: 500 }}>Description</span>
                    <span style={{ color: '#888', fontSize: '0.75rem', marginLeft: '0.5rem' }}>(optional, for documentation)</span>
                </label>
                <textarea 
                    style={{...styles.textarea, marginBottom: '0.75rem'}} 
                    value={description} 
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this widget does and how to use it..."
                />
                <div style={styles.actions}>
                    <button style={styles.btn} onClick={onClose}>Cancel</button>
                    <button style={{ ...styles.btn, ...styles.btnPrimary }} onClick={handleExport}>Export</button>
                </div>
            </div>
        </div>
    );
};

export default ExportDialog;
