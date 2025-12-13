# Debug Manager System

## Übersicht

Das Debug Manager System ermöglicht die zentrale Steuerung aller Debug-Ausgaben in GameForge Studio. Statt dass alle Komponenten unkontrolliert `console.log()` aufrufen, werden Debug-Logs über Kategorien gesteuert und können individuell aktiviert/deaktiviert werden.

## Vorteile

✅ **Saubere Konsole**: Nur relevante Debug-Ausgaben sichtbar  
✅ **Persistent**: Einstellungen werden in localStorage gespeichert  
✅ **Granular**: Einzelne Kategorien aktivieren (z.B. nur EventBus)  
✅ **Performance**: Deaktivierte Logs werden nicht verarbeitet  
✅ **Browser DevTools**: Einfache Steuerung über `window.__DEBUG__`

## Verfügbare Kategorien

| Kategorie | Beschreibung | Komponenten |
|-----------|--------------|-------------|
| `eventBus` | EventBus Logger (🔗) | EventBus.ts, EventBusLogger.ts |
| `nodes` | Node Execution Monitoring (🔍) | NodeExecutionMonitor.ts |
| `executionFlow` | Execution Flow Tracker (📊) | ExecutionFlowTracker.ts |
| `hmr` | Hot Module Replacement (🔥) | HotReloadManager.ts, ViteHMRIntegration.ts |
| `renderer` | PIXI Renderer logs | Renderer.ts |
| `entityManager` | Entity Manager logs | EntityManager.ts |
| `devTools` | DevTools initialization | devtools.ts |
| `canvasContainer` | Canvas Container logs | CanvasContainer.tsx |

## Browser Console Verwendung

### Help anzeigen
```javascript
__DEBUG__.help()
```

### Einzelne Kategorie aktivieren
```javascript
__DEBUG__.enable('eventBus')
__DEBUG__.enable('renderer')
```

### Einzelne Kategorie deaktivieren
```javascript
__DEBUG__.disable('eventBus')
```

### Mehrere Kategorien auf einmal
```javascript
__DEBUG__.enableMultiple('eventBus', 'nodes', 'executionFlow')
__DEBUG__.disableMultiple('renderer', 'entityManager')
```

### Alle aktivieren/deaktivieren
```javascript
__DEBUG__.enableAll()
__DEBUG__.disableAll()
```

### Aktuelle Konfiguration anzeigen
```javascript
__DEBUG__.getConfig()
// Output: { eventBus: false, nodes: false, ... }
```

### Status einer Kategorie prüfen
```javascript
__DEBUG__.isEnabled('eventBus')
// Output: false
```

## Entwickler: Neue Logs hinzufügen

### 1. Import DebugManager
```typescript
import { debugLog, debugWarn, debugError } from '../debug/DebugManager';
```

### 2. Logs mit Kategorie
```typescript
// Statt:
console.log('[MyComponent] Something happened');

// Verwende:
debugLog('categoryName', '[MyComponent] Something happened');
```

### 3. Bedingte Logs
```typescript
import { debugManager } from '../debug/DebugManager';

if (debugManager.isEnabled('myCategory')) {
    // Expensive logging operation
    console.log('[MyComponent] Complex data:', expensiveOperation());
}
```

## Standard-Konfiguration

```typescript
{
    eventBus: false,           // ❌ Deaktiviert
    nodes: false,              // ❌ Deaktiviert
    executionFlow: false,      // ❌ Deaktiviert
    hmr: false,                // ❌ Deaktiviert
    renderer: false,           // ❌ Deaktiviert
    entityManager: false,      // ❌ Deaktiviert
    devTools: true,            // ✅ Aktiviert (nur Init-Message)
    canvasContainer: false,    // ❌ Deaktiviert
}
```

## Beispiel: Debugging Workflow

### Szenario: Widget-Node-Integration debuggen

```javascript
// 1. EventBus und Node-Logs aktivieren
__DEBUG__.enableMultiple('eventBus', 'nodes')

// 2. Aktion ausführen (Widget verbinden)
// → Konsole zeigt EventBus-Events und Node-Ausführungen

// 3. Problem gefunden? Logs wieder ausschalten
__DEBUG__.disableAll()
```

### Szenario: Renderer-Probleme

```javascript
// Nur Renderer-Logs aktivieren
__DEBUG__.enable('renderer')

// Canvas-Resize testen
// → Sehe Renderer-Ausgaben

// Fertig
__DEBUG__.disable('renderer')
```

## Persistence

Einstellungen werden in `localStorage` unter dem Key `gameforge_debug_config` gespeichert:

```javascript
// Manuelle Prüfung
localStorage.getItem('gameforge_debug_config')

// Manuelles Reset
localStorage.removeItem('gameforge_debug_config')
// Dann Seite neu laden
```

## Performance-Optimierung

Logs werden nur dann verarbeitet, wenn die Kategorie aktiviert ist:

```typescript
// ❌ IMMER verarbeitet (auch wenn deaktiviert)
console.log('[Component]', expensiveCalculation());

// ✅ NUR verarbeitet wenn aktiviert
debugLog('category', '[Component]', expensiveCalculation());
```

## Best Practices

1. **Kategorien sinnvoll wählen**: Gruppiere zusammengehörige Logs
2. **Konsistente Präfixe**: `[ComponentName] Message`
3. **Granularität**: Lieber mehr Kategorien als zu wenige
4. **Performance**: Teure Operationen nur bei aktiviertem Debug
5. **Errors immer sichtbar**: `console.error()` immer direkt, nicht über debugLog

## Fehlersuche

### Problem: Logs erscheinen nicht trotz Aktivierung

```javascript
// 1. Prüfe Config
__DEBUG__.getConfig()

// 2. Prüfe ob Kategorie existiert
__DEBUG__.isEnabled('yourCategory')

// 3. localStorage prüfen
localStorage.getItem('gameforge_debug_config')

// 4. Hard Reset
__DEBUG__.disableAll()
__DEBUG__.enable('yourCategory')
```

### Problem: Zu viele Logs

```javascript
// Alle deaktivieren
__DEBUG__.disableAll()

// Nur benötigte aktivieren
__DEBUG__.enable('eventBus')
```

## Architektur

```
DebugManager (Singleton)
├── Config (DebugConfig interface)
├── localStorage Persistence
├── Browser DevTools API (__DEBUG__)
└── Helper Functions
    ├── debugLog()
    ├── debugWarn()
    └── debugError()
```

## Zusammenfassung

- ✅ Zentrale Debug-Steuerung
- ✅ Persistent über Sessions
- ✅ Granular aktivierbar
- ✅ Performance-optimiert
- ✅ Browser DevTools Integration

**Quick Start:**
```javascript
__DEBUG__.help()              // Hilfe anzeigen
__DEBUG__.enable('eventBus')  // EventBus-Logs aktivieren
__DEBUG__.disableAll()        // Alles ausschalten
```
