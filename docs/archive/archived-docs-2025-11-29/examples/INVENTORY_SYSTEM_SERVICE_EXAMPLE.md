# Beispiel: Inventory System (Service + Functional Widget + Visual Widget)

Letzte Aktualisierung: 2025-11-18
Status: Entwurf (Phase 2 Vorbereitung)

## Ziel
Demonstriert eine referenzierbare Implementierung für ein Inventarsystem mit:
- InventoryService (State + Events)
- Functional Widget (InventorySlotController Node)
- Visual Widget (InventorySlotDisplay React-Komponente)
- Interaktion via DragDropService (optional)

## Komponenten

### 1) Service: InventoryService
State & API
```ts
export type ItemData = { id: string; name: string; icon?: string; count: number };

export class InventoryService implements IService {
  public readonly name = 'InventoryService';
  private static instance: InventoryService | null = null;
  static getInstance() { return (this.instance ??= new InventoryService()); }

  private bus!: EventBus;
  private items = new Map<string, ItemData>(); // slotId -> Item

  init({ bus }: ServiceDeps) { this.bus = bus; }
  start() {}
  stop() {}
  dispose() { this.items.clear(); }

  getItem(slotId: string): ItemData | undefined { return this.items.get(slotId); }

  addItem(slotId: string, item: ItemData): boolean {
    if (this.items.has(slotId)) return false; // belegt
    this.items.set(slotId, item);
    this.bus.emit('inventory:item-added', { slotId, item });
    return true;
  }

  removeItem(slotId: string): boolean {
    const existed = this.items.delete(slotId);
    if (existed) this.bus.emit('inventory:item-removed', { slotId });
    return existed;
  }

  moveItem(fromSlotId: string, toSlotId: string): boolean {
    if (!this.items.has(fromSlotId) || this.items.has(toSlotId)) return false;
    const item = this.items.get(fromSlotId)!;
    this.items.delete(fromSlotId);
    this.items.set(toSlotId, item);
    this.bus.emit('inventory:item-moved', { fromSlotId, toSlotId, item });
    return true;
  }
}
```

Events (konventionell):
- `inventory:item-added` { slotId, item }
- `inventory:item-removed` { slotId }
- `inventory:item-moved` { fromSlotId, toSlotId, item }

### 2) Functional Widget: InventorySlotController (Node)
```ts
export class InventorySlotControllerNode {
  constructor(private readonly slotId: string, private readonly inv: InventoryService) {}
  addItem(item: ItemData) { return this.inv.addItem(this.slotId, item); }
  removeItem() { return this.inv.removeItem(this.slotId); }
  getItem() { return this.inv.getItem(this.slotId); }
  getOutputs() { const item = this.inv.getItem(this.slotId); return { slotId: this.slotId, isEmpty: !item, itemData: item }; }
}
```

Ports (Beispiel):
- Inputs: `addItem(item)`, `removeItem()`, `getItem()`
- Outputs: `itemData`, `isEmpty`, `slotId`

### 3) Visual Widget: InventorySlotDisplay
```tsx
import React from 'react';

export type InventorySlotDisplayProps = { slotId: string; showItemName?: boolean; iconSize?: number; backgroundColor?: string };

export function InventorySlotDisplay(props: InventorySlotDisplayProps) {
  // Pseudocode: nodeService.subscribe(props.slotId, ...)
  // const data = nodeService.useOutput<InventorySlotControllerOutputs>(props.slotId, 'itemData');
  return (
    <div style={{ background: props.backgroundColor ?? 'rgba(255,255,255,0.04)', padding: 8, borderRadius: 6 }}>
      <div style={{ width: props.iconSize ?? 48, height: props.iconSize ?? 48, background: '#222', borderRadius: 4 }} />
      {props.showItemName && <div style={{ marginTop: 6 }}>Item-Name</div>}
    </div>
  );
}
```

### 4) Integration & Workflow
- Template Admin platziert N Slots (Visual Widgets) im Composer.
- Inspector verbindet jedes InventorySlotDisplay mit einem Slot-Controller (Node).
- DragDropService koordiniert Drag/Drop-Interaktionen; InventoryService validiert/ändert finalen State.

Mermaid Sequenz (vereinfacht):
```mermaid
sequenceDiagram
  participant VW as InventorySlotDisplay
  participant BUS as EventBus
  participant FW as InventorySlotControllerNode
  participant INV as InventoryService

  VW->>BUS: slot:clicked {slotId}
  BUS->>FW: slot:clicked
  FW->>INV: getItem(slotId)
  INV-->>FW: ItemData
  FW->>BUS: inventory:item-selected {slotId, item}
  BUS-->>VW: inventory:item-selected {slotId, item}
```

## Tests & Validierung
- Unit Tests: InventoryService (add/remove/move, Events)
- Integration: Node ↔ Service ↔ EventBus ↔ Visual Widget (Mock/Spy)
- SystemTestPanel: Szenario „Inventory Example“ (kann später ergänzt werden)

## Referenzen
- NodeIntegrationService (Verbindung Widgets ↔ Nodes)
- EXTERNAL_DEV_SERVICE_GUIDELINES.md (Service-Patterns)
- EXTERNAL_DEV_WIDGET_PAIRING.md (Pairing-Konzept)
- EXTERNAL_DEV_DUAL_EDITOR_WORKFLOW.md (Workflow)