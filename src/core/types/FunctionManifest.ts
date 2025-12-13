/**
 * @file FunctionManifest.ts
 * @module core/types
 * 
 * @purpose Type definitions for the Function-Widget-Binding System
 * 
 * @llm-instruction
 * Bei Bugs im Function Save/Load System:
 * 1. Prüfe ob FunctionManifest vollständig serialisiert wird
 * 2. Prüfe ID-Mapping bei Import (alte IDs → neue IDs)
 * 3. Prüfe Widget-Node-Bindings nach Import
 * 
 * @debug-command window.FunctionDebug.inspectManifest(functionKey)
 * 
 * @related-files
 * - src/core/ui/logic-graph/dialogs/SaveDialog.tsx
 * - src/core/ui/logic-graph/components/LogicGraphDialogs.tsx
 * - src/core/services/NodeIntegrationService.ts (geplant)
 * 
 * @change-history
 * - 2025-11-28: Initial creation for Function-Widget-Binding System
 */

// ============================================================================
// CORE TYPES
// ============================================================================

/**
 * Serialized Node data for storage in FunctionManifest
 */
export interface SerializedNode {
    /** Original node ID (will be remapped on import) */
    id: string;
    /** Node type (constructor name, e.g. "CounterNode") */
    type: string;
    /** X position relative to group */
    x: number;
    /** Y position relative to group */
    y: number;
    /** Input port configurations */
    inputs: SerializedPort[];
    /** Output port configurations */
    outputs: SerializedPort[];
    /** Node-specific configuration */
    config?: Record<string, unknown>;
    /** Operation type (for MathNodes, etc.) */
    operation?: string;
    /** Initial value (for CounterNodes, etc.) */
    initialValue?: number | string | boolean;
    /** Display label */
    label?: string;
}

/**
 * Serialized Port data
 */
export interface SerializedPort {
    id: string;
    name: string;
    type: string;
    value?: unknown;
}

/**
 * Serialized Connection between nodes
 */
export interface SerializedConnection {
    fromNodeId: string;
    fromPortId: string;
    toNodeId: string;
    toPortId: string;
}

/**
 * Serialized Group data
 */
export interface SerializedGroup {
    id: string;
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    nodeIds: string[];
    note?: string;
    parentId?: string;
}

// ============================================================================
// FUNCTION INTERFACE (Auto-detected Inputs/Outputs)
// ============================================================================

/**
 * A port exposed as part of the function's public interface
 * These are ports without internal connections (entry/exit points)
 */
export interface FunctionPort {
    /** Node ID within the function */
    nodeId: string;
    /** Port ID on the node */
    portId: string;
    /** Human-readable port name */
    portName: string;
    /** Port data type (number, string, boolean, any, etc.) */
    portType: string;
    /** Optional description for documentation */
    description?: string;
    /** Default value if any */
    defaultValue?: unknown;
}

/**
 * Function's public interface definition
 * Describes what goes in and what comes out
 */
export interface FunctionInterface {
    /** Input ports (unconnected inputs within the function) */
    inputs: FunctionPort[];
    /** Output ports (outputs not connected to other internal nodes) */
    outputs: FunctionPort[];
}

// ============================================================================
// WIDGET BINDING SYSTEM
// ============================================================================

/**
 * Describes how a widget is bound to nodes within a function
 */
export interface WidgetNodeBinding {
    /** Node ID within the function (will be remapped on import) */
    nodeId: string;
    /** Port ID on the node */
    portId: string;
    /** Which widget property receives/sends this value */
    widgetProperty: string;
    /** Direction of data flow */
    direction: 'input' | 'output' | 'bidirectional';
}

/**
 * Complete widget binding definition for a function
 */
export interface FunctionWidgetBinding {
    /** Widget type (e.g. "StatDisplayWidget", "ProgressBarWidget") */
    widgetType: string;
    /** Base widget configuration (without absolute IDs) */
    widgetConfig: Record<string, unknown>;
    /** All node bindings for this widget */
    nodeBindings: WidgetNodeBinding[];
    /** Relative position within the layout */
    position?: {
        x: number;
        y: number;
        width?: number;
        height?: number;
    };
    /** Widget instance name (for identification) */
    instanceName?: string;
}

// ============================================================================
// FUNCTION MANIFEST (Complete Package)
// ============================================================================

/**
 * Function metadata
 */
export interface FunctionMetadata {
    /** Function display name */
    name: string;
    /** Description of what the function does */
    description: string;
    /** Asset this function belongs to */
    asset: string;
    /** Version string (semver) */
    version: string;
    /** Always true for functions */
    isFunction: true;
    /** Creation timestamp */
    createdAt: string;
    /** Last modified timestamp */
    updatedAt: string;
    /** Creator user ID */
    createdBy?: string;
    /** Tags for categorization */
    tags?: string[];
    /** Icon for UI display */
    icon?: string;
}

/**
 * Complete Function Manifest
 * Contains everything needed to recreate a function with its UI
 * 
 * @example
 * ```typescript
 * const manifest: FunctionManifest = {
 *   id: 'func-hp-regen-123',
 *   metadata: {
 *     name: 'HP Regeneration',
 *     description: 'Regenerates HP over time based on stat',
 *     asset: 'Default',
 *     version: '1.0.0',
 *     isFunction: true,
 *     createdAt: '2025-11-28T10:00:00Z',
 *     updatedAt: '2025-11-28T10:00:00Z'
 *   },
 *   group: { ... },
 *   nodes: [ ... ],
 *   connections: [ ... ],
 *   interface: {
 *     inputs: [{ nodeId: 'n1', portId: 'stat', portName: 'Base Stat', portType: 'number' }],
 *     outputs: [{ nodeId: 'n3', portId: 'result', portName: 'Regen Amount', portType: 'number' }]
 *   },
 *   widgets: [
 *     {
 *       widgetType: 'StatDisplayWidget',
 *       widgetConfig: { fontSize: 24, color: '#00ff00' },
 *       nodeBindings: [{ nodeId: 'n3', portId: 'result', widgetProperty: 'value', direction: 'output' }],
 *       position: { x: 100, y: 50 }
 *     }
 *   ]
 * };
 * ```
 */
export interface FunctionManifest {
    /** Unique function ID */
    id: string;
    
    /** Function metadata */
    metadata: FunctionMetadata;
    
    /** Group definition (visual container) */
    group: SerializedGroup;
    
    /** All nodes within the function */
    nodes: SerializedNode[];
    
    /** Connections between nodes */
    connections: SerializedConnection[];
    
    /** Public interface (auto-detected inputs/outputs) */
    interface: FunctionInterface;
    
    /** Widget bindings (optional visual components) */
    widgets?: FunctionWidgetBinding[];
}

// ============================================================================
// IMPORT/EXPORT HELPERS
// ============================================================================

/**
 * Mapping of old IDs to new IDs after import
 */
export interface IdMapping {
    nodes: Map<string, string>;
    groups: Map<string, string>;
    ports?: Map<string, string>;
}

/**
 * Result of importing a function
 */
export interface FunctionImportResult {
    /** Whether import was successful */
    success: boolean;
    /** New function instance ID */
    functionId?: string;
    /** ID mapping for reference */
    idMapping?: IdMapping;
    /** Imported widget count */
    widgetCount?: number;
    /** Error message if failed */
    error?: string;
}

/**
 * Options for function import
 */
export interface FunctionImportOptions {
    /** Target position for the imported group */
    position?: { x: number; y: number };
    /** Whether to import widgets */
    importWidgets?: boolean;
    /** Target window ID for widgets */
    targetWindowId?: string;
    /** Prefix for renamed items (to avoid conflicts) */
    namePrefix?: string;
}

// ============================================================================
// STORAGE KEYS & UTILITIES
// ============================================================================

/**
 * Generate storage key for a function
 */
export function getFunctionStorageKey(projectId: string, functionName: string): string {
    const slug = functionName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    return `gfs-function:${projectId}:${slug}`;
}

/**
 * Parse storage key to extract project and function name
 */
export function parseFunctionStorageKey(key: string): { projectId: string; functionSlug: string } | null {
    const match = key.match(/^gfs-function:([^:]+):(.+)$/);
    if (!match) return null;
    return { projectId: match[1], functionSlug: match[2] };
}

/**
 * List all function keys for a project
 */
export function listFunctionKeys(projectId: string): string[] {
    const prefix = `gfs-function:${projectId}:`;
    const keys: string[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
            keys.push(key);
        }
    }
    
    return keys;
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Check if value is a valid FunctionManifest
 */
export function isFunctionManifest(value: unknown): value is FunctionManifest {
    if (!value || typeof value !== 'object') return false;
    const obj = value as Record<string, unknown>;
    
    return (
        typeof obj.id === 'string' &&
        typeof obj.metadata === 'object' &&
        obj.metadata !== null &&
        (obj.metadata as FunctionMetadata).isFunction === true &&
        typeof obj.group === 'object' &&
        Array.isArray(obj.nodes) &&
        Array.isArray(obj.connections) &&
        typeof obj.interface === 'object'
    );
}

/**
 * Check if a widget binding is valid
 */
export function isValidWidgetBinding(binding: unknown): binding is FunctionWidgetBinding {
    if (!binding || typeof binding !== 'object') return false;
    const obj = binding as Record<string, unknown>;
    
    return (
        typeof obj.widgetType === 'string' &&
        typeof obj.widgetConfig === 'object' &&
        Array.isArray(obj.nodeBindings)
    );
}

// ============================================================================
// DEBUG UTILITIES (für LLM-Debugging)
// ============================================================================

/**
 * Debug helper - exposed on window for console access
 */
export const FunctionDebug = {
    /**
     * Inspect a function manifest from storage
     */
    inspectManifest(functionKey: string): FunctionManifest | null {
        const data = localStorage.getItem(functionKey);
        if (!data) {
            console.error(`[FunctionDebug] Key not found: ${functionKey}`);
            return null;
        }
        
        try {
            const manifest = JSON.parse(data);
            console.log('[FunctionDebug] Manifest:', manifest);
            console.log('[FunctionDebug] Nodes:', manifest.nodes?.length || 0);
            console.log('[FunctionDebug] Connections:', manifest.connections?.length || 0);
            console.log('[FunctionDebug] Widgets:', manifest.widgets?.length || 0);
            console.log('[FunctionDebug] Interface Inputs:', manifest.interface?.inputs?.length || 0);
            console.log('[FunctionDebug] Interface Outputs:', manifest.interface?.outputs?.length || 0);
            return manifest;
        } catch (e) {
            console.error('[FunctionDebug] Parse error:', e);
            return null;
        }
    },
    
    /**
     * List all functions for current project
     */
    listFunctions(projectId: string = 'default-project'): void {
        const keys = listFunctionKeys(projectId);
        console.log(`[FunctionDebug] Found ${keys.length} functions:`);
        keys.forEach(key => {
            const data = localStorage.getItem(key);
            if (data) {
                const manifest = JSON.parse(data);
                console.log(`  - ${manifest.metadata?.name || key} (${manifest.nodes?.length || 0} nodes, ${manifest.widgets?.length || 0} widgets)`);
            }
        });
    },
    
    /**
     * Validate a function manifest
     */
    validate(functionKey: string): { valid: boolean; errors: string[] } {
        const errors: string[] = [];
        const data = localStorage.getItem(functionKey);
        
        if (!data) {
            return { valid: false, errors: ['Key not found'] };
        }
        
        try {
            const manifest = JSON.parse(data);
            
            if (!manifest.id) errors.push('Missing id');
            if (!manifest.metadata?.name) errors.push('Missing metadata.name');
            if (!manifest.metadata?.isFunction) errors.push('metadata.isFunction is not true');
            if (!manifest.group) errors.push('Missing group');
            if (!Array.isArray(manifest.nodes)) errors.push('nodes is not an array');
            if (!Array.isArray(manifest.connections)) errors.push('connections is not an array');
            if (!manifest.interface) errors.push('Missing interface');
            
            // Check node references in connections
            const nodeIds = new Set(manifest.nodes?.map((n: SerializedNode) => n.id) || []);
            manifest.connections?.forEach((c: SerializedConnection, i: number) => {
                if (!nodeIds.has(c.fromNodeId)) errors.push(`Connection ${i}: fromNodeId "${c.fromNodeId}" not found in nodes`);
                if (!nodeIds.has(c.toNodeId)) errors.push(`Connection ${i}: toNodeId "${c.toNodeId}" not found in nodes`);
            });
            
            // Check widget bindings
            manifest.widgets?.forEach((w: FunctionWidgetBinding, i: number) => {
                w.nodeBindings?.forEach((b, j) => {
                    if (!nodeIds.has(b.nodeId)) {
                        errors.push(`Widget ${i} binding ${j}: nodeId "${b.nodeId}" not found in nodes`);
                    }
                });
            });
            
            console.log(`[FunctionDebug] Validation: ${errors.length === 0 ? '✅ VALID' : '❌ INVALID'}`);
            errors.forEach(e => console.error(`  - ${e}`));
            
            return { valid: errors.length === 0, errors };
        } catch (e) {
            return { valid: false, errors: [`Parse error: ${e}`] };
        }
    }
};

// Expose to window for debugging
if (typeof window !== 'undefined') {
    (window as any).FunctionDebug = FunctionDebug;
}
