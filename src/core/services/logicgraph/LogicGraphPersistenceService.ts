/**
 * LogicGraphPersistenceService
 * 
 * DEBUG-PFLICHT-BLOCK
 */
declare global {
    interface Window {
        __DEBUG_LG_PERSISTENCE__?: boolean;
        __TRIGGER_LG_PERSISTENCE__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_LG_PERSISTENCE__ ?? false;
const TRIGGER = () => window.__TRIGGER_LG_PERSISTENCE__ ?? false;

/**
 * EXECUTION FLOW:
 * 
 *   [Graph Mutation (Add Node, Move, etc.)]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ pushToHistory(state)    │ → Adds to history stack
 *   └──────────┬──────────────┘        → Trims if > maxDepth
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ autoSave() [debounced]  │ → Waits 2000ms after last mutation
 *   └──────────┬──────────────┘        → Calls save()
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ save()                  │ → localStorage: logicGraph_{projectId}
 *   └──────────┬──────────────┘        → Publishes 'persistence:saved'
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ undo() / redo()         │ → Moves through history stack
 *   └─────────────────────────┘        → Restores graph state
 * 
 * Key Features:
 * - Undo/Redo history (max 50 states)
 * - Auto-save with debounce (2000ms)
 * - Per-project localStorage persistence
 * - Version migration system
 *
 * DATAFLOW DEBUG: lg-persistence
 */

import { Graph, SerializedGraph } from '../../graph/Graph';
import { EventBus } from '../../ecs/EventBus';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { userSessionService } from '../UserSessionService';

/**
 * Complete state snapshot for Logic Graph Panel
 */
export interface LogicGraphState {
    /** Serialized graph (nodes + connections) */
    graph: SerializedGraph;

    /** Groups array (from GroupService) */
    groups: Array<{
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
        name: string;
        note?: string;
        hidden?: boolean;
        parentId?: string;
        locked?: boolean;
        nodeIds?: string[];
    }>;

    /** Selected node IDs */
    selectedNodeIds: string[];

    /** Zoom/Pan state (viewBox from ZoomService) */
    zoom: {
        x: number;
        y: number;
        width: number;
        height: number;
        scale: number;
    };

    /** Metadata */
    metadata?: {
        timestamp: number;
        version: string;
    };
}

/**
 * Persisted state with version tracking
 */
interface PersistedState extends LogicGraphState {
    version: string;
}

/**
 * Service configuration options
 */
export interface PersistenceConfig {
    /** Maximum undo history depth (default: 50) */
    maxHistoryDepth?: number;

    /** Auto-save debounce delay in ms (default: 2000) */
    autoSaveDelay?: number;

    /** Enable auto-save (default: true) */
    enableAutoSave?: boolean;

    /** Schema version for migrations (default: '1.0.0') */
    schemaVersion?: string;
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: Required<PersistenceConfig> = {
    maxHistoryDepth: 50,
    autoSaveDelay: 2000,
    enableAutoSave: true,
    schemaVersion: '1.0.0',
};

/**
 * @class LogicGraphPersistenceService
 * @description Manages graph state persistence, undo/redo history, and auto-save
 * 
 * Features:
 * - Undo/Redo stack with configurable depth
 * - Auto-save with debouncing
 * - Per-project localStorage persistence
 * - Schema versioning for migrations
 * - EventBus integration for state changes
 */
export class LogicGraphPersistenceService {
    private static instance: LogicGraphPersistenceService | null = null;

    private graph: Graph | null = null;
    private eventBus: EventBus | null = null;
    private projectId: string | null = null;
    private config: Required<PersistenceConfig>;

    /** Undo history stack (oldest first) */
    private undoStack: LogicGraphState[] = [];

    /** Redo history stack (most recent first) */
    private redoStack: LogicGraphState[] = [];

    /** Current state pointer (for tracking if state changed) */
    private currentStateHash: string | null = null;

    /** Auto-save timer ID */
    private autoSaveTimer: NodeJS.Timeout | null = null;

    /**
     * Private constructor (Singleton pattern)
     */
    private constructor(config?: PersistenceConfig) {
        this.config = { ...DEFAULT_CONFIG, ...config };

        // Dataflow Debug: Trigger Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('lg-persistence', () => {
            console.log('[LGPersistenceService] 🎯 TRIGGERED - State:', {
                timestamp: new Date().toISOString(),
                projectId: this.projectId,
                hasGraph: !!this.graph,
                hasEventBus: !!this.eventBus,
                undoStackLength: this.undoStack.length,
                redoStackLength: this.redoStack.length,
                hasCurrentStateHash: !!this.currentStateHash
            });
        });
    }

    /**
     * Get singleton instance
     * @param config Optional configuration (only used on first call)
     * @returns Service instance
     */
    public static getInstance(config?: PersistenceConfig): LogicGraphPersistenceService {
        if (!LogicGraphPersistenceService.instance) {
            LogicGraphPersistenceService.instance = new LogicGraphPersistenceService(config);
        }
        return LogicGraphPersistenceService.instance;
    }

    /**
     * Reset singleton instance (for testing)
     */
    public static resetInstance(): void {
        if (LogicGraphPersistenceService.instance) {
            LogicGraphPersistenceService.instance.cleanup();
        }
        LogicGraphPersistenceService.instance = null;
    }

    /**
     * Initialize service with dependencies
     * @param graph Graph instance to persist
     * @param eventBus EventBus for publishing events
     * @param projectId Project identifier for localStorage key
     */
    public initialize(graph: Graph, eventBus: EventBus, projectId: string): void {
        this.graph = graph;
        this.eventBus = eventBus;
        this.projectId = projectId;

    }

    /**
     * Save current state to history stack
     * @param state Complete graph state snapshot
     * @param options Save options
     */
    public saveState(state: LogicGraphState, options?: { skipAutoSave?: boolean }): void {
        if (!this.graph || !this.eventBus) {
            return;
        }

        // Add timestamp + version metadata
        const stateWithMeta: LogicGraphState = {
            ...state,
            metadata: {
                timestamp: Date.now(),
                version: this.config.schemaVersion,
            },
        };

        // Calculate state hash (simple JSON string comparison)
        const stateHash = this.hashState(stateWithMeta);

        // Skip if state unchanged
        if (stateHash === this.currentStateHash) {
            return;
        }

        // Add to undo stack
        this.undoStack.push(stateWithMeta);

        // Trim history if exceeds max depth
        if (this.undoStack.length > this.config.maxHistoryDepth) {
            this.undoStack.shift(); // Remove oldest
        }

        // Clear redo stack (new action invalidates future states)
        this.redoStack = [];

        // Update current state hash
        this.currentStateHash = stateHash;


        // Trigger auto-save (debounced)
        if (this.config.enableAutoSave && !options?.skipAutoSave) {
            this.scheduleAutoSave();
        }

        // Publish event
        this.eventBus.publish('persistence:state_saved', {
            undoAvailable: this.canUndo(),
            redoAvailable: this.canRedo(),
        });
    }

    /**
     * Undo last action (restore previous state)
     * @returns Restored state or null if no undo available
     */
    public undo(): LogicGraphState | null {
        if (!this.canUndo()) {
            return null;
        }

        // Current state becomes top of redo stack
        const currentState = this.undoStack.pop()!;
        this.redoStack.push(currentState);

        // Get previous state (now top of undo stack)
        const previousState = this.undoStack[this.undoStack.length - 1];

        if (!previousState) {
            return null;
        }

        // Update current state hash
        this.currentStateHash = this.hashState(previousState);


        // Publish event
        if (this.eventBus) {
            this.eventBus.publish('persistence:undo', {
                state: previousState,
                undoAvailable: this.canUndo(),
                redoAvailable: this.canRedo(),
            });
        }

        return previousState;
    }

    /**
     * Redo last undone action (restore next state)
     * @returns Restored state or null if no redo available
     */
    public redo(): LogicGraphState | null {
        if (!this.canRedo()) {
            return null;
        }

        // Pop from redo stack
        const nextState = this.redoStack.pop()!;

        // Push to undo stack
        this.undoStack.push(nextState);

        // Update current state hash
        this.currentStateHash = this.hashState(nextState);


        // Publish event
        if (this.eventBus) {
            this.eventBus.publish('persistence:redo', {
                state: nextState,
                undoAvailable: this.canUndo(),
                redoAvailable: this.canRedo(),
            });
        }

        return nextState;
    }

    /**
     * Check if undo is available
     * @returns True if undo stack has at least 2 states (current + previous)
     */
    public canUndo(): boolean {
        return this.undoStack.length > 1; // Need current + previous
    }

    /**
     * Check if redo is available
     * @returns True if redo stack has states
     */
    public canRedo(): boolean {
        return this.redoStack.length > 0;
    }

    /**
     * Get undo/redo stack sizes (for debugging/UI)
     * @returns Stack sizes
     */
    public getHistoryInfo(): { undoCount: number; redoCount: number; maxDepth: number } {
        return {
            undoCount: this.undoStack.length,
            redoCount: this.redoStack.length,
            maxDepth: this.config.maxHistoryDepth,
        };
    }

    /**
     * Persist current state to localStorage
     * @param state State to persist (defaults to top of undo stack)
     */
    public persistToStorage(state?: LogicGraphState): void {
        if (!this.projectId) {
            return;
        }

        const stateToPersist = state || this.undoStack[this.undoStack.length - 1];

        if (!stateToPersist) {
            return;
        }

        try {
            const key = this.getStorageKey();
            const persisted: PersistedState = {
                ...stateToPersist,
                version: this.config.schemaVersion,
            };

            localStorage.setItem(key, JSON.stringify(persisted));

            // Publish event
            if (this.eventBus) {
                this.eventBus.publish('persistence:saved', { projectId: this.projectId });
            }
        } catch (error) {
        }
    }

    /**
     * Load state from localStorage
     * @returns Loaded state or null if not found
     */
    public loadFromStorage(): LogicGraphState | null {
        if (!this.projectId) {
            return null;
        }

        try {
            const key = this.getStorageKey();
            const raw = localStorage.getItem(key);

            if (!raw) {
                return null;
            }

            const persisted: PersistedState = JSON.parse(raw);

            // Migrate if necessary
            const migrated = this.migrateState(persisted);


            // Publish event
            if (this.eventBus) {
                this.eventBus.publish('persistence:loaded', {
                    projectId: this.projectId,
                    state: migrated,
                });
            }

            return migrated;
        } catch (error) {
            return null;
        }
    }

    /**
     * Clear localStorage for current project
     */
    public clearStorage(): void {
        if (!this.projectId) {
            return;
        }

        try {
            const key = this.getStorageKey();
            localStorage.removeItem(key);

            // Publish event
            if (this.eventBus) {
                this.eventBus.publish('persistence:cleared', { projectId: this.projectId });
            }
        } catch (error) {
        }
    }

    /**
     * Clear all history (undo + redo stacks)
     */
    public clearHistory(): void {
        this.undoStack = [];
        this.redoStack = [];
        this.currentStateHash = null;
    }

    /**
     * Schedule auto-save (debounced)
     */
    private scheduleAutoSave(): void {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }

        this.autoSaveTimer = setTimeout(() => {
            this.persistToStorage();
            this.autoSaveTimer = null;
        }, this.config.autoSaveDelay);
    }

    /**
     * Get localStorage key for current project
     * @returns Storage key
     */
    private getStorageKey(): string {
        return userSessionService.getStorageKey(`gfs-logic-graph-state:${this.projectId}`);
    }

    /**
     * Generate simple hash for state (for change detection)
     * @param state State to hash
     * @returns Hash string
     */
    private hashState(state: LogicGraphState): string {
        // Simple JSON stringification (not cryptographic)
        // Excludes metadata.timestamp to avoid false positives
        const { metadata, ...stateWithoutMeta } = state;
        return JSON.stringify(stateWithoutMeta);
    }

    /**
     * Migrate old state to current schema version
     * @param state Persisted state (possibly old version)
     * @returns Migrated state
     */
    private migrateState(state: PersistedState): LogicGraphState {
        // Current version - no migration needed
        if (state.version === this.config.schemaVersion) {
            return state;
        }


        // Future migrations go here (e.g., add missing fields, rename properties)
        // Example:
        // if (state.version === '0.9.0') {
        //     state.zoom = state.zoom || { x: 0, y: 0, width: 800, height: 600, scale: 1 };
        //     state.version = '1.0.0';
        // }

        return state;
    }

    /**
     * Cleanup resources (timers, event listeners)
     */
    public cleanup(): void {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }

        this.graph = null;
        this.eventBus = null;
        this.projectId = null;

    }
}
