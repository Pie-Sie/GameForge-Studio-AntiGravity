import React, { useState, useEffect } from 'react';
import { NodeRegistry } from '../services/NodeRegistry';

/**
 * Logic Graph Node Palette
 * 
 * Zeigt alle verfügbaren Node-Types in kategorisierten Gruppen.
 * Template Admin kann Nodes per Drag & Drop in den Logic Graph Viewport ziehen.
 * 
 * Categories:
 * - Math Nodes: AddNode, SubtractNode, MultiplyNode, DivideNode
 * - Value Nodes: SingleValueNode, MultiValueNode
 * - Stat Nodes: GetStatNode, SetStatNode
 * - Logic Nodes: IfElseNode, CompareNode
 * - Event Nodes: OnCollisionEventNode, OnKeyPressEventNode
 * - Action Nodes: ModifyHealthActionNode, CreateEntityActionNode, DestroyEntityActionNode
 * 
 * @component
 */

interface NodeDefinition {
    type: string;
    displayName: string;
    description: string;
    category: 'Math' | 'Value' | 'Stat' | 'Logic' | 'Event' | 'Action' | 'Data';
    icon?: string;
}

// Node Registry mit allen verfügbaren Nodes
const NODE_DEFINITIONS: NodeDefinition[] = [
    // Math Nodes
    {
        type: 'AddNode',
        displayName: 'Add',
        description: 'Addiert zwei Zahlen (a + b)',
        category: 'Math',
        icon: '➕'
    },
    {
        type: 'SubtractNode',
        displayName: 'Subtract',
        description: 'Subtrahiert zwei Zahlen (a - b)',
        category: 'Math',
        icon: '➖'
    },
    {
        type: 'MultiplyNode',
        displayName: 'Multiply',
        description: 'Multipliziert zwei Zahlen (a × b)',
        category: 'Math',
        icon: '✖️'
    },
    {
        type: 'DivideNode',
        displayName: 'Divide',
        description: 'Dividiert zwei Zahlen (a ÷ b)',
        category: 'Math',
        icon: '➗'
    },

    // Value Nodes
    {
        type: 'SingleValueNode',
        displayName: 'Single Value',
        description: 'Ein einzelner konstanter Wert',
        category: 'Value',
        icon: '1️⃣'
    },
    {
        type: 'MultiValueNode',
        displayName: 'Multi Value',
        description: 'Mehrere konstante Werte',
        category: 'Value',
        icon: '🔢'
    },

    // Stat Nodes
    {
        type: 'GetStatNode',
        displayName: 'Get Stat',
        description: 'Liest einen Stat-Wert aus der Database',
        category: 'Stat',
        icon: '📥'
    },
    {
        type: 'SetStatNode',
        displayName: 'Set Stat',
        description: 'Schreibt einen Stat-Wert in die Database',
        category: 'Stat',
        icon: '📤'
    },
    {
        type: 'CalculateStatNode',
        displayName: 'Calculate Stat',
        description: 'Berechnet einen Stat aus anderen Stats',
        category: 'Stat',
        icon: '🧮'
    },

    // Logic Nodes
    {
        type: 'IfElseNode',
        displayName: 'If/Else',
        description: 'Verzweigung basierend auf Bedingung',
        category: 'Logic',
        icon: '🔀'
    },
    {
        type: 'CompareNode',
        displayName: 'Compare',
        description: 'Vergleicht zwei Werte (>, <, ==, !=)',
        category: 'Logic',
        icon: '⚖️'
    },

    // Event Nodes
    {
        type: 'OnCollisionEventNode',
        displayName: 'On Collision',
        description: 'Wird ausgelöst bei Kollision',
        category: 'Event',
        icon: '💥'
    },
    {
        type: 'OnKeyPressEventNode',
        displayName: 'On Key Press',
        description: 'Wird ausgelöst bei Tastendruck',
        category: 'Event',
        icon: '⌨️'
    },

    // Action Nodes
    {
        type: 'ModifyHealthActionNode',
        displayName: 'Modify Health',
        description: 'Ändert Health eines Entity',
        category: 'Action',
        icon: '❤️'
    },
    {
        type: 'CreateEntityActionNode',
        displayName: 'Create Entity',
        description: 'Erstellt ein neues Entity',
        category: 'Action',
        icon: '➕'
    },
    {
        type: 'DestroyEntityActionNode',
        displayName: 'Destroy Entity',
        description: 'Zerstört ein Entity',
        category: 'Action',
        icon: '💀'
    },

    // Data Nodes
    {
        type: 'GetComponentValueNode',
        displayName: 'Get Component',
        description: 'Liest Component-Wert',
        category: 'Data',
        icon: '📖'
    },
    {
        type: 'SetComponentValueNode',
        displayName: 'Set Component',
        description: 'Schreibt Component-Wert',
        category: 'Data',
        icon: '✏️'
    },
    {
        type: 'CounterNode',
        displayName: 'Counter',
        description: 'Zählt hoch/runter',
        category: 'Data',
        icon: '🔢'
    }
];

const LogicGraphNodePalette: React.FC = () => {
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['Math', 'Value', 'Stat', 'Control', 'Logic', 'Event']));
    const [searchQuery, setSearchQuery] = useState('');
    const [nodeDefinitions, setNodeDefinitions] = useState<NodeDefinition[]>(NODE_DEFINITIONS);

    // Load nodes from NodeRegistry on mount
    useEffect(() => {
        const manifests = NodeRegistry.getAllManifests();
        const dynamicNodes: NodeDefinition[] = manifests.map(m => ({
            type: m.type,
            displayName: m.name,
            description: m.description,
            category: m.category as any,
            icon: getCategoryIcon(m.category)
        }));

        // Merge with hardcoded nodes (remove duplicates)
        const allNodes = [...NODE_DEFINITIONS];
        dynamicNodes.forEach(dn => {
            if (!allNodes.find(n => n.type === dn.type)) {
                allNodes.push(dn);
            }
        });

        setNodeDefinitions(allNodes);
        // console.log('[LogicGraphNodePalette] Loaded nodes:', { total: allNodes.length, fromRegistry: dynamicNodes.length });
    }, []);

    // Helper function to get icon for category
    const getCategoryIcon = (category: string): string => {
        const iconMap: Record<string, string> = {
            'Math': '➕',
            'Value': '1️⃣',
            'Stat': '📊',
            'Logic': '🔀',
            'Event': '⚡',
            'Action': '🎬',
            'Data': '💾',
            'Control': '🕹️'
        };
        return iconMap[category] || '📦';
    };

    // Group nodes by category
    const nodesByCategory = nodeDefinitions.reduce((acc: Record<string, NodeDefinition[]>, node) => {
        if (!acc[node.category]) {
            acc[node.category] = [];
        }
        acc[node.category].push(node);
        return acc;
    }, {});

    // Filter nodes by search query
    const filteredNodesByCategory = Object.entries(nodesByCategory).reduce((acc: Record<string, NodeDefinition[]>, [category, nodes]) => {
        const filtered = (nodes as NodeDefinition[]).filter(node =>
            node.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            node.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
        if (filtered.length > 0) {
            acc[category] = filtered;
        }
        return acc;
    }, {});

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(category)) {
                newSet.delete(category);
            } else {
                newSet.add(category);
            }
            return newSet;
        });
    };

    const handleDragStart = (e: React.DragEvent, nodeType: string) => {
        e.dataTransfer.effectAllowed = 'copy';
        // Use custom MIME type to prevent browser from using visible text content
        e.dataTransfer.setData('application/x-gameforge-nodetype', nodeType);
        // Fallback for compatibility
        e.dataTransfer.setData('text/plain', nodeType);
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h3 style={styles.title}>Node Palette</h3>
                <input
                    type="text"
                    placeholder="Search nodes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={styles.searchInput}
                />
            </div>

            <div style={styles.categoriesContainer}>
                {Object.entries(filteredNodesByCategory).map(([category, nodes]) => (
                    <div key={category} style={styles.category}>
                        <div
                            style={styles.categoryHeader}
                            onClick={() => toggleCategory(category)}
                        >
                            <span style={styles.categoryIcon}>
                                {expandedCategories.has(category) ? '▼' : '▶'}
                            </span>
                            <span style={styles.categoryName}>{category}</span>
                            <span style={styles.categoryCount}>{nodes.length}</span>
                        </div>

                        {expandedCategories.has(category) && (
                            <div style={styles.nodesContainer}>
                                {nodes.map((node) => (
                                    <div
                                        key={node.type}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, node.type)}
                                        style={styles.nodeCard}
                                        title={node.description}
                                    >
                                        <span style={styles.nodeIcon}>{node.icon || '📦'}</span>
                                        <div style={styles.nodeContent}>
                                            <div style={styles.nodeName}>{node.displayName}</div>
                                            <div style={styles.nodeDescription}>{node.description}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {Object.keys(filteredNodesByCategory).length === 0 && (
                <div style={styles.emptyState}>
                    No nodes found for "{searchQuery}"
                </div>
            )}
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    container: {
        width: '100%',
        height: '100%',
        backgroundColor: '#1e1e1e',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
    },
    header: {
        padding: '12px',
        borderBottom: '1px solid #333',
    },
    title: {
        fontSize: '14px',
        fontWeight: 600,
        color: '#cccccc',
        margin: '0 0 8px 0',
    },
    searchInput: {
        width: '100%',
        padding: '6px 8px',
        backgroundColor: '#3c3c3c',
        color: '#cccccc',
        border: '1px solid #3c3c3c',
        borderRadius: '4px',
        fontSize: '12px',
        outline: 'none',
    },
    categoriesContainer: {
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
    },
    category: {
        borderBottom: '1px solid #2d2d2d',
    },
    categoryHeader: {
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        cursor: 'pointer',
        backgroundColor: '#252526',
        userSelect: 'none',
    },
    categoryIcon: {
        fontSize: '10px',
        color: '#858585',
    },
    categoryName: {
        flex: 1,
        fontSize: '12px',
        fontWeight: 500,
        color: '#cccccc',
    },
    categoryCount: {
        fontSize: '11px',
        color: '#858585',
        backgroundColor: '#3c3c3c',
        padding: '2px 6px',
        borderRadius: '10px',
    },
    nodesContainer: {
        padding: '4px 0',
    },
    nodeCard: {
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '8px',
        cursor: 'grab',
        backgroundColor: '#1e1e1e',
        borderLeft: '3px solid transparent',
        transition: 'all 0.15s ease',
        userSelect: 'none', // Prevent text selection during drag
        WebkitUserSelect: 'none', // Safari
    },
    nodeIcon: {
        fontSize: '16px',
        marginTop: '2px',
    },
    nodeContent: {
        flex: 1,
        minWidth: 0,
    },
    nodeName: {
        fontSize: '12px',
        fontWeight: 500,
        color: '#cccccc',
        marginBottom: '2px',
    },
    nodeDescription: {
        fontSize: '11px',
        color: '#858585',
        lineHeight: '1.3',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
    },
    emptyState: {
        padding: '24px 12px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#858585',
    },
};

// Add hover effect with CSS-in-JS workaround
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = `
        .node-card:hover {
            background-color: #2a2a2a !important;
            border-left-color: #0e639c !important;
        }
        .node-card:active {
            cursor: grabbing !important;
        }
        .category-header:hover {
            background-color: #2a2a2a !important;
        }
    `;
    document.head.appendChild(style);
}

export default LogicGraphNodePalette;
