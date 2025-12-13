/**
 * Widget State Manager for Hot-Reload
 * Preserves widget state during development hot-reloads
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_WIDGET_STATE_MANAGER__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_WIDGET_STATE_MANAGER__ ?? false;

import React from 'react';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface WidgetState {
    id: string;
    props: Record<string, any>;
    internalState: Record<string, any>;
    eventSubscriptions: string[];
    timestamp: number;
}

export interface WidgetModule {
    default: React.ComponentType<any>;
    displayName?: string;
    filePath: string;
    lastModified: number;
}

export class WidgetStateManager {
    private static instance: WidgetStateManager;
    private stateCache: Map<string, WidgetState> = new Map();
    private isEnabled: boolean = false;

    private constructor() {
        // Dataflow Debug Callback (KEEP for Dataflow Debugging!)
        DataflowServiceRegistry.registerTriggerCallback('widget-state-manager', () => {
            console.log('[WidgetStateManager] 🎯 TRIGGERED - State:', {
                isEnabled: this.isEnabled,
                cachedStates: this.stateCache.size
            });
        });
    }

    public static getInstance(): WidgetStateManager {
        if (!WidgetStateManager.instance) {
            WidgetStateManager.instance = new WidgetStateManager();
        }
        return WidgetStateManager.instance;
    }

    /**
     * Enable state preservation for hot-reload
     */
    public enable(): void {
        this.isEnabled = true;
        if (DEBUG()) console.log('🔥 Widget State Manager enabled for hot-reload');
    }

    /**
     * Disable state preservation
     */
    public disable(): void {
        this.isEnabled = false;
        this.stateCache.clear();
        if (DEBUG()) console.log('🔥 Widget State Manager disabled');
    }

    /**
     * Preserve widget state before hot-reload
     */
    public preserveState(widgetId: string, props: Record<string, any>, internalState: Record<string, any> = {}): void {
        if (!this.isEnabled) return;

        const state: WidgetState = {
            id: widgetId,
            props: { ...props },
            internalState: { ...internalState },
            eventSubscriptions: this.getEventSubscriptions(widgetId),
            timestamp: Date.now()
        };

        this.stateCache.set(widgetId, state);

        console.log(`🔥 State preserved for widget: ${widgetId}`, {
            propsCount: Object.keys(props).length,
            stateCount: Object.keys(internalState).length,
            subscriptions: state.eventSubscriptions.length
        });
    }

    /**
     * Restore widget state after hot-reload
     */
    public restoreState(widgetId: string): WidgetState | null {
        if (!this.isEnabled) return null;

        const state = this.stateCache.get(widgetId);

        if (state) {
            // Check if state is not too old (max 5 minutes)
            const maxAge = 5 * 60 * 1000; // 5 minutes
            if (Date.now() - state.timestamp > maxAge) {
                this.stateCache.delete(widgetId);
                return null;
            }

            console.log(`🔥 State restored for widget: ${widgetId}`, {
                age: Date.now() - state.timestamp,
                propsCount: Object.keys(state.props).length,
                stateCount: Object.keys(state.internalState).length
            });
        }

        return state;
    }

    /**
     * Clear state for specific widget
     */
    public clearState(widgetId: string): void {
        this.stateCache.delete(widgetId);
        console.log(`🔥 State cleared for widget: ${widgetId}`);
    }

    /**
     * Clear all preserved states
     */
    public clearAllStates(): void {
        const count = this.stateCache.size;
        this.stateCache.clear();
        console.log(`🔥 All widget states cleared (${count} widgets)`);
    }

    /**
     * Get all preserved widget IDs
     */
    public getPreservedWidgetIds(): string[] {
        return Array.from(this.stateCache.keys());
    }

    /**
     * Get state preservation statistics
     */
    public getStats(): {
        totalPreserved: number;
        oldestTimestamp: number | null;
        newestTimestamp: number | null;
        memoryUsage: number;
    } {
        const states = Array.from(this.stateCache.values());

        return {
            totalPreserved: states.length,
            oldestTimestamp: states.length > 0 ? Math.min(...states.map(s => s.timestamp)) : null,
            newestTimestamp: states.length > 0 ? Math.max(...states.map(s => s.timestamp)) : null,
            memoryUsage: this.calculateMemoryUsage()
        };
    }

    /**
     * Get event subscriptions for a widget (implementation depends on EventBus integration)
     */
    private getEventSubscriptions(widgetId: string): string[] {
        // This would integrate with EventBus to get active subscriptions
        // For now, return empty array as placeholder
        return [];
    }

    /**
     * Calculate approximate memory usage
     */
    private calculateMemoryUsage(): number {
        try {
            const stateString = JSON.stringify(Array.from(this.stateCache.values()));
            return stateString.length;
        } catch (error) {
            return 0;
        }
    }

    /**
     * Cleanup old states (called periodically)
     */
    public cleanup(): void {
        const maxAge = 5 * 60 * 1000; // 5 minutes
        const now = Date.now();
        let cleaned = 0;

        for (const [widgetId, state] of this.stateCache.entries()) {
            if (now - state.timestamp > maxAge) {
                this.stateCache.delete(widgetId);
                cleaned++;
            }
        }

        if (cleaned > 0) {
            console.log(`🔥 Cleaned up ${cleaned} old widget states`);
        }
    }
}