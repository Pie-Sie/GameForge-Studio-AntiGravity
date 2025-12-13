# Task: Korrektur der Admin-Rollenerkennung

**ID:** 215
**Ziel:** Sicherstellen, dass die Admin-Rolle eines Benutzers im Frontend korrekt erkannt wird, damit der "Admin Bereich"-Button erscheint.

## Anforderungen

1.  **Datenbank-Schema anpassen:** Die `users`-Collection in `scripts/schema.ts` muss um ein `labels` Attribut (Typ: `string`, `array: true`) erweitert werden.
2.  **Seeding-Skript anpassen:** Das `seed-database.ts`-Skript muss modifiziert werden. Beim Erstellen der Benutzerdokumente soll das `roles`-Array aus der `db-seed.json` in das neue `labels`-Feld des Appwrite-Dokuments geschrieben werden.
3.  **Frontend-Code überprüfen:** Sicherstellen, dass `Toolbar.tsx` weiterhin `user.labels` verwendet, um die Rolle zu prüfen. (Dies ist bereits korrekt, aber eine Überprüfung schadet nicht).