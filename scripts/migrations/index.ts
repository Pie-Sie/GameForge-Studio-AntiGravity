/**
 * migrations/index.ts - Migration Registry
 * 
 * Registriert alle verfügbaren Migrations
 * 
 * @version 1.0.0
 * @date 2025-11-30
 */

import { migrationRunner } from './MigrationRunner.js';
import { migration_001_create_asset_registry } from './001_create_asset_registry.js';
import { migration_002_create_drop_tables } from './002_create_drop_tables.js';
import { migration_003_create_progression } from './003_create_progression.js';

// Register all migrations
migrationRunner.register(migration_001_create_asset_registry);
migrationRunner.register(migration_002_create_drop_tables);
migrationRunner.register(migration_003_create_progression);

export { migrationRunner };