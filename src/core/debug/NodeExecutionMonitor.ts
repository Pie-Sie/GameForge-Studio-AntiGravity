/**
 * Node Execution Monitor
 * Real-time monitoring and state tracking for node execution debugging
 */

import { EventBus } from '../ecs/EventBus';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface NodeInspectorData {
    nodeId: string;
    nodeType: string;
    inputs: Record<string, any>;
    outputs: Record<string, any>;
    internalState: any;
    executionTime: number;
    executionCount: number;
    lastExecuted: number;
    errors?: Error[];
    isBreakpoint: boolean;
    isExecuting: boolean;
}

export interface NodePerformanceMetrics {
    nodeId: string;
    averageExecutionTime: number;
    minExecutionTime: number;
    maxExecutionTime: number;
    totalExecutions: number;
    errorCount: number;
    lastHourExecutions: number;
    memoryUsage?: number;
}

export interface MonitoringConfig {
    enabled: boolean;
    maxHistorySize: number;
    performanceTracking: boolean;
    stateCapture: boolean;
    errorTracking: boolean;
    breakpointsEnabled: boolean;
}

export class NodeExecutionMonitor {
    private static instance: NodeExecutionMonitor;
    
    private nodeData: Map<string, NodeInspectorData> = new Map();
    private executionHistory: Map<string, any[]> = new Map();
    private performanceMetrics: Map<string, NodePerformanceMetrics> = new Map();
    private breakpoints: Set<string> = new Set();
    private eventBus: EventBus;
    private isEnabled: boolean = false;
    
    private config: MonitoringConfig = {
        enabled: false,
        maxHistorySize: 100,
        performanceTracking: true,
        stateCapture: true,
        errorTracking: true,
        breakpointsEnabled: true
    };

    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.setupEventSubscriptions();

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('node-execution-monitor', () => {
            console.log('[NodeExecution] 🎯 TRIGGERED - State:', {
                isEnabled: this.isEnabled,
                nodeDataCount: this.nodeData.size,
                breakpointsCount: this.breakpoints.size,
                config: this.config
            });
        });
    }

    public static getInstance(): NodeExecutionMonitor {
        if (!NodeExecutionMonitor.instance) {
            NodeExecutionMonitor.instance = new NodeExecutionMonitor();
        }
        return NodeExecutionMonitor.instance;
    }

    /**
     * Enable node execution monitoring
     */
    public enable(): void {
        if (this.isEnabled) return;
        
        this.isEnabled = true;
        this.config.enabled = true;
        
        // Monitoring enabled log deaktiviert - Feature stabil
        
        // Expose to DevTools
        if (typeof window !== 'undefined') {
            (window as any).__GAMEFORGE_NODE_DEBUG__ = {
                enable: () => this.enable(),
                disable: () => this.disable(),
                getNodeData: (nodeId: string) => this.getNodeData(nodeId),
                getAllNodes: () => this.getAllNodeData(),
                setBreakpoint: (nodeId: string) => this.setBreakpoint(nodeId),
                removeBreakpoint: (nodeId: string) => this.removeBreakpoint(nodeId),
                getPerformanceMetrics: () => this.getAllPerformanceMetrics(),
                clearHistory: () => this.clearHistory(),
                getConfig: () => this.config,
                updateConfig: (config: Partial<MonitoringConfig>) => this.updateConfig(config)
            };
        }
    }

    /**
     * Disable node execution monitoring
     */
    public disable(): void {
        if (!this.isEnabled) return;
        
        this.isEnabled = false;
        this.config.enabled = false;
        
        console.log('🔍 Node execution monitoring disabled');
        
        // Remove from DevTools
        if (typeof window !== 'undefined') {
            delete (window as any).__GAMEFORGE_NODE_DEBUG__;
        }
    }

    /**
     * Track node execution start
     */
    public trackNodeExecutionStart(nodeId: string, nodeType: string, inputs: Record<string, any>): number {
        if (!this.isEnabled || !this.config.enabled) return 0;
        
        const startTime = performance.now();
        
        // Check for breakpoint
        if (this.config.breakpointsEnabled && this.breakpoints.has(nodeId)) {
            console.log(`🛑 Breakpoint hit: ${nodeId}`);
            this.eventBus.publish('node:breakpoint', { nodeId, nodeType, inputs });
        }
        
        // Update or create node data
        const existingData = this.nodeData.get(nodeId);
        const nodeData: NodeInspectorData = {
            ...existingData,
            nodeId,
            nodeType,
            inputs: this.config.stateCapture ? { ...inputs } : {},
            outputs: {},
            internalState: existingData?.internalState || null,
            executionTime: 0,
            executionCount: (existingData?.executionCount || 0) + 1,
            lastExecuted: Date.now(),
            errors: existingData?.errors || [],
            isBreakpoint: this.breakpoints.has(nodeId),
            isExecuting: true
        };
        
        this.nodeData.set(nodeId, nodeData);
        
        // Emit execution start event
        this.eventBus.publish('node:execution-start', { nodeId, nodeType, inputs });
        
        return startTime;
    }

    /**
     * Track node execution end
     */
    public trackNodeExecutionEnd(
        nodeId: string, 
        startTime: number, 
        outputs: Record<string, any>, 
        internalState?: any,
        error?: Error
    ): void {
        if (!this.isEnabled || !this.config.enabled) return;
        
        const endTime = performance.now();
        const executionTime = endTime - startTime;
        
        // Update node data
        const nodeData = this.nodeData.get(nodeId);
        if (nodeData) {
            nodeData.outputs = this.config.stateCapture ? { ...outputs } : {};
            nodeData.executionTime = executionTime;
            nodeData.isExecuting = false;
            
            if (this.config.stateCapture && internalState !== undefined) {
                nodeData.internalState = internalState;
            }
            
            if (error && this.config.errorTracking) {
                nodeData.errors = nodeData.errors || [];
                nodeData.errors.push(error);
                // Keep only last 10 errors
                if (nodeData.errors.length > 10) {
                    nodeData.errors = nodeData.errors.slice(-10);
                }
            }
            
            this.nodeData.set(nodeId, nodeData);
        }
        
        // Update performance metrics
        if (this.config.performanceTracking) {
            this.updatePerformanceMetrics(nodeId, executionTime, !!error);
        }
        
        // Store execution in history
        this.storeExecutionHistory(nodeId, {
            timestamp: Date.now(),
            duration: executionTime,
            inputs: this.config.stateCapture ? outputs : {},
            outputs: this.config.stateCapture ? outputs : {},
            success: !error,
            error: error?.message
        });
        
        // Emit execution end event
        this.eventBus.publish('node:execution-end', { 
            nodeId, 
            executionTime, 
            outputs, 
            error: error?.message 
        });
    }

    /**
     * Set breakpoint on node
     */
    public setBreakpoint(nodeId: string): void {
        this.breakpoints.add(nodeId);
        
        // Update node data if exists
        const nodeData = this.nodeData.get(nodeId);
        if (nodeData) {
            nodeData.isBreakpoint = true;
            this.nodeData.set(nodeId, nodeData);
        }
        
        console.log(`🛑 Breakpoint set: ${nodeId}`);
        this.eventBus.publish('node:breakpoint-set', { nodeId });
    }

    /**
     * Remove breakpoint from node
     */
    public removeBreakpoint(nodeId: string): void {
        this.breakpoints.delete(nodeId);
        
        // Update node data if exists
        const nodeData = this.nodeData.get(nodeId);
        if (nodeData) {
            nodeData.isBreakpoint = false;
            this.nodeData.set(nodeId, nodeData);
        }
        
        console.log(`🔓 Breakpoint removed: ${nodeId}`);
        this.eventBus.publish('node:breakpoint-removed', { nodeId });
    }

    /**
     * Get node inspection data
     */
    public getNodeData(nodeId: string): NodeInspectorData | null {
        return this.nodeData.get(nodeId) || null;
    }

    /**
     * Get all node data
     */
    public getAllNodeData(): NodeInspectorData[] {
        return Array.from(this.nodeData.values());
    }

    /**
     * Get node execution history
     */
    public getNodeHistory(nodeId: string): any[] {
        return this.executionHistory.get(nodeId) || [];
    }

    /**
     * Get performance metrics for a node
     */
    public getPerformanceMetrics(nodeId: string): NodePerformanceMetrics | null {
        return this.performanceMetrics.get(nodeId) || null;
    }

    /**
     * Get all performance metrics
     */
    public getAllPerformanceMetrics(): NodePerformanceMetrics[] {
        return Array.from(this.performanceMetrics.values());
    }

    /**
     * Clear execution history
     */
    public clearHistory(): void {
        this.executionHistory.clear();
        console.log('🔍 Node execution history cleared');
    }

    /**
     * Update monitoring configuration
     */
    public updateConfig(newConfig: Partial<MonitoringConfig>): void {
        this.config = { ...this.config, ...newConfig };
        console.log('🔍 Node monitoring configuration updated:', newConfig);
    }

    /**
     * Get monitoring statistics
     */
    public getStats(): {
        isEnabled: boolean;
        monitoredNodes: number;
        totalExecutions: number;
        averageExecutionTime: number;
        errorRate: number;
        breakpoints: number;
    } {
        const allMetrics = this.getAllPerformanceMetrics();
        const totalExecutions = allMetrics.reduce((sum, m) => sum + m.totalExecutions, 0);
        const totalTime = allMetrics.reduce((sum, m) => sum + (m.averageExecutionTime * m.totalExecutions), 0);
        const totalErrors = allMetrics.reduce((sum, m) => sum + m.errorCount, 0);
        
        return {
            isEnabled: this.isEnabled,
            monitoredNodes: this.nodeData.size,
            totalExecutions,
            averageExecutionTime: totalExecutions > 0 ? totalTime / totalExecutions : 0,
            errorRate: totalExecutions > 0 ? totalErrors / totalExecutions : 0,
            breakpoints: this.breakpoints.size
        };
    }

    // Private methods

    /**
     * Setup EventBus subscriptions for graph events
     */
    private setupEventSubscriptions(): void {
        // These would connect to actual graph execution events
        // For now, we set up the subscription structure
        
        this.eventBus.subscribe('graph:node-execute', (payload: any) => {
            // This would be called when a node starts execution
            if (payload.nodeId && payload.nodeType) {
                this.trackNodeExecutionStart(payload.nodeId, payload.nodeType, payload.inputs || {});
            }
        });
        
        this.eventBus.subscribe('graph:node-complete', (payload: any) => {
            // This would be called when a node completes execution
            if (payload.nodeId) {
                this.trackNodeExecutionEnd(
                    payload.nodeId,
                    payload.startTime || performance.now(),
                    payload.outputs || {},
                    payload.internalState,
                    payload.error
                );
            }
        });
    }

    /**
     * Update performance metrics for a node
     */
    private updatePerformanceMetrics(nodeId: string, executionTime: number, hasError: boolean): void {
        let metrics = this.performanceMetrics.get(nodeId);
        
        if (!metrics) {
            metrics = {
                nodeId,
                averageExecutionTime: executionTime,
                minExecutionTime: executionTime,
                maxExecutionTime: executionTime,
                totalExecutions: 1,
                errorCount: hasError ? 1 : 0,
                lastHourExecutions: 1
            };
        } else {
            metrics.totalExecutions++;
            metrics.averageExecutionTime = (
                (metrics.averageExecutionTime * (metrics.totalExecutions - 1)) + executionTime
            ) / metrics.totalExecutions;
            metrics.minExecutionTime = Math.min(metrics.minExecutionTime, executionTime);
            metrics.maxExecutionTime = Math.max(metrics.maxExecutionTime, executionTime);
            
            if (hasError) {
                metrics.errorCount++;
            }
            
            // Simple last hour tracking (could be improved with time windows)
            metrics.lastHourExecutions++;
        }
        
        this.performanceMetrics.set(nodeId, metrics);
    }

    /**
     * Store execution in history
     */
    private storeExecutionHistory(nodeId: string, execution: any): void {
        let history = this.executionHistory.get(nodeId) || [];
        
        history.push(execution);
        
        // Limit history size
        if (history.length > this.config.maxHistorySize) {
            history = history.slice(-this.config.maxHistorySize);
        }
        
        this.executionHistory.set(nodeId, history);
    }
}