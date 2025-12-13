# Task: Backend-Simulation: `json-server` und `db.json` einrichten

**ID:** 181
**Ziel:** Einrichtung einer realistischen Mock-REST-API mit `json-server`, die als austauschbares Backend für die Frontend-Entwicklung dient.

## Anforderungen

1.  **Installation:** Das `json-server`-Paket muss als Entwicklung-Abhängigkeit zum Projekt hinzugefügt werden.
2.  **`db.json`-Schema:** Eine `db.json`-Datei muss im Stammverzeichnis des Projekts erstellt werden. Diese Datei wird als "Datenbank" fungieren und muss die Haupt-Datenentitäten der Anwendung als Top-Level-JSON-Arrays enthalten (z.B. `projects`, `layouts`, `windowDesigns`). Das Schema sollte die existierenden Datenstrukturen aus der Anwendung widerspiegeln.
3.  **Start-Skript:** Ein npm-Skript (z.B. `mock-api`) soll in der `package.json` angelegt werden, um den `json-server` zu starten, sodass er die `db.json`-Datei überwacht und auf einem dedizierten Port (z.B. 3001) bereitstellt.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** `json-server` via npm installieren.
- [ ] **Schritt 2:** `db.json`-Datei mit leeren Arrays für `projects`, `layouts` und `windowDesigns` erstellen.
- [ ] **Schritt 3:** Das `mock-api`-Skript zur `package.json` hinzufügen.