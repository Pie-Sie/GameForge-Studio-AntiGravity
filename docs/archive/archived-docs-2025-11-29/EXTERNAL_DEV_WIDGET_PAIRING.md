# Functional + Visual Widget Pairing

Letzte Aktualisierung: 2025-11-18
Status: Entwurf (Phase 2 Vorbereitung)

## Warum Pairing?
- Trennung der Verantwortlichkeiten: Logik (Functional, Node-basiert) vs. Darstellung (Visual, React-Komponente).
- Wiederverwendung: Ein Functional Widget kann von mehreren Visual Widgets konsumiert werden.
- Editor-Workflow: Visual Widgets sind im Windows Editor gestaltbar; Functional Widgets sind headless und über den Inspector verbindbar.

## Functional Widget (Node-basiert)
- Enthält Business-Logik, Ports (Inputs/Outputs) und validiert Daten.
- Headless: Kein direkter UI-Render.
- Kommuniziert über EventBus, konsumiert/erzeugt Node-Daten.

Beispiel: InventorySlotController (vereinfacht)
```ts
export type ItemData = { id: string; name: string; icon?: string; count: number };

export interface InventorySlotControllerOutputs {
  itemData?: ItemData;
  isEmpty: boolean;
  slotId: string;
}

export class InventorySlotControllerNode {
  constructor(private readonly slotId: string, private readonly bus: EventBus) {}
  addItem(item: ItemData) { this.bus.emit('inventory:add', { slotId: this.slotId, item }); }
  removeItem() { this.bus.emit('inventory:remove', { slotId: this.slotId }); }
  getItem(): InventorySlotControllerOutputs { /* holt State aus Service */ return { slotId: this.slotId, isEmpty: true }; }
}
```

## Visual Widget (React-Komponente)
- Rendert Zustand (State) und nimmt User-Interaktionen entgegen.
- Stylebar im Windows Editor (Fonts, Farben, Spacing etc.).
- In UI Layout platzierbar; nutzt NodeIntegrationService für Datenfluss.

Beispiel: InventorySlotDisplay (vereinfacht)
```tsx
import React from 'react';

export type InventorySlotDisplayProps = {
  slotId: string;
  showItemName?: boolean;
  iconSize?: number;
  backgroundColor?: string;
};

export function InventorySlotDisplay(props: InventorySlotDisplayProps) {
  // nodeService könnte z. B. den Slot-State abonnieren
  // const data = nodeService.useOutput<InventorySlotControllerOutputs>(props.slotId, 'itemData');
  return (
    <div style={{ background: props.backgroundColor || 'rgba(255,255,255,0.04)', padding: 8, borderRadius: 6 }}>
      {/* Icon + Count + Name aus Service-State darstellen */}
      <div style={{ width: props.iconSize ?? 48, height: props.iconSize ?? 48, background: '#222', borderRadius: 4 }} />
      {props.showItemName && <div style={{ marginTop: 6 }}>Item-Name</div>}
    </div>
  );
}
```

## Kommunikationsmuster
- Functional → Events → Visual: State-Änderungen werden über den EventBus signalisiert, Visual Widgets aktualisieren sich.
- Visual → Interaktionen → Functional: Klick/Drag/Drop im Visual Widget löst Node-Aufrufe/Events aus.

Mermaid Sequenz (vereinfachtes Beispiel):
```mermaid
sequenceDiagram
  participant VW as Visual Widget
  participant BUS as EventBus
  participant FW as Functional Widget (Node)
  participant S as Service (Domain)

  VW->>BUS: emit slot:clicked {slotId}
  BUS->>FW: slot:clicked {slotId}
  FW->>S: getItem(slotId)
  S-->>FW: ItemData
  FW->>BUS: emit inventory:item-selected {slotId, item}
  BUS-->>VW: inventory:item-selected {slotId, item}
```

## Best Practices
- NodeIntegrationService verwenden (kein direkter EventBus im Widget-Hauptteil).
- Props klar trennen: Daten (z. B. slotId) vs. Styling (iconSize, colors).
- Keine harte Kopplung zwischen FW und bestimmtem VW; über IDs/Events verbinden.

## Referenzen
- NodeIntegrationService (Subscriptions, 3-Mode System)
- WidgetManifestService (Inspector-Properties & Styles)
- displayMode Architektur für Windows Designs (function/window/popup/hover)