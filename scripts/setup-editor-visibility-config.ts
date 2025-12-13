import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || process.env.APPWRITE_ENDPOINT || 'http://localhost/v1';
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || process.env.APPWRITE_PROJECT_ID;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY || process.env.APPWRITE_API_KEY;

if (!APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
    console.error('❌ Missing Appwrite variables. Required: VITE_APPWRITE_PUBLIC_ENDPOINT, VITE_APPWRITE_PROJECT_ID, VITE_APPWRITE_API_KEY');
    process.exit(1);
}

const client = new Client();
const databases = new Databases(client);

client
    .setEndpoint(APPWRITE_ENDPOINT)
    .setProject(APPWRITE_PROJECT_ID)
    .setKey(APPWRITE_API_KEY);

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'editor_visibility_config';

async function setupEditorVisibilityConfig() {
    console.log('� Setting up editor_visibility_config collection...\n');

    try {
        // Check if collection already exists
        try {
            const existingCollection = await databases.getCollection(DATABASE_ID, COLLECTION_ID);
            console.log(`✅ Collection "${COLLECTION_ID}" already exists (ID: ${existingCollection.$id})`);
            console.log('   No changes needed.\n');
            return;
        } catch (err: any) {
            if (err.code !== 404) {
                throw err;
            }
            console.log(`📝 Collection "${COLLECTION_ID}" not found, creating...\n`);
        }

        // Create the collection
        const collection = await databases.createCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'Editor Visibility Config',
            [
                'read("any")',
                'create("users")',
                'update("users")',
                'delete("users")'
            ],
            false,
            true
        );

        console.log(`✅ Collection created: ${collection.$id}\n`);

        // Add roleName attribute (string, required)
        console.log('📝 Adding attribute: roleName (string, required, size: 50)');
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'roleName',
            50,
            true
        );
        console.log('✅ Attribute "roleName" created\n');

        // Add visibleEditors attribute (string array, required)
        console.log('📝 Adding attribute: visibleEditors (string[], required, size: 50 per item)');
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'visibleEditors',
            50,
            true,
            undefined,
            true
        );
        console.log('✅ Attribute "visibleEditors" created\n');

        // Wait for attributes to be available
        console.log('⏳ Waiting 3 seconds for attributes to be available...');
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Create index on roleName
        console.log('📝 Creating index: by_role on roleName');
        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_role',
            'key',
            ['roleName'],
            ['ASC']
        );
        console.log('✅ Index "by_role" created\n');

        console.log('🎉 Setup complete! Collection "editor_visibility_config" is ready.');
        console.log('\n📋 Schema Summary:');
        console.log('   - roleName: string (required, indexed)');
        console.log('   - visibleEditors: string[] (required)');
        console.log('\n💡 You can now use role-based editor visibility management.');

    } catch (error: any) {
        console.error('❌ Error during setup:', error.message);
        if (error.response) {
            console.error('   Response:', error.response);
        }
        process.exit(1);
    }
}

setupEditorVisibilityConfig();
