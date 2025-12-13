/**
 * StatPersistenceService.ts
 * Database persistence layer for the Stat System (Phase 1.3 Extraction)
 * 
 * EXECUTION FLOW:
 * 
 *   [Service Init]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ constructor(modId)      │ → DEBUG: "[StatPersistence] Initialized..."
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ loadSchema(templateId)  │ → DEBUG: "[StatPersistence] Loaded X schemas"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ createEntityStats()     │ → DEBUG: "[StatPersistence] Created stats for entity"
 *   └──────────┬──────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────┐
 *   │ writeStat() / readStat()│ → DEBUG: "[StatPersistence] DB Read/Write"
 *   └─────────────────────────┘
 * 
 * Purpose:
 * - Extracted from StatManager.ts to decouple persistence logic
 * - Handles all Appwrite database operations for stats
 * - Provides clean interface for StatManager to use
 * 
 * Collections Used:
 * - STAT_SCHEMAS: Stat definitions per mod/template
 * - ENTITY_STATS: Actual stat values per entity
 */

import { Client, Databases, Query } from 'appwrite';
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, USE_REMOTE_DB } from '../../config/appwrite';
import { DataflowServiceRegistry } from '../../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import type { StatDefinition } from '../types/Stat.types';

// ==========================================
// DEBUG & TRIGGER FLAGS
// ==========================================
declare global {
  interface Window {
    __DEBUG_STAT_PERSISTENCE__?: boolean;
    __TRIGGER_STAT_PERSISTENCE__?: boolean;
  }
}
const DEBUG = () => window.__DEBUG_STAT_PERSISTENCE__ ?? false;
const TRIGGER = () => window.__TRIGGER_STAT_PERSISTENCE__ ?? false;

// ==========================================
// MODULE-LEVEL DEBUG REGISTRATION
// Diese Callbacks werden beim Import registriert!
// ==========================================
let _debugInstance: StatPersistenceService | null = null;

DataflowServiceRegistry.registerTriggerCallback('ecs-stat-persistence', () => {
    console.log('[StatPersistence] 🎯 TRIGGERED - Module State:', {
        timestamp: new Date().toISOString(),
        moduleLoaded: true,
        debugInstanceExists: _debugInstance !== null,
        instanceReady: _debugInstance?.isReady() ?? false,
        modId: _debugInstance?.getModId() ?? 'N/A',
        useRemoteDB: USE_REMOTE_DB
    });
});

DataflowServiceRegistry.registerExampleCallback('ecs-stat-persistence', async () => {
    console.log('[StatPersistence] 🧪 EXAMPLE FLOW - DB Health Check');
    
    if (!_debugInstance) {
        // Create temporary debug instance
        _debugInstance = new StatPersistenceService('__DEBUG_MOD__');
        console.log('[StatPersistence] 🧪 Created debug instance');
    }
    
    if (!_debugInstance.isReady()) {
        console.log('[StatPersistence] 🧪 DB not available - mock mode active');
        console.log('[StatPersistence] 🧪 Result:', { success: false, reason: 'DB not initialized', mockMode: true });
        console.log('[StatPersistence] ✅ EXAMPLE FLOW COMPLETE');
        return;
    }
    
    console.log('[StatPersistence] 🧪 DB connected and ready');
    console.log('[StatPersistence] ✅ EXAMPLE FLOW COMPLETE - DB Connected');
});

/**
 * StatPersistenceService - Database persistence layer for stats
 * 
 * Handles all Appwrite operations for:
 * - Loading stat schemas from STAT_SCHEMAS collection
 * - Creating/reading/writing entity stats in ENTITY_STATS collection
 * 
 * @example
 * ```typescript
 * const persistence = new StatPersistenceService('rpg-mod');
 * 
 * // Load stat definitions from template
 * const schemas = await persistence.loadSchema('character-template');
 * 
 * // Create default stats for entity
 * await persistence.createEntityStats('entity-123', schemas);
 * 
 * // Read/Write individual stats
 * await persistence.writeStat('entity-123', 'health', 150);
 * const health = await persistence.readStat('entity-123', 'health');
 * ```
 */
export class StatPersistenceService {
    private appwriteClient: Client | null = null;
    private appwriteDb: Databases | null = null;
    private readonly databaseId = 'gameforge-db';
    private readonly modId: string;
    private ready: boolean = false;

    constructor(modId: string) {
        this.modId = modId;

        // Initialize Appwrite client if remote DB enabled
        if (USE_REMOTE_DB) {
            try {
                this.appwriteClient = new Client()
                    .setEndpoint(APPWRITE_ENDPOINT)
                    .setProject(APPWRITE_PROJECT_ID);
                this.appwriteDb = new Databases(this.appwriteClient);
                this.ready = true;
            } catch (error) {
                console.error('[StatPersistence] Failed to initialize Appwrite client:', error);
                this.ready = false;
            }
        } else {
            if (DEBUG()) console.log('[StatPersistence] Remote DB disabled, running in local-only mode');
            this.ready = false;
        }

        if (DEBUG()) console.log(`[StatPersistence] Initialized for mod: ${modId}, ready: ${this.ready}`);
        
        // Store reference for debug triggers
        _debugInstance = this;
    }

    /**
     * Check if the service is ready to perform database operations
     * 
     * @returns true if Appwrite client is initialized and USE_REMOTE_DB is enabled
     */
    public isReady(): boolean {
        return this.ready && this.appwriteDb !== null;
    }

    /**
     * Get the mod ID this service is configured for
     */
    public getModId(): string {
        return this.modId;
    }

    /**
     * Load stat schema definitions from STAT_SCHEMAS collection
     * 
     * Queries all stat definitions for a specific mod + template combination.
     * 
     * @param templateId - Template identifier (e.g., 'character-template')
     * @returns Promise resolving to array of StatDefinition objects
     * @throws Error if database access fails
     * 
     * @example
     * ```typescript
     * const schemas = await persistence.loadSchema('character-template');
     * // schemas: [{ key: 'health', displayName: 'HP', ... }, ...]
     * ```
     */
    public async loadSchema(templateId: string): Promise<StatDefinition[]> {
        if (!this.ready || !this.appwriteDb) {
            console.warn('[StatPersistence] Remote DB disabled. Returning empty schema.');
            return [];
        }

        try {
            const response = await this.appwriteDb.listDocuments(
                this.databaseId,
                'STAT_SCHEMAS',
                [
                    Query.equal('modId', this.modId),
                    Query.equal('templateId', templateId)
                ]
            );

            const definitions: StatDefinition[] = [];
            for (const doc of response.documents) {
                const definition: StatDefinition = {
                    key: doc.statKey,
                    displayName: doc.label ?? doc.statKey,
                    description: doc.description ?? '',
                    defaultValue: doc.defaultValue ?? 0,
                    min: doc.min,
                    max: doc.max,
                    category: doc.category ?? 'custom',
                    isDerived: doc.isDerived ?? false,
                    derivedFormula: doc.derivedFormula,
                    icon: doc.icon
                };
                definitions.push(definition);
            }

            if (DEBUG()) console.log(`[StatPersistence] Loaded ${definitions.length} schemas from template: ${templateId}`);
            return definitions;

        } catch (error) {
            console.error('[StatPersistence] Failed to load schema:', error);
            throw new Error(`Failed to load stat schema for template ${templateId}: ${error}`);
        }
    }

    /**
     * Create entity stats in ENTITY_STATS collection from template definitions
     * 
     * Creates database entries for all provided stat definitions with their default values.
     * 
     * @param entityId - Entity identifier
     * @param definitions - Array of stat definitions with default values
     * @returns Promise resolving to number of created stats
     * 
     * @example
     * ```typescript
     * const schemas = await persistence.loadSchema('character-template');
     * const count = await persistence.createEntityStats('entity-123', schemas);
     * // count: 5 (created 5 stat entries)
     * ```
     */
    public async createEntityStats(entityId: string, definitions: StatDefinition[]): Promise<number> {
        if (!this.ready || !this.appwriteDb) {
            console.warn('[StatPersistence] Remote DB disabled. Skipping entity stat creation.');
            return 0;
        }

        let createdCount = 0;
        for (const definition of definitions) {
            try {
                await this.writeStat(entityId, definition.key, definition.defaultValue);
                createdCount++;
            } catch (error) {
                console.error(`[StatPersistence] Failed to create stat ${definition.key} for entity ${entityId}:`, error);
            }
        }

        if (DEBUG()) console.log(`[StatPersistence] Created ${createdCount} entity stats for ${entityId}`);
        return createdCount;
    }

    /**
     * Write stat value to ENTITY_STATS collection
     * 
     * Creates new entry or updates existing entry for the entity/stat combination.
     * 
     * @param entityId - Entity identifier
     * @param statKey - Stat key
     * @param value - Stat value to persist
     * @returns Promise resolving when write completes
     * 
     * @example
     * ```typescript
     * await persistence.writeStat('entity-123', 'health', 150);
     * ```
     */
    public async writeStat(entityId: string, statKey: string, value: number): Promise<void> {
        if (!this.ready || !this.appwriteDb) {
            if (DEBUG()) console.log(`[StatPersistence] DB not ready, skipping write: ${entityId}.${statKey} = ${value}`);
            return;
        }

        try {
            // Check if stat exists
            const existing = await this.appwriteDb.listDocuments(
                this.databaseId,
                'ENTITY_STATS',
                [
                    Query.equal('entityId', entityId),
                    Query.equal('statKey', statKey)
                ]
            );

            if (existing.documents.length > 0) {
                // Update existing
                await this.appwriteDb.updateDocument(
                    this.databaseId,
                    'ENTITY_STATS',
                    existing.documents[0].$id,
                    {
                        value,
                        lastUpdated: new Date().toISOString()
                    }
                );
                if (DEBUG()) console.log(`[StatPersistence] Updated: ${entityId}.${statKey} = ${value}`);
            } else {
                // Create new
                await this.appwriteDb.createDocument(
                    this.databaseId,
                    'ENTITY_STATS',
                    'unique()',
                    {
                        entityId,
                        modId: this.modId,
                        statKey,
                        value,
                        lastUpdated: new Date().toISOString()
                    }
                );
                if (DEBUG()) console.log(`[StatPersistence] Created: ${entityId}.${statKey} = ${value}`);
            }

        } catch (error) {
            console.error(`[StatPersistence] DB Write failed for ${entityId}.${statKey}:`, error);
            throw error;
        }
    }

    /**
     * Read stat value from ENTITY_STATS collection
     * 
     * @param entityId - Entity identifier
     * @param statKey - Stat key
     * @returns Promise resolving to stat value or null if not found
     * 
     * @example
     * ```typescript
     * const health = await persistence.readStat('entity-123', 'health');
     * // health: 150 or null
     * ```
     */
    public async readStat(entityId: string, statKey: string): Promise<number | null> {
        if (!this.ready || !this.appwriteDb) {
            if (DEBUG()) console.log(`[StatPersistence] DB not ready, returning null for ${entityId}.${statKey}`);
            return null;
        }

        try {
            const response = await this.appwriteDb.listDocuments(
                this.databaseId,
                'ENTITY_STATS',
                [
                    Query.equal('entityId', entityId),
                    Query.equal('statKey', statKey)
                ]
            );

            if (response.documents.length > 0) {
                const value = response.documents[0].value;
                if (DEBUG()) console.log(`[StatPersistence] Read: ${entityId}.${statKey} = ${value}`);
                return value;
            }

            if (DEBUG()) console.log(`[StatPersistence] Not found: ${entityId}.${statKey}`);
            return null;

        } catch (error) {
            console.error(`[StatPersistence] DB Read failed for ${entityId}.${statKey}:`, error);
            return null;
        }
    }

    /**
     * Read all stats for an entity from ENTITY_STATS collection
     * 
     * @param entityId - Entity identifier
     * @returns Promise resolving to Map of statKey → value
     * 
     * @example
     * ```typescript
     * const stats = await persistence.readAllStats('entity-123');
     * // stats: Map { 'health' => 150, 'mana' => 50, ... }
     * ```
     */
    public async readAllStats(entityId: string): Promise<Map<string, number>> {
        const result = new Map<string, number>();

        if (!this.ready || !this.appwriteDb) {
            if (DEBUG()) console.log(`[StatPersistence] DB not ready, returning empty map for ${entityId}`);
            return result;
        }

        try {
            const response = await this.appwriteDb.listDocuments(
                this.databaseId,
                'ENTITY_STATS',
                [Query.equal('entityId', entityId)]
            );

            for (const doc of response.documents) {
                result.set(doc.statKey, doc.value);
            }

            if (DEBUG()) console.log(`[StatPersistence] Read all stats for ${entityId}:`, Object.fromEntries(result));
            return result;

        } catch (error) {
            console.error(`[StatPersistence] DB Read all failed for ${entityId}:`, error);
            return result;
        }
    }

    /**
     * Delete all stats for an entity from ENTITY_STATS collection
     * 
     * @param entityId - Entity identifier
     * @returns Promise resolving to number of deleted stats
     * 
     * @example
     * ```typescript
     * const count = await persistence.deleteEntityStats('entity-123');
     * // count: 5 (deleted 5 stat entries)
     * ```
     */
    public async deleteEntityStats(entityId: string): Promise<number> {
        if (!this.ready || !this.appwriteDb) {
            if (DEBUG()) console.log(`[StatPersistence] DB not ready, skipping delete for ${entityId}`);
            return 0;
        }

        try {
            const response = await this.appwriteDb.listDocuments(
                this.databaseId,
                'ENTITY_STATS',
                [Query.equal('entityId', entityId)]
            );

            let deletedCount = 0;
            for (const doc of response.documents) {
                await this.appwriteDb.deleteDocument(
                    this.databaseId,
                    'ENTITY_STATS',
                    doc.$id
                );
                deletedCount++;
            }

            if (DEBUG()) console.log(`[StatPersistence] Deleted ${deletedCount} stats for ${entityId}`);
            return deletedCount;

        } catch (error) {
            console.error(`[StatPersistence] DB Delete failed for ${entityId}:`, error);
            return 0;
        }
    }

    /**
     * Save a stat definition to STAT_SCHEMAS collection
     * 
     * Phase 1.3: Added for StatManager delegation pattern
     * 
     * @param templateId - Template identifier
     * @param definition - Stat definition to save
     * @returns Promise resolving when save completes
     * 
     * @example
     * ```typescript
     * await persistence.saveSchema('character-template', {
     *   key: 'health',
     *   displayName: 'Health Points',
     *   defaultValue: 100,
     *   min: 0,
     *   max: 999
     * });
     * ```
     */
    public async saveSchema(templateId: string, definition: StatDefinition): Promise<void> {
        if (!this.ready || !this.appwriteDb) {
            if (DEBUG()) console.log(`[StatPersistence] DB not ready, skipping schema save for ${definition.key}`);
            return;
        }

        try {
            await this.appwriteDb.createDocument(
                this.databaseId,
                'STAT_SCHEMAS',
                'unique()',
                {
                    modId: this.modId,
                    templateId,
                    statKey: definition.key,
                    label: definition.displayName,
                    description: definition.description ?? '',
                    min: definition.min ?? 0,
                    max: definition.max ?? 999999,
                    defaultValue: definition.defaultValue,
                    category: definition.category ?? 'general',
                    isDerived: definition.isDerived ?? false,
                    derivedFormula: definition.derivedFormula,
                    icon: definition.icon
                }
            );
            if (DEBUG()) console.log(`[StatPersistence] Saved schema: ${definition.key} (template: ${templateId})`);

        } catch (error) {
            console.error(`[StatPersistence] Schema save failed for ${definition.key}:`, error);
            throw error;
        }
    }
}
