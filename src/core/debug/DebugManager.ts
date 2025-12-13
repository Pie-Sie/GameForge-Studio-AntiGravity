/**
 * Debug Configuration System
 * 
 * Zentralisierte Steuerung aller Debug-Ausgaben in der Applikation.
 * Kann per localStorage persistent aktiviert/deaktiviert werden.
 */

import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

export interface DebugConfig {
    eventBus: boolean;          // EventBus Logger (🔗)
    nodes: boolean;             // Node Execution Monitoring (🔍)
    executionFlow: boolean;     // Execution Flow Tracker (📊)
    hmr: boolean;               // Hot Module Replacement (🔥)
    renderer: boolean;          // PIXI Renderer logs ([Renderer])
    entityManager: boolean;     // Entity Manager logs ([EntityManager])
    devTools: boolean;          // DevTools initialization (🛠️)
    canvasContainer: boolean;   // Canvas Container logs ([CanvasContainer])
}

const DEFAULT_CONFIG: DebugConfig = {
    eventBus: false,
    nodes: false,
    executionFlow: false,
    hmr: false,
    renderer: false,
    entityManager: false,
    devTools: true,      // Keep DevTools init message
    canvasContainer: false,
};

class DebugManager {
    private config: DebugConfig;
    private readonly STORAGE_KEY = 'gameforge_debug_config';

    constructor() {
        this.config = this.loadConfig();
        this.exposeToWindow();
        
        // Dataflow Debug Trigger Callback
        DataflowServiceRegistry.registerTriggerCallback('debug-manager', () => {
            console.log('[DebugManager] 🎯 TRIGGERED - Status:', {
                config: this.getConfig(),
                storageKey: this.STORAGE_KEY
            });
        });
    }

    /**
     * Load config from localStorage or use defaults
     */
    private loadConfig(): DebugConfig {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
            }
        } catch (error) {
            console.warn('[DebugManager] Failed to load config:', error);
        }
        return { ...DEFAULT_CONFIG };
    }

    /**
     * Save config to localStorage
     */
    private saveConfig(): void {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config));
        } catch (error) {
            console.warn('[DebugManager] Failed to save config:', error);
        }
    }

    /**
     * Check if a debug category is enabled
     */
    isEnabled(category: keyof DebugConfig): boolean {
        return this.config[category] ?? false;
    }

    /**
     * Enable a debug category
     */
    enable(category: keyof DebugConfig): void {
        this.config[category] = true;
        this.saveConfig();
        console.log(`✅ Debug enabled: ${category}`);
    }

    /**
     * Disable a debug category
     */
    disable(category: keyof DebugConfig): void {
        this.config[category] = false;
        this.saveConfig();
        console.log(`❌ Debug disabled: ${category}`);
    }

    /**
     * Enable multiple categories
     */
    enableMultiple(...categories: (keyof DebugConfig)[]): void {
        categories.forEach(cat => {
            this.config[cat] = true;
        });
        this.saveConfig();
        console.log(`✅ Debug enabled:`, categories);
    }

    /**
     * Disable multiple categories
     */
    disableMultiple(...categories: (keyof DebugConfig)[]): void {
        categories.forEach(cat => {
            this.config[cat] = false;
        });
        this.saveConfig();
        console.log(`❌ Debug disabled:`, categories);
    }

    /**
     * Enable all categories
     */
    enableAll(): void {
        Object.keys(this.config).forEach(key => {
            this.config[key as keyof DebugConfig] = true;
        });
        this.saveConfig();
        console.log('✅ All debug logs enabled');
    }

    /**
     * Disable all categories
     */
    disableAll(): void {
        Object.keys(this.config).forEach(key => {
            this.config[key as keyof DebugConfig] = false;
        });
        this.saveConfig();
        console.log('❌ All debug logs disabled');
    }

    /**
     * Get current config
     */
    getConfig(): DebugConfig {
        return { ...this.config };
    }

    /**
     * Print help to console
     */
    help(): void {
        console.log(`
🛠️ GameForge Debug Manager

Available Categories:
  - eventBus         : EventBus Logger (🔗)
  - nodes            : Node Execution Monitoring (🔍)
  - executionFlow    : Execution Flow Tracker (📊)
  - hmr              : Hot Module Replacement (🔥)
  - renderer         : PIXI Renderer logs
  - entityManager    : Entity Manager logs
  - devTools         : DevTools initialization
  - canvasContainer  : Canvas Container logs

Commands:
  __DEBUG__.enable('category')           // Enable single category
  __DEBUG__.disable('category')          // Disable single category
  __DEBUG__.enableMultiple('cat1', ...) // Enable multiple
  __DEBUG__.disableMultiple('cat1', ...)// Disable multiple
  __DEBUG__.enableAll()                  // Enable everything
  __DEBUG__.disableAll()                 // Disable everything
  __DEBUG__.getConfig()                  // Show current config
  __DEBUG__.help()                       // Show this help

Examples:
  __DEBUG__.enable('eventBus')
  __DEBUG__.enableMultiple('nodes', 'executionFlow')
  __DEBUG__.disableAll()
        `);
    }

    /**
     * Expose to window for easy access
     */
    private exposeToWindow(): void {
        if (typeof window !== 'undefined') {
            (window as any).__DEBUG__ = {
                enable: this.enable.bind(this),
                disable: this.disable.bind(this),
                enableMultiple: this.enableMultiple.bind(this),
                disableMultiple: this.disableMultiple.bind(this),
                enableAll: this.enableAll.bind(this),
                disableAll: this.disableAll.bind(this),
                getConfig: this.getConfig.bind(this),
                help: this.help.bind(this),
                isEnabled: this.isEnabled.bind(this),
            };
        }
    }
}

// Singleton instance
export const debugManager = new DebugManager();

/**
 * Conditional logging helper
 * Usage: debugLog('eventBus', '🔗 EventBus:', data)
 */
export function debugLog(category: keyof DebugConfig, ...args: any[]): void {
    if (debugManager.isEnabled(category)) {
        console.log(...args);
    }
}

/**
 * Conditional warning helper
 */
export function debugWarn(category: keyof DebugConfig, ...args: any[]): void {
    if (debugManager.isEnabled(category)) {
        console.warn(...args);
    }
}

/**
 * Conditional error helper
 */
export function debugError(category: keyof DebugConfig, ...args: any[]): void {
    if (debugManager.isEnabled(category)) {
        console.error(...args);
    }
}
