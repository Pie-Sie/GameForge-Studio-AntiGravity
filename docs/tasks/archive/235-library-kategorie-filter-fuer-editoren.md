# Task: Library Kategorie-Filter für Editoren

**ID:** 235
**Ziel:** Implementierung eines Drei-Punkte-Menüs bei Library-Kategorien mit Editor-spezifischen Filter-Checkboxen.

## Verbindliche Guidelines
- Keine Datenbeschaffung im reinen UI-Element außer über abstrahierte DataService-Aufrufe
- Saubere Trennung: Filterzustand (State/Store) vs. Darstellung
- Erweiterbarkeit für zukünftige Editor-Typen

## Anforderungen

1.  **Drei-Punkte-Menü:**
    *   Menü-Icon (⋮) rechts neben jeder Kategorie im LibraryPanel
    *   Dropdown öffnet sich bei Click
    *   Zeigt Liste aller verfügbaren Editoren
    *   Nur für SuperAdmins sichtbar

2.  **Editor-Filter Checkboxen:**
    *   Checkbox für jeden Editor-Typ:
        - Scene Editor
        - UI Editor
        - Logic Graph
        - Layers
        - Windows Editor
    *   Zeigt aktuellen Zustand (Kategorie sichtbar/versteckt pro Editor)
    *   Toggle-Funktionalität (An/Aus)

3.  **Editor-Typen Definition:**
    *   Enum oder Type für Editor-Typen:
        - 'scene'
        - 'ui-editor'
        - 'logic-graph'
        - 'layers'
        - 'windows'
    *   Verwendung in Filter-Logik

4.  **Persistenz (Collection: editor_library_config):**
        *   Schema (vereinfacht):
            ```typescript
            interface IEditorLibraryConfig {
                categoryName: string;
                visibleInEditors: EditorType[]; // aktive Sichtbarkeit
            }
            ```
        *   Keine redundante hidden-Liste (abgeleitet durch Differenz)
        *   Speichern nur onBlur oder explizitem "Apply" (debounce vermeidet Flut)

5.  **Library Panel Filter-Logik:**
    *   Beim Wechsel des aktiven Editor-Tabs
    *   LibraryPanel liest editor_library_config
    *   Zeigt nur Kategorien die für den aktiven Editor aktiviert sind
    *   Smooth Transition beim Filter-Wechsel

6.  **Admin Panel Integration (Optional später):**
    *   Matrix-Ansicht (Kategorien × Editoren)
    *   Bulk-Edit (Mehrfachauswahl + Apply)
    *   Audit Log (wer ändert Sichtbarkeit?) optional

## Akzeptanzkriterien
- Drei-Punkte-Menü nur für SuperAdmin sichtbar
- Persistierte Sichtbarkeit wird korrekt angewendet beim Editor-Wechsel
- Kein doppelter Netzwerk-Call beim schnellen Toggle

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Editor Types - EditorType Enum in types.ts definieren
- [ ] **Schritt 2:** Config Schema - IEditorLibraryConfig Interface erstellen
- [ ] **Schritt 3:** Drei-Punkte-Menü UI - Menu-Icon und Dropdown zu LibraryPanel hinzufügen
- [ ] **Schritt 4:** Checkbox Liste - Editor-Checkboxen im Dropdown rendern
- [ ] **Schritt 5:** Toggle Logic - Checkbox onChange Handler implementieren
- [ ] **Schritt 6:** API Integration - Save/Load `editor_library_config` via DataService (optimistisch + Rollback bei Fehler)
- [ ] **Schritt 7:** Filter Logic - LibraryPanel filtert Kategorien basierend auf aktivem Editor
- [ ] **Schritt 8:** Admin Panel - Optional: Matrix-Übersicht für Bulk-Edit erstellen
