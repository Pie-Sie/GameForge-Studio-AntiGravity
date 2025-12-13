<# 
    GameForge Studio - Docs Konsolidierung
    Erstellt: 2025-11-29
    Zweck: Bereinigt /docs Verzeichnis und erstellt klare Struktur
#>

$ErrorActionPreference = "Stop"
$BasePath = "d:\OneDrive\Apps\GameForge-Studio"
$DocsPath = "$BasePath\docs"
$ArchivePath = "$DocsPath\archive\archived-docs-2025-11-29"

Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  GAMEFORGE STUDIO - DOCS KONSOLIDIERUNG                    ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Cyan

# ===== 1. NEUE ORDNER-STRUKTUR ERSTELLEN =====
Write-Host "`n═══ PHASE 1: Neue Ordner-Struktur erstellen ═══" -ForegroundColor Yellow

$newFolders = @(
    "$DocsPath\protocols",
    "$DocsPath\guidelines",
    "$ArchivePath"
)

foreach ($folder in $newFolders) {
    if (-not (Test-Path $folder)) {
        New-Item -ItemType Directory -Path $folder -Force | Out-Null
        Write-Host "  ✓ Erstellt: $($folder.Replace($BasePath, ''))" -ForegroundColor Green
    }
}

# ===== 2. PROTOKOLLE KONSOLIDIEREN =====
Write-Host "`n═══ PHASE 2: Protokolle konsolidieren ═══" -ForegroundColor Yellow

# Verschiebe Workflow-Dateien nach protocols/
$protocolFiles = @{
    "$DocsPath\workflows\TASK_EXECUTION_PROTOCOL.md" = "$DocsPath\protocols\TASK_EXECUTION_PROTOCOL.md"
    "$DocsPath\workflows\AUTONOMOUS_DEBUGGING_PROTOCOL.md" = "$DocsPath\protocols\DEBUGGING_PROTOCOL.md"
}

foreach ($source in $protocolFiles.Keys) {
    $dest = $protocolFiles[$source]
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $dest -Force
        Write-Host "  → Kopiert: $($dest.Replace($DocsPath, 'docs'))" -ForegroundColor DarkYellow
    }
}

# ===== 3. GUIDELINES KONSOLIDIEREN =====
Write-Host "`n═══ PHASE 3: Guidelines konsolidieren ═══" -ForegroundColor Yellow

$guidelineFiles = @{
    "$DocsPath\WIDGET_DEVELOPMENT_GUIDELINES.md" = "$DocsPath\guidelines\WIDGET_DEVELOPMENT_GUIDELINES.md"
    "$DocsPath\WIDGET_NODE_INTEGRATION_GUIDE.md" = "$DocsPath\guidelines\NODE_INTEGRATION_GUIDE.md"
    "$DocsPath\import\EXTERNAL_DEVELOPER_GUIDE.md" = "$DocsPath\guidelines\EXTERNAL_DEVELOPER_GUIDE.md"
    "$DocsPath\import\WIDGET_IMPORT_GUIDELINES.md" = "$DocsPath\guidelines\WIDGET_IMPORT_GUIDELINES.md"
    "$DocsPath\import\NODE_IMPORT_GUIDELINES.md" = "$DocsPath\guidelines\NODE_IMPORT_GUIDELINES.md"
    "$DocsPath\import\FUNCTION_IMPORT_GUIDELINES.md" = "$DocsPath\guidelines\FUNCTION_IMPORT_GUIDELINES.md"
    "$DocsPath\import\ASSET_IMPORT_GUIDELINES.md" = "$DocsPath\guidelines\ASSET_IMPORT_GUIDELINES.md"
}

foreach ($source in $guidelineFiles.Keys) {
    $dest = $guidelineFiles[$source]
    if (Test-Path $source) {
        Copy-Item -Path $source -Destination $dest -Force
        Write-Host "  → Kopiert: $($dest.Replace($DocsPath, 'docs'))" -ForegroundColor DarkYellow
    }
}

# ===== 4. OBSOLETE DOCS ARCHIVIEREN =====
Write-Host "`n═══ PHASE 4: Obsolete Docs archivieren ═══" -ForegroundColor Yellow

$obsoleteDocs = @(
    # Alte TODO/Bug-Dateien
    "ToDo-Archiv.md",
    "MASTERPLAN-TODO.md",
    "BUGLOG.md",
    
    # Veraltete Refactoring-Docs
    "Layerpanel_Refactoring.md",
    "LOGIC_GRAPH_2_LAYER_Refactoring.md",
    
    # Duplizierte Widget-Docs (jetzt in widgets/ oder guidelines/)
    "WIDGET_ARCHITEKTUR_KLARSTELLUNG.md",
    "WIDGET_CREATION_LESSONS_LEARNED.md",
    "WIDGET_NODE_DATABASE_ISSUES.md",
    "WIDGET_SYSTEMS_OVERVIEW.md",
    
    # Veraltete Konzept-Docs
    "Technischens-Konzept.md",
    "Vereinfacht-konzept.md",
    
    # Debug-Docs die in archive gehören
    "DEBUG_LOGIC_GRAPH_AUTO_SERVICE.md",
    "DEBUG_MANAGER.md",
    
    # Externe Dev Docs (jetzt in guidelines/)
    "EXTERNAL_DEV_DUAL_EDITOR_WORKFLOW.md",
    "EXTERNAL_DEV_SERVICE_GUIDELINES.md",
    "EXTERNAL_DEV_WIDGET_PAIRING.md",
    
    # Node-Docs die veraltet sind
    "NODE_REGISTRY_PHASE3_PLAN.md",
    "NODE_OUTPUT_CATEGORIES.md",
    "PLANNING_NODE_INTEGRATION_SERVICE.md",
    "PROMPT_WIDGET_NODE_INTEGRATION.md",
    
    # Veraltete Architecture Docs
    "ARCHITECTURE_WIDGET_SELF_MANIFEST_EVALUATION.md",
    "ARCHITEKTUR_USER_SYSTEM.md",
    "HOVER_SYSTEM_ARCHITECTURE.md",
    "COLLISION_SYSTEM_ARCHITECTURE.md",
    
    # Template/Tutorial Docs
    "TEMPLATE_ADMIN_WIDGET_NODE_WORKFLOW.md",
    "LOGIC_GRAPH_CONNECTION_TUTORIAL.md",
    
    # VSCode/Dev Tool Docs
    "VSCODE_COPILOT_SETTINGS.md",
    "DEV_TOOL_BOX.md",
    "DEV_WORKFLOW.md"
)

$archivedCount = 0
foreach ($file in $obsoleteDocs) {
    $source = "$DocsPath\$file"
    if (Test-Path $source) {
        Move-Item -Path $source -Destination "$ArchivePath\$file" -Force
        $archivedCount++
    }
}
Write-Host "  📦 Archiviert: $archivedCount Dateien" -ForegroundColor DarkYellow

# ===== 5. ALTE UNTERORDNER ARCHIVIEREN =====
Write-Host "`n═══ PHASE 5: Alte Unterordner archivieren ═══" -ForegroundColor Yellow

$foldersToArchive = @(
    "bugs",
    "debug", 
    "phases",
    "plans",
    "continuation",
    "examples",
    "nodes",
    "repository",
    "tests",
    "System-Architecture",
    "assets"
)

foreach ($folder in $foldersToArchive) {
    $source = "$DocsPath\$folder"
    if (Test-Path $source) {
        $dest = "$ArchivePath\$folder"
        Copy-Item -Path $source -Destination $dest -Recurse -Force
        Remove-Item -Path $source -Recurse -Force
        Write-Host "  📦 Archiviert: docs/$folder/" -ForegroundColor DarkYellow
    }
}

# ===== 6. WORKFLOWS UND IMPORT BEREINIGEN =====
Write-Host "`n═══ PHASE 6: Alte Ordner entfernen ═══" -ForegroundColor Yellow

$foldersToRemove = @("workflows", "import")

foreach ($folder in $foldersToRemove) {
    $source = "$DocsPath\$folder"
    if (Test-Path $source) {
        # Erst archivieren
        Copy-Item -Path $source -Destination "$ArchivePath\$folder" -Recurse -Force -ErrorAction SilentlyContinue
        # Dann löschen
        Remove-Item -Path $source -Recurse -Force
        Write-Host "  🗑️ Entfernt: docs/$folder/ (archiviert)" -ForegroundColor DarkRed
    }
}

# ===== 7. WIDGETS ORDNER BEREINIGEN =====
Write-Host "`n═══ PHASE 7: Widgets-Ordner konsolidieren ═══" -ForegroundColor Yellow

$widgetsPath = "$DocsPath\widgets"
if (Test-Path $widgetsPath) {
    # Behalte nur die wichtigsten Widget-Docs
    $keepWidgetDocs = @(
        "PROGRESS_BAR_WIDGET.md",
        "LABEL_WIDGET.md",
        "WIDGET_DEVELOPMENT_GUIDELINES.md"
    )
    
    Get-ChildItem -Path $widgetsPath -File | ForEach-Object {
        if ($_.Name -notin $keepWidgetDocs) {
            Move-Item -Path $_.FullName -Destination "$ArchivePath\widgets_$($_.Name)" -Force
            Write-Host "  📦 Archiviert: widgets/$($_.Name)" -ForegroundColor DarkYellow
        }
    }
}

# ===== ZUSAMMENFASSUNG =====
Write-Host "`n╔════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║  DOCS KONSOLIDIERUNG ABGESCHLOSSEN                         ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Green

Write-Host "`n📁 NEUE STRUKTUR:" -ForegroundColor Cyan
Write-Host "   docs/" -ForegroundColor White
Write-Host "   ├── MASTERPLAN.md              (Vision & Roadmap)" -ForegroundColor Gray
Write-Host "   ├── DATABASE_SCHEMA.md         (DB Collections)" -ForegroundColor Gray
Write-Host "   ├── Doc_Verzeichnis.xml        (Index für AI)" -ForegroundColor Gray
Write-Host "   ├── architecture/              (Technische Architektur)" -ForegroundColor Gray
Write-Host "   ├── protocols/                 (Task & Debug Workflows)" -ForegroundColor Gray
Write-Host "   ├── guidelines/                (Entwicklungs-Richtlinien)" -ForegroundColor Gray
Write-Host "   ├── services/                  (Service-API Docs)" -ForegroundColor Gray
Write-Host "   ├── widgets/                   (Widget-Spezifikationen)" -ForegroundColor Gray
Write-Host "   └── archive/                   (Alte Docs)" -ForegroundColor DarkGray

$totalArchived = (Get-ChildItem -Path $ArchivePath -Recurse -File -ErrorAction SilentlyContinue).Count
Write-Host "`n📦 Archivierte Dateien: $totalArchived" -ForegroundColor Yellow
Write-Host "✅ Fertig!" -ForegroundColor Green
