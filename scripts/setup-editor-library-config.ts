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
const COLLECTION_ID = 'editor_library_config';

async function setupEditorLibraryConfig() {
    console.log('🔧 Setting up editor_library_config collection...\n');

    try {
        // Check if collection already exists
        try {
            const existingCollection = await databases.getCollection(DATABASE_ID, COLLECTION_ID);
            console.log(`✅ Collection "${COLLECTION_ID}" already exists (ID: ${existingCollection.$id})`);
            console.log('   No changes needed.\n');
            return;
        } catch (err: any) {
            if (err.code !== 404) {
                throw err; // Re-throw if it's not a "not found" error
            }
            // Collection doesn't exist, proceed to create
            console.log(`📝 Collection "${COLLECTION_ID}" not found, creating...\n`);
        }

        // Create the collection
        const collection = await databases.createCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'Editor Library Config',
            [
                'read("any")',     // Everyone can read (guests + users)
                'create("users")', // Authenticated users can create
                'update("users")', // Authenticated users can update
                'delete("users")'  // Authenticated users can delete
            ], // permissions
            false, // documentSecurity
            true // enabled
        );

        console.log(`✅ Collection created: ${collection.$id}\n`);

        // Add categoryName attribute (string, required)
        console.log('📝 Adding attribute: categoryName (string, required, size: 255)');
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'categoryName',
            255,
            true // required
        );
        console.log('✅ Attribute "categoryName" created\n');

        // Add visibleInEditors attribute (string array, required)
        console.log('📝 Adding attribute: visibleInEditors (string[], required, size: 50 per item)');
        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'visibleInEditors',
            50,
            true, // required
            undefined, // default
            true // array
        );
        console.log('✅ Attribute "visibleInEditors" created\n');

        // Wait for attributes to be available
        console.log('⏳ Waiting 3 seconds for attributes to be available...');
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Create index on categoryName
        console.log('📝 Creating index: by_category on categoryName');
        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_category',
            'key', // type
            ['categoryName'],
            ['ASC']
        );
        console.log('✅ Index "by_category" created\n');

        console.log('🎉 Setup complete! Collection "editor_library_config" is ready.');
        console.log('\n📋 Schema Summary:');
        console.log('   - categoryName: string (required, indexed)');
        console.log('   - visibleInEditors: string[] (required)');
        console.log('\n💡 You can now use the category filter feature in the Library Panel.');

    } catch (error: any) {
        console.error('❌ Error during setup:', error.message);
        if (error.response) {
            console.error('   Response:', error.response);
        }
        process.exit(1);
    }
}

setupEditorLibraryConfig();
