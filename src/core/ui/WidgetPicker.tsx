import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { WidgetRegistry } from '../services/WidgetRegistry';

interface WidgetPickerProps {
    widgetManifest: any; // Legacy support
    anchorEl: HTMLElement;
    onSelect: (widgetType: string) => void;
    onClose: () => void;
    activeMainView?: 'scene' | 'ui-editor' | 'logic-graph' | 'layers' | 'windows'; // NEW: Context filter
    customDesigns?: Array<{ id: string; name: string; displayMode?: 'window' | 'popup' }>; // NEW: Custom Widgets
}

const WidgetPicker: React.FC<WidgetPickerProps> = ({ widgetManifest, anchorEl, onSelect, onClose, activeMainView = 'ui-editor', customDesigns = [] }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const pickerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // Auto-focus the search input when the picker opens
        searchInputRef.current?.focus();

        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                onClose();
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [onClose]);

    // Get widgets from WidgetRegistry (Self-Manifest) + widgetManifest (Legacy)
    const registryWidgets = WidgetRegistry.getAllManifests();
    const legacyWidgets = widgetManifest?.widgets || [];
    
    // Merge and deduplicate (Registry takes precedence)
    let allWidgets = [...registryWidgets, ...legacyWidgets.filter((lw: any) => 
        !registryWidgets.some(rw => rw.id === lw.id)
    )];
    
    // CONTEXT-FILTER: Windows View nur EmptyWindow/EmptyPopup zeigen
    if (activeMainView === 'windows') {
        allWidgets = allWidgets.filter((w: any) => w.category === 'Windows');
    }
    
    // Add Custom Widgets as separate category entries
    const customWidgetEntries = customDesigns.map(design => ({
        id: `custom-window:${design.id}`,
        name: design.name,
        description: `Custom ${design.displayMode || 'window'} design`,
        category: 'Custom Widgets'
    }));
    
    const allWidgetsWithCustom = [...allWidgets, ...customWidgetEntries];
    
    const filteredWidgets = allWidgetsWithCustom.filter((widget: any) =>
        widget.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    // Group by category
    const categories: Record<string, any[]> = {};
    filteredWidgets.forEach((widget: any) => {
        const cat = widget.category || 'Other';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(widget);
    });
    
    // Position picker in the center of the viewport (canvas center)
    const pickerStyle: React.CSSProperties = {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
    };

    const handleSelect = (widgetId: string) => {
        onSelect(widgetId);
        onClose();
    };

    return createPortal(
        <>
            <div style={styles.backdrop} onClick={onClose} />
            <div ref={pickerRef} style={{...styles.container, ...pickerStyle}} onClick={(e) => e.stopPropagation()}>
                <div style={styles.searchContainer}>
                    <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search widgets..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && filteredWidgets.length > 0) {
                                // Select first widget in list on Enter
                                handleSelect(filteredWidgets[0].id);
                            }
                        }}
                        style={styles.searchInput}
                    />
                </div>
                <div style={styles.list}>
                    {Object.entries(categories).map(([categoryName, widgets]) => (
                        <div key={categoryName} style={styles.categoryGroup}>
                            <div style={styles.categoryHeader}>{categoryName}</div>
                            <ul style={styles.categoryList}>
                                {widgets.map((widget: any) => (
                                    <li 
                                        key={widget.id} 
                                        style={{
                                            ...styles.listItem,
                                            backgroundColor: hoveredId === widget.id ? '#3e3e42' : 'transparent',
                                        }}
                                        onClick={() => handleSelect(widget.id)}
                                        onMouseEnter={() => setHoveredId(widget.id)}
                                        onMouseLeave={() => setHoveredId(null)}
                                    >
                                        <span style={styles.widgetName}>{widget.name}</span>
                                        <span style={styles.widgetDesc}>{widget.description}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </>,
        document.body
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
        zIndex: 10001,
    },
    container: {
        width: '300px',
        maxHeight: '400px',
        backgroundColor: '#252526',
        border: '1px solid #555',
        borderRadius: '8px',
        boxShadow: '0 5px 15px rgba(0,0,0,0.3)',
        zIndex: 10002,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    searchContainer: {
        padding: '0.75rem',
        borderBottom: '1px solid #444',
        flexShrink: 0,
    },
    searchInput: {
        width: '100%',
        padding: '0.5rem',
        backgroundColor: '#1e1e1e',
        border: '1px solid #555',
        borderRadius: '4px',
        color: '#eee',
        boxSizing: 'border-box',
        fontSize: '0.9rem',
    },
    list: {
        overflowY: 'auto',
        flexGrow: 1,
    },
    categoryGroup: {
        marginBottom: '0.5rem',
    },
    categoryHeader: {
        padding: '0.5rem 0.75rem',
        fontSize: '0.75rem',
        fontWeight: 'bold',
        color: '#888',
        textTransform: 'uppercase',
        borderBottom: '1px solid #333',
    },
    categoryList: {
        listStyle: 'none',
        padding: 0,
        margin: 0,
        overflowY: 'auto',
        flex: 1,
    },
    listItem: {
        padding: '0.75rem 1rem',
        cursor: 'pointer',
        borderBottom: '1px solid #333',
        transition: 'background-color 0.2s',
    },
    widgetName: {
        display: 'block',
        color: '#eee',
        fontWeight: 'bold',
        fontSize: '0.9rem',
    },
    widgetDesc: {
        display: 'block',
        color: '#999',
        fontSize: '0.8rem',
        marginTop: '4px',
    }
};

export default WidgetPicker;
