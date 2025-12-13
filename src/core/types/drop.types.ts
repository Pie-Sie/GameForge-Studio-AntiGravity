/**
 * Drop System Types
 * 
 * Type definitions for the Drop System (MASTERPLAN Phase 2.0)
 * 
 * @version 1.0.0
 * @date 2025-12-06
 */

/**
 * Drop Entry - Single item in a drop table
 */
export interface DropEntry {
  /** Unique item ID */
  itemId: string;
  
  /** Chance weight (0.0-1.0) */
  chance: number;
  
  /** Quantity range for this item */
  quantity: {
    min: number;
    max: number;
  };

  /** Optional: Item rarity label */
  rarity?: string;
  
  /** Optional: Cross-mod drop target */
  targetModId?: string;
  
  /** Optional: Additional conditions */
  conditions?: Record<string, unknown>;
}

/**
 * Drop Table Document - Database representation
 * Stored in 'drop_tables' collection (Template-Admin-DB)
 */
export interface DropTableDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** Unique table ID */
  tableId: string;
  
  /** Display name */
  name: string;
  
  /** Mod ID that owns this table */
  modId: string;
  
  /** What triggers this drop table */
  triggerType: 'task_complete' | 'achievement' | 'manual' | 'event';
  
  /** Optional: Condition for trigger (JSON) */
  triggerCondition?: string;
  
  /** Array of drop entries (stored as JSON string) */
  entries: string;
  
  /** Is this table active? */
  isActive: boolean;
  
  /** Priority for multiple drops (1-100) */
  priority?: number;
  
  /** Creation timestamp */
  createdAt: string;
  
  /** Last update timestamp */
  updatedAt: string;
}

/**
 * Launcher Drop Rule Document
 * Stored in 'launcher_drop_rules' collection (GameForge User-DB)
 * Used for cross-mod drop routing
 */
export interface LauncherDropRuleDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** Unique rule ID */
  ruleId: string;
  
  /** Source mod ID */
  sourceModId: string;
  
  /** Target mod ID */
  targetModId: string;
  
  /** Event that triggers this rule */
  eventType: 'task_complete' | 'achievement_unlock' | 'level_up' | 'custom';
  
  /** Reference to drop table ID */
  dropTableId?: string;
  
  /** Type of reward to give */
  rewardType?: 'xp' | 'item' | 'currency' | 'cosmetic';
  
  /** Reward configuration (JSON) */
  rewardConfig?: string;
  
  /** Is this rule enabled? */
  isEnabled: boolean;
  
  /** Creation timestamp */
  createdAt: string;
}

/**
 * Result of a drop roll (single drop execution)
 */
export interface DropResult {
  /** Was the roll successful? */
  success: boolean;
  
  /** Unique drop execution identifier */
  dropId: string;

  /** Items granted by this roll */
  items: Array<{
    itemId: string;
    quantity: number;
    rarity?: string;
  }>;
  
  /** Target mod that should receive the rewards */
  targetModId: string;

  /** Optional: Error message when roll failed */
  error?: string;
}

/**
 * Achievement Definition Document
 * Stored in 'achievement_definitions' collection
 */
export interface AchievementDefinitionDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** Unique achievement ID */
  achievementId: string;
  
  /** Mod ID that defines this achievement */
  modId: string;
  
  /** Display name */
  name: string;
  
  /** Description */
  description?: string;
  
  /** Icon URL */
  iconUrl?: string;
  
  /** Category for grouping */
  category?: string;
  
  /** Type of condition to unlock */
  conditionType: 'reach_level' | 'complete_tasks' | 'collect_items' | 'custom';
  
  /** Condition configuration (JSON) */
  conditionConfig: string;
  
  /** Reward configuration (JSON) */
  rewardConfig?: string;
  
  /** Hidden from user view until unlocked */
  isHidden?: boolean;
  
  /** Sort order in lists */
  sortOrder?: number;
  
  /** Creation timestamp */
  createdAt: string;
}

/**
 * User Achievement Document
 * Junction table tracking user progress on achievements
 * Stored in 'user_achievements' collection
 */
export interface UserAchievementDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** User ID */
  userId: string;
  
  /** Achievement ID */
  achievementId: string;
  
  /** Progress percentage (0-100) */
  progress: number;
  
  /** Has user unlocked this? */
  isUnlocked: boolean;
  
  /** When was it unlocked */
  unlockedAt?: string;
  
  /** User already notified? */
  notified?: boolean;
  
  /** Creation timestamp */
  createdAt: string;
  
  /** Last update timestamp */
  updatedAt: string;
}

/**
 * User Progression Document
 * Tracks XP, levels, progression per user per mod
 * Stored in 'user_progression' collection
 */
export interface UserProgressionDocument {
  /** Appwrite document ID */
  $id: string;
  
  /** User ID */
  userId: string;
  
  /** Mod ID */
  modId: string;
  
  /** Current XP */
  xp: number;
  
  /** Current level */
  level: number;
  
  /** XP needed to reach next level */
  xpToNextLevel: number;
  
  /** Total XP ever earned */
  totalXpEarned: number;
  
  /** Prestige/reset level (optional) */
  prestigeLevel?: number;
  
  /** Titles earned (JSON array) */
  titles?: string;
  
  /** Creation timestamp */
  createdAt: string;
  
  /** Last update timestamp */
  updatedAt: string;
}

/**
 * Drop Event - Fired when something should trigger a drop
 */
export interface DropEvent {
  /** Event type that triggered the drop */
  eventType: 'task_complete' | 'achievement' | 'manual' | 'event';
  
  /** Source mod ID */
  sourceModId: string;
  
  /** Target mod ID (optional, for cross-mod drops) */
  targetModId?: string;
  
  /** Drop table ID to use */
  dropTableId?: string;
  
  /** Additional context data */
  context: Record<string, any>;
}

/**
 * Pending Drop - Drop waiting to be claimed
 */
export interface PendingDrop {
  /** Unique drop ID */
  dropId: string;
  
  /** User who earned this drop */
  userId: string;
  
  /** Items to give */
  items: Array<{
    itemId: string;
    quantity: number;
    rarity?: string;
  }>;
  
  /** Source mod */
  sourceModId: string;
  
  /** Target mod (where to deliver) */
  targetModId: string;
  
  /** When was it created */
  createdAt: string;
  
  /** When does it expire (optional) */
  expiresAt?: string;
}

/**
 * Claimed Drop - Drop that has been claimed
 */
export interface ClaimedDrop extends PendingDrop {
  /** When was it claimed */
  claimedAt: string;
  
  /** Status of the claim */
  status: 'claimed' | 'expired' | 'failed';
}
