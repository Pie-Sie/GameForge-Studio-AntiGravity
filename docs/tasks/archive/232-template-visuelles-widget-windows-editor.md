# Task: Template Visuelles Widget mit Windows Editor Integration

**ID:** 232
**Ziel:** Umsetzung der Präsentations-/Darstellungsebene (StandardWidget) für das Template Display gemäß Guideline GFS-GUI-001. Nutzt Daten aus dem FunctionalWidget (Task 231) via Context und bietet eine volle konfigurierbare Struktur für den Windows Editor.

## Verbindliche Guidelines
- Referenz: `docs/development-guidline-widgets.json`
- StandardWidget Regeln:
  - Darf KEINE Datenbeschaffung enthalten
  - Konsumiert Context oder Props
  - Verwendet CSS Modules (`TemplateDisplayVisual.module.css`)
  - Struktur klar segmentiert: Root > Image > Title > Description > Actions

## Anforderungen
1. **Struktur & Komponenten**
   - Datei: `TemplateDisplayVisualWidget.tsx`
   - Root-Knoten mit `data-widget-type="template-display-visual"`
   - Sub-Komponenten (intern oder extrahiert):
     - `TemplateImage` (zeigt Launcher-Bild oder Fallback)
     - `TemplateTitle`
     - `TemplateDescription`
     - `TemplateActions` (z.B. Load/Details Button)
   - Alle Elemente mit CSS Module Klassen (keine globalen Klassen)

2. **Schema / Launcher Bild**
   - Erweiterung Project Schema: `launcherImage?: string`
   - Fallback-Konstante: `DEFAULT_LAUNCHER_IMAGE` (z.B. placeholder PNG)
   - Kein Upload hier implementieren (nur Anzeige) – Upload erfolgt separat (nicht Teil dieser Task falls bereits vorhanden)

3. **Styling (CSS Modules)**
   - Datei: `TemplateDisplayVisualWidget.module.css`
   - CSS Custom Properties (über :root oder Host) für Inspector:
     - `--td-bg`, `--td-border`, `--td-radius`, `--td-title-color`, `--td-desc-color`, `--td-padding`
   - Responsive Ansatz: Max-Width variable, Auto-Height

4. **Inspector Hook Punkte (nur Platzhalter)**
   - Props/Context-Werte mit klaren `data-prop="..."` Attributen markieren für spätere Inspector-Mapping
   - Keine direkte Inspector Logik; nur vorbereitende Attribute

5. **Manifest Integration**
   - Eintrag: Typ `template-display-visual`
   - Kategorie identisch wie funktional (`Template Widgets`)
   - Abhängigkeit deklarieren (optional Feld `requires`: `["template-display-functional"]`)

## Akzeptanzkriterien
- Nutzt ausschließlich Daten aus Context (kein fetch)
- Keine inline Styles außer wirklich dynamisch (z.B. style={{ backgroundImage }}) falls nötig
- CSS Module vorhanden und importiert
- Manifest-Eintrag ergänzt und in Library sichtbar

## Checkliste atomare Schritte
- [ ] **Schritt 1:** Project Schema erweitern (`launcherImage?`) in `types.ts`
- [ ] **Schritt 2:** Fallback-Konstante und optional Utility für Bildwahl
- [ ] **Schritt 3:** CSS Module Datei erstellen mit Basis-Design + Variablen
- [ ] **Schritt 4:** Visual Widget Component implementieren (Struktur + Klassen + Context Konsum)
- [ ] **Schritt 5:** Manifest Eintrag hinzufügen (`template-display-visual`)
- [ ] **Schritt 6:** Library Anzeige prüfen
- [ ] **Schritt 7:** Browser-Test: Darstellung mit/ohne Launcher-Bild
