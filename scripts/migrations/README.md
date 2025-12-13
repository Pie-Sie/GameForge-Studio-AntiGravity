# Database Migrations

## Übersicht

Dieses Verzeichnis enthält das Migration Framework für GameForge Studio's Appwrite Database.

## Verwendung

```bash
# Alle pending Migrations ausführen
npx ts-node scripts/migrate.ts up

# Migrations bis zu einer bestimmten Version ausführen
npx ts-node scripts/migrate.ts up 002

# Rollback zu einer bestimmten Version
npx ts-node scripts/migrate.ts down 001

# Migration-Status anzeigen
npx ts-node scripts/migrate.ts status
```

## Verfügbare Migrations

| Version | Name | Collections | Status |
|---------|------|-------------|--------|
| 001 | create_asset_registry | `asset_registry` | ⏳ Pending |
| 002 | create_drop_tables | `drop_tables`, `launcher_drop_rules` | ⏳ Pending |
| 003 | create_progression | `achievement_definitions`, `user_achievements`, `user_progression` | ⏳ Pending |

## Migration Struktur

```
scripts/migrations/
├── MigrationRunner.ts      # Framework Core
├── index.ts                # Migration Registry
├── status.json             # Tracking (auto-generated)
├── 001_create_asset_registry.ts
├── 002_create_drop_tables.ts
├── 003_create_progression.ts
└── README.md
```

## Neue Migration erstellen

1. Erstelle neue Datei: `XXX_description.ts`
2. Implementiere `Migration` Interface:
   ```typescript
   import { Migration } from './MigrationRunner';
   
   export const migration_XXX_description: Migration = {
       version: 'XXX',
       name: 'description',
       description: 'What this migration does',
       up: async () => { /* Create collections */ },
       down: async () => { /* Delete collections */ }
   };
   ```
3. Registriere in `index.ts`

## AUTO-QA

Jede Migration enthält automatische Verifikation:
- `verifyCollectionExists()` prüft ob Collection erstellt wurde
- `[AUTO-QA]` Logs werden in `_devtools/logger/console.log` ausgegeben
- Bei Fehlern: Automatischer Rollback

## Referenzen

- Schema-Dokumentation: `docs/architecture/DATABASE_SCHEMA.md`
- Interface-Contracts: `docs/architecture/INTERFACE_CONTRACTS.d.ts`
- MASTERPLAN: `docs/MASTERPLAN.md` (Phase 1.5, 1.6)
