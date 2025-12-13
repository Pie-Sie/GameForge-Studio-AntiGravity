# Task: Backend-Simulation: Zentralen `DataService` implementieren

**ID:** 182
**Ziel:** Schaffung einer zentralen, austauschbaren Datenabstraktionsebene (Repository-Pattern) durch die Implementierung eines `DataService`. Dieser Service kapselt alle API-Aufrufe an den `json-server` und stellt der Anwendung typsichere Methoden zur Verfügung.

## Anforderungen

1.  **Singleton-Service:** Erstelle eine neue TypeScript-Klasse `DataService` (z.B. in `src/core/services/dataService.ts`), die als Singleton implementiert ist.
2.  **API-Kommunikation kapseln:** Der Service muss alle `fetch`-Aufrufe an die Mock-API (`http://localhost:3001`) bündeln. Keine andere Komponente in der Anwendung darf direkt `fetch` aufrufen.
3.  **Generische CRUD-Methoden:** Implementiere generische Basis-Methoden (`get`, `create`, `update`, `delete`), die von spezifischeren Methoden wiederverwendet werden können.
4.  **Spezifische Methoden:** Implementiere spezifische, typsichere Methoden für jede Entität, z.B.:
    *   `getAllProjects(): Promise<Project[]>`
    *   `getProject(id: number): Promise<Project>`
    *   `updateProject(id: number, data: Partial<Project>): Promise<Project>`
    *   `getLayoutsForProject(projectId: number): Promise<Layout[]>` (zur Demonstration von Query-Parametern)

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Erstelle die Datei `src/core/services/dataService.ts` mit einer `DataService`-Klasse (Singleton).
- [ ] **Schritt 2:** Implementiere eine private `request`-Basismethode, die `fetch` kapselt und die Konfiguration von Methode, Headern und Body übernimmt.
- [ ] **Schritt 3:** Implementiere die öffentlichen CRUD-Methoden für die `projects`-Entität als erste Referenzimplementierung.