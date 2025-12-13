import { databases } from './appwrite-client.js';
import { Query } from 'node-appwrite';

/**
 * Cleanup Script: Entfernt ALLE Nodes aus Database (Vorbereitung für Re-Seed)
 */
const cleanupNodes = async () => {
    try {
        console.log('🗑️  Cleanup: Entferne alle Nodes...');
        
        // Hole ALLE Nodes
        const nodes = await databases.listDocuments('gameforge-db', 'nodes', [
            Query.limit(100)
        ]);
        
        console.log(`Gefunden: ${nodes.total} Nodes`);
        
        // Lösche alle
        for (const node of nodes.documents) {
            await databases.deleteDocument('gameforge-db', 'nodes', node.$id);
            console.log(`  ✅ Gelöscht: ${(node as any).name}`);
        }
        
        console.log('\n✅ Cleanup abgeschlossen!');
    } catch (error) {
        console.error('❌ Error:', error);
    }
};

cleanupNodes();
