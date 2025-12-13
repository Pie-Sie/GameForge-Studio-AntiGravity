# BUG-REPORT: Template / Logic Graph / Database Editor Issues

**Datum:** 2025-12-13
**Version:** 2.12.x

---

## BUG-001: Template wird nicht gespeichert

### Symptom
- Nach dem Database Wizard erscheint das Modal zum Speichern des Template-Namens
- Nach Eingabe des Namens und Klick auf "Speichern" kommt ein 404 Fehler
- Template erscheint nicht im Template Manager

### Ursache
- Die Collection `projects` existiert nicht in der Appwrite-Datenbank
- `ensureSchema()` schlägt fehl, weil Collections mit leeren Permissions erstellt werden
- Appwrite erfordert explizite Permissions für Dokumentzugriff

### Fix implementiert
1. `createCollection()` in `DatabaseSchemaService.ts` wurde aktualisiert:
   - Permissions: `['create("any")', 'read("any")', 'update("any")', 'delete("any")']`
   - `documentSecurity: false` für Collection-Level-Security
2. `ensureSchema()` in `AssetInstantiationService.ts` wurde verbessert:
   - Listet Collections nur einmal auf (Effizienz)
   - Bessere Fehlerbehandlung und Logging

### Status: PARTIALLY FIXED - Benötigt Test

---

## BUG-002: "Loaded" Badge bei Asset nach Debug-Reset

### Symptom
- Nach Debug Login wird Asset als "Loaded" angezeigt
- Obwohl Reset durchgeführt wurde

### Ursache
- Reset wurde VOR dem Login durchgeführt (falscher Storage-Key-Kontext)
- `restorationAttempted = false` führte zu erneutem Laden aus localStorage

### Fix implementiert
1. `LoginPage.tsx`: Reset passiert jetzt NACH dem Login
2. `AssetManagerService.ts`: `reset()` setzt `restorationAttempted = true`
3. Event-Handler für `asset:reset` im `AssetLoaderDialog.tsx` hinzugefügt

### Status: PARTIALLY FIXED - Benötigt Test

---

## BUG-003: RESET DB und DB-Switch Buttons funktionieren nicht

### Symptom
- Im Database Editor funktionieren die Buttons nicht
- Screenshot zeigt: ⚡ Button und 🔥 RESET DB Button

### Mögliche Ursache
- Event-Handler sind korrekt registriert (laut Code-Analyse)
- Möglicherweise fehlt eine aktive DB-Config
- `validateConfig()` in `DatabaseSchemaService` gibt `null` zurück

### Analyse
- Der ⚡ Button ruft `handleDisconnect()` auf → Sollte funktionieren
- Der 🔥 RESET DB Button ruft `DatabaseSchemaService.getInstance().resetDatabase()` auf
- Wenn keine Config aktiv ist, schlägt beides fehl

### Status: NEEDS INVESTIGATION

---

## BUG-004: Logic Graph wird zwischen Accounts geteilt

### Symptom
- Nach Login mit einem anderen Account sieht man die Logic Graph Nodes des vorherigen Accounts

### Ursache (KRITISCH)
- In `useLogicGraphLifecycle.ts` und anderen Dateien stand:
  ```typescript
  const projectId = 'default-project'; // TODO: Get from ProjectManager
  ```
- Dieser hartkodierte Wert bedeutete, dass alle Benutzer dieselbe Project ID teilten
- `localStorage.getItem(\`gfs-nodes:\${projectId}\`)` lud daher dieselben Daten

### Fix implementiert
1. **Neue Methode in `UserSessionService.ts`:**
   ```typescript
   public getLogicGraphProjectId(): string {
       if (this.currentUserId) {
           return `project-${this.currentUserId}`;
       }
       return 'anonymous-project';
   }
   ```

2. **Dateien aktualisiert (alle `'default-project'` ersetzt):**
   - `useLogicGraphLifecycle.ts` (5 Stellen)
   - `LogicGraphPanel.tsx` (3 Stellen)
   - `LayersPanel.tsx` (1 Stelle)

### Status: ✅ FIXED

---

## Nächste Schritte

1. **Test der Collection-Erstellung**
   - Debug Login durchführen
   - Asset laden
   - Database Wizard durchlaufen
   - Template-Name eingeben
   - Console prüfen auf "Collection created successfully"

2. **Fix für Logic Graph Project ID**
   - ProjectManager.getCurrentProjectId() implementieren
   - Oder UserSessionService-basierte Project ID verwenden
   - Alle Stellen mit `const projectId = 'default-project'` ersetzen

3. **DB-Button-Investigation**
   - DEBUG-Flag aktivieren: `window.__DEBUG_DATABASE_EDITOR__ = true`
   - Buttons testen und Console-Output analysieren
