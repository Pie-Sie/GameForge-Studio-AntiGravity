/**
 * Query Asset Registry Collection
 * Für SELF_VALIDATION_PROTOCOL Phase 4: Database Validation
 * 
 * Usage: npx ts-node scripts/query-asset-registry.ts
 */
import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';

dotenv.config();

const APPWRITE_ENDPOINT = process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!;
const APPWRITE_PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID!;
const APPWRITE_API_KEY = process.env.VITE_APPWRITE_API_KEY!;
const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'asset_registry';

async function queryAssetRegistry() {
    const client = new Client()
        .setEndpoint(APPWRITE_ENDPOINT)
        .setProject(APPWRITE_PROJECT_ID)
        .setKey(APPWRITE_API_KEY);

    const databases = new Databases(client);

    console.log('🗃️ === ASSET_REGISTRY Collection Query ===\n');

    try {
        const response = await databases.listDocuments(DATABASE_ID, COLLECTION_ID);
        
        console.log(`📊 Total documents: ${response.total}\n`);
        
        if (response.total === 0) {
            console.log('⚠️ No assets found in asset_registry collection.');
            console.log('   This is expected if no custom assets have been saved via saveAsAsset() yet.\n');
        } else {
            console.log('📋 Documents:\n');
            response.documents.forEach((doc: any, index) => {
                console.log(`${index + 1}. ${doc.name || doc.$id}`);
                console.log(`   ID: ${doc.$id}`);
                console.log(`   Category: ${doc.category || 'N/A'}`);
                console.log(`   Author: ${doc.author || 'N/A'}`);
                console.log(`   Version: ${doc.version || 'N/A'}`);
                console.log(`   Created: ${new Date(doc.$createdAt).toLocaleString('de-DE')}\n`);
            });
        }

        console.log('✅ Query completed successfully.');

    } catch (error: any) {
        if (error.code === 404) {
            console.log('⚠️ Collection "asset_registry" not found.');
            console.log('   Run: npx ts-node scripts/schema.ts to create the schema.\n');
        } else {
            console.error('\n❌ Error:', error.message);
        }
        process.exit(1);
    }
}

queryAssetRegistry();
