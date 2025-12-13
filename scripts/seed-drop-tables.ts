/**
 * seed-drop-tables.ts
 * 
 * Seed script for Drop System test data (Phase 2.2.1)
 * Creates sample drop tables and launcher drop rules for testing
 * 
 * USAGE:
 *   npx tsx scripts/seed-drop-tables.ts
 * 
 * @version 1.0.0
 * @date 2025-12-13
 */

import { Client, Databases } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';
import {
  DropTableDocument,
  LauncherDropRuleDocument,
  DropEntry
} from '../src/core/types/drop.types';
import {
  validateDropTableDocument,
  validateLauncherDropRuleDocument,
  serializeDropTableEntries
} from '../src/core/data/schema/DropTable';

// Initialize Appwrite client
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const client = new Client()
  .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
  .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
  .setKey(process.env.VITE_APPWRITE_API_KEY!);

const databases = new Databases(client);
const DATABASE_ID = process.env.VITE_APPWRITE_DATABASE_ID || 'gameforge-db';

const COLLECTION_DROP_TABLES = 'drop_tables';
const COLLECTION_LAUNCHER_DROP_RULES = 'launcher_drop_rules';

// ============================================================================
// SAMPLE DROP ENTRIES
// ============================================================================

const sampleDrops: Record<string, DropEntry[]> = {
  'common-loot': [
    {
      itemId: 'item_coin_copper',
      chance: 0.5,
      quantity: { min: 1, max: 5 },
      rarity: 'common'
    },
    {
      itemId: 'item_coin_silver',
      chance: 0.3,
      quantity: { min: 1, max: 3 },
      rarity: 'uncommon'
    },
    {
      itemId: 'item_coin_gold',
      chance: 0.15,
      quantity: { min: 1, max: 2 },
      rarity: 'rare'
    },
    {
      itemId: 'item_gem_ruby',
      chance: 0.05,
      quantity: { min: 1, max: 1 },
      rarity: 'legendary'
    }
  ],
  'quest-rewards': [
    {
      itemId: 'item_xp_small',
      chance: 1.0,
      quantity: { min: 100, max: 150 },
      rarity: 'common'
    },
    {
      itemId: 'item_potion_health',
      chance: 0.7,
      quantity: { min: 1, max: 3 },
      rarity: 'common'
    },
    {
      itemId: 'item_weapon_sword',
      chance: 0.25,
      quantity: { min: 1, max: 1 },
      rarity: 'rare'
    }
  ],
  'rare-boss-loot': [
    {
      itemId: 'item_artifact_legendary',
      chance: 0.01,
      quantity: { min: 1, max: 1 },
      rarity: 'legendary'
    },
    {
      itemId: 'item_gem_diamond',
      chance: 0.05,
      quantity: { min: 1, max: 2 },
      rarity: 'epic'
    },
    {
      itemId: 'item_weapon_legendary',
      chance: 0.1,
      quantity: { min: 1, max: 1 },
      rarity: 'epic'
    },
    {
      itemId: 'item_coin_gold',
      chance: 0.5,
      quantity: { min: 10, max: 50 },
      rarity: 'rare'
    }
  ],
  'cross-mod-test': [
    {
      itemId: 'launcher_cosmetic_hat',
      chance: 0.8,
      quantity: { min: 1, max: 1 },
      rarity: 'common',
      targetModId: 'launcher-app'
    },
    {
      itemId: 'launcher_xp',
      chance: 1.0,
      quantity: { min: 50, max: 100 },
      rarity: 'common',
      targetModId: 'launcher-app'
    }
  ]
};

// ============================================================================
// SAMPLE DROP TABLES
// ============================================================================

const sampleTables: Partial<DropTableDocument>[] = [
  {
    tableId: crypto.randomUUID(),
    name: 'Common Loot (Test)',
    modId: 'dev-test-mod-001',
    triggerType: 'manual',
    entries: serializeDropTableEntries(sampleDrops['common-loot']),
    isActive: true,
    priority: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    tableId: crypto.randomUUID(),
    name: 'Quest Rewards (Test)',
    modId: 'dev-test-mod-001',
    triggerType: 'task_complete',
    triggerCondition: JSON.stringify({ taskType: 'quest_main' }),
    entries: serializeDropTableEntries(sampleDrops['quest-rewards']),
    isActive: true,
    priority: 70,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    tableId: crypto.randomUUID(),
    name: 'Rare Boss Loot (Test)',
    modId: 'dev-test-mod-001',
    triggerType: 'achievement',
    triggerCondition: JSON.stringify({ achievementId: 'boss_defeated' }),
    entries: serializeDropTableEntries(sampleDrops['rare-boss-loot']),
    isActive: true,
    priority: 90,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    tableId: crypto.randomUUID(),
    name: 'Cross-Mod Drop Test',
    modId: 'dev-test-mod-002',
    triggerType: 'event',
    triggerCondition: JSON.stringify({ eventType: 'daily_login' }),
    entries: serializeDropTableEntries(sampleDrops['cross-mod-test']),
    isActive: true,
    priority: 60,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// ============================================================================
// SAMPLE LAUNCHER DROP RULES
// ============================================================================

const sampleRules: Partial<LauncherDropRuleDocument>[] = [
  {
    ruleId: crypto.randomUUID(),
    sourceModId: 'dev-test-mod-001',
    targetModId: 'launcher-app',
    eventType: 'task_complete',
    dropTableId: undefined, // Will be filled with actual tableId after seeding
    rewardType: 'xp',
    rewardConfig: JSON.stringify({ amount: 100 }),
    isEnabled: true,
    createdAt: new Date().toISOString()
  },
  {
    ruleId: crypto.randomUUID(),
    sourceModId: 'dev-test-mod-002',
    targetModId: 'launcher-app',
    eventType: 'achievement_unlock',
    dropTableId: undefined,
    rewardType: 'cosmetic',
    rewardConfig: JSON.stringify({ cosmeticId: 'hat_legendary' }),
    isEnabled: true,
    createdAt: new Date().toISOString()
  }
];

// ============================================================================
// SEED FUNCTIONS
// ============================================================================

async function seedDropTables(): Promise<void> {
  console.log('[Seed] Starting Drop Tables seeding...');

  for (const table of sampleTables) {
    try {
      // Validate before insert
      validateDropTableDocument(table as DropTableDocument);

      // Insert into database
      const doc = await databases.createDocument(
        DATABASE_ID,
        COLLECTION_DROP_TABLES,
        table.tableId!,
        table
      );

      console.log(`[Seed] ✓ Created Drop Table: ${table.name} (${doc.$id})`);
    } catch (error: any) {
      console.error(`[Seed] ✗ Failed to seed table "${table.name}":`, error.message);
    }
  }

  console.log('[Seed] Drop Tables seeding complete.');
}

async function seedLauncherDropRules(): Promise<void> {
  console.log('[Seed] Starting Launcher Drop Rules seeding...');

  for (const rule of sampleRules) {
    try {
      // Validate before insert
      validateLauncherDropRuleDocument(rule as LauncherDropRuleDocument);

      // Insert into database
      const doc = await databases.createDocument(
        DATABASE_ID,
        COLLECTION_LAUNCHER_DROP_RULES,
        rule.ruleId!,
        rule
      );

      console.log(`[Seed] ✓ Created Launcher Drop Rule: ${rule.sourceModId} -> ${rule.targetModId} (${doc.$id})`);
    } catch (error: any) {
      console.error(`[Seed] ✗ Failed to seed rule "${rule.sourceModId} -> ${rule.targetModId}":`, error.message);
    }
  }

  console.log('[Seed] Launcher Drop Rules seeding complete.');
}

async function deleteSeedData(): Promise<void> {
  console.log('[Seed] Deleting existing seed data...');

  try {
    // Get all documents
    const tablesResponse = await databases.listDocuments(DATABASE_ID, COLLECTION_DROP_TABLES);
    const rulesResponse = await databases.listDocuments(DATABASE_ID, COLLECTION_LAUNCHER_DROP_RULES);

    // Delete drop tables
    for (const doc of tablesResponse.documents) {
      await databases.deleteDocument(DATABASE_ID, COLLECTION_DROP_TABLES, doc.$id);
      console.log(`[Seed] ✓ Deleted Drop Table: ${doc.$id}`);
    }

    // Delete launcher drop rules
    for (const doc of rulesResponse.documents) {
      await databases.deleteDocument(DATABASE_ID, COLLECTION_LAUNCHER_DROP_RULES, doc.$id);
      console.log(`[Seed] ✓ Deleted Launcher Drop Rule: ${doc.$id}`);
    }

    console.log('[Seed] Seed data deletion complete.');
  } catch (error: any) {
    console.error('[Seed] ✗ Failed to delete seed data:', error.message);
  }
}

// ============================================================================
// MAIN
// ============================================================================

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const shouldDelete = args.includes('--delete');

  console.log('========================================');
  console.log('  DROP SYSTEM SEED SCRIPT');
  console.log('  Phase 2.2.1 - Database Schema');
  console.log('========================================');
  console.log('');

  if (shouldDelete) {
    await deleteSeedData();
    return;
  }

  await seedDropTables();
  console.log('');
  await seedLauncherDropRules();

  console.log('');
  console.log('========================================');
  console.log('  SEEDING COMPLETE');
  console.log('  Run with --delete to remove seed data');
  console.log('========================================');
}

main().catch((error) => {
  console.error('[Seed] Fatal error:', error);
  process.exit(1);
});
