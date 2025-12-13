# Task: Erstellung einer detaillierten Einrichtungsanleitung für Appwrite

**ID:** 200
**Ziel:** Bereitstellung einer klaren, einfachen und möglichst automatisierten Methode zur Einrichtung einer lokalen Appwrite-Instanz, die für die Entwicklung von GameForge Studio vorkonfiguriert ist.

## Anforderungen

1.  **Automatisierte Einrichtung:** Der Prozess soll primär über Skripte laufen, um manuelle Fehler zu minimieren.
2.  **Docker-basiert:** Die Appwrite-Instanz soll über eine `docker-compose.yml`-Datei gestartet werden, um eine konsistente Umgebung zu gewährleisten.
3.  **Projektautomatisierung:** Ein Shell-Skript (`setup-appwrite.sh`) soll die `docker-compose.yml` ausführen, warten, bis Appwrite bereit ist, und dann über die Appwrite CLI automatisch:
    *   Ein neues Projekt namens "GameForge Studio" erstellen.
    *   Einen API-Schlüssel für serverseitige Skripte (Schema-Automatisierung) erstellen.
    *   Die notwendigen Konfigurationsdetails (Project ID, API Endpoint, etc.) in eine `.env`-Datei für das Frontend schreiben.
4.  **Dokumentation:** Eine neue `DOC_SETUP_APPWRITE.md`-Datei soll erstellt werden, die den gesamten Prozess beschreibt:
    *   Voraussetzungen (Docker, Appwrite CLI).
    *   Anleitung zum Ausführen des Setup-Skripts.
    *   Erklärung der generierten `.env`-Variablen.

## Checkliste der atomaren Schritte

- [ ] **Schritt 1:** Erstellung der `docker-compose.yml` für Appwrite.
- [ ] **Schritt 2:** Erstellung des `setup-appwrite.sh` Skripts zur Automatisierung der Projekt- und Schlüssel-Erstellung.
- [ ] **Schritt 3:** Erstellung der `DOC_SETUP_APPWRITE.md` Dokumentationsdatei.