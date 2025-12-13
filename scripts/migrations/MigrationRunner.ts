/**
 * MigrationRunner.ts - Database Migration Framework
 * 
 * EXECUTION FLOW:
 * 
 *   [CLI: npx ts-node scripts/migrate.ts up/down]
 *          │
 *          ▼
 *   ┌──────────────────┐
 *   │  Load Migrations │ → DEBUG: "[Migration] Loading migrations..."
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │  Check Status    │ → DEBUG: "[Migration] Checking migration status..."
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │  Execute Up/Down │ → DEBUG: "[Migration] Executing migration XXX..."
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   ┌──────────────────┐
 *   │  Update Status   │ → DEBUG: "[Migration] Migration XXX completed"
 *   └────────┬─────────┘
 *            │
 *            ▼
 *   [AUTO-QA] Verify collections exist in Appwrite
 * 
 * @version 1.0.0
 * @date 2025-11-30
 */

import { Client, Databases, Permission, Role, ID } from 'node-appwrite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// --- Setup ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Database constants
const DATABASE_ID = 'gameforge-db';

// Appwrite Client
const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_PUBLIC_ENDPOINT!)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID!)
    .setKey(process.env.VITE_APPWRITE_API_KEY!);

const databases = new Databases(client);

// Debug Flag
const DEBUG = () => true; // Always log in CLI context

/**
 * Migration Interface
 */
export interface Migration {
    version: string;
    name: string;
    description: string;
    up: () => Promise<void>;
    down: () => Promise<void>;
}

/**
 * Migration Status tracking
 */
interface MigrationStatus {
    version: string;
    name: string;
    appliedAt: string;
    status: 'applied' | 'rolled_back' | 'failed';
}

/**
 * MigrationRunner Class
 */
export class MigrationRunner {
    private migrations: Migration[] = [];
    private statusFile = 'migration_status';

    constructor() {
        if (DEBUG()) console.log('[Migration] MigrationRunner initialized');
    }

    /**
     * Register a migration
     */
    register(migration: Migration): void {
        this.migrations.push(migration);
        this.migrations.sort((a, b) => a.version.localeCompare(b.version));
        if (DEBUG()) console.log(`[Migration] Registered: ${migration.version} - ${migration.name}`);
    }

    /**
     * Run all pending migrations UP
     */
    async up(targetVersion?: string): Promise<void> {
        console.log('\n========================================');
        console.log('[Migration] Starting UP migrations...');
        console.log('========================================\n');

        const appliedVersions = await this.getAppliedVersions();

        for (const migration of this.migrations) {
            if (targetVersion && migration.version > targetVersion) {
                console.log(`[Migration] Skipping ${migration.version} (target: ${targetVersion})`);
                continue;
            }

            if (appliedVersions.has(migration.version)) {
                console.log(`[Migration] ✓ ${migration.version} already applied`);
                continue;
            }

            try {
                console.log(`\n[Migration] ▶ Running ${migration.version}: ${migration.name}`);
                console.log(`[Migration] Description: ${migration.description}`);
                
                const startTime = Date.now();
                await migration.up();
                const duration = Date.now() - startTime;

                await this.recordStatus(migration.version, migration.name, 'applied');
                
                console.log(`[Migration] ✅ ${migration.version} completed in ${duration}ms`);
                
                // AUTO-QA: Log success for dev-logger
                console.log(`[AUTO-QA] ${JSON.stringify({ 
                    status: 'SUCCESS', 
                    migration: migration.version, 
                    action: 'up',
                    duration 
                })}`);

            } catch (error) {
                console.error(`[Migration] ❌ ${migration.version} FAILED:`, error);
                await this.recordStatus(migration.version, migration.name, 'failed');
                
                // AUTO-QA: Log failure
                console.log(`[AUTO-QA] ${JSON.stringify({ 
                    status: 'FAIL', 
                    migration: migration.version, 
                    error: String(error) 
                })}`);
                
                throw error;
            }
        }

        console.log('\n========================================');
        console.log('[Migration] All migrations completed!');
        console.log('========================================\n');
    }

    /**
     * Rollback migrations DOWN
     */
    async down(targetVersion: string): Promise<void> {
        console.log('\n========================================');
        console.log(`[Migration] Starting DOWN to version ${targetVersion}...`);
        console.log('========================================\n');

        const appliedVersions = await this.getAppliedVersions();
        const reversedMigrations = [...this.migrations].reverse();

        for (const migration of reversedMigrations) {
            if (migration.version <= targetVersion) {
                console.log(`[Migration] Stopping at target version ${targetVersion}`);
                break;
            }

            if (!appliedVersions.has(migration.version)) {
                console.log(`[Migration] ⊘ ${migration.version} not applied, skipping`);
                continue;
            }

            try {
                console.log(`\n[Migration] ▼ Rolling back ${migration.version}: ${migration.name}`);
                
                const startTime = Date.now();
                await migration.down();
                const duration = Date.now() - startTime;

                await this.recordStatus(migration.version, migration.name, 'rolled_back');
                
                console.log(`[Migration] ✅ ${migration.version} rolled back in ${duration}ms`);

            } catch (error) {
                console.error(`[Migration] ❌ Rollback ${migration.version} FAILED:`, error);
                throw error;
            }
        }

        console.log('\n========================================');
        console.log('[Migration] Rollback completed!');
        console.log('========================================\n');
    }

    /**
     * Show migration status
     */
    async status(): Promise<void> {
        console.log('\n========================================');
        console.log('[Migration] Current Status');
        console.log('========================================\n');

        const appliedVersions = await this.getAppliedVersions();

        for (const migration of this.migrations) {
            const status = appliedVersions.has(migration.version) ? '✅ Applied' : '⏳ Pending';
            console.log(`${status} | ${migration.version} | ${migration.name}`);
        }

        console.log('\n');
    }

    /**
     * Get applied migration versions (stored locally for now)
     */
    private async getAppliedVersions(): Promise<Set<string>> {
        // For simplicity, we use a local JSON file to track migrations
        // In production, this could be a dedicated Appwrite collection
        const fs = await import('fs');
        const path = await import('path');
        
        const statusPath = path.join(process.cwd(), 'scripts', 'migrations', 'status.json');
        
        try {
            if (fs.existsSync(statusPath)) {
                const data = JSON.parse(fs.readFileSync(statusPath, 'utf-8'));
                return new Set(data.applied || []);
            }
        } catch (e) {
            if (DEBUG()) console.log('[Migration] No status file found, starting fresh');
        }
        
        return new Set();
    }

    /**
     * Record migration status
     */
    private async recordStatus(version: string, name: string, status: string): Promise<void> {
        const fs = await import('fs');
        const path = await import('path');
        
        const statusPath = path.join(process.cwd(), 'scripts', 'migrations', 'status.json');
        
        let data: { applied: string[]; history: MigrationStatus[] } = { applied: [], history: [] };
        
        try {
            if (fs.existsSync(statusPath)) {
                data = JSON.parse(fs.readFileSync(statusPath, 'utf-8'));
            }
        } catch (e) {
            // Start fresh
        }

        if (status === 'applied') {
            if (!data.applied.includes(version)) {
                data.applied.push(version);
            }
        } else if (status === 'rolled_back') {
            data.applied = data.applied.filter(v => v !== version);
        }

        data.history.push({
            version,
            name,
            appliedAt: new Date().toISOString(),
            status: status as MigrationStatus['status']
        });

        fs.writeFileSync(statusPath, JSON.stringify(data, null, 2));
        if (DEBUG()) console.log(`[Migration] Status recorded: ${version} = ${status}`);
    }
}

/**
 * Helper: Create collection with standard permissions
 */
export async function createCollection(
    collectionId: string, 
    name: string,
    permissions?: string[]
): Promise<void> {
    const defaultPermissions = [
        Permission.read(Role.any()),
        Permission.create(Role.users()),
        Permission.update(Role.users()),
        Permission.delete(Role.users()),
    ];

    try {
        await databases.getCollection(DATABASE_ID, collectionId);
        console.log(`[Migration] Collection '${name}' already exists`);
    } catch (e) {
        await databases.createCollection(
            DATABASE_ID, 
            collectionId, 
            name, 
            permissions || defaultPermissions
        );
        console.log(`[Migration] ✅ Collection '${name}' created`);
        // Wait for Appwrite to process
        await sleep(500);
    }
}

/**
 * Helper: Delete collection
 */
export async function deleteCollection(collectionId: string): Promise<void> {
    try {
        await databases.deleteCollection(DATABASE_ID, collectionId);
        console.log(`[Migration] ✅ Collection '${collectionId}' deleted`);
    } catch (e: any) {
        if (e.code === 404) {
            console.log(`[Migration] Collection '${collectionId}' does not exist`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create string attribute
 */
export async function createStringAttribute(
    collectionId: string,
    key: string,
    size: number,
    required: boolean,
    defaultValue?: string,
    array?: boolean
): Promise<void> {
    try {
        await databases.createStringAttribute(
            DATABASE_ID, 
            collectionId, 
            key, 
            size, 
            required, 
            defaultValue,
            array
        );
        console.log(`[Migration] ✅ Attribute '${key}' created`);
        await sleep(1000); // Appwrite needs time to process
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Attribute '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create enum attribute
 */
export async function createEnumAttribute(
    collectionId: string,
    key: string,
    elements: string[],
    required: boolean,
    defaultValue?: string
): Promise<void> {
    try {
        await databases.createEnumAttribute(
            DATABASE_ID, 
            collectionId, 
            key, 
            elements,
            required, 
            defaultValue
        );
        console.log(`[Migration] ✅ Enum attribute '${key}' created`);
        await sleep(1000);
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Enum '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create integer attribute
 */
export async function createIntegerAttribute(
    collectionId: string,
    key: string,
    required: boolean,
    min?: number,
    max?: number,
    defaultValue?: number
): Promise<void> {
    try {
        await databases.createIntegerAttribute(
            DATABASE_ID, 
            collectionId, 
            key, 
            required, 
            min,
            max,
            defaultValue
        );
        console.log(`[Migration] ✅ Integer attribute '${key}' created`);
        await sleep(1000);
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Integer '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create boolean attribute
 */
export async function createBooleanAttribute(
    collectionId: string,
    key: string,
    required: boolean,
    defaultValue?: boolean
): Promise<void> {
    try {
        await databases.createBooleanAttribute(
            DATABASE_ID, 
            collectionId, 
            key, 
            required, 
            defaultValue
        );
        console.log(`[Migration] ✅ Boolean attribute '${key}' created`);
        await sleep(1000);
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Boolean '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create datetime attribute
 */
export async function createDatetimeAttribute(
    collectionId: string,
    key: string,
    required: boolean
): Promise<void> {
    try {
        await databases.createDatetimeAttribute(
            DATABASE_ID, 
            collectionId, 
            key, 
            required
        );
        console.log(`[Migration] ✅ Datetime attribute '${key}' created`);
        await sleep(1000);
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Datetime '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Create index
 */
export async function createIndex(
    collectionId: string,
    key: string,
    type: 'key' | 'unique' | 'fulltext',
    attributes: string[],
    orders?: ('ASC' | 'DESC')[]
): Promise<void> {
    try {
        await databases.createIndex(
            DATABASE_ID, 
            collectionId, 
            key, 
            type, 
            attributes,
            orders
        );
        console.log(`[Migration] ✅ Index '${key}' created`);
        await sleep(1000);
    } catch (e: any) {
        if (e.message?.includes('already exists')) {
            console.log(`[Migration] Index '${key}' already exists`);
        } else {
            throw e;
        }
    }
}

/**
 * Helper: Sleep function
 */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Verify collection exists (for AUTO-QA)
 */
export async function verifyCollectionExists(collectionId: string): Promise<boolean> {
    try {
        await databases.getCollection(DATABASE_ID, collectionId);
        console.log(`[AUTO-QA] ✅ Collection '${collectionId}' verified`);
        return true;
    } catch (e) {
        console.log(`[AUTO-QA] ❌ Collection '${collectionId}' NOT found`);
        return false;
    }
}

// Export singleton instance
export const migrationRunner = new MigrationRunner();
