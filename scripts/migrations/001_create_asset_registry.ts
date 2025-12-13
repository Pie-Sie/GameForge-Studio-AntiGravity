/**
 * Migration 001: Create ASSET_REGISTRY Collection
 * 
 * Purpose: Synchronisation von lokalen Assets mit Appwrite (BUG-002 Fix)
 * 
 * EXECUTION FLOW:
 * 
 *   [Migration UP]
 *        │
 *        ▼
 *   ┌─────────────────────┐
 *   │ Create Collection   │ → DEBUG: "[Migration] Creating asset_registry..."
 *   └──────────┬──────────┘
 *              │
 *              ▼
 *   ┌─────────────────────┐
 *   │ Create Attributes   │ → DEBUG: "[Migration] Creating attributes..."
 *   │ - assetId           │
 *   │ - projectId         │
 *   │ - name, type        │
 *   │ - syncStatus        │
 *   │ - etc.              │
 *   └──────────┬──────────┘
 *              │
 *              ▼
 *   ┌─────────────────────┐
 *   │ Create Indexes      │ → DEBUG: "[Migration] Creating indexes..."
 *   └──────────┬──────────┘
 *              │
 *              ▼
 *   [AUTO-QA] Verify collection exists
 * 
 * @version 001
 * @date 2025-11-30
 */

import { 
    Migration,
    createCollection,
    deleteCollection,
    createStringAttribute,
    createEnumAttribute,
    createIntegerAttribute,
    createDatetimeAttribute,
    createIndex,
    verifyCollectionExists
} from './MigrationRunner.js';

const COLLECTION_ID = 'asset_registry';
const COLLECTION_NAME = 'Asset Registry';

export const migration_001_create_asset_registry: Migration = {
    version: '001',
    name: 'create_asset_registry',
    description: 'Creates ASSET_REGISTRY collection for syncing local assets with Appwrite (BUG-002 Fix)',

    up: async () => {
        console.log('[Migration 001] Creating ASSET_REGISTRY collection...');

        // 1. Create Collection
        await createCollection(COLLECTION_ID, COLLECTION_NAME);

        // 2. Create Attributes
        console.log('[Migration 001] Creating attributes...');
        
        // Core identifiers
        await createStringAttribute(COLLECTION_ID, 'assetId', 36, true);
        await createStringAttribute(COLLECTION_ID, 'projectId', 255, true);
        await createStringAttribute(COLLECTION_ID, 'name', 255, true);
        
        // Type enum
        await createEnumAttribute(
            COLLECTION_ID, 
            'type', 
            ['image', 'audio', 'video', 'json', 'other'],
            true
        );
        
        // Paths
        await createStringAttribute(COLLECTION_ID, 'localPath', 500, false);
        await createStringAttribute(COLLECTION_ID, 'cloudUrl', 500, false);
        
        // Sync status enum (not required with default value)
        await createEnumAttribute(
            COLLECTION_ID,
            'syncStatus',
            ['pending', 'synced', 'error'],
            false,  // Changed to false - required=true cannot have default
            'pending'
        );
        
        // Metadata
        await createIntegerAttribute(COLLECTION_ID, 'fileSize', false, 0);
        await createStringAttribute(COLLECTION_ID, 'mimeType', 100, false);
        await createStringAttribute(COLLECTION_ID, 'metadata', 10000, false);
        
        // Timestamps
        await createDatetimeAttribute(COLLECTION_ID, 'createdAt', true);
        await createDatetimeAttribute(COLLECTION_ID, 'updatedAt', true);

        // 3. Create Indexes
        console.log('[Migration 001] Creating indexes...');
        
        await createIndex(COLLECTION_ID, 'idx_project', 'key', ['projectId']);
        await createIndex(COLLECTION_ID, 'idx_type', 'key', ['type']);
        await createIndex(COLLECTION_ID, 'idx_syncStatus', 'key', ['syncStatus']);
        await createIndex(COLLECTION_ID, 'idx_project_asset', 'unique', ['projectId', 'assetId']);

        // 4. AUTO-QA: Verify
        const exists = await verifyCollectionExists(COLLECTION_ID);
        if (!exists) {
            throw new Error('AUTO-QA FAILED: Collection was not created');
        }

        console.log('[Migration 001] ✅ ASSET_REGISTRY collection created successfully');
    },

    down: async () => {
        console.log('[Migration 001] Rolling back ASSET_REGISTRY...');
        await deleteCollection(COLLECTION_ID);
        console.log('[Migration 001] ✅ ASSET_REGISTRY collection deleted');
    }
};
