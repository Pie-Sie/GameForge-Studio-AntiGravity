/**
 * DATABASE VERIFICATION: Check Widget Collections
 * 
 * Prüft ob die richtigen Widgets in der Appwrite Database vorhanden sind
 */

import { Client, Databases, Query } from 'node-appwrite';

const client = new Client();
const databases = new Databases(client);

client
    .setEndpoint(process.env.APPWRITE_ENDPOINT || 'http://localhost/v1')
    .setProject(process.env.APPWRITE_PROJECT_ID || 'game-forge-studio')
    .setKey(process.env.APPWRITE_API_KEY || '');

const DATABASE_ID = 'game-forge-db';
const WIDGETS_COLLECTION_ID = 'widgets';

async function verifyDatabase() {
    console.log('🔍 DATABASE VERIFICATION: Widget Collections\n');
    console.log('=' .repeat(80) + '\n');

    try {
        // List all widgets
        const response = await databases.listDocuments(
            DATABASE_ID,
            WIDGETS_COLLECTION_ID
        );

        console.log(`Total Widgets in Database: ${response.documents.length}\n`);
        console.log('-'.repeat(80));

        // Expected widgets (migrated)
        const expectedWidgets = ['display-node-value', 'progress-bar', 'percentage-display'];
        const unexpectedWidgets = ['stat-display']; // Should NOT exist

        // Check each widget
        for (const doc of response.documents) {
            const widgetData = doc as any;
            const widgetId = widgetData.id || 'unknown';
            const widgetName = widgetData.name || 'Unknown';
            const category = widgetData.category || 'N/A';

            console.log(`Widget: ${widgetId}`);
            console.log(`  Name: ${widgetName}`);
            console.log(`  Category: ${category}`);
            
            if (expectedWidgets.includes(widgetId)) {
                console.log(`  ✅ EXPECTED - Self-Manifest Widget`);
            } else if (unexpectedWidgets.includes(widgetId)) {
                console.log(`  ❌ SHOULD NOT EXIST - Stat Display deleted!`);
            } else {
                console.log(`  ℹ️  Legacy Widget (not yet migrated)`);
            }
            console.log();
        }

        console.log('=' .repeat(80));
        console.log('\n📊 SUMMARY\n');
        console.log(`Total widgets: ${response.documents.length}`);
        
        const migratedCount = response.documents.filter((doc: any) => 
            expectedWidgets.includes(doc.id)
        ).length;
        
        const deletedCount = response.documents.filter((doc: any) => 
            unexpectedWidgets.includes(doc.id)
        ).length;
        
        console.log(`Migrated widgets: ${migratedCount}/${expectedWidgets.length}`);
        console.log(`Deleted widgets found: ${deletedCount} (should be 0)`);
        
        if (deletedCount > 0) {
            console.log('\n⚠️  WARNING: stat-display still exists in database!');
            console.log('Run scripts/delete-stat-display-widget.ts to remove it.');
        }
        
        console.log('\n✅ Database verification complete!\n');

    } catch (error: any) {
        console.error('❌ Database verification failed:', error.message);
        process.exit(1);
    }
}

verifyDatabase();
