/**
 * Script: Seed Editor Visibility Config for all roles
 * 
 * Creates default editor visibility configurations:
 * - superadmin: All editors visible
 * - template-admin: All editors visible (can create/manage templates)
 * - template-mod: All editors visible
 * - template-designer: All editors visible
 * - admin: All editors visible
 * - moderator: UI-Editor + Scene only
 * - end-user: NO editors (uses EndUserView)
 * 
 * Usage: npx tsx scripts/seed-editor-visibility-config.ts
 */

import { Client, Databases, ID } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const GAMEFORGE_DB_ID = 'gameforge-db';
const COLLECTION_ID = 'EDITOR_VISIBILITY_CONFIG';

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const databases = new Databases(client);

const EDITOR_CONFIGS = [
    {
        id: 'config-superadmin',
        roleName: 'superadmin',
        visibleEditors: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
    },
    {
        id: 'config-templateadmin',
        roleName: 'template-admin',
        visibleEditors: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
    },
    {
        id: 'config-templatemod',
        roleName: 'template-mod',
        visibleEditors: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
    },
    {
        id: 'config-templatedesigner',
        roleName: 'template-designer',
        visibleEditors: ['scene', 'ui-editor', 'layers', 'windows', 'database']
    },
    {
        id: 'config-admin',
        roleName: 'admin',
        visibleEditors: ['scene', 'ui-editor', 'logic-graph', 'layers', 'windows', 'database']
    },
    {
        id: 'config-moderator',
        roleName: 'moderator',
        visibleEditors: ['scene', 'ui-editor']
    },
    {
        id: 'config-enduser',
        roleName: 'end-user',
        visibleEditors: []
    }
];

async function seedEditorVisibilityConfig() {
    console.log('🔧 Seeding Editor Visibility Config...\n');

    try {
        // Check if collection exists, get existing configs
        let existingConfigs: any[] = [];
        try {
            const result = await databases.listDocuments(GAMEFORGE_DB_ID, COLLECTION_ID);
            existingConfigs = result.documents;
            console.log(`   Found ${existingConfigs.length} existing configs`);
        } catch (e) {
            console.log('   No existing configs found (collection might be empty)');
        }

        for (const config of EDITOR_CONFIGS) {
            const existing = existingConfigs.find(c => c.roleName === config.roleName);

            if (existing) {
                // Update existing config
                await databases.updateDocument(
                    GAMEFORGE_DB_ID,
                    COLLECTION_ID,
                    existing.$id,
                    {
                        visibleEditors: config.visibleEditors
                    }
                );
                console.log(`✅ Updated: ${config.roleName} → [${config.visibleEditors.join(', ')}]`);
            } else {
                // Create new config
                await databases.createDocument(
                    GAMEFORGE_DB_ID,
                    COLLECTION_ID,
                    config.id,
                    {
                        roleName: config.roleName,
                        visibleEditors: config.visibleEditors
                    }
                );
                console.log(`✅ Created: ${config.roleName} → [${config.visibleEditors.join(', ')}]`);
            }
        }

        console.log('\n🎉 Editor Visibility Config seeded successfully!');
        console.log('\n📋 Summary:');
        console.log('   - superadmin: Full access (all 6 editors including Database)');
        console.log('   - template-admin: Full access (all 6 editors including Database)');
        console.log('   - template-mod: Full access (all 6 editors including Database)');
        console.log('   - template-designer: UI-focused (5 editors including Database)');
        console.log('   - admin: Full access (all 6 editors including Database)');
        console.log('   - moderator: Limited (Scene + UI-Editor)');
        console.log('   - end-user: NO editors (EndUserView only)');

    } catch (error: any) {
        console.error('❌ Error seeding editor visibility config:', error.message || error);
        if (error.code) console.error('   Code:', error.code);
        if (error.type) console.error('   Type:', error.type);
        if (error.response) console.error('   Response:', error.response);
    }
}

seedEditorVisibilityConfig();
