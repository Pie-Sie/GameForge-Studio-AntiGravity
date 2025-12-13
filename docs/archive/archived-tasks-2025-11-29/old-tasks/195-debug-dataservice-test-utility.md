# Task: DataService Debug & Test Utility

**ID:** 195
**Ziel:** Erstellung eines Entwickler-Werkzeugs im Admin-Panel, um den `DataService` direkt zu testen und den Zustand der `LocalStorage`-Datenbank zu inspizieren. Dies ist entscheidend, um den Persistenz-Bug zu diagnostizieren.

## Anforderungen

1.  **Neuer Admin-Panel-Tab:** Dem `AdminDashboard` soll ein neuer Tab "DataService Debug" hinzugefügt werden.
2.  **Zustandsanzeige:** Das Panel muss den rohen Inhalt von `localStorage.getItem('gameforge-db-simulation')` in einem `<pre>`-Tag in Echtzeit anzeigen. Dies hilft zu visualisieren, was tatsächlich gespeichert ist.
3.  **Test-Aktionen:** Das Panel muss Buttons für spezifische `DataService`-Aktionen enthalten, um die Grundfunktionen zu isolieren und zu testen:
    *   **"Create Test Project":** Ruft `dataService.create('projects', ...)` mit einem eindeutigen, zeitgestempelten Namen auf.
    *   **"Read All Projects":** Ruft `dataService.getAll('projects')` auf und zeigt das Ergebnis in der Konsole an.
    *   **"Delete Last Project":** Ruft alle Projekte ab, identifiziert das letzte und löscht es mit `dataService.delete('projects', ...)`.
    *   **"Force Clear LocalStorage":** Ein klar gekennzeichneter, "gefährlicher" Button, der `localStorage.removeItem('gameforge-db-simulation')` ausführt und die Seite neu lädt, um einen sauberen Start zu simulieren.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** UI für das neue Debug-Panel (`DataServiceDebugPanel.tsx`) erstellen und in das `AdminDashboard` integrieren.
- [ ] **Schritt 2:** Implementierung der Funktionalität für "Create Test Project" und die Echtzeit-Anzeige des LocalStorage.
- [ ] **Schritt 3:** Implementierung der "Read All", "Delete Last" und "Force Clear" Funktionalitäten.