import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || process.env.APPWRITE_ENDPOINT || 'http://localhost/v1';
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID || process.env.APPWRITE_PROJECT_ID;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY || process.env.APPWRITE_API_KEY;

if (!APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
    console.error('❌ Missing Appwrite variables.');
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

async function updatePermissions() {
    console.log('🔧 Updating permissions for editor_library_config collection...\n');

    try {
        await databases.updateCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'Editor Library Config',
            [
                'read("any")',     // Everyone can read (guests + users)
                'create("users")', // Authenticated users can create
                'update("users")', // Authenticated users can update
                'delete("users")'  // Authenticated users can delete
            ],
            false, // documentSecurity
            true   // enabled
        );

        console.log('✅ Permissions updated successfully!\n');
        console.log('📋 Permissions:');
        console.log('   - read: any (guests + authenticated users)');
        console.log('   - create/update/delete: users (authenticated only)');
        console.log('\n💡 All users can read, but only authenticated users can modify configs.');

    } catch (error: any) {
        console.error('❌ Error updating permissions:', error.message);
        if (error.response) {
            console.error('   Response:', error.response);
        }
        process.exit(1);
    }
}

updatePermissions();
