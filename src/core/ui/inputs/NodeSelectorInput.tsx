import React, { useState, useEffect } from 'react';
import { Graph } from '../../graph/Graph';
import { NodeBase } from '../../graph/NodeBase';
import InspectorHelpTooltip from '../InspectorHelpTooltip';

interface NodeSelectorInputProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    graph?: Graph; // Optional: Pass the current graph instance
    isHelpVisible?: boolean;
    helpText?: string;
    nodeFilter?: (node: NodeBase) => boolean; // Optional: Filter which nodes to show
}

/**
 * NodeSelectorInput - Input with button to select node from Logic Graph
 * 
 * Features:
 * - Shows current node ID (or "None")
 * - Button opens modal with available nodes
 * - Click node → ID auto-fills
 * - Clear button to remove selection
 */
const NodeSelectorInput: React.FC<NodeSelectorInputProps> = ({
    label,
    value,
    onChange,
    graph,
    isHelpVisible = false,
    helpText = '',
    nodeFilter
}) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [availableNodes, setAvailableNodes] = useState<NodeBase[]>([]);

    // Load available nodes from graph
    useEffect(() => {
        if (graph) {
            let nodes = Array.from(graph.nodes.values());
            if (nodeFilter) {
                nodes = nodes.filter(nodeFilter);
            }
            setAvailableNodes(nodes);
        }
    }, [graph, nodeFilter]);

    const handleOpenModal = () => {
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const handleSelectNode = (nodeId: string) => {
        onChange(nodeId);
        setIsModalOpen(false);
    };

    const handleClear = () => {
        onChange('');
    };

    const selectedNode = availableNodes.find(n => n.id === value);

    return (
        <div style={styles.container}>
            <div style={styles.labelRow}>
                <label style={styles.label}>{label}</label>
                {isHelpVisible && helpText && (
                    <InspectorHelpTooltip text={helpText} />
                )}
            </div>
            
            <div style={styles.inputRow}>
                <div style={styles.valueDisplay}>
                    {value ? (
                        <span style={styles.nodeId} title={value}>
                            {selectedNode ? `${selectedNode.constructor.name}` : value.substring(0, 8)}
                        </span>
                    ) : (
                        <span style={styles.noValue}>None</span>
                    )}
                </div>
                
                <button 
                    type="button"
                    onClick={handleOpenModal} 
                    style={styles.selectButton}
                    title="Select node from Logic Graph"
                >
                    📋 Select
                </button>
                
                {value && (
                    <button 
                        type="button"
                        onClick={handleClear} 
                        style={styles.clearButton}
                        title="Clear selection"
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Node Selection Modal */}
            {isModalOpen && (
                <div style={styles.modalOverlay} onClick={handleCloseModal}>
                    <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                        <div style={styles.modalHeader}>
                            <h3 style={styles.modalTitle}>Select Node from Logic Graph</h3>
                            <button onClick={handleCloseModal} style={styles.modalCloseButton}>✕</button>
                        </div>
                        
                        <div style={styles.modalBody}>
                            {availableNodes.length === 0 ? (
                                <div style={styles.noNodes}>
                                    <p>⚠️ No nodes available in Logic Graph</p>
                                    <p style={styles.hint}>
                                        Go to <strong>Logic Graph</strong> tab and add nodes first.
                                    </p>
                                </div>
                            ) : (
                                <ul style={styles.nodeList}>
                                    {availableNodes.map((node) => {
                                        const nodeType = node.constructor.name;
                                        const isSelected = node.id === value;
                                        
                                        return (
                                            <li 
                                                key={node.id} 
                                                style={{
                                                    ...styles.nodeListItem,
                                                    ...(isSelected ? styles.nodeListItemSelected : {})
                                                }}
                                                onClick={() => handleSelectNode(node.id)}
                                            >
                                                <div style={styles.nodeInfo}>
                                                    <span style={styles.nodeType}>{nodeType}</span>
                                                    <span style={styles.nodeIdSmall}>{node.id.substring(0, 8)}...</span>
                                                </div>
                                                {isSelected && <span style={styles.checkmark}>✓</span>}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                        
                        <div style={styles.modalFooter}>
                            <button onClick={handleCloseModal} style={styles.cancelButton}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        marginBottom: '0.75rem',
    },
    labelRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.25rem',
    },
    label: {
        fontSize: '0.85rem',
        color: '#ccc',
        fontWeight: 500,
    },
    inputRow: {
        display: 'flex',
        gap: '0.5rem',
        alignItems: 'center',
    },
    valueDisplay: {
        flex: 1,
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '4px',
        padding: '0.5rem',
        minHeight: '32px',
        display: 'flex',
        alignItems: 'center',
    },
    nodeId: {
        color: '#e0e0e0',
        fontSize: '0.85rem',
        fontFamily: 'monospace',
    },
    noValue: {
        color: '#888',
        fontSize: '0.85rem',
        fontStyle: 'italic',
    },
    selectButton: {
        backgroundColor: '#007acc',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        padding: '0.5rem 0.75rem',
        fontSize: '0.85rem',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
    },
    clearButton: {
        backgroundColor: '#5a2a2a',
        color: '#fff',
        border: 'none',
        borderRadius: '4px',
        padding: '0.5rem',
        fontSize: '0.85rem',
        cursor: 'pointer',
        width: '32px',
        height: '32px',
    },
    modalOverlay: {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
    },
    modalContent: {
        backgroundColor: '#2a2a2a',
        border: '1px solid #444',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '600px',
        maxHeight: '80vh',
        display: 'flex',
        flexDirection: 'column',
    },
    modalHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        borderBottom: '1px solid #444',
    },
    modalTitle: {
        margin: 0,
        fontSize: '1.1rem',
        color: '#e0e0e0',
    },
    modalCloseButton: {
        backgroundColor: 'transparent',
        border: 'none',
        color: '#e0e0e0',
        fontSize: '1.5rem',
        cursor: 'pointer',
        padding: '0',
        width: '32px',
        height: '32px',
    },
    modalBody: {
        flex: 1,
        overflowY: 'auto',
        padding: '1rem',
    },
    noNodes: {
        textAlign: 'center',
        color: '#ffa726',
        padding: '2rem',
    },
    hint: {
        fontSize: '0.85rem',
        color: '#888',
        marginTop: '0.5rem',
    },
    nodeList: {
        listStyle: 'none',
        padding: 0,
        margin: 0,
    },
    nodeListItem: {
        padding: '0.75rem',
        borderBottom: '1px solid #333',
        cursor: 'pointer',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        transition: 'background-color 0.2s',
    },
    nodeListItemSelected: {
        backgroundColor: '#3a4a5a',
    },
    nodeInfo: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    },
    nodeType: {
        color: '#e0e0e0',
        fontSize: '0.9rem',
        fontWeight: 500,
    },
    nodeIdSmall: {
        color: '#888',
        fontSize: '0.75rem',
        fontFamily: 'monospace',
    },
    checkmark: {
        color: '#4caf50',
        fontSize: '1.2rem',
    },
    modalFooter: {
        padding: '1rem',
        borderTop: '1px solid #444',
        display: 'flex',
        justifyContent: 'flex-end',
    },
    cancelButton: {
        backgroundColor: '#4a4a4a',
        color: '#e0e0e0',
        border: '1px solid #666',
        borderRadius: '4px',
        padding: '0.5rem 1rem',
        fontSize: '0.9rem',
        cursor: 'pointer',
    },
};

export default NodeSelectorInput;
