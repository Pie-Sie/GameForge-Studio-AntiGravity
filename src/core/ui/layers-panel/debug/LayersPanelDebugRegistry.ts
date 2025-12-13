/**
 * LayersPanel Debug Registry
 * 
 * ZWECK: Zentrale Debug-Infrastruktur für LayersPanel Refactoring
 * KONFORM: ADP-v2.1 (Autonomous Debugging Protocol)
 * 
 * FEATURES:
 * - Module-basiertes Debug-Logging (STYLES, CONTEXT_MENU, BADGES, etc.)
 * - Symptom-basierte Fehlersuche für LLM
 * - State-Snapshot-Export für Bug-Reports
 * - Global verfügbar: window.LayersPanelDebug
 */

import { DataflowServiceRegistry } from '../../admin/dataflow-debugging/DataflowServiceRegistry';

type DebugModule =
  | 'STYLES'
  | 'CONTEXT_MENU'
  | 'BADGES'
  | 'SECTIONS'
  | 'EVENTS'
  | 'SELECTION'
  | 'HANDLERS'
  | 'CONTEXT'
  | 'GROUPS';

interface DebugModuleInfo {
  module: DebugModule;
  files: string[];
  symptoms: string[];
}

interface SnapshotData {
  timestamp: string;
  modules: Record<DebugModule, boolean>;
  registeredSnapshots: Record<string, unknown>;
  context?: unknown;
  recentLogs: string[];
}

class LayersPanelDebugRegistry {
  private static instance: LayersPanelDebugRegistry;
  private enabled = new Set<DebugModule>();
  private snapshotProviders = new Map<string, () => unknown>();
  private contextProvider: (() => unknown) | null = null;
  private recentLogs: string[] = [];
  private maxLogHistory = 50;

  // Module-Symptom-Mapping für LLM-Debugging
  private readonly moduleMap: Record<DebugModule, DebugModuleInfo> = {
    STYLES: {
      module: 'STYLES',
      files: ['LayersPanelStyles.ts'],
      symptoms: [
        'Layout broken',
        'Styles not applied',
        'CSS missing',
        'Visual alignment off',
      ],
    },
    CONTEXT_MENU: {
      module: 'CONTEXT_MENU',
      files: ['LayerContextMenu.tsx'],
      symptoms: [
        'Context menu not opening',
        'Menu position wrong',
        'Action not triggered',
        'Menu stuck visible',
      ],
    },
    BADGES: {
      module: 'BADGES',
      files: ['LayerStatusBadge.tsx', 'GroupStatusBadge.tsx'],
      symptoms: [
        'Badge text wrong',
        'ON/LIB not updating',
        'Member count incorrect',
        'Badge click not working',
      ],
    },
    SECTIONS: {
      module: 'SECTIONS',
      files: [
        'UnloadedGroupsSection.tsx',
        'UngroupedNodesSection.tsx',
        'SectionErrorBoundary.tsx',
      ],
      symptoms: [
        'Section not rendering',
        'Collapse not working',
        'Items not listed',
        'Section crash',
      ],
    },
    EVENTS: {
      module: 'EVENTS',
      files: ['useLayersPanelEvents.ts'],
      symptoms: [
        'Events not firing',
        'Duplicate event subscriptions',
        'Memory leak',
        'Re-render spam',
      ],
    },
    SELECTION: {
      module: 'SELECTION',
      files: ['useLayersPanelSelection.ts'],
      symptoms: [
        'Selection not working',
        'Ctrl+Click broken',
        'Range select wrong',
        'Multi-select desynced',
      ],
    },
    HANDLERS: {
      module: 'HANDLERS',
      files: ['useLayersPanelHandlers.ts', 'useLayersPanelHistory.ts'],
      symptoms: [
        'Load/Unload not working',
        'Delete fails',
        'Rename not saving',
        'Undo not available',
      ],
    },
    CONTEXT: {
      module: 'CONTEXT',
      files: ['LayersPanelContext.tsx'],
      symptoms: [
        'Context undefined',
        'State not updating',
        'Services not initialized',
        'forceUpdate not working',
      ],
    },
    GROUPS: {
      module: 'GROUPS',
      files: ['LayerGroupSection.tsx'],
      symptoms: [
        'Groups not rendering',
        'Recursive render broken',
        'Child groups missing',
        'Group drag broken',
      ],
    },
  };

  private constructor() {
    // Private constructor for singleton
    
    // Dataflow Debug Callback
    DataflowServiceRegistry.registerTriggerCallback('layers-panel-debug-registry', () => {
      console.log('[LayersPanelDebugRegistry] 🎯 TRIGGERED - State:', {
        enabledModules: Array.from(this.enabled),
        snapshotProviders: Array.from(this.snapshotProviders.keys()),
        recentLogsCount: this.recentLogs.length
      });
    });
  }

  public static getInstance(): LayersPanelDebugRegistry {
    if (!LayersPanelDebugRegistry.instance) {
      LayersPanelDebugRegistry.instance = new LayersPanelDebugRegistry();
    }
    return LayersPanelDebugRegistry.instance;
  }

  /**
   * Enable debug logging for a specific module
   */
  public enable(module: DebugModule): void {
    this.enabled.add(module);
    this.log('REGISTRY', `Module enabled: ${module}`);
  }

  /**
   * Disable debug logging for a specific module
   */
  public disable(module: DebugModule): void {
    this.enabled.delete(module);
    this.log('REGISTRY', `Module disabled: ${module}`);
  }

  /**
   * Check if debug logging is enabled for a module
   */
  public isEnabled(module: DebugModule): boolean {
    return this.enabled.has(module);
  }

  /**
   * Enable all modules
   */
  public enableAll(): void {
    Object.keys(this.moduleMap).forEach((key) => {
      this.enabled.add(key as DebugModule);
    });
    console.log('[LayersPanelDebug] All modules enabled');
  }

  /**
   * Disable all modules
   */
  public disableAll(): void {
    this.enabled.clear();
    console.log('[LayersPanelDebug] All modules disabled');
  }

  /**
   * List all enabled modules
   */
  public listEnabled(): DebugModule[] {
    return Array.from(this.enabled);
  }

  /**
   * ADP-v2.1: Symptom-basierte Suche für LLM-Debugging
   * 
   * ANWENDUNG:
   * User meldet: "Badge text wrong"
   * LLM ruft auf: searchBySymptom("Badge text wrong")
   * → Liefert: { module: 'BADGES', files: ['LayerStatusBadge.tsx', ...] }
   */
  public searchBySymptom(symptom: string): DebugModuleInfo[] {
    const normalized = symptom.toLowerCase();
    const matches: DebugModuleInfo[] = [];

    for (const info of Object.values(this.moduleMap)) {
      const hasMatch = info.symptoms.some((s) =>
        s.toLowerCase().includes(normalized)
      );
      if (hasMatch) {
        matches.push(info);
      }
    }

    if (matches.length > 0) {
      console.log(`[LayersPanelDebug] Symptom search: "${symptom}"`, matches);
    } else {
      console.log(`[LayersPanelDebug] No modules found for symptom: "${symptom}"`);
    }

    return matches;
  }

  /**
   * Register a snapshot provider for a specific subsystem
   * 
   * USAGE:
   * window.LayersPanelDebug.registerSnapshot('selection', () => ({
   *   selectedItems: getSelectedItems(),
   *   lastSelectedId,
   * }));
   */
  public registerSnapshot(name: string, provider: () => unknown): void {
    this.snapshotProviders.set(name, provider);
  }

  /**
   * Register context provider for global state access
   * 
   * USAGE in LayersPanelContext:
   * window.LayersPanelDebug.registerContext(() => ({
   *   layerItems,
   *   contextMenu,
   *   editingItemId,
   * }));
   */
  public registerContext(provider: () => unknown): void {
    this.contextProvider = provider;
  }

  /**
   * Export complete state snapshot for bug reports
   * 
   * KONFORM: ADP-v2.1 Phase 3 (Validierung)
   * OUTPUT: JSON-kompatibles Objekt für console.log
   */
  public snapshot(): SnapshotData {
    const snapshots: Record<string, unknown> = {};

    // Collect all registered snapshots
    for (const [name, provider] of this.snapshotProviders.entries()) {
      try {
        snapshots[name] = provider();
      } catch (error) {
        snapshots[name] = { error: String(error) };
      }
    }

    // Get context if available
    let context: unknown = undefined;
    if (this.contextProvider) {
      try {
        context = this.contextProvider();
      } catch (error) {
        context = { error: String(error) };
      }
    }

    const snapshot: SnapshotData = {
      timestamp: new Date().toISOString(),
      modules: Object.fromEntries(
        Object.keys(this.moduleMap).map((key) => [
          key,
          this.enabled.has(key as DebugModule),
        ])
      ) as Record<DebugModule, boolean>,
      registeredSnapshots: snapshots,
      context,
      recentLogs: this.recentLogs.slice(-20), // Last 20 logs
    };

    console.log('[LayersPanelDebug] State Snapshot:', snapshot);
    return snapshot;
  }

  /**
   * Log error for a specific module (persisted for debugging)
   */
  public logError(module: DebugModule, error: Error): void {
    const logEntry = `[${new Date().toISOString()}] [${module}] ERROR: ${error.message}`;
    this.recentLogs.push(logEntry);

    // Keep only last N logs
    if (this.recentLogs.length > this.maxLogHistory) {
      this.recentLogs.shift();
    }

    console.error(logEntry, error.stack);
  }

  /**
   * Internal logging with history
   */
  private log(source: string, message: string): void {
    const logEntry = `[${new Date().toISOString()}] [${source}] ${message}`;
    this.recentLogs.push(logEntry);

    if (this.recentLogs.length > this.maxLogHistory) {
      this.recentLogs.shift();
    }
  }

  /**
   * Get module info for documentation/help
   */
  public getModuleInfo(module: DebugModule): DebugModuleInfo | undefined {
    return this.moduleMap[module];
  }

  /**
   * List all available modules with info
   */
  public listModules(): DebugModuleInfo[] {
    return Object.values(this.moduleMap);
  }
}

// Singleton instance
const debugRegistry = LayersPanelDebugRegistry.getInstance();

// Global exposure for console access (ADP-v2.1 konform)
declare global {
  interface Window {
    LayersPanelDebug: LayersPanelDebugRegistry;
  }
}

if (typeof window !== 'undefined') {
  window.LayersPanelDebug = debugRegistry;
  // Debug init logs deaktiviert - Feature stabil
}

export default debugRegistry;
export { LayersPanelDebugRegistry };
export type { DebugModule, DebugModuleInfo, SnapshotData };
