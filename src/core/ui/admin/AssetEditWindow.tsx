import React, { useState, useRef, useEffect } from 'react';
import { Module } from '../../data/types';
import './admin-styles.css';

interface AssetEditWindowProps {
    asset: Module;
    isOpen: boolean;
    onClose: () => void;
    onSave: (asset: Module) => Promise<void>;
    editorVisibility: {
        scene: boolean;
        'ui-editor': boolean;
        'logic-graph': boolean;
        windows: boolean;
    };
    onEditorVisibilityChange: (editor: string, enabled: boolean) => void;
    lastSaveTime: number; // Timestamp des letzten Speichervorgangs
}

const AssetEditWindow: React.FC<AssetEditWindowProps> = ({
    asset,
    isOpen,
    onClose,
    onSave,
    editorVisibility,
    onEditorVisibilityChange,
    lastSaveTime,
}) => {
    const [position, setPosition] = useState({ x: 150, y: 100 });
    const [size, setSize] = useState({ width: 700, height: 500 });
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [cooldownRemaining, setCooldownRemaining] = useState(0);
    
    const dragOffset = useRef({ x: 0, y: 0 });
    const resizeStart = useRef({ x: 0, y: 0, width: 0, height: 0 });
    const windowRef = useRef<HTMLDivElement>(null);

    const [formData, setFormData] = useState<Module>(asset);

    // Cooldown-Timer
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            const elapsed = (now - lastSaveTime) / 1000; // Sekunden seit letztem Save
            const remaining = Math.max(0, 30 - elapsed);
            setCooldownRemaining(Math.ceil(remaining));
        }, 100); // Alle 100ms aktualisieren für flüssige Anzeige

        return () => clearInterval(interval);
    }, [lastSaveTime]);

    useEffect(() => {
        setFormData(asset);
    }, [asset]);

    useEffect(() => {
        if (isOpen && windowRef.current) {
            const { innerWidth, innerHeight } = window;
            setPosition({
                x: (innerWidth - size.width) / 2,
                y: (innerHeight - size.height) / 3,
            });
        }
    }, [isOpen]);

    const handleMouseDownDrag = (e: React.MouseEvent) => {
        if (!windowRef.current) return;
        setIsDragging(true);
        const rect = windowRef.current.getBoundingClientRect();
        dragOffset.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        };
        e.preventDefault();
    };

    const handleMouseDownResize = (e: React.MouseEvent) => {
        setIsResizing(true);
        resizeStart.current = {
            x: e.clientX,
            y: e.clientY,
            width: size.width,
            height: size.height,
        };
        e.preventDefault();
        e.stopPropagation();
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragOffset.current.x,
                    y: e.clientY - dragOffset.current.y,
                });
            } else if (isResizing) {
                const deltaX = e.clientX - resizeStart.current.x;
                const deltaY = e.clientY - resizeStart.current.y;
                setSize({
                    width: Math.max(500, resizeStart.current.width + deltaX),
                    height: Math.max(400, resizeStart.current.height + deltaY),
                });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            setIsResizing(false);
        };

        if (isDragging || isResizing) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing]);

    const handleInputChange = (field: keyof Module, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave(formData);
            onClose();
        } catch (error) {
            console.error('Fehler beim Speichern:', error);
            alert('Fehler beim Speichern des Assets');
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    const isCooldownActive = cooldownRemaining > 0;

    return (
        <div id="asset-edit-backdrop" style={styles.backdrop}>
            <div
                id={`asset-edit-window-${asset.id}`}
                ref={windowRef}
                style={{
                    ...styles.windowContainer,
                    left: position.x,
                    top: position.y,
                    width: size.width,
                    height: size.height,
                }}
            >
                <div id="asset-edit-titlebar" style={styles.titleBar}>
                    <div id="asset-edit-drag-handle" style={styles.dragHandle} onMouseDown={handleMouseDownDrag}>
                        <h3 id="asset-edit-title" style={styles.title}>Asset bearbeiten: {asset.name}</h3>
                    </div>
                    <button id="asset-edit-close-btn" onClick={onClose} style={styles.closeButton}>
                        &times;
                    </button>
                </div>

                <div id="asset-edit-content" style={styles.content}>
                    <div id="asset-edit-name-group" style={styles.formGroup}>
                        <label id="asset-edit-name-label" style={styles.label}>Name</label>
                        <input
                            id="asset-edit-name-input"
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleInputChange('name', e.target.value)}
                            style={styles.input}
                        />
                    </div>

                    <div id="asset-edit-version-group" style={styles.formGroup}>
                        <label id="asset-edit-version-label" style={styles.label}>Version</label>
                        <input
                            id="asset-edit-version-input"
                            type="text"
                            value={formData.version}
                            onChange={(e) => handleInputChange('version', e.target.value)}
                            style={styles.input}
                        />
                    </div>

                    <div id="asset-edit-description-group" style={styles.formGroup}>
                        <label id="asset-edit-description-label" style={styles.label}>Beschreibung</label>
                        <textarea
                            id="asset-edit-description-textarea"
                            value={formData.description}
                            onChange={(e) => handleInputChange('description', e.target.value)}
                            style={styles.textarea}
                            rows={3}
                        />
                    </div>

                    <div id="asset-edit-active-group" style={styles.formGroup}>
                        <label id="asset-edit-active-label" style={styles.label}>
                            <input
                                id="asset-edit-active-checkbox"
                                type="checkbox"
                                checked={formData.isActive}
                                onChange={(e) => handleInputChange('isActive', e.target.checked)}
                                style={styles.checkbox}
                            />
                            Aktiv
                        </label>
                    </div>

                    <div id="asset-edit-separator" style={styles.separator} />

                    <div id="asset-edit-editors-group" style={styles.formGroup}>
                        <h4 id="asset-edit-editors-title" style={styles.sectionTitle}>Verfügbare Editoren</h4>
                        <div id="asset-edit-editors-grid" style={styles.editorGrid}>
                            {['scene', 'ui-editor', 'logic-graph', 'windows'].map(editor => (
                                <label key={editor} id={`asset-edit-editor-${editor}`} style={styles.editorLabel}>
                                    <input
                                        id={`asset-edit-editor-checkbox-${editor}`}
                                        type="checkbox"
                                        checked={editorVisibility[editor as keyof typeof editorVisibility]}
                                        onChange={(e) => onEditorVisibilityChange(editor, e.target.checked)}
                                        style={styles.checkbox}
                                    />
                                    {editor === 'ui-editor' ? 'UI Editor' :
                                     editor === 'logic-graph' ? 'Logic Graph' :
                                     editor.charAt(0).toUpperCase() + editor.slice(1)}
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                <div id="asset-edit-footer" style={styles.footer}>
                    <button id="asset-edit-cancel-btn" onClick={onClose} style={styles.cancelButton}>
                        Abbrechen
                    </button>
                    <button 
                        id="asset-edit-save-btn"
                        onClick={handleSave} 
                        style={{
                            ...styles.saveButton,
                            ...(isCooldownActive || isSaving ? styles.saveButtonDisabled : {})
                        }} 
                        disabled={isSaving || isCooldownActive}
                    >
                        {isSaving ? 'Speichert...' : isCooldownActive ? `Warten (${cooldownRemaining}s)` : 'Speichern'}
                    </button>
                </div>

                <div id="asset-edit-resize-handle" style={styles.resizeHandle} onMouseDown={handleMouseDownResize} />
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    backdrop: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 10002,
        pointerEvents: 'auto',
    },
    windowContainer: {
        position: 'fixed',
        backgroundColor: '#252526',
        border: '1px solid #444',
        borderRadius: '8px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 10003,
        minWidth: '500px',
        minHeight: '400px',
    },
    titleBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        backgroundColor: '#333333',
        borderBottom: '1px solid #444',
        borderTopLeftRadius: '8px',
        borderTopRightRadius: '8px',
        flexShrink: 0,
    },
    dragHandle: {
        flex: 1,
        cursor: 'move',
        userSelect: 'none',
    },
    title: {
        margin: 0,
        fontSize: '1rem',
        color: '#eee',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        cursor: 'pointer',
        fontSize: '1.75rem',
        lineHeight: 1,
        padding: '0 0.5rem',
    },
    content: {
        flex: 1,
        overflow: 'auto',
        padding: '1.5rem',
    },
    formGroup: {
        marginBottom: '1.25rem',
    },
    label: {
        display: 'block',
        marginBottom: '0.5rem',
        color: '#ccc',
        fontSize: '0.9rem',
    },
    input: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.9rem',
        boxSizing: 'border-box',
    },
    textarea: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.9rem',
        boxSizing: 'border-box',
        fontFamily: 'inherit',
        resize: 'vertical',
    },
    checkbox: {
        marginRight: '0.5rem',
        cursor: 'pointer',
    },
    separator: {
        height: '1px',
        backgroundColor: '#444',
        margin: '1.5rem 0',
    },
    sectionTitle: {
        margin: '0 0 1rem 0',
        color: '#eee',
        fontSize: '0.95rem',
    },
    editorGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '0.75rem',
    },
    editorLabel: {
        display: 'flex',
        alignItems: 'center',
        color: '#ccc',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    footer: {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem',
        padding: '1rem 1.5rem',
        borderTop: '1px solid #444',
        flexShrink: 0,
    },
    cancelButton: {
        padding: '0.5rem 1.25rem',
        backgroundColor: '#555',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    saveButton: {
        padding: '0.5rem 1.25rem',
        backgroundColor: '#007acc',
        border: '1px solid #005a99',
        borderRadius: '4px',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    saveButtonDisabled: {
        backgroundColor: '#555',
        borderColor: '#444',
        cursor: 'not-allowed',
        opacity: 0.6,
    },
    resizeHandle: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: '20px',
        height: '20px',
        cursor: 'nwse-resize',
        background: 'linear-gradient(135deg, transparent 50%, #666 50%)',
        borderBottomRightRadius: '8px',
    },
};

export default AssetEditWindow;
