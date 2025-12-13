# Task: Entwicklung eines Skripts zur automatischen Erstellung des Datenbankschemas in Appwrite

**ID:** 201
**Ziel:** Automatisierung der Erstellung der gesamten Datenbankstruktur (Datenbank, Collections, Attribute, Indizes) in Appwrite, basierend auf den in `db-seed.json` definierten Entitäten.

## Anforderungen

1.  **Node.js-Skript:** Erstelle ein neues Skript, z.B. unter `scripts/setup-appwrite-schema.ts`.
2.  **Appwrite Node SDK:** Das Skript muss das `node-appwrite`-SDK verwenden, um mit der Appwrite-Instanz zu kommunizieren.
3.  **Konfiguration aus `.env`:** Das Skript muss seine Konfiguration (Project ID, API Key, Endpoint) aus einer `.env`-Datei lesen.
4.  **Schema-Erstellung:** Das Skript soll:
    *   Eine neue Datenbank "GameForgeDB" erstellen.
    *   Die `db-seed.json` einlesen.
    *   Für jeden Top-Level-Schlüssel in der Seed-Datei (z.B. `projects`, `users`, `widgets`) eine entsprechende Collection in Appwrite erstellen.
    *   Für jede Collection die notwendigen Attribute definieren (z.B. für `projects`: `projectName` als String, `isLive` als Boolean, etc.).
    *   Notwendige Indizes für performante Abfragen erstellen.
5.  **Daten-Seeding:** Nach der Erstellung des Schemas soll das Skript die initialen Daten aus der `db-seed.json` in die neu erstellten Collections einfügen.
6.  **Idempotenz:** Das Skript sollte idempotent sein, d.h., es sollte prüfen, ob eine Collection bereits existiert, bevor es versucht, sie zu erstellen, um Fehler bei wiederholter Ausführung zu vermeiden.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Basisstruktur für das `setup-appwrite-schema.ts`-Skript erstellen, inklusive SDK-Initialisierung und Laden der `.env`-Konfiguration.
- [ ] **Schritt 2:** Implementierung der Logik zur Erstellung der "GameForgeDB"-Datenbank.
- [ ] **Schritt 3:** Implementierung der Logik, die über die Schlüssel der `db-seed.json` iteriert und für jeden eine Collection erstellt.
- [ ] **Schritt 4:** Implementierung einer dynamischen Logik zur Erstellung der Attribute für jede Collection.
- [ ] **Schritt 5:** Implementierung der Logik zum Seeden der initialen Daten in die Collections.