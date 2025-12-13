/**
 * Execution Flow Tracker
 * Tracks and visualizes node execution flow for debugging
 */

import { EventBus } from '../ecs/EventBus';
import { NodeExecutionMonitor } from './NodeExecutionMonitor';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface ExecutionStep {
    nodeId: string;
    nodeType: string;
    timestamp: number;
    duration: number;
    inputs: Record<string, any>;
    outputs: Record<string, any>;
    success: boolean;
    error?: string;
    parentStepId?: string;
    childStepIds: string[];
}

export interface ExecutionFlow {
    sessionId: string;
    flowId: string;
    triggerId: string; // What triggered this flow (event, user action, etc.)
    steps: Map<string, ExecutionStep>;
    stepOrder: string[];
    totalTime: number;
    startTime: number;
    endTime?: number;
    isActive: boolean;
    success: boolean;
    error?: string;
}

export interface FlowAnalytics {
    flowId: string;
    nodeExecutionCounts: Map<string, number>;
    hotspots: string[]; // Most executed nodes
    bottlenecks: string[]; // Slowest nodes
    errorNodes: string[]; // Nodes with errors
    totalFlowTime: number;
    parallelExecutions: number;
    sequentialExecutions: number;
}

export class ExecutionFlowTracker {
    private static instance: ExecutionFlowTracker;
    
    private activeFlows: Map<string, ExecutionFlow> = new Map();
    private completedFlows: ExecutionFlow[] = [];
    private flowAnalytics: Map<string, FlowAnalytics> = new Map();
    private eventBus: EventBus;
    private nodeMonitor: NodeExecutionMonitor;
    private isEnabled: boolean = false;
    private stepIdCounter: number = 0;
    
    private config = {
        maxActiveFlows: 10,
        maxCompletedFlows: 50,
        trackAnalytics: true,
        trackStepDetails: true,
        autoFlowDetection: true
    };

    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.nodeMonitor = NodeExecutionMonitor.getInstance();
        this.setupEventSubscriptions();

        // PHASE 0.10.3: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('execution-flow-tracker', () => {
            console.log('[ExecutionFlow] 🎯 TRIGGERED - State:', {
                isEnabled: this.isEnabled,
                activeFlowsCount: this.activeFlows.size,
                completedFlowsCount: this.completedFlows.length,
                hasNodeMonitor: !!this.nodeMonitor
            });
        });
    }

    public static getInstance(): ExecutionFlowTracker {
        if (!ExecutionFlowTracker.instance) {
            ExecutionFlowTracker.instance = new ExecutionFlowTracker();
        }
        return ExecutionFlowTracker.instance;
    }

    /**
     * Enable execution flow tracking
     */
    public enable(): void {
        if (this.isEnabled) return;
        
        this.isEnabled = true;
        
        // Ensure node monitor is also enabled
        this.nodeMonitor.enable();
        
        
        // Expose to DevTools
        if (typeof window !== 'undefined') {
            (window as any).__GAMEFORGE_FLOW_DEBUG__ = {
                enable: () => this.enable(),
                disable: () => this.disable(),
                getActiveFlows: () => Array.from(this.activeFlows.values()),
                getCompletedFlows: () => this.completedFlows,
                getFlowAnalytics: (flowId: string) => this.flowAnalytics.get(flowId),
                getAllAnalytics: () => Array.from(this.flowAnalytics.values()),
                clearHistory: () => this.clearHistory(),
                startFlow: (triggerId: string) => this.startFlow(triggerId),
                endFlow: (flowId: string) => this.endFlow(flowId)
            };
        }
    }

    /**
     * Disable execution flow tracking
     */
    public disable(): void {
        if (!this.isEnabled) return;
        
        this.isEnabled = false;
        
        // Remove from DevTools
        if (typeof window !== 'undefined') {
            delete (window as any).__GAMEFORGE_FLOW_DEBUG__;
        }
    }

    /**
     * Start a new execution flow
     */
    public startFlow(triggerId: string, parentFlowId?: string): string {
        if (!this.isEnabled) return '';
        
        const sessionId = this.generateSessionId();
        const flowId = this.generateFlowId();
        
        const flow: ExecutionFlow = {
            sessionId,
            flowId,
            triggerId,
            steps: new Map(),
            stepOrder: [],
            totalTime: 0,
            startTime: performance.now(),
            isActive: true,
            success: true
        };
        
        this.activeFlows.set(flowId, flow);
        
        // Clean up old flows if needed
        if (this.activeFlows.size > this.config.maxActiveFlows) {
            this.cleanupOldFlows();
        }
        
        this.eventBus.publish('flow:started', { flowId, triggerId });
        
        return flowId;
    }

    /**
     * End an execution flow
     */
    public endFlow(flowId: string, error?: string): void {
        if (!this.isEnabled) return;
        
        const flow = this.activeFlows.get(flowId);
        if (!flow) return;
        
        flow.endTime = performance.now();
        flow.totalTime = flow.endTime - flow.startTime;
        flow.isActive = false;
        flow.success = !error;
        flow.error = error;
        
        // Move to completed flows
        this.activeFlows.delete(flowId);
        this.completedFlows.push(flow);
        
        // Limit completed flows
        if (this.completedFlows.length > this.config.maxCompletedFlows) {
            this.completedFlows.shift();
        }
        
        // Generate analytics
        if (this.config.trackAnalytics) {
            this.generateFlowAnalytics(flow);
        }
        
        this.eventBus.publish('flow:completed', { flowId, totalTime: flow.totalTime, success: flow.success });
    }

    /**
     * Record a node execution step in the current flow
     */
    public recordStep(
        flowId: string,
        nodeId: string,
        nodeType: string,
        inputs: Record<string, any>,
        outputs: Record<string, any>,
        duration: number,
        success: boolean,
        error?: string,
        parentStepId?: string
    ): string {
        if (!this.isEnabled) return '';
        
        const flow = this.activeFlows.get(flowId);
        if (!flow || !flow.isActive) return '';
        
        const stepId = this.generateStepId();
        
        const step: ExecutionStep = {
            nodeId,
            nodeType,
            timestamp: performance.now(),
            duration,
            inputs: this.config.trackStepDetails ? { ...inputs } : {},
            outputs: this.config.trackStepDetails ? { ...outputs } : {},
            success,
            error,
            parentStepId,
            childStepIds: []
        };
        
        flow.steps.set(stepId, step);
        flow.stepOrder.push(stepId);
        
        // Update parent step if exists
        if (parentStepId) {
            const parentStep = flow.steps.get(parentStepId);
            if (parentStep) {
                parentStep.childStepIds.push(stepId);
            }
        }
        
        // Update flow success status
        if (!success) {
            flow.success = false;
        }
        
        this.eventBus.publish('flow:step-recorded', { flowId, stepId, nodeId, success });
        
        return stepId;
    }

    /**
     * Auto-detect flow from node execution events
     */
    public autoDetectFlow(nodeId: string, nodeType: string): string | null {
        if (!this.isEnabled || !this.config.autoFlowDetection) return null;
        
        // Simple heuristic: if no active flows, start a new one
        if (this.activeFlows.size === 0) {
            return this.startFlow(`auto-${nodeType}-${nodeId}`);
        }
        
        // Find the most recent active flow
        const flows = Array.from(this.activeFlows.values());
        const recentFlow = flows.reduce((latest, current) => 
            current.startTime > latest.startTime ? current : latest
        );
        
        return recentFlow.flowId;
    }

    /**
     * Get execution flow by ID
     */
    public getFlow(flowId: string): ExecutionFlow | null {
        return this.activeFlows.get(flowId) || 
               this.completedFlows.find(f => f.flowId === flowId) || null;
    }

    /**
     * Get all active flows
     */
    public getActiveFlows(): ExecutionFlow[] {
        return Array.from(this.activeFlows.values());
    }

    /**
     * Get completed flows
     */
    public getCompletedFlows(): ExecutionFlow[] {
        return [...this.completedFlows];
    }

    /**
     * Get flow analytics
     */
    public getFlowAnalytics(flowId: string): FlowAnalytics | null {
        return this.flowAnalytics.get(flowId) || null;
    }

    /**
     * Get all flow analytics
     */
    public getAllAnalytics(): FlowAnalytics[] {
        return Array.from(this.flowAnalytics.values());
    }

    /**
     * Clear flow history
     */
    public clearHistory(): void {
        this.activeFlows.clear();
        this.completedFlows.splice(0);
        this.flowAnalytics.clear();
    }

    /**
     * Get flow statistics
     */
    public getStats(): {
        isEnabled: boolean;
        activeFlows: number;
        completedFlows: number;
        totalSteps: number;
        averageFlowTime: number;
        successRate: number;
    } {
        const totalSteps = this.completedFlows.reduce((sum, flow) => sum + flow.steps.size, 0);
        const avgFlowTime = this.completedFlows.length > 0 
            ? this.completedFlows.reduce((sum, flow) => sum + flow.totalTime, 0) / this.completedFlows.length 
            : 0;
        const successfulFlows = this.completedFlows.filter(f => f.success).length;
        const successRate = this.completedFlows.length > 0 ? successfulFlows / this.completedFlows.length : 0;
        
        return {
            isEnabled: this.isEnabled,
            activeFlows: this.activeFlows.size,
            completedFlows: this.completedFlows.length,
            totalSteps,
            averageFlowTime: avgFlowTime,
            successRate
        };
    }

    // Private methods

    /**
     * Setup EventBus subscriptions
     */
    private setupEventSubscriptions(): void {
        // Subscribe to node execution events from NodeExecutionMonitor
        this.eventBus.subscribe('node:execution-start', (payload: any) => {
            if (!this.isEnabled) return;
            
            // Auto-detect or find active flow
            let flowId = this.autoDetectFlow(payload.nodeId, payload.nodeType);
            if (!flowId) return;
            
            // Store the start time for this node in the flow context
            const flow = this.activeFlows.get(flowId);
            if (flow) {
                // We'll complete the step when execution ends
                flow.steps.set(`temp-${payload.nodeId}`, {
                    nodeId: payload.nodeId,
                    nodeType: payload.nodeType,
                    timestamp: performance.now(),
                    duration: 0,
                    inputs: payload.inputs || {},
                    outputs: {},
                    success: true,
                    childStepIds: []
                });
            }
        });
        
        this.eventBus.subscribe('node:execution-end', (payload: any) => {
            if (!this.isEnabled) return;
            
            // Find active flow with this node
            for (const [flowId, flow] of this.activeFlows) {
                const tempStep = flow.steps.get(`temp-${payload.nodeId}`);
                if (tempStep) {
                    // Complete the step
                    const duration = payload.executionTime || 0;
                    const success = !payload.error;
                    
                    this.recordStep(
                        flowId,
                        payload.nodeId,
                        tempStep.nodeType,
                        tempStep.inputs,
                        payload.outputs || {},
                        duration,
                        success,
                        payload.error
                    );
                    
                    // Remove temp step
                    flow.steps.delete(`temp-${payload.nodeId}`);
                    break;
                }
            }
        });

        // Auto-end flows on certain events
        this.eventBus.subscribe('graph:execution-complete', (payload: any) => {
            if (payload.flowId) {
                this.endFlow(payload.flowId);
            }
        });

        this.eventBus.subscribe('graph:execution-error', (payload: any) => {
            if (payload.flowId) {
                this.endFlow(payload.flowId, payload.error);
            }
        });
    }

    /**
     * Generate analytics for a completed flow
     */
    private generateFlowAnalytics(flow: ExecutionFlow): void {
        const analytics: FlowAnalytics = {
            flowId: flow.flowId,
            nodeExecutionCounts: new Map(),
            hotspots: [],
            bottlenecks: [],
            errorNodes: [],
            totalFlowTime: flow.totalTime,
            parallelExecutions: 0,
            sequentialExecutions: flow.steps.size
        };
        
        // Analyze steps
        for (const step of flow.steps.values()) {
            // Count node executions
            const count = analytics.nodeExecutionCounts.get(step.nodeId) || 0;
            analytics.nodeExecutionCounts.set(step.nodeId, count + 1);
            
            // Track error nodes
            if (!step.success && step.error) {
                analytics.errorNodes.push(step.nodeId);
            }
        }
        
        // Find hotspots (most executed nodes)
        const sortedCounts = Array.from(analytics.nodeExecutionCounts.entries())
            .sort(([,a], [,b]) => b - a);
        analytics.hotspots = sortedCounts.slice(0, 5).map(([nodeId]) => nodeId);
        
        // Find bottlenecks (slowest nodes)
        const sortedByDuration = Array.from(flow.steps.values())
            .sort((a, b) => b.duration - a.duration);
        analytics.bottlenecks = sortedByDuration.slice(0, 5).map(step => step.nodeId);
        
        this.flowAnalytics.set(flow.flowId, analytics);
    }

    /**
     * Clean up old active flows
     */
    private cleanupOldFlows(): void {
        const flows = Array.from(this.activeFlows.values());
        flows.sort((a, b) => a.startTime - b.startTime);
        
        // Remove oldest flow
        if (flows.length > 0) {
            const oldestFlow = flows[0];
            this.endFlow(oldestFlow.flowId, 'Flow cleaned up due to limit');
        }
    }

    /**
     * Generate unique session ID
     */
    private generateSessionId(): string {
        return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Generate unique flow ID
     */
    private generateFlowId(): string {
        return `flow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Generate unique step ID
     */
    private generateStepId(): string {
        return `step-${++this.stepIdCounter}-${Date.now()}`;
    }
}
