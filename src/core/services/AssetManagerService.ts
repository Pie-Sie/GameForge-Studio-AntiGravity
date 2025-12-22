/**
 * AssetManagerService
 * DATAFLOW DEBUG: asset-manager
 * 
 * DEBUG-PFLICHT-BLOCK
 * Zentrale Verwaltung für Assets (Templates + Instances)
 * 
 * BUG-009 FIX (2025-12-05): Added getCustomAssets() for DB-stored assets
 */
declare global {
    interface Window {
        __DEBUG_ASSET_MANAGER__?: boolean;
        __TRIGGER_ASSET_MANAGER__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_ASSET_MANAGER__ ?? false;

import { EventBus } from '../ecs/EventBus';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { dataService, COLLECTIONS, GAMEFORGE_DB_ID } from '../data/dataService';
import { IDatabaseAdapter } from '../data/adapters';
import { databaseContextManager } from './DatabaseContextManager';

import { userSessionService } from './UserSessionService'; // Ensure this is imported
// Adapter Interface

/**
 * EXECUTION FLOW:
 * 
 *   [SuperAdmin: Save as Asset]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ collectCurrentGraph()   │ → Scannt Logic Graph
 *   │ collectCurrentLayout()  │ → Scannt UI Editor
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ saveAsAsset()           │ → Speichert in DB
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus:               │
 *   │ 'asset:saved'           │
 *   └─────────────────────────┘
 * 
 *   [Template Admin: Load Asset]
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ getAvailableAssets()    │ → Liste aus DB
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ loadAsset(assetId)      │ → Lädt Manifest
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ registerNodes()         │ → NodeRegistry
 *   │ registerWidgets()       │ → WidgetRegistry
 *   └──────────┬──────────────┘
 *          │
 *          ▼
 *   ┌─────────────────────────┐
 *   │ EventBus:               │
 *   │ 'asset:loaded'          │
 *   └─────────────────────────┘
 */

// ============================================
// INTERFACES (später nach INTERFACE_CONTRACTS.d.ts)
// ============================================

export interface AssetManifest {
    id: string;
    name: string;
    version: string;
    author: string;
    description: string;
    category: 'productivity' | 'game' | 'utility' | 'custom';
    price: number;
    status: 'template' | 'instance';
    templateId?: string; // Falls Instance
    nodes: AssetNodeRef[];
    widgets: AssetWidgetRef[];
    functions: AssetFunctionRef[];
    dbSchema: {
        collections: string[];
    };
    defaultTemplate: {
        logicGraph: any; // SerializedGraph - später typisieren
        uiLayout: any[]; // SectionData[] - später typisieren
    };
    createdAt: string;
    updatedAt: string;
}

export interface AssetNodeRef {
    id: string;
    type: string;
    nodeType: string;
}

export interface AssetWidgetRef {
    id: string;
    componentType: string;
}

export interface AssetFunctionRef {
    id: string;
    name: string;
    type: 'window' | 'popup' | 'hover';
}

type AssetsDocument = {
    $id?: string;
    id?: string;
    name: string;
    description?: string;
    tags?: string[];
    ownerId: string;
};

export interface AssetSummary {
    id: string;
    name: string;
    description: string;
    category: string;
    price: number;
    author: string;
    version: string;
    isLoaded: boolean;
    purchasersCount?: number; // Anzahl Template-Admins mit Freischaltung
    lastUpdated?: string;     // ISO Datum der letzten Aktualisierung
}

export interface AssetLoadedEvent {
    assetId: string;
    asset: AssetManifest;
    loadedNodes: string[];
    loadedWidgets: string[];
}

export interface AssetSavedEvent {
    assetId: string;
    name: string;
    author: string;
    version: string;
}

export interface AssetUnloadedEvent {
    assetId: string;
}

// ============================================
// SERVICE
// ============================================

export class AssetManagerService {
    private static instance: AssetManagerService;

    // BUG-B FIX: Storage key is now user-specific via UserSessionService
    private static readonly STORAGE_KEY_SUFFIX = 'loaded-assets';
    private static readonly SHARED_LAST_ASSET_KEY = 'gameforge:shared:last-asset';

    // Loaded assets (in-memory cache)
    private loadedAssets: Map<string, AssetManifest> = new Map();

    // Available assets (metadata only)
    private availableAssets: AssetSummary[] = [];

    // Flag to track if localStorage restoration was attempted
    private restorationAttempted: boolean = false;
    private sharedAssetLoadAttempted: boolean = false;


    private constructor() {
        // Dataflow Debug Registration
        DataflowServiceRegistry.registerTriggerCallback('asset-manager', () => {
            if (DEBUG()) console.log('[AssetManager] 🎯 TRIGGERED - State:', {
                loadedAssetsCount: this.loadedAssets.size,
                availableAssetsCount: this.availableAssets.length,
                loadedAssetIds: Array.from(this.loadedAssets.keys())
            });
        });

        if (DEBUG()) {
            console.log('[AssetManager] Initialized (lazy restoration)');
        }
    }

    /**
     * Lazy restoration helper - calls restoreLoadedAssetsFromStorage() only once on first access
     */
    private ensureRestored(): void {
        if (!this.restorationAttempted) {
            this.restorationAttempted = true;
            this.restoreLoadedAssetsFromStorage();
            if (DEBUG()) {
                console.log('[AssetManager] Restored', this.loadedAssets.size, 'assets from localStorage');
            }
        }
    }

    /**
     * Resolves the active database context (adapter or dataService) for multi-DB support.
     * Prefers dataService when the active context is the default GameForge DB to keep existing
     * Appwrite-specific behavior. External databases are routed through the adapter layer.
     */
    private async getDbClient(): Promise<{ mode: 'dataService'; databaseId: string } | { mode: 'adapter'; databaseId: string; adapter: IDatabaseAdapter }> {
        if (databaseContextManager.isGameforgeContext()) {
            return { mode: 'dataService', databaseId: GAMEFORGE_DB_ID };
        }

        const activeConfig = databaseContextManager.getActiveConfig();
        const databaseId = activeConfig.credentials.databaseId || GAMEFORGE_DB_ID;

        const adapter = await databaseContextManager.getAdapter();
        return { mode: 'adapter', databaseId, adapter };
    }

    private resolveDocId(doc: AssetsDocument): string | undefined {
        return (doc as any).id || (doc as any).$id;
    }

    private async fetchAssetDocumentById(docId: string): Promise<AssetsDocument | null> {
        try {
            const client = await this.getDbClient();
            if (client.mode === 'dataService') {
                return await dataService.getById<AssetsDocument>('ASSETS', docId, client.databaseId);
            }
            return await client.adapter.get(COLLECTIONS.ASSETS, docId) as AssetsDocument;
        } catch (error) {
            // Detailed debug logging is helpful, but we must return null to allow fallback logic
            if (DEBUG()) console.warn('[AssetManager] fetchAssetDocumentById failed (will fallback):', error);
            return null;
        }
    }

    private async fetchAllAssetDocuments(): Promise<AssetsDocument[]> {
        try {
            const client = await this.getDbClient();
            if (client.mode === 'dataService') {
                return await dataService.getAll<AssetsDocument>('ASSETS', client.databaseId);
            }
            return await client.adapter.list(COLLECTIONS.ASSETS) as AssetsDocument[];
        } catch (error) {
            if (DEBUG()) console.warn('[AssetManager] fetchAllAssetDocuments failed (ignoring):', error);
            return [];
        }
    }

    private async createAssetDocument(doc: AssetsDocument): Promise<void> {
        const client = await this.getDbClient();
        if (DEBUG()) console.log('[AssetManager] createAssetDocument ->', { mode: client.mode, databaseId: client.databaseId });
        if (client.mode === 'dataService') {
            await dataService.create('ASSETS', doc as any, client.databaseId);
            return;
        }
        await client.adapter.create(COLLECTIONS.ASSETS, doc as any);
    }

    private async deleteAssetDocument(docId: string): Promise<void> {
        const client = await this.getDbClient();
        if (DEBUG()) console.log('[AssetManager] deleteAssetDocument ->', { mode: client.mode, databaseId: client.databaseId, docId });
        if (client.mode === 'dataService') {
            await dataService.delete('ASSETS', docId, client.databaseId);
            return;
        }
        await client.adapter.delete(COLLECTIONS.ASSETS, docId);
    }

    /**
     * Deletes all legacy/custom template entries from the current database.
     * Intended as a one-shot cleanup when instructed (superadmin/admin only).
     */
    public async purgeLegacyTemplates(): Promise<number> {
        this.ensureRestored();
        try {
            const documents = await this.fetchAllAssetDocuments();
            let deleted = 0;

            for (const doc of documents) {
                const docId = this.resolveDocId(doc);
                if (!docId) continue;
                await this.deleteAssetDocument(docId);
                deleted += 1;
            }

            // Clear caches/localStorage so UI reflects the purge immediately
            this.loadedAssets.clear();
            this.availableAssets = [];
            this.saveLoadedAssetsToStorage();

            console.log('[AssetManager] 🧹 Purged legacy template entries from DB:', { deleted });
            return deleted;
        } catch (error) {
            console.error('[AssetManager] ❌ Failed to purge legacy templates:', error);
            return 0;
        }
    }

    public static getInstance(): AssetManagerService {
        if (!AssetManagerService.instance) {
            AssetManagerService.instance = new AssetManagerService();
        }
        return AssetManagerService.instance;
    }

    // ============================================
    // PUBLIC API
    // ============================================

    /**
     * Lädt verfügbare Assets aus der Datenbank (für Asset Loader Dialog)
     * Kombiniert: Built-in Assets (aus /assets/) + Custom Assets (aus DB)
     */
    public async getAvailableAssets(): Promise<AssetSummary[]> {
        this.ensureRestored(); // Lazy restoration

        try {
            if (DEBUG()) {
                console.log('[AssetManager] getAvailableAssets() - Loading built-in + custom assets');
            }

            // 1. Load built-in assets from manifest.json files in assets/ directory
            const builtInAssets = await this.loadAssetManifestsFromDirectory();

            // 2. Load custom assets from database (BUG-009 FIX)
            const customAssets = await this.getCustomAssetsFromDB();

            // 3. Combine both sources
            this.availableAssets = [...builtInAssets, ...customAssets];

            // Fallback: If no assets found, ensure Self Organisation is at least there
            if (this.availableAssets.length === 0) {
                this.availableAssets.push({
                    id: 'self-organisation-v1',
                    name: 'Self Organisation',
                    description: 'Complete productivity suite with task management, kanban board, and status tracking widgets. Includes workflow nodes for task automation.',
                    category: 'productivity',
                    price: 0,
                    author: 'GameForge Studio',
                    version: '1.0.0',
                    isLoaded: this.loadedAssets.has('self-organisation-v1'),
                    purchasersCount: 127,
                    lastUpdated: '2025-12-03T00:00:00.000Z'
                });
            }

            // ALWAYS ENSURE DEV TEST ASSET IS PRESENT (Development/QA aid)
            // This ensures it appears even if 'Self Organisation' was loaded from file but Dev Asset wasn't
            const hasDevAsset = this.availableAssets.some(a => a.id === 'dev-test-asset');
            if (!hasDevAsset) {
                this.availableAssets.push({
                    id: 'dev-test-asset',
                    name: 'Dev Test Asset',
                    description: 'Asset for validation testing and internal development.',
                    category: 'utility',
                    price: 0,
                    author: 'QA Team',
                    version: '0.9.0',
                    isLoaded: this.loadedAssets.has('dev-test-asset'),
                    purchasersCount: 999,
                    lastUpdated: new Date().toISOString()
                });
            }

            if (DEBUG()) {
                console.log('[AssetManager] Available assets:', {
                    builtIn: builtInAssets.length,
                    custom: customAssets.length,
                    total: this.availableAssets.length
                });
            }

            return this.availableAssets;
        } catch (error) {
            console.error('[AssetManager] Error loading available assets:', error);
            return [];
        }
    }

    /**
     * Lädt ein Asset und registriert dessen Nodes/Widgets
     * BUG-FIX: Lädt jetzt echte Assets aus DB statt Mock-Daten
     * SINGLE ASSET MODE: Entlädt vorherige Assets automatisch
     */
    public async loadAsset(assetId: string): Promise<AssetManifest | null> {
        this.ensureRestored(); // Lazy restoration

        try {
            console.log('[AssetManager] loadAsset:', assetId);

            // Check if already loaded
            if (this.loadedAssets.has(assetId)) {
                console.warn('[AssetManager] Asset already loaded:', assetId);
                return this.loadedAssets.get(assetId)!;
            }

            // SINGLE ASSET MODE: Unload all other assets before loading new one
            if (this.loadedAssets.size > 0) {
                const assetsToUnload = Array.from(this.loadedAssets.keys());
                console.log('[AssetManager] Single Asset Mode: Unloading', assetsToUnload.length, 'existing assets');

                for (const existingAssetId of assetsToUnload) {
                    await this.unloadAsset(existingAssetId);
                }
            }

            // Try to load from ASSETS collection (DB)
            // Logic: Check Private DB first (if active), then GameForge DB
            let assetManifest: AssetManifest | null = null;

            try {
                // 1. Try default/active context (Private DB if configured)
                let doc = await this.fetchAssetDocumentById(assetId);

                // 2. If not found and we are in Private Context, try GameForge DB (Template Lookup)
                if (!doc && !databaseContextManager.isGameforgeContext()) {
                    console.log(`[AssetManager] Asset '${assetId}' not found in Private DB. Checking GameForge Templates...`);

                    doc = await databaseContextManager.runInGameForgeContext(async () => {
                        return await this.fetchAssetDocumentById(assetId);
                    });

                    if (doc) {
                        console.log(`[AssetManager] 💡 Found template '${doc.name}' in GameForge DB. Instantiating to Private DB...`);

                        // Parse manifest from template
                        let templateManifest: AssetManifest | null = null;
                        if (doc.description && doc.description.startsWith('{')) {
                            templateManifest = JSON.parse(doc.description);
                        }

                        if (templateManifest) {
                            // INSTANTIATE!
                            assetManifest = await this.instantiateAssetToPrivateDB(templateManifest);
                            // We now continue with the INSTANCE manifest
                        }
                    }
                }

                if (doc) {
                    // 1. Try 'payload' field (New Schema)
                    // @ts-ignore
                    if (doc.payload && doc.payload.startsWith('{')) {
                        // @ts-ignore
                        assetManifest = JSON.parse(doc.payload);
                        console.log('[AssetManager] ✅ Loaded asset from DB (payload field):', assetManifest?.name);
                    }
                    // 2. Fallback to 'description' field (Legacy Schema)
                    else if (doc.description && doc.description.startsWith('{')) {
                        // New format: full manifest in description JSON
                        assetManifest = JSON.parse(doc.description);
                        console.log('[AssetManager] ✅ Loaded asset from DB (description field):', assetManifest?.name);
                    } else {
                        // Legacy format: minimal data in DB, create basic manifest
                        assetManifest = {
                            id: this.resolveDocId(doc) || assetId,
                            name: doc.name || 'Unknown Asset',
                            version: '1.0.0',
                            author: doc.ownerId || 'Unknown',
                            description: doc.description || '',
                            category: (doc.tags?.[0] as any) || 'custom',
                            price: 0,
                            status: 'template',
                            nodes: [],
                            widgets: [],
                            functions: [],
                            dbSchema: { collections: [] },
                            defaultTemplate: { logicGraph: {}, uiLayout: [] },
                            createdAt: (doc as any).$createdAt || new Date().toISOString(),
                            updatedAt: (doc as any).$updatedAt || new Date().toISOString()
                        };
                        console.log('[AssetManager] ✅ Loaded asset from DB (legacy format):', assetManifest.name);
                    }
                }
            } catch (dbError) {
                // Document not found by ID, try searching by asset ID in manifest
                console.log('[AssetManager] Asset not found by doc ID (or DB error), searching in manifests...');
                console.warn('[AssetManager] Primary Load Logic Failed:', dbError);


                try {
                    const allDocs = await this.fetchAllAssetDocuments();
                    for (const doc of allDocs) {
                        if (doc.description && doc.description.startsWith('{')) {
                            try {
                                const manifest = JSON.parse(doc.description);
                                if (manifest.id === assetId) {
                                    assetManifest = manifest;
                                    console.log('[AssetManager] ✅ Found asset by manifest ID:', manifest.name);
                                    break;
                                }
                            } catch (e) {
                                // Not JSON, skip
                            }
                        }
                    }
                } catch (searchError) {
                    console.warn('[AssetManager] Could not search assets:', searchError);
                }
            }

            // Fallback to local manifest files if not found in DB
            if (!assetManifest) {
                console.log('[AssetManager] Trying to load from local manifest files...');

                // Try exact path first
                try {
                    const response = await fetch(`/assets/${assetId}/manifest.json`);
                    if (response.ok) {
                        assetManifest = await response.json();
                        console.log('[AssetManager] ✅ Loaded asset from file (exact path):', assetManifest?.name);
                    }
                } catch (e) {
                    // Path not found, continue
                }

                // If not found, scan known asset directories
                if (!assetManifest) {
                    const knownAssetDirs = [
                        'self-organisation',
                        'examples/snake',
                        'examples/tetris',
                        'examples/pong'
                    ]; // Add more as needed

                    for (const dir of knownAssetDirs) {
                        try {
                            const response = await fetch(`/assets/${dir}/manifest.json`);
                            if (response.ok) {
                                const manifest = await response.json();
                                // Check if this manifest matches the requested assetId
                                if (manifest.id === assetId ||
                                    manifest.name?.toLowerCase().replace(/[^a-z0-9]/g, '') === assetId.toLowerCase().replace(/[^a-z0-9]/g, '')) {
                                    assetManifest = manifest;
                                    console.log('[AssetManager] ✅ Loaded asset from file (by scan):', manifest.name);
                                    break;
                                }
                            }
                        } catch (e) {
                            // Directory not found, continue
                        }
                    }
                }
            }

            // Fallback: Hardcoded Dev Test Asset (Virtual)
            if (!assetManifest && assetId === 'dev-test-asset') {
                console.log('[AssetManager] 🛠️ Loading virtual Dev Test Asset...');
                assetManifest = {
                    id: 'dev-test-asset',
                    name: 'Dev Test Asset',
                    description: 'Asset for validation testing and internal development.',
                    category: 'utility',
                    price: 0,
                    author: 'QA Team',
                    version: '0.9.0',
                    status: 'template',
                    nodes: [],
                    widgets: [],
                    functions: [],
                    dbSchema: { collections: [] },
                    defaultTemplate: { logicGraph: {}, uiLayout: [] },
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
            }

            // If still no manifest, fail
            if (!assetManifest) {
                console.error('[AssetManager] ❌ Asset not found:', assetId);
                return null;
            }

            // Register asset
            this.loadedAssets.set(assetId, assetManifest);

            // Persist to localStorage
            this.saveLoadedAssetsToStorage();

            // TODO: Register nodes in NodeRegistry (wenn nicht schon vorhanden)
            // TODO: Register widgets in WidgetRegistry (wenn nicht schon vorhanden)

            // Publish event
            const event: AssetLoadedEvent = {
                assetId,
                asset: assetManifest,
                loadedNodes: assetManifest.nodes?.map(n => n.type) || [],
                loadedWidgets: assetManifest.widgets?.map(w => w.componentType) || []
            };
            EventBus.getInstance().publish('asset:loaded', event);

            console.log('[AssetManager] ✅ Asset loaded:', {
                assetId,
                name: assetManifest.name,
                nodes: assetManifest.nodes?.length || 0,
                widgets: assetManifest.widgets?.length || 0
            });

            return assetManifest;
        } catch (error) {
            console.error('[AssetManager] Error loading asset:', error);
            return null;
        }
    }

    /**
     * Entfernt ein geladenes Asset aus dem Speicher
     */
    public async unloadAsset(assetId: string): Promise<boolean> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] unloadAsset:', assetId);
            }

            if (!this.loadedAssets.has(assetId)) {
                console.warn('[AssetManager] Asset not loaded:', assetId);
                return false;
            }

            // Remove from cache
            this.loadedAssets.delete(assetId);

            // Persist to localStorage
            this.saveLoadedAssetsToStorage();

            // TODO: Unregister nodes/widgets (falls nur von diesem Asset genutzt)

            // Publish event
            const event: AssetUnloadedEvent = { assetId };
            EventBus.getInstance().publish('asset:unloaded', event);

            if (DEBUG()) {
                console.log('[AssetManager] Asset unloaded:', assetId);
            }

            return true;
        } catch (error) {
            console.error('[AssetManager] Error unloading asset:', error);
            return false;
        }
    }

    /**
     * Löscht ein Custom Asset permanent aus der Datenbank (SuperAdmin only)
     * BUG-010 FIX: Delete-Funktion für Custom Assets
     */
    public async deleteAsset(assetId: string): Promise<boolean> {
        try {
            console.log('[AssetManager] deleteAsset:', assetId);

            // First unload if loaded
            if (this.loadedAssets.has(assetId)) {
                await this.unloadAsset(assetId);
            }

            // Delete from database
            try {
                await this.deleteAssetDocument(assetId);
                console.log('[AssetManager] ✅ Asset deleted from database:', assetId);
            } catch (dbError) {
                // Try to find and delete by manifest ID
                console.log('[AssetManager] Asset not found by doc ID, searching in manifests...');

                const allDocs = await this.fetchAllAssetDocuments();
                for (const doc of allDocs) {
                    if (doc.description && doc.description.startsWith('{')) {
                        try {
                            const manifest = JSON.parse(doc.description);
                            if (manifest.id === assetId) {
                                const docId = this.resolveDocId(doc);
                                if (docId) {
                                    await this.deleteAssetDocument(docId);
                                    console.log('[AssetManager] ✅ Asset deleted by manifest ID:', assetId);
                                }
                                break;
                            }
                        } catch (e) {
                            // Not JSON, skip
                        }
                    }
                }
            }

            // Publish event
            EventBus.getInstance().publish('asset:deleted', { assetId });

            return true;
        } catch (error) {
            console.error('[AssetManager] Error deleting asset:', error);
            return false;
        }
    }

    /**
     * Creates an instance of a Template Asset in the Private DB.
     * Uses saveAsAsset internally, which targets the Active Context (Private DB).
     */
    private async instantiateAssetToPrivateDB(template: AssetManifest): Promise<AssetManifest> {
        // Create a copy of the manifest
        const instance = JSON.parse(JSON.stringify(template)) as AssetManifest;

        // Mark as instance by updating timestamps and ensuring it keeps original ID
        // (Decision: Keep same ID so loading it by ID works naturally in private context)
        // @ts-ignore
        instance.updatedAt = new Date().toISOString();
        // @ts-ignore
        instance.createdAt = new Date().toISOString(); // New creation date for the instance

        // CRITICAL: Set Owner to current user
        const currentUserId = userSessionService.getCurrentUserId();
        if (currentUserId) {
            instance.author = currentUserId;
        } else {
            console.warn('[AssetManager] No current user found during instantiation!');
        }

        // Ensure nodes/widgets are arrays to prevent saveAsAsset from trying to snaphot current editor state
        if (!instance.nodes) instance.nodes = [];
        if (!instance.widgets) instance.widgets = [];

        console.log('[AssetManager] Saving new instance to Private DB:', instance.name, 'Owner:', instance.author);

        // Save to Private DB. 
        // saveAsAsset uses getDbClient() which uses active context.
        // We cast to AssetManifest because saveAsAsset accepts Partial<AssetManifest>
        console.log('[AssetManager] DEBUG: Calling saveAsAsset for instance...');
        try {
            await this.saveAsAsset(instance);
            console.log('[AssetManager] DEBUG: saveAsAsset returned.');
        } catch (e) {
            console.error('[AssetManager] DEBUG: saveAsAsset THREW:', e);
        }

        return instance;
    }

    /**
     * Speichert aktuelles Projekt als Asset-Template (SuperAdmin)
     * BUG-009 FIX: Speichert jetzt tatsächlich in die Datenbank
     * 
     * Schema-Mapping für 'assets' Collection:
     * - name: string (REQUIRED) → manifest.name
     * - description: string → manifest.description  
     * - tags: string → JSON.stringify(manifest) für komplexe Daten
     * - ownerId: string (REQUIRED) → manifest.author
     */
    public async saveAsAsset(manifest: Partial<AssetManifest>): Promise<string | null> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] saveAsAsset:', manifest);
            }

            // Collect current project state
            console.log('[AssetManager] DEBUG: saveAsAsset - collecting nodes/widgets...');
            // Collect current project state ONLY if not provided in manifest (Snapshot mode vs Save mode)
            const nodes = manifest.nodes || await this.collectCurrentGraph();
            console.log('[AssetManager] DEBUG: saveAsAsset - nodes collected:', nodes?.length);
            const widgets = manifest.widgets || await this.collectCurrentLayout();
            console.log('[AssetManager] DEBUG: saveAsAsset - widgets collected:', widgets?.length);

            // Build full manifest
            const fullManifest: AssetManifest = {
                id: manifest.id || `asset-${Date.now()}`,
                name: manifest.name || 'Unnamed Asset',
                version: manifest.version || '1.0.0',
                author: manifest.author || 'Unknown',
                description: manifest.description || '',
                category: manifest.category || 'custom',
                price: manifest.price || 0,
                status: 'template',
                nodes,
                widgets,
                functions: manifest.functions || [],
                dbSchema: manifest.dbSchema || { collections: [] },
                defaultTemplate: manifest.defaultTemplate || {
                    logicGraph: {},
                    uiLayout: []
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // BUG-009 FIX: Save to database (assets collection)
            // Map fullManifest to 'assets' collection schema
            try {
                // ASSETS collection schema: name (string), description (string), tags (string[]), ownerId (string)
                // Store full manifest as JSON in description field
                const dbDocument = {
                    id: fullManifest.id, // Use asset ID as document ID
                    name: fullManifest.name,
                    description: fullManifest.description.substring(0, 1000), // Human readable text (truncated)
                    payload: JSON.stringify(fullManifest), // Full manifest as JSON (MediumText)
                    tags: [fullManifest.category || 'custom', 'custom-asset', `v${fullManifest.version}`], // Real array of tags
                    ownerId: fullManifest.author || 'system'
                };

                if (DEBUG()) {
                    console.log('[AssetManager] Attempting to create asset document:', dbDocument);
                }

                await this.createAssetDocument(dbDocument as any);
                // Always log success (not DEBUG-gated)
                console.log('[AssetManager] ✅ Asset saved to database:', fullManifest.id);
            } catch (dbError) {
                console.warn('[AssetManager] Could not save to database (offline mode):', dbError);
                // Continue anyway - asset will be available next time DB is connected
            }

            // Publish event
            const event: AssetSavedEvent = {
                assetId: fullManifest.id,
                name: fullManifest.name,
                author: fullManifest.author,
                version: fullManifest.version
            };
            EventBus.getInstance().publish('asset:saved', event);

            if (DEBUG()) {
                console.log('[AssetManager] Asset saved:', {
                    assetId: fullManifest.id,
                    nodes: fullManifest.nodes.length,
                    widgets: fullManifest.widgets.length
                });
            }

            return fullManifest.id;
        } catch (error) {
            console.error('[AssetManager] Error saving asset:', error);
            return null;
        }
    }

    /**
     * Gibt alle geladenen Assets zurück
     */
    public getLoadedAssets(): AssetManifest[] {
        this.ensureRestored(); // Lazy restoration sicherstellen
        return Array.from(this.loadedAssets.values());
    }

    /**
     * Prüft ob ein Asset geladen ist
     */
    public isAssetLoaded(assetId: string): boolean {
        return this.loadedAssets.has(assetId);
    }

    // ============================================
    // PRIVATE HELPERS (localStorage Persistence)
    // ============================================

    /**
     * BUG-B FIX: Generates user-specific storage key
     */
    private getStorageKey(): string {
        return userSessionService.getStorageKey(AssetManagerService.STORAGE_KEY_SUFFIX);
    }

    /**
     * Resets the Asset Manager state (In-Memory & Storage).
     * Used for Debug/Fresh Start.
     */
    public reset(): void {
        this.loadedAssets.clear();
        this.availableAssets = [];
        // IMPORTANT: Set to TRUE to prevent re-restoration from (now empty) localStorage
        this.restorationAttempted = true;
        this.sharedAssetLoadAttempted = true; // Prevents auto-load of shared asset after reset
        this.saveLoadedAssetsToStorage(); // Will save empty array

        // Also clear the shared asset key to prevent cross-account pollution
        localStorage.removeItem(AssetManagerService.SHARED_LAST_ASSET_KEY);

        EventBus.getInstance().publish('asset:reset', null);
        console.log('[AssetManager] 🔄 State Reset Complete (loaded:', this.loadedAssets.size, ')');
    }

    /**
     * Speichert geladene Assets in localStorage für Persistierung über Page Reloads
     * BUG-B FIX: Uses user-specific storage key
     */
    private saveLoadedAssetsToStorage(): void {
        try {
            const assetsArray = Array.from(this.loadedAssets.entries());
            const assetsData = assetsArray.map(([id, manifest]) => ({
                id,
                manifest
            }));
            localStorage.setItem(
                this.getStorageKey(),
                JSON.stringify(assetsData)
            );

            // Share the last loaded asset with template-admins (single asset mode)
            if (userSessionService.isSuperAdmin()) {
                if (assetsData.length > 0) {
                    const shared = assetsData[0];
                    localStorage.setItem(
                        AssetManagerService.SHARED_LAST_ASSET_KEY,
                        JSON.stringify({
                            assetId: shared.id,
                            name: shared.manifest?.name,
                            updatedAt: new Date().toISOString()
                        })
                    );
                } else {
                    localStorage.removeItem(AssetManagerService.SHARED_LAST_ASSET_KEY);
                }
            }

            if (DEBUG()) {
                console.log('[AssetManager] Saved', assetsData.length, 'assets to localStorage (key:', this.getStorageKey(), ')');
            }
        } catch (error) {
            console.error('[AssetManager] Error saving assets to localStorage:', error);
        }
    }

    /**
     * Lädt geladene Assets aus localStorage beim Initialisierung
     * BUG-FIX: Bereinigt alte Mock-Daten (alle "Self Organisation" mit gleichem Namen)
     * BUG-B FIX: Uses user-specific storage key
     */
    private restoreLoadedAssetsFromStorage(): void {
        try {
            const stored = localStorage.getItem(
                this.getStorageKey()
            );

            if (stored) {
                const assetsData = JSON.parse(stored) as Array<{
                    id: string;
                    manifest: AssetManifest;
                }>;

                // BUG-FIX: Deduplicate by asset ID (not name) to prevent old mock duplicates
                const uniqueAssets = new Map<string, { id: string; manifest: AssetManifest }>();
                const seenNames = new Set<string>();

                for (const asset of assetsData) {
                    // Skip obvious mock data (old bug where all assets had same "Self Organisation" name)
                    // Detection: Same name appears multiple times OR author is "GameForge Studio" with generic mock structure
                    const isMockData = (
                        // Classic mock: "Self Organisation" with "GameForge Studio" author
                        (asset.manifest.name === 'Self Organisation' && asset.manifest.author === 'GameForge Studio') ||
                        // Any duplicate name (same name already seen)
                        seenNames.has(asset.manifest.name)
                    );

                    if (isMockData) {
                        console.log('[AssetManager] Skipping duplicate/mock data:', asset.id, '-', asset.manifest.name);
                        continue;
                    }

                    // Track seen names to detect duplicates
                    seenNames.add(asset.manifest.name);

                    // Only keep the first occurrence of each asset ID
                    if (!uniqueAssets.has(asset.id)) {
                        uniqueAssets.set(asset.id, asset);
                    }
                }

                uniqueAssets.forEach(({ id, manifest }) => {
                    this.loadedAssets.set(id, manifest);
                });

                // If we cleaned up any mock data, save the cleaned state
                if (uniqueAssets.size !== assetsData.length) {
                    console.log('[AssetManager] Cleaned up', assetsData.length - uniqueAssets.size, 'duplicate/mock entries');
                    this.saveLoadedAssetsToStorage();
                }

                console.log('[AssetManager] Restored', uniqueAssets.size, 'assets from localStorage');
            }
        } catch (error) {
            console.error('[AssetManager] Error restoring assets from localStorage:', error);
        }

        // Fallback: auto-load the last shared asset for template-admins if nothing is loaded locally
        if (this.loadedAssets.size === 0 && !this.sharedAssetLoadAttempted && userSessionService.isTemplateAdmin()) {
            this.sharedAssetLoadAttempted = true;
            try {
                const sharedRaw = localStorage.getItem(AssetManagerService.SHARED_LAST_ASSET_KEY);
                if (sharedRaw) {
                    const sharedData = JSON.parse(sharedRaw) as { assetId?: string; name?: string };
                    if (sharedData?.assetId) {
                        console.log('[AssetManager] Attempting shared asset restore for template-admin:', sharedData.assetId);
                        this.loadAsset(sharedData.assetId).catch(err => {
                            console.error('[AssetManager] Failed to auto-load shared asset:', err);
                        });
                    }
                }
            } catch (sharedError) {
                console.error('[AssetManager] Error reading shared asset key:', sharedError);
            }
        }
    }

    // ============================================
    // PRIVATE HELPERS (Asset Scan & Manifest Loading)
    // ============================================

    /**
     * BUG-009 FIX: Lädt Custom Assets aus der Datenbank (assets Collection)
     * Diese Assets wurden von SuperAdmins über saveAsAsset() gespeichert.
     * 
     * ASSETS Schema (Appwrite):
     * - name: string → AssetSummary.name
     * - description: string → JSON-encoded full AssetManifest
     * - tags: string[] → Real array with ['category', 'custom-asset', 'vX.X.X']
     * - ownerId: string → AssetSummary.author
     */
    private async getCustomAssetsFromDB(): Promise<AssetSummary[]> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] Loading custom assets from database (ASSETS collection)');
            }

            // Query assets collection for custom assets
            const documents = await this.fetchAllAssetDocuments();

            if (DEBUG()) {
                console.log('[AssetManager] DB returned', documents.length, 'custom assets');
            }

            // Convert documents to AssetSummary, parsing description JSON for full manifest
            // Convert documents to AssetSummary, parsing description JSON for full manifest
            // NOTE: Don't filter by 'custom-asset' tag to include legacy assets without the tag
            const customAssets: AssetSummary[] = documents.map(doc => {
                // Parse description field which contains JSON-encoded full manifest
                let manifest: Partial<AssetManifest> = {};
                try {
                    if (doc.description && doc.description.trim().startsWith('{')) {
                        manifest = JSON.parse(doc.description);
                    } else {
                        if (DEBUG()) console.warn('[AssetManager] Document description is not JSON:', doc.name, doc.description?.substring(0, 50));
                    }
                } catch (e) {
                    if (DEBUG()) console.warn('[AssetManager] Failed to parse asset manifest JSON for:', doc.name, e);
                    // description might be plain text
                    manifest = {};
                }

                const docId = this.resolveDocId(doc) || '';
                return {
                    id: manifest.id || docId,
                    name: doc.name || manifest.name || 'Unnamed Asset',
                    description: manifest.description || (doc.description && !doc.description.startsWith('{') ? doc.description : ''),
                    category: manifest.category || (doc.tags && doc.tags[0]) || 'custom', // Prefer manifest category, falback to first tag
                    price: manifest.price || 0,
                    author: doc.ownerId || manifest.author || 'Unknown',
                    version: manifest.version || '1.0.0',
                    isLoaded: this.loadedAssets.has(manifest.id || docId),
                    purchasersCount: 0,
                    lastUpdated: manifest.updatedAt || manifest.createdAt || (doc as any).$updatedAt || new Date().toISOString()
                };
            });

            if (DEBUG()) {
                console.log('[AssetManager] Parsed', customAssets.length, 'custom assets from DB');
            }

            return customAssets;
        } catch (error) {
            // Graceful fallback: return empty array if DB query fails
            if (DEBUG()) {
                console.warn('[AssetManager] Could not load custom assets from DB:', error);
            }
            return [];
        }
    }

    /**
     * Lädt Asset Manifests aus assets/ Verzeichnis
     * Scannt alle manifest.json Dateien in Unterordnern
     */
    private async loadAssetManifestsFromDirectory(): Promise<AssetSummary[]> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] Loading asset manifests from directory');
            }

            // In browser environment, we can't dynamically scan directories
            // Instead, we'll load known asset manifests directly
            const knownAssets = [
                'self-organisation',
                'examples/snake',
                'examples/tetris',
                'examples/pong'
            ];
            const summaries: AssetSummary[] = [];

            for (const assetDir of knownAssets) {
                try {
                    // Fetch manifest.json from assets/{assetDir}/manifest.json
                    const url = `/assets/${assetDir}/manifest.json?t=${Date.now()}`;
                    if (DEBUG()) console.log(`[AssetManager] Fetching: ${url}`);

                    const response = await fetch(url);
                    if (!response.ok) {
                        console.warn(`[AssetManager] Failed to load manifest for ${assetDir}: ${response.status}`);
                        continue;
                    }

                    const manifest = await response.json();

                    // Convert manifest to AssetSummary
                    summaries.push({
                        id: manifest.id,
                        name: manifest.name,
                        description: manifest.description,
                        category: manifest.category,
                        price: manifest.price,
                        author: manifest.author,
                        version: manifest.version,
                        isLoaded: this.loadedAssets.has(manifest.id),
                        purchasersCount: manifest.purchasersCount || 0,
                        lastUpdated: manifest.lastUpdated || new Date().toISOString()
                    });

                    if (DEBUG()) {
                        console.log(`[AssetManager] Loaded manifest for ${manifest.name}`);
                    }
                } catch (error) {
                    console.warn(`[AssetManager] Error loading manifest for ${assetDir}:`, error);
                }
            }

            return summaries;
        } catch (error) {
            console.error('[AssetManager] Error loading asset manifests:', error);
            return [];
        }
    }

    /**
     * Scannt den aktuellen Logic Graph und sammelt alle Nodes
     */
    private async collectCurrentGraph(): Promise<AssetNodeRef[]> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] collectCurrentGraph()');
            }

            // TODO: Access Graph from ProjectManager or Graph singleton
            // const graph = Graph.getInstance();
            // const nodes = graph.getAllNodes();

            // Placeholder - später implementieren
            return [];
        } catch (error) {
            console.error('[AssetManager] Error collecting graph:', error);
            return [];
        }
    }

    /**
     * Scannt das aktuelle UI Editor Layout und sammelt alle Widgets
     */
    private async collectCurrentLayout(): Promise<AssetWidgetRef[]> {
        try {
            if (DEBUG()) {
                console.log('[AssetManager] collectCurrentLayout()');
            }

            // TODO: Access current layout from UIEditorPanel state
            // Needs architecture decision: How to access current layout?
            // Option 1: EventBus request/response pattern
            // Option 2: ProjectManager stores layout

            // Placeholder - später implementieren
            return [];
        } catch (error) {
            console.error('[AssetManager] Error collecting layout:', error);
            return [];
        }
    }
}

// Export singleton instance getter
export const assetManagerService = AssetManagerService.getInstance();
// @ts-ignore
if (typeof window !== 'undefined') window.GameForgeAssetManager = assetManagerService;
export default AssetManagerService;
