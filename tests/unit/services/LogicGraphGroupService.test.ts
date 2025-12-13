import { EventBus } from '../../../src/core/ecs/EventBus';
import { LogicGraphGroupService, Group } from '../../../src/core/services/logicgraph/LogicGraphGroupService';

describe('LogicGraphGroupService', () => {
  let service: LogicGraphGroupService;
  let eventBus: EventBus;
  let publishSpy: jest.SpyInstance;

  beforeEach(() => {
    LogicGraphGroupService.resetInstance();
    service = LogicGraphGroupService.getInstance();
    eventBus = EventBus.getInstance();
    publishSpy = jest.spyOn(eventBus, 'publish');

    // Ensure clean storage context
    try { localStorage.clear(); } catch {}
    service.setProjectId('test-project');
  });

  afterEach(() => {
    LogicGraphGroupService.resetInstance();
    jest.clearAllMocks();
    try { localStorage.clear(); } catch {}
  });

  // Singleton
  test('getInstance returns same instance', () => {
    expect(LogicGraphGroupService.getInstance()).toBe(service);
  });

  test('resetInstance creates new instance', () => {
    const s1 = LogicGraphGroupService.getInstance();
    LogicGraphGroupService.resetInstance();
    const s2 = LogicGraphGroupService.getInstance();
    expect(s1).not.toBe(s2);
  });

  // Create / Read
  test('createGroup creates group with defaults', () => {
    const g = service.createGroup({ name: 'G1' });
    expect(g.id).toMatch(/^group-/);
    expect(g.name).toBe('G1');
    expect(g.width).toBeGreaterThan(0);
    expect(service.getGroup(g.id)).toBeDefined();
    expect(publishSpy).toHaveBeenCalledWith('logicgraph:group-created', { group: g });
  });

  test('getAllGroups returns created groups', () => {
    const g1 = service.createGroup({ name: 'A' });
    const g2 = service.createGroup({ name: 'B' });
    const all = service.getAllGroups();
    expect(all.find(x => x.id === g1.id)).toBeTruthy();
    expect(all.find(x => x.id === g2.id)).toBeTruthy();
  });

  // Update
  test('updateGroup merges changes and prevents id change', () => {
    const g = service.createGroup({ name: 'Old', x: 10, y: 10 });
    service.updateGroup(g.id, { name: 'New', x: 20, id: 'hijack' as any });
    const got = service.getGroup(g.id)!;
    expect(got.name).toBe('New');
    expect(got.x).toBe(20);
    expect(got.id).toBe(g.id); // unchanged
  });

  // Delete
  test('deleteGroup removes group and publishes event', () => {
    const g = service.createGroup({ name: 'DelMe' });
    service.deleteGroup(g.id);
    expect(service.getGroup(g.id)).toBeUndefined();
    expect(publishSpy).toHaveBeenCalledWith('logicgraph:group-deleted', { groupId: g.id });
  });

  test('deleteGroup with children moves children to parent', () => {
    const parent = service.createGroup({ name: 'P' });
    const child = service.createGroup({ name: 'C', parentId: parent.id });
    service.deleteGroup(parent.id, false);
    const updatedChild = service.getGroup(child.id)!;
    expect(updatedChild.parentId).toBeUndefined();
  });

  test('deleteGroup with deleteChildren removes subtree', () => {
    const p = service.createGroup({ name: 'P' });
    const c1 = service.createGroup({ name: 'C1', parentId: p.id });
    const c2 = service.createGroup({ name: 'C2', parentId: p.id });
    service.deleteGroup(p.id, true);
    expect(service.getGroup(p.id)).toBeUndefined();
    expect(service.getGroup(c1.id)).toBeUndefined();
    expect(service.getGroup(c2.id)).toBeUndefined();
  });

  // Hierarchy
  test('setParentGroup sets parent and prevents circular dependency', () => {
    const a = service.createGroup({ name: 'A' });
    const b = service.createGroup({ name: 'B', parentId: a.id });
    // try to set A as child of B → circular
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    service.setParentGroup(a.id, b.id);
    expect(service.getParentGroup(a.id)).toBeUndefined();
    warnSpy.mockRestore();
  });

  test('getChildGroups and getParentGroup', () => {
    const p = service.createGroup({ name: 'P' });
    const c = service.createGroup({ name: 'C', parentId: p.id });
    const kids = service.getChildGroups(p.id);
    expect(kids.map(k => k.id)).toContain(c.id);
    expect(service.getParentGroup(c.id)?.id).toBe(p.id);
  });

  // Lock
  test('toggleLock flips locked state and publishes event', () => {
    const g = service.createGroup({ name: 'L' });
    expect(service.isLocked(g.id)).toBe(false);
    service.toggleLock(g.id);
    expect(service.isLocked(g.id)).toBe(true);
    expect(publishSpy).toHaveBeenCalledWith('logicgraph:group-locked', { groupId: g.id, locked: true });
  });

  // Node membership
  test('addNodeToGroup and removeNodeFromGroup', () => {
    const g = service.createGroup({ name: 'N' });
    service.addNodeToGroup('node-1', g.id);
    service.addNodeToGroup('node-1', g.id); // no duplicate
    service.addNodeToGroup('node-2', g.id);
    expect(service.getNodesInGroup(g.id)).toEqual(['node-1','node-2']);
    service.removeNodeFromGroup('node-1', g.id);
    expect(service.getNodesInGroup(g.id)).toEqual(['node-2']);
  });

  test('removeNodeFromAllGroups removes node everywhere', () => {
    const g1 = service.createGroup({ name: 'G1' });
    const g2 = service.createGroup({ name: 'G2' });
    service.addNodeToGroup('node-X', g1.id);
    service.addNodeToGroup('node-X', g2.id);
    service.removeNodeFromAllGroups('node-X');
    expect(service.getNodesInGroup(g1.id)).toEqual([]);
    expect(service.getNodesInGroup(g2.id)).toEqual([]);
  });

  // Overlap (Task 6.3.1 - Extended Tests)
  test('checkOverlap detects AABB collisions', () => {
    const g = service.createGroup({ x: 100, y: 100, width: 200, height: 100, name: 'O' });
    // overlapping
    expect(service.checkOverlap({ x: 150, y: 120, width: 50, height: 50 })).toBe(true);
    // non-overlapping
    expect(service.checkOverlap({ x: 10, y: 10, width: 50, height: 50 })).toBe(false);
    // excluded group
    expect(service.checkOverlap({ x: 100, y: 100, width: 200, height: 100 }, g.id)).toBe(false);
  });

  test('checkOverlap: completely inside existing group', () => {
    service.createGroup({ x: 100, y: 100, width: 200, height: 200, name: 'Big' });
    // New rect completely inside → OVERLAP
    expect(service.checkOverlap({ x: 150, y: 150, width: 50, height: 50 })).toBe(true);
  });

  test('checkOverlap: completely outside existing group', () => {
    service.createGroup({ x: 100, y: 100, width: 100, height: 100, name: 'G1' });
    // New rect far away → NO OVERLAP
    expect(service.checkOverlap({ x: 500, y: 500, width: 100, height: 100 })).toBe(false);
  });

  test('checkOverlap: edge exactly touching', () => {
    service.createGroup({ x: 100, y: 100, width: 100, height: 100, name: 'G1' });
    // New rect exactly touching right edge (x=200, no gap) → OVERLAP (AABB considers touching as overlap)
    expect(service.checkOverlap({ x: 200, y: 100, width: 100, height: 100 })).toBe(true);
  });

  test('checkOverlap: edge 1px gap', () => {
    service.createGroup({ x: 100, y: 100, width: 100, height: 100, name: 'G1' });
    // New rect 1px gap (x=201) → NO OVERLAP
    expect(service.checkOverlap({ x: 201, y: 100, width: 100, height: 100 })).toBe(false);
  });

  test('checkOverlap: partial overlap (corner)', () => {
    service.createGroup({ x: 100, y: 100, width: 100, height: 100, name: 'G1' });
    // New rect overlaps bottom-right corner → OVERLAP
    expect(service.checkOverlap({ x: 150, y: 150, width: 100, height: 100 })).toBe(true);
  });

  test('checkOverlap: multiple groups, check against all', () => {
    service.createGroup({ x: 100, y: 100, width: 100, height: 100, name: 'G1' });
    service.createGroup({ x: 300, y: 300, width: 100, height: 100, name: 'G2' });
    // New rect overlaps G2 (not G1) → OVERLAP
    expect(service.checkOverlap({ x: 350, y: 350, width: 100, height: 100 })).toBe(true);
  });

  // Persistence
  test('saveToLocalStorage and loadFromLocalStorage', () => {
    const g = service.createGroup({ name: 'Persist', x: 1, y: 2 });
    service.saveToLocalStorage();
    const id = g.id;

    LogicGraphGroupService.resetInstance();
    const s2 = LogicGraphGroupService.getInstance();
    s2.loadFromLocalStorage('test-project');
    const loaded = s2.getGroup(id);
    expect(loaded?.name).toBe('Persist');
    expect(loaded?.x).toBe(1);
    expect(loaded?.y).toBe(2);
  });

  // Layer Panel event handlers (via EventBus)
  test('layer:group-items adds items to group', () => {
    const g = service.createGroup({ name: 'Layer' });
    eventBus.publish('layer:group-items', { nodeIds: ['n1','n2'], groupId: g.id });
    expect(service.getNodesInGroup(g.id)).toEqual(['n1','n2']);
  });

  test('layer:group-groups sets parent for multiple groups', () => {
    const p = service.createGroup({ name: 'P' });
    const c1 = service.createGroup({ name: 'C1' });
    const c2 = service.createGroup({ name: 'C2' });
    eventBus.publish('layer:group-groups', { groupIds: [c1.id, c2.id], parentGroupId: p.id });
    expect(service.getParentGroup(c1.id)?.id).toBe(p.id);
    expect(service.getParentGroup(c2.id)?.id).toBe(p.id);
  });

  test('layer:delete-group deletes group', () => {
    const g = service.createGroup({ name: 'Del' });
    eventBus.publish('layer:delete-group', { groupId: g.id });
    expect(service.getGroup(g.id)).toBeUndefined();
  });

  test('layer:toggle-lock toggles lock', () => {
    const g = service.createGroup({ name: 'Lock' });
    expect(service.isLocked(g.id)).toBe(false);
    eventBus.publish('layer:toggle-lock', { groupId: g.id });
    expect(service.isLocked(g.id)).toBe(true);
  });

  test('layer:rename-group updates name', () => {
    const g = service.createGroup({ name: 'OldName' });
    eventBus.publish('layer:rename-group', { groupId: g.id, newName: 'NewName' });
    expect(service.getGroup(g.id)?.name).toBe('NewName');
  });
});
