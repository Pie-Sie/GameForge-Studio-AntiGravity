<# 
    GameForge Studio - Task Konsolidierung & Archivierung
    Erstellt: 2025-11-29
    Zweck: 
    1. Archiviert alle alten TODO-Dateien
    2. Setzt neue Single-Source-of-Truth Struktur ein
    3. Bereinigt ToDos/ und Tasks/ Verzeichnisse
#>

$ErrorActionPreference = "Stop"
$BasePath = "d:\OneDrive\Apps\GameForge-Studio"
$ArchivePath = "$BasePath\docs\archive\archived-tasks-2025-11-29"

Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  GAMEFORGE STUDIO - TASK KONSOLIDIERUNG                    ║" -ForegroundColor Cyan
Write-Host "║  Single Source of Truth: TODO.md                           ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

# Erstelle Archive-Ordner
$subfolders = @("old-todos", "old-tasks", "old-prompts", "old-docs")
foreach ($folder in $subfolders) {
    $path = "$ArchivePath\$folder"
    if (-not (Test-Path $path)) {
        New-Item -ItemType Directory -Path $path -Force | Out-Null
    }
}
Write-Host "`n✓ Archive-Struktur erstellt: $ArchivePath" -ForegroundColor Green

# ===== 1. ALTE TODO-DATEIEN ARCHIVIEREN =====
Write-Host "`n═══ PHASE 1: Alte TODO-Dateien archivieren ═══" -ForegroundColor Yellow

$oldTodoFiles = @(
    "ToDo.md",
    "sup-todo.md",
    "BUGLOG.md"
)

foreach ($file in $oldTodoFiles) {
    $source = "$BasePath\$file"
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination "$ArchivePath\old-todos\$file" -Force
        Write-Host "  📦 Archiviert: $file" -ForegroundColor DarkYellow
    }
}

# ===== 2. ToDos/ VERZEICHNIS KOMPLETT ARCHIVIEREN =====
Write-Host "`n═══ PHASE 2: ToDos/ Verzeichnis archivieren ═══" -ForegroundColor Yellow

$todosPath = "$BasePath\ToDos"
if (Test-Path $todosPath) {
    # Archiviere alles
    Get-ChildItem -Path $todosPath -Recurse | ForEach-Object {
        $relativePath = $_.FullName.Substring($todosPath.Length + 1)
        $destPath = "$ArchivePath\old-todos\ToDos\$relativePath"
        
        if ($_.PSIsContainer) {
            if (-not (Test-Path $destPath)) {
                New-Item -ItemType Directory -Path $destPath -Force | Out-Null
            }
        } else {
            $destDir = Split-Path -Parent $destPath
            if (-not (Test-Path $destDir)) {
                New-Item -ItemType Directory -Path $destDir -Force | Out-Null
            }
            Copy-Item -Path $_.FullName -Destination $destPath -Force
        }
    }
    Write-Host "  📦 Archiviert: ToDos/ (komplett)" -ForegroundColor DarkYellow
}

# ===== 3. ERLEDIGTE TASKS ARCHIVIEREN =====
Write-Host "`n═══ PHASE 3: Erledigte Tasks archivieren ═══" -ForegroundColor Yellow

$completedTasks = @(
    # Phase 0 Widget-Node Integration (ERLEDIGT)
    "240-*", "241-*", "242-*", "243-*", "244-*", "245-*", "246-*", "247-*", "248-*",
    # Template Manager (ERLEDIGT)
    "230-*",
    # UI-Builder Phases (ERLEDIGT)
    "172-*", "173-*", "174-*", "177-*", "178-*", "180-*", "181-*", "182-*", "183-*", "184-*",
    # Appwrite Setup (ERLEDIGT)
    "193-*", "194-*", "195-*", "200-*", "201-*", "202-*", "203-*", "204-*", "205-*", "206-*", "207-*", "210-*", "213-*", "214-*", "215-*",
    # Logic Graph Bugs (ERLEDIGT)
    "6.3.*", "6.4*", "REFACTORING-*", "Phase5_*", "P0_*", "PHASE1_*"
)

$tasksPath = "$BasePath\Tasks"
$archivedCount = 0

foreach ($pattern in $completedTasks) {
    $files = Get-ChildItem -Path $tasksPath -Filter $pattern -File -ErrorAction SilentlyContinue
    foreach ($file in $files) {
        Copy-Item -Path $file.FullName -Destination "$ArchivePath\old-tasks\$($file.Name)" -Force
        $archivedCount++
    }
}
Write-Host "  📦 Archiviert: $archivedCount Task-Dateien" -ForegroundColor DarkYellow

# Tasks/Prompts archivieren
$tasksPromptsPath = "$BasePath\Tasks\Prompts"
if (Test-Path $tasksPromptsPath) {
    Copy-Item -Path $tasksPromptsPath -Destination "$ArchivePath\old-prompts\Tasks_Prompts" -Recurse -Force
    Write-Host "  📦 Archiviert: Tasks/Prompts/ (komplett)" -ForegroundColor DarkYellow
}

# ===== 4. ALTE DOCS ARCHIVIEREN =====
Write-Host "`n═══ PHASE 4: Alte Docs archivieren ═══" -ForegroundColor Yellow

$oldDocs = @(
    "LOGIC_GRAPH_2_LAYER_Refactoring.md"
)

foreach ($file in $oldDocs) {
    $source = "$BasePath\docs\$file"
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination "$ArchivePath\old-docs\$file" -Force
        Write-Host "  📦 Archiviert: docs/$file" -ForegroundColor DarkYellow
    }
}

# ===== 5. NEUE STRUKTUR EINRICHTEN =====
Write-Host "`n═══ PHASE 5: Neue Struktur einrichten ═══" -ForegroundColor Yellow

# Neue TODO.md aktivieren
$newTodo = "$BasePath\TODO-CONSOLIDATED.md"
$finalTodo = "$BasePath\TODO.md"

if (Test-Path $newTodo) {
    # Alte TODO.md sichern falls noch nicht geschehen
    if (Test-Path $finalTodo) {
        if (-not (Test-Path "$ArchivePath\old-todos\ToDo.md")) {
            Copy-Item -Path $finalTodo -Destination "$ArchivePath\old-todos\ToDo_backup.md" -Force
        }
    }
    # Neue TODO aktivieren
    Move-Item -Path $newTodo -Destination $finalTodo -Force
    Write-Host "  ✓ TODO.md aktiviert (neue konsolidierte Version)" -ForegroundColor Green
}

# ===== 6. CLEANUP - ALTE DATEIEN LÖSCHEN (OPTIONAL) =====
Write-Host "`n═══ PHASE 6: Cleanup vorbereiten ═══" -ForegroundColor Yellow

$filesToDelete = @(
    "$BasePath\sup-todo.md",
    "$BasePath\BUGLOG.md"
)

Write-Host "`n⚠️  DATEIEN ZUM LÖSCHEN (nach Bestätigung):" -ForegroundColor Red
foreach ($file in $filesToDelete) {
    if (Test-Path $file) {
        Write-Host "     - $file" -ForegroundColor DarkRed
    }
}

Write-Host "`n  Die alten ToDos/ und Tasks/Prompts/ Ordner bleiben erhalten." -ForegroundColor Gray
Write-Host "  Du kannst sie später manuell löschen wenn alles funktioniert." -ForegroundColor Gray

# ===== ZUSAMMENFASSUNG =====
Write-Host "`n╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  KONSOLIDIERUNG ABGESCHLOSSEN                              ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green

Write-Host "`n📊 ERGEBNIS:" -ForegroundColor White
Write-Host "   • Neue Single-Source-of-Truth: TODO.md" -ForegroundColor Cyan
Write-Host "   • Archiv erstellt: $ArchivePath" -ForegroundColor Cyan
Write-Host "   • Alte Dateien gesichert (nicht gelöscht)" -ForegroundColor Cyan

Write-Host "`n📋 NÄCHSTE SCHRITTE:" -ForegroundColor Yellow
Write-Host "   1. Öffne TODO.md und prüfe die Inhalte" -ForegroundColor White
Write-Host "   2. Falls OK: Lösche sup-todo.md und BUGLOG.md manuell" -ForegroundColor White
Write-Host "   3. Optional: Lösche ToDos/ Ordner manuell" -ForegroundColor White

Write-Host "`n✅ Fertig! Deine neue Task-Struktur ist bereit." -ForegroundColor Green

