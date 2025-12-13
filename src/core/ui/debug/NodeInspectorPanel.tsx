import React, { useState, useEffect, useRef } from 'react';
import { NodeExecutionMonitor, NodeInspectorData, NodePerformanceMetrics } from '../../debug/NodeExecutionMonitor';
import { EventBus } from '../../ecs/EventBus';
import styles from './NodeInspectorPanel.module.css';

interface NodeInspectorPanelProps {
    selectedNodeId?: string;
    onNodeSelect?: (nodeId: string) => void;
}

const NodeInspectorPanel: React.FC<NodeInspectorPanelProps> = ({
    selectedNodeId,
    onNodeSelect
}) => {
    const [nodeData, setNodeData] = useState<NodeInspectorData[]>([]);
    const [selectedNode, setSelectedNode] = useState<NodeInspectorData | null>(null);
    const [performanceMetrics, setPerformanceMetrics] = useState<NodePerformanceMetrics | null>(null);
    const [executionHistory, setExecutionHistory] = useState<any[]>([]);
    const [isEnabled, setIsEnabled] = useState(false);
    const [filter, setFilter] = useState<'all' | 'executing' | 'errors' | 'breakpoints'>('all');
    const [autoRefresh, setAutoRefresh] = useState(true);

    const nodeMonitor = useRef<NodeExecutionMonitor>();
    const eventBus = useRef<EventBus>();
    const refreshInterval = useRef<NodeJS.Timeout>();

    useEffect(() => {
        nodeMonitor.current = NodeExecutionMonitor.getInstance();
        eventBus.current = EventBus.getInstance();

        // Check if monitoring is enabled
        setIsEnabled(nodeMonitor.current.getStats().isEnabled);

        // Setup event subscriptions
        const unsubscribeExecutionStart = eventBus.current.subscribe('node:execution-start', () => {
            if (autoRefresh) refreshData();
        });

        const unsubscribeExecutionEnd = eventBus.current.subscribe('node:execution-end', () => {
            if (autoRefresh) refreshData();
        });

        const unsubscribeBreakpoint = eventBus.current.subscribe('node:breakpoint', () => {
            refreshData();
        });

        // Initial data load
        refreshData();

        // Setup auto-refresh
        if (autoRefresh) {
            refreshInterval.current = setInterval(refreshData, 1000);
        }

        return () => {
            unsubscribeExecutionStart();
            unsubscribeExecutionEnd();
            unsubscribeBreakpoint();

            if (refreshInterval.current) {
                clearInterval(refreshInterval.current);
            }
        };
    }, [autoRefresh]);

    // Update selected node when external selection changes
    useEffect(() => {
        if (selectedNodeId) {
            const node = nodeMonitor.current?.getNodeData(selectedNodeId);
            if (node) {
                setSelectedNode(node);
                loadNodeDetails(selectedNodeId);
            }
        }
    }, [selectedNodeId]);

    const refreshData = () => {
        if (!nodeMonitor.current) return;

        const allNodes = nodeMonitor.current.getAllNodeData();
        setNodeData(allNodes);

        // Update selected node if it exists
        if (selectedNode) {
            const updated = nodeMonitor.current.getNodeData(selectedNode.nodeId);
            if (updated) {
                setSelectedNode(updated);
                loadNodeDetails(selectedNode.nodeId);
            }
        }
    };

    const loadNodeDetails = (nodeId: string) => {
        if (!nodeMonitor.current) return;

        const metrics = nodeMonitor.current.getPerformanceMetrics(nodeId);
        const history = nodeMonitor.current.getNodeHistory(nodeId);

        setPerformanceMetrics(metrics);
        setExecutionHistory(history);
    };

    const enableMonitoring = () => {
        nodeMonitor.current?.enable();
        setIsEnabled(true);
    };

    const toggleBreakpoint = (nodeId: string) => {
        if (!nodeMonitor.current) return;

        const node = nodeMonitor.current.getNodeData(nodeId);
        if (node?.isBreakpoint) {
            nodeMonitor.current.removeBreakpoint(nodeId);
        } else {
            nodeMonitor.current.setBreakpoint(nodeId);
        }

        refreshData();
    };

    const clearHistory = () => {
        nodeMonitor.current?.clearHistory();
        setExecutionHistory([]);
        refreshData();
    };

    const handleNodeClick = (node: NodeInspectorData) => {
        setSelectedNode(node);
        loadNodeDetails(node.nodeId);
        onNodeSelect?.(node.nodeId);
    };

    const getFilteredNodes = () => {
        return nodeData.filter(node => {
            switch (filter) {
                case 'executing': return node.isExecuting;
                case 'errors': return node.errors && node.errors.length > 0;
                case 'breakpoints': return node.isBreakpoint;
                default: return true;
            }
        });
    };

    const formatTime = (ms: number) => {
        if (ms < 1) return `${(ms * 1000).toFixed(1)}μs`;
        if (ms < 1000) return `${ms.toFixed(1)}ms`;
        return `${(ms / 1000).toFixed(2)}s`;
    };

    const formatTimestamp = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString();
    };

    if (!isEnabled) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3>🔍 Node Inspector</h3>
                </div>
                <div className={styles.disabledState}>
                    <p>Node execution monitoring is disabled.</p>
                    <button onClick={enableMonitoring} className={styles.enableButton}>
                        Enable Monitoring
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3>🔍 Node Inspector</h3>
                <div className={styles.headerControls}>
                    <label className={styles.autoRefreshToggle}>
                        <input
                            type="checkbox"
                            checked={autoRefresh}
                            onChange={(e) => setAutoRefresh(e.target.checked)}
                        />
                        Auto-refresh
                    </label>
                    <button onClick={refreshData} className={styles.refreshButton}>
                        🔄
                    </button>
                </div>
            </div>

            <div className={styles.filters}>
                <button
                    className={filter === 'all' ? styles.filterActive : styles.filter}
                    onClick={() => setFilter('all')}
                >
                    All ({nodeData.length})
                </button>
                <button
                    className={filter === 'executing' ? styles.filterActive : styles.filter}
                    onClick={() => setFilter('executing')}
                >
                    Executing ({nodeData.filter(n => n.isExecuting).length})
                </button>
                <button
                    className={filter === 'errors' ? styles.filterActive : styles.filter}
                    onClick={() => setFilter('errors')}
                >
                    Errors ({nodeData.filter(n => n.errors && n.errors.length > 0).length})
                </button>
                <button
                    className={filter === 'breakpoints' ? styles.filterActive : styles.filter}
                    onClick={() => setFilter('breakpoints')}
                >
                    Breakpoints ({nodeData.filter(n => n.isBreakpoint).length})
                </button>
            </div>

            <div className={styles.content}>
                <div className={styles.nodeList}>
                    <div className={styles.nodeListHeader}>
                        <span>Node ID</span>
                        <span>Type</span>
                        <span>Status</span>
                        <span>Exec Time</span>
                        <span>Count</span>
                    </div>

                    {getFilteredNodes().map(node => (
                        <div
                            key={node.nodeId}
                            className={`${styles.nodeItem} ${selectedNode?.nodeId === node.nodeId ? styles.nodeItemSelected : ''}`}
                            onClick={() => handleNodeClick(node)}
                        >
                            <span className={styles.nodeId}>{node.nodeId}</span>
                            <span className={styles.nodeType}>{node.nodeType}</span>
                            <span className={styles.nodeStatus}>
                                {node.isExecuting && <span className={styles.statusExecuting}>▶️</span>}
                                {node.isBreakpoint && <span className={styles.statusBreakpoint}>🛑</span>}
                                {node.errors && node.errors.length > 0 && <span className={styles.statusError}>❌</span>}
                                {!node.isExecuting && !node.isBreakpoint && (!node.errors || node.errors.length === 0) &&
                                    <span className={styles.statusNormal}>✅</span>}
                            </span>
                            <span className={styles.executionTime}>{formatTime(node.executionTime)}</span>
                            <span className={styles.executionCount}>{node.executionCount}</span>
                        </div>
                    ))}

                    {getFilteredNodes().length === 0 && (
                        <div className={styles.emptyState}>
                            No nodes match the current filter.
                        </div>
                    )}
                </div>

                {selectedNode && (
                    <div className={styles.nodeDetails}>
                        <div className={styles.nodeDetailsHeader}>
                            <h4>📋 {selectedNode.nodeId} Details</h4>
                            <div className={styles.nodeActions}>
                                <button
                                    onClick={() => toggleBreakpoint(selectedNode.nodeId)}
                                    className={selectedNode.isBreakpoint ? styles.removeBreakpoint : styles.addBreakpoint}
                                >
                                    {selectedNode.isBreakpoint ? '🔓 Remove Breakpoint' : '🛑 Add Breakpoint'}
                                </button>
                            </div>
                        </div>

                        <div className={styles.nodeInfo}>
                            <div className={styles.infoSection}>
                                <h5>ℹ️ Basic Info</h5>
                                <div className={styles.infoGrid}>
                                    <span>Type:</span> <span>{selectedNode.nodeType}</span>
                                    <span>Status:</span>
                                    <span>
                                        {selectedNode.isExecuting ? 'Executing' : 'Idle'}
                                        {selectedNode.isBreakpoint && ' (Breakpoint)'}
                                    </span>
                                    <span>Last Executed:</span> <span>{formatTimestamp(selectedNode.lastExecuted)}</span>
                                    <span>Execution Count:</span> <span>{selectedNode.executionCount}</span>
                                    <span>Last Execution Time:</span> <span>{formatTime(selectedNode.executionTime)}</span>
                                </div>
                            </div>

                            {performanceMetrics && (
                                <div className={styles.infoSection}>
                                    <h5>📊 Performance Metrics</h5>
                                    <div className={styles.infoGrid}>
                                        <span>Average Time:</span> <span>{formatTime(performanceMetrics.averageExecutionTime)}</span>
                                        <span>Min Time:</span> <span>{formatTime(performanceMetrics.minExecutionTime)}</span>
                                        <span>Max Time:</span> <span>{formatTime(performanceMetrics.maxExecutionTime)}</span>
                                        <span>Total Executions:</span> <span>{performanceMetrics.totalExecutions}</span>
                                        <span>Error Count:</span> <span>{performanceMetrics.errorCount}</span>
                                        <span>Last Hour:</span> <span>{performanceMetrics.lastHourExecutions}</span>
                                    </div>
                                </div>
                            )}

                            <div className={styles.infoSection}>
                                <h5>📥 Current Inputs</h5>
                                {(() => {
                                    // Fetch connections dynamically
                                    // Note: In a real React app, this should probably be in a useEffect/state
                                    // but for the inspector, instantaneous fetch on render is acceptable or we should hook into refresh
                                    // Ideally, we'd use the graph from context, but we are in a debug panel.
                                    // We'll use the singleton service.
                                    let connections: any[] = [];
                                    try {
                                        // Dynamic require or global access if service is available
                                        const service = (window as any).GameForge?.activeGraph?.['connectionService'] as any;
                                        // or better: import LogicGraphConnectionService
                                        // Since we can import it:
                                        // const service = LogicGraphConnectionService.getInstance();
                                        // But we need to make sure we are not breaking if it's not initialized
                                        // We will try to rely on the active graph exposed on window
                                        if (service) {
                                            connections = service.findConnectionsByNode(selectedNode.nodeId);
                                        }
                                    } catch (e) {
                                        // ignore
                                    }

                                    const inputConnections = connections.filter(c => c.toNodeId === selectedNode.nodeId);

                                    return (
                                        <div className={styles.codeBlock}>
                                            <div><strong>Values:</strong></div>
                                            <pre>{JSON.stringify(selectedNode.inputs, null, 2)}</pre>

                                            <div style={{ marginTop: '8px', borderTop: '1px solid #444', paddingTop: '4px' }}>
                                                <strong>🔌 Connections ({inputConnections.length}):</strong>
                                                {inputConnections.length === 0 ? <div style={{ color: '#666', fontStyle: 'italic' }}>No connections</div> : (
                                                    <ul style={{ paddingLeft: '16px', margin: '4px 0' }}>
                                                        {inputConnections.map(c => (
                                                            <li key={c.id}>
                                                                <span style={{ color: '#4ade80' }}>{c.toPortId}</span>
                                                                <span style={{ color: '#888' }}> ← </span>
                                                                <span>{c.fromNodeId}</span>
                                                                <span style={{ color: '#888' }}>:</span>
                                                                <span style={{ color: '#4ade80' }}>{c.fromPortId}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            <div className={styles.infoSection}>
                                <h5>📤 Current Outputs</h5>
                                {(() => {
                                    let connections: any[] = [];
                                    try {
                                        const service = (window as any).GameForge?.activeGraph?.['connectionService'] as any;
                                        if (service) {
                                            connections = service.findConnectionsByNode(selectedNode.nodeId);
                                        }
                                    } catch (e) { }

                                    const outputConnections = connections.filter(c => c.fromNodeId === selectedNode.nodeId);

                                    return (
                                        <div className={styles.codeBlock}>
                                            <div><strong>Values:</strong></div>
                                            <pre>{JSON.stringify(selectedNode.outputs, null, 2)}</pre>

                                            <div style={{ marginTop: '8px', borderTop: '1px solid #444', paddingTop: '4px' }}>
                                                <strong>🔌 Connections ({outputConnections.length}):</strong>
                                                {outputConnections.length === 0 ? <div style={{ color: '#666', fontStyle: 'italic' }}>No connections</div> : (
                                                    <ul style={{ paddingLeft: '16px', margin: '4px 0' }}>
                                                        {outputConnections.map(c => (
                                                            <li key={c.id}>
                                                                <span style={{ color: '#4ade80' }}>{c.fromPortId}</span>
                                                                <span style={{ color: '#888' }}> → </span>
                                                                <span>{c.toNodeId}</span>
                                                                <span style={{ color: '#888' }}>:</span>
                                                                <span style={{ color: '#4ade80' }}>{c.toPortId}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {selectedNode.internalState && (
                                <div className={styles.infoSection}>
                                    <h5>🔧 Internal State</h5>
                                    <pre className={styles.codeBlock}>
                                        {JSON.stringify(selectedNode.internalState, null, 2)}
                                    </pre>
                                </div>
                            )}

                            {selectedNode.errors && selectedNode.errors.length > 0 && (
                                <div className={styles.infoSection}>
                                    <h5>❌ Errors</h5>
                                    <div className={styles.errorList}>
                                        {selectedNode.errors.map((error, index) => (
                                            <div key={index} className={styles.errorItem}>
                                                {error.message}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className={styles.infoSection}>
                                <div className={styles.historyHeader}>
                                    <h5>📚 Execution History</h5>
                                    <button onClick={clearHistory} className={styles.clearHistoryButton}>
                                        🗑️ Clear
                                    </button>
                                </div>

                                {executionHistory.length > 0 ? (
                                    <div className={styles.historyList}>
                                        {executionHistory.slice().reverse().slice(0, 10).map((execution, index) => (
                                            <div key={index} className={styles.historyItem}>
                                                <div className={styles.historyTimestamp}>
                                                    {formatTimestamp(execution.timestamp)}
                                                </div>
                                                <div className={styles.historyDuration}>
                                                    {formatTime(execution.duration)}
                                                </div>
                                                <div className={styles.historySuccess}>
                                                    {execution.success ? '✅' : '❌'}
                                                </div>
                                                {execution.error && (
                                                    <div className={styles.historyError}>
                                                        {execution.error}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className={styles.emptyState}>
                                        No execution history available.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NodeInspectorPanel;