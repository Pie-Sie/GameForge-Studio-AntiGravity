/**
 * migrate.ts - CLI Tool for Database Migrations
 * 
 * Usage:
 *   npx ts-node scripts/migrate.ts up          # Run all pending migrations
 *   npx ts-node scripts/migrate.ts up 002      # Run migrations up to version 002
 *   npx ts-node scripts/migrate.ts down 001    # Rollback to version 001
 *   npx ts-node scripts/migrate.ts status      # Show migration status
 * 
 * EXECUTION FLOW:
 * 
 *   [CLI Input]
 *       │
 *       ▼
 *   ┌───────────────┐
 *   │ Parse Args    │ → DEBUG: "[CLI] Command: up/down/status"
 *   └───────┬───────┘
 *           │
 *           ▼
 *   ┌───────────────┐
 *   │ Load Registry │ → All migrations registered
 *   └───────┬───────┘
 *           │
 *           ▼
 *   ┌───────────────┐
 *   │ Execute       │ → MigrationRunner.up() / down() / status()
 *   └───────┬───────┘
 *           │
 *           ▼
 *   [AUTO-QA] Results logged with [AUTO-QA] prefix
 * 
 * @version 1.0.0
 * @date 2025-11-30
 */

import { migrationRunner } from './migrations/index.js';

async function main() {
    const args = process.argv.slice(2);
    const command = args[0] || 'status';
    const targetVersion = args[1];

    console.log('\n╔════════════════════════════════════════╗');
    console.log('║   GameForge Studio - Migration Tool    ║');
    console.log('╚════════════════════════════════════════╝\n');

    console.log(`[CLI] Command: ${command}`);
    if (targetVersion) {
        console.log(`[CLI] Target Version: ${targetVersion}`);
    }

    try {
        switch (command) {
            case 'up':
                await migrationRunner.up(targetVersion);
                break;

            case 'down':
                if (!targetVersion) {
                    console.error('[CLI] ❌ Error: "down" requires a target version');
                    console.log('Usage: npx ts-node scripts/migrate.ts down <version>');
                    process.exit(1);
                }
                await migrationRunner.down(targetVersion);
                break;

            case 'status':
                await migrationRunner.status();
                break;

            default:
                console.error(`[CLI] ❌ Unknown command: ${command}`);
                console.log('\nAvailable commands:');
                console.log('  up [version]    - Run pending migrations (optionally up to version)');
                console.log('  down <version>  - Rollback to specified version');
                console.log('  status          - Show migration status');
                process.exit(1);
        }

        // AUTO-QA: Final success log
        console.log(`\n[AUTO-QA] ${JSON.stringify({ 
            status: 'SUCCESS', 
            command, 
            targetVersion: targetVersion || 'latest',
            timestamp: new Date().toISOString()
        })}`);

    } catch (error) {
        console.error('\n[CLI] ❌ Migration failed:', error);
        
        // AUTO-QA: Failure log
        console.log(`[AUTO-QA] ${JSON.stringify({ 
            status: 'FAIL', 
            command, 
            error: String(error) 
        })}`);
        
        process.exit(1);
    }
}

main();
