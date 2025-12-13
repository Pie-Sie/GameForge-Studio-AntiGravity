import { databases } from './appwrite-client';
import { ID, Query } from 'node-appwrite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'widgets';

async function reseedWidgets() {
    console.log('🔄 RESEEDING WIDGETS: Delete all → Insert from db-seed.json\n');

    try {
        // STEP 1: Delete ALL existing widgets
        console.log('📋 STEP 1: Fetching all existing widgets...');
        const existingWidgets = await databases.listDocuments(DATABASE_ID, COLLECTION_ID, [
            Query.limit(100) // Adjust if you have more than 100 widgets
        ]);

        console.log(`Found ${existingWidgets.documents.length} existing widgets\n`);

        if (existingWidgets.documents.length > 0) {
            console.log('🗑️  STEP 2: Deleting existing widgets...');
            for (const doc of existingWidgets.documents) {
                try {
                    await databases.deleteDocument(DATABASE_ID, COLLECTION_ID, doc.$id);
                    console.log(`  ✅ Deleted: ${(doc as any).name} (${doc.$id})`);
                } catch (err: any) {
                    console.error(`  ❌ Failed to delete ${(doc as any).name}:`, err.message);
                }
            }
            console.log('');
        }

        // STEP 2: Insert widgets from db-seed.json
        console.log('📥 STEP 3: Inserting widgets from db-seed.json...\n');
        const data = fs.readFileSync(path.resolve(__dirname, '../src/core/data/db-seed.json'), 'utf8');
        const seedData = JSON.parse(data);

        let successCount = 0;
        let failCount = 0;

        for (const widget of seedData.widgets) {
            try {
                const { id, ...widgetData } = widget;
                const docId = ID.unique();
                await databases.createDocument(DATABASE_ID, COLLECTION_ID, docId, widgetData);
                console.log(`✅ Widget '${widget.name}' created with ID: ${docId}`);
                successCount++;
            } catch (error: any) {
                console.error(`❌ FEHLER bei Widget '${widget.name}':`, error.message);
                failCount++;
            }
        }

        console.log(`\n📊 RESULT: ${successCount} erfolgreich, ${failCount} fehlgeschlagen.`);
        console.log('✅ RESEED COMPLETE!\n');

    } catch (error: any) {
        console.error('❌ Reseed failed:', error.message);
        process.exit(1);
    }
}

reseedWidgets();
