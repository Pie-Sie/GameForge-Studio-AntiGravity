# Task: Erstellung der Grundstruktur des Seeding-Skripts

**ID:** 210
**Ziel:** Erstellung des Grundgerüsts für das neue Datenbank-Seeding-Skript `scripts/seed-database.ts`.

## Anforderungen

1.  **Skript-Erstellung:** Eine neue Datei `scripts/seed-database.ts` soll erstellt werden.
2.  **Abhängigkeiten:** Das Skript muss die notwendigen Pakete importieren (`dotenv`, `node-appwrite`, `path`, `fs`).
3.  **Grundlogik:**
    *   Eine `main`-Funktion wird definiert.
    *   Innerhalb von `main` wird `dotenv.config()` aufgerufen, um die `.env`-Datei zu laden.
    *   Ein Appwrite `Client` und `Databases`-Client werden mit den Umgebungsvariablen initialisiert.
    *   Die `db-seed.json` wird eingelesen und ihr Inhalt in der Konsole geloggt.
    *   Eine grundlegende Fehlerbehandlung mit `try...catch` wird implementiert.