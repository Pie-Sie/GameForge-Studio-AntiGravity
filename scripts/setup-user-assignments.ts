/**
 * Setup Script für USER_ASSET_ASSIGNMENTS Collection
 * 
 * Erstellt die Collection für User-zu-Asset Zuweisungen in Appwrite
 * 
 * Verwendung:
 *   npm run setup:user-assignments
 */

import { Client, Databases, Permission, Role } from 'node-appwrite';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || 'http://localhost/v1')
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID || '')
    .setKey(process.env.VITE_APPWRITE_API_KEY || '');

const databases = new Databases(client);
const DATABASE_ID = 'gameforge-db'; // Fixed database ID
const COLLECTION_ID = 'user_asset_assignments';

async function setupUserAssetAssignmentsCollection() {
    try {
        console.log('🚀 Setting up USER_ASSET_ASSIGNMENTS collection...\n');

        // 1. Create Collection
        console.log('📦 Creating collection...');
        const collection = await databases.createCollection(
            DATABASE_ID,
            COLLECTION_ID,
            'User Asset Assignments',
            [
                Permission.read(Role.any()),
                Permission.create(Role.users()),
                Permission.update(Role.users()),
                Permission.delete(Role.users()),
            ]
        );
        console.log('✅ Collection created:', collection.name);

        // 2. Create Attributes
        console.log('\n📝 Creating attributes...');

        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'userId',
            255,
            true
        );
        console.log('  ✅ userId (string, required)');

        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'moduleId',
            255,
            true
        );
        console.log('  ✅ moduleId (string, required)');

        await databases.createDatetimeAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'assignedAt',
            false
        );
        console.log('  ✅ assignedAt (datetime, optional)');

        await databases.createStringAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'assignedBy',
            255,
            false
        );
        console.log('  ✅ assignedBy (string, optional)');

        await databases.createBooleanAttribute(
            DATABASE_ID,
            COLLECTION_ID,
            'isActive',
            true
        );
        console.log('  ✅ isActive (boolean, required)');

        // Wait for attributes to be available
        console.log('\n⏳ Waiting for attributes to be available...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 3. Create Indexes
        console.log('\n🔍 Creating indexes...');

        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_user',
            'key',
            ['userId'],
            ['ASC']
        );
        console.log('  ✅ by_user (userId)');

        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_module',
            'key',
            ['moduleId'],
            ['ASC']
        );
        console.log('  ✅ by_module (moduleId)');

        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_user_module',
            'unique',
            ['userId', 'moduleId'],
            ['ASC', 'ASC']
        );
        console.log('  ✅ by_user_module (userId, moduleId) [UNIQUE]');

        await databases.createIndex(
            DATABASE_ID,
            COLLECTION_ID,
            'by_active',
            'key',
            ['isActive'],
            ['ASC']
        );
        console.log('  ✅ by_active (isActive)');

        console.log('\n✅ USER_ASSET_ASSIGNMENTS collection setup complete!\n');
        console.log('📊 Summary:');
        console.log('  - Collection ID: user_asset_assignments');
        console.log('  - Attributes: 5 (userId, moduleId, assignedAt, assignedBy, isActive)');
        console.log('  - Indexes: 4 (by_user, by_module, by_user_module, by_active)');
        console.log('  - Permissions: Read=any, Create/Update/Delete=users\n');

    } catch (error: any) {
        if (error.code === 409) {
            console.log('⚠️  Collection already exists. Skipping creation.');
        } else {
            console.error('❌ Error setting up collection:', error.message);
            throw error;
        }
    }
}

setupUserAssetAssignmentsCollection()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
