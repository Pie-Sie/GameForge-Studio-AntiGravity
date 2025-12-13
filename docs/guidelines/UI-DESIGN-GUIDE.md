# UI Design & Spacing Guide

Diese Guideline beschreibt, wo und wie die UI-Einstellungen (Design & Abstände) für Library, Inspector und Canvas konfiguriert werden. Alle Werte sind zentral in TypeScript-Konfigurationsdateien abgelegt und können ohne Änderungen an den Komponenten angepasst werden.

## Übersicht
- Library (Assets-Seite)
  - Spacing: `src/core/ui/librarySpacingConfig.ts`
  - Design:  `src/core/ui/libraryDesignConfig.ts`
- Inspector (rechte Seitenleiste)
  - Spacing: `src/core/ui/inspectorSpacingConfig.ts`
  - Design:  `src/core/ui/inspectorDesignConfig.ts`
- Canvas (UI Editor Arbeitsfläche)
  - Spacing: `src/core/ui/canvasSpacingConfig.ts`

---

## Library

- Datei: `src/core/ui/librarySpacingConfig.ts`
  - `panelPadding`: Innenabstand des gesamten Library-Panels.
  - `searchMarginBottom`: Abstand unterhalb der Suchleiste.
  - `searchGap`: Horizontaler Abstand zwischen Suchfeld und Ansicht-Buttons.
  - `searchPadding`: Innenabstand der Suchleisten-Zeile.
  - `headerMarginTop` / `headerMarginBottom`: Abstände der Kategorie-Überschriften nach oben/unten.
  - `headerPaddingY`: Vertikales Padding in der Überschrift selbst.
  - `gridGap`: Abstand zwischen Karten im Grid-Modus.
  - `listGap`: Abstand zwischen Einträgen im Listen-Modus.
  - `contentPaddingRight`: Reservierter Platz rechts (für Scrollbar).
  - `bottomSpacing`: Abstand am unteren Ende des Scrollbereichs (zusätzliche Luft am Ende).
  - `dynamicSpacerMinPx` / `dynamicSpacerBufferPx`: Parameter des dynamischen Spacers, damit das letzte Element erreichbar ist.

- Datei: `src/core/ui/libraryDesignConfig.ts`
  - `fontFamily`, `fontFamilyHeading`: Schriftarten für Texte/Überschriften.
  - `fontSizeSearch`, `fontSizeGroupHeader`, `fontSizeCardTitle`, `fontSizeCardDescription`: Schriftgrößen der UI.
  - Input-Felder: `inputPadding`, `inputBorderRadius`, `inputBorderColor`, `inputBackgroundColor`, `inputTextColor`.
  - Buttons: `buttonPadding`, `buttonBorderRadius`, `buttonBackgroundColor`, `buttonActiveBackgroundColor`, `buttonTextColor`, `buttonBorderColor`.
  - Kategorie-Header: `categoryHeaderFontWeight`, `categoryHeaderTextTransform`, `categoryHeaderColor`, `categoryHeaderBorderColor`.
  - Karten: `cardBorderRadius`, `cardBackgroundColor`, `cardBackgroundColorHover`, `cardBackgroundColorSelected`, `cardBorderColor`, `cardShadow`.

Wirkung: Alle Werte beeinflussen Darstellung und Abstände in `LibraryPanel.tsx` ohne Codeanpassung in der Komponente.

---

## Inspector (rechte Seitenleiste)

- Datei: `src/core/ui/inspectorSpacingConfig.ts`
  - `panelPadding`: Innenabstand des gesamten Inspector-Panels (Kopfbereich + Tabs).
  - `sectionMarginBottom`: Abstand zwischen Sektionen (z.B. Position/Sprite).
  - `inputMarginBottom`: Abstand zwischen Input-Feldern.
  - `groupHeaderMarginBottom` / `groupHeaderPaddingBottom`: Abstände/Polster unter Gruppen-Überschriften.
  - `tabContentPadding`: Innenabstand im Tab-Inhalt.
  - `bottomSpacing`: Abstand am unteren Ende des Inspector-Scrollbereichs.
  - `dynamicSpacerMinPx` / `dynamicSpacerBufferPx`: Parameter des dynamischen Spacers im Inspector.

- Datei: `src/core/ui/inspectorDesignConfig.ts`
  - Fonts: `fontFamily`, `fontFamilyHeading`.
  - Größen: `fontSizeGroupHeader`, `fontSizeLabel`, `fontSizeInputValue`, `fontSizeTabLabel`.
  - Inputs: `inputHeight`, `inputPadding`, `inputBorderRadius`, `inputBorderColor`, `inputBackgroundColor`, `inputTextColor`, `inputFocusBorderColor`.
  - Labels: `labelFontWeight`, `labelColor`, `labelMarginBottom`.
  - Group Headers: `groupHeaderFontSize`, `groupHeaderFontWeight`, `groupHeaderColor`, `groupHeaderBorderColor`.
  - Buttons: `buttonHeight`, `buttonPadding`, `buttonBorderRadius`, `buttonBackgroundColor`, `buttonTextColor`, `buttonHoverBackgroundColor`.
  - Tabs: `tabBackgroundColor`, `tabActiveBackgroundColor`, `tabBorderColor`, `tabTextColor`, `tabActiveTextColor`.
  - Checkboxes: `checkboxSize`, `checkboxAccentColor`.

Wirkung: Der Inspector-Inhalt füllt die Tabs und scrollt eigenständig (overflowY:auto). Änderungen sichtbar im `RightSidebar.tsx` Tab-Inhalt.

---

## Canvas (UI Editor Arbeitsfläche)

- Datei: `src/core/ui/canvasSpacingConfig.ts`
  - `canvasPadding`: Grund-Polsterung der Canvas-Fläche.
  - `sectionMarginBottom`: Abstand zwischen einzelnen Sections.
  - `widgetMarginBottom`: Abstand zwischen Widgets.
  - `bottomSpacing`: Fester unterer Abstand der Canvas (zusätzlich zum dynamischen Spacer).
  - `dynamicSpacerMinPx` / `dynamicSpacerBufferPx`: Sehr niedrige Werte empfohlen (z.B. 2/2), um exzessives Wachstum bei vielen Sections zu vermeiden.

Wirkung: Der dynamische Spacer sorgt dafür, dass das letzte Element erreichbar bleibt, ohne unendliches Wachstum. Änderungen sichtbar in `UIEditorPanel.tsx` (Canvas-Stile + Spacer-Hook).

---

## Dynamischer Spacer – Funktionsweise (stabil)
- Hook: `src/core/ui/hooks/useDynamicSpacer.ts`
- Berechnung basiert auf **Scroll-Metriken**:
  - `needed = (lastChild.offsetTop + lastChild.offsetHeight) - (container.scrollTop + container.clientHeight)`
  - Plus `bufferPx`, mindestens `minPx`.
- Vorteil: Keine positiven Feedback-Loops mehr (z.B. beim Einfügen einer Section am Anfang).

---

## Häufige Anpassungen (Beispiele)
- Library enger machen:
  - `gridGap` → `0.45rem`, `panelPadding` → `0.75rem`, `bottomSpacing` → `0.5rem`.
- Inspector kompakter:
  - `tabContentPadding` → `0.75rem`, `bottomSpacing` → `0.5rem`, `inputHeight` → `28px`.
- Canvas minimaler Endabstand:
  - `bottomSpacing` → `0.25rem`, `dynamicSpacerMinPx`/`bufferPx` → `0`.

---

## Wo wirkt was?
- Änderungen an den *.SpacingConfig.ts steuern **Abstände & Polsterung**.
- Änderungen an den *.DesignConfig.ts steuern **Schriftarten, Größen, Farben & Input-Stile**.
- Komponenten (LibraryPanel, RightSidebar, UIEditorPanel) lesen diese Werte zur Laufzeit ein.
