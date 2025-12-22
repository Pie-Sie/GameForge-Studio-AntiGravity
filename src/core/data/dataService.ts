import { Client, Databases, ID, Query } from 'appwrite';
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, USE_REMOTE_DB } from '../config/appwrite';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';

const MOCK_LATENCY = 150; // ms
const DB_KEY = 'gameforge-db-simulation';

export const GAMEFORGE_DB_ID = 'gameforge-db'; // Die ID Ihrer Datenbank in Appwrite

// Re-export Appwrite utilities for convenience
export { ID, Query };

// --- Collection IDs (müssen mit dem Schema-Skript übereinstimmen) ---
export const COLLECTIONS = {
    PROJECTS: 'projects',
    PROJECT_LAYOUTS: 'project_layouts',
    WIDGETS: 'widgets',
    ENTITY_TEMPLATES: 'entityTemplates',
    NODES: 'nodes',
    USERS: 'users',
    ROLES: 'roles',
    MODULES: 'modules',
    TASKS: 'tasks',
    SETTINGS_PROFILES: 'settingsProfiles',
    USER_SETTINGS: 'user_settings',
    EDITOR_LIBRARY_CONFIG: 'editor_library_config', // Task 235
    EDITOR_VISIBILITY_CONFIG: 'editor_visibility_config', // Task 235 - Editor per Role
    ASSET_REGISTRY: 'asset_registry', // BUG-002: Asset Registry Database Sync
    ASSETS: 'assets', // Asset Manifests für AssetManagerService
    DROP_TABLES: 'drop_tables',
    LAUNCHER_DROP_RULES: 'launcher_drop_rules',
    // Fügen Sie hier weitere Collection-IDs hinzu
};


/**
 * @class DataService
 * @description A singleton service to centralize all data access for the application.
 * It provides a repository-like interface for data entities and encapsulates data source logic,
 * now using the Appwrite Web SDK.
 */
class DataService {
    private static instance: DataService;
    private client: Client;
    private databases: Databases;
    private warnedUserSettingsSim: boolean = false;
    private useRemoteDb: boolean = USE_REMOTE_DB;

    private constructor() {
        if (DataService.instance) {
            throw new Error("Instantiation failed: Use DataService.getInstance() instead of new.");
        }
        this.client = new Client();
        this.client
            .setEndpoint(APPWRITE_ENDPOINT)
            .setProject(APPWRITE_PROJECT_ID);
        this.databases = new Databases(this.client);

        // Persistierte Einstellung laden
        try {
            const persisted = localStorage.getItem('gameforge_use_remote_db');
            if (persisted === 'true' || persisted === 'false') {
                this.useRemoteDb = persisted === 'true';
            }
        } catch { }

        // PHASE 0.10.5: Dataflow Debug Callback Registration
        DataflowServiceRegistry.registerTriggerCallback('data-service', () => {
            console.log('[DataService] 🎯 TRIGGERED - State:', {
                endpoint: APPWRITE_ENDPOINT,
                projectId: APPWRITE_PROJECT_ID,
                useRemoteDb: this.getUseRemoteDb()
            });
        });
    }
    public setUseRemoteDb(flag: boolean) {
        this.useRemoteDb = flag;
        try { localStorage.setItem('gameforge_use_remote_db', String(flag)); } catch { }
    }

    public getUseRemoteDb(): boolean {
        return this.useRemoteDb;
    }

    public static getInstance(): DataService {
        if (!DataService.instance) {
            DataService.instance = new DataService();
            // @ts-ignore
            window.GameForgeData = DataService.instance;
        }
        return DataService.instance;
    }

    // --- SIMULATION (localStorage) HELPERS ---
    private readSimDb(): any {
        try {
            const raw = localStorage.getItem(DB_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    }

    private writeSimDb(db: any): void {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify(db));
        } catch {
            // ignore quota errors silently in dev
        }
    }

    private getSimulatedUserSettings(userId: string): any | null {
        const db = this.readSimDb();
        db.user_settings = db.user_settings || [];
        const found = db.user_settings.find((s: any) => s.userId === userId) || null;
        return found;
    }

    private saveSimulatedUserSettings(userId: string, settings: any): any {
        const db = this.readSimDb();
        db.user_settings = db.user_settings || [];
        const idx = db.user_settings.findIndex((s: any) => s.userId === userId);
        const record = { id: userId, userId, ...settings };
        if (idx >= 0) {
            db.user_settings[idx] = { ...db.user_settings[idx], ...record };
        } else {
            db.user_settings.push(record);
        }
        this.writeSimDb(db);
        return record;
    }

    // --- GENERIC CRUD METHODS ---
    // FIX: Updated `getAll` to map Appwrite's `$id` to `id` for consistency with other methods.
    private resolveDbId(databaseId?: string): string {
        return databaseId || GAMEFORGE_DB_ID;
    }

    public async getAll<T>(collection: keyof typeof COLLECTIONS, databaseId?: string): Promise<T[]> {
        // Skip network requests for USER_SETTINGS when USE_REMOTE_DB is false
        if (!this.getUseRemoteDb() && collection === 'USER_SETTINGS') {
            return [] as T[];
        }

        try {
            const dbId = this.resolveDbId(databaseId);
            const response = await this.databases.listDocuments(dbId, COLLECTIONS[collection]);
            return response.documents.map(doc => ({ ...doc, id: doc.$id })) as unknown as T[];
        } catch (error: any) {
            // Graceful fallback: if collection not found (404), return empty array instead of throwing.
            if (error.code === 404) {
                // Collection not found: return empty array silently to avoid noisy console in dev
                return [] as T[];
            }
            console.error('[DataService] getAll error:', error);
            throw error;
        }
    }

    // FIX: Updated `getById` to map Appwrite's `$id` to `id` and removed the restrictive generic constraint.
    public async getById<T>(collection: keyof typeof COLLECTIONS, id: string, databaseId?: string): Promise<T> {
        const dbId = this.resolveDbId(databaseId);
        const response = await this.databases.getDocument(dbId, COLLECTIONS[collection], id);
        return { ...response, id: response.$id } as unknown as T;
    }

    public async create<T extends { id?: string }>(collection: keyof typeof COLLECTIONS, data: Partial<T>, databaseId?: string): Promise<T> {
        const documentId = data.id || ID.unique();
        // Appwrite mag keine 'id'-Eigenschaft im Datenobjekt
        const { id, ...appwriteData } = data;

        const dbId = this.resolveDbId(databaseId);
        const response = await this.databases.createDocument(dbId, COLLECTIONS[collection], documentId, appwriteData);
        return { ...response, id: response.$id } as unknown as T;
    }

    public async update<T extends { id: string }>(collection: keyof typeof COLLECTIONS, id: string, data: Partial<T>, databaseId?: string): Promise<T> {
        // Appwrite mag keine 'id'-Eigenschaft im Datenobjekt
        const { id: dataId, ...appwriteData } = data;
        const dbId = this.resolveDbId(databaseId);
        const response = await this.databases.updateDocument(dbId, COLLECTIONS[collection], id, appwriteData);
        return { ...response, id: response.$id } as unknown as T;
    }

    public async delete(collection: keyof typeof COLLECTIONS, id: string, databaseId?: string): Promise<void> {
        const dbId = this.resolveDbId(databaseId);
        await this.databases.deleteDocument(dbId, COLLECTIONS[collection], id);
    }

    public async clearDatabase(databaseId: string = GAMEFORGE_DB_ID, opts?: { endpoint?: string; projectId?: string; apiKey?: string }): Promise<void> {
        const dbId = this.resolveDbId(databaseId);
        console.log(`[DataService] 🔥 Clearning database: ${dbId}`);
        const collectionIds = Object.values(COLLECTIONS);

        // Use elevated client if apiKey provided (for debug reset)
        const client = opts?.apiKey
            ? (() => {
                const c = new Client().setEndpoint(opts.endpoint || APPWRITE_ENDPOINT).setProject(opts.projectId || APPWRITE_PROJECT_ID);
                // setKey is not typed in browser client; cast to any for debug reset use-case
                (c as any).setKey?.(opts.apiKey);
                return c;
            })()
            : this.client;
        const db = new Databases(client);

        for (const colId of collectionIds) {
            try {
                // Fetch all docs (up to 100 to be safe)
                const response = await db.listDocuments(dbId, colId, [Query.limit(100)]);
                const docs = response.documents;

                if (docs.length > 0) {
                    // Delete all (robustly)
                    const results = await Promise.allSettled(docs.map(doc =>
                        db.deleteDocument(dbId, colId, doc.$id)
                    ));

                    const failures = results.filter(r => r.status === 'rejected');
                    if (failures.length > 0) {
                        console.warn(`[DataService] Failed to delete ${failures.length} docs in ${colId}`);
                    }
                }
                console.log(`[DataService] 🗑️ Cleared collection: ${colId} (${docs.length} docs)`);
            } catch (error: any) {
                // Ignore 404 (collection not found)
                if (error?.code !== 404) {
                    console.error(`[DataService] Failed to clear collection ${colId}:`, error);
                }
            }
        }
    }

    public async find<T>(collection: keyof typeof COLLECTIONS, queries: string[], databaseId?: string): Promise<T[]> {
        const dbId = this.resolveDbId(databaseId);
        const response = await this.databases.listDocuments(dbId, COLLECTIONS[collection], queries);
        // Normalize Appwrite documents to include `id` instead of `$id` for consistency
        return response.documents.map(doc => ({ ...doc, id: (doc as any).$id })) as unknown as T[];
    }

    // --- USER SETTINGS SPECIFIC METHODS ---
    public async getUserSettings(userId: string): Promise<any | null> {
        // Prefer simulation by default to avoid 404s in development
        if (!this.getUseRemoteDb()) {
            const simulated = this.getSimulatedUserSettings(userId);
            if (!simulated && !this.warnedUserSettingsSim) {
                // Log only once per session at info level to keep console clean
                if (process.env.NODE_ENV === 'development') {
                    console.info('[DataService] Using simulated user_settings (no remote calls).');
                }
                this.warnedUserSettingsSim = true;
            }
            return simulated;
        }

        try {
            const results = await this.find('USER_SETTINGS', [Query.equal('userId', userId)]);
            return results.length > 0 ? results[0] : null;
        } catch (error: any) {
            // Collection doesn't exist yet or document not found - return null
            // Handle various error structures (code property or status property)
            const errorCode = error?.code || error?.status;
            const isNotFound = errorCode === 404 || error?.message?.includes('404') || error?.message?.includes('not found');
            
            if (isNotFound) {
                // Completely silent or very low level debug, as this is expected for new users/DBs
                // console.debug('[DataService] user_settings collection/doc missing. Using defaults.');
                return null;
            }
            console.error('Error fetching user settings:', error);
            return null;
        }
    }

    public async saveUserSettings(userId: string, settings: {
        autoSave?: boolean;
        showSaveNotifications?: boolean;
        automationInterval?: number;
        backgroundColor?: string;
        buttonColor?: string;
        fontFamily?: string
    }): Promise<any> {
        // Prefer simulation by default
        if (!this.getUseRemoteDb()) {
            return this.saveSimulatedUserSettings(userId, settings);
        }

        try {
            const existing = await this.getUserSettings(userId);
            if (existing) {
                return await this.update('USER_SETTINGS', existing.id, settings as any);
            } else {
                return await this.create('USER_SETTINGS', { userId, ...settings } as any);
            }
        } catch (error: any) {
            // Collection doesn't exist - log softer and return null
            const errorCode = error?.code || error?.status;
            const isNotFound = errorCode === 404 || error?.message?.includes('404') || error?.message?.includes('not found');
            
            if (isNotFound) {
                console.info('[DataService] user_settings collection not found remotely. Settings not persisted.');
                return null;
            }
            console.error('Error saving user settings:', error);
            throw error;
        }
    }

    // --- WIDGET METADATA METHODS ---
    /**
     * Persist widget presentation metadata (Superadmin edits).
     * Gracefully handles missing collection (will warn but not throw).
     */
    public async updateWidgetMetadata(widgetId: string, metadata: {
        category?: string;
        tileTitle?: string;
        listTitle?: string;
        showPreviewImage?: boolean;
        showDetailText?: boolean;
        previewImageUrl?: string;
        detailText?: string;
    }, options?: { baseName?: string; baseDescription?: string }): Promise<any | null> {
        try {
            const updated = await this.update('WIDGETS', widgetId, metadata as any);
            return updated;
        } catch (error: any) {
            if (error.code === 404) {
                // Either collection or document not found; try upsert create if collection exists.
                try {
                    const baseDoc: any = {
                        name: options?.baseName || metadata.tileTitle || widgetId,
                        description: options?.baseDescription || metadata.detailText || '',
                        category: metadata.category || 'Funktionen (Visuale Komponenten)',
                        ...metadata,
                    };
                    const created = await this.create('WIDGETS', { id: widgetId, ...baseDoc } as any);
                    console.warn('[DataService] Widget document not found. Created new document with provided metadata.');
                    return created;
                } catch (err: any) {
                    if (err.code === 404) {
                        console.warn('[DataService] WIDGETS collection not found. Metadata not persisted.');
                        return null;
                    }
                    console.error('[DataService] updateWidgetMetadata upsert error:', err);
                    throw err;
                }
            }
            console.error('[DataService] updateWidgetMetadata error:', error);
            throw error;
        }
    }
}

export const dataService = DataService.getInstance();
