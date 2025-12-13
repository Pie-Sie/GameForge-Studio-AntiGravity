import React, { useState, useEffect } from 'react';
import NodeCard from './NodeCard';
import { EventBus } from '../../ecs/EventBus';
import { dataService } from '../../data/dataService';

interface NodeManifest {
    type: string;
    name: string;
    category: string;
    description: string;
}

interface TaskManifest {
    id: string;
    name: string;
    description: string;
    status: string;
}

interface GroupedNodes {
    [category: string]: NodeManifest[];
}

interface GroupedTasks {
    [status: string]: TaskManifest[];
}

type LibraryTab = 'nodes' | 'tasks';

const NodeLibraryPanel: React.FC = () => {
    const [groupedNodes, setGroupedNodes] = useState<GroupedNodes>({});
    const [groupedTasks, setGroupedTasks] = useState<GroupedTasks>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedNodeType, setSelectedNodeType] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<LibraryTab>('nodes');

    useEffect(() => {
        const fetchManifest = async () => {
            try {
                setIsLoading(true);
                
                // Load nodes
                const nodeData = await dataService.getAll<NodeManifest>('NODES');
                
                // Deduplicate nodes by type (fix for duplicate entries in database)
                const uniqueNodesMap = new Map<string, NodeManifest>();
                for (const node of nodeData) {
                    if (!uniqueNodesMap.has(node.type)) {
                        uniqueNodesMap.set(node.type, node);
                    }
                }
                
                const nodeGroups: GroupedNodes = {};
                for (const node of uniqueNodesMap.values()) {
                    if (!nodeGroups[node.category]) {
                        nodeGroups[node.category] = [];
                    }
                    nodeGroups[node.category].push(node);
                }
                setGroupedNodes(nodeGroups);
                
                // Load tasks
                const taskData = await dataService.getAll<TaskManifest>('TASKS');
                
                // Deduplicate tasks by id
                const uniqueTasksMap = new Map<string, TaskManifest>();
                for (const task of taskData) {
                    if (!uniqueTasksMap.has(task.id)) {
                        uniqueTasksMap.set(task.id, task);
                    }
                }
                
                const taskGroups: GroupedTasks = {};
                for (const task of uniqueTasksMap.values()) {
                    if (!taskGroups[task.status]) {
                        taskGroups[task.status] = [];
                    }
                    taskGroups[task.status].push(task);
                }
                setGroupedTasks(taskGroups);
                
                setError(null);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setIsLoading(false);
            }
        };

        fetchManifest();
    }, []);

    const handleNodeSelect = (nodeType: string) => {
        setSelectedNodeType(prevType => {
            const newSelectedType = prevType === nodeType ? null : nodeType;
            if (newSelectedType) {
                EventBus.getInstance().publish('preview:node', { nodeType: newSelectedType });
            } else {
                EventBus.getInstance().publish('preview:clear');
            }
            return newSelectedType;
        });
    };

    const handleTaskSelect = (taskId: string) => {
        // For now, just log. Later this will create a task node
        console.log('Selected task:', taskId);
        EventBus.getInstance().publish('preview:task', { taskId });
    };

    return (
        <div id="node-library-panel-root" style={styles.panelContainer}>
            {/* Content Area - No internal tabs, LeftSidebar handles tab switching */}
            <div id="node-library-content" style={styles.tabContent}>
                {isLoading && <p>Loading...</p>}
                {error && <p style={styles.errorText}>Error: {error}</p>}
                
                {!isLoading && !error && activeTab === 'nodes' && (
                    Object.entries(groupedNodes).map(([category, nodes]) => (
                        <div key={category} style={styles.categoryGroup}>
                            <h6 style={styles.categoryHeader}>{category}</h6>
                            <div style={styles.grid}>
                                {(nodes as NodeManifest[]).map((node, idx) => (
                                    <NodeCard 
                                        key={`${node.type}-${idx}`}
                                        type={node.type}
                                        name={node.name}
                                        description={node.description}
                                        isSelected={selectedNodeType === node.type}
                                        onClick={() => handleNodeSelect(node.type)}
                                    />
                                ))}
                            </div>
                        </div>
                    ))
                )}
                
                {!isLoading && !error && activeTab === 'tasks' && (
                    Object.entries(groupedTasks).map(([status, tasks]) => (
                        <div key={status} style={styles.categoryGroup}>
                            <h6 style={styles.categoryHeader}>{status.charAt(0).toUpperCase() + status.slice(1)}</h6>
                            <div style={styles.grid}>
                                {(tasks as TaskManifest[]).map((task, idx) => (
                                    <div 
                                        key={`${task.id}-${idx}`}
                                        style={styles.taskCard}
                                        onClick={() => handleTaskSelect(task.id)}
                                        draggable
                                        onDragStart={(e) => {
                                            e.dataTransfer.setData('text/plain', `task:${task.id}`);
                                            e.dataTransfer.effectAllowed = 'copy';
                                        }}
                                    >
                                        <h6 style={styles.taskName}>{task.name}</h6>
                                        <p style={styles.taskDescription}>{task.description}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

const styles: { [key: string]: React.CSSProperties } = {
    panelContainer: {
        width: '250px',
        height: '100%',
        backgroundColor: '#2d2d2d',
        borderRight: '1px solid #444',
        padding: '1rem',
        overflowY: 'auto',
    },
    tabContainer: {
        display: 'flex',
        marginBottom: '1rem',
        borderBottom: '1px solid #444',
    },
    tab: {
        flex: 1,
        padding: '0.5rem 1rem',
        backgroundColor: '#3e3e42',
        // Avoid React style warning: don't mix 'border' shorthand with specific borderBottomColor
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        color: '#ccc',
        cursor: 'pointer',
        borderBottom: '2px solid transparent',
    },
    activeTab: {
        backgroundColor: '#1e1e1e',
        color: '#fff',
        borderBottom: '2px solid #007acc',
    },
    tabContent: {
        flex: 1,
    },
    errorText: {
        color: '#ff8080',
    },
    categoryGroup: {
        marginBottom: '1.5rem',
    },
    categoryHeader: {
        margin: '0 0 0.75rem 0',
        color: '#ccc',
        fontSize: '0.8rem',
        textTransform: 'uppercase',
        borderBottom: '1px solid #444',
        paddingBottom: '0.5rem',
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '0.5rem',
    },
    taskCard: {
        backgroundColor: '#3e3e42',
        padding: '0.75rem',
        borderRadius: '4px',
        border: '1px solid #555',
        cursor: 'grab',
        userSelect: 'none',
        transition: 'background-color 0.2s',
    },
    taskName: {
        margin: '0 0 0.5rem 0',
        color: '#eee',
        fontSize: '0.9rem',
    },
    taskDescription: {
        margin: 0,
        color: '#aaa',
        fontSize: '0.75rem',
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
    }
};

export default NodeLibraryPanel;
