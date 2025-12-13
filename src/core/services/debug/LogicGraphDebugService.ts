/**
 * LogicGraphDebugService
 * 
 * Automatisierter Debug-Service für Logic Graph System
 * - Tracked alle kritischen Events und Actions
 * - Erkennt Infinite Loops, ID-Verwechslungen, Service-Fehler
 * - Integration in Debug-Panel über DebugManager
 */

import { EventBus } from '../../ecs/EventBus';
import { debugManager } from '../../debug/DebugManager';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';

interface DebugLogEntry {
    timestamp: number;
    category: 'service-init' | 'node-action' | 'group-action' | 'connection-action' | 'eventbus' | 'error';
    severity: 'info' | 'warning' | 'error';
    message: string;
    data?: any;
}

interface EventFrequency {
    eventName: string;
    count: number;
    lastTimestamp: number;
    firstTimestamp: number;
}

export class LogicGraphDebugService {
    private static instance: LogicGraphDebugService;
    
    private logs: DebugLogEntry[] = [];
    private eventFrequencies: Map<string, EventFrequency> = new Map();
    private infiniteLoopThreshold = 10; // Events innerhalb 1 Sekunde
    private maxLogs = 500; // Speichere nur letzte 500 Logs
    
    private eventBus: EventBus;
    
    private constructor() {
        this.eventBus = EventBus.getInstance();
        this.setupEventSubscriptions();
        this.setupConsoleInterception();

        // PHASE 0.10.4: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('logic-graph-debug', () => {
            console.log('[LGDebug] 🎯 TRIGGERED - State:', {
                logCount: this.logs.length,
                eventFrequencyCount: this.eventFrequencies.size,
                infiniteLoopThreshold: this.infiniteLoopThreshold,
                maxLogs: this.maxLogs
            });
        });
    }
    
    public static getInstance(): LogicGraphDebugService {
        if (!LogicGraphDebugService.instance) {
            LogicGraphDebugService.instance = new LogicGraphDebugService();
        }
        return LogicGraphDebugService.instance;
    }
    
    /**
     * EventBus Subscriptions für automatisches Tracking
     */
    private setupEventSubscriptions(): void {
        // LayersPanel Events
        this.eventBus.subscribe('logicgraph:nodes-updated', (data) => {
            this.trackEvent('logicgraph:nodes-updated', data);
        });
        
        this.eventBus.subscribe('logicgraph:connection:created', (data) => {
            this.trackEvent('logicgraph:connection:created', data);
        });
        
        this.eventBus.subscribe('logicgraph:groups-updated', (data) => {
            this.trackEvent('logicgraph:groups-updated', data);
        });
    }
    
    /**
     * Console Interception für automatisches Fehler-Tracking
     */
    private setupConsoleInterception(): void {
        const originalError = console.error;
        const originalWarn = console.warn;
        
        console.error = (...args: any[]) => {
            this.addLog('error', 'error', args.join(' '), { args });
            originalError.apply(console, args);
        };
        
        console.warn = (...args: any[]) => {
            this.addLog('error', 'warning', args.join(' '), { args });
            originalWarn.apply(console, args);
        };
    }
    
    /**
     * Event Tracking mit Infinite-Loop Detection
     */
    private trackEvent(eventName: string, data: any): void {
        const now = Date.now();
        const freq = this.eventFrequencies.get(eventName);
        
        if (!freq) {
            // Neues Event
            this.eventFrequencies.set(eventName, {
                eventName,
                count: 1,
                firstTimestamp: now,
                lastTimestamp: now
            });
            this.addLog('eventbus', 'info', `Event: ${eventName}`, data);
        } else {
            // Bestehendes Event
            freq.count++;
            freq.lastTimestamp = now;
            
            // Infinite Loop Detection (10+ Events innerhalb 1 Sekunde)
            if (freq.count >= this.infiniteLoopThreshold && (now - freq.firstTimestamp) < 1000) {
                this.addLog('eventbus', 'error', 
                    `🔥 INFINITE LOOP DETECTED: ${eventName} fired ${freq.count} times in ${now - freq.firstTimestamp}ms`,
                    { frequency: freq, data }
                );
            } else {
                this.addLog('eventbus', 'info', `Event: ${eventName} (${freq.count}x)`, data);
            }
            
            // Reset Counter nach 2 Sekunden
            if (now - freq.firstTimestamp > 2000) {
                freq.count = 1;
                freq.firstTimestamp = now;
            }
        }
    }
    
    /**
     * Log hinzufügen
     */
    private addLog(category: DebugLogEntry['category'], severity: DebugLogEntry['severity'], message: string, data?: any): void {
        const entry: DebugLogEntry = {
            timestamp: Date.now(),
            category,
            severity,
            message,
            data
        };
        
        this.logs.push(entry);
        
        // Limit Logs
        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }
    }
    
    /**
     * Öffentliche API: Node Action Tracking
     */
    public trackNodeAction(action: 'create' | 'delete' | 'move', nodeId: string, data?: any): void {
        this.addLog('node-action', 'info', `Node ${action}: ${nodeId}`, data);
    }
    
    /**
     * Öffentliche API: Group Action Tracking
     */
    public trackGroupAction(action: 'create' | 'delete' | 'add-node' | 'remove-node', groupId: string, data?: any): void {
        this.addLog('group-action', 'info', `Group ${action}: ${groupId}`, data);
        
        // Validierung: Prüfe ob groupId mit "group-" beginnt
        if (action === 'add-node' && !groupId.startsWith('group-')) {
            this.addLog('group-action', 'error', 
                `❌ ID-VERWECHSLUNG: addNodeToGroup aufgerufen mit Node-ID statt Group-ID: ${groupId}`,
                { groupId, data }
            );
        }
    }
    
    /**
     * Öffentliche API: Connection Action Tracking
     */
    public trackConnectionAction(action: 'create' | 'delete', fromNodeId: string, toNodeId: string, data?: any): void {
        this.addLog('connection-action', 'info', `Connection ${action}: ${fromNodeId} → ${toNodeId}`, data);
    }
    
    /**
     * Öffentliche API: Service Initialization Tracking
     */
    public trackServiceInit(serviceName: string, success: boolean, data?: any): void {
        this.addLog('service-init', success ? 'info' : 'error', 
            `${serviceName} ${success ? 'initialized' : 'FAILED'}`,
            data
        );
    }
    
    /**
     * Automatisierte Test-Szenarien
     */
    public async runAutomatedTests(): Promise<void> {
        console.log('🔍 [LogicGraphDebugService] Running automated tests...');
        
        // Test 1: LayersPanel Initial Render
        await this.testLayersPanelInitialRender();
        
        // Test 2: Connection Rendering
        await this.testConnectionRendering();
        
        // Test 3: Auto-Group Functionality
        await this.testAutoGroupFunctionality();
        
        console.log('✅ [LogicGraphDebugService] Automated tests completed');
        this.printSummary();
    }
    
    private async testLayersPanelInitialRender(): Promise<void> {
        console.log('📋 TEST 1: LayersPanel Initial Render');
        
        // Warte 2 Sekunden und prüfe Logs
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const layersPanelLogs = this.logs.filter(log => log.message.includes('[LayersPanel]'));
        const nodesUpdatedEvents = this.logs.filter(log => log.message.includes('logicgraph:nodes-updated'));
        
        console.log(`  - LayersPanel Logs: ${layersPanelLogs.length}`);
        console.log(`  - Nodes Updated Events: ${nodesUpdatedEvents.length}`);
        
        // Prüfe Infinite Loop
        const freq = this.eventFrequencies.get('logicgraph:nodes-updated');
        if (freq && freq.count > 10) {
            console.error(`  ❌ INFINITE LOOP: ${freq.count} events in ${freq.lastTimestamp - freq.firstTimestamp}ms`);
        } else {
            console.log(`  ✅ No infinite loop detected`);
        }
    }
    
    private async testConnectionRendering(): Promise<void> {
        console.log('📋 TEST 2: Connection Rendering');
        
        const connectionEvents = this.logs.filter(log => 
            log.category === 'connection-action' || log.message.includes('connection:created')
        );
        
        console.log(`  - Connection Events: ${connectionEvents.length}`);
        
        if (connectionEvents.length > 0) {
            console.log(`  ✅ Connections are being tracked`);
        } else {
            console.warn(`  ⚠️ No connection events detected`);
        }
    }
    
    private async testAutoGroupFunctionality(): Promise<void> {
        console.log('📋 TEST 3: Auto-Group Functionality');
        
        const groupErrors = this.logs.filter(log => 
            log.severity === 'error' && log.message.includes('Group') && log.message.includes('not found')
        );
        
        const idConfusionErrors = this.logs.filter(log => 
            log.message.includes('ID-VERWECHSLUNG')
        );
        
        console.log(`  - Group Errors: ${groupErrors.length}`);
        console.log(`  - ID Confusion Errors: ${idConfusionErrors.length}`);
        
        if (groupErrors.length === 0 && idConfusionErrors.length === 0) {
            console.log(`  ✅ Auto-Group working correctly`);
        } else {
            console.error(`  ❌ Auto-Group has errors`);
            groupErrors.forEach(err => console.error(`    - ${err.message}`));
            idConfusionErrors.forEach(err => console.error(`    - ${err.message}`));
        }
    }
    
    /**
     * Summary Report
     */
    private printSummary(): void {
        console.log('\n📊 DEBUG SUMMARY:');
        console.log(`  Total Logs: ${this.logs.length}`);
        console.log(`  Errors: ${this.logs.filter(l => l.severity === 'error').length}`);
        console.log(`  Warnings: ${this.logs.filter(l => l.severity === 'warning').length}`);
        
        console.log('\n🔥 Event Frequencies:');
        this.eventFrequencies.forEach((freq, name) => {
            const duration = freq.lastTimestamp - freq.firstTimestamp;
            console.log(`  ${name}: ${freq.count}x in ${duration}ms`);
        });
        
        console.log('\n❌ Recent Errors:');
        this.logs.filter(l => l.severity === 'error').slice(-5).forEach(log => {
            console.error(`  [${new Date(log.timestamp).toISOString()}] ${log.message}`);
        });
    }
    
    /**
     * Get Logs für Debug-Panel
     */
    public getLogs(filter?: { category?: string; severity?: string }): DebugLogEntry[] {
        let filtered = this.logs;
        
        if (filter?.category) {
            filtered = filtered.filter(l => l.category === filter.category);
        }
        
        if (filter?.severity) {
            filtered = filtered.filter(l => l.severity === filter.severity);
        }
        
        return filtered;
    }
    
    /**
     * Clear Logs
     */
    public clearLogs(): void {
        this.logs = [];
        this.eventFrequencies.clear();
        console.log('🧹 [LogicGraphDebugService] Logs cleared');
    }
}
