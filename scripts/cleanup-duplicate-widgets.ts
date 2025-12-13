/**
 * Interactive Duplicate Widgets Cleanup Script
 * 
 * Features:
 * - Searches for duplicate widgets by name
 * - Shows side-by-side comparison of duplicates
 * - Requires individual confirmation before deletion
 * - Optionally migrates legacy categories
 * 
 * Run: npx tsx scripts/cleanup-duplicate-widgets.ts
 */

import { databases } from './appwrite-client';
import { Query } from 'node-appwrite';
import * as readline from 'readline';

const DATABASE_ID = 'gameforge-db';
const WIDGETS_COLLECTION = 'widgets';

// Category migration map
const CATEGORY_MIGRATION: Record<string, string> = {
    'Content': 'Funktionen (Visuale Komponenten)',
    'content': 'Funktionen (Visuale Komponenten)',
    'widgets': 'Funktionen (Visuale Komponenten)',
    'UI Elements': 'Layout',
    'ui elements': 'Layout',
};

// Create readline interface for user input
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function ask(question: string): Promise<string> {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer.trim().toLowerCase());
        });
    });
}

function formatWidget(widget: any, index: number): string {
    const lines = [
        `  ┌─────────────────────────────────────────────────────────────`,
        `  │ [${index + 1}] ID: ${widget.$id}`,
        `  │ Name: ${widget.name}`,
        `  │ Category: ${widget.category || 'N/A'}`,
        `  │ Description: ${(widget.description || 'N/A').substring(0, 50)}...`,
        `  │ Created: ${widget.$createdAt || 'N/A'}`,
        `  │ Updated: ${widget.$updatedAt || 'N/A'}`,
        `  └─────────────────────────────────────────────────────────────`
    ];
    return lines.join('\n');
}

async function cleanupDuplicateWidgets() {
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║     🧹 Interactive Duplicate Widgets Cleanup Script          ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
    
    try {
        // Fetch all widgets
        console.log('📦 Loading widgets from database...');
        const response = await databases.listDocuments(DATABASE_ID, WIDGETS_COLLECTION, [
            Query.limit(500)
        ]);
        
        const widgets = response.documents;
        console.log(`✅ Found ${widgets.length} widgets in database\n`);
        
        // Group by name
        const widgetsByName: Record<string, any[]> = {};
        for (const widget of widgets) {
            const name = (widget as any).name;
            if (!widgetsByName[name]) {
                widgetsByName[name] = [];
            }
            widgetsByName[name].push(widget);
        }
        
        // Find duplicates
        const duplicateGroups = Object.entries(widgetsByName).filter(([_, entries]) => entries.length > 1);
        
        if (duplicateGroups.length === 0) {
            console.log('✅ No duplicate widgets found! Database is clean.\n');
            rl.close();
            return;
        }
        
        console.log(`⚠️  Found ${duplicateGroups.length} widget(s) with duplicates:\n`);
        
        let totalDeleted = 0;
        
        for (const [name, entries] of duplicateGroups) {
            console.log('═'.repeat(70));
            console.log(`\n🔍 DUPLICATE: "${name}" (${entries.length} instances)\n`);
            
            // Show all duplicates side by side
            entries.forEach((widget, index) => {
                console.log(formatWidget(widget, index));
            });
            
            console.log('\n📋 Which one do you want to KEEP? (Enter number 1-' + entries.length + ', or "s" to skip, "q" to quit)');
            const answer = await ask('> ');
            
            if (answer === 'q') {
                console.log('\n👋 Exiting cleanup script.\n');
                break;
            }
            
            if (answer === 's') {
                console.log('⏭️  Skipping this duplicate group.\n');
                continue;
            }
            
            const keepIndex = parseInt(answer, 10) - 1;
            if (isNaN(keepIndex) || keepIndex < 0 || keepIndex >= entries.length) {
                console.log('❌ Invalid selection. Skipping this group.\n');
                continue;
            }
            
            const keepWidget = entries[keepIndex];
            const toDelete = entries.filter((_, i) => i !== keepIndex);
            
            console.log(`\n✅ Keeping: ${keepWidget.$id}`);
            console.log(`🗑️  Will delete: ${toDelete.map(w => w.$id).join(', ')}`);
            
            const confirm = await ask('Confirm deletion? (y/n): ');
            
            if (confirm === 'y' || confirm === 'yes') {
                for (const dup of toDelete) {
                    try {
                        await databases.deleteDocument(DATABASE_ID, WIDGETS_COLLECTION, dup.$id);
                        console.log(`   ✅ Deleted: ${dup.$id}`);
                        totalDeleted++;
                    } catch (err: any) {
                        console.log(`   ❌ Failed to delete ${dup.$id}: ${err.message}`);
                    }
                }
            } else {
                console.log('   ⏭️  Deletion cancelled.\n');
            }
        }
        
        // Ask about category migration
        console.log('\n═'.repeat(70));
        console.log('\n📝 Do you want to migrate legacy categories? (Content → Funktionen (Visuale Komponenten))');
        const migrateAnswer = await ask('(y/n): ');
        
        if (migrateAnswer === 'y' || migrateAnswer === 'yes') {
            console.log('\n🔄 Migrating legacy categories...');
            let migrated = 0;
            
            // Reload widgets after deletions
            const refreshed = await databases.listDocuments(DATABASE_ID, WIDGETS_COLLECTION, [Query.limit(500)]);
            
            for (const widget of refreshed.documents) {
                const oldCategory = (widget as any).category;
                if (CATEGORY_MIGRATION[oldCategory]) {
                    const newCategory = CATEGORY_MIGRATION[oldCategory];
                    console.log(`   📝 "${(widget as any).name}": "${oldCategory}" → "${newCategory}"`);
                    await databases.updateDocument(DATABASE_ID, WIDGETS_COLLECTION, widget.$id, {
                        category: newCategory
                    });
                    migrated++;
                }
            }
            
            console.log(`\n✅ Migrated ${migrated} widget categories.`);
        }
        
        console.log('\n╔══════════════════════════════════════════════════════════════╗');
        console.log(`║  📊 Summary: ${totalDeleted} duplicates deleted                         ║`);
        console.log('╚══════════════════════════════════════════════════════════════╝\n');
        
    } catch (error: any) {
        console.error('❌ Error during cleanup:', error.message);
    } finally {
        rl.close();
    }
}

cleanupDuplicateWidgets();
