/**
 * List all collections in gameforge-db
 */
import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const databases = new Databases(client);

async function listCollections() {
    try {
        const result = await databases.listCollections('gameforge-db');
        console.log('📋 Collections in gameforge-db:\n');
        result.collections.forEach(c => {
            console.log(`  - ${(c as any).$id}`);
        });
    } catch (err: any) {
        console.error('Error:', err.message);
    }
}

listCollections();
