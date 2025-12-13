import React, { useState, useEffect, useRef } from 'react';
import { ExecutionFlowTracker, ExecutionFlow, ExecutionStep, FlowAnalytics } from '../../debug/ExecutionFlowTracker';
import { EventBus } from '../../ecs/EventBus';
import styles from './ExecutionFlowPanel.module.css';

interface ExecutionFlowPanelProps {
    selectedFlowId?: string;
    onFlowSelect?: (flowId: string) => void;
}

const ExecutionFlowPanel: React.FC<ExecutionFlowPanelProps> = ({
    selectedFlowId,
    onFlowSelect
}) => {
    const [activeFlows, setActiveFlows] = useState<ExecutionFlow[]>([]);
    const [completedFlows, setCompletedFlows] = useState<ExecutionFlow[]>([]);
    const [selectedFlow, setSelectedFlow] = useState<ExecutionFlow | null>(null);
    const [flowAnalytics, setFlowAnalytics] = useState<FlowAnalytics | null>(null);
    const [isEnabled, setIsEnabled] = useState(false);
    const [view, setView] = useState<'flows' | 'steps' | 'analytics'>('flows');
    const [autoRefresh, setAutoRefresh] = useState(true);
    
    const flowTracker = useRef<ExecutionFlowTracker>();
    const eventBus = useRef<EventBus>();
    const refreshInterval = useRef<NodeJS.Timeout>();

    useEffect(() => {
        flowTracker.current = ExecutionFlowTracker.getInstance();
        eventBus.current = EventBus.getInstance();
        
        // Check if tracking is enabled
        setIsEnabled(flowTracker.current.getStats().isEnabled);
        
        // Setup event subscriptions
        const unsubscribeFlowStart = eventBus.current.subscribe('flow:started', () => {
            if (autoRefresh) refreshData();
        });
        
        const unsubscribeFlowComplete = eventBus.current.subscribe('flow:completed', () => {
            if (autoRefresh) refreshData();
        });
        
        const unsubscribeStepRecord = eventBus.current.subscribe('flow:step-recorded', () => {
            if (autoRefresh) refreshData();
        });

        // Initial data load
        refreshData();
        
        // Setup auto-refresh
        if (autoRefresh) {
            refreshInterval.current = setInterval(refreshData, 2000);
        }

        return () => {
            unsubscribeFlowStart();
            unsubscribeFlowComplete();
            unsubscribeStepRecord();
            
            if (refreshInterval.current) {
                clearInterval(refreshInterval.current);
            }
        };
    }, [autoRefresh]);

    // Update selected flow when external selection changes
    useEffect(() => {
        if (selectedFlowId) {
            const flow = flowTracker.current?.getFlow(selectedFlowId);
            if (flow) {
                setSelectedFlow(flow);
                loadFlowAnalytics(selectedFlowId);
            }
        }
    }, [selectedFlowId]);

    const refreshData = () => {
        if (!flowTracker.current) return;
        
        const active = flowTracker.current.getActiveFlows();
        const completed = flowTracker.current.getCompletedFlows();
        
        setActiveFlows(active);
        setCompletedFlows(completed);
        
        // Update selected flow if it exists
        if (selectedFlow) {
            const updated = flowTracker.current.getFlow(selectedFlow.flowId);
            if (updated) {
                setSelectedFlow(updated);
                loadFlowAnalytics(selectedFlow.flowId);
            }
        }
    };

    const loadFlowAnalytics = (flowId: string) => {
        if (!flowTracker.current) return;
        
        const analytics = flowTracker.current.getFlowAnalytics(flowId);
        setFlowAnalytics(analytics);
    };

    const enableTracking = () => {
        flowTracker.current?.enable();
        setIsEnabled(true);
    };

    const startNewFlow = () => {
        const flowId = flowTracker.current?.startFlow('manual-trigger');
        if (flowId) {
            console.log('📊 Manual flow started:', flowId);
            refreshData();
        }
    };

    const endSelectedFlow = () => {
        if (selectedFlow?.isActive) {
            flowTracker.current?.endFlow(selectedFlow.flowId);
            refreshData();
        }
    };

    const clearHistory = () => {
        flowTracker.current?.clearHistory();
        setSelectedFlow(null);
        setFlowAnalytics(null);
        refreshData();
    };

    const handleFlowClick = (flow: ExecutionFlow) => {
        setSelectedFlow(flow);
        loadFlowAnalytics(flow.flowId);
        onFlowSelect?.(flow.flowId);
        setView('steps');
    };

    const formatTime = (ms: number) => {
        if (ms < 1) return `${(ms * 1000).toFixed(1)}μs`;
        if (ms < 1000) return `${ms.toFixed(1)}ms`;
        return `${(ms / 1000).toFixed(2)}s`;
    };

    const formatTimestamp = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString();
    };

    const getStepsArray = (flow: ExecutionFlow): ExecutionStep[] => {
        return flow.stepOrder.map(stepId => flow.steps.get(stepId)!).filter(Boolean);
    };

    if (!isEnabled) {
        return (
            <div className={styles.container}>
                <div className={styles.header}>
                    <h3>📊 Execution Flow Tracker</h3>
                </div>
                <div className={styles.disabledState}>
                    <p>Execution flow tracking is disabled.</p>
                    <button onClick={enableTracking} className={styles.enableButton}>
                        Enable Flow Tracking
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3>📊 Execution Flow Tracker</h3>
                <div className={styles.headerControls}>
                    <button onClick={startNewFlow} className={styles.startFlowButton}>
                        ▶️ Start Flow
                    </button>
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

            <div className={styles.views}>
                <button
                    className={view === 'flows' ? styles.viewActive : styles.view}
                    onClick={() => setView('flows')}
                >
                    Flows ({activeFlows.length + completedFlows.length})
                </button>
                {selectedFlow && (
                    <>
                        <button
                            className={view === 'steps' ? styles.viewActive : styles.view}
                            onClick={() => setView('steps')}
                        >
                            Steps ({selectedFlow.steps.size})
                        </button>
                        <button
                            className={view === 'analytics' ? styles.viewActive : styles.view}
                            onClick={() => setView('analytics')}
                        >
                            Analytics
                        </button>
                    </>
                )}
            </div>

            <div className={styles.content}>
                {view === 'flows' && (
                    <div className={styles.flowsList}>
                        {activeFlows.length > 0 && (
                            <div className={styles.flowSection}>
                                <h4>🟢 Active Flows</h4>
                                {activeFlows.map(flow => (
                                    <div
                                        key={flow.flowId}
                                        className={`${styles.flowItem} ${selectedFlow?.flowId === flow.flowId ? styles.flowItemSelected : ''}`}
                                        onClick={() => handleFlowClick(flow)}
                                    >
                                        <div className={styles.flowHeader}>
                                            <span className={styles.flowId}>{flow.flowId}</span>
                                            <span className={styles.flowStatus}>🟢 Active</span>
                                        </div>
                                        <div className={styles.flowDetails}>
                                            <span>Trigger: {flow.triggerId}</span>
                                            <span>Steps: {flow.steps.size}</span>
                                            <span>Duration: {formatTime(performance.now() - flow.startTime)}</span>
                                            <span>Started: {formatTimestamp(flow.startTime)}</span>
                                        </div>
                                        {selectedFlow?.flowId === flow.flowId && flow.isActive && (
                                            <button 
                                                onClick={(e) => {e.stopPropagation(); endSelectedFlow();}}
                                                className={styles.endFlowButton}
                                            >
                                                🛑 End Flow
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {completedFlows.length > 0 && (
                            <div className={styles.flowSection}>
                                <div className={styles.sectionHeader}>
                                    <h4>⭕ Completed Flows</h4>
                                    <button onClick={clearHistory} className={styles.clearButton}>
                                        🗑️ Clear History
                                    </button>
                                </div>
                                {completedFlows.slice().reverse().slice(0, 20).map(flow => (
                                    <div
                                        key={flow.flowId}
                                        className={`${styles.flowItem} ${selectedFlow?.flowId === flow.flowId ? styles.flowItemSelected : ''}`}
                                        onClick={() => handleFlowClick(flow)}
                                    >
                                        <div className={styles.flowHeader}>
                                            <span className={styles.flowId}>{flow.flowId}</span>
                                            <span className={`${styles.flowStatus} ${flow.success ? styles.statusSuccess : styles.statusError}`}>
                                                {flow.success ? '✅ Success' : '❌ Failed'}
                                            </span>
                                        </div>
                                        <div className={styles.flowDetails}>
                                            <span>Trigger: {flow.triggerId}</span>
                                            <span>Steps: {flow.steps.size}</span>
                                            <span>Duration: {formatTime(flow.totalTime)}</span>
                                            <span>Completed: {flow.endTime ? formatTimestamp(flow.endTime) : 'Unknown'}</span>
                                        </div>
                                        {flow.error && (
                                            <div className={styles.flowError}>
                                                Error: {flow.error}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {activeFlows.length === 0 && completedFlows.length === 0 && (
                            <div className={styles.emptyState}>
                                <p>No execution flows recorded yet.</p>
                                <p>Flows are automatically created when nodes start executing, or you can start one manually.</p>
                                <button onClick={startNewFlow} className={styles.startFlowButton}>
                                    ▶️ Start Manual Flow
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {view === 'steps' && selectedFlow && (
                    <div className={styles.stepsView}>
                        <div className={styles.flowInfo}>
                            <h4>🔍 Flow Steps: {selectedFlow.flowId}</h4>
                            <div className={styles.flowSummary}>
                                <span>Trigger: {selectedFlow.triggerId}</span>
                                <span>Status: {selectedFlow.isActive ? '🟢 Active' : (selectedFlow.success ? '✅ Completed' : '❌ Failed')}</span>
                                <span>Duration: {selectedFlow.isActive ? 
                                    formatTime(performance.now() - selectedFlow.startTime) : 
                                    formatTime(selectedFlow.totalTime)}</span>
                                <span>Steps: {selectedFlow.steps.size}</span>
                            </div>
                        </div>

                        <div className={styles.stepsList}>
                            {getStepsArray(selectedFlow).map((step, index) => (
                                <div key={`${step.nodeId}-${step.timestamp}`} className={styles.stepItem}>
                                    <div className={styles.stepHeader}>
                                        <span className={styles.stepNumber}>#{index + 1}</span>
                                        <span className={styles.stepNodeId}>{step.nodeId}</span>
                                        <span className={styles.stepType}>{step.nodeType}</span>
                                        <span className={styles.stepDuration}>{formatTime(step.duration)}</span>
                                        <span className={styles.stepStatus}>
                                            {step.success ? '✅' : '❌'}
                                        </span>
                                    </div>
                                    
                                    <div className={styles.stepTimestamp}>
                                        {formatTimestamp(step.timestamp)}
                                    </div>

                                    {step.error && (
                                        <div className={styles.stepError}>
                                            Error: {step.error}
                                        </div>
                                    )}

                                    {Object.keys(step.inputs).length > 0 && (
                                        <details className={styles.stepDetails}>
                                            <summary>📥 Inputs ({Object.keys(step.inputs).length})</summary>
                                            <pre className={styles.codeBlock}>
                                                {JSON.stringify(step.inputs, null, 2)}
                                            </pre>
                                        </details>
                                    )}

                                    {Object.keys(step.outputs).length > 0 && (
                                        <details className={styles.stepDetails}>
                                            <summary>📤 Outputs ({Object.keys(step.outputs).length})</summary>
                                            <pre className={styles.codeBlock}>
                                                {JSON.stringify(step.outputs, null, 2)}
                                            </pre>
                                        </details>
                                    )}

                                    {step.childStepIds.length > 0 && (
                                        <div className={styles.stepChildren}>
                                            <span>🔗 Triggered steps: {step.childStepIds.join(', ')}</span>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {selectedFlow.steps.size === 0 && (
                                <div className={styles.emptyState}>
                                    No steps recorded for this flow yet.
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {view === 'analytics' && selectedFlow && flowAnalytics && (
                    <div className={styles.analyticsView}>
                        <div className={styles.analyticsHeader}>
                            <h4>📈 Flow Analytics: {selectedFlow.flowId}</h4>
                        </div>

                        <div className={styles.analyticsGrid}>
                            <div className={styles.analyticsCard}>
                                <h5>⏱️ Performance</h5>
                                <div className={styles.analyticsData}>
                                    <span>Total Flow Time:</span>
                                    <span>{formatTime(flowAnalytics.totalFlowTime)}</span>
                                    
                                    <span>Sequential Executions:</span>
                                    <span>{flowAnalytics.sequentialExecutions}</span>
                                    
                                    <span>Parallel Executions:</span>
                                    <span>{flowAnalytics.parallelExecutions}</span>
                                </div>
                            </div>

                            <div className={styles.analyticsCard}>
                                <h5>🔥 Hotspots (Most Executed)</h5>
                                <div className={styles.nodeList}>
                                    {flowAnalytics.hotspots.slice(0, 5).map(nodeId => (
                                        <div key={nodeId} className={styles.nodeAnalyticsItem}>
                                            <span>{nodeId}</span>
                                            <span>{flowAnalytics.nodeExecutionCounts.get(nodeId)}x</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.analyticsCard}>
                                <h5>⚡ Bottlenecks (Slowest)</h5>
                                <div className={styles.nodeList}>
                                    {flowAnalytics.bottlenecks.slice(0, 5).map(nodeId => {
                                        const step = getStepsArray(selectedFlow).find(s => s.nodeId === nodeId);
                                        return (
                                            <div key={nodeId} className={styles.nodeAnalyticsItem}>
                                                <span>{nodeId}</span>
                                                <span>{step ? formatTime(step.duration) : 'N/A'}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {flowAnalytics.errorNodes.length > 0 && (
                                <div className={styles.analyticsCard}>
                                    <h5>❌ Error Nodes</h5>
                                    <div className={styles.nodeList}>
                                        {flowAnalytics.errorNodes.map(nodeId => (
                                            <div key={nodeId} className={styles.nodeAnalyticsItem}>
                                                <span>{nodeId}</span>
                                                <span className={styles.errorIndicator}>Error</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className={styles.analyticsCard}>
                                <h5>📊 Execution Counts</h5>
                                <div className={styles.nodeList}>
                                    {Array.from(flowAnalytics.nodeExecutionCounts.entries())
                                        .sort(([,a], [,b]) => b - a)
                                        .slice(0, 10)
                                        .map(([nodeId, count]) => (
                                            <div key={nodeId} className={styles.nodeAnalyticsItem}>
                                                <span>{nodeId}</span>
                                                <span>{count}x</span>
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ExecutionFlowPanel;