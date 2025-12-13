# 📋 Phase 5: Mod-Export System - STANDALONE-APP EXPORT (16h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 FEATURE
**Abhängigkeiten:** ✅ Phase 1.5 (Multi-Database System + Launcher-Only Enforcement)
**Masterplan-Referenz:** 📖 `docs/MASTERPLAN.md` (Phase 3: Mod-Publishing & Distribution)
**Letztes Update:** 2025-12-06 (Standalone-App Export + DB-Migration Support)

> **⚠️ ARCHITEKTUR-KLARSTELLUNG:**
> Mod-Export erstellt eine **eigenständige Applikation** mit:
> - Eigener Datenbank-Konfiguration (inkl. DB-Migration-Scripts)
> - Launcher-Only Enforcement (JWT Token wird beim Start validiert)
> - Alle Assets, Nodes, Widgets, UI-Layouts als Bundle
> 
> **Export ≠ simple ZIP!** → Export = vollständig deploybare Standalone-App!

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 5.1 | .gfmod Format Definition (Standalone) | ⏳ PENDING | 3h |
| 5.2 | ModPackagerService (DB-Export inkl.) | ⏳ PENDING | 5h |
| 5.3 | Dependency Resolution | ⏳ PENDING | 3h |
| 5.4 | Export UI + DB-Migration Preview | ⏳ PENDING | 5h |

**Gesamt:** 16h (erweitert um DB-Export + Standalone-App Features)

**Neue Anforderungen durch Standalone-App Architektur:**
- DB-Schema Export (Collections + Migrations)
- DB-Credentials (verschlüsselt oder Wizard bei Installation)
- Launcher-Token Validation beim App-Start
- Environment-Variables Setup Guide

---

## ⏳ Task 5.1: .gfmod Format Definition

> ⚠️ **DEBUG-PFLICHT:** Export/Package-Prozess mit Debug-Logging!

**Target:** `docs/architecture/GFMOD_FORMAT.md`

### Perspectives
- **Critic:** Format ohne Versioning = Inkompatibilität
- **Architect:** ZIP-basiert mit manifest.json

### Atomare Schritte
- [ ] 5.1.1: Format-Spezifikation (.gfmod = ZIP)
- [ ] 5.1.2: manifest.json Schema
- [ ] 5.1.3: Asset-Verzeichnisstruktur
- [ ] 5.1.4: Versioning Schema (semver)
- [ ] 5.1.5: Dependency Format

### DEBUG-PFLICHT nach Abschluss
- [ ] Format-Spezifikation dokumentieren
- [ ] Validation-Errors dokumentieren
- [ ] Architektur-Update: `GFMOD_FORMAT.md`, `INTERFACE_CONTRACTS.d.ts`

---

## ⏳ Task 5.2: ModPackagerService

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/mod/ModPackagerService.ts`
**Debug Flag:** `window.__DEBUG_MOD_PACKAGER__`
**Trigger Flag:** `window.__TRIGGER_MOD_PACKAGER__`

### Perspectives
- **Critic:** Packaging ohne Validation = korrupte Mods
- **Architect:** Streaming für große Mods, Progress Callback

### Atomare Schritte
- [ ] 5.2.1: ModPackagerService.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 5.2.2: collectAssets(modId): Asset[] implementieren
- [ ] 5.2.3: resolveDependencies(modId): Dependency[] implementieren
- [ ] 5.2.4: createManifest(mod): Manifest implementieren
- [ ] 5.2.5: package(modId, options): Blob implementieren
- [ ] 5.2.6: validate(gfmodBlob): ValidationResult implementieren
- [ ] 5.2.7: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Packager] package(modId) → progress → blob`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`

---

## ⏳ Task 5.3: Dependency Resolution

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + Dependency Graph ASCII

**Target:** `src/core/mod/DependencyResolver.ts`
**Debug Flag:** `window.__DEBUG_DEPENDENCY_RESOLVER__`
**Trigger Flag:** `window.__TRIGGER_DEPENDENCY_RESOLVER__`

### Perspectives
- **Critic:** Circular Dependencies = Endlosschleife
- **Architect:** Topological Sort, Version Conflict Detection

### Atomare Schritte
- [ ] 5.3.1: DependencyResolver.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 5.3.2: buildDependencyGraph() implementieren
- [ ] 5.3.3: topologicalSort() implementieren
- [ ] 5.3.4: detectConflicts() implementieren
- [ ] 5.3.5: Unit Tests für Edge Cases

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII Dependency-Graph dokumentieren
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`

---

## ⏳ Task 5.4: Export UI

> ⚠️ **DEBUG-PFLICHT:** UI Debug Flags + Wizard Flow

**Target:** `src/components/dialogs/ModExportDialog.tsx`
**Debug Flag:** `window.__DEBUG_UI_EXPORT__`

### Perspectives
- **Critic:** Export ohne Progress = User denkt App hängt
- **Architect:** Multi-Step Wizard mit Progress

### Atomare Schritte
- [ ] 5.4.1: Dialog Grundstruktur
- [ ] 5.4.2: Step 1: Mod Selection
- [ ] 5.4.3: Step 2: Asset Review
- [ ] 5.4.4: Step 3: Export Progress
- [ ] 5.4.5: Download/Save Handler

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW für Wizard
- [ ] UI-Interaction Flow dokumentieren
- [ ] Architektur-Update: UI Docs

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `ModPackagerService.ts` | ⏳ |
| Service | `DependencyResolver.ts` | ⏳ |
| UI | `ModExportDialog.tsx` | ⏳ |
| Doc | `GFMOD_FORMAT.md` | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Mod-System Debug Flags
- **Main ToDo.md:** Line 2900+

---

*Extrahiert aus ToDo.md am 2025-12-03*
