/**
 * Migration 002: Create DROP_TABLES and LAUNCHER_DROP_RULES Collections
 * 
 * Purpose: Drop System für MASTERPLAN Phase 1.5
 * 
 * EXECUTION FLOW:
 * 
 *   [Migration UP]
 *        │
 *        ▼
 *   ┌─────────────────────┐
 *   │ Create DROP_TABLES  │ → DEBUG: "[Migration] Creating drop_tables..."
 *   └──────────┬──────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────────┐
 *   │ Create LAUNCHER_DROP_RULES │ → DEBUG: "[Migration] Creating launcher_drop_rules..."
 *   └──────────┬──────────────────┘
 *              │
 *              ▼
 *   [AUTO-QA] Verify both collections exist
 * 
 * @version 002
 * @date 2025-11-30
 */

import { 
    Migration,
    createCollection,
    deleteCollection,
    createStringAttribute,
    createEnumAttribute,
    createIntegerAttribute,
    createBooleanAttribute,
    createDatetimeAttribute,
    createIndex,
    verifyCollectionExists
} from './MigrationRunner.js';

// Collection IDs
const DROP_TABLES_ID = 'drop_tables';
const DROP_RULES_ID = 'launcher_drop_rules';

export const migration_002_create_drop_tables: Migration = {
    version: '002',
    name: 'create_drop_tables',
    description: 'Creates DROP_TABLES and LAUNCHER_DROP_RULES collections for Drop System (MASTERPLAN 1.5)',

    up: async () => {
        // =============================================
        // 1. CREATE DROP_TABLES COLLECTION
        // =============================================
        console.log('[Migration 002] Creating DROP_TABLES collection...');
        
        await createCollection(DROP_TABLES_ID, 'Drop Tables');

        // Attributes
        await createStringAttribute(DROP_TABLES_ID, 'tableId', 36, true);
        await createStringAttribute(DROP_TABLES_ID, 'name', 255, true);
        await createStringAttribute(DROP_TABLES_ID, 'modId', 255, true);
        
        await createEnumAttribute(
            DROP_TABLES_ID,
            'triggerType',
            ['task_complete', 'achievement', 'manual', 'event'],
            true
        );
        
        await createStringAttribute(DROP_TABLES_ID, 'triggerCondition', 5000, false);
        await createStringAttribute(DROP_TABLES_ID, 'entries', 50000, true); // JSON Array
        await createBooleanAttribute(DROP_TABLES_ID, 'isActive', false, true);  // Changed to required=false for default
        await createIntegerAttribute(DROP_TABLES_ID, 'priority', false, 0, 100, 0);
        await createDatetimeAttribute(DROP_TABLES_ID, 'createdAt', true);
        await createDatetimeAttribute(DROP_TABLES_ID, 'updatedAt', true);

        // Indexes
        await createIndex(DROP_TABLES_ID, 'idx_modId', 'key', ['modId']);
        await createIndex(DROP_TABLES_ID, 'idx_triggerType', 'key', ['triggerType']);
        await createIndex(DROP_TABLES_ID, 'idx_active', 'key', ['isActive']);

        // =============================================
        // 2. CREATE LAUNCHER_DROP_RULES COLLECTION
        // =============================================
        console.log('[Migration 002] Creating LAUNCHER_DROP_RULES collection...');
        
        await createCollection(DROP_RULES_ID, 'Launcher Drop Rules');

        // Attributes
        await createStringAttribute(DROP_RULES_ID, 'ruleId', 36, true);
        await createStringAttribute(DROP_RULES_ID, 'sourceModId', 255, true);
        await createStringAttribute(DROP_RULES_ID, 'targetModId', 255, true);
        
        await createEnumAttribute(
            DROP_RULES_ID,
            'eventType',
            ['task_complete', 'achievement_unlock', 'level_up', 'custom'],
            true
        );
        
        await createStringAttribute(DROP_RULES_ID, 'dropTableId', 255, false);
        
        await createEnumAttribute(
            DROP_RULES_ID,
            'rewardType',
            ['xp', 'item', 'currency', 'cosmetic'],
            false
        );
        
        await createStringAttribute(DROP_RULES_ID, 'rewardConfig', 5000, false);
        await createBooleanAttribute(DROP_RULES_ID, 'isEnabled', false, true);  // Changed to required=false for default
        await createDatetimeAttribute(DROP_RULES_ID, 'createdAt', true);

        // Indexes
        await createIndex(DROP_RULES_ID, 'idx_source', 'key', ['sourceModId']);
        await createIndex(DROP_RULES_ID, 'idx_target', 'key', ['targetModId']);
        await createIndex(DROP_RULES_ID, 'idx_event', 'key', ['eventType']);
        await createIndex(DROP_RULES_ID, 'idx_source_target', 'key', ['sourceModId', 'targetModId']);

        // =============================================
        // 3. AUTO-QA: Verify
        // =============================================
        const dropTablesExists = await verifyCollectionExists(DROP_TABLES_ID);
        const dropRulesExists = await verifyCollectionExists(DROP_RULES_ID);
        
        if (!dropTablesExists || !dropRulesExists) {
            throw new Error('AUTO-QA FAILED: Drop collections were not created');
        }

        console.log('[Migration 002] ✅ DROP_TABLES and LAUNCHER_DROP_RULES created successfully');
    },

    down: async () => {
        console.log('[Migration 002] Rolling back Drop System collections...');
        await deleteCollection(DROP_RULES_ID);
        await deleteCollection(DROP_TABLES_ID);
        console.log('[Migration 002] ✅ Drop System collections deleted');
    }
};
