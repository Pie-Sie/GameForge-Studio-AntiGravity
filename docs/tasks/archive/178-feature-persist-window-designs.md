# Task: Persistenz der Fenster-Designs

**ID:** 178.1
**Ziel:** Integration des `windowDesigns`-Zustands in den Speicher-, Lade- und Export-Zyklus des `ProjectManager`, um die erstellten Fenster-Designs persistent zu machen.

## Anforderungen

1.  **Datenstruktur erweitern:** Die `IProject`-Schnittstelle, die die Struktur der Projektdatei definiert, muss um ein Feld zur Speicherung der Fenster-Designs erweitert werden.
2.  **Speicherlogik anpassen:** Die `saveProject`-, `exportToStandaloneHTML`- und `previewProject`-Methoden im `ProjectManager` müssen die `windowDesigns`-Daten aus dem Haupt-App-Zustand entgegennehmen und in die JSON-Projektdatei schreiben.
3.  **Ladelogik anpassen:** Die `loadProject`-Methode im `ProjectManager` muss die `windowDesigns`-Daten aus der geladenen JSON-Datei lesen und über den `EventBus` an die Haupt-App-Komponente zurückgeben, um den Zustand wiederherzustellen.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Erweitere die `IProject`-Schnittstelle in `src/core/project/IProject.ts` um das Feld `windowDesigns`.
- [ ] **Schritt 2:** Passe den `ProjectManager.ts` an, um `windowDesigns` beim Speichern, Laden und Exportieren zu berücksichtigen.
- [ ] **Schritt 3:** Stelle sicher, dass `index.tsx` die `windowDesigns`-Daten korrekt an den `ProjectManager` übergibt und beim Laden eines Projekts empfängt.
