import { LogicGraphConnectionService } from '../../../src/core/services/logicgraph/LogicGraphConnectionService';
import { Graph } from '../../../src/core/graph/Graph';
import { createNode } from '../../../src/core/graph/nodeFactory';
import { EventBus } from '../../../src/core/ecs/EventBus';

describe('LogicGraphConnectionService', () => {
  let service: LogicGraphConnectionService;
  let graph: Graph;
  let eventBus: EventBus;
  let published: Array<{topic: string; payload: any}>;

  beforeEach(() => {
    LogicGraphConnectionService.resetInstance();
    service = LogicGraphConnectionService.getInstance();
    graph = new Graph();
    service.setGraph(graph);
    eventBus = EventBus.getInstance();
    published = [];
    const original = eventBus.publish.bind(eventBus);
    jest.spyOn(eventBus, 'publish').mockImplementation((topic: string, payload: any) => {
      published.push({ topic, payload });
      return original(topic, payload);
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('canConnect returns false when graph not set', () => {
    LogicGraphConnectionService.resetInstance();
    const s2 = LogicGraphConnectionService.getInstance();
    const res = s2.canConnect('a','o','b','i');
    expect(res.valid).toBe(false);
  });

  test('createConnection validates and creates', () => {
    const a = createNode('AddNode', 0, 0)!;
    const b = createNode('AddNode', 300, 0)!;
    graph.addNode(a); graph.addNode(b);

    const outId = Array.from(a.outputs.keys())[0];
    const inId = Array.from(b.inputs.keys())[0];

    const res = service.createConnection(a.id, outId, b.id, inId);
    expect(res.ok).toBe(true);
    expect(graph.connections.size).toBe(1);

    expect(published.some(e => e.topic === 'logicgraph:connection:created')).toBe(true);
  });

  test('createConnection rejects invalid', () => {
    const a = createNode('AddNode', 0, 0)!;
    const b = createNode('IfElseNode', 300, 0)!; // boolean/flow combination
    graph.addNode(a); graph.addNode(b);

    const outId = Array.from(a.outputs.keys())[0];
    const inId = Array.from(b.inputs.keys())[0];

    const res = service.createConnection(a.id, outId, b.id, inId);
    expect(res.ok).toBe(false);
    expect(graph.connections.size).toBe(0);
  });

  test('removeConnection removes and publishes', () => {
    const a = createNode('AddNode', 0, 0)!;
    const b = createNode('AddNode', 300, 0)!;
    graph.addNode(a); graph.addNode(b);

    const outId = Array.from(a.outputs.keys())[0];
    const inId = Array.from(b.inputs.keys())[0];
    const created = service.createConnection(a.id, outId, b.id, inId);
    expect(created.ok).toBe(true);

    const connId = created.connection!.id;
    const ok = service.removeConnection(connId);
    expect(ok).toBe(true);
    expect(graph.connections.size).toBe(0);
    expect(published.some(e => e.topic === 'logicgraph:connection:removed')).toBe(true);
  });

  test('listConnections and findConnectionsByNode work', () => {
    const a = createNode('AddNode', 0, 0)!;
    const b = createNode('AddNode', 300, 0)!;
    graph.addNode(a); graph.addNode(b);

    const outId = Array.from(a.outputs.keys())[0];
    const inId = Array.from(b.inputs.keys())[0];
    const created = service.createConnection(a.id, outId, b.id, inId);
    expect(created.ok).toBe(true);

    const list = service.listConnections();
    expect(list.length).toBe(1);
    const byNode = service.findConnectionsByNode(a.id);
    expect(byNode.length).toBe(1);
  });
});
