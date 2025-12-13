import { InventoryManager } from '../../src/core/inventory/InventoryManager';
import { EntityManager } from '../../src/core/ecs/EntityManager';
import { EventBus } from '../../src/core/ecs/EventBus';
import type { ItemTemplate, Item } from '../../src/types/Inventory.types';

// Mock EntityManager
jest.mock('../../src/core/ecs/EntityManager', () => ({
  EntityManager: {
    getInstance: jest.fn(() => ({
      getEntity: jest.fn((id: string) => {
        if (id === 'invalid-entity') return undefined;
        return { id, components: [] }; // Mock entity
      }),
    })),
  },
}));

// Mock EventBus
const mockPublish = jest.fn();
jest.mock('../../src/core/ecs/EventBus', () => ({
  EventBus: {
    getInstance: jest.fn(() => ({
      publish: mockPublish,
    })),
  },
}));

describe('InventoryManager - Inventory CRUD', () => {
  let manager: InventoryManager;

  beforeEach(() => {
    // Reset singleton instance
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();
  });

  it('should create inventory with default config', () => {
    const entityId = 'player-1';
    const config = { maxSlots: 10 };

    const inventory = manager.createInventory(entityId, config);

    expect(inventory).toBeDefined();
    expect(inventory.entityId).toBe(entityId);
    expect(inventory.maxSlots).toBe(10);
    expect(inventory.slots).toHaveLength(10);
    expect(inventory.currentWeight).toBe(0);
    expect(inventory.currentVolume).toBe(0);
    expect(inventory.isDynamic).toBe(false);
    
    // Verify event emitted
    expect(mockPublish).toHaveBeenCalledWith('inventory:created', expect.objectContaining({
      entityId,
      inventory: expect.any(Object),
    }));
  });

  it('should create inventory with weight and volume limits', () => {
    const entityId = 'player-2';
    const config = {
      maxSlots: 20,
      weightLimit: 100,
      volumeLimit: 50,
      isDynamic: true,
    };

    const inventory = manager.createInventory(entityId, config);

    expect(inventory.weightLimit).toBe(100);
    expect(inventory.volumeLimit).toBe(50);
    expect(inventory.isDynamic).toBe(true);
  });

  it('should get existing inventory', () => {
    const entityId = 'player-3';
    manager.createInventory(entityId, { maxSlots: 10 });

    const inventory = manager.getInventory(entityId);

    expect(inventory).toBeDefined();
    expect(inventory?.entityId).toBe(entityId);
  });

  it('should return undefined for non-existent inventory', () => {
    const inventory = manager.getInventory('non-existent');
    expect(inventory).toBeUndefined();
  });

  it('should throw error when creating duplicate inventory', () => {
    const entityId = 'player-4';
    manager.createInventory(entityId, { maxSlots: 10 });

    expect(() => {
      manager.createInventory(entityId, { maxSlots: 10 });
    }).toThrow('Inventory already exists');
  });

  it('should throw error when creating inventory for invalid entity', () => {
    expect(() => {
      manager.createInventory('invalid-entity', { maxSlots: 10 });
    }).toThrow('Entity not found');
  });

  it('should delete inventory', () => {
    const entityId = 'player-5';
    manager.createInventory(entityId, { maxSlots: 10 });
    mockPublish.mockClear();

    manager.deleteInventory(entityId);

    expect(manager.getInventory(entityId)).toBeUndefined();
    expect(mockPublish).toHaveBeenCalledWith('inventory:deleted', expect.objectContaining({
      entityId,
    }));
  });

  it('should configure existing inventory', () => {
    const entityId = 'player-6';
    manager.createInventory(entityId, { maxSlots: 10 });

    manager.configureInventory(entityId, {
      maxSlots: 20,
      weightLimit: 150,
      allowedItemTypes: ['weapon', 'armor'],
    });

    const inventory = manager.getInventory(entityId);
    expect(inventory?.maxSlots).toBe(20);
    expect(inventory?.weightLimit).toBe(150);
    expect(inventory?.allowedItemTypes).toEqual(['weapon', 'armor']);
    expect(inventory?.slots).toHaveLength(20); // Slots expanded
  });

  it('should create typed slots', () => {
    const entityId = 'player-7';
    const config = {
      maxSlots: 5,
      slotTypes: [
        { index: 0, type: 'weapon', acceptedTypes: ['weapon'] },
        { index: 1, type: 'armor', acceptedTypes: ['armor', 'helmet'] },
      ],
    };

    const inventory = manager.createInventory(entityId, config);

    expect(inventory.slots[0].type).toBe('weapon');
    expect(inventory.slots[0].acceptedTypes).toEqual(['weapon']);
    expect(inventory.slots[1].type).toBe('armor');
    expect(inventory.slots[1].acceptedTypes).toEqual(['armor', 'helmet']);
  });
});

describe('InventoryManager - Item Templates', () => {
  let manager: InventoryManager;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();
  });

  it('should register item template', () => {
    const template: ItemTemplate = {
      id: 'sword-basic',
      displayName: 'Basic Sword',
      description: 'A simple iron sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
      defaultStats: { damage: 10 },
    };

    manager.registerItemTemplate(template);

    // Verify by creating item from template
    const entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 10 });
    const item = manager.createItemFromTemplate('sword-basic', 1);

    expect(item.templateId).toBe('sword-basic');
    expect(item.displayName).toBe('Basic Sword');
  });

  it('should create item from template with defaults', () => {
    const template: ItemTemplate = {
      id: 'potion-health',
      displayName: 'Health Potion',
      description: 'Restores 50 HP',
      type: 'consumable',
      stackable: true,
      maxStackSize: 99,
      weight: 0.2,
      volume: 0.1,
      rarity: 'common',
      defaultStats: { healing: 50 },
      defaultDurability: 1,
    };

    manager.registerItemTemplate(template);
    const item = manager.createItemFromTemplate('potion-health', 10);

    expect(item.id).toBeDefined();
    expect(item.templateId).toBe('potion-health');
    expect(item.displayName).toBe('Health Potion');
    expect(item.currentStack).toBe(10);
    expect(item.maxStackSize).toBe(99);
    expect(item.stats).toEqual({ healing: 50 });
    expect(item.durability).toBe(1);
  });

  it('should throw error for invalid template', () => {
    expect(() => {
      manager.createItemFromTemplate('non-existent', 1);
    }).toThrow('Item template not found');
  });

  it('should enforce max stack size when creating item', () => {
    const template: ItemTemplate = {
      id: 'arrow',
      displayName: 'Arrow',
      description: 'Basic arrow',
      type: 'ammo',
      stackable: true,
      maxStackSize: 50,
      weight: 0.1,
      volume: 0.05,
      rarity: 'common',
    };

    manager.registerItemTemplate(template);
    const item = manager.createItemFromTemplate('arrow', 100); // Request 100, max is 50

    expect(item.currentStack).toBe(50); // Should cap at maxStackSize
  });
});

describe('InventoryManager - Add Item', () => {
  let manager: InventoryManager;
  let entityId: string;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();

    entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 5 });

    // Register test templates
    manager.registerItemTemplate({
      id: 'sword',
      displayName: 'Sword',
      description: 'Test sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });

    manager.registerItemTemplate({
      id: 'potion',
      displayName: 'Potion',
      description: 'Test potion',
      type: 'consumable',
      stackable: true,
      maxStackSize: 20,
      weight: 0.5,
      volume: 0.2,
      rarity: 'common',
    });
  });

  it('should add item to empty slot', () => {
    const item = manager.createItemFromTemplate('sword', 1);
    mockPublish.mockClear();

    const result = manager.addItem(entityId, item);

    expect(result.success).toBe(true);
    expect(result.slotIndex).toBe(0);
    expect(result.item).toBe(item);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item).toBe(item);
    
    expect(mockPublish).toHaveBeenCalledWith('item:added', expect.objectContaining({
      entityId,
      item,
      slotIndex: 0,
    }));
  });

  it('should add item to specific slot', () => {
    const item = manager.createItemFromTemplate('sword', 1);

    const result = manager.addItem(entityId, item, 3);

    expect(result.success).toBe(true);
    expect(result.slotIndex).toBe(3);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[3].item).toBe(item);
  });

  it('should auto-stack stackable items', () => {
    const potion1 = manager.createItemFromTemplate('potion', 5);
    manager.addItem(entityId, potion1);

    const potion2 = manager.createItemFromTemplate('potion', 3);
    const result = manager.addItem(entityId, potion2);

    expect(result.success).toBe(true);
    expect(result.slotIndex).toBe(0); // Stacked in first slot

    const inventory = manager.getInventory(entityId);
    const stackedItem = inventory?.slots[0].item;
    expect(stackedItem?.currentStack).toBe(8); // 5 + 3
  });

  it('should fail when weight limit exceeded', () => {
    manager.configureInventory(entityId, { weightLimit: 10 });

    const heavyItem = manager.createItemFromTemplate('sword', 1); // 5 kg
    manager.addItem(entityId, heavyItem);

    const anotherHeavy = manager.createItemFromTemplate('sword', 1); // 5 kg
    anotherHeavy.id = 'sword-2'; // Different ID
    manager.addItem(entityId, anotherHeavy);

    const tooHeavy = manager.createItemFromTemplate('sword', 1); // 5 kg - would exceed 10 kg
    tooHeavy.id = 'sword-3';
    const result = manager.addItem(entityId, tooHeavy);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('weight_exceeded');
    expect(mockPublish).toHaveBeenCalledWith('inventory:full', expect.objectContaining({
      reason: 'weight_exceeded',
    }));
  });

  it('should fail when volume limit exceeded', () => {
    manager.configureInventory(entityId, { volumeLimit: 5 });

    const bulkyItem = manager.createItemFromTemplate('sword', 1); // 2 volume
    manager.addItem(entityId, bulkyItem);

    const anotherBulky = manager.createItemFromTemplate('sword', 1);
    anotherBulky.id = 'sword-2';
    manager.addItem(entityId, anotherBulky);

    const tooBulky = manager.createItemFromTemplate('sword', 1); // 2 volume - would exceed 5
    tooBulky.id = 'sword-3';
    const result = manager.addItem(entityId, tooBulky);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('volume_exceeded');
  });

  it('should fail when item type not allowed', () => {
    manager.configureInventory(entityId, { allowedItemTypes: ['consumable'] });

    const sword = manager.createItemFromTemplate('sword', 1);
    const result = manager.addItem(entityId, sword);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('item_type_not_allowed');
  });

  it('should fail when inventory full (static)', () => {
    // Fill inventory
    for (let i = 0; i < 5; i++) {
      const item = manager.createItemFromTemplate('sword', 1);
      item.id = `sword-${i}`;
      manager.addItem(entityId, item);
    }

    // Try adding one more
    const extraItem = manager.createItemFromTemplate('sword', 1);
    extraItem.id = 'sword-extra';
    const result = manager.addItem(entityId, extraItem);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('inventory_full');
  });

  it('should dynamically expand when inventory full', () => {
    manager.configureInventory(entityId, { isDynamic: true, maxSlots: 5 });

    // Fill inventory
    for (let i = 0; i < 5; i++) {
      const item = manager.createItemFromTemplate('sword', 1);
      item.id = `sword-${i}`;
      manager.addItem(entityId, item);
    }

    // Add one more - should expand
    const extraItem = manager.createItemFromTemplate('sword', 1);
    extraItem.id = 'sword-extra';
    const result = manager.addItem(entityId, extraItem);

    expect(result.success).toBe(true);
    expect(result.slotIndex).toBe(5);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots).toHaveLength(6); // Expanded from 5 to 6
  });

  it('should fail when slot type mismatch', () => {
    const entityId2 = 'player-typed';
    manager.createInventory(entityId2, {
      maxSlots: 2,
      slotTypes: [{ index: 0, type: 'weapon', acceptedTypes: ['weapon'] }],
    });

    const potion = manager.createItemFromTemplate('potion', 1);
    const result = manager.addItem(entityId2, potion, 0); // Try adding consumable to weapon slot

    expect(result.success).toBe(false);
    expect(result.reason).toBe('slot_type_mismatch');
  });
});

describe('InventoryManager - Remove Item', () => {
  let manager: InventoryManager;
  let entityId: string;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();

    entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 5 });

    manager.registerItemTemplate({
      id: 'sword',
      displayName: 'Sword',
      description: 'Test sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });
  });

  it('should remove item from slot', () => {
    const item = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, item);
    mockPublish.mockClear();

    const removedItem = manager.removeItem(entityId, 0);

    expect(removedItem).toBe(item);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item).toBeNull();
    
    expect(mockPublish).toHaveBeenCalledWith('item:removed', expect.objectContaining({
      entityId,
      item,
      slotIndex: 0,
    }));
  });

  it('should return null when removing from empty slot', () => {
    const removedItem = manager.removeItem(entityId, 0);
    expect(removedItem).toBeNull();
  });

  it('should fail to remove from locked slot', () => {
    const item = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, item);

    // Lock the slot
    const inventory = manager.getInventory(entityId);
    if (inventory) {
      inventory.slots[0].locked = true;
    }

    const removedItem = manager.removeItem(entityId, 0);
    expect(removedItem).toBeNull(); // Cannot remove from locked slot
  });

  it('should update weight and volume after removal', () => {
    const item = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, item);

    let inventory = manager.getInventory(entityId);
    expect(inventory?.currentWeight).toBe(5);
    expect(inventory?.currentVolume).toBe(2);

    manager.removeItem(entityId, 0);

    inventory = manager.getInventory(entityId);
    expect(inventory?.currentWeight).toBe(0);
    expect(inventory?.currentVolume).toBe(0);
  });
});

describe('InventoryManager - Move/Swap', () => {
  let manager: InventoryManager;
  let entityId: string;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();

    entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 5 });

    manager.registerItemTemplate({
      id: 'sword',
      displayName: 'Sword',
      description: 'Test sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });

    manager.registerItemTemplate({
      id: 'potion',
      displayName: 'Potion',
      description: 'Test potion',
      type: 'consumable',
      stackable: true,
      maxStackSize: 20,
      weight: 0.5,
      volume: 0.2,
      rarity: 'common',
    });
  });

  it('should move item to empty slot', () => {
    const item = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, item);
    mockPublish.mockClear();

    const result = manager.moveItem(entityId, 0, 2);

    expect(result).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item).toBeNull();
    expect(inventory?.slots[2].item).toBe(item);
    
    expect(mockPublish).toHaveBeenCalledWith('item:moved', expect.objectContaining({
      entityId,
      fromSlot: 0,
      toSlot: 2,
    }));
  });

  it('should merge stacks when moving stackable items', () => {
    const potion1 = manager.createItemFromTemplate('potion', 5);
    manager.addItem(entityId, potion1, 0); // Explicit slot 0

    const potion2 = manager.createItemFromTemplate('potion', 3);
    manager.addItem(entityId, potion2, 1); // Explicit slot 1 (no auto-stack)

    const result = manager.moveItem(entityId, 1, 0); // Move slot 1 to slot 0

    expect(result).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(8); // 5 + 3
    expect(inventory?.slots[1].item).toBeNull(); // Source slot empty
  });

  it('should fail when moving to slot with type mismatch', () => {
    const entityId2 = 'player-typed';
    manager.createInventory(entityId2, {
      maxSlots: 2,
      slotTypes: [{ index: 0, type: 'weapon', acceptedTypes: ['weapon'] }],
    });

    const potion = manager.createItemFromTemplate('potion', 1);
    manager.addItem(entityId2, potion, 1);

    const result = manager.moveItem(entityId2, 1, 0); // Try moving consumable to weapon slot

    expect(result).toBe(false);
  });

  it('should swap items between slots', () => {
    const sword = manager.createItemFromTemplate('sword', 1);
    const potion = manager.createItemFromTemplate('potion', 5);
    
    manager.addItem(entityId, sword, 0);
    manager.addItem(entityId, potion, 1);
    mockPublish.mockClear();

    const result = manager.swapItems(entityId, 0, 1);

    expect(result).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item).toBe(potion);
    expect(inventory?.slots[1].item).toBe(sword);
    
    expect(mockPublish).toHaveBeenCalledWith('item:swapped', expect.objectContaining({
      entityId,
      slotA: 0,
      slotB: 1,
    }));
  });

  it('should fail swap when slot type check fails', () => {
    const entityId2 = 'player-typed';
    manager.createInventory(entityId2, {
      maxSlots: 2,
      slotTypes: [
        { index: 0, type: 'weapon', acceptedTypes: ['weapon'] },
        { index: 1, type: 'consumable', acceptedTypes: ['consumable'] },
      ],
    });

    const sword = manager.createItemFromTemplate('sword', 1);
    const potion = manager.createItemFromTemplate('potion', 5);
    
    manager.addItem(entityId2, sword, 0);
    manager.addItem(entityId2, potion, 1);

    const result = manager.swapItems(entityId2, 0, 1); // Would put consumable in weapon slot

    expect(result).toBe(false);
  });

  it('should not move/swap from locked slots', () => {
    const sword = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, sword, 0);

    // Lock slot 0
    const inventory = manager.getInventory(entityId);
    if (inventory) {
      inventory.slots[0].locked = true;
    }

    const moveResult = manager.moveItem(entityId, 0, 1);
    expect(moveResult).toBe(false);

    const potion = manager.createItemFromTemplate('potion', 5);
    manager.addItem(entityId, potion, 1);

    const swapResult = manager.swapItems(entityId, 0, 1);
    expect(swapResult).toBe(false);
  });
});

describe('InventoryManager - Query Methods', () => {
  let manager: InventoryManager;
  let entityId: string;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();

    entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 10 });

    manager.registerItemTemplate({
      id: 'sword',
      displayName: 'Sword',
      description: 'Test sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });

    manager.registerItemTemplate({
      id: 'potion',
      displayName: 'Potion',
      description: 'Test potion',
      type: 'consumable',
      stackable: true,
      maxStackSize: 20,
      weight: 0.5,
      volume: 0.2,
      rarity: 'common',
    });
  });

  it('should find items by type', () => {
    const sword1 = manager.createItemFromTemplate('sword', 1);
    const sword2 = manager.createItemFromTemplate('sword', 1);
    sword2.id = 'sword-2';
    const potion = manager.createItemFromTemplate('potion', 5);

    manager.addItem(entityId, sword1);
    manager.addItem(entityId, sword2);
    manager.addItem(entityId, potion);

    const weapons = manager.findItemsByType(entityId, 'weapon');

    expect(weapons).toHaveLength(2);
    expect(weapons[0]).toBe(sword1);
    expect(weapons[1]).toBe(sword2);
  });

  it('should count items by template', () => {
    const potion1 = manager.createItemFromTemplate('potion', 5);
    const potion2 = manager.createItemFromTemplate('potion', 10);
    potion2.id = 'potion-2';

    manager.addItem(entityId, potion1);
    manager.addItem(entityId, potion2);

    const count = manager.countItems(entityId, 'potion');

    expect(count).toBe(15); // 5 + 10
  });

  it('should check if inventory has item', () => {
    const sword = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, sword);

    expect(manager.hasItem(entityId, 'sword')).toBe(true);
    expect(manager.hasItem(entityId, 'potion')).toBe(false);
  });

  it('should get all items from inventory', () => {
    const sword = manager.createItemFromTemplate('sword', 1);
    const potion = manager.createItemFromTemplate('potion', 5);

    manager.addItem(entityId, sword);
    manager.addItem(entityId, potion);

    const allItems = manager.getAllItems(entityId);

    expect(allItems).toHaveLength(2);
    expect(allItems).toContain(sword);
    expect(allItems).toContain(potion);
  });
});

describe('InventoryManager - Stack Operations (Task 293)', () => {
  let manager: InventoryManager;
  let entityId: string;

  beforeEach(() => {
    (InventoryManager as any).instance = undefined;
    manager = InventoryManager.getInstance();
    mockPublish.mockClear();

    entityId = 'player-1';
    manager.createInventory(entityId, { maxSlots: 10 });

    manager.registerItemTemplate({
      id: 'potion',
      displayName: 'Potion',
      description: 'Test potion',
      type: 'consumable',
      stackable: true,
      maxStackSize: 20,
      weight: 0.5,
      volume: 0.2,
      rarity: 'common',
    });

    manager.registerItemTemplate({
      id: 'sword',
      displayName: 'Sword',
      description: 'Test sword',
      type: 'weapon',
      stackable: false,
      maxStackSize: 1,
      weight: 5,
      volume: 2,
      rarity: 'common',
    });
  });

  it('should split stack in half', () => {
    const potion = manager.createItemFromTemplate('potion', 10);
    manager.addItem(entityId, potion, 0);

    const result = manager.splitStack(entityId, 0, 5);

    expect(result.success).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(5); // Original reduced
    expect(inventory?.slots[1].item?.currentStack).toBe(5); // New stack
  });

  it('should split specific quantity', () => {
    const potion = manager.createItemFromTemplate('potion', 15);
    manager.addItem(entityId, potion, 0);

    const result = manager.splitStack(entityId, 0, 3);

    expect(result.success).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(12); // 15 - 3
    expect(inventory?.slots[1].item?.currentStack).toBe(3);
  });

  it('should fail to split entire stack', () => {
    const potion = manager.createItemFromTemplate('potion', 10);
    manager.addItem(entityId, potion, 0);

    const result = manager.splitStack(entityId, 0, 10);

    expect(result.success).toBe(false);
    expect(result.error).toContain('entire stack');
  });

  it('should fail to split non-stackable item', () => {
    const sword = manager.createItemFromTemplate('sword', 1);
    manager.addItem(entityId, sword, 0);

    const result = manager.splitStack(entityId, 0, 1);

    expect(result.success).toBe(false);
    expect(result.error).toContain('not stackable');
  });

  it('should fail to split with invalid quantity', () => {
    const potion = manager.createItemFromTemplate('potion', 10);
    manager.addItem(entityId, potion, 0);

    const result = manager.splitStack(entityId, 0, 0);

    expect(result.success).toBe(false);
    expect(result.error).toContain('positive');
  });

  it('should merge two stacks completely', () => {
    const potion1 = manager.createItemFromTemplate('potion', 5);
    const potion2 = manager.createItemFromTemplate('potion', 5);
    
    manager.addItem(entityId, potion1, 0);
    manager.addItem(entityId, potion2, 1);

    const result = manager.mergeStacks(entityId, 1, 0);

    expect(result).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(10); // 5 + 5
    expect(inventory?.slots[1].item).toBeNull(); // Source empty
  });

  it('should merge stacks partially when target is near max', () => {
    const potion1 = manager.createItemFromTemplate('potion', 18);
    const potion2 = manager.createItemFromTemplate('potion', 5);
    
    manager.addItem(entityId, potion1, 0);
    manager.addItem(entityId, potion2, 1);

    const result = manager.mergeStacks(entityId, 1, 0);

    expect(result).toBe(true);

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(20); // Max stack size
    expect(inventory?.slots[1].item?.currentStack).toBe(3); // 5 - 2 (only 2 fit)
  });

  it('should fail to merge different item types', () => {
    const potion = manager.createItemFromTemplate('potion', 5);
    const sword = manager.createItemFromTemplate('sword', 1);
    
    manager.addItem(entityId, potion, 0);
    manager.addItem(entityId, sword, 1);

    const result = manager.mergeStacks(entityId, 1, 0);

    expect(result).toBe(false);
  });

  it('should fail to merge non-stackable items', () => {
    const sword1 = manager.createItemFromTemplate('sword', 1);
    const sword2 = manager.createItemFromTemplate('sword', 1);
    sword2.id = 'sword-2';
    
    manager.addItem(entityId, sword1, 0);
    manager.addItem(entityId, sword2, 1);

    const result = manager.mergeStacks(entityId, 1, 0);

    expect(result).toBe(false);
  });

  it('should fail to merge when target is full', () => {
    const potion1 = manager.createItemFromTemplate('potion', 20); // Max stack
    const potion2 = manager.createItemFromTemplate('potion', 5);
    
    manager.addItem(entityId, potion1, 0);
    manager.addItem(entityId, potion2, 1);

    const result = manager.mergeStacks(entityId, 1, 0);

    expect(result).toBe(false);
  });

  it('should consolidate multiple stacks of same item', () => {
    // Create 3 separate potion stacks
    const potion1 = manager.createItemFromTemplate('potion', 5);
    const potion2 = manager.createItemFromTemplate('potion', 7);
    const potion3 = manager.createItemFromTemplate('potion', 3);
    
    manager.addItem(entityId, potion1, 0);
    manager.addItem(entityId, potion2, 1);
    manager.addItem(entityId, potion3, 2);

    const mergedCount = manager.consolidateStacks(entityId);

    expect(mergedCount).toBe(2); // 2 merges happened

    const inventory = manager.getInventory(entityId);
    expect(inventory?.slots[0].item?.currentStack).toBe(15); // 5 + 7 + 3
    expect(inventory?.slots[1].item).toBeNull();
    expect(inventory?.slots[2].item).toBeNull();
  });

  it('should consolidate stacks with overflow to multiple slots', () => {
    // Create 3 stacks that exceed max stack size when merged
    const potion1 = manager.createItemFromTemplate('potion', 15);
    const potion2 = manager.createItemFromTemplate('potion', 10);
    const potion3 = manager.createItemFromTemplate('potion', 8);
    
    manager.addItem(entityId, potion1, 0);
    manager.addItem(entityId, potion2, 1);
    manager.addItem(entityId, potion3, 2);

    const mergedCount = manager.consolidateStacks(entityId);

    expect(mergedCount).toBeGreaterThan(0);

    const inventory = manager.getInventory(entityId);
    // Should merge to minimum number of slots (20 + 13 = 33 total)
    expect(inventory?.slots[0].item?.currentStack).toBe(20); // Max
    expect(inventory?.slots[1].item?.currentStack).toBe(13); // Remaining
  });
});
