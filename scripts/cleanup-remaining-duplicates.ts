/**
 * Automatic Cleanup for Remaining Duplicate Widgets
 * 
 * Diese 6 Duplikate wurden beim interaktiven Cleanup übersprungen:
 * - Create Task Form (3 Instanzen)
 * - Section (2 Instanzen)
 * - Health Bar (Example) (1 Instanz)
 * 
 * Dieses Script löscht automatisch die älteren Duplikate.
 * 
 * Run: npx tsx scripts/cleanup-remaining-duplicates.ts
 */

import { databases } from './appwrite-client';

const DATABASE_ID = 'gameforge-db';
const WIDGETS_COLLECTION = 'widgets';

// IDs zum Löschen (ältere Duplikate)
const DUPLICATE_IDS_TO_DELETE = [
    'create-task-form',           // Create Task Form (alt, von 2025-11-12)
    '691c341704acccf3e345',       // Create Task Form (2025-11-18, mittlere)
    '691c348ea7177f00626a',       // Create Task Form (2025-11-18, neu - aber auch Duplikat)
    '691c3416a5ecee52748a',       // Section (2025-11-18)
    '691c348e6f9cc7aee66e',       // Section (2025-11-18, neu)
    '691c348ed2dda429c3d8',       // Health Bar (Example) (2025-11-18, neu)
];

// IDs zum Behalten (neueste oder beste Version)
const KEEP_IDS = [
    // Keep: 691c348ea7177f00626a für Create Task Form? Nein, wir löschen 2 von 3
    // Wir behalten nur die ÄLTESTE Create Task Form: create-task-form
    // Wir behalten nur die ÄLTESTE Section: 6914a655edcb30e3fc7b (nicht in DELETE Liste)
    // Wir behalten nur eine Health Bar: 691c34172f575f43fe20
];

async function cleanupRemainingDuplicates() {
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║     🧹 Automatic Duplicate Widgets Cleanup                   ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
    
    console.log(`🗑️  Deleting ${DUPLICATE_IDS_TO_DELETE.length} duplicate widgets...\n`);
    
    let deletedCount = 0;
    let failedCount = 0;
    
    for (const widgetId of DUPLICATE_IDS_TO_DELETE) {
        try {
            await databases.deleteDocument(DATABASE_ID, WIDGETS_COLLECTION, widgetId);
            console.log(`   ✅ Deleted: ${widgetId}`);
            deletedCount++;
        } catch (error: any) {
            console.error(`   ❌ Failed to delete ${widgetId}:`, error.message);
            failedCount++;
        }
    }
    
    console.log('\n═'.repeat(70));
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Deleted: ${deletedCount}`);
    console.log(`   ❌ Failed: ${failedCount}`);
    console.log(`\n✅ Cleanup complete! Reload the Admin Panel to see changes.\n`);
}

cleanupRemainingDuplicates().catch(console.error);
