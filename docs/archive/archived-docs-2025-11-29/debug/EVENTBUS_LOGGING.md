# EventBus Live-Logging System

## Überblick

Das **EventBus Live-Logging System** macht EventBus-Aktivitäten in GameForge Studio für Template Admins und Entwickler sichtbar. Es bietet Echtzeit-Tracking von Widget-Node-Kommunikation, Performance-Monitoring und umfangreiche Debug-Tools.

## 🎯 Hauptfunktionen

### 1. Live Event Tracking
- **Echtzeit-Überwachung** aller EventBus Subscribe/Unsubscribe/Publish Aktionen
- **Widget-Node Kommunikation** visualisieren (ClickCounter ↔ CounterNode)
- **Performance-Metriken** (Event-Dauer, Memory Usage, Active Listeners)
- **Event-Filtering** nach Pattern, Node ID oder Event-Type

### 2. Development Tools Integration  
- **Browser DevTools** Integration mit `window.__GAMEFORGE_EVENTBUS__`
- **Console Logging** mit farbkodierten Event-Types
- **Debug Panel UI** im Development Interface
- **Export/Import** von Event-History für Support

### 3. Template Admin Features
- **Ein-Klick Aktivierung** des Event Loggings
- **Live Event Stream** mit Auto-Scroll
- **Widget-Node Pattern Recognition** (automatische NodeID/WidgetID Erkennung)
- **Performance Impact Monitoring** (< 1ms Overhead per Event)

## 🚀 Verwendung

### Für Template Admins

#### 1. EventBus Logging aktivieren
```javascript
// Development Panel → EventBus Logger Panel
// Klick auf "Start Logging" Button
```

#### 2. Widget-Node Events verfolgen
1. ClickCounterWidget aus Library ziehen
2. Counter Node ID in Inspector Properties setzen  
3. EventBus Logger Panel öffnen
4. Widget-Buttons testen (Increment/Decrement/Reset)
5. Live Events im Logger verfolgen

#### 3. Events filtern
```javascript
// Filter nach Event-Pattern
Filter: "node:"           // Nur Node-Events
Filter: "widget:"         // Nur Widget-Events  
Filter: "increment"       // Nur Increment-Events

// Filter nach Node ID
Node ID: "counter-123"    // Nur Events von diesem Node
```

### Für Entwickler

#### 1. Browser DevTools
```javascript
// EventBus DevTools aktivieren (automatisch in Development)
window.__GAMEFORGE_EVENTBUS__.enableLogging()

// Event History abrufen
const events = window.__GAMEFORGE_EVENTBUS__.getEvents()

// Performance Statistics
const stats = window.__GAMEFORGE_EVENTBUS__.getStats()
```

#### 2. Programmatic API
```typescript
import { EventBus } from '../ecs/EventBus';

const eventBus = EventBus.getInstance();
const logger = eventBus.getLogger();

// Enable logging
eventBus.enableLogging();

// Get filtered events
const nodeEvents = logger.getFilteredEvents({
    eventPattern: 'node:',
    nodeId: 'my-counter-node'
});

// Export history for support
const exportData = logger.exportHistory();
```

## 📊 Event-Pattern Recognition

### Widget-Node Communication Patterns
```typescript
// Automatische Pattern-Erkennung:
"node:increment:counter-123"  → Node ID: counter-123, Action: increment
"node:value:counter-123"      → Node ID: counter-123, Type: value update
"widget:update:widget-456"    → Widget ID: widget-456, Type: update
```

### Event Categories
- **🔗 Subscribe** (Grün) - EventBus Subscription registriert
- **❌ Unsubscribe** (Rot) - EventBus Subscription entfernt
- **📡 Publish** (Blau) - Event an alle Subscriber gesendet

## 🔧 Integration in Development Workflow

### 1. SystemTestPanel Integration
```typescript
// Automatisierter Test verfügbar:
"246-eventbus-logging" → 10 Subtests für EventBus Logging System

// Test Coverage:
✓ Enable/Disable Logging
✓ Subscribe/Publish Event Logging  
✓ Widget-Node Pattern Logging
✓ Event Filtering & Statistics
✓ Export/Import Functionality
✓ DevTools Integration
✓ Memory Management (Ring Buffer)
✓ Performance Impact < 1ms
```

### 2. Debug Panel UI
```typescript
// EventBusLoggerPanel Component
import { EventBusLoggerPanel } from '../debug/EventBusLoggerPanel';

<EventBusLoggerPanel className="debug-logger" />
```

### 3. Performance Monitoring
```typescript
interface EventBusStats {
  totalEvents: number;           // Gesamtanzahl Events
  totalSubscriptions: number;    // Anzahl Subscribe-Aktionen  
  totalPublications: number;     // Anzahl Publish-Aktionen
  activeListeners: number;       // Aktive Subscriber
  memoryUsage: number;          // Memory Usage in Bytes
  averageEventDuration: number; // Durchschnittliche Event-Dauer (ms)
}
```

## 🎨 UI Features

### Debug Panel Interface
- **Live Event Stream** mit Echtzeit-Updates (500ms Refresh)
- **Event-Filter Controls** (Text + Type Dropdown)
- **Auto-Scroll Toggle** für Live-Tracking
- **Performance Stats Display** (Events, Memory, Duration)
- **Export/Clear Controls** für Event Management

### Console Integration
```javascript
// Strukturierte Console Logs mit Farbkodierung:
🔗 EventBus: node:increment:counter-123
  Type: SUBSCRIBE
  Time: 14:32:15.123
  Node ID: counter-123
  Payload: { value: 1 }
```

## 📈 Performance & Memory Management

### Ring Buffer Implementation
- **Max Events:** 1000 Events (konfigurierbar)
- **Memory Usage:** ~10KB für 1000 Events  
- **Performance Impact:** < 1ms pro Event
- **Auto-Cleanup:** Älteste Events werden automatisch entfernt

### Performance Guidelines
```typescript
// Best Practices:
✓ Logging nur in Development aktivieren
✓ Event-Filter verwenden für bessere Performance
✓ Export-Funktion für große Event-Sets nutzen
✓ Memory Usage regelmäßig prüfen
```

## 🔍 Troubleshooting

### Häufige Probleme

#### 1. Events werden nicht geloggt
```typescript
// Problem: Logging nicht aktiviert
// Lösung:
eventBus.enableLogging();

// Oder via DevTools:
window.__GAMEFORGE_EVENTBUS__.enableLogging();
```

#### 2. DevTools nicht verfügbar
```typescript
// Problem: Server Environment oder Produktions-Build
// Lösung: Nur in Browser + Development verfügbar
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    // DevTools verfügbar
}
```

#### 3. Performance-Probleme bei vielen Events
```typescript
// Problem: Zu viele Events ohne Filter
// Lösung: Event-Filter aktivieren
const filteredEvents = logger.getFilteredEvents({
    eventPattern: 'node:increment',  // Spezifischer Filter
    since: Date.now() - 60000       // Nur letzte Minute
});
```

#### 4. Memory Usage zu hoch
```typescript
// Problem: Event-History zu groß
// Lösung: History regelmäßig leeren
logger.clearHistory();

// Oder kleinere Ring-Buffer Größe konfigurieren
```

## 📋 Checkliste für Template Admins

### Widget-Node Debugging
- [ ] EventBus Logging aktiviert (`Start Logging` Button)
- [ ] Widget aus Library in UI Editor gezogen
- [ ] Node ID in Widget Properties konfiguriert
- [ ] EventBus Logger Panel geöffnet
- [ ] Filter nach Node ID oder Event-Pattern gesetzt
- [ ] Widget-Interaktionen testen (Buttons klicken)
- [ ] Live Events im Logger Panel überprüfen
- [ ] Connection Status im Widget überprüfen (grün = OK)

### Performance Validation
- [ ] Event-Dauer < 5ms für Widget-Actions
- [ ] Memory Usage < 10MB für normale Sessions
- [ ] Keine Event-Flut bei normaler Interaktion
- [ ] Auto-Scroll funktioniert bei Live-Updates

## 🎓 Beispiele

### ClickCounter Widget → CounterNode Debug
```typescript
// 1. EventBus Logging aktivieren
window.__GAMEFORGE_EVENTBUS__.enableLogging()

// 2. ClickCounter Widget Events verfolgen
// Increment Button → "node:increment:counter-123"
// Node Response → "node:value:counter-123" { value: 1, nodeId: "counter-123" }

// 3. Events filtern für bessere Übersicht
const counterEvents = logger.getFilteredEvents({
    nodeId: 'counter-123'
});

// 4. Performance prüfen
const stats = window.__GAMEFORGE_EVENTBUS__.getStats();
console.log('Average Event Duration:', stats.averageEventDuration, 'ms');
```

## ✅ Status & Verfügbarkeit

- **✅ Implementiert:** EventBusLogger Klasse (Ring Buffer, Performance Stats)
- **✅ Implementiert:** EventBus Integration (Subscribe/Publish Logging)  
- **✅ Implementiert:** Debug Panel UI (Live Stream, Filter, Export)
- **✅ Implementiert:** DevTools Integration (Browser Console Commands)
- **✅ Implementiert:** SystemTestPanel Integration (10 automatisierte Tests)
- **✅ Implementiert:** Memory Management (< 10MB für 1000 Events)
- **✅ Implementiert:** Performance Optimization (< 1ms per Event)

## 🔄 Integration mit bestehenden Systemen

### CounterNode + ClickCounterWidget
Das EventBus Logging System ist vollständig kompatibel mit der bestehenden Widget-Node-Integration:

- **ClickCounterWidget** Events werden automatisch erkannt und kategorisiert
- **CounterNode** Kommunikation wird mit NodeID-Extraktion verfolgt  
- **Template Admin** kann Live-Debugging ohne Code-Änderungen durchführen
- **Performance Impact** ist vernachlässigbar (< 1ms pro Event)

Das System ist **produktionsreif** für Template Admin Workflows und erweitert das bestehende Widget-Node-System um umfangreiche Debug-Capabilities.