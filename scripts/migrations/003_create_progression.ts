/**
 * Migration 003: Create Progression System Collections
 * 
 * Purpose: Progression & Achievement System für MASTERPLAN Phase 1.6
 * 
 * EXECUTION FLOW:
 * 
 *   [Migration UP]
 *        │
 *        ▼
 *   ┌─────────────────────────────┐
 *   │ Create ACHIEVEMENT_DEFINITIONS │
 *   └──────────┬──────────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────────┐
 *   │ Create USER_ACHIEVEMENTS    │
 *   └──────────┬──────────────────┘
 *              │
 *              ▼
 *   ┌─────────────────────────────┐
 *   │ Create USER_PROGRESSION     │
 *   └──────────┬──────────────────┘
 *              │
 *              ▼
 *   [AUTO-QA] Verify all 3 collections exist
 * 
 * @version 003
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
const ACHIEVEMENT_DEFS_ID = 'achievement_definitions';
const USER_ACHIEVEMENTS_ID = 'user_achievements';
const USER_PROGRESSION_ID = 'user_progression';

export const migration_003_create_progression: Migration = {
    version: '003',
    name: 'create_progression',
    description: 'Creates Progression System collections: ACHIEVEMENT_DEFINITIONS, USER_ACHIEVEMENTS, USER_PROGRESSION (MASTERPLAN 1.6)',

    up: async () => {
        // =============================================
        // 1. CREATE ACHIEVEMENT_DEFINITIONS COLLECTION
        // =============================================
        console.log('[Migration 003] Creating ACHIEVEMENT_DEFINITIONS collection...');
        
        await createCollection(ACHIEVEMENT_DEFS_ID, 'Achievement Definitions');

        // Attributes
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'achievementId', 36, true);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'modId', 255, true);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'name', 255, true);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'description', 1000, false);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'iconUrl', 500, false);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'category', 100, false);
        
        await createEnumAttribute(
            ACHIEVEMENT_DEFS_ID,
            'conditionType',
            ['reach_level', 'complete_tasks', 'collect_items', 'custom'],
            true
        );
        
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'conditionConfig', 5000, true);
        await createStringAttribute(ACHIEVEMENT_DEFS_ID, 'rewardConfig', 5000, false);
        await createBooleanAttribute(ACHIEVEMENT_DEFS_ID, 'isHidden', false, false);
        await createIntegerAttribute(ACHIEVEMENT_DEFS_ID, 'sortOrder', false, 0, 9999);  // Removed default for required field
        await createDatetimeAttribute(ACHIEVEMENT_DEFS_ID, 'createdAt', true);

        // Indexes
        await createIndex(ACHIEVEMENT_DEFS_ID, 'idx_modId', 'key', ['modId']);
        await createIndex(ACHIEVEMENT_DEFS_ID, 'idx_category', 'key', ['category']);
        await createIndex(ACHIEVEMENT_DEFS_ID, 'idx_hidden', 'key', ['isHidden']);

        // =============================================
        // 2. CREATE USER_ACHIEVEMENTS COLLECTION
        // =============================================
        console.log('[Migration 003] Creating USER_ACHIEVEMENTS collection...');
        
        await createCollection(USER_ACHIEVEMENTS_ID, 'User Achievements');

        // Attributes
        await createStringAttribute(USER_ACHIEVEMENTS_ID, 'userId', 255, true);
        await createStringAttribute(USER_ACHIEVEMENTS_ID, 'achievementId', 255, true);
        await createIntegerAttribute(USER_ACHIEVEMENTS_ID, 'progress', false, 0, 100, 0);  // Changed to required=false for default
        await createBooleanAttribute(USER_ACHIEVEMENTS_ID, 'isUnlocked', false, false);  // Changed to required=false for default
        await createDatetimeAttribute(USER_ACHIEVEMENTS_ID, 'unlockedAt', false);
        await createBooleanAttribute(USER_ACHIEVEMENTS_ID, 'notified', false, false);
        await createDatetimeAttribute(USER_ACHIEVEMENTS_ID, 'createdAt', true);
        await createDatetimeAttribute(USER_ACHIEVEMENTS_ID, 'updatedAt', true);

        // Indexes
        await createIndex(USER_ACHIEVEMENTS_ID, 'idx_user', 'key', ['userId']);
        await createIndex(USER_ACHIEVEMENTS_ID, 'idx_achievement', 'key', ['achievementId']);
        await createIndex(USER_ACHIEVEMENTS_ID, 'idx_user_achievement', 'unique', ['userId', 'achievementId']);
        await createIndex(USER_ACHIEVEMENTS_ID, 'idx_unlocked', 'key', ['isUnlocked']);

        // =============================================
        // 3. CREATE USER_PROGRESSION COLLECTION
        // =============================================
        console.log('[Migration 003] Creating USER_PROGRESSION collection...');
        
        await createCollection(USER_PROGRESSION_ID, 'User Progression');

        // Attributes
        await createStringAttribute(USER_PROGRESSION_ID, 'userId', 255, true);
        await createStringAttribute(USER_PROGRESSION_ID, 'modId', 255, true);
        await createIntegerAttribute(USER_PROGRESSION_ID, 'xp', false, 0, undefined, 0);  // Changed to required=false for default
        await createIntegerAttribute(USER_PROGRESSION_ID, 'level', false, 1, 999, 1);  // Changed to required=false for default
        await createIntegerAttribute(USER_PROGRESSION_ID, 'xpToNextLevel', false, 1, undefined, 100);  // Changed to required=false for default
        await createIntegerAttribute(USER_PROGRESSION_ID, 'totalXpEarned', false, 0, undefined, 0);  // Changed to required=false for default
        await createIntegerAttribute(USER_PROGRESSION_ID, 'prestigeLevel', false, 0, 100, 0);
        await createStringAttribute(USER_PROGRESSION_ID, 'titles', 5000, false); // JSON Array
        await createDatetimeAttribute(USER_PROGRESSION_ID, 'createdAt', true);
        await createDatetimeAttribute(USER_PROGRESSION_ID, 'updatedAt', true);

        // Indexes
        await createIndex(USER_PROGRESSION_ID, 'idx_user', 'key', ['userId']);
        await createIndex(USER_PROGRESSION_ID, 'idx_mod', 'key', ['modId']);
        await createIndex(USER_PROGRESSION_ID, 'idx_user_mod', 'unique', ['userId', 'modId']);
        await createIndex(USER_PROGRESSION_ID, 'idx_level', 'key', ['level']);

        // =============================================
        // 4. AUTO-QA: Verify all collections
        // =============================================
        const achievementDefsExists = await verifyCollectionExists(ACHIEVEMENT_DEFS_ID);
        const userAchievementsExists = await verifyCollectionExists(USER_ACHIEVEMENTS_ID);
        const userProgressionExists = await verifyCollectionExists(USER_PROGRESSION_ID);
        
        if (!achievementDefsExists || !userAchievementsExists || !userProgressionExists) {
            throw new Error('AUTO-QA FAILED: Progression collections were not created');
        }

        console.log('[Migration 003] ✅ All Progression System collections created successfully');
    },

    down: async () => {
        console.log('[Migration 003] Rolling back Progression System collections...');
        await deleteCollection(USER_PROGRESSION_ID);
        await deleteCollection(USER_ACHIEVEMENTS_ID);
        await deleteCollection(ACHIEVEMENT_DEFS_ID);
        console.log('[Migration 003] ✅ Progression System collections deleted');
    }
};
