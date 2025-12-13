/**
 * Seed Script: Self-Organisation Asset
 * 
 * Seeds the Self-Organisation productivity asset with:
 * - Tasks collection schema
 * - Task Categories collection schema
 * - Sample task data
 * 
 * Usage: npx tsx scripts/seed-self-organisation-asset.ts
 */

import { databases } from './appwrite-client';
import { ID, Permission, Role } from 'node-appwrite';
import * as fs from 'fs';
import * as path from 'path';

const GAMEFORGE_DB_ID = 'gameforge-db';
const TASKS_COLLECTION_ID = 'tasks';
const TASK_CATEGORIES_COLLECTION_ID = 'task_categories';

async function seedSelfOrganisationAsset() {
    console.log('--- Starting Self-Organisation Asset Seeding ---\n');
    
    try {
        // Load manifest
        const manifestPath = path.resolve(__dirname, '../assets/self-organisation/manifest.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
        console.log(`✅ Loaded manifest: ${manifest.name} v${manifest.version}\n`);
        
        // Seed Tasks Collection
        await seedTasksCollection();
        
        // Seed Task Categories Collection
        await seedTaskCategoriesCollection();
        
        // Seed Sample Data
        await seedSampleTasks();
        await seedSampleCategories();
        
        console.log('\n--- Self-Organisation Asset Seeding Complete ---');
    } catch (error) {
        console.error('❌ Error seeding Self-Organisation asset:', error);
        process.exit(1);
    }
}

async function seedTasksCollection() {
    console.log('📦 Seeding Tasks Collection...');
    
    // Check if collection exists
    try {
        await databases.getCollection(GAMEFORGE_DB_ID, TASKS_COLLECTION_ID);
        console.log('  ℹ️  Tasks collection already exists, skipping creation.');
    } catch (error) {
        console.log('  ⚠️  Tasks collection does not exist. Please create it via Appwrite Console with the following schema:');
        console.log('     - title: string (required, 255)');
        console.log('     - description: string (optional, 5000)');
        console.log('     - status: string (required, 50, default: "todo")');
        console.log('     - priority: string (required, 20, default: "medium")');
        console.log('     - completed: boolean (required, default: false)');
        console.log('     - dueDate: datetime (optional)');
        console.log('     - ownerId: string (required, 50)');
        console.log('     Indexes: status, ownerId, priority');
        console.log('');
    }
}

async function seedTaskCategoriesCollection() {
    console.log('📦 Seeding Task Categories Collection...');
    
    // Check if collection exists
    try {
        await databases.getCollection(GAMEFORGE_DB_ID, TASK_CATEGORIES_COLLECTION_ID);
        console.log('  ℹ️  Task Categories collection already exists, skipping creation.');
    } catch (error) {
        console.log('  ⚠️  Task Categories collection does not exist. Please create it via Appwrite Console with the following schema:');
        console.log('     - name: string (required, 100)');
        console.log('     - color: string (required, 7, default: "#3b82f6")');
        console.log('     - ownerId: string (required, 50)');
        console.log('     Index: ownerId');
        console.log('');
    }
}

async function seedSampleTasks() {
    console.log('📝 Seeding Sample Tasks...');
    
    const sampleTasks = [
        {
            title: 'Setup Development Environment',
            description: 'Install Node.js, configure IDE, clone repository',
            status: 'done',
            priority: 'high',
            completed: true,
            ownerId: '1'
        },
        {
            title: 'Implement Asset Management System',
            description: 'Create AssetManagerService, dialogs for load/save, integrate with LayerLibrary',
            status: 'in-progress',
            priority: 'high',
            completed: false,
            ownerId: '1'
        },
        {
            title: 'Write Unit Tests',
            description: 'Add test coverage for AssetManagerService and dialogs',
            status: 'todo',
            priority: 'medium',
            completed: false,
            ownerId: '1'
        },
        {
            title: 'Update Documentation',
            description: 'Document new asset management features in README',
            status: 'todo',
            priority: 'low',
            completed: false,
            ownerId: '1'
        }
    ];
    
    for (const task of sampleTasks) {
        try {
            // Check if collection exists first
            await databases.getCollection(GAMEFORGE_DB_ID, TASKS_COLLECTION_ID);
            
            const doc = await databases.createDocument(
                GAMEFORGE_DB_ID,
                TASKS_COLLECTION_ID,
                ID.unique(),
                task,
                [
                    Permission.read(Role.any()),
                    Permission.write(Role.user(task.ownerId))
                ]
            );
            console.log(`  ✅ Created task: ${task.title} (ID: ${doc.$id})`);
        } catch (error: any) {
            if (error.code === 404) {
                console.log(`  ⚠️  Skipping task creation - collection does not exist`);
                break;
            } else {
                console.error(`  ❌ Failed to create task "${task.title}":`, error.message);
            }
        }
    }
}

async function seedSampleCategories() {
    console.log('🏷️  Seeding Sample Categories...');
    
    const sampleCategories = [
        { name: 'Development', color: '#3b82f6', ownerId: '1' },
        { name: 'Design', color: '#8b5cf6', ownerId: '1' },
        { name: 'Testing', color: '#10b981', ownerId: '1' },
        { name: 'Documentation', color: '#f59e0b', ownerId: '1' }
    ];
    
    for (const category of sampleCategories) {
        try {
            // Check if collection exists first
            await databases.getCollection(GAMEFORGE_DB_ID, TASK_CATEGORIES_COLLECTION_ID);
            
            const doc = await databases.createDocument(
                GAMEFORGE_DB_ID,
                TASK_CATEGORIES_COLLECTION_ID,
                ID.unique(),
                category,
                [
                    Permission.read(Role.any()),
                    Permission.write(Role.user(category.ownerId))
                ]
            );
            console.log(`  ✅ Created category: ${category.name} (ID: ${doc.$id})`);
        } catch (error: any) {
            if (error.code === 404) {
                console.log(`  ⚠️  Skipping category creation - collection does not exist`);
                break;
            } else {
                console.error(`  ❌ Failed to create category "${category.name}":`, error.message);
            }
        }
    }
}

// Run seeding
seedSelfOrganisationAsset();
