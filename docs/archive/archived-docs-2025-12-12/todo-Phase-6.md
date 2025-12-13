# 📋 Phase 6: Mod-Store UI (8h)

**Status:** ⏳ PENDING
**Priorität:** 🟢 FEATURE
**Referenz:** `docs/workflows/DEVELOPMENT_PROTOCOL.md`, `docs/workflows/SELF_VALIDATION_PROTOCOL.md`

---

## 📊 Phase-Übersicht

| Task | Beschreibung | Status | Geschätzte Zeit |
|------|--------------|--------|-----------------|
| 6.1 | Store Browse Page | ⏳ PENDING | 2h |
| 6.2 | Mod Detail Page | ⏳ PENDING | 2h |
| 6.3 | ModInstallerService | ⏳ PENDING | 2.5h |
| 6.4 | Installed Mods Management | ⏳ PENDING | 1.5h |

**Gesamt:** 8h

---

## ⏳ Task 6.1: Store Browse Page

> ⚠️ **DEBUG-PFLICHT:** Store-API-Calls mit Debug-Logging!

**Target:** `src/pages/ModStorePage.tsx`
**Debug Flag:** `window.__DEBUG_UI_STORE__`

### Perspectives
- **Critic:** Store ohne Search = unbrauchbar bei vielen Mods
- **Architect:** Virtual Scrolling, Filter, Categories

### Atomare Schritte
- [ ] 6.1.1: ModStorePage.tsx Grundstruktur
- [ ] 6.1.2: Mod Card Component
- [ ] 6.1.3: Category Filter
- [ ] 6.1.4: Search Input
- [ ] 6.1.5: Pagination/Infinite Scroll
- [ ] 6.1.6: Responsive Grid

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Store-API-Calls mit Request/Response Logging
- [ ] Architektur-Update: `MOD_STORE.md`, `DATA_FLOW_MAP.md`

---

## ⏳ Task 6.2: Mod Detail Page

> ⚠️ **DEBUG-PFLICHT:** Tab Navigation Flow dokumentieren

**Target:** `src/pages/ModDetailPage.tsx`
**Debug Flag:** `window.__DEBUG_UI_MOD_DETAIL__`

### Perspectives
- **Critic:** Detail ohne Screenshots = niedrige Conversion
- **Architect:** Tabs für Description, Screenshots, Reviews

### Atomare Schritte
- [ ] 6.2.1: ModDetailPage.tsx Grundstruktur
- [ ] 6.2.2: Header mit Mod-Info
- [ ] 6.2.3: Screenshot Gallery
- [ ] 6.2.4: Description/Changelog Tabs
- [ ] 6.2.5: Install/Update Button
- [ ] 6.2.6: Dependency List

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Tab-Navigation Flow dokumentieren
- [ ] Architektur-Update: UI Docs

---

## ⏳ Task 6.3: ModInstallerService

> ⚠️ **DEBUG-PFLICHT:** Debug Flag + EXECUTION FLOW + Registry Entry

**Target:** `src/core/mod/ModInstallerService.ts`
**Debug Flag:** `window.__DEBUG_MOD_INSTALLER__`
**Trigger Flag:** `window.__TRIGGER_MOD_INSTALLER__`

### Perspectives
- **Critic:** Installation ohne Validation = Security Risk
- **Architect:** Sandbox, Signature Verification

### Atomare Schritte
- [ ] 6.3.1: ModInstallerService.ts Grundstruktur mit DEBUG-PFLICHT-BLOCK
- [ ] 6.3.2: validateSignature(gfmod): boolean implementieren
- [ ] 6.3.3: extractAssets(gfmod): void implementieren
- [ ] 6.3.4: install(gfmod): InstallResult implementieren
- [ ] 6.3.5: uninstall(modId): void implementieren
- [ ] 6.3.6: getInstalled(): InstalledMod[] implementieren
- [ ] 6.3.7: Unit Tests

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW: `[Installer] install(gfmod) → validate → extract → success`
- [ ] DataflowServiceRegistry.registerTriggerCallback()
- [ ] Entry in `DEBUG_TRIGGER_REGISTRY.json`
- [ ] Architektur-Update: `ARCH_MANIFEST.json`, `DATA_FLOW_MAP.md`

---

## ⏳ Task 6.4: Installed Mods Management

> ⚠️ **DEBUG-PFLICHT:** Mod-State Flow dokumentieren

**Target:** `src/pages/InstalledModsPage.tsx`
**Debug Flag:** `window.__DEBUG_UI_INSTALLED_MODS__`

### Perspectives
- **Critic:** Management ohne Disable = keine Konflikt-Lösung
- **Architect:** Enable/Disable, Update Check, Uninstall

### Atomare Schritte
- [ ] 6.4.1: InstalledModsPage.tsx Grundstruktur
- [ ] 6.4.2: Installed Mod List
- [ ] 6.4.3: Enable/Disable Toggle
- [ ] 6.4.4: Update Available Badge
- [ ] 6.4.5: Uninstall Button mit Confirmation

### DEBUG-PFLICHT nach Abschluss
- [ ] ASCII EXECUTION FLOW
- [ ] Mod-State Flow dokumentieren
- [ ] Architektur-Update: UI Docs

---

## 📊 Deliverables

| Typ | Datei | Status |
|-----|-------|--------|
| Service | `ModInstallerService.ts` | ⏳ |
| UI | `ModStorePage.tsx` | ⏳ |
| UI | `ModDetailPage.tsx` | ⏳ |
| UI | `InstalledModsPage.tsx` | ⏳ |

---

## 📎 Referenzen

- **DEVELOPMENT_PROTOCOL.md:** Phase 2 (DEBUG-PFLICHT-BLOCK)
- **DEBUG_TRIGGER_REGISTRY.json:** Mod-Store Debug Flags
- **Main ToDo.md:** Line 3050+

---

*Extrahiert aus ToDo.md am 2025-12-03*
