# Task: 205 - Define Detailed Database Schema

## Ziel
Ein detailliertes Markdown-Dokument (`DATABASE_SCHEMA.md`) soll erstellt werden, das die Struktur für jede einzelne Collection in der Appwrite-Datenbank `gameforge-db` formal definiert. Dieses Dokument ist die Blaupause für die spätere programmatische Erstellung der Datenbank.

## Anforderungen
1.  **Neues Dokument erstellen:** Lege eine neue Datei `DATABASE_SCHEMA.md` im Root-Verzeichnis an.
2.  **Collections definieren:** Definiere für jede der folgenden Collections die Felder, Datentypen, Relationen und eventuelle Appwrite-spezifische Konfigurationen (z.B. Indizes, Berechtigungen).

### Zu definierende Collections:

*   **`users`**: 
    -   Felder: `userId`, `email`, `name`, `roles` (Array von `roleId`s).
    -   Beziehung: `n:m` zu `roles`.

*   **`roles`**:
    -   Felder: `roleId`, `name`, `permissions` (Array von Strings).

*   **`assets`**:
    -   Felder: `assetId`, `name`, `description`, `tags`, `ownerId` (Beziehung zu `users`).
    -   Beschreibung: Repräsentiert ein Basis-Modul wie "Pet System" oder "Dungeon Crawler".

*   **`nodes`**:
    -   Felder: `nodeId`, `name`, `description`, `category`, `inputPorts`, `outputPorts`, `implementationFile`.
    -   Beschreibung: Atomare Logik-Bausteine. Können nur von `Superadmin` oder `Super Moderator` erstellt/importiert werden.

*   **`functions`**:
    -   Felder: `functionId`, `name`, `description`, `assetId` (Beziehung zu `assets`), `nodes` (Array von `nodeId`s), `connections` (Graph-Verbindungen).
    -   Beschreibung: Eine aus Nodes zusammengesetzte Funktion, die zu einem Asset gehört.

*   **`widgets`**:
    -   Felder: `widgetId`, `name`, `description`, `category` ('Layout' oder 'Function'), `functionId` (optional, Beziehung zu `functions`), `defaultProperties`, `defaultStyles`.
    -   Beschreibung: Die visuellen Repräsentationen von Funktionen oder reinen Layout-Elementen.

*   **`projects`**:
    -   Felder: `projectId`, `name`, `assetId` (Beziehung zu `assets`), `ownerId` (Beziehung zu `users`, dem `Template Admin`), `createdAt`, `updatedAt`.
    -   Beschreibung: Eine vom `Template Admin` gespeicherte Konfiguration eines Assets.

*   **`project_layouts`**:
    -   Felder: `layoutId`, `projectId`, `name` (z.B. 'Desktop', 'Mobile'), `layout` (JSON-Struktur der platzierten Widgets).
    -   Beschreibung: Speichert das konkrete UI-Design eines Projekts. Ein Projekt kann mehrere Layouts haben.

*   **`project_widget_configs`**:
    -   Felder: `configId`, `projectId`, `widgetInstanceId` (im Layout), `properties`, `styles`.
    -   Beschreibung: Speichert die vom `Template Admin` überschriebenen Einstellungen für eine spezifische Widget-Instanz in einem Projekt.

## Checkliste
- [ ] Neue Datei `DATABASE_SCHEMA.md` erstellen.
- [ ] Schema für die Collection `users` definieren.
- [ ] Schema für die Collection `roles` definieren.
- [ ] Schema für die Collection `assets` definieren.
- [ ] Schema für die Collection `nodes` definieren.
- [ ] Schema für die Collection `functions` definieren.
- [ ] Schema für die Collection `widgets` definieren.
- [ ] Schema für die Collection `projects` definieren.
- [ ] Schema für die Collection `project_layouts` definieren.
- [ ] Schema für die Collection `project_widget_configs` definieren.
- [ ] Das finale `DATABASE_SCHEMA.md` speichern.
