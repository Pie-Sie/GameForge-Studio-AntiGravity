# User Edit Modal - Testanleitung

## ✅ Neue Features im User-Bearbeiten Dialog

Das User Edit Modal wurde mit allen gewünschten Funktionen erweitert!

---

## 🎯 Was wurde implementiert:

### A) ✅ Rollen-Auswahl (erweitert)
- **Neue Rollen hinzugefügt:**
  - `supermod` - Super Moderator
  - `tmod` - Template Moderator
  - `designer` - Designer
- **Bestehende Rollen:**
  - `superadmin` - Super Administrator
  - `admin` - Administrator
  - `templateadmin` - Template Administrator
  - `user` - Standard User

### B) ✅ Default Templates
- Auswahl welche Templates dem User als Standard zugewiesen werden
- Anzeige aller verfügbaren Templates aus der Datenbank
- Multi-Select mit Checkboxen

### C) ✅ Asset-Zugriff (rollenbasiert)
- **Wird nur angezeigt** wenn User eine der folgenden Rollen hat:
  - `supermod`
  - `templateadmin`
  - `tmod`
- Auswahl welche Assets der User nutzen darf
- Multi-Select mit Checkboxen
- Hinweis: "(nur für: supermod, templateadmin, tmod)"

### D) ✅ Login-Blockierung
- **Checkbox:** "Login blockieren" - User kann sich nicht anmelden
- **Datum/Zeit-Feld:** Block automatisch aufheben am...
  - Leer lassen = dauerhaft blockiert
  - Datum setzen = temporäre Blockierung
- **Preview:** Zeigt an bis wann der User blockiert ist

---

## 🧪 Testschritte

### Vorbereitung

1. **API-Server läuft?** (Port 3001)
   ```powershell
   npm run api
   ```

2. **Frontend läuft?** (Port 5173)
   ```powershell
   npm run dev
   ```

3. **Admin Panel öffnen** → Tab "User"

---

### Test 1: Modal öffnen

**Schritte:**
1. Finde einen User in der Tabelle
2. Klicke auf das **✏️ Icon** in der Aktionen-Spalte

**Erwartetes Ergebnis:**
- ✅ Modal erscheint als Overlay (dunkler Hintergrund)
- ✅ Modal-Titel: "User bearbeiten: [Name/Email]"
- ✅ 4 Sektionen sichtbar:
  - 🔑 Rollen
  - 📋 Default Templates
  - 🎨 Asset-Zugriff (abhängig von Rolle)
  - 🚫 Login-Blockierung
- ✅ Buttons unten: "✅ Speichern", "❌ Abbrechen"

**Prüfpunkte:**
- [ ] Modal öffnet sich korrekt
- [ ] Dunkler Overlay-Hintergrund
- [ ] ✕ Button oben rechts zum Schließen
- [ ] Alle 4 Sektionen vorhanden

---

### Test 2: Rollen-Auswahl testen

**Schritte:**
1. Modal ist offen
2. Sektion "🔑 Rollen" anschauen
3. Aktiviere verschiedene Rollen durch Klicken der Checkboxen

**Erwartetes Ergebnis:**
- ✅ Alle 7 Rollen werden angezeigt:
  - superadmin
  - admin
  - templateadmin
  - **supermod** (NEU)
  - **tmod** (NEU)
  - **designer** (NEU)
  - user
- ✅ Aktuelle Rollen des Users sind vorausgewählt
- ✅ Checkboxen funktionieren (an/aus)

**Prüfpunkte:**
- [ ] Neue Rollen (supermod, tmod, designer) sichtbar
- [ ] Multiple Rollen gleichzeitig wählbar
- [ ] Checkboxen reagieren auf Klick

---

### Test 3: Default Templates

**Schritte:**
1. Scrolle zur Sektion "📋 Default Templates"
2. Wähle 1-2 Templates aus
3. Deselektiere wieder

**Erwartetes Ergebnis:**
- ✅ Alle Templates aus der Datenbank werden angezeigt
- ✅ Template-Name wird angezeigt
- ✅ Checkboxen funktionieren
- ✅ Multiple Templates wählbar

**Falls keine Templates vorhanden:**
- ✅ Text: "Keine Templates verfügbar"

**Prüfpunkte:**
- [ ] Templates werden geladen und angezeigt
- [ ] Multi-Select funktioniert
- [ ] Leerer Zustand wird korrekt angezeigt

---

### Test 4: Asset-Zugriff (rollenbasiert)

**Test 4a: Ohne privilegierte Rolle**

**Schritte:**
1. Deselektiere ALLE Rollen: supermod, templateadmin, tmod
2. Wähle nur: user, admin, oder designer

**Erwartetes Ergebnis:**
- ✅ Sektion "🎨 Asset-Zugriff" ist **NICHT sichtbar**
- ✅ Keine Assets werden angezeigt

**Test 4b: Mit privilegierter Rolle**

**Schritte:**
1. Aktiviere Checkbox: **supermod**
2. Scrolle runter

**Erwartetes Ergebnis:**
- ✅ Sektion "🎨 Asset-Zugriff" erscheint!
- ✅ Untertitel: "(nur für: supermod, templateadmin, tmod)"
- ✅ Alle Assets aus der Datenbank werden angezeigt
- ✅ Checkboxen zum Auswählen

**Test 4c: Rolle wechseln**

**Schritte:**
1. Deselektiere supermod
2. Aktiviere templateadmin

**Erwartetes Ergebnis:**
- ✅ Asset-Sektion bleibt sichtbar (templateadmin hat Zugriff)

**Schritte:**
1. Deselektiere templateadmin
2. Aktiviere tmod

**Erwartetes Ergebnis:**
- ✅ Asset-Sektion bleibt sichtbar (tmod hat Zugriff)

**Schritte:**
1. Deselektiere tmod
2. Aktiviere nur admin

**Erwartetes Ergebnis:**
- ✅ Asset-Sektion verschwindet (admin hat keinen Asset-Zugriff)

**Prüfpunkte:**
- [ ] Asset-Sektion nur für supermod, templateadmin, tmod
- [ ] Dynamic Show/Hide funktioniert
- [ ] Assets werden korrekt geladen
- [ ] Multi-Select funktioniert

---

### Test 5: Login-Blockierung

**Test 5a: User blockieren (dauerhaft)**

**Schritte:**
1. Scrolle zur Sektion "🚫 Login-Blockierung"
2. Aktiviere Checkbox: **"Login blockieren"**
3. Lasse das Datums-Feld **leer**

**Erwartetes Ergebnis:**
- ✅ Checkbox aktiviert
- ✅ Datums-Feld wird sichtbar
- ✅ Label: "Block aufheben am (optional):"
- ✅ Hinweis: "Leer lassen = dauerhaft blockiert"
- ✅ Keine Preview (weil leer)

**Test 5b: Temporäre Blockierung**

**Schritte:**
1. Blockierung ist aktiviert
2. Klicke ins Datums-Feld
3. Wähle ein Datum in der Zukunft (z.B. morgen, 14:00 Uhr)

**Erwartetes Ergebnis:**
- ✅ Datums-Picker öffnet sich
- ✅ Datum und Zeit wählbar
- ✅ Nach Auswahl: Preview erscheint
- ✅ Preview-Text: "⏰ Blockiert bis: [Datum] [Zeit]"
- ✅ Datum formatiert als: "07.11.2025, 14:00:00" (deutsches Format)

**Test 5c: Blockierung aufheben**

**Schritte:**
1. Deaktiviere Checkbox "Login blockieren"

**Erwartetes Ergebnis:**
- ✅ Datums-Feld verschwindet
- ✅ Preview verschwindet
- ✅ User ist nicht blockiert

**Prüfpunkte:**
- [ ] Checkbox funktioniert
- [ ] Datums-Feld erscheint/verschwindet
- [ ] Datum/Zeit-Picker funktioniert
- [ ] Preview zeigt korrektes Datum an
- [ ] Hinweis-Text wird angezeigt

---

### Test 6: Speichern (aktuell nur Labels)

**WICHTIG:** Im Moment werden nur **Labels** tatsächlich gespeichert. 
Die anderen Felder (Templates, Assets, Blockierung) sind UI-ready, aber Backend-Integration folgt noch.

**Schritte:**
1. Ändere Rollen des Users:
   - Aktiviere: `admin`, `designer`, `tmod`
2. Wähle ein paar Templates aus
3. Wähle Assets aus (wenn tmod ausgewählt)
4. Blockiere den User bis morgen
5. Klicke **"✅ Speichern"**

**Erwartetes Ergebnis:**
- ✅ Button zeigt "💾 Speichert..." während Speichern
- ✅ Modal schließt sich
- ✅ User-Tabelle lädt neu
- ✅ **Labels** wurden aktualisiert (admin, designer, tmod sichtbar in Tabelle)
- ✅ **Console-Logs** für Templates, Assets, Blockierung:
  ```
  Default Templates (noch nicht implementiert): ["template1", "template2"]
  Assigned Assets (noch nicht implementiert): ["asset1", "asset2"]
  User blockiert (noch nicht implementiert): true 2025-11-08T14:00
  ```

**Prüfpunkte:**
- [ ] Labels werden gespeichert
- [ ] Modal schließt nach Speichern
- [ ] User-Tabelle aktualisiert sich
- [ ] Console zeigt TODOs für Templates/Assets/Blockierung

---

### Test 7: Abbrechen & Schließen

**Test 7a: Abbrechen-Button**

**Schritte:**
1. Öffne User-Edit Modal
2. Ändere einige Werte
3. Klicke **"❌ Abbrechen"**

**Erwartetes Ergebnis:**
- ✅ Modal schließt sich sofort
- ✅ Keine API-Anfrage wird gesendet
- ✅ User-Daten bleiben unverändert

**Test 7b: ✕ Button**

**Schritte:**
1. Öffne Modal
2. Klicke auf **✕** oben rechts

**Erwartetes Ergebnis:**
- ✅ Gleicher Effekt wie Abbrechen

**Test 7c: Overlay klicken**

**Schritte:**
1. Öffne Modal
2. Klicke auf den dunklen Hintergrund (außerhalb des Modals)

**Erwartetes Ergebnis:**
- ✅ Modal schließt sich
- ✅ Keine Änderungen gespeichert

**Prüfpunkte:**
- [ ] Alle 3 Wege zum Schließen funktionieren
- [ ] Keine Änderungen bei Abbruch

---

### Test 8: Fehlerbehandlung

**Test 8a: API-Server offline**

**Schritte:**
1. Stoppe API-Server (Strg+C)
2. Öffne Modal
3. Ändere Rollen
4. Klicke Speichern

**Erwartetes Ergebnis:**
- ✅ Roter Error-Balken im Modal erscheint
- ✅ Fehlermeldung: "Failed to fetch" oder ähnlich
- ✅ Modal bleibt offen
- ✅ Buttons bleiben aktiv (kann erneut versuchen)

**Cleanup:**
- Starte API-Server wieder: `npm run api`

**Prüfpunkte:**
- [ ] Error wird im Modal angezeigt
- [ ] UI bleibt benutzbar
- [ ] Kann nach Fehler erneut speichern

---

### Test 9: Vollständiger Workflow

**End-to-End Test:**

1. **User öffnen:**
   - Wähle User "Frontend Test User" oder erstelle einen neuen

2. **Alle Felder ändern:**
   - **Rollen:** Aktiviere `supermod`, `designer`
   - **Templates:** Wähle 2-3 Templates
   - **Assets:** Wähle 2-3 Assets (supermod hat Zugriff)
   - **Blockierung:** Aktiviere Block bis morgen 15:00

3. **Prüfen:**
   - Asset-Sektion ist sichtbar (wegen supermod)
   - Preview zeigt Blockierungs-Datum
   - Alle Checkboxen sind korrekt gesetzt

4. **Speichern:**
   - Klicke "✅ Speichern"
   - Modal schließt sich
   - Tabelle zeigt neue Rollen (supermod, designer)

5. **Erneut öffnen:**
   - Klicke wieder auf ✏️ bei diesem User
   - **Erwartung:** Labels bleiben gesetzt (supermod, designer)
   - **Hinweis:** Templates/Assets/Block werden noch nicht geladen (TODO)

6. **Rolle entfernen:**
   - Deselektiere `supermod`
   - **Erwartung:** Asset-Sektion verschwindet sofort
   - Speichern
   - Tabelle zeigt nur noch `designer`

**Prüfpunkte:**
- [ ] Kompletter Workflow ohne Fehler
- [ ] Dynamisches Show/Hide der Asset-Sektion
- [ ] Labels persistieren nach Speichern
- [ ] UI reagiert sofort auf Änderungen

---

## 🎨 UI-Elemente Übersicht

### Modal-Struktur:
```
┌─────────────────────────────────────────┐
│ User bearbeiten: [Name]            [✕] │ ← Header (blau)
├─────────────────────────────────────────┤
│                                         │
│ 🔑 Rollen                               │
│ ☐ superadmin  ☐ admin  ☐ templateadmin │
│ ☐ supermod    ☐ tmod   ☐ designer      │
│ ☐ user                                  │
│                                         │
│ 📋 Default Templates                    │
│ ☐ Template 1  ☐ Template 2             │
│                                         │
│ 🎨 Asset-Zugriff (nur bei Rolle!)      │
│ ☐ Asset 1     ☐ Asset 2                │
│                                         │
│ 🚫 Login-Blockierung                    │
│ ☐ Login blockieren                     │
│   [Datum/Zeit-Feld]                    │
│   ⏰ Blockiert bis: ...                 │
│                                         │
├─────────────────────────────────────────┤
│        [✅ Speichern]  [❌ Abbrechen]    │ ← Footer (dunkel)
└─────────────────────────────────────────┘
```

### Farben:
- **Header:** Blau (#2a4d6e)
- **Sektionen:** Getrennt durch graue Linien
- **Checkboxen:** Grauer Hintergrund bei Hover
- **Error:** Roter Balken oben
- **Overlay:** Halbtransparentes Schwarz

---

## ⚠️ Bekannte Einschränkungen

### Aktuell nur UI-Implementierung:

1. **Default Templates:**
   - ✅ UI funktioniert
   - ❌ Speichern noch nicht implementiert
   - 📋 TODO: Backend-Endpoint für User-Templates

2. **Asset-Zugriff:**
   - ✅ UI funktioniert
   - ✅ Rollen-Filter funktioniert
   - ❌ Speichern noch nicht implementiert
   - 📋 TODO: Verwende `assignModuleToUser()` API

3. **Login-Blockierung:**
   - ✅ UI funktioniert
   - ❌ Speichern noch nicht implementiert
   - ❌ Wird beim erneuten Öffnen nicht geladen
   - 📋 TODO: Backend-Feld `isBlocked`, `blockUntil` in User-Schema

### Was JETZT funktioniert:
- ✅ **Rollen/Labels:** Komplett funktional mit Backend
- ✅ **Dynamische Asset-Sektion:** Zeigt/Versteckt basierend auf Rolle
- ✅ **UI-Interaktionen:** Alle Checkboxen, Datums-Picker, etc.
- ✅ **Validierung:** Error-Handling, Loading-States

---

## 🚀 Nächste Schritte (für Backend-Integration)

1. **User-Schema erweitern:**
   ```typescript
   - defaultTemplates: string[]
   - assignedAssets: string[]  // oder nutze USER_ASSET_ASSIGNMENTS
   - isBlocked: boolean
   - blockUntil: string (ISO datetime)
   ```

2. **Backend-Endpoints:**
   ```typescript
   PATCH /api/users/:id/templates    // Default Templates setzen
   // Assets: Nutze bestehende /api/assignments
   PATCH /api/users/:id/block        // Blockierung setzen
   ```

3. **Frontend-Integration:**
   - `handleSaveUserEdit()` erweitern
   - API-Calls für Templates, Block-Status
   - Asset-Assignments über bestehende API

---

## ✅ Test-Checkliste

Alle Tests bestanden wenn:

- [ ] Modal öffnet/schließt korrekt
- [ ] Alle 7 Rollen werden angezeigt
- [ ] Templates werden geladen und sind wählbar
- [ ] Asset-Sektion nur bei supermod/templateadmin/tmod sichtbar
- [ ] Asset-Sektion erscheint/verschwindet dynamisch
- [ ] Blockierungs-Checkbox funktioniert
- [ ] Datums-Feld erscheint bei Blockierung
- [ ] Preview zeigt korrektes Datum
- [ ] Labels werden gespeichert (Backend-Integration funktioniert)
- [ ] Console-Logs für Templates/Assets/Block erscheinen
- [ ] Abbrechen/Schließen funktioniert ohne Speichern
- [ ] Error-Handling zeigt Fehler an
- [ ] Keine TypeScript/Console Errors

---

**Viel Erfolg beim Testen!** 🎉

Melde dich wenn:
- ✅ Alles funktioniert → Weiter mit Backend-Integration
- ❌ Bugs gefunden → Ich helfe beim Fixen
- 💡 Verbesserungsvorschläge → Gerne umsetzen!
