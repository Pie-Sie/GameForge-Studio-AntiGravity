/**
 * DropTable.ts
 * 
 * Schema Definition & Validation for Drop System Database Collections
 * (Phase 2.2.1)
 * 
 * This file provides type-safe schema definitions and runtime validators
 * for Drop System collections.
 * 
 * Collections:
 *   - drop_tables: Template-Admin-DB (per-template isolation)
 *   - launcher_drop_rules: GameForge User-DB (cross-mod routing)
 * 
 * @version 1.0.0
 * @date 2025-12-13
 */

import {
  DropEntry,
  DropTableDocument,
  LauncherDropRuleDocument,
  DropResult
} from '../../types/drop.types';

// ============================================================================
// SCHEMA CONSTANTS
// ============================================================================

/**
 * Collection IDs for Drop System
 * These match the IDs created by migration 002_create_drop_tables.ts
 */
export const DROP_SYSTEM_COLLECTIONS = {
  DROP_TABLES: 'drop_tables',
  LAUNCHER_DROP_RULES: 'launcher_drop_rules'
} as const;

/**
 * Trigger Type Enum (enforced at DB level via Enum Attribute)
 */
export const TRIGGER_TYPES = [
  'task_complete',
  'achievement',
  'manual',
  'event'
] as const;

export type TriggerType = typeof TRIGGER_TYPES[number];

/**
 * Event Type Enum for Launcher Drop Rules
 */
export const LAUNCHER_EVENT_TYPES = [
  'task_complete',
  'achievement_unlock',
  'level_up',
  'custom'
] as const;

export type LauncherEventType = typeof LAUNCHER_EVENT_TYPES[number];

/**
 * Reward Type Enum
 */
export const REWARD_TYPES = [
  'xp',
  'item',
  'currency',
  'cosmetic'
] as const;

export type RewardType = typeof REWARD_TYPES[number];

// ============================================================================
// SCHEMA VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate a DropEntry object
 * 
 * @param entry - The drop entry to validate
 * @returns true if valid, throws error otherwise
 */
export function validateDropEntry(entry: unknown): entry is DropEntry {
  if (typeof entry !== 'object' || entry === null) {
    throw new Error('[DropTableSchema] Invalid DropEntry: must be an object');
  }

  const e = entry as any;

  if (typeof e.itemId !== 'string' || e.itemId.length === 0) {
    throw new Error('[DropTableSchema] Invalid DropEntry: itemId must be a non-empty string');
  }

  if (typeof e.chance !== 'number' || e.chance < 0 || e.chance > 1) {
    throw new Error('[DropTableSchema] Invalid DropEntry: chance must be a number between 0 and 1');
  }

  if (typeof e.quantity !== 'object' || e.quantity === null) {
    throw new Error('[DropTableSchema] Invalid DropEntry: quantity must be an object');
  }

  if (typeof e.quantity.min !== 'number' || e.quantity.min < 0) {
    throw new Error('[DropTableSchema] Invalid DropEntry: quantity.min must be a non-negative number');
  }

  if (typeof e.quantity.max !== 'number' || e.quantity.max < e.quantity.min) {
    throw new Error('[DropTableSchema] Invalid DropEntry: quantity.max must be >= quantity.min');
  }

  // Optional fields
  if (e.rarity !== undefined && typeof e.rarity !== 'string') {
    throw new Error('[DropTableSchema] Invalid DropEntry: rarity must be a string');
  }

  if (e.targetModId !== undefined && typeof e.targetModId !== 'string') {
    throw new Error('[DropTableSchema] Invalid DropEntry: targetModId must be a string');
  }

  if (e.conditions !== undefined && (typeof e.conditions !== 'object' || Array.isArray(e.conditions))) {
    throw new Error('[DropTableSchema] Invalid DropEntry: conditions must be an object');
  }

  return true;
}

/**
 * Validate a DropTableDocument before DB write
 * 
 * @param doc - The drop table document to validate
 * @returns true if valid, throws error otherwise
 */
export function validateDropTableDocument(doc: unknown): doc is DropTableDocument {
  if (typeof doc !== 'object' || doc === null) {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: must be an object');
  }

  const d = doc as any;

  // Required fields
  if (typeof d.tableId !== 'string' || d.tableId.length === 0) {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: tableId required');
  }

  if (typeof d.name !== 'string' || d.name.length === 0) {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: name required');
  }

  if (typeof d.modId !== 'string' || d.modId.length === 0) {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: modId required');
  }

  if (!TRIGGER_TYPES.includes(d.triggerType)) {
    throw new Error(`[DropTableSchema] Invalid DropTableDocument: triggerType must be one of ${TRIGGER_TYPES.join(', ')}`);
  }

  if (typeof d.entries !== 'string') {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: entries must be a JSON string');
  }

  // Validate entries JSON content
  try {
    const parsedEntries = JSON.parse(d.entries);
    if (!Array.isArray(parsedEntries)) {
      throw new Error('[DropTableSchema] entries must be a JSON array');
    }
    parsedEntries.forEach((entry, idx) => {
      try {
        validateDropEntry(entry);
      } catch (err: any) {
        throw new Error(`[DropTableSchema] entries[${idx}]: ${err.message}`);
      }
    });
  } catch (err: any) {
    throw new Error(`[DropTableSchema] Invalid entries JSON: ${err.message}`);
  }

  if (typeof d.isActive !== 'boolean') {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: isActive must be a boolean');
  }

  // Optional fields
  if (d.triggerCondition !== undefined && typeof d.triggerCondition !== 'string') {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: triggerCondition must be a string');
  }

  if (d.priority !== undefined && (typeof d.priority !== 'number' || d.priority < 0 || d.priority > 100)) {
    throw new Error('[DropTableSchema] Invalid DropTableDocument: priority must be 0-100');
  }

  return true;
}

/**
 * Validate a LauncherDropRuleDocument before DB write
 * 
 * @param doc - The launcher drop rule document to validate
 * @returns true if valid, throws error otherwise
 */
export function validateLauncherDropRuleDocument(doc: unknown): doc is LauncherDropRuleDocument {
  if (typeof doc !== 'object' || doc === null) {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: must be an object');
  }

  const d = doc as any;

  // Required fields
  if (typeof d.ruleId !== 'string' || d.ruleId.length === 0) {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: ruleId required');
  }

  if (typeof d.sourceModId !== 'string' || d.sourceModId.length === 0) {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: sourceModId required');
  }

  if (typeof d.targetModId !== 'string' || d.targetModId.length === 0) {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: targetModId required');
  }

  if (!LAUNCHER_EVENT_TYPES.includes(d.eventType)) {
    throw new Error(`[DropTableSchema] Invalid LauncherDropRuleDocument: eventType must be one of ${LAUNCHER_EVENT_TYPES.join(', ')}`);
  }

  if (typeof d.isEnabled !== 'boolean') {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: isEnabled must be a boolean');
  }

  // Optional fields
  if (d.dropTableId !== undefined && typeof d.dropTableId !== 'string') {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: dropTableId must be a string');
  }

  if (d.rewardType !== undefined && !REWARD_TYPES.includes(d.rewardType)) {
    throw new Error(`[DropTableSchema] Invalid LauncherDropRuleDocument: rewardType must be one of ${REWARD_TYPES.join(', ')}`);
  }

  if (d.rewardConfig !== undefined && typeof d.rewardConfig !== 'string') {
    throw new Error('[DropTableSchema] Invalid LauncherDropRuleDocument: rewardConfig must be a JSON string');
  }

  return true;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Parse and validate entries JSON from DropTableDocument
 * 
 * @param entriesJson - JSON string of drop entries
 * @returns Parsed and validated array of DropEntry
 */
export function parseDropTableEntries(entriesJson: string): DropEntry[] {
  try {
    const parsed = JSON.parse(entriesJson);
    if (!Array.isArray(parsed)) {
      throw new Error('entries must be an array');
    }
    parsed.forEach(validateDropEntry);
    return parsed;
  } catch (err: any) {
    throw new Error(`[DropTableSchema] Failed to parse entries: ${err.message}`);
  }
}

/**
 * Serialize DropEntry array to JSON string for DB storage
 * 
 * @param entries - Array of drop entries
 * @returns JSON string
 */
export function serializeDropTableEntries(entries: DropEntry[]): string {
  entries.forEach(validateDropEntry);
  return JSON.stringify(entries);
}

/**
 * Create a default empty DropTableDocument
 * 
 * @param modId - Mod ID that owns this table
 * @param name - Display name for the table
 * @returns Partial DropTableDocument ready for DB creation
 */
export function createDefaultDropTable(modId: string, name: string): Partial<DropTableDocument> {
  return {
    tableId: crypto.randomUUID(),
    name,
    modId,
    triggerType: 'manual',
    entries: JSON.stringify([]),
    isActive: true,
    priority: 50,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * Create a default empty LauncherDropRuleDocument
 * 
 * @param sourceModId - Source mod ID
 * @param targetModId - Target mod ID
 * @returns Partial LauncherDropRuleDocument ready for DB creation
 */
export function createDefaultLauncherDropRule(
  sourceModId: string,
  targetModId: string
): Partial<LauncherDropRuleDocument> {
  return {
    ruleId: crypto.randomUUID(),
    sourceModId,
    targetModId,
    eventType: 'task_complete',
    isEnabled: true,
    createdAt: new Date().toISOString()
  };
}

// ============================================================================
// RE-EXPORTS
// ============================================================================

export type {
  DropEntry,
  DropTableDocument,
  LauncherDropRuleDocument,
  DropResult
};
