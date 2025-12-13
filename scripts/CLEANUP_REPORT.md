# 🧹 Scripts Cleanup Report
> Generiert: 2025-11-29  
> Analysiert: 110 Dateien in `scripts/`

---

## 📊 Zusammenfassung

| Kategorie | Anzahl | Aktion |
|-----------|--------|--------|
| 🗑️ **LÖSCHEN** (Obsolet/Einmalig/Duplikat) | **47** | Sofort entfernen |
| ⚠️ **ARCHIVIEREN** (Debug/Test - evtl. nützlich) | **18** | Nach `scripts/archive/` |
| ✅ **BEHALTEN** (Aktiv genutzt) | **45** | In `scripts/` belassen |

---

## 🗑️ ZU LÖSCHEN (47 Dateien)

### Einmalige Migrations-Scripts (bereits ausgeführt)
| Datei | Grund |
|-------|-------|
| `add-componentType-field.ts` | Migration abgeschlossen (widgetId Field) |
| `add-isLocked-attribute-guide.js` | Anleitung obsolet (Attribut existiert) |
| `add-isLocked-attribute.cjs` | Duplikat von .ts Version |
| `add-isLocked-attribute.js` | Duplikat von .ts Version |
| `add-isLocked-attribute.ts` | Migration abgeschlossen |
| `add-label-widget-manifest.ps1` | Migration abgeschlossen (Self-Manifest) |
| `add-missing-health-nodes.ts` | Einmalige DB-Migration |
| `add-extended-node-manifests.ts` | Einmalige Manifest-Migration |
| `convert-db-seed.ts` | Einmalige Format-Konvertierung |
| `migrate-progressbar-widgets.ts` | Migration abgeschlossen |
| `migrate-widgets-simple.ts` | Migration abgeschlossen |
| `migrate-widgets-to-self-manifest.ts` | Migration abgeschlossen |
| `replace-stat-display-with-display-node-value.ts` | Migration abgeschlossen |
| `update-inspector-input-styles.ts` | Einmalige Style-Migration |
| `update-projects-default-launcher.ts` | Einmalige Schema-Migration |
| `update-projects-default-launcher-with-wait.ts` | Duplikat |
| `update-projects-schema.ts` | Einmalige Schema-Migration |
| `update-stat-display-seed.ts` | Widget obsolet (stat-display) |
| `update-user-settings-notifications.ts` | Einmalige Migration |
| `update-user-settings-schema.ts` | Einmalige Migration |

### Obsolete Widget/Node Scripts
| Datei | Grund |
|-------|-------|
| `delete-stat-display-from-db.ts` | Stat-Display obsolet |
| `delete-stat-display-widget.ts` | Stat-Display obsolet |
| `seed-stat-display.ts` | Widget obsolet |
| `create-progress-bar-widget.ts` | Ersetzt durch upsert-widgets |
| `seed-label-widget.ts` | Ersetzt durch upsert-widgets |
| `seed-label-widget-complete.ts` | Ersetzt durch upsert-widgets |

### Debug/Diagnose Scripts (einmalig, Bugs gefixt)
| Datei | Grund |
|-------|-------|
| `auto-scroll-debug.js` | Bug gefixt |
| `browser-test-3-fixes.js` | Tests abgeschlossen |
| `browser-test-group-features.js` | Tests abgeschlossen |
| `check-undefined-refs.cjs` | Refactoring abgeschlossen |
| `debug-auto-open-logic-graph.js` | Debug obsolet |
| `debug-group-membership.js` | Bug gefixt |
| `detect-logicgraph-errors.cjs` | Refactoring abgeschlossen |
| `diagnose-console-errors.js` | Bug gefixt |
| `diagnose-flex-chain.js` | Layout-Bug gefixt |
| `diagnose-scrollbar-fixes.js` | Bug gefixt |
| `diagnose-ui-bugs.js` | Bugs gefixt |
| `fix-documentation.js` | Einmalige Korrektur |
| `fix-library-syntax.ts` | Einmalige Korrektur |
| `manual-toast-test.js` | Test obsolet |

### Cleanup Scripts (bereits gelaufen)
| Datei | Grund |
|-------|-------|
| `cleanup-entity-stats.ts` | Test-Cleanup abgeschlossen |
| `cleanup-stat-schemas.ts` | Test-Cleanup abgeschlossen |
| `setup-stat-collections.ts` | Collection existiert |

---

## ⚠️ ZU ARCHIVIEREN (18 Dateien) → `scripts/archive/`

### Potenziell nützlich für zukünftige Debugging
| Datei | Grund |
|-------|-------|
| `check-doc-links.ts` | Nützlich für Doku-Wartung |
| `check-node-registry.ts` | Registry-Diagnose |
| `check-widget-registry.js` | Registry-Diagnose |
| `check-widget-registry-population.ts` | Registry-Diagnose |
| `check-widget-rendering.ts` | Widget-Diagnose |
| `find-health-nodes.ts` | DB-Suche nützlich |
| `md-inventory.ts` | Markdown-Analyse nützlich |
| `node-registry-full-report.ts` | Nützlich für Reports |
| `verify-database.ts` | DB-Validierung |
| `verify-database-widgets.ts` | Widget-Validierung |
| `verify-entity-stats.ts` | Stats-Validierung |
| `verify-label-styles-isolation.js` | Style-Debugging |
| `verify-label-widget.ts` | Widget-Debugging |
| `verify-library-displaymode.ts` | Library-Debugging |
| `verify-typography-fix.js` | Typography-Debugging |
| `[TEST]_bug-lg-009-group-expand-nodes.html` | Test-Datei |
| `[TEST]_verify-zoom-pan.js` | Test-Datei |
| `test-overlap-detection.ts` | Test nützlich |

---

## ✅ ZU BEHALTEN (45 Dateien)

### Core Infrastructure (KRITISCH)
| Datei | Funktion |
|-------|----------|
| `appwrite-client.ts` | **KRITISCH** - Appwrite Client |
| `schema.ts` | **KRITISCH** - DB Schema Definition |
| `setup-database.ts` | **KRITISCH** - DB Setup |

### Seeding Scripts (Aktiv genutzt)
| Datei | Funktion |
|-------|----------|
| `seed-all.ts` | Orchestriert alle Seeds |
| `seed-components.ts` | Components seeden |
| `seed-database.ts` | Vollständiges DB Seeding |
| `seed-entity-templates.ts` | Entity Templates |
| `seed-modules.ts` | Module seeden |
| `seed-nodes.ts` | Nodes seeden |
| `seed-projects.ts` | Projekte seeden |
| `seed-roles.ts` | Rollen seeden |
| `seed-widgets.ts` | Widgets seeden |

### Upsert Scripts (Aktuelle Methode)
| Datei | Funktion |
|-------|----------|
| `upsert-nodes-from-manifest.ts` | **AKTIV** - Nodes aus Manifest |
| `upsert-widgets-from-manifest.ts` | **AKTIV** - Widgets aus Manifest |

### Cleanup & Maintenance
| Datei | Funktion |
|-------|----------|
| `cleanup-duplicates.ts` | DB Duplikat-Bereinigung |
| `cleanup-nodes.ts` | Nodes Cleanup |
| `backup-database.ts` | DB Backup |
| `delete-all-widgets.ts` | Widget Reset |
| `reseed-widgets.ts` | Widget Re-Seeding |

### PowerShell Utility Scripts
| Datei | Funktion |
|-------|----------|
| `archive-old-docs.ps1` | Doku-Archivierung |
| `cleanup-archive-tasks.ps1` | Task-Archivierung |
| `cleanup-docs.ps1` | Doku-Cleanup |
| `consolidate-archives.ps1` | Archive konsolidieren |

### Asset Management
| Datei | Funktion |
|-------|----------|
| `export-asset-registry.ts` | Asset Export |
| `import-asset-package.ts` | Asset Import |
| `sync-asset-registry-to-db.ts` | Asset Sync |

### User & Project Management
| Datei | Funktion |
|-------|----------|
| `create-user-settings-collection.js` | User Settings |
| `delete-user-settings-collection.js` | User Settings Cleanup |
| `list-projects.ts` | Projekte auflisten |
| `set-project-live.ts` | Projekt live schalten |
| `setup-user-assignments.ts` | User Zuweisungen |
| `update-user-assignments.ts` | User Updates |

### Editor & Config Setup
| Datei | Funktion |
|-------|----------|
| `setup-editor-library-config.ts` | Library Config |
| `setup-editor-visibility-config.ts` | Visibility Config |
| `update-editor-library-config-permissions.ts` | Permissions |
| `update-hotreload-logs.ts` | HMR Logs |

### Node Manifest Management
| Datei | Funktion |
|-------|----------|
| `add-node-manifests.ts` | Node Manifest Tools |
| `fix-missing-database-entries.ts` | DB Fix Tools |
| `show-recent-nodes.ts` | Node Debugging |

### Test Runners
| Datei | Funktion |
|-------|----------|
| `run-window-service-test.ts` | Window Service Tests |
| `test-window-editor-automated.ts` | Automatisierte Tests |
| `test-window-creation.ts` | Window Tests |
| `test-window-definitions.ts` | Definition Tests |
| `test-widget-registry.ts` | Registry Tests |
| `validate-logicgraph-runtime.ts` | LG Validierung |

### Sonstige
| Datei | Funktion |
|-------|----------|
| `.gitignore` | Git Config |
| `test-assets/` | Test-Dateien Ordner |

---

## 🚀 Empfohlene Aktion

```powershell
# 1. Archive-Ordner erstellen
mkdir scripts/archive

# 2. Zu archivierende Dateien verschieben
# (Liste oben)

# 3. Obsolete Dateien löschen
# (Liste oben - nach Backup!)
```

**Geschätzte Einsparung:** ~50% weniger Dateien im scripts/ Verzeichnis

---

*Report generiert durch Code-Analyse, nicht nach Dateinamen*
