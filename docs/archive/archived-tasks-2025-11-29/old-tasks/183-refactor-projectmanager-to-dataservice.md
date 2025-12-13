# Task: Refaktorierung: `ProjectManager` auf `DataService` umstellen

**ID:** 183
**Ziel:** Umbau des `ProjectManager.ts` und der zugehörigen Logik in `index.tsx`, um für alle Lade-, Speicher- und Exportvorgänge den neuen `DataService` zu verwenden, anstatt der bisherigen Logik für den Datei-Download/-Upload.

## Anforderungen

1.  **Lade-Logik ersetzen:** Die `loadProject`-Methode soll keinen Datei-Picker mehr öffnen. Stattdessen soll sie `dataService.getAllProjects()` aufrufen, um eine Liste der verfügbaren Projekte anzuzeigen (z.B. in einem Modal). Nach Auswahl eines Projekts soll `dataService.getProject(id, { _embed: ['layouts', 'windowDesigns'] })` verwendet werden, um das vollständige Projekt zu laden.
2.  **Speicher-Logik ersetzen:** Die `saveProject`-Methode soll keine JSON-Datei mehr zum Download generieren. Stattdessen soll sie den aktuellen Projektzustand sammeln und `dataService.updateProject(projectId, projectData)` aufrufen. Wenn es ein neues Projekt ist, soll `dataService.createProject(projectData)` verwendet werden.
3.  **Zustandsverwaltung:** `index.tsx` muss den Zustand der aktuellen `projectId` verwalten, um zu wissen, welches Projekt gespeichert werden soll.
4.  **Entfernung von altem Code:** Die Logik für `FileReader` und das Erstellen von Download-Links soll entfernt werden.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Modifiziere die `handleLoadProject`-Funktion, um den neuen `DataService`-Workflow zu implementieren.
- [ ] **Schritt 2:** Modifiziere die `handleSaveProject`-Funktion, um den neuen `DataService`-Workflow zu implementieren.
- [ ] **Schritt 3:** Verwalte die `currentProjectId` im `App`-State in `index.tsx`.