import React, { useState, useEffect, useRef } from 'react';
import { nodeService, NodeManifest } from '../../services/NodeService';

interface NodeSelectorProps {
    label: string;
    value: string;
    onChange: (nodeType: string) => void;
    filterNodeTypes?: string[]; // Optional filter for specific node types
    helpText?: string;
    isHelpVisible?: boolean;
}

/**
 * NodeSelector - Dropdown with search functionality for selecting Node Types from Library
 * 
 * IMPORTANT: This component selects Node TYPES (definitions from Library/Database),
 * NOT node instances from graph.nodes (runtime instances in Logic Graph viewport)
 * 
 * Flow:
 * 1. Load available Node Types from Library via NodeService
 * 2. Filter by type if specified (e.g., only "CalculateStatNode" for Combined mode)
 * 3. User searches/selects a Node Type
 * 4. Selected type is stored in widget props (e.g., combinedNodeId: "CalculateStatNode")
 */
const NodeSelector: React.FC<NodeSelectorProps> = ({
    label,
    value,
    onChange,
    filterNodeTypes,
    helpText,
    isHelpVisible
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [availableNodeTypes, setAvailableNodeTypes] = useState<NodeManifest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Load Node Types from Library (Database) via NodeService
    useEffect(() => {
        const loadNodeTypes = async () => {
            setIsLoading(true);
            const allNodeTypes = await nodeService.getAvailableNodeTypes();
            
            // Filter by type if specified (e.g., only CalculateStatNode for Combined mode)
            const filteredTypes = filterNodeTypes && filterNodeTypes.length > 0
                ? nodeService.filterByType(allNodeTypes, filterNodeTypes)
                : allNodeTypes;
            
            console.log(`[NodeSelector] Loaded ${filteredTypes.length} node types (filtered from ${allNodeTypes.length})`);
            setAvailableNodeTypes(filteredTypes);
            setIsLoading(false);
        };
        
        loadNodeTypes();
    }, [filterNodeTypes]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Filter node types based on search term
    const filteredNodeTypes = nodeService.searchNodes(availableNodeTypes, searchTerm);

    // Get selected node type for display
    const selectedNodeType = availableNodeTypes.find(n => n.type === value);
    const displayValue = selectedNodeType 
        ? nodeService.getDisplayName(selectedNodeType)
        : value 
            ? `Selected: ${value}`
            : isLoading
                ? 'Loading nodes...'
                : 'Select a node type...';

    const handleSelect = (nodeType: string) => {
        onChange(nodeType);
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <div style={styles.container}>
            <div style={styles.labelRow}>
                <label style={styles.label}>{label}</label>
                {isHelpVisible && helpText && (
                    <span style={styles.helpIcon} title={helpText}>ℹ️</span>
                )}
            </div>

            <div style={styles.dropdownContainer} ref={dropdownRef}>
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    style={styles.selectButton}
                    disabled={isLoading}
                >
                    <span style={styles.selectValue}>{displayValue}</span>
                    <span style={styles.arrow}>{isOpen ? '▲' : '▼'}</span>
                </button>

                {isOpen && (
                    <div style={styles.dropdownMenu}>
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search node types..."
                            style={styles.searchInput}
                            autoFocus
                        />

                        <div style={styles.nodeList}>
                            {filteredNodeTypes.length === 0 ? (
                                <div style={styles.noResults}>
                                    {availableNodeTypes.length === 0 
                                        ? '⚠️ No nodes in Library. Add nodes first.'
                                        : '🔍 No matching node types found.'}
                                </div>
                            ) : (
                                filteredNodeTypes.map(node => (
                                    <button
                                        key={node.type}
                                        type="button"
                                        onClick={() => handleSelect(node.type)}
                                        style={{
                                            ...styles.nodeItem,
                                            ...(value === node.type ? styles.nodeItemSelected : {})
                                        }}
                                    >
                                        <div style={styles.nodeType}>
                                            {node.name}
                                        </div>
                                        <div style={styles.nodeCategory}>
                                            {node.category} • {node.type}
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        marginBottom: '12px',
    },
    labelRow: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    label: {
        fontSize: '13px',
        fontWeight: 500,
        color: '#e0e0e0',
    },
    helpIcon: {
        fontSize: '12px',
        cursor: 'help',
        color: '#888',
    },
    dropdownContainer: {
        position: 'relative',
        width: '100%',
    },
    selectButton: {
        width: '100%',
        padding: '8px 12px',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        color: '#e0e0e0',
        fontSize: '13px',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transition: 'border-color 0.2s',
    },
    selectValue: {
        flex: 1,
        textAlign: 'left',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    arrow: {
        fontSize: '10px',
        marginLeft: '8px',
    },
    dropdownMenu: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        marginTop: '4px',
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        zIndex: 1000,
        maxHeight: '300px',
        display: 'flex',
        flexDirection: 'column',
    },
    searchInput: {
        width: '100%',
        padding: '8px 12px',
        backgroundColor: '#1e1e1e',
        border: 'none',
        borderBottom: '1px solid #444',
        color: '#e0e0e0',
        fontSize: '13px',
        outline: 'none',
    },
    nodeList: {
        overflowY: 'auto',
        maxHeight: '250px',
    },
    nodeItem: {
        width: '100%',
        padding: '8px 12px',
        backgroundColor: 'transparent',
        border: 'none',
        borderBottom: '1px solid #333',
        color: '#e0e0e0',
        fontSize: '12px',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background-color 0.2s',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
    },
    nodeItemSelected: {
        backgroundColor: '#007acc',
    },
    nodeType: {
        fontWeight: 500,
        fontSize: '13px',
    },
    nodeCategory: {
        fontSize: '11px',
        color: '#888',
    },
    noResults: {
        padding: '16px',
        textAlign: 'center',
        color: '#888',
        fontSize: '12px',
    },
    hint: {
        fontSize: '11px',
        color: '#888',
        marginTop: '4px',
    },
    code: {
        backgroundColor: '#1e1e1e',
        padding: '2px 6px',
        borderRadius: '3px',
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#4caf50',
    },
};

export default NodeSelector;
