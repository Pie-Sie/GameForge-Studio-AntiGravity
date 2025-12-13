/**
 * EventBus Logger for Development and Debug Purposes
 * Tracks EventBus activity for Template Admins and Developers
 */

import { debugManager } from './DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface LoggedEvent {
    id: string;
    timestamp: number;
    type: 'subscribe' | 'unsubscribe' | 'publish';
    eventName: string;
    payload?: any;
    callbackId?: string;
    listenerCount?: number;
    nodeId?: string;
    widgetId?: string;
    duration?: number;
}

export interface EventBusStats {
    totalEvents: number;
    totalSubscriptions: number;
    totalUnsubscriptions: number;
    totalPublications: number;
    activeListeners: number;
    memoryUsage: number;
    averageEventDuration: number;
}

export class EventBusLogger {
    private events: LoggedEvent[] = [];
    private maxEvents: number = 1000;
    private isEnabled: boolean = false;
    private startTime: number = Date.now();
    
    // Performance tracking
    private stats: EventBusStats = {
        totalEvents: 0,
        totalSubscriptions: 0,
        totalUnsubscriptions: 0,
        totalPublications: 0,
        activeListeners: 0,
        memoryUsage: 0,
        averageEventDuration: 0
    };

    constructor() {
        // Dataflow Debug Trigger Callback
        DataflowServiceRegistry.registerTriggerCallback('event-bus-logger', () => {
            console.log('[EventBusLogger] 🎯 TRIGGERED - Status:', {
                isEnabled: this.isEnabled,
                eventCount: this.events.length,
                maxEvents: this.maxEvents,
                stats: this.getStats()
            });
        });
    }

    /**
     * Enable EventBus logging for development
     */
    public enable(): void {
        this.isEnabled = true;
        this.logSystemEvent('EventBus Logger enabled');
        
        // Expose to DevTools
        if (typeof window !== 'undefined') {
            (window as any).__GAMEFORGE_EVENTBUS_LOGGER__ = this;
        }
    }

    /**
     * Disable EventBus logging
     */
    public disable(): void {
        this.isEnabled = false;
        this.logSystemEvent('EventBus Logger disabled');
        
        // Remove from DevTools
        if (typeof window !== 'undefined') {
            delete (window as any).__GAMEFORGE_EVENTBUS_LOGGER__;
        }
    }

    /**
     * Check if logging is enabled
     */
    public isLoggingEnabled(): boolean {
        return this.isEnabled;
    }

    /**
     * Log a subscription event
     */
    public logSubscribe(eventName: string, callbackId: string): void {
        if (!this.isEnabled) return;

        const logEvent: LoggedEvent = {
            id: this.generateEventId(),
            timestamp: Date.now(),
            type: 'subscribe',
            eventName,
            callbackId,
            nodeId: this.extractNodeId(eventName),
            widgetId: this.extractWidgetId(eventName)
        };

        this.addEvent(logEvent);
        this.stats.totalSubscriptions++;
        this.stats.activeListeners++;
        
        this.logToConsole(logEvent);
    }

    /**
     * Log an unsubscription event  
     */
    public logUnsubscribe(eventName: string, callbackId: string): void {
        if (!this.isEnabled) return;

        const logEvent: LoggedEvent = {
            id: this.generateEventId(),
            timestamp: Date.now(),
            type: 'unsubscribe', 
            eventName,
            callbackId,
            nodeId: this.extractNodeId(eventName),
            widgetId: this.extractWidgetId(eventName)
        };

        this.addEvent(logEvent);
        this.stats.totalUnsubscriptions++;
        this.stats.activeListeners--;
        
        this.logToConsole(logEvent);
    }

    /**
     * Log a publication event
     */
    public logPublish(eventName: string, payload: any, listenerCount: number): void {
        if (!this.isEnabled) return;

        const startTime = performance.now();
        
        const logEvent: LoggedEvent = {
            id: this.generateEventId(),
            timestamp: Date.now(),
            type: 'publish',
            eventName,
            payload: this.sanitizePayload(payload),
            listenerCount,
            nodeId: this.extractNodeId(eventName),
            widgetId: this.extractWidgetId(eventName),
            duration: performance.now() - startTime
        };

        this.addEvent(logEvent);
        this.stats.totalPublications++;
        
        this.logToConsole(logEvent);
    }

    /**
     * Get all logged events
     */
    public getEventHistory(): LoggedEvent[] {
        return [...this.events];
    }

    /**
     * Get filtered events
     */
    public getFilteredEvents(filter: {
        eventPattern?: string;
        nodeId?: string;
        widgetId?: string;
        type?: 'subscribe' | 'unsubscribe' | 'publish';
        since?: number;
    }): LoggedEvent[] {
        return this.events.filter(event => {
            if (filter.eventPattern && !event.eventName.includes(filter.eventPattern)) {
                return false;
            }
            if (filter.nodeId && event.nodeId !== filter.nodeId) {
                return false;
            }
            if (filter.widgetId && event.widgetId !== filter.widgetId) {
                return false;
            }
            if (filter.type && event.type !== filter.type) {
                return false;
            }
            if (filter.since && event.timestamp < filter.since) {
                return false;
            }
            return true;
        });
    }

    /**
     * Get EventBus statistics
     */
    public getStats(): EventBusStats {
        const durations = this.events
            .filter(e => e.type === 'publish' && e.duration !== undefined)
            .map(e => e.duration!);
            
        this.stats.averageEventDuration = durations.length > 0 
            ? durations.reduce((a, b) => a + b, 0) / durations.length 
            : 0;
            
        this.stats.memoryUsage = this.calculateMemoryUsage();
        this.stats.totalEvents = this.events.length;
        
        return { ...this.stats };
    }

    /**
     * Clear event history
     */
    public clearHistory(): void {
        this.events = [];
        this.stats = {
            totalEvents: 0,
            totalSubscriptions: 0,
            totalUnsubscriptions: 0,
            totalPublications: 0,
            activeListeners: this.stats.activeListeners, // Keep current count
            memoryUsage: 0,
            averageEventDuration: 0
        };
        
        this.logSystemEvent('Event history cleared');
    }

    /**
     * Export event history as JSON
     */
    public exportHistory(): string {
        const exportData = {
            exportTime: new Date().toISOString(),
            sessionStartTime: this.startTime,
            stats: this.getStats(),
            events: this.events
        };
        
        return JSON.stringify(exportData, null, 2);
    }

    /**
     * Import event history from JSON
     */
    public importHistory(jsonData: string): void {
        try {
            const importData = JSON.parse(jsonData);
            if (importData.events && Array.isArray(importData.events)) {
                this.events = importData.events;
                this.logSystemEvent(`Imported ${importData.events.length} events`);
            }
        } catch (error) {
        }
    }

    // Private helper methods
    
    private addEvent(event: LoggedEvent): void {
        this.events.push(event);
        
        // Implement ring buffer to prevent memory issues
        if (this.events.length > this.maxEvents) {
            this.events.shift();
        }
    }

    private generateEventId(): string {
        return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    private extractNodeId(eventName: string): string | undefined {
        // Extract nodeId from patterns like "node:increment:nodeId123" 
        const match = eventName.match(/node:\w+:(.+)$/);
        return match ? match[1] : undefined;
    }

    private extractWidgetId(eventName: string): string | undefined {
        // Extract widgetId from patterns like "widget:update:widgetId123"
        const match = eventName.match(/widget:\w+:(.+)$/);
        return match ? match[1] : undefined;
    }

    private sanitizePayload(payload: any): any {
        // Sanitize payload to prevent circular references and large objects
        try {
            if (payload === null || payload === undefined) {
                return payload;
            }
            
            if (typeof payload === 'object') {
                // Truncate large objects
                const str = JSON.stringify(payload);
                if (str.length > 1000) {
                    return `[Large Object: ${str.length} chars] ${str.substring(0, 100)}...`;
                }
                return payload;
            }
            
            return payload;
        } catch (error) {
            return `[Unparseable Object: ${typeof payload}]`;
        }
    }

    private calculateMemoryUsage(): number {
        // Rough estimation of memory usage in bytes
        const eventSizeEstimate = JSON.stringify(this.events).length;
        return eventSizeEstimate;
    }

    private logToConsole(event: LoggedEvent): void {
        // FIX: Only log if EventBus debug is enabled
        if (!debugManager.isEnabled('eventBus')) return;
        if (typeof console === 'undefined') return;

        const styles = this.getConsoleStyles(event);
        // DEBUG OUTPUT DISABLED
    }

    private getConsoleStyles(event: LoggedEvent) {
        const colors = {
            subscribe: '#4CAF50',    // Green
            unsubscribe: '#f44336',  // Red  
            publish: '#2196F3',      // Blue
            node: '#FF9800',         // Orange
            widget: '#9C27B0',       // Purple
            duration: '#607D8B'      // Blue Grey
        };

        return {
            group: `color: ${colors[event.type]}; font-weight: bold;`,
            label: 'color: #666; font-weight: bold;',
            value: 'color: #333;',
            nodeId: `color: ${colors.node}; font-weight: bold;`,
            widgetId: `color: ${colors.widget}; font-weight: bold;`,
            duration: `color: ${colors.duration}; font-weight: bold;`
        };
    }

    private getEventIcon(event: LoggedEvent): string {
        switch (event.type) {
            case 'subscribe': return '🔗';
            case 'unsubscribe': return '❌';
            case 'publish': return '📡';
            default: return '📊';
        }
    }

    private logSystemEvent(message: string): void {
        if (typeof console !== 'undefined') {
        }
    }
}
