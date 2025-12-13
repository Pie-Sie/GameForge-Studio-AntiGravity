# Task 230: Validierungsschritte für "Set as Default Launcher"

Dieses Dokument enthält alle Schritte zur manuellen Validierung der Implementierung von Task 230.

## Voraussetzungen

- Appwrite-Datenbank läuft (lokal oder Cloud)
- Node.js und npm installiert
- `.env`-Datei mit korrekten Appwrite-Zugangsdaten konfiguriert

---

## 1. Backend-API Validierung

### 1.1 API-Server starten

```powershell
npm run api
```

**Erwartetes Ergebnis:**
```
✓ Server running on http://localhost:3002
✓ Project routes registered: ...
```

### 1.2 Health-Check testen

```powershell
curl http://localhost:3002/health
```

**Erwartetes Ergebnis:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-XX...",
  "database": "gameforge-db",
  "environment": "development"
}
```

### 1.3 Projects-Liste abrufen

```powershell
curl http://localhost:3002/api/projects
```

**Erwartetes Ergebnis:**
- Liste aller Projekte mit Feldern: `$id`, `name`, `ownerId`, `assetId`, `isLive`, `isDefaultLauncher`
- Mindestens ein Projekt sollte `"isDefaultLauncher": true` haben (falls bereits gesetzt)

### 1.4 Default Launcher abfragen

```powershell
curl http://localhost:3002/api/projects/default
```

**Erwartete Ergebnisse:**
- **Falls Default gesetzt:** JSON mit Projektdaten und `"isDefaultLauncher": true`
- **Falls nicht gesetzt:** `{}` (leeres Objekt)
- **Niemals:** HTTP 500 Fehler

---

## 2. Appwrite-Schema Validierung

### 2.1 Schema-Setup ausführen

```powershell
npm run setup:projects-default:wait
```

**Erwartete Ausgabe:**
```
✓ Connected to Appwrite
✓ Attribute "isDefaultLauncher" created
⏳ Waiting for attribute to become available...
✓ Attribute is available
✓ Index "by_default" created
✓ Schema setup complete
```

**Exit Code:** `0`

### 2.2 Appwrite Console überprüfen

1. Öffne Appwrite Console (https://cloud.appwrite.io oder lokale URL)
2. Navigiere zu: **gameforge-db** → **Collections** → **projects**
3. Gehe zu **Attributes**

**Erwartetes Ergebnis:**
- Attribut `isDefaultLauncher` existiert
  - **Type:** Boolean
  - **Required:** No
  - **Default:** false

4. Gehe zu **Indexes**

**Erwartetes Ergebnis:**
- Index `by_default` existiert
  - **Type:** key
  - **Attributes:** isDefaultLauncher (ASC)
  - **Status:** available

---

## 3. Frontend UI Validierung (Template Manager)

### 3.1 Entwicklungsserver starten

```powershell
npm run dev
```

**Erwartetes Ergebnis:**
```
VITE v6.x.x ready in XXX ms
➜ Local: http://localhost:5173/
```

### 3.2 Admin-Zugang

1. Öffne Browser: `http://localhost:5173`
2. Login mit Admin/SuperAdmin-Account
3. Navigiere zu: **Datei** → **Template Manager**

### 3.3 Visuelle Elemente prüfen

**Erwartete UI-Komponenten:**

| Element | Beschreibung |
|---------|--------------|
| **⭐ Spalte** | Neue Spalte im Template-Table ganz links |
| **⭐ Badge** | Nur sichtbar bei Projekt mit `isDefaultLauncher: true` |
| **Button "⭐ Default"** | Bei Default-Template (golden/hervorgehoben) |
| **Button "☆ Set as Default"** | Bei Live-Templates (ausgegraut bei nicht-live) |

### 3.4 Funktionstest: Default setzen

**Schritt-für-Schritt:**

1. Identifiziere ein **Live-Template** (ohne ⭐ Badge)
2. Klicke auf Button **"☆ Set as Default"**
3. **Erwartete Modal:**
   ```
   ⚠️ Set as Default Launcher?
   
   This will make "[Template-Name]" the new default launcher.
   The previous default will be unset.
   
   [Cancel] [✓ Set Default]
   ```
4. Klicke **"✓ Set Default"**
5. **Erwartete Änderungen:**
   - ⭐ Badge erscheint in erster Spalte des Templates
   - Button ändert sich zu **"⭐ Default"** (golden)
   - Vorheriges Default verliert Badge und Button wird wieder **"☆ Set as Default"**

### 3.5 Fehlerfall: Template nicht live

1. Identifiziere ein **nicht-live Template**
2. **Erwartetes Verhalten:**
   - Button **"☆ Set as Default"** ist **ausgegraut/disabled**
   - Tooltip: "Template must be live to be set as default"
3. Versuche trotzdem zu klicken → **Keine Aktion**

### 3.6 Funktionstest: Default entfernen

1. Klicke auf **"⭐ Default"** Button beim aktuellen Default
2. **Erwartete Modal:**
   ```
   ⚠️ Unset Default Launcher?
   
   This will remove "[Template-Name]" as the default launcher.
   New users will not be automatically assigned a template.
   
   [Cancel] [Unset Default]
   ```
3. Klicke **"Unset Default"**
4. **Erwartete Änderungen:**
   - ⭐ Badge verschwindet
   - Button ändert sich zurück zu **"☆ Set as Default"**

---

## 4. User Registration Hook Validierung

### 4.1 API-Server-Logs überwachen

Öffne Terminal mit laufendem API-Server (`npm run api`)

### 4.2 Neuen User erstellen

1. Im Browser: Navigiere zu **Admin Dashboard** → **Users** (oder User-Management)
2. Klicke **"Create User"** / **"Benutzer erstellen"**
3. Fülle Formular aus:
   - **Username:** `test-user-default-check`
   - **Email:** `test@example.com`
   - **Password:** `Test1234!`
4. Klicke **"Create"**

### 4.3 Logs überprüfen

**Erwartete Log-Ausgabe im API-Terminal:**

```
[UserService] Creating new user: test-user-default-check
[UserService] Fetching default launcher for new user...
✓ User user_67abc123... assigned default launcher: project_id_xyz
```

**Falls kein Default gesetzt:**
```
[UserService] No default launcher found, skipping auto-assignment
```

### 4.4 User-Settings überprüfen

**Option A: Über Appwrite Console**
1. Öffne Appwrite Console
2. Navigiere zu: **gameforge-db** → **Collections** → **user_settings**
3. Finde Eintrag mit `userId = user_67abc123...`
4. **Erwartetes Feld:** `defaultTemplates: ["project_id_xyz"]`

**Option B: Über API-Endpoint**
```powershell
curl http://localhost:3002/api/user-settings/user_67abc123...
```

**Erwartete Response:**
```json
{
  "userId": "user_67abc123...",
  "defaultTemplates": ["project_id_xyz"],
  ...
}
```

---

## 5. Smoke Test Validierung

### 5.1 Test ausführen

1. Im Browser: Öffne **Admin Dashboard**
2. Navigiere zu Tab: **System Tests**
3. Finde Test: **"230 Template Manager Default Launcher Api Smoke Test"**
4. Klicke Button: **"Run Test"** / **"Test ausführen"**

### 5.2 Erwartete Test-Ergebnisse

**Alle 5 Subtests müssen ✅ SUCCESS zeigen:**

| # | Subtest | Beschreibung |
|---|---------|--------------|
| 1 | Health Check | Backend erreichbar |
| 2 | Projects List | Liste lädt ohne Fehler |
| 3 | Default Endpoint | Kein 500-Fehler, gibt `{}` oder Default zurück |
| 4 | Structure Validation | Alle Projekte haben korrekte Felder |
| 5 | Live State | isLive-Feld existiert in allen Projekten |

**Erwartete Gesamtausgabe:**
```
✅ SUCCESS: All 5 subtests passed
```

---

## 6. API-Dokumentation Validierung

### 6.1 Dokumentation prüfen

Öffne Datei: `docs/DEFAULT_LAUNCHER_API.md`

**Erwartete Sections:**
- ✅ Endpoints (7 Stück dokumentiert)
- ✅ Request/Response Examples
- ✅ Error Handling
- ✅ User Registration Hook
- ✅ Configuration (ENFORCE_SUPERADMIN)
- ✅ Frontend Integration
- ✅ Testing Guide
- ✅ Best Practices

### 6.2 Code-Beispiele testen

Kopiere Code-Beispiele aus Dokumentation und teste sie:

**Beispiel: Default setzen**
```typescript
await projectApiClient.setDefaultLauncher('project_id');
```

---

## 7. Edge Cases & Error Handling

### 7.1 Doppeltes Default verhindern

1. Setze Template A als Default
2. Setze Template B als Default **ohne A zu entfernen**
3. **Erwartetes Verhalten:**
   - B wird neues Default
   - A verliert automatisch Default-Status
   - Nur ein ⭐ Badge sichtbar (bei B)

### 7.2 Nicht-Live Template als Default

1. Versuche, nicht-live Template als Default zu setzen
2. **Erwartetes Verhalten:**
   - Button ist disabled
   - Kein Modal öffnet sich
   - Keine API-Anfrage wird gesendet

### 7.3 Schema-Fehler (Attribute fehlt)

1. Deinstalliere Attribut in Appwrite Console (nur für Test)
2. Rufe auf: `GET /api/projects/default`
3. **Erwartetes Verhalten:**
   - **Kein 500-Fehler!**
   - Fallback auf Scan-Query
   - Response: `{}` oder Default (falls gefunden)
   - Log: "Index not available, falling back to scan"

---

## 8. Regressionstests

### 8.1 Template Manager Grundfunktionen

Nach Implementierung von Task 230 müssen folgende Features weiterhin funktionieren:

- ✅ **Template-Liste laden** (alle Projekte anzeigen)
- ✅ **Template Live schalten** (Toggle-Button)
- ✅ **Template-Name bearbeiten** (Edit Modal)
- ✅ **Template löschen** (Delete mit Bestätigung)
- ✅ **Sortierung nach Spalten** (Name, Owner, Live)
- ✅ **Filter-Funktionen** (falls vorhanden)

### 8.2 Projekt-Workflow

- ✅ **Projekt speichern** (Save Button in Toolbar)
- ✅ **Projekt laden** (Load Modal → Projektname anzeigen)
- ✅ **Neues Projekt erstellen** (File → New)
- ✅ **Projekt exportieren** (Export HTML)

---

## 9. Performance-Check

### 9.1 Ladezeiten messen

- **Template Manager öffnen:** < 1 Sekunde
- **Default setzen (API-Call):** < 500ms
- **Smoke Test komplett:** < 3 Sekunden

### 9.2 Netzwerk-Requests prüfen

Öffne Browser DevTools → Network Tab

**Beim Öffnen des Template Managers:**
- ✅ Nur 1x `GET /api/projects` (keine redundanten Requests)
- ✅ Keine 500-Fehler
- ✅ Response Time < 500ms

---

## 10. Checkliste für Abnahme

Haken setzen nach erfolgreicher Validierung:

- [ ] Backend API läuft ohne Fehler
- [ ] Schema-Setup erfolgreich ausgeführt
- [ ] Appwrite Attribute + Index existieren
- [ ] Template Manager zeigt ⭐ Spalte
- [ ] Default setzen funktioniert (mit Modal)
- [ ] Default entfernen funktioniert (mit Modal)
- [ ] Badge wird korrekt angezeigt/entfernt
- [ ] Button-States korrekt (disabled bei nicht-live)
- [ ] User Registration Hook funktioniert
- [ ] Logs zeigen Default-Assignment
- [ ] Smoke Test: 5/5 Subtests ✅
- [ ] API-Dokumentation vollständig
- [ ] Keine 500-Fehler bei fehlender Attribut/Index
- [ ] Edge Cases getestet (Doppel-Default, nicht-live)
- [ ] Regressionstests bestanden
- [ ] Performance akzeptabel (< 1s Ladezeit)

---

## 11. Bekannte Probleme & Lösungen

### Problem: Index "by_default" nicht verfügbar

**Symptom:** Schema-Setup meldet "Attribute not available"

**Lösung:**
```powershell
npm run setup:projects-default:wait
```
→ Wartet bis zu 60 Sekunden auf Attribut-Verfügbarkeit

### Problem: 500-Fehler bei /api/projects/default

**Symptom:** Smoke Test schlägt fehl

**Ursache:** Attribut existiert nicht in Appwrite

**Lösung:**
1. Schema-Setup ausführen (siehe oben)
2. Backend neu starten: `npm run api`
3. Smoke Test erneut ausführen

### Problem: Toolbar zeigt falschen Projektnamen nach Load

**Symptom:** `id="toolbar-project-name-display"` zeigt alten Namen

**Ursache:** Behoben in `ProjectManager.ts` (lädt Name jetzt aus PROJECTS-Collection)

**Validierung:**
1. Projekt laden
2. Toolbar-Name muss aktualisiert werden
3. Browser DevTools → Elements → Suche nach `toolbar-project-name-display`
4. Prüfe innerText vs. erwarteter Name

---

## 12. Support & Weiterführende Dokumentation

- **API-Dokumentation:** `docs/DEFAULT_LAUNCHER_API.md`
- **Backend-Code:** `src/server/projectService.ts`, `src/server/api.ts`
- **Frontend-Code:** `src/core/ui/admin/TemplateManager.tsx`
- **Schema-Setup:** `scripts/update-projects-default-launcher-with-wait.ts`
- **Tests:** `src/core/dev/tests.ts` (testDefaultLauncherAPI)

---

**Validierungsdatum:** _________________

**Durchgeführt von:** _________________

**Status:** ☐ Bestanden  ☐ Fehlgeschlagen  ☐ Mit Anmerkungen

**Anmerkungen:**
_______________________________________________________________________
_______________________________________________________________________
_______________________________________________________________________
