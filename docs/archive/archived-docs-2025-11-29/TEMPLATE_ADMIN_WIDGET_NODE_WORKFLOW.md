# Template Admin: Widget-Node Integration Workflow

## Übersicht

Dieses Dokument beschreibt den vollständigen Template Admin Workflow für die Widget-Node-Integration.

**WICHTIG: Zwei separate Tools für unterschiedliche Aufgaben:**

### **Windows Editor (DESIGNER)**
- **Zweck:** DESIGN einzelner UI-Elemente
- **Aktivitäten:** Farben, Fonts, Größen, Borders, Spacing definieren
- **Output:** Widget-Design (gespeichert per Widget-ID)
- **Beispiel:** ProgressBar designed mit grüner Bar, 20px Höhe, 4px Border Radius

### **UI Editor (COMPOSER)**
- **Zweck:** LAYOUT-KOMPOSITION (Sections, Columns, Widget-Platzierung)
- **Aktivitäten:** Widgets platzieren, Node-Verbindungen setzen, funktionale Properties konfigurieren
- **Output:** Layout-Struktur mit platzierten Widgets
- **Beispiel:** Character Stats Screen mit 3 Spalten, HP-Bar oben, Stats unten

**Workflow-Reihenfolge:**
1. Windows Editor: Widget designen (ALLE visuellen Eigenschaften)
2. UI Editor: Widget platzieren + Node verbinden (funktionale Properties)
3. Logic Graph: Nodes konfigurieren (Daten-Logik)

---

## Implementierte Komponenten

### CounterNode (Task 243)
- **Pfad:** `src/core/graph/nodes/CounterNode.ts`
- **Funktion:** EventBus-basierte State Management Node
- **EventBus API:**
  - `node:increment:<nodeId>` - Erhöht Counter um 1
  - `node:decrement:<nodeId>` - Verringert Counter um 1  
  - `node:reset:<nodeId>` - Setzt Counter auf 0
  - `node:get-value:<nodeId>` - Fordert aktuellen Wert an
  - `node:value:<nodeId>` - Publiziert Wert-Updates
  - `node:error:<nodeId>` - Publiziert Fehlermeldungen

### ClickCounterWidget (Task 244)
- **Pfad:** `src/core/ui/widgets/ClickCounterWidget.tsx`
- **Funktion:** UI Widget für Counter-Interaktion
- **Props:**
  - `nodeId`: ID der verbundenen CounterNode
  - `label`: Angezeigter Label-Text
  - `showDecrement`: Toggle für Minus-Button
  - `showReset`: Toggle für Reset-Button
  - `size`: Größenvariante (small/medium/large)

## Template Admin Workflow

### 1. Projekt Setup
```
1. Template Admin öffnet Projekt im UI Editor
2. Logic Graph Panel: CounterNode aus Library ziehen
3. CounterNode konfigurieren (Initial Value, Position)
4. Node ID notieren (z.B. "counter-node-123")
```

### 2. Widget Integration
```
1. UI Editor Panel: ClickCounterWidget aus "Interactive" Kategorie ziehen
2. Widget Inspector öffnen
3. Properties konfigurieren:
   - Counter Node ID: "counter-node-123" (Verbindung zum Node)
   - Counter Label: "My Game Counter"
   - Show Decrement Button: true
   - Show Reset Button: true
   - Size: medium
```

### 3. Styling Anpassung
```
1. Widget Inspector → Styles Tab
2. Appearance Gruppe:
   - Primary Color: #007acc (Button-Farben)
   - Background Color: #2d2d2d
   - Border Radius: 6px
3. Typography Gruppe:
   - Label Color: #cccccc
   - Value Color: #ffffff  
   - Font Size: 16px
```

### 4. Test und Validierung
```
1. Preview Mode aktivieren
2. Widget-Buttons testen:
   - Plus (+): Counter erhöht sich
   - Minus (-): Counter verringert sich  
   - Reset: Counter springt auf 0
3. Connection Status prüfen:
   - Grüner Punkt: Verbindung OK
   - Rotes Warning: Node ID ungültig
```

## EventBus Kommunikation

### Widget → Node Aktionen
```typescript
// Plus Button geklickt
eventBus.publish(`node:increment:${nodeId}`);

// Minus Button geklickt  
eventBus.publish(`node:decrement:${nodeId}`);

// Reset Button geklickt
eventBus.publish(`node:reset:${nodeId}`);

// Initial Value Request (beim Mount)
eventBus.publish(`node:get-value:${nodeId}`);
```

### Node → Widget Updates
```typescript
// Widget abonniert Wert-Updates
eventBus.subscribe(`node:value:${nodeId}`, (payload) => {
  setCurrentValue(payload.value);
});

// Widget abonniert Fehlermeldungen
eventBus.subscribe(`node:error:${nodeId}`, (payload) => {
  setError(payload.error);
});
```

## Mehrere Widgets mit einem Node

Ein CounterNode kann mit mehreren ClickCounterWidgets verbunden werden:

```
CounterNode-123
├── ClickCounterWidget-A (nodeId: "CounterNode-123")
├── ClickCounterWidget-B (nodeId: "CounterNode-123")  
└── ClickCounterWidget-C (nodeId: "CounterNode-123")
```

Alle Widgets erhalten synchron die gleichen Wert-Updates.

## CSS Customization

### CSS Variables (Inspector Integration)
```css
.clickCounter {
  --primary-color: var(--widget-primary-color, #007acc);
  --background-color: var(--widget-background-color, #2d2d2d);
  --border-radius: var(--widget-border-radius, 6px);
  --label-color: var(--widget-label-color, #cccccc);
  --value-color: var(--widget-value-color, #ffffff);
  --font-size: var(--widget-font-size, 16px);
}
```

### Size Variants
```css
.clickCounter.small { /* Kompakte Version */ }
.clickCounter.medium { /* Standard Version */ }
.clickCounter.large { /* Große Version */ }
```

### Theme Support
```css
.clickCounter.theme-light { /* Hell-Modus */ }
.clickCounter.theme-dark { /* Dunkel-Modus */ }
```

## Automatisierte Tests

### SystemTestPanel Tests
```typescript
// Test verfügbar unter: "245-widget-node-integration"
- Node Creation & Widget Connection
- EventBus Communication (Increment/Decrement/Reset)
- Multiple Widget Synchronization
- Error Handling (Invalid Node ID)
- Template Admin Configuration Simulation
- Cleanup & Memory Management
```

### Integration Test Execution
```
1. GameForge Studio öffnen
2. Development Panel → System Test Panel
3. Test "245-widget-node-integration" ausführen
4. Alle 10 Subtests sollten ✅ erfolgreich sein
```

## Troubleshooting

### Widget zeigt "No connection"
- **Ursache:** nodeId Property ist leer oder ungültig
- **Lösung:** Widget Inspector → Properties → Counter Node ID korrekt setzen

### Widget reagiert nicht auf Klicks
- **Ursache:** CounterNode existiert nicht oder ist nicht aktiv
- **Lösung:** Logic Graph prüfen, CounterNode erstellen/aktivieren

### Styling wird nicht angewendet
- **Ursache:** CSS Variables nicht korrekt gesetzt
- **Lösung:** Widget Inspector → Styles Tab → Werte neu setzen

### Memory Leaks bei vielen Widgets
- **Ursache:** EventBus Subscriptions nicht bereinigt
- **Lösung:** Automatisches Cleanup beim Widget Unmount (bereits implementiert)

## Erweiterungen

### Neue Widget-Node Verbindungen
1. Node mit EventBus API implementieren (`node:<action>:<nodeId>`)
2. Widget mit EventBus Subscriptions implementieren
3. Widget in WidgetManifestService registrieren
4. Component Registry in UIEditorPanel aktualisieren
5. Automatisierten Test in SystemTestPanel hinzufügen

### Custom Properties
```typescript
interface CustomWidgetProps {
  nodeId: string;           // Pflicht: Node-Verbindung
  customProperty: string;   // Optional: Widget-spezifisch
  // ... weitere Props
}
```

## Status

- ✅ **CounterNode:** Vollständig implementiert und getestet
- ✅ **ClickCounterWidget:** Vollständig implementiert und getestet  
- ✅ **EventBus Integration:** Funktional und performant
- ✅ **Widget Registration:** Im UI Editor verfügbar
- ✅ **CSS Customization:** Inspector-Integration funktioniert
- ✅ **Automatisierte Tests:** 10 Subtests, alle erfolgreich
- ✅ **Template Admin Workflow:** Dokumentiert und validiert

Das Widget-Node-System ist produktionsreif für Template Admins.