# Archive Old Documentation - GameForge Studio
# Verschiebt abgeschlossene Test-Guides, Bugfix-Docs und Migration-Docs nach docs/archive/

param(
    [switch]$DryRun = $false,
    [switch]$Force = $false
)

$repoRoot = Split-Path -Parent $PSScriptRoot
$docsRoot = Join-Path $repoRoot "docs"
$archiveRoot = Join-Path $docsRoot "archive"

# Erstelle archive-Ordner falls nicht vorhanden
if (-not (Test-Path $archiveRoot)) {
    New-Item -ItemType Directory -Path $archiveRoot -Force | Out-Null
    Write-Host "✅ Created archive directory: $archiveRoot" -ForegroundColor Green
}

# Definiere KEEP-Pattern (diese Dateien bleiben in docs/)
$keepPatterns = @(
    # === MASTERPLAN & KONZEPT (Projektziele) ===
    "MASTERPLAN.md",
    "MASTERPLAN-TODO.md",
    "Technischens-Konzept.md",
    "Vereinfacht-konzept.md",
    
    # === WIDGET/NODE DEVELOPMENT GUIDELINES (Hauptdokumentation) ===
    "WIDGET_DEVELOPMENT_GUIDELINES.md",
    "WIDGET_NODE_INTEGRATION_GUIDE.md",
    "WIDGET_CREATION_LESSONS_LEARNED.md",
    "NODE_OUTPUT_CATEGORIES.md",
    "TEMPLATE_ADMIN_WIDGET_NODE_WORKFLOW.md",
    "PROMPT_WIDGET_NODE_INTEGRATION.md",
    
    # === ARCHITECTURE DOCS ===
    "WIDGET_ARCHITEKTUR_KLARSTELLUNG.md",
    "ARCHITECTURE_WIDGET_SELF_MANIFEST_EVALUATION.md",
    "WIDGET_NODE_DATABASE_ISSUES.md",
    "ARCHITEKTUR_USER_SYSTEM.md",
    "DATABASE_SCHEMA.md",
    "BACKEND_USER_MANAGEMENT.md",
    
    # === SYSTEMS OVERVIEW ===
    "WIDGET_SYSTEMS_OVERVIEW.md",
    "PLANNING_NODE_INTEGRATION_SERVICE.md",
    "NODE_REGISTRY_PHASE3_PLAN.md",
    
    # === DEVELOPMENT WORKFLOW ===
    "DEV_WORKFLOW.md",
    "DEV_TOOL_BOX.md",
    "ASSET_CREATION_GUIDE.md",
    
    # === ACTIVE SYSTEMS (Primär-Docs) ===
    "DEBUG_MANAGER.md",
    "DEFAULT_LAUNCHER_API.md",
    
    # === CHANGELOG & TODO (Current) ===
    "changelog.md",
    "ToDo-Archiv.md",
    
    # === WIDGET-SPECIFIC DOCS (Referenz, nicht Test-Guides) ===
    "widgets/PROGRESS_BAR_WIDGET.md",
    "widgets/PERCENTAGE_DISPLAY_WIDGET.md",
    "widgets/CLICK_COUNTER_WIDGET.md",
    "widgets/FONT_STANDART_PROPERTIES.md",
    "widgets/IMAGE_STANDART_PROPERTIES.md",
    "widgets/TABLE_STAMDT_PROPERTIES.md",
    "widgets/WIDGET_DEVELOPMENT_GUIDELINES.md",
    "widgets/WIDGET_SYSTEMS_OVERVIEW.md",
    
    # === NODES ===
    "nodes/COUNTER_NODE.md",
    
    # === SYSTEMS (Core Documentation) ===
    "systems/ENTITY_MANAGER.md",
    "systems/ENTITY_RELATIONS_SYSTEM.md",
    "systems/ENTITY_TEMPLATE_SYSTEM.md",
    "systems/STAT_SYSTEM.md",
    
    # === DEBUG SYSTEMS (Active Tools) ===
    "debug/EVENTBUS_LOGGING.md",
    "debug/NODE_EXECUTION_DEBUG.md",
    "debug/WIDGET_HOT_RELOAD.md",
    
    # === PROMPTS (Active Development Prompts) ===
    "prompts/PROMPT_WIDGET_NODE_INTEGRATION.md"
)

# Definiere ARCHIVE-Pattern (diese Dateien werden archiviert)
$archivePatterns = @(
    # === TEST GUIDES (Task-spezifisch, abgeschlossen) ===
    "*_TEST_GUIDE.md",
    "*_BROWSER_TEST.md",
    "*_BUGFIX_TEST*.md",
    "*_VERIFICATION_SUITE.md",
    "*_INTEGRATION_TEST.md",
    "*_ARCHITECTURE_FIX_TEST.md",
    "LABEL_WIDGET_STYLE_ISOLATION_TEST.md",
    "MANUEL_MODE_TEST_GUIDE.md",
    "Manuelle-Tests.md",
    "EXTENDED_MODAL_TEST_GUIDE.md",
    "FRONTEND_USER_MANAGEMENT_TESTS.md",
    "USER_EDIT_MODAL_TESTS.md",
    "TASK_230_VALIDATION.md",
    
    # === BUGFIX DOCUMENTATION (Abgeschlossen) ===
    "LABEL_WIDGET_TYPOGRAPHY_BUG.md",
    "LABEL_WIDGET_TYPOGRAPHY_FIX_SUMMARY.md",
    "LABEL_WIDGET_BORDER_FIX_FINAL.md",
    
    # === MIGRATION GUIDES (Bereits migriert) ===
    "*_MIGRATION_GUIDE.md",
    "SELF_MANIFEST_MIGRATION.md",
    
    # === OLD CHANGELOGS/BACKUPS (in docs/ statt docs/archives/) ===
    "changelog-Archiv.md",
    "ToDo-BKP.md",
    
    # === TASK GENERATION & RESTART NOTES ===
    "TASK_GENERATION_SESSION.md",
    "RESTART_AFTER_PAUSE.md"
)

# Sammle alle zu archivierenden Dateien
$filesToArchive = @()

# Durchsuche docs/ rekursiv (außer bereits in archive/ oder archives/)
Get-ChildItem -Path $docsRoot -Recurse -File -Filter "*.md" | Where-Object {
    $relativePath = $_.FullName.Substring($docsRoot.Length + 1)
    
    # Skip wenn bereits in archive/ oder archives/
    if ($relativePath -match "^archive(s)?[\\/]") {
        return $false
    }
    
    # Skip wenn in KEEP-Liste
    $fileName = $_.Name
    $shouldKeep = $keepPatterns | Where-Object { $relativePath -like "*$_*" }
    if ($shouldKeep) {
        return $false
    }
    
    # Check ob Pattern matched für Archive
    $shouldArchive = $archivePatterns | Where-Object { $fileName -like $_ }
    return [bool]$shouldArchive
} | ForEach-Object {
    $filesToArchive += $_
}

# Report
Write-Host "`n📊 ARCHIVE ANALYSIS" -ForegroundColor Cyan
Write-Host "=" * 60
Write-Host "Files to archive: $($filesToArchive.Count)" -ForegroundColor Yellow

if ($filesToArchive.Count -eq 0) {
    Write-Host "✅ No files need archiving." -ForegroundColor Green
    exit 0
}

Write-Host "`n📋 Files that will be archived:" -ForegroundColor Yellow
foreach ($file in $filesToArchive) {
    $relativePath = $file.FullName.Substring($repoRoot.Length + 1)
    Write-Host "  - $relativePath" -ForegroundColor Gray
}

if ($DryRun) {
    Write-Host "`n⚠️ DRY RUN - No files were moved." -ForegroundColor Yellow
    Write-Host "Run without -DryRun to execute." -ForegroundColor Yellow
    exit 0
}

# Bestätigung (außer -Force)
if (-not $Force) {
    Write-Host "`n⚠️ WARNING: This will move $($filesToArchive.Count) files to docs/archive/" -ForegroundColor Yellow
    $confirmation = Read-Host "Continue? (yes/no)"
    if ($confirmation -ne "yes") {
        Write-Host "❌ Aborted by user." -ForegroundColor Red
        exit 1
    }
}

# Archiviere Dateien (behalte Unterordner-Struktur)
Write-Host "`n🚀 Moving files to archive..." -ForegroundColor Cyan
$movedCount = 0
$errorCount = 0

foreach ($file in $filesToArchive) {
    try {
        $relativePath = $file.FullName.Substring($docsRoot.Length + 1)
        $targetPath = Join-Path $archiveRoot $relativePath
        $targetDir = Split-Path -Parent $targetPath
        
        # Erstelle Ziel-Unterordner falls nötig
        if (-not (Test-Path $targetDir)) {
            New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
        }
        
        # Move Datei
        Move-Item -Path $file.FullName -Destination $targetPath -Force
        Write-Host "  ✅ Moved: $relativePath" -ForegroundColor Green
        $movedCount++
    }
    catch {
        Write-Host "  ❌ ERROR moving $($file.Name): $_" -ForegroundColor Red
        $errorCount++
    }
}

Write-Host "`n" + ("=" * 60)
Write-Host "✅ Archive complete!" -ForegroundColor Green
Write-Host "   Moved: $movedCount files" -ForegroundColor Green
if ($errorCount -gt 0) {
    Write-Host "   Errors: $errorCount files" -ForegroundColor Red
}

Write-Host "`n💡 Next steps:" -ForegroundColor Cyan
Write-Host "  1. Review files in docs/archive/" -ForegroundColor Gray
Write-Host "  2. Run link-checker: npx tsx scripts/check-doc-links.ts" -ForegroundColor Gray
Write-Host "  3. Update file-manifest.xml if needed" -ForegroundColor Gray
