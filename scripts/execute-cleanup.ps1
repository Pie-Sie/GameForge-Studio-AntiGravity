<# 
    GameForge Studio - Scripts Cleanup
    Generiert: 2025-11-29
    Basierend auf: scripts/CLEANUP_REPORT.md
#>

$ErrorActionPreference = "Stop"
$ScriptsPath = "c:\Users\GF-Laptop\OneDrive\Apps\GameForge-Studio\scripts"
$ArchivePath = Join-Path $ScriptsPath "archive"

Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host "  GAMEFORGE STUDIO - SCRIPTS CLEANUP                                " -ForegroundColor Cyan
Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host ""

# === PHASE 1: Archive-Ordner erstellen ===
Write-Host "=== PHASE 1: Archive-Ordner erstellen ===" -ForegroundColor Yellow
if (-not (Test-Path $ArchivePath)) {
    New-Item -ItemType Directory -Path $ArchivePath -Force | Out-Null
    Write-Host "  [OK] Erstellt: scripts/archive/" -ForegroundColor Green
}
else {
    Write-Host "  [OK] Existiert bereits: scripts/archive/" -ForegroundColor DarkGray
}

# === PHASE 2: Dateien archivieren (18 Dateien) ===
Write-Host ""
Write-Host "=== PHASE 2: Dateien archivieren (18) ===" -ForegroundColor Yellow

$toArchive = @(
    "check-doc-links.ts",
    "check-node-registry.ts",
    "check-widget-registry.js",
    "check-widget-registry-population.ts",
    "check-widget-rendering.ts",
    "find-health-nodes.ts",
    "md-inventory.ts",
    "node-registry-full-report.ts",
    "verify-database.ts",
    "verify-database-widgets.ts",
    "verify-entity-stats.ts",
    "verify-label-styles-isolation.js",
    "verify-label-widget.ts",
    "verify-library-displaymode.ts",
    "verify-typography-fix.js",
    "[TEST]_bug-lg-009-group-expand-nodes.html",
    "[TEST]_verify-zoom-pan.js",
    "test-overlap-detection.ts"
)

$archivedCount = 0
foreach ($file in $toArchive) {
    $source = Join-Path $ScriptsPath $file
    $dest = Join-Path $ArchivePath $file
    if (Test-Path $source) {
        Move-Item -Path $source -Destination $dest -Force
        Write-Host "  [ARCHIVE] $file" -ForegroundColor DarkYellow
        $archivedCount++
    }
}
Write-Host "  Total archiviert: $archivedCount Dateien" -ForegroundColor Green

# === PHASE 3: Obsolete Dateien loeschen (47 Dateien) ===
Write-Host ""
Write-Host "=== PHASE 3: Obsolete Dateien loeschen (47) ===" -ForegroundColor Yellow

$toDelete = @(
    "add-componentType-field.ts",
    "add-isLocked-attribute-guide.js",
    "add-isLocked-attribute.cjs",
    "add-isLocked-attribute.js",
    "add-isLocked-attribute.ts",
    "add-label-widget-manifest.ps1",
    "add-missing-health-nodes.ts",
    "add-extended-node-manifests.ts",
    "convert-db-seed.ts",
    "migrate-progressbar-widgets.ts",
    "migrate-widgets-simple.ts",
    "migrate-widgets-to-self-manifest.ts",
    "replace-stat-display-with-display-node-value.ts",
    "update-inspector-input-styles.ts",
    "update-projects-default-launcher.ts",
    "update-projects-default-launcher-with-wait.ts",
    "update-projects-schema.ts",
    "update-stat-display-seed.ts",
    "update-user-settings-notifications.ts",
    "update-user-settings-schema.ts",
    "delete-stat-display-from-db.ts",
    "delete-stat-display-widget.ts",
    "seed-stat-display.ts",
    "create-progress-bar-widget.ts",
    "seed-label-widget.ts",
    "seed-label-widget-complete.ts",
    "auto-scroll-debug.js",
    "browser-test-3-fixes.js",
    "browser-test-group-features.js",
    "check-undefined-refs.cjs",
    "debug-auto-open-logic-graph.js",
    "debug-group-membership.js",
    "detect-logicgraph-errors.cjs",
    "diagnose-console-errors.js",
    "diagnose-flex-chain.js",
    "diagnose-scrollbar-fixes.js",
    "diagnose-ui-bugs.js",
    "fix-documentation.js",
    "fix-library-syntax.ts",
    "manual-toast-test.js",
    "cleanup-entity-stats.ts",
    "cleanup-stat-schemas.ts",
    "setup-stat-collections.ts",
    "test-label-visual-indicators.js",
    "test-toast-browser.js",
    "test-scrollbars.ts"
)

$deletedCount = 0
foreach ($file in $toDelete) {
    $path = Join-Path $ScriptsPath $file
    if (Test-Path $path) {
        Remove-Item -Path $path -Force
        Write-Host "  [DELETE] $file" -ForegroundColor Red
        $deletedCount++
    }
}
Write-Host "  Total geloescht: $deletedCount Dateien" -ForegroundColor Green

# === ERGEBNIS ===
Write-Host ""
Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host "  CLEANUP ABGESCHLOSSEN                                             " -ForegroundColor Cyan
Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Archiviert: $archivedCount Dateien" -ForegroundColor Yellow
Write-Host "  Geloescht:  $deletedCount Dateien" -ForegroundColor Red
Write-Host ""

$remaining = (Get-ChildItem -Path $ScriptsPath -File | Where-Object { $_.Name -ne "CLEANUP_REPORT.md" -and $_.Name -ne "execute-cleanup.ps1" }).Count
Write-Host "  Verbleibend: $remaining aktive Scripts" -ForegroundColor Green
