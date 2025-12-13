/**
 * Vite HMR Integration for Widget Hot-Reload
 * Connects Vite's Hot Module Replacement with our Widget Hot-Reload System
 */

import { HotReloadManager } from './HotReloadManager';
import { debugLog, debugWarn } from '../debug/DebugManager';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

// Debug Flag
declare global {
    interface Window {
        __DEBUG_VITE_HMR__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_VITE_HMR__ ?? false;

// Register trigger callback
if (typeof window !== 'undefined') {
    DataflowServiceRegistry.registerTriggerCallback('vite-hmr-integration', () => {
        console.log('[ViteHMRIntegration] 🎯 TRIGGERED - Vite HMR status');
    });
}

export interface ViteHMRConfig {
    acceptPattern: string[];
    reloadPattern: string[];
    preserveLocalState: boolean;
}

export class ViteHMRIntegration {
    private hotReloadManager: HotReloadManager;
    private config: ViteHMRConfig;
    
    constructor(config?: Partial<ViteHMRConfig>) {
        this.hotReloadManager = HotReloadManager.getInstance();
        this.config = {
            acceptPattern: ['src/core/ui/widgets/**/*.tsx'],
            reloadPattern: ['src/core/ui/widgets/**/*.module.css'],
            preserveLocalState: true,
            ...config
        };
        
        this.setupHMR();
    }

    /**
     * Setup Vite HMR integration
     */
    private setupHMR(): void {
        if (DEBUG()) console.log('[ViteHMRIntegration] Setting up HMR');
        
        // Check if HMR is available
        if (typeof import.meta === 'undefined' || !(import.meta as any).hot) {
            debugWarn('hmr', '🔥 Vite HMR not available, hot-reload will be disabled');
            return;
        }

        const hmr = (import.meta as any).hot;
        
        debugLog('hmr', '🔥 Setting up Vite HMR for widgets');
        
        // Accept updates for widget files
        hmr.accept((newModule: any) => {
            debugLog('hmr', '🔥 HMR update received');
            this.handleHMRUpdate(newModule);
        });

        // Handle HMR disposal
        hmr.dispose((data: any) => {
            debugLog('hmr', '🔥 HMR disposal');
            this.handleHMRDisposal(data);
        });

        // Handle HMR errors
        hmr.on('vite:error', (err: any) => {
            console.error('🔥 HMR Error:', err);
        });
    }

    /**
     * Handle HMR module update
     */
    private handleHMRUpdate(newModule: any): void {
        // Extract widget ID from module
        const widgetId = this.extractWidgetId(newModule);
        if (!widgetId) return;

        debugLog('hmr', `🔥 HMR updating widget: ${widgetId}`);
        
        // Trigger widget reload through our manager
        this.hotReloadManager.reloadWidget(widgetId);
    }

    /**
     * Handle HMR module disposal
     */
    private handleHMRDisposal(data: any): void {
        // Store any necessary cleanup data
        debugLog('hmr', '🔥 HMR disposal handled');
    }

    /**
     * Extract widget ID from module
     */
    private extractWidgetId(module: any): string | null {
        // Try to extract widget ID from module metadata
        if (module.displayName) {
            return module.displayName;
        }
        
        if (module.default && module.default.displayName) {
            return module.default.displayName;
        }
        
        // Fallback: extract from stack trace or other means
        return null;
    }

    /**
     * Check if file should trigger HMR
     */
    public shouldAcceptUpdate(filePath: string): boolean {
        return this.config.acceptPattern.some(pattern => 
            this.matchesPattern(filePath, pattern)
        );
    }

    /**
     * Check if file should trigger full reload
     */
    public shouldReload(filePath: string): boolean {
        return this.config.reloadPattern.some(pattern => 
            this.matchesPattern(filePath, pattern)
        );
    }

    /**
     * Simple pattern matching
     */
    private matchesPattern(filePath: string, pattern: string): boolean {
        // Simple glob-like matching
        const regexPattern = pattern
            .replace(/\*\*/g, '.*')
            .replace(/\*/g, '[^/]*')
            .replace(/\?/g, '.');
        
        const regex = new RegExp(regexPattern);
        return regex.test(filePath);
    }
}

/**
 * Initialize Vite HMR integration for the application
 */
export function initViteHMR(): void {
    if (process.env.NODE_ENV === 'development') {
        new ViteHMRIntegration();
        debugLog('hmr', '🔥 Vite HMR integration initialized');
    }
}

// Auto-initialize in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // Defer initialization to avoid issues with module loading
    setTimeout(initViteHMR, 100);
}