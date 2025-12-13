# Task 207: Planung der neuen, relationalen Seeding-Skripte

**Ziel:** Ein neues, zentrales Seeding-Skript (`seed-database.ts`) soll geplant werden, das die alten, flachen Daten aus `src/core/data/db-seed.json` liest und in die neue, relationale Datenbankstruktur überführt.

**Analyse & Mapping:**

1.  **Benutzer & Rollen (`users`, `roles`):**
    -   **Quelle:** `db-seed.json` -> `users`, `roles`
    -   **Ziel:** Appwrite Authentication & Teams API.
    -   **Plan:** Diese werden nicht direkt in die DB geschrieben. Das Skript muss die Appwrite `Account` und `Teams` APIs nutzen, um Benutzer und Rollen zu erstellen. Passwörter müssen als Klartext im Skript stehen und beim Erstellen übergeben werden.

2.  **Projekte & Layouts (`projects`):
    -   **Quelle:** `db-seed.json` -> `projects`
    -   **Ziel:** `projects` und `project_layouts` Collections.
    -   **Plan:**
        -   Iteriere durch `projects`.
        -   Erstelle ein Dokument in der `projects`-Collection. Die `id` wird zur Dokumenten-ID. `metadata.projectName` wird zu `name`. `ownerId` und `assetId` müssen vorerst mit Platzhaltern belegt werden (z.B. ID des ersten Admin-Users).
        -   Iteriere für jedes Projekt durch dessen `layouts` und erstelle pro Layout ein Dokument in der `project_layouts`-Collection. Der `ecsState` und `uiState` werden als JSON-String im `layout`-Attribut gespeichert.

3.  **Widgets (`widgets`):
    -   **Quelle:** `db-seed.json` -> `widgets`
    -   **Ziel:** `widgets` Collection.
    -   **Plan:**
        -   Iteriere durch `widgets`.
        -   Erstelle ein Dokument in der `widgets`-Collection. Die `id` wird zur Dokumenten-ID.
        -   `properties` und `styles` aus der alten Struktur werden in die `defaultProperties` und `defaultStyles` Attribute als JSON-String serialisiert.

4.  **Nodes (`nodes`):
    -   **Quelle:** `db-seed.json` -> `nodes`
    -   **Ziel:** `nodes` Collection.
    -   **Plan:**
        -   Iteriere durch `nodes`.
        -   Erstelle ein Dokument in der `nodes`-Collection. Der `type` (z.B. "OnCollisionEventNode") wird zur Dokumenten-ID.
        -   Das `ports`-Objekt wird in `inputPorts` und `outputPorts` als JSON-String serialisiert.

5.  **Nicht gemappte Daten:**
    -   `entityTemplates`, `components`, `tasks`, etc. haben keine direkten Entsprechungen im neuen Schema. Diese werden vorerst **ignoriert**. Der Fokus liegt auf den Kern-Entitäten.

**Implementierungsplan für `seed-database.ts`:**

1.  **Hauptfunktion:** Eine `async` main-Funktion, die alle anderen Seeding-Funktionen der Reihe nach aufruft.
2.  **Idempotenz:** Jede Seeding-Funktion (z.B. `seedWidgets`) muss zuerst prüfen, ob die Daten bereits existieren, bevor sie erstellt werden. Dies geschieht durch einen `listDocuments`-Aufruf mit einer Query auf die ID.
3.  **Struktur:**
    -   `seedUsersAndRoles()`
    -   `seedProjectsAndLayouts()`
    -   `seedWidgets()`
    -   `seedNodes()`
4.  **Fehlerbehandlung:** Jeder API-Aufruf sollte in einem `try...catch`-Block gekapselt sein, um Fehler (z.B. bei Netzwerkproblemen) abzufangen und zu protokollieren, ohne das gesamte Skript abzubrechen.