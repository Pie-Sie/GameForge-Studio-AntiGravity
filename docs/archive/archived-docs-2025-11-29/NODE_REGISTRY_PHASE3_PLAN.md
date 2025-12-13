# NodeRegistry Phase 3 – Migrationsplan

Ziel: Logik-Nodes auf Self-Manifest + zentrale `NodeRegistry` migrieren – analog zur `WidgetRegistry`.

## Architekturübersicht
- Self-Manifest je Node: `export const NODE_MANIFEST = { id, name, category, inputs, outputs, config }`.
- Runtime-Registrierung: `NodeRegistry.register(NODE_MANIFEST, NodeImpl)` beim Import der Node-Datei.
- Single Source of Truth: UI (Inspector, Library) liest Definitionen aus `NodeRegistry`.
- EventBus-Schnittstellen bleiben stabil: `node:get-value:${nodeId}`, `node:value:${nodeId}`.

## Migrationsschritte
1. Registry erstellen
   - Datei: `src/core/services/NodeRegistry.ts`
   - API: `register(manifest, impl)`, `get(id)`, `getManifest(id)`, `getAll()`, `getAllManifests()`, `has(id)`, `clear()`, `unregister(id)`
2. Self-Manifest in Node-Dateien einführen
   - Beispiel: `src/core/graph/nodes/CalculateStatNode.ts`: `export const NODE_MANIFEST = { ... }`; `NodeRegistry.register(NODE_MANIFEST, CalculateStatNode)`
3. UI/Inspector anpassen
   - Node-Library/Inspector liest `NodeRegistry.getAllManifests()` statt statischer Quellen
   - Drop-/Connect-Validierung nutzt `NodeRegistry.has(id)`
4. Seed/Sync automatisieren
   - Script: `scripts/upsert-nodes-from-manifest.ts` – schreibt `NodeRegistry.getAllManifests()` in DB
   - CI-Check: Script laufen lassen und bei Drift fehlschlagen
5. Hot-Reload (optional Phase 3.1)
   - `HotReloadManager` erweitert: `watchNode(nodeId, module)`; `updateImpl(nodeId, newImpl)`

## Lessons Learned (aus Widget-Migration)
- Import-Side-Effects sicherstellen: Mindestens eine zentrale Import-Stelle (Barrel oder `index.tsx`) lädt alle Nodes, sonst bleibt Registry leer (Tree-Shaking!).
- Kategorien konsistent halten: DB-Kategorien vs. Manifest-Kategorien abgleichen (Filter/Drop hängt daran).
- Diagnose-Skripte einplanen: Skript ohne CSS/DOM-Abhängigkeiten, das `NodeRegistry`/`WidgetRegistry` listet.
- Legacy schrittweise deaktivieren: Hartes Umschalten erst nach Sichtprüfung und Build.

## Offene Punkte / Wünsche
- Typisierte IO-Signaturen: `inputs: Array<{ name, type }>` / `outputs: Array<{ name, type }>` mit Validierung.
- Versionierung pro Node: `version` + Migrationspfade (Breaking-Changes handhabbar).
- DevTools-Integration: Node-Reload, Event-Stream, Performance-Metriken.
- Testharness: Mini-Runner für Nodes (Snapshot der Outputs bei Inputs).

## Akzeptanzkriterien
- Alle produktiven Nodes haben `NODE_MANIFEST` und sind zur Laufzeit in `NodeRegistry` sichtbar.
- Node-Library listet nur `NodeRegistry`-Einträge; Verbindungen/Drop funktionieren ausschließlich darüber.
- `scripts/upsert-nodes-from-manifest.ts` läuft erfolgreich und synchronisiert DB.
- Keine Nutzung mehr von Legacy-Node-Manifesten in UI-Pfaden.
