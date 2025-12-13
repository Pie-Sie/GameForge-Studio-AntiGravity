# Task: 204 - Update Architecture Document

## Ziel
Das zentrale Architektur-Dokument `Anwendungsarchitektur.json` soll aktualisiert werden, um die neuen, detaillierten Erkenntnisse über die Datenbankstruktur, die User-Rollen und die Beziehungen zwischen Assets, Funktionen, Nodes und Projekten widerzuspiegeln.

Dieses Dokument dient als "Single Source of Truth" für die gesamte Anwendungslogik.

## Anforderungen
1.  **Lesen:** Lies den aktuellen Inhalt der `Anwendungsarchitektur.json`.
2.  **Aktualisieren:** Überarbeite die JSON-Struktur, um die folgenden Konzepte klar zu definieren und abzubilden:
    -   **Rollen:** Detailliere die Berechtigungen für `Superadmin`, `Super Moderator`, `Template Admin`, `Template Moderator` und `User`.
    -   **Entitäten:** Definiere die Beziehungen zwischen den folgenden Entitäten:
        -   `Asset`: Eine Sammlung von Funktionen.
        -   `Function`: Besteht aus Nodes, hat eine visuelle Komponente (Widget).
        -   `Node`: Atomarer Baustein für Logik und Attribute.
        -   `Project`: Eine vom `Template Admin` gespeicherte Konfiguration eines `Assets`.
        -   `Widget`: Ein visuelles Element, das entweder eine `Function` oder ein `Layout`-Element sein kann.
    -   **Datenfluss:** Beschreibe den grundlegenden Datenfluss (z.B. "Superadmin erstellt Nodes -> Super Moderator erstellt daraus Funktionen -> Template Admin passt Funktionen in einem Asset an -> User nutzt das Asset").
3.  **Schreiben:** Schreibe die aktualisierte Struktur zurück in die `Anwendungsarchitektur.json`.

## Checkliste
- [ ] `Anwendungsarchitektur.json` lesen.
- [ ] JSON-Struktur überarbeiten, um Rollen, Entitäten und deren Beziehungen zu integrieren.
- [ ] Die aktualisierte `Anwendungsarchitektur.json` speichern.
