# VS Code Copilot - Trusted Commands Setup
# Automatisches Setup für GameForge Studio

Write-Host "`n=== VS CODE COPILOT - TRUSTED COMMANDS SETUP ===" -ForegroundColor Cyan
Write-Host "Dieses Script konfiguriert Auto-Approve für Copilot Tool-Calls`n" -ForegroundColor Yellow

# Definiere Trusted Commands
$trustedCommands = @(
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
)

# Wähle Settings-Typ
Write-Host "Wähle Settings-Typ:" -ForegroundColor Green
Write-Host "  [1] User Settings (global für alle Projekte)" -ForegroundColor White
Write-Host "  [2] Workspace Settings (nur für GameForge Studio)" -ForegroundColor White
$choice = Read-Host "`nEingabe (1/2)"

if ($choice -eq "1") {
    $settingsPath = "$env:APPDATA\Code\User\settings.json"
    $settingsType = "User Settings"
} elseif ($choice -eq "2") {
    $settingsPath = ".vscode\settings.json"
    $settingsType = "Workspace Settings"
    
    # Erstelle .vscode Ordner falls nicht existiert
    if (!(Test-Path ".vscode")) {
        New-Item -ItemType Directory -Path ".vscode" | Out-Null
        Write-Host "✅ .vscode Ordner erstellt" -ForegroundColor Green
    }
} else {
    Write-Host "❌ Ungültige Eingabe!" -ForegroundColor Red
    exit 1
}

Write-Host "`nVerwende: $settingsType" -ForegroundColor Cyan
Write-Host "Pfad: $settingsPath`n" -ForegroundColor Gray

# Prüfe ob Datei existiert
if (!(Test-Path $settingsPath)) {
    Write-Host "⚠️  settings.json existiert nicht - erstelle neue Datei..." -ForegroundColor Yellow
    $settings = @{}
} else {
    # Lade existierende Settings
    try {
        $jsonContent = Get-Content $settingsPath -Raw
        $settings = $jsonContent | ConvertFrom-Json -AsHashtable
        Write-Host "✅ Existierende settings.json geladen" -ForegroundColor Green
    } catch {
        Write-Host "❌ Fehler beim Laden der settings.json: $_" -ForegroundColor Red
        Write-Host "⚠️  Erstelle Backup und neue Datei..." -ForegroundColor Yellow
        Copy-Item $settingsPath "$settingsPath.backup" -Force
        $settings = @{}
    }
}

# Füge trustedCommands hinzu
$settings['github.copilot.chat.trustedCommands'] = $trustedCommands

# Speichere Settings
try {
    $settings | ConvertTo-Json -Depth 10 | Set-Content $settingsPath -Encoding UTF8
    Write-Host "`n✅ Trusted Commands konfiguriert!" -ForegroundColor Green
    
    Write-Host "`nKonfigurierte Commands:" -ForegroundColor Cyan
    $trustedCommands | ForEach-Object { Write-Host "  - $_" -ForegroundColor Gray }
    
    Write-Host "`n📋 NÄCHSTE SCHRITTE:" -ForegroundColor Yellow
    Write-Host "  1. VS Code neu laden: Ctrl+Shift+P → 'Reload Window'" -ForegroundColor White
    Write-Host "  2. Copilot Chat öffnen und testen" -ForegroundColor White
    Write-Host "  3. Commands sollten OHNE Bestätigung laufen`n" -ForegroundColor White
    
} catch {
    Write-Host "`n❌ Fehler beim Speichern: $_" -ForegroundColor Red
    exit 1
}

# Optional: Zeige settings.json
$showSettings = Read-Host "`nSettings.json anzeigen? (j/n)"
if ($showSettings -eq "j") {
    Write-Host "`n=== $settingsPath ===" -ForegroundColor Cyan
    Get-Content $settingsPath | Write-Host -ForegroundColor Gray
}

Write-Host "`n✅ Setup abgeschlossen!" -ForegroundColor Green
