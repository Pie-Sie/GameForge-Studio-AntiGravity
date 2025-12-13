/**
 * cleanup-failed-migration.ts - Delete incomplete collections from failed migrations
 */
import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const db = new Databases(client);
const DATABASE_ID = 'gameforge-db';

const collectionsToDelete = [
    'asset_registry',
    'drop_tables',
    'launcher_drop_rules',
    'achievement_definitions',
    'user_achievements',
    'user_progression'
];

async function cleanup() {
    console.log('🧹 Cleaning up incomplete collections...\n');
    
    for (const collectionId of collectionsToDelete) {
        try {
            await db.deleteCollection(DATABASE_ID, collectionId);
            console.log(`✅ Deleted: ${collectionId}`);
        } catch (e: any) {
            if (e.code === 404) {
                console.log(`⏭️  Skipped: ${collectionId} (not found)`);
            } else {
                console.log(`❌ Error deleting ${collectionId}: ${e.message}`);
            }
        }
    }
    
    // Reset migration status
    const statusPath = path.join(process.cwd(), 'scripts', 'migrations', 'status.json');
    if (fs.existsSync(statusPath)) {
        fs.unlinkSync(statusPath);
        console.log('\n🔄 Migration status reset');
    }
    
    console.log('\n✅ Cleanup complete! Ready for fresh migration.');
}

cleanup();
