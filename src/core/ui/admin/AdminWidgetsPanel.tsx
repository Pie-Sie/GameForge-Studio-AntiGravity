/**
 * AdminWidgetsPanel
 * DATAFLOW DEBUG: admin-widgets-panel
 */
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { DataflowServiceRegistry } from './dataflow-debugging/DataflowServiceRegistry';

// ============================================
// MODULE-LEVEL DATAFLOW DEBUG REGISTRATION
// Registriert Callback SOFORT beim Import (nicht erst bei Component Mount)
// ============================================
DataflowServiceRegistry.registerTriggerCallback('admin-widgets-panel', () => {
    console.log('[AdminWidgetsPanel] 🎯 MODULE-LEVEL TRIGGERED');
});

// WidgetManifestService not needed - widgets loaded from Appwrite DB
import WindowDefinitionService from '../../services/WindowDefinitionService';
import { dataService } from '../../data/dataService';
import { AssetImportPanel } from './AssetImportPanel';

// Editor types for visibility settings
type EditorType = 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows';

const ALL_EDITORS: { id: EditorType; label: string }[] = [
    { id: 'scene', label: 'Scene' },
    { id: 'ui-editor', label: 'UI Editor' },
    { id: 'logic-graph', label: 'Logic Graph' },
    { id: 'layers', label: 'Layers' },
    { id: 'windows', label: 'Windows' },
];

interface WidgetEntry {
    id: string;
    dbId?: string; // Original database UUID for DB updates
    name: string;
    type: 'widget' | 'node' | 'custom-design';
    category: string;
    displayMode?: string;
    tileTitle?: string;
    listTitle?: string;
    previewImageUrl?: string;
    targetDevices?: string;
    orientation?: string;
    visibleInEditors?: EditorType[]; // NEW: Which editors show this widget
    isEditing?: boolean;
}

interface AdminWidgetsPanelProps {
    projectId?: string;
}

const AdminWidgetsPanel: React.FC<AdminWidgetsPanelProps> = ({ projectId = 'default-project' }) => {
    const [entries, setEntries] = useState<WidgetEntry[]>([]);
    const [rawSearch, setRawSearch] = useState<string>('');
    const [isImportVisible, setIsImportVisible] = useState<boolean>(false);
    const [deleteConfirmation, setDeleteConfirmation] = useState<{ id: string; name: string } | null>(null);
    const [deleteInputValue, setDeleteInputValue] = useState('');
    const [loading, setLoading] = useState(true);

    // Dataflow Debug: Trigger Callback Registration
    const triggerRegistered = useRef(false);
    useEffect(() => {
        if (triggerRegistered.current) return;
        triggerRegistered.current = true;
        
        DataflowServiceRegistry.registerTriggerCallback('admin-widgets-panel', () => {
            console.log('[AdminWidgetsPanel] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                projectId,
                entryCount: entries.length,
                loading,
                isImportVisible
            });
        });
    }, []);

    useEffect(() => {
        loadAllEntries();
    }, [projectId]);

    const loadAllEntries = async () => {
        setLoading(true);
        try {
            const windowDefService = WindowDefinitionService.getInstance();

            // Load widgets from Appwrite database (not local manifest)
            const dbWidgets = await dataService.getAll<any>('WIDGETS');
            
            // De-duplicate widgets by name (keep first occurrence)
            const seenNames = new Set<string>();
            const uniqueWidgets = dbWidgets.filter((w: any) => {
                if (seenNames.has(w.name)) {
                    console.warn(`[AdminWidgetsPanel] Duplicate widget skipped: "${w.name}" (ID: ${w.id})`);
                    return false;
                }
                seenNames.add(w.name);
                return true;
            });
            
            if (dbWidgets.length !== uniqueWidgets.length) {
                console.warn(`[AdminWidgetsPanel] ⚠️ Found ${dbWidgets.length - uniqueWidgets.length} duplicate widgets in database!`);
            }
            
            const widgetEntries: WidgetEntry[] = uniqueWidgets.map((w: any) => ({
                id: w.id,
                dbId: w.id, // Store original DB UUID
                name: w.name,
                type: 'widget' as const,
                category: w.category || 'Uncategorized',
                tileTitle: w.tileTitle || w.name,
                listTitle: w.listTitle || w.name,
                previewImageUrl: w.previewImageUrl || '',
                targetDevices: 'all',
                orientation: 'all',
                visibleInEditors: w.visibleInEditors || ['ui-editor'], // Default: UI Editor only
                isEditing: false
            }));

            // Load nodes (from node-manifest.json or registry if exists)
            // For now, placeholder - extend with actual node loading
            const nodeEntries: WidgetEntry[] = [];

            // Load custom designs from WindowDefinitionService
            const customDesigns = await windowDefService.listFull(projectId);
            const designEntries: WidgetEntry[] = customDesigns.map(d => ({
                id: d.id,
                name: d.name,
                type: 'custom-design' as const,
                category: 'Custom Designs',
                displayMode: d.displayMode || 'function',
                tileTitle: d.name,
                listTitle: d.name,
                previewImageUrl: d.previewImageUrl || '',
                targetDevices: d.metadata?.targetDevices?.join(', ') || 'all',
                orientation: d.metadata?.orientation || 'all',
                visibleInEditors: (d as any).visibleInEditors || ['ui-editor', 'windows'], // Default for designs
                isEditing: false
            }));

            setEntries([...widgetEntries, ...nodeEntries, ...designEntries]);
        } catch (error) {
            console.error('[AdminWidgetsPanel] Failed to load entries:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleEdit = (id: string) => {
        setEntries(prev => prev.map(e => 
            e.id === id ? { ...e, isEditing: !e.isEditing } : e
        ));
    };

    const updateEntry = (id: string, field: keyof WidgetEntry, value: string) => {
        setEntries(prev => prev.map(e =>
            e.id === id ? { ...e, [field]: value } : e
        ));
    };

    const saveEntry = async (id: string) => {
        const entry = entries.find(e => e.id === id);
        if (!entry) {
            console.error('[AdminWidgetsPanel] Entry not found:', id);
            toggleEdit(id);
            return;
        }
        
        try {
            if (entry.type === 'widget' && entry.dbId) {
                console.log('[AdminWidgetsPanel] Saving widget to DB...', {
                    dbId: entry.dbId,
                    category: entry.category,
                    name: entry.name
                });
                
                // Update category field only (visibleInEditors is UI-only, not in DB schema)
                await dataService.update('WIDGETS', entry.dbId, {
                    category: entry.category,
                } as any);
                
                console.log('[AdminWidgetsPanel] ✅ Widget saved to DB:', entry.dbId, '→ category:', entry.category);
                alert(`✅ Widget gespeichert: ${entry.name}`);
            } else if (entry.type === 'custom-design') {
                // Custom designs are saved via WindowDefinitionService
                console.log('[AdminWidgetsPanel] Custom design save (via WindowDefinitionService):', id);
            } else {
                console.log('[AdminWidgetsPanel] Save clicked for:', id, '(type:', entry.type, ')');
            }
        } catch (err: any) {
            console.error('[AdminWidgetsPanel] Failed to save entry:', err);
            alert(`❌ Fehler beim Speichern: ${err.message}`);
        }
        
        toggleEdit(id);
    };

    const requestDelete = (id: string, name: string) => {
        setDeleteConfirmation({ id, name });
        setDeleteInputValue('');
    };

    const confirmDelete = () => {
        if (!deleteConfirmation) return;
        if (deleteInputValue !== deleteConfirmation.name) {
            alert('Name does not match. Deletion canceled.');
            return;
        }

        // LOCAL REMOVAL ONLY - NO DATABASE PERSISTENCE
        console.log('[AdminWidgetsPanel] Delete confirmed for:', deleteConfirmation.id, '(local removal only)');
        setEntries(prev => prev.filter(e => e.id !== deleteConfirmation.id));
        setDeleteConfirmation(null);
        setDeleteInputValue('');
    };

    const cancelDelete = () => {
        setDeleteConfirmation(null);
        setDeleteInputValue('');
    };

    // Derived filtered entries (multi-token comma separated search)
    const filteredEntries = useMemo(() => {
        if (!rawSearch.trim()) return entries;
        const tokens = rawSearch.split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
        if (!tokens.length) return entries;
        return entries.filter(e => {
            const haystack = [e.id, e.name, e.type, e.category, e.displayMode, e.tileTitle, e.listTitle]
                .filter(Boolean)
                .join(' ').toLowerCase();
            // Match ALL tokens (AND logic) for präzisere Filterung
            return tokens.every(tok => haystack.includes(tok));
        });
    }, [rawSearch, entries]);

    if (loading) {
        return (
            <div style={styles.container}>
                <div style={styles.loadingMessage}>Loading widgets & nodes...</div>
            </div>
        );
    }

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.title}>Widgets & Nodes Management</h2>
                <button style={styles.refreshButton} onClick={loadAllEntries}>
                    🔄 Refresh
                </button>
            </div>
            {/* Search + Import Toggle Row */}
            <div style={styles.toolbarRow}>
                <div style={styles.searchContainer}>
                    <input
                        type="text"
                        value={rawSearch}
                        onChange={(e) => setRawSearch(e.target.value)}
                        placeholder="Filter (kommagetrennt) z.B.: progress,layout,window"
                        style={styles.searchInput}
                    />
                    {rawSearch && (
                        <button
                            style={styles.clearSearchButton}
                            onClick={() => setRawSearch('')}
                            title="Filter zurücksetzen"
                        >✖</button>
                    )}
                </div>
                <button
                    style={styles.importToggleButton}
                    onClick={() => setIsImportVisible(v => !v)}
                >
                    {isImportVisible ? '⬆ Import ausblenden' : '⬇ Import anzeigen'}
                </button>
            </div>
            {isImportVisible && (
                <div style={styles.importPanelWrapper}>
                    <AssetImportPanel
                        projectId={projectId}
                        onImportSuccess={(designId, name) => {
                            console.log('[AdminWidgetsPanel] Import success -> reload entries', designId, name);
                            loadAllEntries();
                        }}
                    />
                </div>
            )}

            <div style={styles.tableContainer}>
                <table style={styles.table}>
                    <thead>
                        <tr style={styles.headerRow}>
                            <th style={styles.th}>Type</th>
                            <th style={styles.th}>ID</th>
                            <th style={styles.th}>Name</th>
                            <th style={styles.th}>Category</th>
                            <th style={styles.th}>Editors</th>
                            <th style={styles.th}>Display Mode</th>
                            <th style={styles.th}>Tile Title</th>
                            <th style={styles.th}>List Title</th>
                            <th style={styles.th}>Preview Image</th>
                            <th style={styles.th}>Devices</th>
                            <th style={styles.th}>Orientation</th>
                            <th style={styles.th}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredEntries.map(entry => (
                            <tr key={entry.id} style={styles.bodyRow}>
                                <td style={styles.td}>
                                    <span style={getTypeBadgeStyle(entry.type)}>{entry.type}</span>
                                </td>
                                <td style={styles.td}>
                                    <code style={styles.code}>{entry.id}</code>
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <input
                                            type="text"
                                            value={entry.name}
                                            onChange={(e) => updateEntry(entry.id, 'name', e.target.value)}
                                            style={styles.input}
                                        />
                                    ) : (
                                        <span>{entry.name}</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <select
                                            value={entry.category}
                                            onChange={(e) => updateEntry(entry.id, 'category', e.target.value)}
                                            style={styles.select}
                                        >
                                            <option value="Layout">Layout</option>
                                            <option value="Funktionen (Steuerung)">Funktionen (Steuerung)</option>
                                            <option value="Funktionen (Visuale Komponenten)">Funktionen (Visuale Komponenten)</option>
                                            <option value="Datengesteuerte Widgets">Datengesteuerte Widgets</option>
                                            <option value="Windows">Windows</option>
                                            <option value="Popups">Popups</option>
                                            <option value="Hover">Hover</option>
                                            <option value="Entity Templates">Entity Templates</option>
                                            <option value="Custom Designs">Custom Designs</option>
                                            <option value="Uncategorized">Uncategorized</option>
                                            {/* Legacy categories for migration */}
                                            {entry.category === 'Content' && <option value="Content">Content (Legacy → Visuale Komponenten)</option>}
                                            {entry.category === 'widgets' && <option value="widgets">widgets (Legacy)</option>}
                                        </select>
                                    ) : (
                                        <span style={{ color: (entry.category === 'Content' || entry.category === 'widgets') ? '#f0ad4e' : 'inherit' }}>
                                            {entry.category}
                                            {(entry.category === 'Content' || entry.category === 'widgets') && ' ⚠️'}
                                        </span>
                                    )}
                                </td>
                                {/* NEW: Editors visibility column */}
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <div style={styles.checkboxGroup}>
                                            {ALL_EDITORS.map(editor => (
                                                <label key={editor.id} style={styles.checkboxLabel}>
                                                    <input
                                                        type="checkbox"
                                                        checked={(entry.visibleInEditors || []).includes(editor.id)}
                                                        onChange={(e) => {
                                                            const current = entry.visibleInEditors || [];
                                                            const updated = e.target.checked
                                                                ? [...current, editor.id]
                                                                : current.filter(ed => ed !== editor.id);
                                                            setEntries(prev => prev.map(ent =>
                                                                ent.id === entry.id ? { ...ent, visibleInEditors: updated } : ent
                                                            ));
                                                        }}
                                                        style={styles.checkbox}
                                                    />
                                                    <span style={styles.checkboxText}>{editor.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    ) : (
                                        <span style={styles.editorTags}>
                                            {(entry.visibleInEditors || ['ui-editor']).map(ed => (
                                                <span key={ed} style={styles.editorTag}>{ed}</span>
                                            ))}
                                        </span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.type === 'custom-design' ? (
                                        entry.isEditing ? (
                                            <select
                                                value={entry.displayMode || 'function'}
                                                onChange={(e) => updateEntry(entry.id, 'displayMode', e.target.value)}
                                                style={styles.select}
                                            >
                                                <option value="function">Function</option>
                                                <option value="window">Window</option>
                                                <option value="popup">Popup</option>
                                                <option value="hover">Hover</option>
                                            </select>
                                        ) : (
                                            <span>{entry.displayMode || 'N/A'}</span>
                                        )
                                    ) : (
                                        <span style={styles.na}>N/A</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <input
                                            type="text"
                                            value={entry.tileTitle || ''}
                                            onChange={(e) => updateEntry(entry.id, 'tileTitle', e.target.value)}
                                            style={styles.input}
                                        />
                                    ) : (
                                        <span>{entry.tileTitle || '—'}</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <input
                                            type="text"
                                            value={entry.listTitle || ''}
                                            onChange={(e) => updateEntry(entry.id, 'listTitle', e.target.value)}
                                            style={styles.input}
                                        />
                                    ) : (
                                        <span>{entry.listTitle || '—'}</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <input
                                            type="text"
                                            value={entry.previewImageUrl || ''}
                                            onChange={(e) => updateEntry(entry.id, 'previewImageUrl', e.target.value)}
                                            style={styles.input}
                                            placeholder="URL or data:image..."
                                        />
                                    ) : entry.previewImageUrl ? (
                                        <img
                                            src={entry.previewImageUrl}
                                            alt="Preview"
                                            style={styles.thumbnail}
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).style.display = 'none';
                                            }}
                                        />
                                    ) : (
                                        <span style={styles.na}>—</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <input
                                            type="text"
                                            value={entry.targetDevices || 'all'}
                                            onChange={(e) => updateEntry(entry.id, 'targetDevices', e.target.value)}
                                            style={styles.input}
                                        />
                                    ) : (
                                        <span>{entry.targetDevices || 'all'}</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    {entry.isEditing ? (
                                        <select
                                            value={entry.orientation || 'all'}
                                            onChange={(e) => updateEntry(entry.id, 'orientation', e.target.value)}
                                            style={styles.select}
                                        >
                                            <option value="all">All</option>
                                            <option value="landscape">Landscape</option>
                                            <option value="portrait">Portrait</option>
                                        </select>
                                    ) : (
                                        <span>{entry.orientation || 'all'}</span>
                                    )}
                                </td>
                                <td style={styles.td}>
                                    <div style={styles.actionButtons}>
                                        {entry.isEditing ? (
                                            <button
                                                style={styles.saveButton}
                                                onClick={() => saveEntry(entry.id)}
                                                title="Save (local only)"
                                            >
                                                💾
                                            </button>
                                        ) : (
                                            <button
                                                style={styles.editButton}
                                                onClick={() => toggleEdit(entry.id)}
                                                title="Edit"
                                            >
                                                ✏️
                                            </button>
                                        )}
                                        <button
                                            style={styles.deleteButton}
                                            onClick={() => requestDelete(entry.id, entry.name)}
                                            title="Delete"
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirmation && (
                <div style={styles.modalOverlay} onClick={cancelDelete}>
                    <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <h3 style={styles.modalTitle}>Confirm Deletion</h3>
                        <p style={styles.modalText}>
                            You are about to delete <strong>{deleteConfirmation.name}</strong>.
                        </p>
                        <p style={styles.modalText}>
                            Please type the exact name to confirm:
                        </p>
                        <input
                            type="text"
                            value={deleteInputValue}
                            onChange={(e) => setDeleteInputValue(e.target.value)}
                            style={styles.modalInput}
                            placeholder={deleteConfirmation.name}
                            autoFocus
                        />
                        <div style={styles.modalActions}>
                            <button style={styles.cancelButton} onClick={cancelDelete}>
                                Cancel
                            </button>
                            <button
                                style={styles.confirmButton}
                                onClick={confirmDelete}
                                disabled={deleteInputValue !== deleteConfirmation.name}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const getTypeBadgeStyle = (type: string): React.CSSProperties => {
    const baseStyle: React.CSSProperties = {
        padding: '0.25rem 0.5rem',
        borderRadius: '4px',
        fontSize: '0.75rem',
        fontWeight: 'bold',
        textTransform: 'uppercase',
    };

    switch (type) {
        case 'widget':
            return { ...baseStyle, backgroundColor: '#007acc', color: '#fff' };
        case 'node':
            return { ...baseStyle, backgroundColor: '#ff9800', color: '#000' };
        case 'custom-design':
            return { ...baseStyle, backgroundColor: '#4caf50', color: '#fff' };
        default:
            return { ...baseStyle, backgroundColor: '#666', color: '#fff' };
    }
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        padding: '1.5rem',
        backgroundColor: '#1e1e1e',
        color: '#ccc',
        height: '90%',  // 90% height (75% + 15% User-Feedback) - optimale Balance zwischen sichtbarem Scrollbar und nutzbarem Platz
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',  // Kein Scroll hier - nur in tableContainer
    },
    toolbarRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
        gap: '1rem'
    },
    searchContainer: {
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
    },
    searchInput: {
        flex: 1,
        padding: '0.5rem 0.75rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.85rem'
    },
    clearSearchButton: {
        background: '#444',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer',
        padding: '0.4rem 0.6rem',
        fontSize: '0.75rem'
    },
    importToggleButton: {
        padding: '0.5rem 0.75rem',
        backgroundColor: '#444',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer',
        fontSize: '0.75rem',
        whiteSpace: 'nowrap'
    },
    importPanelWrapper: {
        marginBottom: '1.25rem',
        backgroundColor: '#252525',
        border: '1px solid #333',
        borderRadius: '6px'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
    },
    title: {
        margin: 0,
        fontSize: '1.5rem',
        color: '#eee',
    },
    refreshButton: {
        padding: '0.5rem 1rem',
        backgroundColor: '#555',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer',
        fontSize: '0.9rem',
    },
    loadingMessage: {
        textAlign: 'center',
        fontSize: '1.2rem',
        color: '#aaa',
        padding: '3rem',
    },
    tableContainer: {
        flex: 1,  // Nimmt verbleibenden Platz
        overflowX: 'auto',
        overflowY: 'auto',
        width: '100%',
        minHeight: 0,  // Wichtig für flex child mit overflow
    },
    table: {
        minWidth: '1200px',  // Min-width erzwingt horizontale Scrollbar bei schmalen Fenstern
        borderCollapse: 'collapse',
        fontSize: '0.85rem',
    },
    headerRow: {
        backgroundColor: '#2a2a2a',
        borderBottom: '2px solid #444',
    },
    th: {
        padding: '0.75rem',
        textAlign: 'left',
        fontWeight: 'bold',
        color: '#eee',
        position: 'sticky',
        top: 0,
        backgroundColor: '#2a2a2a',
        zIndex: 10,
    },
    bodyRow: {
        borderBottom: '1px solid #333',
    },
    td: {
        padding: '0.75rem',
        verticalAlign: 'middle',
    },
    code: {
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        color: '#66d9ef',
    },
    input: {
        width: '100%',
        padding: '0.25rem 0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '3px',
        color: '#eee',
        fontSize: '0.8rem',
    },
    select: {
        width: '100%',
        padding: '0.25rem 0.5rem',
        backgroundColor: '#2a2a2a',
        border: '1px solid #555',
        borderRadius: '3px',
        color: '#eee',
        fontSize: '0.8rem',
        cursor: 'pointer',
    },
    na: {
        color: '#666',
        fontStyle: 'italic',
    },
    thumbnail: {
        maxWidth: '60px',
        maxHeight: '40px',
        objectFit: 'contain',
        borderRadius: '3px',
        border: '1px solid #444',
    },
    actionButtons: {
        display: 'flex',
        gap: '0.5rem',
    },
    editButton: {
        background: 'none',
        border: 'none',
        fontSize: '1.2rem',
        cursor: 'pointer',
        padding: '0.25rem',
    },
    saveButton: {
        background: 'none',
        border: 'none',
        fontSize: '1.2rem',
        cursor: 'pointer',
        padding: '0.25rem',
    },
    deleteButton: {
        background: 'none',
        border: 'none',
        fontSize: '1.2rem',
        cursor: 'pointer',
        padding: '0.25rem',
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20000,
    },
    modalContent: {
        backgroundColor: '#2a2a2a',
        padding: '2rem',
        borderRadius: '8px',
        border: '1px solid #444',
        maxWidth: '500px',
        width: '90%',
    },
    modalTitle: {
        margin: '0 0 1rem 0',
        fontSize: '1.5rem',
        color: '#eee',
    },
    modalText: {
        margin: '0.5rem 0',
        fontSize: '0.95rem',
        color: '#ccc',
    },
    modalInput: {
        width: '100%',
        padding: '0.75rem',
        backgroundColor: '#1e1e1e',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        fontSize: '0.95rem',
        marginTop: '1rem',
        boxSizing: 'border-box',
    },
    modalActions: {
        display: 'flex',
        gap: '1rem',
        marginTop: '1.5rem',
        justifyContent: 'flex-end',
    },
    cancelButton: {
        padding: '0.5rem 1.5rem',
        backgroundColor: '#555',
        border: '1px solid #666',
        borderRadius: '4px',
        color: '#eee',
        cursor: 'pointer',
        fontSize: '0.95rem',
    },
    confirmButton: {
        padding: '0.5rem 1.5rem',
        backgroundColor: '#d32f2f',
        border: 'none',
        borderRadius: '4px',
        color: '#fff',
        cursor: 'pointer',
        fontSize: '0.95rem',
        fontWeight: 'bold',
    },
    // NEW: Styles for Editor visibility column
    checkboxGroup: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    },
    checkboxLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '0.35rem',
        cursor: 'pointer',
        fontSize: '0.75rem',
    },
    checkbox: {
        cursor: 'pointer',
        width: '14px',
        height: '14px',
        accentColor: '#007acc',
    },
    checkboxText: {
        color: '#ccc',
    },
    editorTags: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.25rem',
    },
    editorTag: {
        backgroundColor: '#2a4a6a',
        color: '#8ac',
        padding: '0.15rem 0.4rem',
        borderRadius: '3px',
        fontSize: '0.7rem',
        fontWeight: 500,
    },
};

export default AdminWidgetsPanel;
