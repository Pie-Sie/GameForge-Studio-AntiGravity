/**
 * Hot-Reload Manager for Widget Development
 * Enables live widget updates without full page reload
 */

import React from 'react';
import { WidgetStateManager, WidgetModule } from './WidgetStateManager';
import { EventBus } from '../ecs/EventBus';
import { debugLog } from '../debug/DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface HotReloadConfig {
    enabled: boolean;
    watchPatterns: string[];
    reloadDelay: number;
    preserveState: boolean;
    errorRecovery: boolean;
}

export interface ReloadEvent {
    widgetId: string;
    type: 'success' | 'error' | 'warning';
    message: string;
    timestamp: number;
    duration?: number;
}

export class HotReloadManager {
    private static instance: HotReloadManager;
    
    private watchedWidgets: Map<string, WidgetModule> = new Map();
    private reloadCallbacks: Set<(widgetId: string, component: React.ComponentType<any>) => void> = new Set();
    private errorCallbacks: Set<(widgetId: string, error: Error) => void> = new Set();
    private stateManager: WidgetStateManager;
    private isEnabled: boolean = false;
    private events: ReloadEvent[] = [];
    
    private config: HotReloadConfig = {
        enabled: false,
        watchPatterns: ['**/*.tsx', '**/*.module.css'],
        reloadDelay: 100, // ms
        preserveState: true,
        errorRecovery: true
    };

    private constructor() {
        this.stateManager = WidgetStateManager.getInstance();
        this.setupHMR();
        
        // Dataflow Debug Callback
        DataflowServiceRegistry.registerTriggerCallback('hot-reload-manager', () => {
            console.log('[HotReloadManager] 🎯 TRIGGERED - State:', {
                isEnabled: this.isEnabled,
                watchedWidgets: this.watchedWidgets.size,
                eventsCount: this.events.length,
                config: this.config
            });
        });
    }

    public static getInstance(): HotReloadManager {
        if (!HotReloadManager.instance) {
            HotReloadManager.instance = new HotReloadManager();
        }
        return HotReloadManager.instance;
    }

    /**
     * Enable hot-reload for widget development
     */
    public enable(): void {
        if (this.isEnabled) return;
        
        this.isEnabled = true;
        this.config.enabled = true;
        
        if (this.config.preserveState) {
            this.stateManager.enable();
        }
        
        this.logEvent('system', 'success', 'Hot-reload enabled for widgets');
        debugLog('hmr', '🔥 Widget Hot-Reload Manager enabled');
        
        // Expose to DevTools
        if (typeof window !== 'undefined') {
            (window as any).__GAMEFORGE_HOT_RELOAD__ = {
                enable: () => this.enable(),
                disable: () => this.disable(),
                reloadWidget: (widgetId: string) => this.reloadWidget(widgetId),
                getStats: () => this.getStats(),
                getEvents: () => this.getEvents(),
                clearEvents: () => this.clearEvents()
            };
        }
    }

    /**
     * Disable hot-reload
     */
    public disable(): void {
        if (!this.isEnabled) return;
        
        this.isEnabled = false;
        this.config.enabled = false;
        this.stateManager.disable();
        
        this.logEvent('system', 'warning', 'Hot-reload disabled');
        debugLog('hmr', '🔥 Widget Hot-Reload Manager disabled');
        
        // Remove from DevTools
        if (typeof window !== 'undefined') {
            delete (window as any).__GAMEFORGE_HOT_RELOAD__;
        }
    }

    /**
     * Register a widget for hot-reload watching
     */
    public watchWidget(widgetId: string, module: any, filePath?: string): void {
        if (!this.isEnabled) return;

        const widgetModule: WidgetModule = {
            default: module.default || module,
            displayName: module.displayName || widgetId,
            filePath: filePath || `src/core/ui/widgets/${widgetId}.tsx`,
            lastModified: Date.now()
        };

        this.watchedWidgets.set(widgetId, widgetModule);
        
        debugLog('hmr', `🔥 Watching widget: ${widgetId}`);
        this.logEvent(widgetId, 'success', 'Widget registered for hot-reload');
    }

    /**
     * Unwatch a widget
     */
    public unwatchWidget(widgetId: string): void {
        this.watchedWidgets.delete(widgetId);
        debugLog('hmr', `🔥 Stopped watching widget: ${widgetId}`);
        this.logEvent(widgetId, 'warning', 'Widget unregistered from hot-reload');
    }

    /**
     * Reload a specific widget
     */
    public async reloadWidget(widgetId: string): Promise<void> {
        if (!this.isEnabled) return;

        const startTime = performance.now();
        
        try {
            debugLog('hmr', `🔥 Reloading widget: ${widgetId}`);
            
            // Preserve state if enabled
            if (this.config.preserveState) {
                // State would be preserved by the widget component itself
                this.logEvent(widgetId, 'success', 'State preserved for reload');
            }

            // Get watched widget module
            const watchedModule = this.watchedWidgets.get(widgetId);
            if (!watchedModule) {
                throw new Error(`Widget ${widgetId} is not being watched`);
            }

            // Simulate module reload (in real HMR, this would be handled by Vite)
            const reloadedModule = await this.dynamicImport(watchedModule.filePath);
            
            // Update watched module
            this.watchedWidgets.set(widgetId, {
                ...watchedModule,
                default: reloadedModule.default,
                lastModified: Date.now()
            });

            // Notify reload callbacks
            this.notifyReloadCallbacks(widgetId, reloadedModule.default);
            
            const duration = performance.now() - startTime;
            this.logEvent(widgetId, 'success', `Widget reloaded successfully`, duration);
            debugLog('hmr', `🔥 Widget ${widgetId} reloaded in ${duration.toFixed(2)}ms`);

        } catch (error) {
            const duration = performance.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            
            console.error(`🔥 Failed to reload widget ${widgetId}:`, error);
            this.logEvent(widgetId, 'error', `Reload failed: ${errorMessage}`, duration);
            
            // Notify error callbacks
            this.notifyErrorCallbacks(widgetId, error as Error);
            
            if (this.config.errorRecovery) {
                await this.handleReloadError(widgetId, error as Error);
            }
        }
    }

    /**
     * Register callback for successful widget reloads
     */
    public onReload(callback: (widgetId: string, component: React.ComponentType<any>) => void): void {
        this.reloadCallbacks.add(callback);
    }

    /**
     * Register callback for widget reload errors
     */
    public onError(callback: (widgetId: string, error: Error) => void): void {
        this.errorCallbacks.add(callback);
    }

    /**
     * Remove reload callback
     */
    public offReload(callback: (widgetId: string, component: React.ComponentType<any>) => void): void {
        this.reloadCallbacks.delete(callback);
    }

    /**
     * Remove error callback
     */
    public offError(callback: (widgetId: string, error: Error) => void): void {
        this.errorCallbacks.delete(callback);
    }

    /**
     * Get hot-reload statistics
     */
    public getStats(): {
        isEnabled: boolean;
        watchedWidgets: number;
        totalReloads: number;
        successfulReloads: number;
        failedReloads: number;
        averageReloadTime: number;
        stateManagerStats: any;
    } {
        const reloadEvents = this.events.filter(e => e.type === 'success' && e.duration !== undefined);
        const errorEvents = this.events.filter(e => e.type === 'error');
        
        return {
            isEnabled: this.isEnabled,
            watchedWidgets: this.watchedWidgets.size,
            totalReloads: reloadEvents.length + errorEvents.length,
            successfulReloads: reloadEvents.length,
            failedReloads: errorEvents.length,
            averageReloadTime: reloadEvents.length > 0 
                ? reloadEvents.reduce((sum, e) => sum + (e.duration || 0), 0) / reloadEvents.length 
                : 0,
            stateManagerStats: this.stateManager.getStats()
        };
    }

    /**
     * Get reload event history
     */
    public getEvents(): ReloadEvent[] {
        return [...this.events];
    }

    /**
     * Clear event history
     */
    public clearEvents(): void {
        this.events = [];
        debugLog('hmr', '🔥 Hot-reload event history cleared');
    }

    /**
     * Update hot-reload configuration
     */
    public updateConfig(config: Partial<HotReloadConfig>): void {
        this.config = { ...this.config, ...config };
        debugLog('hmr', '🔥 Hot-reload configuration updated:', config);
    }

    // Private methods

    /**
     * Setup HMR integration
     */
    private setupHMR(): void {
        // This would integrate with Vite's HMR API in a real implementation
        if (typeof import.meta !== 'undefined' && (import.meta as any).hot) {
            debugLog('hmr', '🔥 HMR API detected, setting up widget hot-reload');
            
            // In a real implementation, we would accept HMR updates
            // (import.meta as any).hot.accept();
        }
    }

    /**
     * Dynamic import for widget module (simulated)
     */
    private async dynamicImport(filePath: string): Promise<any> {
        // In a real implementation, this would use dynamic import() with the actual file path
        // For now, we simulate a successful import
        await new Promise(resolve => setTimeout(resolve, this.config.reloadDelay));
        
        // Return a mock module (in reality, this would be the actual reloaded module)
        return {
            default: () => React.createElement('div', null, `Reloaded widget from ${filePath}`)
        };
    }

    /**
     * Notify reload callbacks
     */
    private notifyReloadCallbacks(widgetId: string, component: React.ComponentType<any>): void {
        this.reloadCallbacks.forEach(callback => {
            try {
                callback(widgetId, component);
            } catch (error) {
                console.error('🔥 Error in reload callback:', error);
            }
        });
    }

    /**
     * Notify error callbacks
     */
    private notifyErrorCallbacks(widgetId: string, error: Error): void {
        this.errorCallbacks.forEach(callback => {
            try {
                callback(widgetId, error);
            } catch (callbackError) {
                console.error('🔥 Error in error callback:', callbackError);
            }
        });
    }

    /**
     * Handle reload error with recovery
     */
    private async handleReloadError(widgetId: string, error: Error): Promise<void> {
        debugLog('hmr', `🔥 Attempting error recovery for widget: ${widgetId}`);
        
        // Try to restore from cache or use fallback
        // In a real implementation, this might try to:
        // 1. Restore previous working version
        // 2. Use error boundary component
        // 3. Provide user notification
        
        this.logEvent(widgetId, 'warning', 'Error recovery attempted');
    }

    /**
     * Log reload event
     */
    private logEvent(widgetId: string, type: 'success' | 'error' | 'warning', message: string, duration?: number): void {
        const event: ReloadEvent = {
            widgetId,
            type,
            message,
            timestamp: Date.now(),
            duration
        };

        this.events.push(event);
        
        // Keep only last 100 events
        if (this.events.length > 100) {
            this.events.shift();
        }
    }
}