import { EquipmentManager } from '../../src/core/equipment/EquipmentManager';
import { InventoryManager } from '../../src/core/inventory/InventoryManager';
import { StatManager } from '../../src/core/ecs/StatManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { EquippableItem } from '../../src/types/Equipment.types';
import type { Item } from '../../src/types/Inventory.types';

// Mock EntityManager
jest.mock('../../src/core/ecs/EntityManager', () => ({
  EntityManager: {
    getInstance: jest.fn(() => ({
      getEntity: jest.fn((id: string) => {
        if (id === 'invalid-entity') return undefined;
        return { id, components: [] };
      }),
    })),
  },
}));

// Mock EventBus
const mockPublish = jest.fn();
const mockSubscribe = jest.fn();
jest.mock('../../src/core/ecs/EventBus', () => ({
  EventBus: {
    getInstance: jest.fn(() => ({
      publish: mockPublish,
      subscribe: mockSubscribe,
    })),
  },
}));

describe('EquipmentManager - Equipment Operations', () => {
  let equipmentManager: EquipmentManager;
  let inventoryManager: InventoryManager;
  let statManager: StatManager;
  let entityId: string;

  beforeEach(() => {
    // Reset singletons
    (EquipmentManager as any).instance = undefined;
    (InventoryManager as any).instance = undefined;
    (StatManager as any).instance = undefined;

    equipmentManager = EquipmentManager.getInstance();
    inventoryManager = InventoryManager.getInstance();
    statManager = StatManager.getInstance();
    mockPublish.mockClear();

    entityId = 'player-1';

    // Create inventory
    inventoryManager.createInventory(entityId, { maxSlots: 20 });

    // Register stats
    statManager.registerStatDefinition({
      key: 'damage',
      displayName: 'Damage',
      description: 'Attack damage dealt',
      defaultValue: 10,
      min: 0,
      max: 999,
      category: 'combat',
      isDerived: false,
    });

    statManager.registerStatDefinition({
      key: 'defense',
      displayName: 'Defense',
      description: 'Damage reduction',
      defaultValue: 5,
      min: 0,
      max: 999,
      category: 'combat',
      isDerived: false,
    });

    statManager.registerStatDefinition({
      key: 'strength',
      displayName: 'Strength',
      description: 'Physical power attribute',
      defaultValue: 10,
      min: 0,
      max: 999,
      category: 'attribute',
      isDerived: false,
    });

    // Initialize stats
    statManager.setStat(entityId, 'damage', 10);
    statManager.setStat(entityId, 'defense', 5);
    statManager.setStat(entityId, 'strength', 10);

    // Register item templates
    inventoryManager.registerItemTemplate({
      id: 'iron-sword',
      displayName: 'Iron Sword',
      description: 'A basic iron sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });

    inventoryManager.registerItemTemplate({
      id: 'leather-armor',
      displayName: 'Leather Armor',
      description: 'Basic leather armor',
      type: 'armor',
      stackable: false,
      maxStackSize: 1,
      weight: 10,
      volume: 5,
      rarity: 'common',
    });
  });

  it('should equip weapon to weapon slot', () => {
    // Create equippable sword
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(result.success).toBe(true);

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped).toBe(sword);

    // Check stat modifier applied
    const damage = statManager.getStat(entityId, 'damage');
    expect(damage).toBe(20); // 10 base + 10 from sword
  });

  it('should equip armor to chest slot', () => {
    const armor: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('leather-armor', 1),
      isEquippable: true,
      equipmentSlot: 'chest',
      statModifiers: [
        { statKey: 'defense', type: 'flat', value: 15, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, armor, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'chest');

    expect(result.success).toBe(true);

    const defense = statManager.getStat(entityId, 'defense');
    expect(defense).toBe(20); // 5 base + 15 from armor
  });

  it('should unequip item back to inventory', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    const result = equipmentManager.unequipItem(entityId, 'weapon');

    expect(result.success).toBe(true);
    expect(equipmentManager.getEquippedItem(entityId, 'weapon')).toBeNull();

    // Stat modifier removed
    const damage = statManager.getStat(entityId, 'damage');
    expect(damage).toBe(10); // Back to base

    // Item back in inventory
    const inventory = inventoryManager.getInventory(entityId);
    expect(inventory?.slots.some(s => s.item?.templateId === 'iron-sword')).toBe(true);
  });

  it('should replace previously equipped item', () => {
    const sword1: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      id: 'sword-1',
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    const sword2: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      id: 'sword-2',
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 15, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword1, 0);
    inventoryManager.addItem(entityId, sword2, 1);

    equipmentManager.equipItem(entityId, 0, 'weapon');
    const result = equipmentManager.equipItem(entityId, 1, 'weapon');

    expect(result.success).toBe(true);
    expect(result.previousItem?.id).toBe('sword-1');

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped?.id).toBe('sword-2');

    // New stat modifier applied
    const damage = statManager.getStat(entityId, 'damage');
    expect(damage).toBe(25); // 10 base + 15 from sword2
  });

  it('should apply multiple stat modifiers from equipment', () => {
    const magicSword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 20, priority: 10 },
        { statKey: 'defense', type: 'flat', value: 5, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, magicSword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(statManager.getStat(entityId, 'damage')).toBe(30); // 10 + 20
    expect(statManager.getStat(entityId, 'defense')).toBe(10); // 5 + 5
  });

  it('should remove all stat modifiers on unequip', () => {
    const magicSword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 20, priority: 10 },
        { statKey: 'defense', type: 'flat', value: 5, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, magicSword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');
    equipmentManager.unequipItem(entityId, 'weapon');

    expect(statManager.getStat(entityId, 'damage')).toBe(10); // Back to base
    expect(statManager.getStat(entityId, 'defense')).toBe(5); // Back to base
  });

  it('should fail to equip when stat requirements not met', () => {
    const heavySword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      requirements: {
        stats: { strength: 50 }, // Player has 10
      },
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 50, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, heavySword, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(result.success).toBe(false);
    expect(result.reason).toBe('requirements_not_met');
    expect(result.error).toContain('strength');
  });

  it('should allow equip when stat requirements are met', () => {
    statManager.setStat(entityId, 'strength', 50);

    const heavySword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      requirements: {
        stats: { strength: 50 },
      },
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 50, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, heavySword, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(result.success).toBe(true);
  });

  it('should fail to unequip when inventory is full', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    // Fill inventory
    for (let i = 0; i < 20; i++) {
      const item = inventoryManager.createItemFromTemplate('iron-sword', 1);
      item.id = `filler-${i}`;
      inventoryManager.addItem(entityId, item);
    }

    const result = equipmentManager.unequipItem(entityId, 'weapon');

    expect(result.success).toBe(false);
    expect(result.reason).toBe('inventory_full');
  });

  it('should damage equipment durability', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    equipmentManager.damageDurability(entityId, 'weapon', 25);

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped?.durability).toBe(75);
  });

  it('should break item at 0 durability', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 20,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');
    mockPublish.mockClear();

    equipmentManager.damageDurability(entityId, 'weapon', 25); // Reduce to 0

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped?.durability).toBe(0);

    // Stat modifiers removed
    const damage = statManager.getStat(entityId, 'damage');
    expect(damage).toBe(10); // Back to base

    // Broken event emitted
    expect(mockPublish).toHaveBeenCalledWith('equipment:broken', expect.objectContaining({
      entityId,
      equipmentSlot: 'weapon',
    }));
  });

  it('should repair equipment durability', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 50,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    equipmentManager.repairDurability(entityId, 'weapon', 30);

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped?.durability).toBe(80);
  });

  it('should not repair beyond max durability', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [],
      durability: 90,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    equipmentManager.repairDurability(entityId, 'weapon', 50);

    const equipped = equipmentManager.getEquippedItem(entityId, 'weapon');
    expect(equipped?.durability).toBe(100); // Capped at max
  });

  it('should reapply stat modifiers after repairing broken item', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 1,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    equipmentManager.equipItem(entityId, 0, 'weapon');

    // Break item
    equipmentManager.damageDurability(entityId, 'weapon', 10);
    expect(statManager.getStat(entityId, 'damage')).toBe(10); // No bonus

    // Repair
    equipmentManager.repairDurability(entityId, 'weapon', 50);
    expect(statManager.getStat(entityId, 'damage')).toBe(20); // Bonus reapplied
  });

  it('should fail to equip wrong slot type', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'chest'); // Wrong slot

    expect(result.success).toBe(false);
    expect(result.reason).toBe('wrong_slot_type');
  });

  it('should manage multiple equipment slots independently', () => {
    const sword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    const armor: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('leather-armor', 1),
      isEquippable: true,
      equipmentSlot: 'chest',
      statModifiers: [
        { statKey: 'defense', type: 'flat', value: 15, priority: 10 },
      ],
      durability: 100,
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, sword, 0);
    inventoryManager.addItem(entityId, armor, 1);

    equipmentManager.equipItem(entityId, 0, 'weapon');
    equipmentManager.equipItem(entityId, 1, 'chest');

    expect(equipmentManager.getEquippedItem(entityId, 'weapon')).toBe(sword);
    expect(equipmentManager.getEquippedItem(entityId, 'chest')).toBe(armor);
    expect(statManager.getStat(entityId, 'damage')).toBe(20);
    expect(statManager.getStat(entityId, 'defense')).toBe(20);
  });

  it('should fail to equip non-equippable item', () => {
    const regularItem = inventoryManager.createItemFromTemplate('iron-sword', 1);
    inventoryManager.addItem(entityId, regularItem, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(result.success).toBe(false);
    expect(result.reason).toBe('item_not_equippable');
  });

  it('should fail to equip broken item', () => {
    const brokenSword: EquippableItem = {
      ...inventoryManager.createItemFromTemplate('iron-sword', 1),
      isEquippable: true,
      equipmentSlot: 'weapon',
      statModifiers: [
        { statKey: 'damage', type: 'flat', value: 10, priority: 10 },
      ],
      durability: 0, // Broken
      maxDurability: 100,
    };

    inventoryManager.addItem(entityId, brokenSword, 0);

    const result = equipmentManager.equipItem(entityId, 0, 'weapon');

    expect(result.success).toBe(false);
    expect(result.reason).toBe('item_broken');
  });
});
