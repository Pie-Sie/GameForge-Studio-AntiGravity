/**
 * Sync Asset Registry to Appwrite Database
 * 
 * Schreibt aktuelle Asset Registry in Appwrite Collection ASSET_REGISTRY
 * Kann manuell ausgeführt werden oder via SUPERADMIN UI getriggert
 * 
 * Usage:
 *   npx tsx scripts/sync-asset-registry-to-db.ts
 *   npx tsx scripts/sync-asset-registry-to-db.ts --force (überschreibt existierende Einträge)
 * 
 * @author GameForge Studio
 */

import { Client, Databases, ID, Query } from 'node-appwrite';
import AssetRegistryService from '../src/core/services/AssetRegistryService';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const client = new Client()
    .setEndpoint(process.env.APPWRITE_ENDPOINT || 'http://localhost/v1')
    .setProject(process.env.APPWRITE_PROJECT_ID || '')
    .setKey(process.env.APPWRITE_API_KEY || '');

const databases = new Databases(client);

const DATABASE_ID = process.env.APPWRITE_DATABASE_ID || '';
const COLLECTION_ID = 'ASSET_REGISTRY'; // Collection für Asset Registry

// Parse CLI arguments
const args = process.argv.slice(2);
const forceSync = args.includes('--force');

interface AssetDocument {
    assetId: string;
    name: string;
    description: string;
    category: string;
    type: 'widget' | 'node' | 'function';
    metadata: string; // JSON String
    lastUpdated: string;
}

async function syncToDatabase() {
    console.log('🚀 Starting Asset Registry Database Sync...\n');

    try {
        // 1. Get current registry
        const registryService = AssetRegistryService.getInstance();
        const registry = registryService.getRegistry();

        console.log('📊 Registry Stats:');
        console.log(`  - Widgets: ${registry.widgets.length}`);
        console.log(`  - Nodes: ${registry.nodes.length}`);
        console.log(`  - Functions: ${registry.functions.length}`);
        console.log(`  - Total: ${registry.widgets.length + registry.nodes.length + registry.functions.length}\n`);

        // 2. Combine all assets
        const allAssets = [
            ...registry.widgets,
            ...registry.nodes,
            ...registry.functions
        ];

        console.log('📝 Syncing to Appwrite Collection: ASSET_REGISTRY\n');

        let created = 0;
        let updated = 0;
        let skipped = 0;

        for (const asset of allAssets) {
            try {
                // Check if asset already exists
                const existingDocs = await databases.listDocuments(
                    DATABASE_ID,
                    COLLECTION_ID,
                    [Query.equal('assetId', asset.id)]
                );

                const assetDocument: AssetDocument = {
                    assetId: asset.id,
                    name: asset.name,
                    description: asset.description,
                    category: asset.category,
                    type: asset.type,
                    metadata: JSON.stringify(asset.metadata || {}),
                    lastUpdated: new Date().toISOString()
                };

                if (existingDocs.documents.length > 0) {
                    // Asset exists
                    if (forceSync) {
                        // Update existing
                        await databases.updateDocument(
                            DATABASE_ID,
                            COLLECTION_ID,
                            existingDocs.documents[0].$id,
                            assetDocument as any
                        );
                        updated++;
                        console.log(`✅ Updated: ${asset.name} (${asset.id})`);
                    } else {
                        skipped++;
                        console.log(`⏭️  Skipped: ${asset.name} (${asset.id}) - already exists`);
                    }
                } else {
                    // Create new
                    await databases.createDocument(
                        DATABASE_ID,
                        COLLECTION_ID,
                        ID.unique(),
                        assetDocument as any
                    );
                    created++;
                    console.log(`✅ Created: ${asset.name} (${asset.id})`);
                }
            } catch (error: any) {
                console.error(`❌ Failed to sync ${asset.name}:`, error.message);
            }
        }

        console.log('\n📊 Sync Summary:');
        console.log(`  - Created: ${created}`);
        console.log(`  - Updated: ${updated}`);
        console.log(`  - Skipped: ${skipped}`);
        console.log(`  - Failed: ${allAssets.length - (created + updated + skipped)}`);

        console.log('\n✅ Database sync completed!');

    } catch (error: any) {
        console.error('\n❌ Database sync failed!');
        console.error('Error:', error.message);
        console.error('\nStack Trace:');
        console.error(error.stack);
        process.exit(1);
    }
}

// Run sync
syncToDatabase();
