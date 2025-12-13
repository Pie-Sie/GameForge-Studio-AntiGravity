# VS Code Copilot Settings - Command Auto-Allow

## Problem
Copilot muss bei jedem Tool-Aufruf um Erlaubnis fragen, was den Workflow verlangsamt.

## Lösung: Trusted Commands

### Schritt 1: Öffne VS Code Settings
- `Ctrl+,` (Windows/Linux) oder `Cmd+,` (Mac)
- Suche nach: `github.copilot.chat.trustedCommands`

### Schritt 2: Füge JSON hinzu

**Option A: UI Settings**
1. Suche: `trustedCommands`
2. Klicke "Edit in settings.json"
3. Füge Array hinzu (siehe unten)

**Option B: Direkt in settings.json**
1. `Ctrl+Shift+P` → "Preferences: Open User Settings (JSON)"
2. Füge hinzu:

```json
{
  "github.copilot.chat.trustedCommands": [
    "read_file",
    "replace_string_in_file",
    "multi_replace_string_in_file",
    "create_file",
    "grep_search",
    "semantic_search",
    "file_search",
    "list_dir",
    "run_in_terminal",
    "get_terminal_output",
    "open_simple_browser",
    "get_errors",
    "list_code_usages"
  ]
}
```

## Empfohlene Commands für GameForge Studio

### ✅ Immer erlauben (Read-Only):
- `read_file` - Dateien lesen
- `grep_search` - Code-Suche
- `semantic_search` - Semantische Suche
- `file_search` - Datei-Suche
- `list_dir` - Verzeichnis-Listing
- `get_errors` - Fehler abrufen
- `get_terminal_output` - Terminal-Output lesen
- `list_code_usages` - Code-Referenzen finden

### ⚠️ Mit Vorsicht (Modifying):
- `replace_string_in_file` - Datei-Edits
- `multi_replace_string_in_file` - Mehrfache Edits
- `create_file` - Neue Dateien
- `run_in_terminal` - Terminal-Commands
- `open_simple_browser` - Browser öffnen

### ❌ Nicht empfohlen:
- Keine automatischen `npm install` oder Lösch-Befehle

## Sicherheitshinweise

**Was passiert:**
- Commands werden OHNE Bestätigung ausgeführt
- Copilot kann Dateien ändern/erstellen
- Terminal-Commands laufen automatisch

**Best Practice:**
1. Starte mit Read-Only Commands
2. Füge Modify-Commands nur hinzu wenn nötig
3. Prüfe regelmäßig Git-Diffs
4. Nutze `git stash` vor riskanten Operationen

## Alternativen

### Pro-Session Allow
Statt global trusted: Bei jeder Frage "Allow always for this session"

### Workspace Settings
Nur für GameForge Studio:
`.vscode/settings.json`:
```json
{
  "github.copilot.chat.trustedCommands": [
    "read_file",
    "replace_string_in_file",
    "open_simple_browser"
  ]
}
```

## Debugging

**Commands werden trotzdem abgefragt?**
1. Reload VS Code: `Ctrl+Shift+P` → "Reload Window"
2. Prüfe settings.json Syntax (keine Kommas-Fehler)
3. Prüfe User vs Workspace Settings (User überschreibt)

**Commands funktionieren nicht?**
- Prüfe Copilot Extension Version (neueste)
- Prüfe `github.copilot.chat.enabled: true`
