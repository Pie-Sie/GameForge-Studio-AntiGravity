import React, { useState } from 'react';
import { WindowDesignSummary } from '../services/WindowDefinitionService';

interface WindowDesignManagerProps {
    designs: WindowDesignSummary[];
    onClose: () => void;
    onLoad: (designId: string) => void;
    onDelete: (designId: string) => void;
    onRename: (designId: string, newName: string) => void;
}

const WindowDesignManager: React.FC<WindowDesignManagerProps> = ({
    designs,
    onClose,
    onLoad,
    onDelete,
    onRename,
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

    const filteredDesigns = designs.filter(d =>
        d.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleRename = (designId: string) => {
        if (editingName.trim() && editingName.trim() !== designs.find(d => d.id === designId)?.name) {
            onRename(designId, editingName.trim());
        }
        setEditingId(null);
        setEditingName('');
    };

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
                <div style={styles.header}>
                    <h2 style={styles.title}>Window Design Manager</h2>
                    <button onClick={onClose} style={styles.closeButton} aria-label="Close">
                        ×
                    </button>
                </div>

                {/* Search Bar */}
                <div style={styles.searchContainer}>
                    <input
                        type="text"
                        placeholder="Search by name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={styles.searchInput}
                    />
                </div>

                {/* Design List */}
                <div style={styles.listContainer}>
                    {filteredDesigns.length === 0 ? (
                        <div style={styles.emptyState}>
                            {searchTerm ? 'No designs match your search.' : 'No designs saved yet.'}
                        </div>
                    ) : (
                        <table style={styles.table}>
                            <thead>
                                <tr style={styles.tableHeaderRow}>
                                    <th style={styles.tableHeader}>Name</th>
                                    <th style={{...styles.tableHeader, width: '200px'}}>ID</th>
                                    <th style={{...styles.tableHeader, width: '180px', textAlign: 'center'}}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredDesigns.map((design) => (
                                    <tr
                                        key={design.id}
                                        style={{
                                            ...styles.tableRow,
                                            ...(selectedId === design.id ? styles.tableRowSelected : {})
                                        }}
                                        onClick={() => setSelectedId(design.id)}
                                    >
                                        <td style={styles.tableCell}>
                                            {editingId === design.id ? (
                                                <input
                                                    type="text"
                                                    value={editingName}
                                                    onChange={(e) => setEditingName(e.target.value)}
                                                    onBlur={() => handleRename(design.id)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') handleRename(design.id);
                                                        if (e.key === 'Escape') {
                                                            setEditingId(null);
                                                            setEditingName('');
                                                        }
                                                    }}
                                                    style={styles.editInput}
                                                    autoFocus
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            ) : (
                                                <span style={styles.designName}>{design.name}</span>
                                            )}
                                        </td>
                                        <td style={{...styles.tableCell, fontSize: '0.75rem', color: '#888', fontFamily: 'monospace'}}>
                                            {design.id.substring(0, 24)}...
                                        </td>
                                        <td style={{...styles.tableCell, textAlign: 'center'}}>
                                            <div style={styles.actionButtons}>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onLoad(design.id);
                                                        onClose();
                                                    }}
                                                    style={styles.loadButton}
                                                    title="Load Design"
                                                >
                                                    Load
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setEditingId(design.id);
                                                        setEditingName(design.name);
                                                    }}
                                                    style={styles.renameButton}
                                                    title="Rename Design"
                                                >
                                                    Rename
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setDeleteConfirmId(design.id);
                                                    }}
                                                    style={styles.deleteButton}
                                                    title="Delete Design"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* Footer Info */}
                <div style={styles.footer}>
                    <span style={styles.footerText}>
                        {filteredDesigns.length} design(s) {searchTerm && `(filtered from ${designs.length})`}
                    </span>
                </div>
            </div>

            {/* Delete Confirmation Dialog */}
            {deleteConfirmId && (
                <div 
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        zIndex: 10001,
                    }}
                    onClick={() => setDeleteConfirmId(null)}
                >
                    <div 
                        style={{
                            backgroundColor: '#2a2a2a',
                            borderRadius: '8px',
                            padding: '2rem',
                            minWidth: '400px',
                            maxWidth: '500px',
                            border: '1px solid #444',
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 style={{ margin: '0 0 1rem 0', color: '#fff', fontSize: '1.2rem' }}>
                            Confirm Delete
                        </h3>
                        <p style={{ margin: '0 0 1.5rem 0', color: '#ccc' }}>
                            Delete design "{designs.find(d => d.id === deleteConfirmId)?.name}"?
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setDeleteConfirmId(null)}
                                style={{
                                    padding: '0.5rem 1.5rem',
                                    backgroundColor: '#3e3e42',
                                    color: '#ccc',
                                    border: '1px solid #555',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    if (deleteConfirmId) {
                                        onDelete(deleteConfirmId);
                                        setDeleteConfirmId(null);
                                    }
                                }}
                                style={{
                                    padding: '0.5rem 1.5rem',
                                    backgroundColor: '#d9534f',
                                    color: '#fff',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.9rem',
                                }}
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

const styles: { [key: string]: React.CSSProperties } = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000,
    },
    modal: {
        backgroundColor: '#2a2a2a',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '900px',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1.25rem 1.5rem',
        borderBottom: '1px solid #444',
    },
    title: {
        margin: 0,
        fontSize: '1.3rem',
        color: '#fff',
        fontWeight: 'normal',
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        fontSize: '2rem',
        cursor: 'pointer',
        lineHeight: 1,
        padding: '0 0.25rem',
    },
    searchContainer: {
        padding: '1rem 1.5rem',
        borderBottom: '1px solid #333',
    },
    searchInput: {
        width: '100%',
        backgroundColor: '#333',
        color: '#eee',
        border: '1px solid #555',
        borderRadius: '4px',
        padding: '0.6rem',
        fontSize: '0.9rem',
        boxSizing: 'border-box' as const,
    },
    listContainer: {
        flex: 1,
        overflowY: 'auto',
        padding: '0',
    },
    emptyState: {
        padding: '3rem',
        textAlign: 'center',
        color: '#888',
        fontSize: '0.95rem',
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse' as const,
    },
    tableHeaderRow: {
        backgroundColor: '#333',
        position: 'sticky' as const,
        top: 0,
        zIndex: 1,
    },
    tableHeader: {
        padding: '0.75rem 1rem',
        textAlign: 'left' as const,
        color: '#ccc',
        fontSize: '0.85rem',
        fontWeight: 'normal' as const,
        borderBottom: '1px solid #444',
    },
    tableRow: {
        cursor: 'pointer',
        transition: 'background-color 0.15s',
        borderBottom: '1px solid #333',
    },
    tableRowSelected: {
        backgroundColor: '#3a3a3e',
    },
    tableCell: {
        padding: '0.75rem 1rem',
        color: '#eee',
        fontSize: '0.9rem',
    },
    designName: {
        fontWeight: 500,
    },
    editInput: {
        width: '100%',
        backgroundColor: '#444',
        color: '#fff',
        border: '1px solid #666',
        borderRadius: '3px',
        padding: '0.4rem',
        fontSize: '0.9rem',
    },
    actionButtons: {
        display: 'flex',
        gap: '0.5rem',
        justifyContent: 'center',
    },
    loadButton: {
        backgroundColor: '#2d5b8a',
        color: '#fff',
        border: '1px solid #336b9f',
        padding: '0.4rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    renameButton: {
        backgroundColor: '#5a5a2d',
        color: '#fff',
        border: '1px solid #6f6f3d',
        padding: '0.4rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    deleteButton: {
        backgroundColor: '#7a2d2d',
        color: '#fff',
        border: '1px solid #8a3d3d',
        padding: '0.4rem 0.8rem',
        borderRadius: '3px',
        cursor: 'pointer',
        fontSize: '0.8rem',
    },
    footer: {
        padding: '0.75rem 1.5rem',
        borderTop: '1px solid #444',
        backgroundColor: '#2b2b2b',
        borderBottomLeftRadius: '8px',
        borderBottomRightRadius: '8px',
    },
    footerText: {
        fontSize: '0.85rem',
        color: '#888',
    },
};

export default WindowDesignManager;
