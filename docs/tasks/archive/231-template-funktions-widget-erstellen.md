# Task: Template Funktions Widget erstellen

**ID:** 231
**Ziel:** Erstellung eines atomaren, funktionalen Template-Display-Widgets gemäß Architektur-Guideline GFS-GUI-001 (LOGIC_ONLY, keine HTML-Struktur), das Daten bereitstellt und von einem visuellen Widget konsumiert wird.

## Verbindliche Guidelines

- Referenz: `docs/development-guidline-widgets.json` (GFS-GUI-001)
- FunctionalWidget (LOGIC_ONLY):
  - Darf KEINE HTML-Struktur rendern (keine div/span/etc.)
  - Führt Datenbeschaffung durch (Hooks/DataService)
  - Stellt Daten über React Context bereit
  - Muss Prop `windowDesignId: string` akzeptieren
  - Keine CSS-Klassen/Styles im FunctionalWidget

## Anforderungen

1.  **Functional Widget (LOGIC_ONLY):**
    - React Functional Component: `TemplateDisplayWidget.tsx`
    - Props-Interface: `ITemplateDisplayWidgetProps`
      - `windowDesignId: string`
      - `selectedTemplateId?: string | null`
      - `randomMode?: boolean`
      - `rotationInterval?: number` (Sekunden)
    - Lädt Daten (z. B. Live-Templates) via DataService/projectApiClient
    - Stellt Daten via `TemplateDisplayContext` bereit (createContext/provider)
    - Kein HTML-Rendering außer `return null` oder `<Fragment />`

2.  **Widget Manifest Integration:**
    - Kategorie: "Template Widgets"
    - Typ: `template-display-functional`
    - Beschreibung + Icon
    - Sichtbar im Library Panel

3.  **Vorbereitung Inspector Properties (nur Typen):**
    - Definiere (sofern noch nicht vorhanden) das Props-Interface für 233 (Inspector)
    - Keine UI in diesem Schritt; nur Typen und Context-Shape

## Akzeptanzkriterien

- FunctionalWidget rendert KEINE DOM-Knoten
- Context liefert die Template-Daten an Kinder
- Build ohne Lint-Fehler; keine CSS-Imports vorhanden
- Eintrag im Widget-Manifest vorhanden und in Library sichtbar

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Props-Interface `ITemplateDisplayWidgetProps` definieren (inkl. `windowDesignId`)
- [ ] **Schritt 2:** `TemplateDisplayContext` (+ Provider) anlegen und Datenform definieren
- [ ] **Schritt 3:** Datenbeschaffung implementieren (DataService/Client)
- [ ] **Schritt 4:** FunctionalWidget `TemplateDisplayWidget.tsx` implementieren (return null)
- [ ] **Schritt 5:** Widget Manifest aktualisieren (`template-display-functional`)
- [ ] **Schritt 6:** Sichtbarkeit im Library Panel prüfen
