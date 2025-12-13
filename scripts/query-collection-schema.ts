/**
 * Query Collection Schema
 * Zeigt alle Attribute einer Collection
 */
import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const databases = new Databases(client);

async function getSchema() {
    const collectionId = process.argv[2] || 'asset_registry';
    try {
        const col = await databases.getCollection('gameforge-db', collectionId);
        console.log(`📋 Collection: ${collectionId}\n`);
        console.log('Attributes:');
        (col.attributes as any[]).forEach((attr: any) => {
            console.log(`  - ${attr.key}: ${attr.type} ${attr.required ? '(REQUIRED)' : '(optional)'}`);
        });
    } catch (err: any) {
        console.error('Error:', err.message);
    }
}

getSchema();
