# External Developer Service Guidelines

Letzte Aktualisierung: 2025-11-18
Status: Entwurf (Phase 2 Vorbereitung)

Zielgruppe: Externe Entwickler:innen, die wiederverwendbare Logik als Services für GameForge Studio bereitstellen.

## Zweck
Services kapseln gemeinsam genutzte Logik (State, Regeln, Kommunikation) unabhängig von Widgets. Sie sind Singletons, integrieren den EventBus und bieten eine klare API (TypeScript), damit Widgets (insb. Visual Widgets) und Nodes (Functional Widgets) konsistent interagieren können.

## Kernprinzipien
- Single Source of Truth: Service verwaltet den zuständigen State (z. B. Inventar, Tooltips, Modals).
- Entkopplung: Visuale Darstellung in Widgets, Logik im Service, Orchestrierung über Events.
- Testbarkeit: Service-APIs sind deterministisch, mit Unit- und Integrationstests abgedeckt.
- Lebenszyklus: init → start → stop → dispose; keine versteckte globale Zustände.

## Architektur
- Singleton Pattern: Ein Service pro Domäne.
- EventBus Integration: Typisierte Events für lose Kopplung.
- Fehlerbehandlung: Klare Fehlerklassen, niemals Exceptions „schlucken“.

```ts
// Beispielhafte minimale EventBus-Schnittstelle
export interface EventBus {
  on<T = unknown>(event: string, handler: (payload: T) => void): () => void;
  once<T = unknown>(event: string, handler: (payload: T) => void): () => void;
  off(event: string, handler: (...args: any[]) => void): void;
  emit<T = unknown>(event: string, payload: T): void;
}

export interface ServiceDeps {
  bus: EventBus;
  logger?: { info: (...a: any[]) => void; warn: (...a: any[]) => void; error: (...a: any[]) => void };
}

export interface IService {
  readonly name: string;
  init(deps: ServiceDeps): Promise<void> | void;
  start(): Promise<void> | void;
  stop(): Promise<void> | void;
  dispose(): Promise<void> | void;
}
```

## Beispiel-Service: DragDropService (Slot-basiert)

```ts
export type DragStartPayload = { slotId: string; itemId: string };
export type DragMovePayload = { toSlotId: string };
export type DragEndPayload = { fromSlotId: string; toSlotId?: string };

export class DragDropService implements IService {
  public readonly name = 'DragDropService';
  private static instance: DragDropService | null = null;
  private bus!: EventBus;
  private unsubscribes: Array<() => void> = [];
  private dragging: null | { slotId: string; itemId: string } = null;

  static getInstance(): DragDropService {
    if (!this.instance) this.instance = new DragDropService();
    return this.instance;
  }

  init({ bus }: ServiceDeps) {
    this.bus = bus;
  }

  start() {
    this.unsubscribes.push(
      this.bus.on<DragStartPayload>('slot:dragstart', p => { this.dragging = p; this.bus.emit('dnd:started', p); }),
      this.bus.on<DragMovePayload>('slot:dragover', p => { if (this.dragging) this.bus.emit('dnd:preview', { ...this.dragging, ...p }); }),
      this.bus.on<DragEndPayload>('slot:drop', p => { const res = { ...p, ...this.dragging }; this.dragging = null; this.bus.emit('dnd:committed', res); })
    );
  }

  stop() {
    this.unsubscribes.splice(0).forEach(u => u());
  }

  dispose() {
    this.stop();
  }
}
```

Hinweis: Für Inventarverschiebungen sollte der InventoryService die endgültige Validierung/Mutation übernehmen. Der DragDropService koordiniert „nur“ den Interaktionsfluss.

## API Design Best Practices
- Strikte Typen: Alle öffentlichen Methoden und Events typisieren.
- Rückgabewerte: Bool/Result-Typen für erwartbare Fehler statt Exceptions.
- Unveränderlichkeit: Eingaben nicht mutieren; Kopien verwenden.
- Events namespace’n: `inventory:*`, `dnd:*`, `modal:*` u. ä.

## Testing Guidelines
- Unit Tests: Geschäftslogik (ohne DOM) mit Jest testen.
- Integrationstests: Service ↔ EventBus ↔ Konsumenten (Nodes/Widgets) mit Mocks.
- Log-Format: `[TEST]`, `[SUCCESS]`, `[FAILURE]`, `[ERROR]` Präfixe verwenden.

## Referenzen im Projekt
- NodeIntegrationService (Laufzeit-Verbindung Widgets ↔ Nodes)
- WidgetManifestService (Inspector-Property-Definitionen)

Diese Dokumentation wird in Phase 2 kontinuierlich erweitert.