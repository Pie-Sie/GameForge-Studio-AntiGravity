# Datei-Menü: Asset-Aktionen

Zweck: Klarheit, wo Asset-Funktionen in der Toolbar zu finden sind und wer sie nutzen darf.

## Struktur des Datei-Menüs
- Save Template: Speichert das aktuelle Template-Projekt.
- Load Project: Lädt ein bestehendes Projekt.
- 💾📦 Save As Asset (SuperAdmin): Speichert das aktuelle Projekt als Asset-Template.
- 📦 Load Asset Template (Template Admin + SuperAdmin): Öffnet den Asset-Loader-Dialog zum Laden verfügbarer Asset-Templates.
- 📋 Template Manager: Öffnet den Template-Manager.
- Export HTML: Exportiert das aktuelle Template als statisches HTML.

## Rollenbasierte Sichtbarkeit
- SuperAdmin: Sieht alle Punkte inkl. „💾📦 Save As Asset“ und „📦 Load Asset Template“.
- Template Admin: Sieht „📦 Load Asset Template“, nicht „💾📦 Save As Asset“.
- End-User: Sieht keine Asset-Menüeinträge.

## Aktionen und Dialoge
- 💾📦 Save As Asset: Öffnet `AssetCreationDialog` (3-Schritte: Metadata → Preview → Confirm). Speichert über `AssetManagerService.saveAsAsset()`.
- 📦 Load Asset Template: Öffnet `AssetLoaderDialog` (Sidebar/Filter, Liste, Preview). Lädt über `AssetManagerService.loadAsset()`.

## Debug & Validierung (Dataflow)
- AssetCreationDialog: `__DEBUG_UI_ASSET_CREATION__`, `__TRIGGER_UI_ASSET_CREATION__`
- AssetLoaderDialog: `__DEBUG_UI_ASSET_LOADER__`, `__TRIGGER_UI_ASSET_LOADER__`
  - Einmal-Trigger erzeugt Snapshot-Logs in `_devtools/logger/console.log`.

## Hinweise zur Platzierung
- Beide Asset-Aktionen sind bewusst im Datei-Menü (`class="toolbar-file-item"`) platziert, gemäß Nutzeranforderung.
- Direkt-Buttons in der Toolbar sind optional und können entfernt werden, falls ausschließlich Menü-Einträge gewünscht sind.
