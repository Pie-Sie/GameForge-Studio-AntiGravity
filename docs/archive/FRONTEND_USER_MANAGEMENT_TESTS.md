# Frontend User Management - Testanleitung

## ✅ Backend ist bereits erfolgreich getestet!

Alle API-Endpoints funktionieren einwandfrei. Jetzt testen wir die Frontend-Integration.

---

## 🚀 Vorbereitung

### 1. API-Server starten (falls nicht läuft)

Öffne ein **neues Terminal** und starte den API-Server:

```powershell
npm run api
```

**Erwartete Ausgabe:**
```
🚀 User Management API running on http://localhost:3001
📊 Health check: http://localhost:3001/health
```

⚠️ **WICHTIG:** Lasse dieses Terminal offen! Der Server muss während der Tests laufen.

---

### 2. Frontend starten

Öffne ein **zweites Terminal** und starte das Frontend:

```powershell
npm run dev
```

**Erwartete Ausgabe:**
```
VITE v6.x.x ready in xxx ms
➜  Local:   http://localhost:5173/
```

---

### 3. GameForge Studio öffnen

1. Öffne im Browser: `http://localhost:5173/`
2. Melde dich an (falls nötig)
3. Öffne das **Admin Panel** (Icon in der Toolbar oder Tastenkürzel)

---

## 🧪 Frontend Tests

### Test 1: User-Liste anzeigen

**Schritte:**
1. Klicke im Admin Panel auf den Tab **"User"**
2. Warte bis die User-Liste geladen ist

**Erwartetes Ergebnis:**
- ✅ Tabelle zeigt alle 4 User aus der Datenbank
- ✅ Für jeden User sichtbar: ID, Name, Email, Labels, Erstelldatum
- ✅ Kein "SDK-Einschränkung" Hinweis mehr (alte Version ist weg!)
- ✅ Footer zeigt: "📊 Angezeigt: 4 User"

**Prüfpunkte:**
- [ ] Pierre Sieber sichtbar (mit Labels: admin, SuperAdmin)
- [ ] Andere 3 User sichtbar
- [ ] Keine Fehler in der Console (F12)

---

### Test 2: Filter "Nur mit Modulen"

**Schritte:**
1. Klicke auf Button **"🔍 Nur mit Modulen"**
2. Warte auf Reload

**Erwartetes Ergebnis:**
- ✅ Nur User mit aktiven Modul-Zuweisungen werden angezeigt
- ✅ Wenn keine User Zuweisungen haben: "Keine User mit aktiven Modul-Zuweisungen gefunden."
- ✅ Button zeigt jetzt **"📋 Alle anzeigen"** (ist aktiv/highlighted)
- ✅ Footer zeigt Badge: "🔍 Filter: Nur mit Modulen"

**Schritte zum Zurücksetzen:**
1. Klicke erneut auf den Button (jetzt "📋 Alle anzeigen")
2. Alle 4 User sind wieder sichtbar

**Prüfpunkte:**
- [ ] Filter funktioniert (weniger User angezeigt)
- [ ] Button-State ändert sich visuell
- [ ] Filter-Badge im Footer erscheint/verschwindet
- [ ] Zurücksetzen funktioniert

---

### Test 3: Neuen User erstellen

**Schritte:**
1. Klicke auf **"➕ Neuer User"**
2. Formular erscheint (blauer Kasten)
3. Fülle aus:
   - **Email:** `testfrontend@example.com`
   - **Passwort:** `Frontend123!`
   - **Name:** `Frontend Test User`
   - **Labels:** Aktiviere `user` und `admin` Checkboxen
4. Klicke **"✅ User erstellen"**

**Erwartetes Ergebnis:**
- ✅ Formular schließt sich automatisch
- ✅ User-Liste lädt neu
- ✅ Neuer User erscheint in der Tabelle
- ✅ User hat die korrekten Labels (user, admin)
- ✅ "Angezeigt: 5 User" im Footer

**Fehlerfall testen:**
1. Klicke wieder auf "➕ Neuer User"
2. Lasse Email **leer**
3. Klicke "✅ User erstellen"
4. **Erwartete Fehlermeldung:** Roter Balken "Email und Passwort sind erforderlich."

**Prüfpunkte:**
- [ ] User erfolgreich erstellt
- [ ] Labels korrekt gesetzt
- [ ] User-Count erhöht sich
- [ ] Fehlerbehandlung funktioniert (leeres Formular)
- [ ] "❌ Abbrechen" Button schließt Formular ohne zu speichern

---

### Test 4: User Labels bearbeiten

**Schritte:**
1. Finde den gerade erstellten User "Frontend Test User" in der Tabelle
2. Klicke in der **Aktionen-Spalte** auf das **✏️ Icon**
3. Prompt erscheint mit aktuellen Labels: `user, admin`
4. Ändere zu: `superadmin, developer, tester`
5. Klicke OK

**Erwartetes Ergebnis:**
- ✅ Tabelle lädt neu
- ✅ User zeigt jetzt die neuen Labels (superadmin, developer, tester)
- ✅ Alte Labels (user, admin) sind weg

**Fehlerfall testen:**
1. Klicke wieder auf ✏️
2. Klicke "Abbrechen" im Prompt
3. **Erwartung:** Keine Änderung, keine API-Anfrage

**Prüfpunkte:**
- [ ] Labels erfolgreich aktualisiert
- [ ] UI zeigt neue Labels sofort
- [ ] Abbrechen funktioniert (keine Änderung)

---

### Test 5: User löschen

**Schritte:**
1. Finde "Frontend Test User" in der Tabelle
2. Klicke auf das **🗑️ Icon** in der Aktionen-Spalte
3. Bestätigungs-Dialog erscheint:
   ```
   User "Frontend Test User" wirklich löschen?
   
   Alle Modul-Zuweisungen werden deaktiviert.
   ```
4. Klicke **OK**

**Erwartetes Ergebnis:**
- ✅ User verschwindet aus der Tabelle
- ✅ User-Count reduziert sich auf 4
- ✅ Alle Assignments des Users sind deaktiviert (im Backend)

**Abbrechen testen:**
1. Klicke bei einem User auf 🗑️
2. Klicke **Abbrechen** im Dialog
3. **Erwartung:** User bleibt, keine API-Anfrage

**Prüfpunkte:**
- [ ] User erfolgreich gelöscht
- [ ] User-Count korrekt
- [ ] Abbrechen funktioniert
- [ ] Kein Fehler in der Console

---

### Test 6: Aktualisieren Button

**Schritte:**
1. Klicke auf **"🔄 Aktualisieren"**

**Erwartetes Ergebnis:**
- ✅ Loading-Text kurz sichtbar: "Lade Benutzer..."
- ✅ Tabelle lädt neu
- ✅ Aktuelle Daten werden angezeigt
- ✅ Button ist während des Ladens deaktiviert (disabled)

**Prüfpunkte:**
- [ ] Refresh funktioniert
- [ ] Loading-State sichtbar
- [ ] Button disabled während Laden

---

### Test 7: Error Handling (Server ausschalten)

**Schritte:**
1. Stoppe den API-Server (Strg+C im API-Terminal)
2. Im Frontend: Klicke "🔄 Aktualisieren"

**Erwartetes Ergebnis:**
- ✅ Roter Error-Balken erscheint
- ✅ Fehlermeldung: "Failed to fetch" oder ähnlich
- ✅ UI bleibt benutzbar (kein Crash)

**Cleanup:**
1. Starte API-Server wieder: `npm run api`
2. Klicke "🔄 Aktualisieren"
3. User-Liste lädt wieder normal

**Prüfpunkte:**
- [ ] Fehler wird angezeigt (roter Balken)
- [ ] UI stürzt nicht ab
- [ ] Nach Server-Neustart funktioniert alles wieder

---

### Test 8: Vollständiger Workflow

**End-to-End Test:**

1. **Neuen User erstellen:**
   - Email: `workflow@test.com`
   - Passwort: `Workflow123!`
   - Name: `Workflow Test`
   - Labels: `user`

2. **Filter aktivieren:**
   - Klicke "🔍 Nur mit Modulen"
   - User sollte **NICHT** erscheinen (hat keine Assignments)

3. **Filter deaktivieren:**
   - Klicke "📋 Alle anzeigen"
   - User ist jetzt sichtbar

4. **Labels ändern:**
   - ✏️ klicken
   - Zu `admin, developer` ändern
   - Labels aktualisiert in der Tabelle

5. **User löschen:**
   - 🗑️ klicken
   - Bestätigen
   - User verschwindet

**Prüfpunkte:**
- [ ] Kompletter Workflow funktioniert ohne Fehler
- [ ] Alle UI-Änderungen passieren sofort
- [ ] Keine Console-Errors

---

## 🎯 Erwartete UI-Elemente

### Toolbar (oben):
- **🔍 Nur mit Modulen** / **📋 Alle anzeigen** (toggle)
- **➕ Neuer User** (öffnet Formular)
- **🔄 Aktualisieren** (reload)

### Create-Formular (wenn aktiv):
- Blauer Kasten mit Rand
- Felder: Email, Passwort, Name
- Label-Checkboxen: superadmin, admin, templateadmin, user
- Buttons: "✅ User erstellen", "❌ Abbrechen"

### User-Tabelle:
- Spalten: ID, Name, Email, Labels, Erstellt am, Aktionen
- Labels als blaue Badges
- Aktionen: ✏️ (edit labels), 🗑️ (delete)

### Footer:
- "📊 Angezeigt: X User"
- Filter-Badge (wenn aktiv): "🔍 Filter: Nur mit Modulen"

---

## 🐛 Bekannte Einschränkungen

1. **Label-Editing:** Verwendet prompt() - in Zukunft Modal-Dialog
2. **Delete-Bestätigung:** Verwendet confirm() - in Zukunft Modal-Dialog
3. **Error-Messages:** Einfacher Text - in Zukunft Toast-Benachrichtigungen
4. **Assignment-UI:** Noch nicht implementiert (kommt als nächstes)

---

## ✅ Erfolgs-Kriterien

Alle Tests bestanden wenn:

- [x] Alle 4 User aus Datenbank werden angezeigt
- [x] Filter "Nur mit Modulen" funktioniert
- [x] Neuer User kann erstellt werden
- [x] Labels können bearbeitet werden
- [x] User kann gelöscht werden
- [x] Aktualisieren-Button funktioniert
- [x] Error-Handling zeigt Fehler an
- [x] Keine TypeScript/Console Errors
- [x] UI ist responsiv und benutzbar

---

## 🚀 Nächste Schritte nach erfolgreichen Tests

Wenn alles funktioniert, folgt als nächstes:

1. **Assignment-UI** - Modul-Zuweisungen direkt im User-Panel
2. **Modal-Dialoge** - Statt prompt/confirm
3. **Toast-Benachrichtigungen** - Für Erfolg/Fehler
4. **Assignment-Übersicht** - Zeige zugewiesene Module pro User
5. **Batch-Operations** - Mehrere User gleichzeitig bearbeiten

Viel Erfolg beim Testen! 🎉
