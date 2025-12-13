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

import WidgetManifestService from '../../services/WidgetManifestService';
import WindowDefinitionService from '../../services/WindowDefinitionService';
import { AssetImportPanel } from './AssetImportPanel';

interface WidgetEntry {
    id: string;
    name: string;
    type: 'widget' | 'node' | 'custom-design';
    category: string;
    displayMode?: string;
    tileTitle?: string;
    listTitle?: string;
    previewImageUrl?: string;
    targetDevices?: string;
    orientation?: string;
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
            const widgetManifestService = WidgetManifestService.getInstance();
            const windowDefService = WindowDefinitionService.getInstance();

            // Load widgets from manifest
            const widgetManifests = widgetManifestService.getManifest().widgets;
            const widgetEntries: WidgetEntry[] = widgetManifests.map(w => ({
                id: w.id,
                name: w.name,
                type: 'widget' as const,
                category: w.category || 'Uncategorized',
                tileTitle: w.name,
                listTitle: w.name,
                previewImageUrl: '',
                targetDevices: 'all',
                orientation: 'all',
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

    const saveEntry = (id: string) => {
        // LOCAL ONLY - NO DATABASE PERSISTENCE (as per spec)
        console.log('[AdminWidgetsPanel] Save clicked for:', id, '(local state only, no DB write)');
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
                                        <input
                                            type="text"
                                            value={entry.category}
                                            onChange={(e) => updateEntry(entry.id, 'category', e.target.value)}
                                            style={styles.input}
                                        />
                                    ) : (
                                        <span>{entry.category}</span>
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
        height: '100%',
        overflow: 'auto',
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
        overflowX: 'auto',
        overflowY: 'auto',
        maxHeight: 'calc(100vh - 250px)',
    },
    table: {
        width: '100%',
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
};

export default AdminWidgetsPanel;
