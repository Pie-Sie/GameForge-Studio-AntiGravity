import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = (process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1').trim();
const APPWRITE_PROJECT_ID = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const APPWRITE_API_KEY = (process.env.VITE_APPWRITE_API_KEY || '').trim();

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'user_settings';

async function deleteUserSettingsCollection() {
    console.log('🗑️  Deleting user_settings collection...\n');

    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    try {
        await databases.deleteCollection(DATABASE_ID, COLLECTION_ID);
        console.log('✅ Collection deleted successfully!');
    } catch (error) {
        console.error('❌ Error deleting collection:', error.message);
        if (error.code === 404) {
            console.log('Collection does not exist.');
        }
    }
}

deleteUserSettingsCollection();
