# Consolidate Archive Directories Script
# Purpose: Merge changelog-archiv/ into docs/archive/ for consistent structure

param(
    [switch]$DryRun,
    [switch]$Force
)

$sourceDir = "changelog-archiv"
$targetDir = "docs\archive\changelog-archiv"

Write-Host "ARCHIVE CONSOLIDATION SCRIPT" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# Check if source exists
if (-not (Test-Path $sourceDir)) {
    Write-Host "[ERROR] Source directory '$sourceDir' not found!" -ForegroundColor Red
    exit 1
}

# Get files from source
$sourceFiles = Get-ChildItem $sourceDir -File -Recurse
$fileCount = $sourceFiles.Count

Write-Host "Analysis:" -ForegroundColor Yellow
Write-Host "  Source: $sourceDir ($fileCount files)" -ForegroundColor White
Write-Host "  Target: $targetDir" -ForegroundColor White
Write-Host ""

if ($fileCount -eq 0) {
    Write-Host "[WARN] No files to move!" -ForegroundColor Yellow
    exit 0
}

# List files to move
Write-Host "Files to move:" -ForegroundColor Yellow
foreach ($file in $sourceFiles) {
    $relativePath = $file.FullName.Substring((Get-Location).Path.Length + 1)
    Write-Host "  - $relativePath" -ForegroundColor White
}
Write-Host ""

if ($DryRun) {
    Write-Host "[DRY-RUN] DRY-RUN MODE - No files will be moved" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To execute, run:" -ForegroundColor Cyan
    Write-Host "  .\scripts\consolidate-archives.ps1 -Force" -ForegroundColor White
    exit 0
}

if (-not $Force) {
    Write-Host "[WARN] This will move $fileCount files from '$sourceDir' to '$targetDir'" -ForegroundColor Yellow
    $confirmation = Read-Host "Continue? (y/n)"
    if ($confirmation -ne 'y') {
        Write-Host "[CANCEL] Operation cancelled" -ForegroundColor Red
        exit 0
    }
}

# Create target directory
if (-not (Test-Path $targetDir)) {
    Write-Host "[INFO] Creating target directory: $targetDir" -ForegroundColor Cyan
    New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
}

# Move files
Write-Host ""
Write-Host "[INFO] Moving files..." -ForegroundColor Cyan
$successCount = 0
$errorCount = 0

foreach ($file in $sourceFiles) {
    $relativePath = $file.FullName.Substring((Join-Path (Get-Location).Path $sourceDir).Length + 1)
    $targetPath = Join-Path $targetDir $relativePath
    
    try {
        # Create subdirectories if needed
        $targetParent = Split-Path $targetPath -Parent
        if (-not (Test-Path $targetParent)) {
            New-Item -ItemType Directory -Path $targetParent -Force | Out-Null
        }
        
        # Move file
        Move-Item -Path $file.FullName -Destination $targetPath -Force
        Write-Host "  [SUCCESS] $relativePath" -ForegroundColor Green
        $successCount++
    } catch {
        Write-Host "  [ERROR] $relativePath - Error: $_" -ForegroundColor Red
        $errorCount++
    }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "[SUCCESS] Consolidation complete!" -ForegroundColor Green
Write-Host "  Moved: $successCount files" -ForegroundColor White
if ($errorCount -gt 0) {
    Write-Host "  Errors: $errorCount files" -ForegroundColor Red
}

# Remove empty source directory
if ((Get-ChildItem $sourceDir -Recurse).Count -eq 0) {
    Write-Host ""
    Write-Host "[INFO] Removing empty source directory: $sourceDir" -ForegroundColor Cyan
    Remove-Item $sourceDir -Force -Recurse
    Write-Host "[SUCCESS] Directory removed" -ForegroundColor Green
}

Write-Host ""
Write-Host "[INFO] All archived files now in: $targetDir" -ForegroundColor Cyan
