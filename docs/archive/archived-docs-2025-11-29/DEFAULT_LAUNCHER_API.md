# Default Launcher API - Dokumentation

## Übersicht
Die Default Launcher API ermöglicht die Verwaltung des Standard-Templates, das neuen Usern automatisch zugewiesen wird.

## Endpunkte

### 1. GET /api/projects
Listet alle verfügbaren Templates/Projects auf.

**Query Parameter:**
- `limit` (optional, default: 100) - Anzahl der zurückzugebenden Dokumente
- `offset` (optional, default: 0) - Offset für Pagination

**Response:**
```json
{
  "documents": [
    {
      "$id": "project_123",
      "name": "My Template",
      "ownerId": "user_456",
      "assetId": "asset_789",
      "isLive": true,
      "isDefaultLauncher": false,
      "$createdAt": "2025-11-08T12:00:00.000Z"
    }
  ],
  "total": 4
}
```

### 2. GET /api/projects/default
Ruft den aktuellen Default Launcher ab.

**Response (wenn Default gesetzt):**
```json
{
  "$id": "project_123",
  "name": "Default Template",
  "ownerId": "user_456",
  "assetId": "asset_789",
  "isLive": true,
  "isDefaultLauncher": true
}
```

**Response (wenn kein Default):**
```json
{}
```

**Status Codes:**
- `200 OK` - Erfolgreich (auch wenn kein Default vorhanden)
- `500 Internal Server Error` - Sollte durch Graceful Fallback vermieden werden

### 3. POST /api/projects/:id/default
Setzt ein Template als Default Launcher.

**Berechtigungen:** SuperAdmin (optional via Header `x-admin-roles: superadmin`)

**URL Parameter:**
- `id` - Project/Template ID

**Logik:**
- Entfernt `isDefaultLauncher` Flag von bisherigem Default (atomisch)
- Setzt Flag beim angegebenen Template
- Nur ein Template kann gleichzeitig Default sein

**Response:**
```json
{
  "success": true,
  "previousDefaultId": "project_old" | null,
  "newDefaultId": "project_123"
}
```

**Status Codes:**
- `200 OK` - Erfolgreich
- `403 Forbidden` - SuperAdmin-Berechtigung fehlt (wenn ENFORCE_SUPERADMIN=true)
- `500 Internal Server Error` - Datenbankfehler

### 4. DELETE /api/projects/:id/default
Entfernt Default-Status von einem Template.

**Berechtigungen:** SuperAdmin (optional via Header `x-admin-roles: superadmin`)

**URL Parameter:**
- `id` - Project/Template ID

**Response:**
```json
{
  "success": true,
  "unsetId": "project_123",
  "unchanged": false
}
```

**Status Codes:**
- `200 OK` - Erfolgreich
- `403 Forbidden` - SuperAdmin-Berechtigung fehlt
- `500 Internal Server Error` - Datenbankfehler

### 5. POST /api/projects/:id/live
Togglet den Live-Status eines Templates.

**Body:**
```json
{
  "isLive": true | false
}
```

**Logik:**
- Asset-basierte Exklusivität: Nur ein Template pro (ownerId, assetId) kann Live sein
- Bei `isLive: true` werden konfligierende Templates automatisch auf `false` gesetzt

**Response:**
```json
{
  "$id": "project_123",
  "name": "My Template",
  "isLive": true,
  ...
}
```

### 6. PATCH /api/projects/:id
Aktualisiert sichere Felder eines Templates (nur `name`).

**Body:**
```json
{
  "name": "New Template Name"
}
```

**Response:**
```json
{
  "$id": "project_123",
  "name": "New Template Name",
  ...
}
```

### 7. DELETE /api/projects/:id
Löscht ein Template.

**Response:**
```json
{
  "success": true,
  "deletedId": "project_123"
}
```

## User Registration Hook
Beim Erstellen eines neuen Users (`POST /api/users`) wird automatisch:
1. Der aktuelle Default Launcher abgefragt
2. Dessen ID in `user_settings.defaultTemplates` eingetragen
3. Erfolgsmeldung geloggt: `✓ User user_123 assigned default launcher: Template Name (project_456)`

## Konfiguration

### Umgebungsvariablen
- `ENFORCE_SUPERADMIN` (optional, default: false) - Erzwingt SuperAdmin-Check für Default-Endpunkte
- `API_PORT` (optional, default: 3002) - Port des API Servers

### Appwrite Schema
**Collection:** `projects`

**Neue Attribute:**
- `isDefaultLauncher` (boolean, default: false) - Kennzeichnet Default Launcher
- `assetId` (string, optional) - Asset-ID für Live-Exklusivität

**Neue Indexes:**
- `by_default` (key) - Index auf `isDefaultLauncher`
- `by_live` (key) - Index auf `isLive`
- `by_asset` (key) - Index auf `assetId`

### Schema Setup
```bash
# Empfohlene Methode (mit Polling):
npm run setup:projects-default:wait

# Alternative (ohne Polling):
npm run setup:projects-default
```

## Fehlerbehandlung

### Graceful Fallback bei fehlendem Attribut
Falls `isDefaultLauncher` Attribut in Appwrite noch nicht vorhanden:
- `getDefaultLauncher()` führt Fallback-Scan durch (limit 100)
- Endpoint gibt `{}` statt 500 zurück
- Log-Warnung: `[projectService] getDefaultLauncher query failed, falling back to scan`

### Asset-basierte Live-Konflikte
- Frontend prüft bei Live-Toggle auf Konflikte
- Modal-Bestätigung erforderlich
- Automatische Deaktivierung konfliktierender Templates

## Frontend Integration

### Template Manager UI
- ⭐-Badge in separater Spalte für Default Launcher
- Button "⭐ Default" / "☆" in Actions
- Live-Button: "🟢 Live" / "⚫ Draft"
- Modal-Bestätigung für Default-Änderung

### Client API (`projectApiClient.ts`)
```typescript
import { setDefaultLauncher, unsetDefaultLauncher, getDefaultLauncher } from '@/core/services/projectApiClient';

// Default setzen
const result = await setDefaultLauncher('project_123');

// Default entfernen
const result = await unsetDefaultLauncher('project_123');

// Aktuellen Default abrufen
const current = await getDefaultLauncher();
```

## Testing

### Smoke Test
**Test:** `230-template-manager-default-launcher-api-smoke-test`

**Ablauf:**
1. Health Check (/health)
2. Projects List (GET /api/projects)
3. Current Default (GET /api/projects/default)
4. Structure Validation (Set/Unset Endpunkte)

**Ausführung:**
```bash
# Im Admin Dashboard → System Tests Tab
# Test: "230 Template Manager Default Launcher Api Smoke Test"
# → Run Test
```

**Erwartetes Ergebnis:**
- ✅ Health Check OK
- ✅ Projects List OK (z.B. "4 projects")
- ✅ Default Endpoint OK ("No default set" oder Project Object)
- ✅ Structure Validation OK

## Best Practices

1. **Nur Live Templates als Default:** Frontend zeigt Default-Button nur für `isLive: true` Templates
2. **Atomare Default-Änderung:** Backend setzt/unsetzt in einer Transaktion
3. **Asset-basierte Live-Regeln:** Ein Live Template pro (ownerId, assetId)
4. **Fehlertoleranz:** User-Erstellung schlägt nicht fehl, wenn Default-Zuweisung scheitert
5. **Logging:** Alle Default-Änderungen werden geloggt

## Changelog
- **2025-11-08:** Initial Release (Task 230 abgeschlossen)
  - 7 REST Endpunkte implementiert
  - User Registration Hook
  - Visual Badge UI
  - Smoke Test
  - Graceful Fallback bei fehlendem Schema
