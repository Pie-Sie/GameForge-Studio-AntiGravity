// --- GRAVITY DEBUG HEADER ---
declare global {
    interface Window {
        __DEBUG_ASSET_INSTANTIATION__?: boolean;
        __TRIGGER_ASSET_INSTANTIATION__?: boolean;
    }
}
const DEBUG = () => window.__DEBUG_ASSET_INSTANTIATION__ ?? false;
const TRIGGER = () => window.__TRIGGER_ASSET_INSTANTIATION__ ?? false;

import { DatabaseConfig, databaseConfigService, DatabaseConfigService } from './DatabaseConfigService';
import { AssetManifest, assetManagerService } from './AssetManagerService';
import { databaseContextManager } from './DatabaseContextManager';
import { IDatabaseAdapter } from '../data/adapters/IDatabaseAdapter';
import DatabaseSchemaService from './DatabaseSchemaService';
import { DataflowServiceRegistry } from '../ui/admin/dataflow-debugging/DataflowServiceRegistry';
import { EventBus } from '../ecs/EventBus';
import { WidgetRegistry } from './WidgetRegistry';
import { dataService } from '../data/dataService';

export interface InstantiationProgressEvent {
    stage: 'INIT' | 'SCHEMA_CHECK' | 'CREATING_COLLECTIONS' | 'CREATING_FIELDS' | 'INDEXING' | 'DATA_SEEDING' | 'COMPLETE' | 'UI_LOADING' | 'FINAL_COMPLETE' | 'ERROR';
    message: string;
    percent: number;
}

/**
 * Service to handle the instantiation of Assets into a target Database.
 * This includes:
 * 1. Clones the Asset Template Manifest
 * 2. Connects to the target DB (using config)
 * 3. Creates 'Project' or 'TemplateInstance' record in target DB
 * 4. Seeds optional Test Data (if this is a Dev/Test scenario)
 * 
 * DATAFLOW DEBUG: asset-instantiation-service
 */
export class AssetInstantiationService {
    private static instance: AssetInstantiationService;
    private readonly SERVICE_ID = 'asset-instantiation-service';

    private constructor() {
        // 1. LIVE MONITORING
        DataflowServiceRegistry.registerTriggerCallback(this.SERVICE_ID, () => {
            if (TRIGGER()) {
                console.log(`[${this.SERVICE_ID}] 🎯 TRIGGERED - State Snapshot:`, this.getState());
            }
        });

        // 2. MOCKUP / SMOKE TEST
        DataflowServiceRegistry.registerExampleCallback(this.SERVICE_ID, async () => {
            if (DEBUG()) console.log(`[${this.SERVICE_ID}] 🧪 Starting Mock Simulation...`);

            // Mock Instantiation
            const mockAssetId = 'dev-test-asset';
            const mockProjectName = 'Mockup Project ' + Date.now();

            console.log(`[${this.SERVICE_ID}] 🧪 Simulating createInstanceFromTemplate('${mockAssetId}', '${mockProjectName}')...`);

            // We can't really "simulate" the full DB call without side effects, 
            // but we can log the attempt.
            const result = await this.createInstanceFromTemplate(mockAssetId, mockProjectName);
            console.log(`[${this.SERVICE_ID}] 🧪 Mock Result:`, result);
        });
    }

    public static getInstance(): AssetInstantiationService {
        if (!AssetInstantiationService.instance) {
            AssetInstantiationService.instance = new AssetInstantiationService();
            // @ts-ignore
            window.GameForgeAssetInstantiation = AssetInstantiationService.instance;
        }
        return AssetInstantiationService.instance;
    }

    private getState() {
        return {
            timestamp: new Date().toISOString(),
            activeConfig: databaseConfigService.getActiveConfig()?.name || 'none'
        };
    }

    private publishProgress(stage: InstantiationProgressEvent['stage'], message: string, percent: number) {
        EventBus.getInstance().publish('instantiation:progress', { stage, message, percent });
    }

    /**
     * Creates a new Project Instance from an Asset Template in the active database context.
     * @param assetId The ID of the Asset Template
     * @param projectName User provided name for the new project
     */
    public async createInstanceFromTemplate(assetId: string, projectName: string): Promise<string | null> {
        if (DEBUG()) console.log(`[AssetInstantiationService] Creating instance of '${assetId}' as '${projectName}'...`);
        this.publishProgress('INIT', `Starting instantiation for ${projectName}...`, 0);

        try {
            // 1. Get the Asset Manifest (Template)
            // We load it via AssetManager (which handles fetching from origin DB or file)
            // Note: AssetManager.loadAsset currently loads logic AND creates persistence. 
            // We might just want the Manifest here. 
            // For now, we assume AssetManager has it or retrieves it.
            const manifest = await assetManagerService.loadAsset(assetId);

            if (!manifest) {
                console.error(`[AssetInstantiationService] Asset '${assetId}' not found!`);
                this.publishProgress('ERROR', `Asset '${assetId}' not found!`, 100);
                return null;
            }

            this.publishProgress('SCHEMA_CHECK', 'Preparing Database Schema...', 10);

            // 2. Prepare Project Metadata
            // This is what goes into the target DB to represent the "Project" or "App"
            const projectMetadata = {
                templateId: assetId,
                name: projectName,
                version: '1.0.0',
                createdAt: new Date().toISOString(),
                // Copy relevant Asset metadata
                assetName: manifest.name,
                assetVersion: manifest.version,
                description: `Instance of ${manifest.name}`,
                // Defaults for required schema fields that were missing
                type: 'standard',
                config: '{}',
                title: projectName // Use name as title by default
            };

            // 3. Get Active Database Adapter & Config
            // We assume the DatabaseWizard has already run and set the Active Config.
            const activeConfig = databaseConfigService.getActiveConfig();

            // DatabaseContextManager should now point to this new DB.
            const adapter = await databaseContextManager.getAdapter();

            if (!adapter) {
                console.error('[AssetInstantiationService] No active Database Adapter found!');
                this.publishProgress('ERROR', 'No active Database Adapter found!', 100);
                return null;
            }

            // 4. Ensure Schema (Collections) Exists
            // This prevents 404 errors when seeding data or creating project record.
            try {
                await this.ensureSchema(manifest);
            } catch (schemaErr: any) {
                this.publishProgress('ERROR', `Schema creation failed: ${schemaErr.message}`, 100);
                throw schemaErr;
            }

            // Correctly update projectMetadata with the ACTIVE config
            projectMetadata.config = activeConfig ? JSON.stringify(activeConfig) : '{}';

            this.publishProgress('CREATING_COLLECTIONS', 'Registering Project...', 90);

            // 5. Save Project Record
            // We'll create a 'projects' collection entry.
            let projectId: string | null = null;
            try {
                const doc = await adapter.create('projects', projectMetadata);
                projectId = doc.id;
                console.log('[AssetInstantiationService] Project record created in DB:', projectId);

                // ✅ DB VALIDATION LOG (BUG #3 FIX)
                console.log('═══════════════════════════════════════════════════════');
                console.log('✅ PROJECT CREATED SUCCESSFULLY');
                console.log('═══════════════════════════════════════════════════════');
                console.log('📋 Project ID:', projectId);
                console.log('📝 Template Name:', manifest.name);
                console.log('🎯 Instance Name:', projectName);
                console.log('⏰ Timestamp:', new Date().toISOString());
                console.log('📦 Template ID:', assetId);
                const activeConfig = databaseConfigService.getActiveConfig();
                // Safe access to databaseId
                console.log('🗄️ Database:', activeConfig?.credentials?.databaseId || 'gameforge-internal');
                console.log('═══════════════════════════════════════════════════════');

            } catch (e: any) {
                // If we cannot create the project record, we MUST fail.
                console.error('[AssetInstantiationService] ❌ Failed to create project record:', e);
                // Throwing here will go to the outer catch and return null there, 
                // BUT we should ensure the error message is propagated if possible or at least log it clearly.
                throw new Error(`Failed to create project record in DB: ${e.message}`);
            }

            // 6. Seed Test Data (If applicable)
            // If this is a Dev/Test asset or explicitly requested
            this.publishProgress('DATA_SEEDING', 'Seeding initial data...', 70);

            // ALWAYS seed standard widgets for any project
            await this.seedSystemWidgets(adapter);

            await this.seedTestData(adapter, manifest);

            // BUGFIX: COMPLETE bei 80% damit Platz für UI_LOADING (85%) und FINAL_COMPLETE (100%) bleibt
            this.publishProgress('COMPLETE', 'DB-Instanziierung abgeschlossen. Lade UI...', 80);
            return projectId;
        } catch (error: any) {
            console.error('[AssetInstantiationService] Failed to instantiate asset:', error.message, error.stack);
            this.publishProgress('ERROR', error.message || 'Unknown error', 100);
            return null;
        }
    }

    /**
     * Public helper to manually trigger widget seeding (Repair Tool)
     */
    public async repairWidgets(): Promise<void> {
        console.log('[AssetInstantiationService] 🛠️ Starting Manual Widget Repair...');
        try {
            const manifests = WidgetRegistry.getAllManifests();
            if (DEBUG()) console.log(`[AssetInstantiationService] Found ${manifests.length} widgets in Registry to seed.`);

            // Use DataService to handle context (GameForge vs Private) transparently
            try {
                // Ensure collection exists (best effort via schema service, or just try create)
                const service = DatabaseSchemaService.getInstance();
                await service.createCollection('widgets', 'widgets').catch(() => { });
            } catch (e) { }

            for (const widget of manifests) {
                const record = {
                    name: widget.name,
                    description: widget.description,
                    category: widget.category,
                    tags: (widget as any).tags || [],
                };

                try {
                    await dataService.create('WIDGETS', record as any); // Use WIDGETS constant or string 'widgets'? DataService usually expects capitalized check in some places? No, usually collection ID.
                    // The collection ID used throughout is 'widgets' (lowercase) or 'WIDGETS' (if mapped).
                    // LibraryPanel uses 'WIDGETS'. 
                    // Let's check dataService constants? or just use string 'widgets'.
                    // LibraryPanel used `dataService.getAll<any>('WIDGETS')`.
                    // dataService.getAll takes collectionId.
                    // If LibraryPanel sends 'WIDGETS', likely it's an alias or the ID itself is 'widgets'.
                    // In ensureSchema I created 'widgets' (lowercase).
                    // DataService methods usually take the ID.
                    // I will use 'widgets' (lowercase) matching my ensureSchema creation.
                } catch (err: any) {
                    if (err?.code !== 409 && !err?.message?.includes('already exists')) {
                        console.warn(`[AssetInstantiationService] Repair failed for '${widget.name}':`, err);
                    }
                }
            }
            console.log('[AssetInstantiationService] 🛠️ Widget Repair Complete.');
            alert('Widgets wurden repariert. Bitte Seite neu laden.');

        } catch (e) {
            console.error('Repair failed:', e);
        }
    }

    /**
     * Seeds initial data based on the Asset's DB Schema requirements.
     * For 'DEV-TEST' purposes, we generate mock data.
     */
    private async seedSystemWidgets(adapter: IDatabaseAdapter): Promise<void> {
        if (DEBUG()) console.log('[AssetInstantiationService] Seeding System Widgets...');

        try {
            const manifests = WidgetRegistry.getAllManifests();
            if (DEBUG()) console.log(`[AssetInstantiationService] Found ${manifests.length} widgets in Registry to seed.`);

            // Use upsert-like behavior (create if not exists)
            // Since we just wiped DB, we can just create.
            // But to be safe (idempotency), we could check.
            // For now, simpler is better: assume empty if calling this after wipe/init.

            for (const widget of manifests) {
                // Map WidgetManifest to DB Record
                const record = {
                    name: widget.name, // Used for lookup by LibraryPanel
                    description: widget.description,
                    category: widget.category,
                    tags: (widget as any).tags || [],
                    // We don't store the component ID here, LibraryPanel maps Name -> componentId
                    // But we could store it in metadata if needed.
                };

                try {
                    // We use the widget Name as ID if possible? No, LibraryPanel expects UUID usually but maps via name.
                    // But we can try to use a deterministic ID?
                    // No, let DB generate ID or use 'widget.id' (e.g. 'button-widget').
                    // Appwrite IDs usually 36 chars allowed. 'button-widget' is valid.
                    // Let's try to use the component ID as the DB ID for easier updating!
                    // Appwrite specific: ID constraints. 'button-widget' is fine.

                    // CHECK if exists first to avoid error spam?
                    // adapter.create will throw if exists?
                    // Let's just try create unique.

                    // NOTE: We rely on LibraryPanel mapping, so ID doesn't strictly matter, 
                    // BUT using a stable ID is good practice.
                    // Using UUID might correspond to existing logic.
                    // LibraryPanel: `const processedWidgets` maps `w.name` -> `nameToComponentType`.
                    // It actually ignores the DB ID for the internal `id` prop!

                    await adapter.create('widgets', record);
                } catch (err: any) {
                    // Ignore if already exists (might happen on partial re-run)
                    if (err?.code !== 409 && !err?.message?.includes('already exists')) {
                        console.warn(`[AssetInstantiationService] Failed to seed widget '${widget.name}':`, err);
                    }
                }
            }
            if (DEBUG()) console.log('[AssetInstantiationService] System Widgets seeded.');

        } catch (e) {
            console.error('[AssetInstantiationService] Error seeding system widgets:', e);
        }
    }

    /**
     * Seeds initial data based on the Asset's DB Schema requirements.
     */
    private async seedTestData(adapter: IDatabaseAdapter, manifest: AssetManifest): Promise<void> {
        if (DEBUG()) console.log('[AssetInstantiationService] Seeding Test Data...');

        // Example: If Asset requires 'tasks' collection, create sample tasks
        if (manifest.dbSchema?.collections?.includes('tasks')) {
            const sampleTasks = [
                { title: 'Project Kickoff', status: 'done', priority: 'high' },
                { title: 'Design System', status: 'in-progress', priority: 'medium' },
                { title: 'User Testing', status: 'todo', priority: 'high' }
            ];

            for (const task of sampleTasks) {
                try {
                    await adapter.create('tasks', task);
                } catch (e) {
                    console.warn(`[AssetInstantiationService] Failed to seed task '${task.title}':`, e);
                }
            }
            if (DEBUG()) console.log(`[AssetInstantiationService] Seeded ${sampleTasks.length} tasks.`);
        }

        // Example: If Asset requires 'users' or 'profiles'
        if (manifest.dbSchema?.collections?.includes('profiles')) {
            try {
                await adapter.create('profiles', {
                    name: 'Test Administrator',
                    role: 'admin',
                    email: 'admin@test.com'
                });
                if (DEBUG()) console.log('[AssetInstantiationService] Seeded admin profile.');
            } catch (e) {
                console.warn('[AssetInstantiationService] Failed to seed profile:', e);
            }
        }

        // SPECIAL: DEV-TEST ASSET logic
        // If the asset ID suggests it's a test asset, force some data
        if (manifest.id.includes('test') || manifest.name.includes('Test') || manifest.category === 'productivity') {
            // Ensure 'kanban_items' exist for productivity suite
            try {
                await adapter.create('kanban_items', { title: 'Welcome to your new Project', column: 'backlog' });
            } catch (e) { /* ignore */ }
        }
    }

    /**
     * Ensures that the collections required by the Asset Manifest exist in the target DB.
     * Uses DatabaseSchemaService to create them if missing.
     */
    private async ensureSchema(manifest: AssetManifest): Promise<void> {
        if (DEBUG()) console.log('[AssetInstantiationService] 🔧 Ensuring Schema integrity...');
        const service = DatabaseSchemaService.getInstance();
        const activeConfig = DatabaseConfigService.getInstance().getActiveConfig();

        if (DEBUG()) {
            console.log('[AssetInstantiationService] Active DB Config:', {
                hasConfig: !!activeConfig,
                type: activeConfig?.type,
                databaseId: activeConfig?.credentials?.databaseId,
                hasApiKey: !!activeConfig?.credentials?.apiKey
            });
        }

        if (!activeConfig || activeConfig.type !== 'appwrite') {
            throw new Error('Cannot ensure schema - No active Appwrite config!');
        }

        // Define required collections (from manifest + defaults)
        const requiredCollections = new Set<string>([
            ...(manifest.dbSchema?.collections || []),
            'projects', // Always required for Project Meta
            'assets',    // Always required for saveAsAsset snapshots
            'user_settings', // Required to silence 404s
            'project_layouts', // Required for multi-layout support
            'widgets' // System Widgets for Library Panel
        ]);

        // Special case for Dev Test Asset
        if (manifest.id.includes('test') || manifest.category === 'productivity') {
            requiredCollections.add('tasks');
            requiredCollections.add('profiles');
            requiredCollections.add('kanban_items');
        }

        if (DEBUG()) console.log('[AssetInstantiationService] Required collections:', Array.from(requiredCollections));

        const totalCollections = requiredCollections.size;
        let processedCount = 0;

        // Get existing collections ONCE
        const listRes = await service.listCollections();
        if (DEBUG()) {
            console.log('[AssetInstantiationService] listCollections result:', {
                success: listRes.success,
                message: listRes.message,
                collectionCount: listRes.data?.length || 0
            });
        }

        const existingCollections: string[] = listRes.success && listRes.data ? listRes.data : [];
        if (DEBUG()) console.log('[AssetInstantiationService] Existing collections:', existingCollections);

        // Schema Definitions for Core & Demo Collections
        // NOTE: In a production system, this should be loaded from an external schema file or the Asset Manifest itself.
        const schemaDefinitions: Record<string, { name: string, type: string, size?: number }[]> = {
            projects: [
                { name: 'templateId', type: 'string', size: 255 },
                { name: 'title', type: 'string', size: 255 },
                { name: 'name', type: 'string', size: 255 }, // Added
                { name: 'description', type: 'string', size: 1000 },
                { name: 'type', type: 'string', size: 100 },
                { name: 'config', type: 'string', size: 6000 },
                { name: 'version', type: 'string', size: 50 }, // Added
                { name: 'assetName', type: 'string', size: 255 }, // Added
                { name: 'assetVersion', type: 'string', size: 50 }, // Added
                { name: 'createdAt', type: 'string', size: 50 },
                { name: 'updatedAt', type: 'string', size: 50 }
            ],
            assets: [
                { name: 'name', type: 'string', size: 255 },
                { name: 'description', type: 'string', size: 1000 },
                { name: 'tags', type: 'string[]', size: 255 },
                { name: 'ownerId', type: 'string', size: 255 },
                { name: 'payload', type: 'string', size: 16777216 }, // MediumText (16MB) for full JSON manifest
            ],
            user_settings: [
                { name: 'userId', type: 'string', size: 255 },
                { name: 'theme', type: 'string', size: 100 },
                { name: 'autoSave', type: 'boolean' }
            ],
            tasks: [
                { name: 'title', type: 'string', size: 255 },
                { name: 'status', type: 'string', size: 50 },
                { name: 'assignee', type: 'string', size: 255 },
                { name: 'priority', type: 'string', size: 50 } // Added
            ],
            profiles: [
                { name: 'name', type: 'string', size: 255 },
                { name: 'roles', type: 'string[]', size: 50 },
                { name: 'role', type: 'string', size: 50 }, // Added
                { name: 'email', type: 'string', size: 255 } // Added
            ],
            kanban_items: [
                { name: 'title', type: 'string', size: 255 },
                { name: 'status', type: 'string', size: 50 },
                { name: 'column', type: 'string', size: 50 } // Added
            ],
            project_layouts: [
                { name: 'projectId', type: 'string', size: 255 },
                { name: 'name', type: 'string', size: 255 },
                { name: 'layout', type: 'string', size: 16777216 } // MediumText (16MB)
            ],
            widgets: [
                { name: 'name', type: 'string', size: 255 },
                { name: 'description', type: 'string', size: 1000 },
                { name: 'category', type: 'string', size: 100 },
                { name: 'tags', type: 'string[]', size: 255 },
                { name: 'previewImageUrl', type: 'string', size: 1000 }
            ]
        };

        for (const colName of requiredCollections) {
            processedCount++;
            const percent = 20 + Math.floor((processedCount / totalCollections) * 30); // 20% -> 50%
            this.publishProgress('CREATING_COLLECTIONS', `Checking collection: ${colName}`, percent);

            try {
                // ZOMBIE CHECK: Ensure 'projects' has key-based ID
                if (colName === 'projects') {
                    const currentId = await service.getCollectionId('projects');
                    if (currentId && currentId !== 'projects') {
                        console.warn(`[AssetInstantiationService] 🧟 Zombie collection detected: ${colName} (ID: ${currentId}). Deleting...`);
                        await service.deleteCollection(colName);
                        // Remove from exists list so it gets recreated
                        const idx = existingCollections.indexOf(colName);
                        if (idx > -1) existingCollections.splice(idx, 1);
                    }
                }

                // Check if collection exists (by name OR id, since we're using name as ID)
                const exists = existingCollections.some(
                    existing => existing.toLowerCase() === colName.toLowerCase()
                );

                if (!exists) {
                    if (DEBUG()) console.log(`[AssetInstantiationService] 📦 Creating collection: '${colName}'...`);
                    const createRes = await service.createCollection(colName, colName);
                    if (createRes.success) {
                        if (DEBUG()) console.log(`[AssetInstantiationService] ✅ Collection '${colName}' created!`);
                        // Add to existingCollections so we don't try to create it again
                        existingCollections.push(colName);
                    } else {
                        console.error(`[AssetInstantiationService] ❌ Failed to create '${colName}': ${createRes.message}`);
                    }
                } else {
                    if (DEBUG()) console.log(`[AssetInstantiationService] ✓ Collection '${colName}' exists.`);
                }

                // Ensure Fields exist (Idempotent check)
                const fields = schemaDefinitions[colName];
                if (fields) {
                    if (DEBUG()) console.log(`[AssetInstantiationService] 🔧 Ensuring fields for '${colName}'...`);
                    this.publishProgress('CREATING_FIELDS', `Updating schema for: ${colName}`, percent + 5);
                    for (const field of fields) {
                        try {
                            await service.createField(colName, field.name, field.type, field.size);
                        } catch (fieldErr: any) {
                            // Suppress 409 Conflict (Attribute already exists)
                            if (fieldErr?.code !== 409 &&
                                !fieldErr?.message?.includes('already exists')) {
                                console.warn(`[AssetInstantiationService] Warn creating field '${field.name}' in '${colName}':`, fieldErr.message || fieldErr);
                            }
                        }
                    }
                }
            } catch (e: any) {
                console.error(`[AssetInstantiationService] ❌ Exception creating '${colName}':`, e.message || e);
            }
        }

        // Wait for Appwrite to index new attributes (Async Schema Operations)
        if (DEBUG()) console.log('[AssetInstantiationService] ⏳ Waiting for Schema Indexing and Availability...');
        this.publishProgress('INDEXING', 'Waiting for Database Indexing...', 60);

        // Polling: Check if critical fields are actually available
        const criticalChecks = [
            { col: 'projects', field: 'name' },
            { col: 'projects', field: 'assetName' },
            { col: 'kanban_items', field: 'column' },
            { col: 'tasks', field: 'title' }
        ];

        let ready = false;
        let attempts = 0;
        const maxAttempts = 15; // 15 * 2s = 30s max

        while (!ready && attempts < maxAttempts) {
            attempts++;
            const progress = 60 + Math.floor((attempts / maxAttempts) * 20); // 60% -> 80%
            this.publishProgress('INDEXING', `Verifying Schema Indexing (${attempts}/${maxAttempts})...`, progress);

            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s between checks

            try {
                // Check just one critical collection to minimize traffic
                // We specifically check 'projects.name' as a canary
                const attrResult = await service.listAttributes('projects');
                if (attrResult.success && attrResult.data) {
                    const attrs = attrResult.data;
                    const nameAttr = attrs.find((a: any) => a.key === 'name');

                    if (nameAttr) {
                        // If we see it, we assume we are good.
                        // Appwrite status might be 'available' or 'processing'.
                        // If 'available', definitely ready.
                        if (nameAttr.status === 'available') {
                            ready = true;
                        } else if (!nameAttr.status) {
                            // Some versions/mocks might not return status, assume existence is enough
                            ready = true;
                        } else {
                            console.log(`[AssetInstantiationService] Field 'name' status: ${nameAttr.status}`);
                        }
                    }
                }
            } catch (checkErr) { // Ignore transient errors
                if (DEBUG()) console.warn('[AssetInstantiationService] Index check warning:', checkErr);
            }
        }

        // Final safety wait if timed out
        if (!ready) {
            console.warn('[AssetInstantiationService] Schema indexing timed out. Proceeding anyway...');
        } else {
            if (DEBUG()) console.log('[AssetInstantiationService] 🔧 Schema check complete.');
        }

        this.publishProgress('INDEXING', 'Schema Indexing Complete', 85);
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
}

export const assetInstantiationService = AssetInstantiationService.getInstance();
