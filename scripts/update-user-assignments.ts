/**
 * Update Script für USER_ASSET_ASSIGNMENTS Collection
 * Fügt fehlende Attribute und Indexe hinzu
 */

import { Client, Databases } from 'node-appwrite';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT || 'http://localhost/v1')
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID || '')
    .setKey(process.env.VITE_APPWRITE_API_KEY || '');

const databases = new Databases(client);
const DATABASE_ID = 'gameforge-db';
const COLLECTION_ID = 'user_asset_assignments';

async function updateCollection() {
    try {
        console.log('🔧 Updating USER_ASSET_ASSIGNMENTS collection...\n');

        // Add missing isActive attribute
        console.log('📝 Adding isActive attribute...');
        try {
            await databases.createBooleanAttribute(
                DATABASE_ID,
                COLLECTION_ID,
                'isActive',
                true
            );
            console.log('  ✅ isActive (boolean, required)');
        } catch (error: any) {
            if (error.code === 409) {
                console.log('  ℹ️  isActive already exists');
            } else {
                throw error;
            }
        }

        // Wait for attributes to be available
        console.log('\n⏳ Waiting for attributes...');
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Create Indexes
        console.log('\n🔍 Creating indexes...');

        const indexes = [
            { key: 'by_user', type: 'key', attributes: ['userId'], orders: ['ASC'] },
            { key: 'by_module', type: 'key', attributes: ['moduleId'], orders: ['ASC'] },
            { key: 'by_user_module', type: 'unique', attributes: ['userId', 'moduleId'], orders: ['ASC', 'ASC'] },
            { key: 'by_active', type: 'key', attributes: ['isActive'], orders: ['ASC'] },
        ];

        for (const index of indexes) {
            try {
                await databases.createIndex(
                    DATABASE_ID,
                    COLLECTION_ID,
                    index.key,
                    index.type as any,
                    index.attributes,
                    index.orders as any
                );
                console.log(`  ✅ ${index.key} (${index.attributes.join(', ')})${index.type === 'unique' ? ' [UNIQUE]' : ''}`);
            } catch (error: any) {
                if (error.code === 409) {
                    console.log(`  ℹ️  ${index.key} already exists`);
                } else {
                    throw error;
                }
            }
        }

        console.log('\n✅ USER_ASSET_ASSIGNMENTS collection update complete!\n');

    } catch (error: any) {
        console.error('❌ Error updating collection:', error.message);
        throw error;
    }
}

updateCollection()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
