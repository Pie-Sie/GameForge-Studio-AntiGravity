# Task: 206 - Plan Schema Implementation Script

## Ziel
Es soll ein TypeScript-Skript (`setup-database.ts`) im `scripts`-Verzeichnis geplant und erstellt werden. Dieses Skript ist dafür verantwortlich, die in `DATABASE_SCHEMA.md` definierte Datenbankstruktur programmatisch in Appwrite zu erstellen.

## Anforderungen
1.  **Skript-Struktur planen:** Das Skript soll modular aufgebaut sein.
    -   Eine Hauptfunktion, die den Prozess steuert.
    -   Helper-Funktionen für das Erstellen von:
        -   Collections
        -   Attributen (Strings, Numbers, Booleans, Arrays, etc.)
        -   Beziehungen (Relationships)
        -   Indizes
2.  **Schema-Parser (optional):** Idealerweise sollte das Skript das `DATABASE_SCHEMA.md` nicht direkt parsen (da dies fehleranfällig ist). Stattdessen soll eine JSON- oder TypeScript-Datei (`schema.ts`) erstellt werden, die die Struktur aus der Markdown-Datei in einem maschinenlesbaren Format abbildet. Das `setup-database.ts` Skript liest dann diese Datei.
3.  **Fehlerbehandlung:** Das Skript muss robust sein und prüfen, ob eine Collection oder ein Attribut bereits existiert, um Fehler bei wiederholter Ausführung zu vermeiden.
4.  **Logging:** Der Fortschritt soll klar und deutlich in der Konsole protokolliert werden (z.B. "Creating collection 'assets'...", "Attribute 'name' on 'assets' created.").

## Checkliste
- [ ] Plan für die Struktur des `setup-database.ts` Skripts erstellen.
- [ ] Entscheiden, ob ein separater Schema-Parser oder eine manuelle `schema.ts` Datei verwendet wird.
- [ ] Logik für die Fehlerbehandlung und das idempotente Verhalten definieren.
- [ ] Grundgerüst des `setup-database.ts` Skripts erstellen.
- [ ] Eine `schema.ts` (oder `schema.json`) erstellen, welche die Collection-Definitionen enthält.
- [ ] Die Logik zum Erstellen der Collections implementieren.
- [ ] Die Logik zum Erstellen der Attribute und Beziehungen implementieren.
