/**
 * DropTable.test.ts
 * 
 * Unit Tests for Drop Table Schema Validation (Phase 2.2.1)
 * 
 * @version 1.0.0
 * @date 2025-12-13
 */

import {
  validateDropEntry,
  validateDropTableDocument,
  validateLauncherDropRuleDocument,
  parseDropTableEntries,
  serializeDropTableEntries,
  createDefaultDropTable,
  createDefaultLauncherDropRule
} from '../../src/core/data/schema/DropTable';

import type {
  DropEntry,
  DropTableDocument,
  LauncherDropRuleDocument
} from '../../src/core/types/drop.types';

describe('Drop Table Schema Validation', () => {
  describe('validateDropEntry', () => {
    it('should validate a valid drop entry', () => {
      const entry: DropEntry = {
        itemId: 'test-item',
        chance: 0.5,
        quantity: { min: 1, max: 5 }
      };

      expect(() => validateDropEntry(entry)).not.toThrow();
    });

    it('should reject entry with invalid chance (> 1)', () => {
      const entry: any = {
        itemId: 'test-item',
        chance: 1.5,
        quantity: { min: 1, max: 5 }
      };

      expect(() => validateDropEntry(entry)).toThrow('chance must be a number between 0 and 1');
    });

    it('should reject entry with negative chance', () => {
      const entry: any = {
        itemId: 'test-item',
        chance: -0.1,
        quantity: { min: 1, max: 5 }
      };

      expect(() => validateDropEntry(entry)).toThrow('chance must be a number between 0 and 1');
    });

    it('should reject entry with quantity.max < quantity.min', () => {
      const entry: any = {
        itemId: 'test-item',
        chance: 0.5,
        quantity: { min: 10, max: 5 }
      };

      expect(() => validateDropEntry(entry)).toThrow('quantity.max must be >= quantity.min');
    });

    it('should accept optional fields (rarity, targetModId)', () => {
      const entry: DropEntry = {
        itemId: 'test-item',
        chance: 0.5,
        quantity: { min: 1, max: 5 },
        rarity: 'legendary',
        targetModId: 'launcher-app'
      };

      expect(() => validateDropEntry(entry)).not.toThrow();
    });
  });

  describe('validateDropTableDocument', () => {
    const validDoc: Partial<DropTableDocument> = {
      tableId: 'test-table-id',
      name: 'Test Table',
      modId: 'test-mod',
      triggerType: 'manual',
      entries: JSON.stringify([
        { itemId: 'item1', chance: 0.5, quantity: { min: 1, max: 3 } }
      ]),
      isActive: true,
      priority: 50,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    it('should validate a valid drop table document', () => {
      expect(() => validateDropTableDocument(validDoc as DropTableDocument)).not.toThrow();
    });

    it('should reject document with invalid triggerType', () => {
      const invalidDoc = {
        ...validDoc,
        triggerType: 'invalid_trigger'
      };

      expect(() => validateDropTableDocument(invalidDoc as any)).toThrow('triggerType must be one of');
    });

    it('should reject document with invalid entries JSON', () => {
      const invalidDoc = {
        ...validDoc,
        entries: 'not-valid-json'
      };

      expect(() => validateDropTableDocument(invalidDoc as any)).toThrow('Invalid entries JSON');
    });

    it('should reject document with entries not being an array', () => {
      const invalidDoc = {
        ...validDoc,
        entries: JSON.stringify({ itemId: 'item1' }) // Object instead of array
      };

      expect(() => validateDropTableDocument(invalidDoc as any)).toThrow('entries must be a JSON array');
    });

    it('should validate nested entries with individual validations', () => {
      const docWithInvalidEntry = {
        ...validDoc,
        entries: JSON.stringify([
          { itemId: 'item1', chance: 0.5, quantity: { min: 1, max: 3 } },
          { itemId: 'item2', chance: 1.5, quantity: { min: 1, max: 3 } } // Invalid chance
        ])
      };

      expect(() => validateDropTableDocument(docWithInvalidEntry as any)).toThrow('entries[1]');
    });
  });

  describe('validateLauncherDropRuleDocument', () => {
    const validRule: Partial<LauncherDropRuleDocument> = {
      ruleId: 'test-rule-id',
      sourceModId: 'source-mod',
      targetModId: 'target-mod',
      eventType: 'task_complete',
      isEnabled: true,
      createdAt: new Date().toISOString()
    };

    it('should validate a valid launcher drop rule', () => {
      expect(() => validateLauncherDropRuleDocument(validRule as LauncherDropRuleDocument)).not.toThrow();
    });

    it('should reject rule with invalid eventType', () => {
      const invalidRule = {
        ...validRule,
        eventType: 'invalid_event'
      };

      expect(() => validateLauncherDropRuleDocument(invalidRule as any)).toThrow('eventType must be one of');
    });

    it('should accept optional dropTableId and rewardType', () => {
      const ruleWithOptionals: Partial<LauncherDropRuleDocument> = {
        ...validRule,
        dropTableId: 'some-table-id',
        rewardType: 'xp',
        rewardConfig: JSON.stringify({ amount: 100 })
      };

      expect(() => validateLauncherDropRuleDocument(ruleWithOptionals as LauncherDropRuleDocument)).not.toThrow();
    });
  });

  describe('parseDropTableEntries', () => {
    it('should parse and validate valid JSON entries', () => {
      const json = JSON.stringify([
        { itemId: 'item1', chance: 0.5, quantity: { min: 1, max: 3 } },
        { itemId: 'item2', chance: 0.3, quantity: { min: 2, max: 5 } }
      ]);

      const result = parseDropTableEntries(json);
      expect(result).toHaveLength(2);
      expect(result[0].itemId).toBe('item1');
    });

    it('should throw on invalid JSON', () => {
      expect(() => parseDropTableEntries('not-valid-json')).toThrow('Failed to parse entries');
    });

    it('should throw if entries is not an array', () => {
      const json = JSON.stringify({ itemId: 'item1' });
      expect(() => parseDropTableEntries(json)).toThrow('entries must be an array');
    });
  });

  describe('serializeDropTableEntries', () => {
    it('should serialize valid entries to JSON string', () => {
      const entries: DropEntry[] = [
        { itemId: 'item1', chance: 0.5, quantity: { min: 1, max: 3 } },
        { itemId: 'item2', chance: 0.3, quantity: { min: 2, max: 5 } }
      ];

      const result = serializeDropTableEntries(entries);
      expect(typeof result).toBe('string');
      expect(JSON.parse(result)).toEqual(entries);
    });

    it('should throw if any entry is invalid', () => {
      const entries: any[] = [
        { itemId: 'item1', chance: 0.5, quantity: { min: 1, max: 3 } },
        { itemId: 'item2', chance: 1.5, quantity: { min: 2, max: 5 } } // Invalid
      ];

      expect(() => serializeDropTableEntries(entries)).toThrow();
    });
  });

  describe('createDefaultDropTable', () => {
    it('should create a valid default drop table', () => {
      const table = createDefaultDropTable('test-mod', 'Test Table');

      expect(table.modId).toBe('test-mod');
      expect(table.name).toBe('Test Table');
      expect(table.triggerType).toBe('manual');
      expect(table.isActive).toBe(true);
      expect(table.priority).toBe(50);
      expect(table.entries).toBe(JSON.stringify([]));
    });
  });

  describe('createDefaultLauncherDropRule', () => {
    it('should create a valid default launcher drop rule', () => {
      const rule = createDefaultLauncherDropRule('source-mod', 'target-mod');

      expect(rule.sourceModId).toBe('source-mod');
      expect(rule.targetModId).toBe('target-mod');
      expect(rule.eventType).toBe('task_complete');
      expect(rule.isEnabled).toBe(true);
    });
  });
});
