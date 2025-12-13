# scripts/update-manifest-stats.ps1

# Konfiguration
$manifestPath = Resolve-Path "..\docs\architecture\ARCH_MANIFEST.json" -ErrorAction SilentlyContinue
$srcRoot = Resolve-Path "..\src"

# Fallback, falls Datei nicht existiert (für den ersten Run)
if ($null -eq $manifestPath) {
    Write-Warning "Manifest file not found at docs\architecture\ARCH_MANIFEST.json"
    Write-Host "Please ensure the path is correct or create the file first." -ForegroundColor Yellow
    exit
}

Write-Host "📂 Reading Manifest: $manifestPath" -ForegroundColor Cyan
$jsonContent = Get-Content $manifestPath -Raw | ConvertFrom-Json

# Prüfung: Ist es ein Array oder ein Objekt mit 'services'?
$services = if ($jsonContent.psobject.Properties.Name -contains "services") { $jsonContent.services } else { $jsonContent }

$updatedCount = 0

foreach ($service in $services) {
    if ($service.filePath) {
        # Pfad auflösen (relativ zu src oder root)
        $fullPath = Join-Path $srcRoot.Path ("..\" + $service.filePath)
        
        if (Test-Path $fullPath) {
            # Zeilen zählen (Trim Leerzeilen am Ende optional)
            $lines = (Get-Content $fullPath).Count
            
            # Nur Update wenn Änderung
            if ($service.lineCount -ne $lines) {
                Write-Host "📝 Updating $($service.name): $($service.lineCount) -> $lines lines" -ForegroundColor Green
                $service.lineCount = $lines
                $updatedCount++
            }
        } else {
            Write-Host "⚠️ File not found: $($service.filePath)" -ForegroundColor Red
        }
    }
}

if ($updatedCount -gt 0) {
    Write-Host "💾 Saving changes to ARCH_MANIFEST.json..." -ForegroundColor Cyan
    # JSON formatieren und speichern (Tiefe 10 um Verschachtelung zu erhalten)
    $jsonContent | ConvertTo-Json -Depth 10 | Set-Content $manifestPath
    Write-Host "✅ Updated $updatedCount services." -ForegroundColor Green
} else {
    Write-Host "✨ All line counts are up to date." -ForegroundColor Gray
}