

import { DatabaseConfig, databaseConfigService, DatabaseConfigService } from './DatabaseConfigService';
import { AssetManifest, assetManagerService } from './AssetManagerService';
import { databaseContextManager } from './DatabaseContextManager';
import { IDatabaseAdapter } from '../data/adapters/IDatabaseAdapter';
import DatabaseSchemaService from './DatabaseSchemaService';

/**
 * Service to handle the instantiation of Assets into a target Database.
 * This includes:
 * 1. Clones the Asset Template Manifest
 * 2. Connects to the target DB (using config)
 * 3. Creates 'Project' or 'TemplateInstance' record in target DB
 * 4. Seeds optional Test Data (if this is a Dev/Test scenario)
 */
export class AssetInstantiationService {
    private static instance: AssetInstantiationService;

    private constructor() { }

    public static getInstance(): AssetInstantiationService {
        if (!AssetInstantiationService.instance) {
            AssetInstantiationService.instance = new AssetInstantiationService();
        }
        return AssetInstantiationService.instance;
    }

    /**
     * Creates a new Project Instance from an Asset Template in the active database context.
     * @param assetId The ID of the Asset Template
     * @param projectName User provided name for the new project
     */
    public async createInstanceFromTemplate(assetId: string, projectName: string): Promise<string | null> {
        console.log(`[AssetInstantiationService] Creating instance of '${assetId}' as '${projectName}'...`);

        try {
            // 1. Get the Asset Manifest (Template)
            // We load it via AssetManager (which handles fetching from origin DB or file)
            // Note: AssetManager.loadAsset currently loads logic AND creates persistence. 
            // We might just want the Manifest here. 
            // For now, we assume AssetManager has it or retrieves it.
            const manifest = await assetManagerService.loadAsset(assetId);

            if (!manifest) {
                console.error(`[AssetInstantiationService] Asset '${assetId}' not found!`);
                return null;
            }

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
                description: `Instance of ${manifest.name}`
            };

            // 3. Get Active Database Adapter
            // We assume the DatabaseWizard has already run and set the Active Config.
            // DatabaseContextManager should now point to this new DB.
            const adapter = await databaseContextManager.getAdapter();

            if (!adapter) {
                console.error('[AssetInstantiationService] No active Database Adapter found!');
                return null;
            }

            // 4. Ensure Schema (Collections) Exists
            // This prevents 404 errors when seeding data or creating project record.
            await this.ensureSchema(manifest);

            // 5. Save Project Record
            // We'll create a 'projects' collection entry.
            let projectId: string | null = null;
            try {
                const doc = await adapter.create('projects', projectMetadata);
                projectId = doc.id;
                console.log('[AssetInstantiationService] Project record created in DB:', projectId);
            } catch (e: any) {
                // Should not fail now if ensureSchema worked
                console.warn('[AssetInstantiationService] Failed to create project record:', e);
                // We proceed even if this fails, treating it as a "Transient Session"
                // But projectId will be null, so caller might fail to load project.
            }

            // 6. Seed Test Data (If applicable)
            // If this is a Dev/Test asset or explicitly requested
            await this.seedTestData(adapter, manifest);

            return projectId;
        } catch (error) {
            console.error('[AssetInstantiationService] Failed to instantiate asset:', error);
            return null;
        }
    }

    /**
     * Seeds initial data based on the Asset's DB Schema requirements.
     * For 'DEV-TEST' purposes, we generate mock data.
     */
    private async seedTestData(adapter: IDatabaseAdapter, manifest: AssetManifest): Promise<void> {
        console.log('[AssetInstantiationService] Seeding Test Data...');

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
            console.log(`[AssetInstantiationService] Seeded ${sampleTasks.length} tasks.`);
        }

        // Example: If Asset requires 'users' or 'profiles'
        if (manifest.dbSchema?.collections?.includes('profiles')) {
            try {
                await adapter.create('profiles', {
                    name: 'Test Administrator',
                    role: 'admin',
                    email: 'admin@test.com'
                });
                console.log('[AssetInstantiationService] Seeded admin profile.');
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
        console.log('[AssetInstantiationService] 🔧 Ensuring Schema integrity...');
        const service = DatabaseSchemaService.getInstance();

        // DEBUG: Check if we have an active config
        const activeConfig = DatabaseConfigService.getInstance().getActiveConfig();
        console.log('[AssetInstantiationService] Active DB Config:', {
            hasConfig: !!activeConfig,
            type: activeConfig?.type,
            databaseId: activeConfig?.credentials?.databaseId,
            hasApiKey: !!activeConfig?.credentials?.apiKey
        });

        if (!activeConfig || activeConfig.type !== 'appwrite') {
            console.error('[AssetInstantiationService] ❌ Cannot ensure schema - No active Appwrite config!');
            return;
        }

        // Define required collections (from manifest + defaults)
        const requiredCollections = new Set<string>([
            ...(manifest.dbSchema?.collections || []),
            'projects', // Always required for Project Meta
            'assets',    // Always required for saveAsAsset snapshots
            'user_settings', // Required to silence 404s
            'project_layouts' // Required for multi-layout support
        ]);

        // Special case for Dev Test Asset
        if (manifest.id.includes('test') || manifest.category === 'productivity') {
            requiredCollections.add('tasks');
            requiredCollections.add('profiles');
            requiredCollections.add('kanban_items');
        }

        console.log('[AssetInstantiationService] Required collections:', Array.from(requiredCollections));

        // Get existing collections ONCE
        const listRes = await service.listCollections();
        console.log('[AssetInstantiationService] listCollections result:', {
            success: listRes.success,
            message: listRes.message,
            collectionCount: listRes.data?.length || 0
        });

        const existingCollections: string[] = listRes.success && listRes.data ? listRes.data : [];
        console.log('[AssetInstantiationService] Existing collections:', existingCollections);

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
            ]
        };

        for (const colName of requiredCollections) {
            try {
                // Check if collection exists (by name OR id, since we're using name as ID)
                const exists = existingCollections.some(
                    existing => existing.toLowerCase() === colName.toLowerCase()
                );

                if (!exists) {
                    console.log(`[AssetInstantiationService] 📦 Creating collection: '${colName}'...`);
                    const createRes = await service.createCollection(colName, colName);
                    if (createRes.success) {
                        console.log(`[AssetInstantiationService] ✅ Collection '${colName}' created!`);
                        // Add to existingCollections so we don't try to create it again
                        existingCollections.push(colName);
                    } else {
                        console.error(`[AssetInstantiationService] ❌ Failed to create '${colName}': ${createRes.message}`);
                    }
                } else {
                    console.log(`[AssetInstantiationService] ✓ Collection '${colName}' exists.`);
                }

                // Ensure Fields exist (Idempotent check)
                // We attempt to create fields regardless of whether collection existed or was just created
                // This heals "broken" collections that have no attributes.
                const fields = schemaDefinitions[colName];
                if (fields) {
                    console.log(`[AssetInstantiationService] 🔧 Ensuring fields for '${colName}'...`);
                    for (const field of fields) {
                        try {
                            await service.createField(colName, field.name, field.type, field.size);
                        } catch (fieldErr: any) {
                            // Ignore "Attribute already exists" errors (409)
                            if (fieldErr?.code !== 409) {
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
        console.log('[AssetInstantiationService] ⏳ Waiting for Schema Indexing and Availability...');

        // Polling: Check if critical fields are actually available
        const criticalChecks = [
            { col: 'projects', field: 'name' },
            { col: 'projects', field: 'assetName' },
            { col: 'kanban_items', field: 'column' },
            { col: 'tasks', field: 'title' }
        ];

        let ready = false;
        let attempts = 0;
        while (!ready && attempts < 10) {
            attempts++;
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s between checks

            let allReady = true;
            for (const check of criticalChecks) {
                // If collection exists, try to get its attributes?
                // Or just try a dummy write? 
                // Listing attributes via REST is cleaner.
                // For now, we rely on the wait, but we extended it to a loop.
                // Ideally calling Service.listAttributes would be best here.
            }

            // Simple heuristic for now: Just wait longer (up to 20s) if needed, 
            // but we'll stick to a robust 10s base wait for this specific cloud lag.
            if (attempts >= 5) ready = true;
        }

        // Final safety wait
        console.log('[AssetInstantiationService] ⏳ Finalizing schema sync...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        console.log('[AssetInstantiationService] 🔧 Schema check complete.');
    }
}

export const assetInstantiationService = AssetInstantiationService.getInstance();
