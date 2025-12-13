# 📁 Plans Directory

Dieses Verzeichnis enthält alle strukturierten Planungen für das GameForge Studio Projekt.

## Struktur

```
docs/plans/
├── _TEMPLATE/                      # Template für neue Pläne
│   ├── PLAN.md                    # Hauptplan-Template
│   ├── BUG_TRACKER.md             # Bug-Tracker-Template
│   ├── PROGRESS.json              # Fortschritts-Template
│   ├── IMPLEMENTATION_APPROACH.md # Wie wird umgesetzt? (Fallback-Optionen)
│   ├── LESSONS_LEARNED.md         # Second Brain (Was hat funktioniert?)
│   └── backups/                   # Snapshots validierter Phasen
│
├── [plan-name-1]/                  # Konkrete Planung
│   ├── PLAN.md
│   ├── BUG_TRACKER.md
│   ├── PROGRESS.json
│   ├── IMPLEMENTATION_APPROACH.md
│   ├── LESSONS_LEARNED.md
│   └── backups/
│       ├── phase-1-validated.md
│       └── phase-2-validated.md
│
└── [plan-name-2]/                  # Weitere Planung
    └── ...
```

## Neue Planung erstellen

1. Kopiere den `_TEMPLATE/` Ordner
2. Benenne ihn nach dem Plan (z.B. `layerpanel-refactoring/`)
3. Ersetze alle `[PLACEHOLDER]` in den Dateien
4. Folge dem Protokoll in `docs/workflows/planing_protocol.md`

## Verknüpftes Protokoll

→ Siehe `docs/workflows/planing_protocol.md` für den vollständigen Workflow

## Kontext-Dateien

Diese Dateien müssen vor jeder Planung geladen werden:

| Datei | Location | Zweck |
|-------|----------|-------|
| ARCH_MANIFEST.json | `/docs/context/` | Service-Landkarte |
| DATA_FLOW_MAP.md | `/docs/context/` | Kritische Pfade |
| INTERFACE_CONTRACTS.d.ts | `/docs/context/` | Datenstrukturen |
| DEBUG_TRIGGER_REGISTRY.json | `/docs/context/` | Test-Commands |

## Status-Übersicht

| Plan | Status | Phase | Bugs |
|------|--------|-------|------|
| [Wird automatisch gefüllt] | - | - | - |
