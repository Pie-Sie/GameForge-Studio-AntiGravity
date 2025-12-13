import { databases } from './appwrite-client.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Database Backup Script
 * 
 * Erstellt Backup ALLER Collections vor Tests:
 * - nodes
 * - widgets
 * - projects (falls vorhanden)
 */
const backupDatabase = async () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.resolve(__dirname, `../backups/database-${timestamp}`);
    
    try {
        // Create backup directory
        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
        }
        
        console.log(`\n📦 Database Backup gestartet...`);
        console.log(`📁 Backup-Verzeichnis: ${backupDir}\n`);
        
        // Backup Nodes
        const nodes = await databases.listDocuments('gameforge-db', 'nodes', []);
        fs.writeFileSync(
            path.join(backupDir, 'nodes.json'),
            JSON.stringify(nodes.documents, null, 2)
        );
        console.log(`✅ Nodes gesichert: ${nodes.total} Einträge`);
        
        // Backup Widgets
        const widgets = await databases.listDocuments('gameforge-db', 'widgets', []);
        fs.writeFileSync(
            path.join(backupDir, 'widgets.json'),
            JSON.stringify(widgets.documents, null, 2)
        );
        console.log(`✅ Widgets gesichert: ${widgets.total} Einträge`);
        
        // Backup STAT_SCHEMAS (Phase 1.1)
        try {
            const statSchemas = await databases.listDocuments('gameforge-db', 'STAT_SCHEMAS', []);
            fs.writeFileSync(
                path.join(backupDir, 'stat-schemas.json'),
                JSON.stringify(statSchemas.documents, null, 2)
            );
            console.log(`✅ STAT_SCHEMAS gesichert: ${statSchemas.total} Einträge`);
        } catch (error) {
            console.log(`⚠️  STAT_SCHEMAS Collection nicht gefunden (OK wenn noch nicht erstellt)`);
        }
        
        // Backup ENTITY_STATS (Phase 1.1)
        try {
            const entityStats = await databases.listDocuments('gameforge-db', 'ENTITY_STATS', []);
            fs.writeFileSync(
                path.join(backupDir, 'entity-stats.json'),
                JSON.stringify(entityStats.documents, null, 2)
            );
            console.log(`✅ ENTITY_STATS gesichert: ${entityStats.total} Einträge`);
        } catch (error) {
            console.log(`⚠️  ENTITY_STATS Collection nicht gefunden (OK wenn noch nicht erstellt)`);
        }
        
        // Backup Summary
        const summary = {
            timestamp,
            collections: {
                nodes: nodes.total,
                widgets: widgets.total
            }
        };
        
        fs.writeFileSync(
            path.join(backupDir, 'backup-summary.json'),
            JSON.stringify(summary, null, 2)
        );
        
        console.log(`\n🎉 Backup erfolgreich abgeschlossen!`);
        console.log(`📂 Backup-Pfad: ${backupDir}\n`);
        
        return backupDir;
        
    } catch (error) {
        console.error('❌ Backup fehlgeschlagen:', error);
        throw error;
    }
};

backupDatabase();
