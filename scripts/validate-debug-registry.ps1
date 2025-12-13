param([switch]$Verbose)
$ErrorActionPreference = "Stop"
$rootDir = "D:\OneDrive\Apps\GameForge-Studio"

Write-Host "🔍 [Validation] DEBUG Registry validation..." -ForegroundColor Cyan

# Load JSON
$json = Get-Content "$rootDir\docs\architecture\DEBUG_TRIGGER_REGISTRY.json" -Raw | ConvertFrom-Json

# Count sections
$sections = @('ecs_core_services', 'graph_engine_services', 'core_services', 'ui_components', 'debug_services', 'data_services', 'rendering_services', 'library_services', 'react_hooks', 'utility_services', 'server_services')
$totalServicesInSections = 0
foreach ($section in $sections) {
    $sectionObj = $json.debug_modules.DataflowDebugging.$section
    if ($sectionObj) {
        $count = ($sectionObj.PSObject.Properties | Measure-Object).Count
        $totalServicesInSections += $count
        Write-Host "  ✓ $section`: $count services" -ForegroundColor Green
    }
}

Write-Host "`n📊 Total Services in Sections: $totalServicesInSections" -ForegroundColor Cyan

# Count services in DataflowServiceRegistry.ts
$registryTs = Get-Content "$rootDir\src\core\ui\admin\dataflow-debugging\DataflowServiceRegistry.ts" -Raw
$serviceMatches = [regex]::Matches($registryTs, "id:\s*'([^']+)'")
$serviceIdsInTs = @()
foreach ($match in $serviceMatches) {
    $id = $match.Groups[1].Value
    if ($id -ne '__default__') {
        $serviceIdsInTs += $id
    }
}
$serviceCountInTs = $serviceIdsInTs.Count

Write-Host "📊 Services in DataflowServiceRegistry.ts: $serviceCountInTs" -ForegroundColor Cyan

# Validate
if ($serviceCountInTs -ne $totalServicesInSections) {
    Write-Host "`n❌ VALIDATION FAILED:" -ForegroundColor Red
    Write-Host "   DataflowServiceRegistry.ts has $serviceCountInTs services" -ForegroundColor Red
    Write-Host "   DEBUG_TRIGGER_REGISTRY.json sections have $totalServicesInSections" -ForegroundColor Red
    Write-Host "   Difference: $($serviceCountInTs - $totalServicesInSections)" -ForegroundColor Yellow
    exit 1
} else {
    Write-Host "`n✅ VALIDATION PASSED: $serviceCountInTs services documented!" -ForegroundColor Green
    exit 0
}
