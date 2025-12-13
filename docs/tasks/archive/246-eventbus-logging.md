# Task 246: EventBus Live-Logging System

## Überblick

**Ziel:** EventBus-Events in DevTools für Template Admins sichtbar machen  
**Zweck:** Widget-Node Kommunikation in Echtzeit verfolgen für Debugging und Entwicklung  
**Kategorie:** P0.5 Live-Preview System  

## Anforderungen

### 1. EventBus Logging Enhancement
- [ ] EventBus Klasse um Logging-Funktionalität erweitern
- [ ] Subscribe/Unsubscribe/Publish Aktionen tracken
- [ ] Ereignis-Historie mit Zeitstempel speichern
- [ ] Performance-optimiertes Logging (max Events, Ring-Buffer)

### 2. DevTools Integration
- [ ] Browser Console Ausgabe mit strukturierten Logs
- [ ] EventBus-spezifische Console Groups
- [ ] Farbkodierte Event-Typen (node:*, widget:*, system:*)
- [ ] Filtermöglichkeiten für Event-Namen

### 3. Debug Panel UI
- [ ] EventBus Logger Panel Component
- [ ] Live Event Stream mit Auto-Scroll
- [ ] Event-Filter UI (by Pattern, by Node ID)
- [ ] Clear Log Button
- [ ] Export/Import Event History

### 4. Template Admin Features
- [ ] One-Click Event Monitoring (Enable/Disable)
- [ ] Widget-Node Kommunikation Visualisierung
- [ ] Event Timing Analysis (Performance)
- [ ] EventBus Health Check

## Implementierung

### Schritt 1: EventBus Logger Klasse
```typescript
// src/core/debug/EventBusLogger.ts
export class EventBusLogger {
  private events: LoggedEvent[] = [];
  private maxEvents: number = 1000;
  private isEnabled: boolean = false;
  
  logSubscribe(event: string, callbackId: string): void
  logUnsubscribe(event: string, callbackId: string): void  
  logPublish(event: string, payload: any, listenerCount: number): void
  
  getEventHistory(): LoggedEvent[]
  clearHistory(): void
  exportHistory(): string
}
```

### Schritt 2: EventBus Integration
```typescript
// src/core/ecs/EventBus.ts
export class EventBus {
  private logger: EventBusLogger = new EventBusLogger();
  
  public enableLogging(): void
  public disableLogging(): void  
  public getLogger(): EventBusLogger
}
```

### Schritt 3: Debug Panel Component
```typescript
// src/core/ui/debug/EventBusLoggerPanel.tsx
export const EventBusLoggerPanel: React.FC = () => {
  const [events, setEvents] = useState<LoggedEvent[]>([]);
  const [filter, setFilter] = useState<string>('');
  const [isEnabled, setIsEnabled] = useState<boolean>(false);
  
  // Real-time event updates
  // Filter functionality  
  // Export/Clear controls
}
```

### Schritt 4: DevTools Integration
```typescript
// src/core/debug/devtools.ts
export const registerEventBusDevTools = () => {
  if (typeof window !== 'undefined') {
    window.__GAMEFORGE_EVENTBUS__ = {
      getEvents: () => EventBus.getInstance().getLogger().getEventHistory(),
      enableLogging: () => EventBus.getInstance().enableLogging(),
      disableLogging: () => EventBus.getInstance().disableLogging()
    };
  }
}
```

## Testing

### Automatisierte Tests
- [ ] EventBusLogger Unit Tests
- [ ] Performance Tests (1000+ Events)
- [ ] Memory Leak Tests (Ring Buffer)
- [ ] DevTools Integration Test

### Template Admin Testing
- [ ] ClickCounterWidget → CounterNode Events verfolgen
- [ ] Multiple Widget Synchronization visualisieren
- [ ] Event Pattern Validation
- [ ] Performance Impact Measurement

## Akzeptanzkriterien

### Für Template Admins
- [ ] Ein-Klick Aktivierung des Event Loggings
- [ ] Echtzeit Event Stream im Debug Panel
- [ ] Filterung nach Widget/Node ID
- [ ] Export der Event Historie für Support

### Für Entwickler
- [ ] Browser Console Integration
- [ ] EventBus Performance Monitoring
- [ ] Memory Usage Tracking
- [ ] Automated Test Coverage

### Performance
- [ ] < 1ms Overhead pro Event
- [ ] Memory Footprint < 10MB (1000 Events)
- [ ] No UI Lag bei hoher Event-Frequenz
- [ ] Configurable Logging Levels

## Dokumentation

- [ ] Template Admin Guide: EventBus Debugging
- [ ] Developer API: EventBusLogger Integration  
- [ ] Performance Guidelines: Logging Best Practices
- [ ] Troubleshooting: Common Event Patterns

## Dateipfade

```
src/core/debug/EventBusLogger.ts           # Logger Klasse
src/core/debug/devtools.ts                # DevTools Integration
src/core/ui/debug/EventBusLoggerPanel.tsx # Debug Panel UI
src/core/ecs/EventBus.ts                  # EventBus Erweiterung
docs/debug/EVENTBUS_LOGGING.md           # Dokumentation
```

## Erfolgskriterien

**Abgeschlossen wenn:**
- EventBus Logger System implementiert und getestet
- Debug Panel in Development Toolbar integriert
- Template Admins können Widget-Node Events live verfolgen
- Performance Impact < 1ms per Event
- Comprehensive Documentation erstellt