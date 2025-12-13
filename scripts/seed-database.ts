import { Client, Databases, ID, Permission, Role } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// --- Setup ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const GAMEFORGE_DB_ID = 'gameforge-db';

/**
 * Seeds the 'users' collection.
 * Maps the old 'roles' array to the new 'labels' attribute.
 */
async function seedUsers(databases: Databases, seedData: any) {
    const collectionId = 'users';
    console.log(`\n--- Seeding ${collectionId} ---`);
    if (!seedData.users || seedData.users.length === 0) {
        console.log('No user data to seed.');
        return;
    }
    // Delete all existing users before seeding
    try {
        const { documents } = await databases.listDocuments(GAMEFORGE_DB_ID, collectionId);
        for (const doc of documents) {
            await databases.deleteDocument(GAMEFORGE_DB_ID, collectionId, doc.$id);
            console.log(`  - Deleted existing user: ${(doc as any).email || 'N/A'} (ID: ${doc.$id})`);
        }
    } catch (err: any) {
        console.log('No existing users to delete or error during deletion:', err.message || err);
    }
    for (const user of seedData.users) {
        const documentId = user.id.toString();
        const userData = {
            email: user.email,
            passwordHash: `hashed_${user.password}`,
            labels: user.roles,
        };
        await databases.createDocument(GAMEFORGE_DB_ID, collectionId, documentId, userData, [Permission.read(Role.any()), Permission.write(Role.user(documentId))]);
        console.log(`  - Created user: ${user.email} (ID: ${documentId})`);
    }
    console.log(`--- ${collectionId} seeded successfully ---`);
}

/**
 * Seeds 'projects' and their related 'project_layouts'.
 */
async function seedProjectsAndLayouts(databases: Databases, seedData: any) {
    const projectsCollectionId = 'projects';
    const layoutsCollectionId = 'project_layouts';
    console.log(`\n--- Seeding ${projectsCollectionId} and ${layoutsCollectionId} ---`);

    if (!seedData.projects || seedData.projects.length === 0) {
        console.log('No project data to seed.');
        return;
    }

    for (const project of seedData.projects) {
        const projectData = {
            name: project.metadata.projectName,
            assetId: 'default-asset', // Placeholder
            ownerId: '1', // Default to admin user
        };
        // Check if project already exists
        let newProject: any;
        try {
            newProject = await databases.getDocument(GAMEFORGE_DB_ID, projectsCollectionId, project.id);
            console.log(`  - Project already exists: ${newProject.$id}, skipping creation.`);
        } catch (err) {
            newProject = await databases.createDocument(GAMEFORGE_DB_ID, projectsCollectionId, project.id, projectData, [Permission.read(Role.user('1')), Permission.write(Role.user('1'))]); // Added write permission for owner
            console.log(`  - Created project: ${newProject.name} (ID: ${newProject.$id})`);
        }

        for (const layoutKey in project.layouts) {
            const layoutData = {
                projectId: newProject.$id,
                name: layoutKey,
                layout: JSON.stringify(project.layouts[layoutKey].uiState || []),
            };
            await databases.createDocument(GAMEFORGE_DB_ID, layoutsCollectionId, ID.unique(), layoutData, [Permission.read(Role.user('1')), Permission.write(Role.user('1'))]); // Added write permission for owner
            console.log(`    - Created layout: '${layoutKey}' for project ${newProject.$id}`);
        }
    }
    console.log(`--- Projects and layouts seeded successfully ---`);
}

/**
 * A generic seeder for simple collections that reads from the seed file.
 * Handles the consolidation of config properties.
 */
async function seedGenericCollection(databases: Databases, seedData: any, collectionName: string, collectionId: string) {
    console.log(`\n--- Seeding ${collectionName} ---`);
    const data = seedData[collectionName];
    if (!data || data.length === 0) {
        console.log(`No data to seed for ${collectionName}.`);
        return;
    }

    for (const item of data) {
        const documentId = item.id || ID.unique();
        // Remove 'id' from item
        const { id, ...itemData } = item;
        let dataToCreate: Record<string, any> = itemData;

        // Consolidate config fields for specific collections
        if (['widgets', 'nodes'].includes(collectionName)) {
            const { properties, styles, inputPorts, outputPorts, ports, ...rest } = itemData;
            dataToCreate = { ...rest, config: JSON.stringify({ properties, styles, inputPorts, outputPorts, ports }) };
        }
        // Special handling for 'modules' collection
        if (collectionName === 'modules') {
            const { configSchema, providedServices, providedWidgets, ...rest } = itemData;
            dataToCreate = {
                ...rest,
                config: JSON.stringify({ configSchema, providedServices, providedWidgets })
            };
        }
        // Special handling for 'functions' collection: stringify nodes and styles to match schema
        if (collectionName === 'functions') {
            const { nodes, styles, ...rest } = itemData;
            dataToCreate = {
                ...rest,
                nodes: nodes ? JSON.stringify(nodes) : undefined,
                styles: styles ? JSON.stringify(styles) : undefined
            };
        }
        // Special handling for 'components' collection: stringify properties to match schema
        if (collectionName === 'components') {
            const { properties, ...rest } = itemData;
            dataToCreate = {
                ...rest,
                properties: properties ? JSON.stringify(properties) : undefined
            };
        }
        // Explicitly remove 'id' if it somehow made its way into dataToCreate
        if (dataToCreate.id !== undefined) {
            const { id, ...restOfData } = dataToCreate;
            dataToCreate = restOfData;
        }
        try {
            // Check if document exists
            if (documentId) {
                await databases.getDocument(GAMEFORGE_DB_ID, collectionId, documentId);
                console.log(`  - Item already exists in ${collectionName} with ID ${documentId}, skipping.`);
            } else {
                const created = await databases.createDocument(GAMEFORGE_DB_ID, collectionId, ID.unique(), dataToCreate, [Permission.read(Role.any()), Permission.write(Role.users())]);
                console.log(`  - Created item in ${collectionName} with ID ${created.$id}`);
            }
        } catch (err) {
            // If getDocument failed because document doesn't exist, create it
            try {
                const created = await databases.createDocument(GAMEFORGE_DB_ID, collectionId, documentId || ID.unique(), dataToCreate, [Permission.read(Role.any()), Permission.write(Role.users())]);
                console.log(`  - Created item in ${collectionName} with ID ${created.$id}`);
            } catch (createErr) {
                console.error(`Failed to create item in ${collectionName} with ID ${documentId}:`, createErr);
            }
        }
    }
    console.log(`--- ${collectionName} seeded successfully ---`);
}


/**
 * Seeds the 'assets' collection with predefined assets.
 * These are inferred from project and widget data.
 * NOTE: Only uses fields that exist in current Appwrite schema: name, description, tags, ownerId
 */
async function seedAssets(databases: Databases) {
    const collectionId = 'assets';
    console.log(`\n--- Seeding ${collectionId} ---`);
    
    // Only use fields that exist in the current schema: name, description, tags, ownerId
    const assetsToCreate = [
        { 
            id: 'default-asset', 
            name: 'Default Asset', 
            description: 'A generic asset for projects without a specific module.', 
            tags: ['utility', 'v1.0.0'], 
            ownerId: '1'
        },
        { 
            id: 'selforganisation', 
            name: 'Self Organisation', 
            description: 'Complete productivity suite with task management, kanban board, and status tracking widgets. Includes workflow nodes for task automation.', 
            tags: ['productivity', 'tasks', 'kanban', 'management', 'v1.0.0'], 
            ownerId: '1'
        }
    ];

    for (const asset of assetsToCreate) {
        const documentId = asset.id;
        // Remove 'id' from asset data
        const { id, ...assetData } = asset;
        try {
            // Check if document already exists
            await databases.getDocument(GAMEFORGE_DB_ID, collectionId, documentId);
            console.log(`  - Asset already exists: ${asset.name} (ID: ${documentId}), skipping.`);
        } catch (err) {
            // Not found -> create
            await databases.createDocument(GAMEFORGE_DB_ID, collectionId, documentId, assetData, [Permission.read(Role.any()), Permission.write(Role.user('1'))]);
            console.log(`  - Created asset: ${asset.name} (ID: ${documentId})`);
        }
    }
    console.log(`--- ${collectionId} seeded successfully ---`);
}

/**
 * Main execution function.
 */
async function runSeeding() {
    console.log('--- Starting Database Seeding ---');
    const client = new Client()
        .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
        .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
        .setKey(process.env.VITE_APPWRITE_API_KEY!);

    const databases = new Databases(client);

    try {
        const seedFilePath = path.resolve(__dirname, '../src/core/data/db-seed.json');
        const seedData = JSON.parse(fs.readFileSync(seedFilePath, 'utf-8'));
        console.log('Seed data loaded successfully.');

    await seedAssets(databases); // Seed assets first, as projects/widgets depend on them
    // Skipping seeding users to avoid environment-specific duplicate ID issues
    // await seedUsers(databases, seedData);
        await seedProjectsAndLayouts(databases, seedData);
        await seedGenericCollection(databases, seedData, 'widgets', 'widgets');
        await seedGenericCollection(databases, seedData, 'entityTemplates', 'entityTemplates');
        await seedGenericCollection(databases, seedData, 'nodes', 'nodes');
        await seedGenericCollection(databases, seedData, 'components', 'components');
        await seedGenericCollection(databases, seedData, 'functions', 'functions'); // Seed functions
        await seedGenericCollection(databases, seedData, 'modules', 'modules');     // Seed modules
        await seedGenericCollection(databases, seedData, 'tasks', 'tasks');         // Seed tasks

        console.log('\n--- Database Seeding Completed Successfully ---');
    } catch (error) {
        console.error('Error during database seeding:');
        console.error(error);
        process.exit(1);
    }
}

runSeeding();