# Dual-Editor Workflow (Windows Editor + Composer)

Letzte Aktualisierung: 2025-11-18
Status: Entwurf (Phase 2 Vorbereitung)

## Überblick
Der Workflow trennt Design (Windows Editor) und Komposition (UI Layout Composer). Visual Widgets werden im Windows Editor gestaltet und als Window Designs gespeichert. Im Composer werden diese Designs platziert und mit Functional Widgets (Nodes) verbunden.

## Schritt 1: Visual Design im Windows Editor
- Erstelle ein neues Design (Device Dialog → Type wählen, z. B. Function/Hover).
- Baue das Layout (Sections/Columns), füge Visual Widgets hinzu und style sie (Fonts, Farben, Spacing).
- File → Save As: Name vergeben, displayMode wählen (function/window/popup/hover), optional Preview Image URL.
- Persistenz: `WindowDesign.displayMode` steuert die Kategorisierung in der Library.

Wichtige Regeln:
- displayMode ist Single Source of Truth (nicht das Widget selbst).
- Custom Designs verwenden immer `componentType: 'empty-function'` (Universal-Placeholder).

## Schritt 2: Integration im Composer (UI Layout)
- Öffne Library → Kategorie basierend auf `displayMode`.
- Ziehe das gespeicherte Design in das Layout (Section/Column).
- Selektiere das Visual Widget → Inspector → Verbinde mit Functional Widget (Node) via NodeIntegrationService.
- Teste Interaktionen (Preview/Runtime), prüfe Event-Fluss und Datenbindung.

## Best Practices
- Responsive Design: Device Profile berücksichtigen.
- Templates wiederverwenden: Häufige Patterns als Templates speichern.
- Accessibility: ARIA-Labels, Keyboard-Navigation (Enter/Escape/Arrows), Fokus-Reihenfolge.
- Scroll-Verantwortung: Nur ein Scroll-Owner pro Panel; Flex-Chain mit `min-height: 0` korrekt setzen.

## Architektur (Text-basiert)
```
[Windows Editor]
  Visual Widgets (styled) --> SaveAs --> WindowDesign { id, name, layout, displayMode, previewImageUrl }

[Library Panel]
  listFull(projectId) --> Designs gruppiert nach displayMode
  Drag & Drop --> Composer platziert designiertes 'empty-function' + functionId Prop

[Composer / UI Editor]
  Visual Widget (React) <-- NodeIntegrationService --> Functional Widget (Node)
  Visual Widget <--> EventBus <--> Services (Tooltip, DragDrop, Inventory, ...)
```

## Fehlervermeidung
- Keine separaten Widget-Typen für Kategorien (displayMode reicht).
- Kein doppeltes Scrolling: TabSystem scrollt nur, wenn explizit aktiviert.
- Inspector-Properties über WidgetManifestService definieren (3-FILE-SYNC beachten).

## Referenzen
- displayMode Architektur (WindowDesign)
- LibraryPanel Kategorien-Logik
- NodeIntegrationService (Runtime-Verbindung)
- WidgetManifestService (Inspector-Definitionen)
