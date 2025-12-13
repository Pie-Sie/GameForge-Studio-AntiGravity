import React, { useState } from 'react';
import { WindowDesignSummary } from '../services/WindowDefinitionService';

interface LoadWindowDialogProps {
    savedDesigns: WindowDesignSummary[];
    onLoad: (designId: string) => void;
    onClose: () => void;
}

/**
 * LoadWindowDialog
 * 
 * Dialog for loading saved Window Designs.
 * Replaces the old Select-Dropdown approach with a proper modal dialog.
 * 
 * Features:
 * - List of all saved designs with metadata
 * - Preview information (device, orientation, dimensions)
 * - Search/Filter functionality
 * - Double-click to load
 * - Keyboard navigation (Enter to load, Escape to close)
 * 
 * @author GameForge Studio
 * @since W1.3.7.4
 */
const LoadWindowDialog: React.FC<LoadWindowDialogProps> = ({ savedDesigns, onLoad, onClose }) => {
    const [selectedDesignId, setSelectedDesignId] = useState<string | null>(
        savedDesigns.length > 0 ? savedDesigns[0].id : null
    );
    const [searchQuery, setSearchQuery] = useState('');
    
    // Note: savedDesigns contains only { id, name } (WindowDesignSummary)
    // Full metadata like device/orientation is NOT available in list view

    // Filter designs by search query
    const filteredDesigns = savedDesigns.filter(design =>
        design.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleLoad = () => {
        if (selectedDesignId) {
            onLoad(selectedDesignId);
            onClose();
        }
    };

    const handleDoubleClick = (designId: string) => {
        onLoad(designId);
        onClose();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && selectedDesignId) {
            handleLoad();
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    return (
        <div style={styles.overlay} onClick={onClose}>
            <div style={styles.dialog} onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
                {/* Header */}
                <div style={styles.header}>
                    <h2 style={styles.title}>Load Window Design</h2>
                    <button style={styles.closeButton} onClick={onClose} title="Close (Escape)">
                        &times;
                    </button>
                </div>

                {/* Search Bar */}
                <div style={styles.searchContainer}>
                    <input
                        type="text"
                        placeholder="Search designs..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={styles.searchInput}
                        autoFocus
                    />
                </div>

                {/* Design List */}
                <div style={styles.listContainer}>
                    {filteredDesigns.length === 0 ? (
                        <div style={styles.emptyState}>
                            {searchQuery ? 'No designs match your search.' : 'No saved designs found.'}
                        </div>
                    ) : (
                        filteredDesigns.map((design) => {
                            const isSelected = design.id === selectedDesignId;
                            const itemStyle = {
                                ...styles.listItem,
                                ...(isSelected ? styles.listItemSelected : {}),
                            };

                            return (
                                <div
                                    key={design.id}
                                    style={itemStyle}
                                    onClick={() => setSelectedDesignId(design.id)}
                                    onDoubleClick={() => handleDoubleClick(design.id)}
                                >
                                    <div style={styles.designName}>{design.name}</div>
                                    <div style={styles.designMeta}>
                                        <span style={styles.metaItem}>
                                            📄 ID: {design.id.substring(0, 20)}...
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Footer Actions */}
                <div style={styles.footer}>
                    <div style={styles.footerInfo}>
                        {selectedDesignId && (
                            <span style={styles.infoText}>
                                Double-click or press Enter to load
                            </span>
                        )}
                    </div>
                    <div style={styles.footerButtons}>
                        <button style={styles.cancelButton} onClick={onClose}>
                            Cancel
                        </button>
                        <button
                            style={{
                                ...styles.loadButton,
                                ...(selectedDesignId ? {} : styles.loadButtonDisabled),
                            }}
                            onClick={handleLoad}
                            disabled={!selectedDesignId}
                        >
                            Load Design
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const styles: Record<string, React.CSSProperties> = {
    overlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
    },
    dialog: {
        backgroundColor: '#2d2d30',
        borderRadius: '8px',
        width: '600px',
        maxWidth: '90vw',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
        border: '1px solid #3e3e42',
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 1.5rem',
        borderBottom: '1px solid #3e3e42',
    },
    title: {
        margin: 0,
        fontSize: '1.2rem',
        color: '#e0e0e0',
        fontWeight: 600,
    },
    closeButton: {
        background: 'none',
        border: 'none',
        color: '#aaa',
        fontSize: '2rem',
        cursor: 'pointer',
        padding: '0',
        width: '32px',
        height: '32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '4px',
        transition: 'background-color 0.2s',
    },
    searchContainer: {
        padding: '1rem 1.5rem',
        borderBottom: '1px solid #3e3e42',
    },
    searchInput: {
        width: '100%',
        padding: '0.6rem 0.8rem',
        backgroundColor: '#3e3e42',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '0.95rem',
        outline: 'none',
    },
    listContainer: {
        flex: 1,
        overflowY: 'auto',
        padding: '0.5rem',
        minHeight: '200px',
    },
    emptyState: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        color: '#888',
        fontSize: '0.95rem',
    },
    listItem: {
        padding: '1rem',
        margin: '0.25rem 0',
        backgroundColor: '#3e3e42',
        border: '1px solid transparent',
        borderRadius: '4px',
        cursor: 'pointer',
        transition: 'all 0.2s',
    },
    listItemSelected: {
        backgroundColor: '#094771',
        borderColor: '#0e639c',
    },
    designName: {
        fontSize: '1rem',
        color: '#e0e0e0',
        fontWeight: 500,
        marginBottom: '0.5rem',
    },
    designMeta: {
        display: 'flex',
        gap: '1rem',
        fontSize: '0.85rem',
        color: '#aaa',
    },
    metaItem: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.25rem',
    },
    footer: {
        padding: '1rem 1.5rem',
        borderTop: '1px solid #3e3e42',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    footerInfo: {
        fontSize: '0.85rem',
        color: '#888',
    },
    infoText: {
        fontStyle: 'italic',
    },
    footerButtons: {
        display: 'flex',
        gap: '0.5rem',
    },
    cancelButton: {
        padding: '0.6rem 1.2rem',
        backgroundColor: '#3e3e42',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '0.95rem',
        cursor: 'pointer',
        transition: 'background-color 0.2s',
    },
    loadButton: {
        padding: '0.6rem 1.2rem',
        backgroundColor: '#0e639c',
        border: '1px solid #0e639c',
        borderRadius: '4px',
        color: '#fff',
        fontSize: '0.95rem',
        cursor: 'pointer',
        fontWeight: 500,
        transition: 'background-color 0.2s',
    },
    loadButtonDisabled: {
        backgroundColor: '#3e3e42',
        borderColor: '#555',
        color: '#777',
        cursor: 'not-allowed',
    },
};

export default LoadWindowDialog;
