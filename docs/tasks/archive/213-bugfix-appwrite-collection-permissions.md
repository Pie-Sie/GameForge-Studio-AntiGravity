# Task: Behebung der fehlenden Leseberechtigungen für Appwrite-Collections

**ID:** 213
**Ziel:** Behebung der "Unauthorized"-Fehler, die beim Laden von Projekten, Widgets und anderen öffentlichen Daten auftreten.

## Anforderungen

1.  **Skript anpassen:** Das Skript `scripts/setup-database.ts` muss modifiziert werden.
2.  **Berechtigungen hinzufügen:** Beim Aufruf von `databases.createCollection` muss der `permissions`-Parameter hinzugefügt werden.
3.  **Leseberechtigung:** Für alle öffentlich lesbaren Collections (z.B. `projects`, `widgets`, `nodes`) muss die Berechtigung `Permission.read(Role.any())` gesetzt werden. Dies erlaubt jedem angemeldeten Benutzer, die Dokumente zu lesen.